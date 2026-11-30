-- =====================================================================
-- Zurna veritabanı (Supabase)
-- Supabase panelinde: SQL Editor → New query → bu dosyanın tamamını yapıştır → Run.
-- Bir kez çalıştırılır. Tekrar çalıştırmak gerekirse önce "reset.sql" kullan.
--
-- Güvenlik: Uygulama GitHub Pages'ta sunucusuz çalışır; telefon doğrudan
-- Supabase ile konuşur. Bu yüzden kimin neyi okuyup yazabileceği aşağıdaki
-- RLS (satır düzeyi güvenlik) kurallarıyla burada belirlenir.
-- =====================================================================

-- ---------- Profiller ----------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9._]{3,24}$'),
  name text not null check (char_length(name) between 2 and 40),
  bio text not null default '' check (char_length(bio) <= 150),
  avatar_url text,
  created_at timestamptz not null default now()
);

-- Kayıt olunca profil otomatik oluşur (kullanıcı adı ve ad kayıt formundan gelir).
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username, name)
  values (
    new.id,
    lower(new.raw_user_meta_data ->> 'username'),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), 'Zurna kullanıcısı')
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Kayıt formu, giriş yapmadan önce kullanıcı adının boş olup olmadığını sorar.
create function public.username_available(u text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.profiles where username = lower(u));
$$;

-- ---------- İçerik ----------
create table public.follows (
  follower_id uuid not null default auth.uid() references public.profiles on delete cascade,
  following_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create index follows_following_idx on public.follows (following_id);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  kind text not null default 'post' check (kind in ('post', 'reel')),
  caption text not null default '' check (char_length(caption) <= 2200),
  location text check (char_length(location) <= 80),
  created_at timestamptz not null default now()
);
create index posts_user_idx on public.posts (user_id, created_at desc);
create index posts_kind_idx on public.posts (kind, created_at desc);

create table public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts on delete cascade,
  url text not null,
  type text not null check (type in ('image', 'video')),
  width int,
  height int,
  position int not null default 0,
  alt text not null default '' check (char_length(alt) <= 300)
);
create index post_media_post_idx on public.post_media (post_id, position);

create table public.likes (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  post_id uuid not null references public.posts on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index likes_post_idx on public.likes (post_id);

create table public.saves (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  post_id uuid not null references public.posts on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index comments_post_idx on public.comments (post_id, created_at);

-- Hikâye ve şipşak: 24 saat sonra görünmez olur.
create table public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  kind text not null default 'story' check (kind in ('story', 'sipsak')),
  url text not null,
  type text not null check (type in ('image', 'video')),
  duration_ms int not null default 5000 check (duration_ms between 1000 and 60000),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);
create index stories_user_idx on public.stories (user_id, expires_at);

create table public.story_views (
  story_id uuid not null references public.stories on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);

-- ---------- Mesajlar ----------
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create index conversation_members_user_idx on public.conversation_members (user_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_conv_idx on public.messages (conversation_id, created_at);

create function public.is_member(conv uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = conv and user_id = auth.uid()
  );
$$;

create function public.touch_conversation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.conversations set updated_at = new.created_at where id = new.conversation_id;
  update public.conversation_members set last_read_at = new.created_at
    where conversation_id = new.conversation_id and user_id = new.sender_id;
  return new;
end $$;

create trigger on_message_sent
  after insert on public.messages
  for each row execute function public.touch_conversation();

-- Birebir sohbeti bul ya da oluştur.
create function public.open_conversation(other uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  conv uuid;
begin
  if me is null then raise exception 'Giriş yapman gerekiyor'; end if;
  if other = me then raise exception 'Kendinle sohbet başlatamazsın'; end if;
  if not exists (select 1 from public.profiles where id = other) then
    raise exception 'Kullanıcı bulunamadı';
  end if;

  select a.conversation_id into conv
  from public.conversation_members a
  join public.conversation_members b on b.conversation_id = a.conversation_id
  where a.user_id = me and b.user_id = other
  limit 1;

  if conv is null then
    insert into public.conversations default values returning id into conv;
    insert into public.conversation_members (conversation_id, user_id) values (conv, me), (conv, other);
  end if;
  return conv;
end $$;

-- =====================================================================
-- Güvenlik kuralları (RLS)
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.posts enable row level security;
alter table public.post_media enable row level security;
alter table public.likes enable row level security;
alter table public.saves enable row level security;
alter table public.comments enable row level security;
alter table public.stories enable row level security;
alter table public.story_views enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

-- Profiller: giriş yapan herkes görür, sadece sahibi düzenler.
create policy "profiller okunur" on public.profiles for select to authenticated using (true);
create policy "kendi profilini düzenle" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Takip
create policy "takipler okunur" on public.follows for select to authenticated using (true);
create policy "kendin takip et" on public.follows for insert to authenticated with check (follower_id = auth.uid());
create policy "kendin takipten çık" on public.follows for delete to authenticated using (follower_id = auth.uid());

-- Gönderiler
create policy "gönderiler okunur" on public.posts for select to authenticated using (true);
create policy "kendi gönderini paylaş" on public.posts for insert to authenticated with check (user_id = auth.uid());
create policy "kendi gönderini düzenle" on public.posts for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "kendi gönderini sil" on public.posts for delete to authenticated using (user_id = auth.uid());

create policy "medya okunur" on public.post_media for select to authenticated using (true);
create policy "kendi gönderine medya ekle" on public.post_media for insert to authenticated
  with check (exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()));
create policy "kendi medyanı sil" on public.post_media for delete to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()));

