-- DİKKAT: Zurna'nın tüm tablolarını ve içindeki verileri siler (kullanıcı hesapları kalır).
-- Sadece schema.sql'i baştan çalıştırmak gerektiğinde kullan.
alter publication supabase_realtime drop table public.messages;
drop policy if exists "medya: kendi klasörüne yükle" on storage.objects;
drop policy if exists "medya: kendi dosyanı sil" on storage.objects;
drop trigger if exists on_auth_user_created on auth.users;
drop view if exists public.post_cards cascade;
drop table if exists public.messages, public.conversation_members, public.conversations,
  public.story_views, public.stories, public.comments, public.saves, public.likes,
  public.post_media, public.posts, public.follows, public.profiles cascade;
drop function if exists public.handle_new_user, public.username_available, public.is_member,
  public.touch_conversation, public.open_conversation, public.feed, public.explore,
  public.story_tray, public.profile_view, public.search_users, public.suggestions,
  public.follow_list, public.inbox, public.unread_count, public.activity cascade;
