-- =====================================================================
-- Looply · 002: gizli hesap, takip istekleri, arkadaş grupları (grup sohbeti)
-- schema.sql'den SONRA, bir kez çalıştırılır:
-- Supabase → SQL Editor → New query → bu dosyanın tamamını yapıştır → Run.
-- =====================================================================

-- ---------- Gizli hesap ----------
alter table public.profiles add column if not exists is_private boolean not null default false;

-- Bir kullanıcının gönderilerini görebilir miyim? (kendim, açık hesap, ya da onaylı takipçiyim)
create or replace function public.can_see(owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select owner = auth.uid()
    or not coalesce((select p.is_private from public.profiles p where p.id = owner), false)
    or exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = owner);
$$;

create table if not exists public.follow_requests (
  requester_id uuid not null default auth.uid() references public.profiles on delete cascade,
  target_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (requester_id, target_id),
  check (requester_id <> target_id)
);
create index if not exists follow_requests_target_idx on public.follow_requests (target_id, created_at desc);
alter table public.follow_requests enable row level security;

drop policy if exists "istekleri gör" on public.follow_requests;
create policy "istekleri gör" on public.follow_requests for select to authenticated
  using (requester_id = auth.uid() or target_id = auth.uid());
drop policy if exists "istek gönder" on public.follow_requests;
create policy "istek gönder" on public.follow_requests for insert to authenticated with check (
  requester_id = auth.uid()
  and exists (select 1 from public.profiles p where p.id = target_id and p.is_private)
  and not exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = target_id)
);
drop policy if exists "isteği geri çek ya da reddet" on public.follow_requests;
create policy "isteği geri çek ya da reddet" on public.follow_requests for delete to authenticated
  using (requester_id = auth.uid() or target_id = auth.uid());

-- Gizli hesabı doğrudan takip etmek yasak; istek gerekir.
drop policy if exists "kendin takip et" on public.follows;
create policy "kendin takip et" on public.follows for insert to authenticated with check (
  follower_id = auth.uid()
  and not coalesce((select p.is_private from public.profiles p where p.id = following_id), false)
);
-- Takipçiyi çıkarma: hesap sahibi de kendi takipçisini silebilir.
drop policy if exists "kendin takipten çık" on public.follows;
create policy "kendin takipten çık" on public.follows for delete to authenticated
  using (follower_id = auth.uid() or following_id = auth.uid());

create or replace function public.accept_follow_request(requester uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.follow_requests where requester_id = requester and target_id = auth.uid()) then
    raise exception 'Takip isteği bulunamadı';
  end if;
  insert into public.follows (follower_id, following_id) values (requester, auth.uid()) on conflict do nothing;
  delete from public.follow_requests where requester_id = requester and target_id = auth.uid();
end $$;

-- Hesap herkese açık yapılınca bekleyen istekler kendiliğinden onaylanır.
create or replace function public.on_profile_privacy_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.is_private and not new.is_private then
    insert into public.follows (follower_id, following_id)
      select requester_id, target_id from public.follow_requests where target_id = new.id
      on conflict do nothing;
    delete from public.follow_requests where target_id = new.id;
  end if;
  return new;
end $$;
drop trigger if exists on_profile_privacy_change on public.profiles;
create trigger on_profile_privacy_change after update of is_private on public.profiles
  for each row execute function public.on_profile_privacy_change();

-- İçerik görünürlüğü: gizli hesapların gönderileri sadece takipçilere.
drop policy if exists "gönderiler okunur" on public.posts;
create policy "gönderiler okunur" on public.posts for select to authenticated using (public.can_see(user_id));
drop policy if exists "medya okunur" on public.post_media;
create policy "medya okunur" on public.post_media for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id and public.can_see(p.user_id)));
drop policy if exists "beğeniler okunur" on public.likes;
create policy "beğeniler okunur" on public.likes for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id and public.can_see(p.user_id)));
drop policy if exists "yorumlar okunur" on public.comments;
create policy "yorumlar okunur" on public.comments for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id and public.can_see(p.user_id)));
drop policy if exists "kendin beğen" on public.likes;
create policy "kendin beğen" on public.likes for insert to authenticated with check (
  user_id = auth.uid() and exists (select 1 from public.posts p where p.id = post_id and public.can_see(p.user_id))
);
drop policy if exists "kendin yorum yap" on public.comments;
create policy "kendin yorum yap" on public.comments for insert to authenticated with check (
  user_id = auth.uid() and exists (select 1 from public.posts p where p.id = post_id and public.can_see(p.user_id))
);
-- (Hikâyeler zaten sadece takipçilere görünüyor.)