-- Beğeni ve kaydetme (kaydedilenleri sadece sahibi görür)
create policy "beğeniler okunur" on public.likes for select to authenticated using (true);
create policy "kendin beğen" on public.likes for insert to authenticated with check (user_id = auth.uid());
create policy "beğeniyi geri al" on public.likes for delete to authenticated using (user_id = auth.uid());

create policy "kendi kaydettiklerin" on public.saves for select to authenticated using (user_id = auth.uid());
create policy "kendin kaydet" on public.saves for insert to authenticated with check (user_id = auth.uid());
create policy "kaydı kaldır" on public.saves for delete to authenticated using (user_id = auth.uid());

-- Yorumlar: yazan ya da gönderinin sahibi silebilir.
create policy "yorumlar okunur" on public.comments for select to authenticated using (true);
create policy "kendin yorum yap" on public.comments for insert to authenticated with check (user_id = auth.uid());
create policy "yorumu sil" on public.comments for delete to authenticated using (
  user_id = auth.uid() or exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid())
);

-- Hikâyeler: süresi dolmamış, kendinin ya da takip ettiklerinin.
create policy "hikâyeler okunur" on public.stories for select to authenticated using (
  expires_at > now() and (
    user_id = auth.uid()
    or exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = user_id)
  )
);
create policy "kendi hikâyeni paylaş" on public.stories for insert to authenticated with check (user_id = auth.uid());
create policy "kendi hikâyeni sil" on public.stories for delete to authenticated using (user_id = auth.uid());

create policy "görüntülemeler" on public.story_views for select to authenticated using (
  user_id = auth.uid() or exists (select 1 from public.stories s where s.id = story_id and s.user_id = auth.uid())
);
create policy "gördüm olarak işaretle" on public.story_views for insert to authenticated with check (user_id = auth.uid());

-- Mesajlar: sadece sohbetin üyeleri.
create policy "kendi sohbetlerin" on public.conversations for select to authenticated using (public.is_member(id));
create policy "sohbet üyeleri" on public.conversation_members for select to authenticated using (public.is_member(conversation_id));
create policy "okundu işaretle" on public.conversation_members for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "sohbet mesajları" on public.messages for select to authenticated using (public.is_member(conversation_id));
create policy "mesaj gönder" on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_member(conversation_id));

