-- =====================================================================
-- Looply · 003: engelleme, hesap silme, gönderi paylaşma, mesaja kalp
-- 002'den SONRA, bir kez çalıştırılır (tekrar çalıştırmak da güvenlidir):
-- Supabase → SQL Editor → New query → bu dosyanın tamamını yapıştır → Run.
-- =====================================================================

-- ---------- Engelleme ----------
create table if not exists public.blocks (
  blocker_id uuid not null default auth.uid() references public.profiles on delete cascade,
  blocked_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index if not exists blocks_blocked_idx on public.blocks (blocked_id);
alter table public.blocks enable row level security;

-- Engellediğin kişiyi sadece sen görürsün; engellenen kişi engellendiğini görmez.
drop policy if exists "engellediklerim" on public.blocks;
create policy "engellediklerim" on public.blocks for select to authenticated using (blocker_id = auth.uid());
drop policy if exists "engelle" on public.blocks;
create policy "engelle" on public.blocks for insert to authenticated with check (blocker_id = auth.uid());
drop policy if exists "engeli kaldır" on public.blocks;
create policy "engeli kaldır" on public.blocks for delete to authenticated using (blocker_id = auth.uid());

-- İki kişi arasında (hangi yönde olursa olsun) engel var mı?
create or replace function public.is_blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;

-- Engelleyince takipler ve bekleyen istekler iki yönde de silinir.
create or replace function public.on_block() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.follows
    where (follower_id = new.blocker_id and following_id = new.blocked_id)
       or (follower_id = new.blocked_id and following_id = new.blocker_id);
  delete from public.follow_requests
    where (requester_id = new.blocker_id and target_id = new.blocked_id)
       or (requester_id = new.blocked_id and target_id = new.blocker_id);
  return new;
end $$;
drop trigger if exists on_block on public.blocks;
create trigger on_block after insert on public.blocks for each row execute function public.on_block();

-- Görünürlük: engel varsa gönderiler, beğeniler, yorumlar görünmez.
create or replace function public.can_see(owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select owner = auth.uid() or (
    not public.is_blocked_between(auth.uid(), owner)
    and (
      not coalesce((select p.is_private from public.profiles p where p.id = owner), false)
      or exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = owner)
    )
  );
$$;

drop policy if exists "hikâyeler okunur" on public.stories;
create policy "hikâyeler okunur" on public.stories for select to authenticated using (
  expires_at > now() and (
    user_id = auth.uid()
    or (
      not public.is_blocked_between(auth.uid(), user_id)
      and exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = user_id)
    )
  )
);

drop policy if exists "kendin takip et" on public.follows;
create policy "kendin takip et" on public.follows for insert to authenticated with check (
  follower_id = auth.uid()
  and not coalesce((select p.is_private from public.profiles p where p.id = following_id), false)
  and not public.is_blocked_between(auth.uid(), following_id)
);

drop policy if exists "istek gönder" on public.follow_requests;
create policy "istek gönder" on public.follow_requests for insert to authenticated with check (
  requester_id = auth.uid()
  and exists (select 1 from public.profiles p where p.id = target_id and p.is_private)
  and not exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = target_id)
  and not public.is_blocked_between(auth.uid(), target_id)
);

-- Birebir sohbette engel varsa mesaj gönderilemez.
create or replace function public.dm_blocked(conv uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.conversations c
    join public.conversation_members o on o.conversation_id = c.id and o.user_id <> auth.uid()
    where c.id = conv and not c.is_group and public.is_blocked_between(auth.uid(), o.user_id)
  );
$$;

-- ---------- Mesajlarda gönderi paylaşma ve kalp ----------
alter table public.messages add column if not exists post_id uuid references public.posts on delete set null;
alter table public.messages add column if not exists liked_by uuid[] not null default '{}';
alter table public.messages drop constraint if exists messages_body_check;
alter table public.messages add constraint messages_body_check
  check (char_length(body) <= 2000 and (char_length(body) >= 1 or post_id is not null));