-- ---------- Arkadaş grupları (grup sohbeti) ----------
alter table public.conversations add column if not exists is_group boolean not null default false;
alter table public.conversations add column if not exists name text check (name is null or char_length(name) between 1 and 50);
alter table public.conversations add column if not exists created_by uuid references public.profiles on delete set null;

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
    select conv, p.id from public.profiles p where p.id = me or p.id = any (members)
    on conflict do nothing;
  return conv;
end $$;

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
    select conv, p.id from public.profiles p where p.id = any (members)
    on conflict do nothing;
end $$;

create or replace function public.rename_group(conv uuid, new_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.conversations c where c.id = conv and c.is_group) or not public.is_member(conv) then
    raise exception 'Bu grubun adını değiştiremezsin';
  end if;
  if char_length(trim(new_name)) not between 1 and 50 then raise exception 'Grup adı 1–50 karakter olmalı'; end if;
  update public.conversations set name = trim(new_name) where id = conv;
end $$;

create or replace function public.leave_group(conv uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.conversation_members m
  using public.conversations c
  where c.id = m.conversation_id and c.is_group and m.conversation_id = conv and m.user_id = auth.uid();
end $$;

-- Birebir sohbet bulunurken gruplar karışmasın.
create or replace function public.open_conversation(other uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  conv uuid;
begin
  if me is null then raise exception 'Giriş yapman gerekiyor'; end if;
  if other = me then raise exception 'Kendinle sohbet başlatamazsın'; end if;
  if not exists (select 1 from public.profiles where id = other) then raise exception 'Kullanıcı bulunamadı'; end if;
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

-- ---------- Okuma fonksiyonlarının yeni sürümleri ----------
drop function if exists public.inbox();
create function public.inbox() returns table (
  id uuid, is_group boolean, title text, other_id uuid, username text, avatar text, member_count int,
  last_body text, last_sender text, last_at timestamptz, last_from_me boolean, unread boolean
)
language sql stable set search_path = '' as $$
  select c.id, c.is_group,
    case when c.is_group then c.name else o.name end,
    o.id, o.username, case when c.is_group then null else o.avatar_url end,
    (select count(*) from public.conversation_members x where x.conversation_id = c.id)::int,
    lm.body, ls.username, lm.created_at, (lm.sender_id = auth.uid()),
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
    select m.body, m.created_at, m.sender_id from public.messages m
    where m.conversation_id = c.id order by m.created_at desc limit 1
  ) lm on true
  left join public.profiles ls on ls.id = lm.sender_id
  order by c.updated_at desc;
$$;

drop function if exists public.profile_view(text);
create function public.profile_view(u text) returns table (
  id uuid, username text, name text, bio text, avatar text,
  post_count int, follower_count int, following_count int,
  is_following boolean, follows_me boolean, has_story boolean, is_private boolean, requested boolean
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
    exists (select 1 from public.follow_requests r where r.requester_id = auth.uid() and r.target_id = p.id)
  from public.profiles p where p.username = lower(u) and auth.uid() is not null;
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
    and p.id not in (select following_id from public.follows where follower_id = auth.uid())
  order by p.created_at desc limit 10;
$$;

drop function if exists public.follow_list(uuid, text);
create function public.follow_list(uid uuid, which text) returns table (
  id uuid, username text, name text, avatar text, is_following boolean, is_private boolean, requested boolean
)
language sql stable set search_path = '' as $$
  select p.id, p.username, p.name, p.avatar_url,
    exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = p.id),
    p.is_private,
    exists (select 1 from public.follow_requests r where r.requester_id = auth.uid() and r.target_id = p.id)
  from public.follows x
  join public.profiles p on p.id = case when which = 'followers' then x.follower_id else x.following_id end
  where case when which = 'followers' then x.following_id else x.follower_id end = uid
    and public.can_see(uid)
  order by x.created_at desc;
$$;

create or replace function public.incoming_requests() returns table (
  id uuid, username text, name text, avatar text, at timestamptz
)
language sql stable set search_path = '' as $$
  select p.id, p.username, p.name, p.avatar_url, r.created_at
  from public.follow_requests r join public.profiles p on p.id = r.requester_id
  where r.target_id = auth.uid()
  order by r.created_at desc;
$$;

-- Yeni kullanıcıların varsayılan adı
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username, name)
  values (
    new.id,
    lower(new.raw_user_meta_data ->> 'username'),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), 'Looply kullanıcısı')
  );
  return new;
end $$;

-- ---------- Yetkiler ----------
grant select, insert, update, delete on public.follow_requests to authenticated;
grant execute on all functions in schema public to authenticated;
revoke execute on function public.handle_new_user() from anon, authenticated, public;
revoke execute on function public.touch_conversation() from anon, authenticated, public;
revoke execute on function public.on_profile_privacy_change() from anon, authenticated, public;