-- =====================================================================
-- Ekranların kullandığı okuma fonksiyonları (RLS kurallarına uyarlar)
-- =====================================================================
create view public.post_cards with (security_invoker = true) as
select
  p.id, p.kind, p.caption, p.location, p.created_at,
  p.user_id as author_id, u.username, u.avatar_url as avatar,
  (select count(*) from public.likes l where l.post_id = p.id)::int as like_count,
  (select count(*) from public.comments c where c.post_id = p.id)::int as comment_count,
  exists (select 1 from public.likes l where l.post_id = p.id and l.user_id = auth.uid()) as liked,
  exists (select 1 from public.saves s where s.post_id = p.id and s.user_id = auth.uid()) as saved,
  coalesce((
    select json_agg(json_build_object('url', m.url, 'type', m.type, 'width', m.width,
      'height', m.height, 'alt', m.alt) order by m.position)
    from public.post_media m where m.post_id = p.id
  ), '[]'::json) as media
from public.posts p
join public.profiles u on u.id = p.user_id;

create function public.feed() returns setof public.post_cards
language sql stable set search_path = '' as $$
  select * from public.post_cards
  where kind = 'post' and (
    author_id = auth.uid()
    or author_id in (select following_id from public.follows where follower_id = auth.uid())
  )
  order by created_at desc limit 40;
$$;

create function public.explore() returns setof public.post_cards
language sql stable set search_path = '' as $$
  select * from public.post_cards where author_id <> auth.uid()
  order by like_count desc, created_at desc limit 60;
$$;

create function public.story_tray() returns table (
  user_id uuid, username text, avatar text, is_me boolean, unseen boolean, has_sipsak boolean
)
language sql stable set search_path = '' as $$
  select u.id, u.username, u.avatar_url, (u.id = auth.uid()),
    bool_or(v.story_id is null), bool_or(s.kind = 'sipsak')
  from public.stories s
  join public.profiles u on u.id = s.user_id
  left join public.story_views v on v.story_id = s.id and v.user_id = auth.uid()
  group by u.id
  order by (u.id = auth.uid()) desc, bool_or(v.story_id is null) desc, max(s.created_at) desc;
$$;

create function public.profile_view(u text) returns table (
  id uuid, username text, name text, bio text, avatar text,
  post_count int, follower_count int, following_count int,
  is_following boolean, follows_me boolean, has_story boolean
)
language sql stable set search_path = '' as $$
  select p.id, p.username, p.name, p.bio, p.avatar_url,
    (select count(*) from public.posts x where x.user_id = p.id)::int,
    (select count(*) from public.follows f where f.following_id = p.id)::int,
    (select count(*) from public.follows f where f.follower_id = p.id)::int,
    exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = p.id),
    exists (select 1 from public.follows f where f.follower_id = p.id and f.following_id = auth.uid()),
    exists (select 1 from public.stories s where s.user_id = p.id)
  from public.profiles p where p.username = lower(u);
$$;

create function public.search_users(term text) returns table (
  id uuid, username text, name text, avatar text, is_following boolean
)
language sql stable set search_path = '' as $$
  select p.id, p.username, p.name, p.avatar_url,
    exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = p.id)
  from public.profiles p
  where p.id <> auth.uid()
    and (p.username ilike '%' || replace(replace(term, '%', ''), '_', '\_') || '%'
      or p.name ilike '%' || replace(replace(term, '%', ''), '_', '\_') || '%')
  order by p.username limit 30;
$$;

create function public.suggestions() returns table (
  id uuid, username text, name text, avatar text, note text
)
language sql stable set search_path = '' as $$
  select p.id, p.username, p.name, p.avatar_url,
    case when exists (select 1 from public.follows f where f.follower_id = p.id and f.following_id = auth.uid())
      then 'Seni takip ediyor' else 'Zurna''da yeni' end
  from public.profiles p
  where p.id <> auth.uid()
    and p.id not in (select following_id from public.follows where follower_id = auth.uid())
  order by p.created_at desc limit 10;
