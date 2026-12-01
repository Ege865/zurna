-- =====================================================================
-- Looply · 004: mesajda fotoğraf, mesaj bildirimleri (web push)
-- 003'ten SONRA çalıştırılır (tekrar çalıştırmak güvenlidir).
-- Supabase → SQL Editor → New query → bu dosyanın tamamını yapıştır → Run.
-- =====================================================================

-- ---------- Mesajda fotoğraf ----------
alter table public.messages add column if not exists image_path text;
alter table public.messages drop constraint if exists messages_body_check;
alter table public.messages add constraint messages_body_check check (
  char_length(body) <= 2000
  and (char_length(body) >= 1 or post_id is not null or image_path is not null)
);

-- Fotoğraf yolu her zaman "<sohbet-id>/<dosya>" olmalı ve gönderenin üyesi olduğu sohbete ait olmalı.
drop policy if exists "mesaj gönder" on public.messages;
create policy "mesaj gönder" on public.messages for insert to authenticated with check (
  sender_id = auth.uid()
  and public.is_member(conversation_id)
  and not public.dm_blocked(conversation_id)
  and liked_by = '{}'
  and (image_path is null or split_part(image_path, '/', 1) = conversation_id::text)
);

-- Sohbet fotoğrafları GİZLİ depoda: sadece o sohbetin üyeleri yükleyebilir ve görebilir.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sohbet', 'sohbet', false, 15728640, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create or replace function public.is_member_folder(folder text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when folder ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then public.is_member(folder::uuid)
    else false
  end;
$$;

drop policy if exists "sohbet fotoğrafı yükle" on storage.objects;
create policy "sohbet fotoğrafı yükle" on storage.objects for insert to authenticated
  with check (bucket_id = 'sohbet' and public.is_member_folder((storage.foldername(name))[1]));
drop policy if exists "sohbet fotoğrafını gör" on storage.objects;
create policy "sohbet fotoğrafını gör" on storage.objects for select to authenticated
  using (bucket_id = 'sohbet' and public.is_member_folder((storage.foldername(name))[1]));

-- Gelen kutusu önizlemesi: "Fotoğraf gönderdi"
drop function if exists public.inbox();
create function public.inbox() returns table (
  id uuid, is_group boolean, title text, other_id uuid, username text, avatar text, member_count int,
  last_body text, last_sender text, last_at timestamptz, last_from_me boolean, unread boolean
)
language sql stable set search_path = '' as $$
  select c.id, c.is_group,
    case when c.is_group then c.name else coalesce(o.name, 'Silinmiş hesap') end,
    o.id, o.username, case when c.is_group then null else o.avatar_url end,
    (select count(*) from public.conversation_members x where x.conversation_id = c.id)::int,
    case
      when lm.body = '' and lm.image_path is not null then 'Fotoğraf gönderdi'
      when lm.body = '' and lm.post_id is not null then 'Bir gönderi paylaştı'
      else lm.body
    end,
    ls.username, lm.created_at, (lm.sender_id = auth.uid()),
    coalesce(lm.created_at > me.last_read_at and lm.sender_id <> auth.uid(), false)
  from public.conversations c
  join public.conversation_members me on me.conversation_id = c.id and me.user_id = auth.uid()
  left join lateral (
    select p.id, p.name, p.username, p.avatar_url from public.conversation_members m
    join public.profiles p on p.id = m.user_id
    where m.conversation_id = c.id and m.user_id <> auth.uid()
    order by m.user_id limit 1
  ) o on true
  left join lateral (
    select m.body, m.created_at, m.sender_id, m.post_id, m.image_path from public.messages m
    where m.conversation_id = c.id order by m.created_at desc limit 1
  ) lm on true
  left join public.profiles ls on ls.id = lm.sender_id
  order by c.updated_at desc;
$$;

-- ---------- Mesaj bildirimleri (web push) ----------
-- Her cihaz için bir abonelik. Sadece sahibi görür ve siler.
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;

drop policy if exists "kendi aboneliklerim" on public.push_subscriptions;
create policy "kendi aboneliklerim" on public.push_subscriptions for select to authenticated using (user_id = auth.uid());
drop policy if exists "abone ol" on public.push_subscriptions;
create policy "abone ol" on public.push_subscriptions for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "aboneliği güncelle" on public.push_subscriptions;
create policy "aboneliği güncelle" on public.push_subscriptions for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "abonelikten çık" on public.push_subscriptions;
create policy "abonelikten çık" on public.push_subscriptions for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- Yeni mesaj gelince "push-mesaj" sunucu fonksiyonunu çağır (pg_net ile, beklemeden).
create extension if not exists pg_net;

create or replace function public.notify_new_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://cplcejmdjvgvkxdzrwua.supabase.co/functions/v1/push-mesaj',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object('message_id', new.id)
  );
  return new;
exception when others then
  -- Bildirim gönderilemese bile mesaj kaydedilsin.
  return new;
end $$;

drop trigger if exists on_message_notify on public.messages;
create trigger on_message_notify after insert on public.messages
  for each row execute function public.notify_new_message();

revoke execute on function public.notify_new_message() from anon, authenticated, public;
grant execute on function public.is_member_folder(text) to authenticated;