drop policy if exists "mesaj gönder" on public.messages;
create policy "mesaj gönder" on public.messages for insert to authenticated with check (
  sender_id = auth.uid()
  and public.is_member(conversation_id)
  and not public.dm_blocked(conversation_id)
  and liked_by = '{}'
);

create or replace function public.toggle_message_like(msg uuid, liked boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare conv uuid;
begin
  select conversation_id into conv from public.messages where id = msg;
  if conv is null or not public.is_member(conv) then raise exception 'Bu mesaja erişimin yok'; end if;
  update public.messages
    set liked_by = case
      when liked then (select coalesce(array_agg(distinct u), '{}') from unnest(liked_by || auth.uid()) u)
      else array_remove(liked_by, auth.uid())
    end
    where id = msg;
end $$;

-- Sohbet açma: engel varsa izin verme.
create or replace function public.open_conversation(other uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  conv uuid;
begin
  if me is null then raise exception 'Giriş yapman gerekiyor'; end if;
  if other = me then raise exception 'Kendinle sohbet başlatamazsın'; end if;
  if not exists (select 1 from public.profiles where id = other) then raise exception 'Kullanıcı bulunamadı'; end if;
  if public.is_blocked_between(me, other) then raise exception 'Bu kişiyle mesajlaşamazsın'; end if;
  select a.conversation_id into conv
  from public.conversation_members a
  join public.conversation_members b on b.conversation_id = a.conversation_id
  join public.conversations c on c.id = a.conversation_id and not c.is_group
  where a.user_id = me and b.user_id = other
  limit 1;
  if conv is null then
    insert into public.conversations default values returning id into conv;
    insert into public.conversation_members (conversation_id, user_id) values (conv, me), (conv, other);
  end if;
  return conv;
end $$;

-- Gruplara engellenen kişi eklenemez.
create or replace function public.add_group_members(conv uuid, members uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.conversations c where c.id = conv and c.is_group) or not public.is_member(conv) then
    raise exception 'Bu gruba kişi ekleyemezsin';
  end if;
  if (select count(*) from public.conversation_members where conversation_id = conv) + coalesce(array_length(members, 1), 0) > 50 then
    raise exception 'Bir grupta en fazla 50 kişi olabilir';
  end if;
  insert into public.conversation_members (conversation_id, user_id)
    select conv, p.id from public.profiles p
    where p.id = any (members) and not public.is_blocked_between(auth.uid(), p.id)
    on conflict do nothing;
end $$;

create or replace function public.create_group(group_name text, members uuid[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  conv uuid;
  clean text := trim(group_name);
begin
  if me is null then raise exception 'Giriş yapman gerekiyor'; end if;
  if char_length(clean) not between 1 and 50 then raise exception 'Grup adı 1–50 karakter olmalı'; end if;
  if coalesce(array_length(members, 1), 0) = 0 then raise exception 'Gruba en az bir kişi ekle'; end if;
  if array_length(members, 1) > 49 then raise exception 'Bir grupta en fazla 50 kişi olabilir'; end if;
  insert into public.conversations (is_group, name, created_by) values (true, clean, me) returning id into conv;
  insert into public.conversation_members (conversation_id, user_id)
    select conv, p.id from public.profiles p
    where p.id = me or (p.id = any (members) and not public.is_blocked_between(me, p.id))
    on conflict do nothing;
  return conv;
end $$;

-- ---------- Hesap silme ----------
-- Kullanıcının hesabını ve ona bağlı her şeyi (profil, gönderiler, hikâyeler, yorumlar,
-- beğeniler, takipler, mesajlar) kalıcı olarak siler. Fotoğraf dosyalarını uygulama önce siler.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Giriş yapman gerekiyor'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- ---------- Okuma fonksiyonlarının yeni sürümleri ----------
drop function if exists public.profile_view(text);
create function public.profile_view(u text) returns table (
  id uuid, username text, name text, bio text, avatar text,
  post_count int, follower_count int, following_count int,
  is_following boolean, follows_me boolean, has_story boolean, is_private boolean, requested boolean,
  blocked_by_me boolean
)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.name, p.bio, p.avatar_url,
    (select count(*) from public.posts x where x.user_id = p.id)::int,
    (select count(*) from public.follows f where f.following_id = p.id)::int,
    (select count(*) from public.follows f where f.follower_id = p.id)::int,
    exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = p.id),
    exists (select 1 from public.follows f where f.follower_id = p.id and f.following_id = auth.uid()),
    exists (select 1 from public.stories s where s.user_id = p.id and s.expires_at > now() and public.can_see(p.id)
      and (p.id = auth.uid() or exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = p.id))),
    p.is_private,
    exists (select 1 from public.follow_requests r where r.requester_id = auth.uid() and r.target_id = p.id),
    exists (select 1 from public.blocks b where b.blocker_id = auth.uid() and b.blocked_id = p.id)
  from public.profiles p
  where p.username = lower(u) and auth.uid() is not null
    -- Seni engelleyen kişinin profili sana "bulunamadı" görünür.
    and not exists (select 1 from public.blocks b where b.blocker_id = p.id and b.blocked_id = auth.uid());
$$;

drop function if exists public.search_users(text);
create function public.search_users(term text) returns table (
  id uuid, username text, name text, avatar text, is_following boolean, is_private boolean, requested boolean
)
language sql stable set search_path = '' as $$
  select p.id, p.username, p.name, p.avatar_url,
    exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = p.id),
    p.is_private,
    exists (select 1 from public.follow_requests r where r.requester_id = auth.uid() and r.target_id = p.id)
  from public.profiles p
  where p.id <> auth.uid()
    and not public.is_blocked_between(auth.uid(), p.id)
    and (p.username ilike '%' || replace(replace(term, '%', ''), '_', '\_') || '%'
      or p.name ilike '%' || replace(replace(term, '%', ''), '_', '\_') || '%')
  order by p.username limit 30;
$$;

drop function if exists public.suggestions();
create function public.suggestions() returns table (
  id uuid, username text, name text, avatar text, note text, is_private boolean, requested boolean
)
language sql stable set search_path = '' as $$
  select p.id, p.username, p.name, p.avatar_url,
    case when exists (select 1 from public.follows f where f.follower_id = p.id and f.following_id = auth.uid())
      then 'Seni takip ediyor' else 'Looply''de yeni' end,
    p.is_private,
    exists (select 1 from public.follow_requests r where r.requester_id = auth.uid() and r.target_id = p.id)
  from public.profiles p
  where p.id <> auth.uid()
    and not public.is_blocked_between(auth.uid(), p.id)
    and p.id not in (select following_id from public.follows where follower_id = auth.uid())
  order by p.created_at desc limit 10;
$$;

create or replace function public.blocked_users() returns table (id uuid, username text, name text, avatar text)
language sql stable set search_path = '' as $$
  select p.id, p.username, p.name, p.avatar_url
  from public.blocks b join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = auth.uid()
  order by b.created_at desc;
$$;

-- Gelen kutusu: silinmiş hesaplarla sohbet "Silinmiş hesap" görünür; paylaşılan gönderi önizlemesi.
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
    case when lm.body = '' and lm.post_id is not null then 'Bir gönderi paylaştı' else lm.body end,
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
    select m.body, m.created_at, m.sender_id, m.post_id from public.messages m
    where m.conversation_id = c.id order by m.created_at desc limit 1
  ) lm on true
  left join public.profiles ls on ls.id = lm.sender_id
  order by c.updated_at desc;
$$;

-- ---------- Yetkiler ----------
grant select, insert, delete on public.blocks to authenticated;
grant execute on all functions in schema public to authenticated;
revoke execute on function public.handle_new_user() from anon, authenticated, public;
revoke execute on function public.touch_conversation() from anon, authenticated, public;
revoke execute on function public.on_profile_privacy_change() from anon, authenticated, public;
revoke execute on function public.on_block() from anon, authenticated, public;