$$;

create function public.follow_list(uid uuid, which text) returns table (
  id uuid, username text, name text, avatar text, is_following boolean
)
language sql stable set search_path = '' as $$
  select p.id, p.username, p.name, p.avatar_url,
    exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = p.id)
  from public.follows x
  join public.profiles p on p.id = case when which = 'followers' then x.follower_id else x.following_id end
  where case when which = 'followers' then x.following_id else x.follower_id end = uid
  order by x.created_at desc;
$$;

create function public.inbox() returns table (
  id uuid, other_id uuid, username text, name text, avatar text,
  last_body text, last_at timestamptz, last_from_me boolean, unread boolean
)
language sql stable set search_path = '' as $$
  select c.id, o.user_id, u.username, u.name, u.avatar_url,
    lm.body, lm.created_at, (lm.sender_id = auth.uid()),
    coalesce(lm.created_at > me.last_read_at and lm.sender_id <> auth.uid(), false)
  from public.conversations c
  join public.conversation_members me on me.conversation_id = c.id and me.user_id = auth.uid()
  join public.conversation_members o on o.conversation_id = c.id and o.user_id <> auth.uid()
  join public.profiles u on u.id = o.user_id
  left join lateral (
    select m.body, m.created_at, m.sender_id from public.messages m
    where m.conversation_id = c.id order by m.created_at desc limit 1
  ) lm on true
  order by c.updated_at desc;
$$;

create function public.unread_count() returns int
language sql stable set search_path = '' as $$
  select count(*)::int from public.conversation_members me
  where me.user_id = auth.uid() and exists (
    select 1 from public.messages m
    where m.conversation_id = me.conversation_id and m.sender_id <> auth.uid() and m.created_at > me.last_read_at
  );
$$;

create function public.activity() returns table (
  kind text, at timestamptz, username text, avatar text, post_id uuid, body text, cover text
)
language sql stable set search_path = '' as $$
  select * from (
    select 'like', l.created_at, u.username, u.avatar_url, p.id, null::text,
      (select m.url from public.post_media m where m.post_id = p.id and m.type = 'image' order by m.position limit 1)
    from public.likes l join public.posts p on p.id = l.post_id join public.profiles u on u.id = l.user_id
    where p.user_id = auth.uid() and l.user_id <> auth.uid()
    union all
    select 'comment', c.created_at, u.username, u.avatar_url, p.id, c.body,
      (select m.url from public.post_media m where m.post_id = p.id and m.type = 'image' order by m.position limit 1)
    from public.comments c join public.posts p on p.id = c.post_id join public.profiles u on u.id = c.user_id
    where p.user_id = auth.uid() and c.user_id <> auth.uid()
    union all
    select 'follow', f.created_at, u.username, u.avatar_url, null::uuid, null::text, null::text
    from public.follows f join public.profiles u on u.id = f.follower_id
    where f.following_id = auth.uid()
  ) a order by 2 desc limit 60;
$$;

-- =====================================================================
-- Yetkiler
-- =====================================================================
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
revoke execute on function public.handle_new_user() from anon, authenticated, public;
revoke execute on function public.touch_conversation() from anon, authenticated, public;
grant execute on function public.username_available(text) to anon;

-- =====================================================================
-- Dosya deposu: fotoğraf ve videolar (en fazla 50 MB)
-- Herkes kendi klasörüne (kullanıcı kimliği) yükler; dosyalar herkese açık okunur.
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do nothing;

create policy "medya: kendi klasörüne yükle" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "medya: kendi dosyanı sil" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and owner = auth.uid());

-- =====================================================================
-- Canlı mesajlaşma
-- =====================================================================
alter publication supabase_realtime add table public.messages;
