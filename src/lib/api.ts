"use client";

import { supabase, MEDIA_BUCKET } from "./supabase";
import type {
  ActivityRow,
  CommentRow,
  ConversationInfo,
  ConversationRow,
  FollowRequest,
  FeedPost,
  GridPost,
  MessageRow,
  PostPreview,
  ProfileData,
  ShareTarget,
  StoryReel,
  TrayItem,
  Uploaded,
  UserRow,
  Viewer,
} from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

/** Turns Supabase/Postgres errors into short Turkish messages. */
export function friendlyError(e: unknown): string {
  const msg = String((e as { message?: string })?.message ?? e ?? "");
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) return "Bağlantı yok. İnternetini kontrol edip tekrar dene.";
  if (/Invalid login credentials/i.test(msg)) return "E-posta ya da şifre yanlış.";
  if (/Email not confirmed/i.test(msg)) return "E-postanı henüz doğrulamadın. Gelen kutundaki bağlantıya dokun.";
  if (/User already registered/i.test(msg)) return "Bu e-postayla zaten bir hesap var. Giriş yapmayı dene.";
  if (/rate limit/i.test(msg)) return "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.";
  if (/Password should be/i.test(msg)) return "Şifre en az 8 karakter olmalı.";
  if (/exceeded the maximum allowed size|Payload too large/i.test(msg)) return "Dosya çok büyük. En fazla 50 MB yükleyebilirsin.";
  if (/mime type|not supported/i.test(msg)) return "Bu dosya türü desteklenmiyor. Fotoğraf ya da video seç.";
  if (/JWT|not authenticated|Giriş yapman/i.test(msg)) return "Oturumun kapanmış. Tekrar giriş yap.";
  if (/duplicate key.*username/i.test(msg)) return "Bu kullanıcı adı alınmış.";
  return msg || "Bir şeyler ters gitti. Tekrar dene.";
}

function must<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw new Error(friendlyError(res.error));
  return res.data as T;
}

async function myId() {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error("Oturumun kapanmış. Tekrar giriş yap.");
  return id;
}

const toPost = (r: Row): FeedPost => ({
  id: r.id,
  kind: r.kind,
  caption: r.caption,
  location: r.location,
  createdAt: r.created_at,
  authorId: r.author_id,
  username: r.username,
  avatar: r.avatar,
  likeCount: r.like_count,
  commentCount: r.comment_count,
  liked: r.liked,
  saved: r.saved,
  media: r.media ?? [],
});

const toGrid = (r: Row): GridPost => ({
  id: r.id,
  kind: r.kind,
  cover: r.media?.[0] ?? null,
  multi: (r.media?.length ?? 0) > 1,
  likeCount: r.like_count,
  commentCount: r.comment_count,
});

/* ---------- Auth ---------- */

export async function usernameAvailable(u: string) {
  return must(await supabase.rpc("username_available", { u })) as boolean;
}

export async function getViewerProfile(id: string): Promise<Viewer | null> {
  const r = must(
    await supabase.from("profiles").select("id,username,name,bio,avatar_url,is_private").eq("id", id).maybeSingle(),
  ) as Row | null;
  return r
    ? { id: r.id, username: r.username, name: r.name, bio: r.bio, avatar: r.avatar_url, isPrivate: !!r.is_private }
    : null;
}

export async function setPrivate(isPrivate: boolean) {
  const id = await myId();
  must(await supabase.from("profiles").update({ is_private: isPrivate }).eq("id", id));
}

export async function updateProfile(input: { name: string; username: string; bio: string; avatar: string | null }) {
  const id = await myId();
  must(
    await supabase
      .from("profiles")
      .update({ name: input.name, username: input.username, bio: input.bio, avatar_url: input.avatar })
      .eq("id", id),
  );
}

/* ---------- Feed & posts ---------- */

export async function getFeed() {
  return (must(await supabase.rpc("feed")) as Row[]).map(toPost);
}

/**
 * Reels feed: the last 3 days' reels first (newest on top), then everything else
 * in a fresh random order on every open, so the feed feels different each time.
 */
export async function getReels() {
  const rows = must(
    await supabase.from("post_cards").select("*").eq("kind", "reel").order("created_at", { ascending: false }).limit(200),
  ) as Row[];
  const posts = rows.map(toPost);
  const cutoff = Date.now() - 3 * 864e5;
  const fresh = posts.filter((p) => new Date(p.createdAt).getTime() > cutoff && p.username !== "looply.ornek");
  const rest = posts.filter((p) => !fresh.includes(p));
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [...fresh, ...rest];
}

export async function getPost(id: string) {
  const r = must(await supabase.from("post_cards").select("*").eq("id", id).maybeSingle()) as Row | null;
  return r ? toPost(r) : null;
}

export async function getUserGrid(userId: string, kind: "post" | "reel") {
  const rows = must(
    await supabase
      .from("post_cards")
      .select("id,kind,media,like_count,comment_count")
      .eq("author_id", userId)
      .eq("kind", kind)
      .order("created_at", { ascending: false }),
  ) as Row[];
  return rows.map(toGrid);
}

export async function getSavedGrid() {
  const ids = (must(await supabase.from("saves").select("post_id").order("created_at", { ascending: false })) as Row[]).map(
    (r) => r.post_id,
  );
  if (!ids.length) return [];
  const rows = must(await supabase.from("post_cards").select("id,kind,media,like_count,comment_count").in("id", ids)) as Row[];
  return ids.map((id) => rows.find((r) => r.id === id)).filter(Boolean).map((r) => toGrid(r!));
}

export async function getExploreGrid() {
  return (must(await supabase.rpc("explore")) as Row[]).map(toGrid);
}

export async function toggleLike(postId: string, like: boolean) {
  const id = await myId();
  if (like) must(await supabase.from("likes").upsert({ user_id: id, post_id: postId }, { ignoreDuplicates: true }));
  else must(await supabase.from("likes").delete().eq("user_id", id).eq("post_id", postId));
}

export async function toggleSave(postId: string, save: boolean) {
  const id = await myId();
  if (save) must(await supabase.from("saves").upsert({ user_id: id, post_id: postId }, { ignoreDuplicates: true }));
  else must(await supabase.from("saves").delete().eq("user_id", id).eq("post_id", postId));
}

export async function getComments(postId: string): Promise<CommentRow[]> {
  const rows = must(
    await supabase
      .from("comments")
      .select("id,body,created_at,profiles(username,avatar_url)")
      .eq("post_id", postId)
      .order("created_at"),
  ) as Row[];
  return rows.map((r) => ({
    id: r.id,
    body: r.body,
    createdAt: r.created_at,
    username: r.profiles?.username,
    avatar: r.profiles?.avatar_url,
  }));
}

export async function addComment(postId: string, body: string) {
  const r = must(await supabase.from("comments").insert({ post_id: postId, body }).select("id,created_at").single()) as Row;
  return { id: r.id as string, createdAt: r.created_at as string };
}

export async function createPost(input: { kind: "post" | "reel"; caption: string; location?: string; media: Uploaded[] }) {
  const post = must(
    await supabase
      .from("posts")
      .insert({ kind: input.kind, caption: input.caption.trim(), location: input.location?.trim() || null })
      .select("id")
      .single(),
  ) as Row;
  must(
    await supabase.from("post_media").insert(
      input.media.map((m, i) => ({
        post_id: post.id,
        url: m.url,
        type: m.type,
        width: m.width,
        height: m.height,
        alt: m.alt,
        position: i,
      })),
    ),
  );
  return post.id as string;
}

/* ---------- Stories ---------- */

export async function getStoryTray(): Promise<TrayItem[]> {
  const rows = must(await supabase.rpc("story_tray")) as Row[];
  return rows.map((r) => ({
    userId: r.user_id,
    username: r.username,
    avatar: r.avatar,
    isMe: r.is_me,
    unseen: r.unseen,
    hasSipsak: r.has_sipsak,
  }));
}

export async function getStoryReels(): Promise<StoryReel[]> {
  const tray = await getStoryTray();
  if (!tray.length) return [];
  const rows = must(
    await supabase
      .from("stories")
      .select("id,kind,url,type,duration_ms,created_at,user_id")
      .in("user_id", tray.map((t) => t.userId))
      .order("created_at"),
  ) as Row[];
  return tray.map((t) => ({
    userId: t.userId,
    username: t.username,
    avatar: t.avatar,
    items: rows
      .filter((r) => r.user_id === t.userId)
      .map((r) => ({ id: r.id, kind: r.kind, url: r.url, type: r.type, durationMs: r.duration_ms, createdAt: r.created_at })),
  }));
}

export async function createStory(input: { kind: "story" | "sipsak"; media: Uploaded }) {
  const m = input.media;
  if (input.kind === "sipsak" && m.type !== "image") throw new Error("Şipşak sadece fotoğraf olabilir.");
  must(
    await supabase.from("stories").insert({
      kind: input.kind,
      url: m.url,
      type: m.type,
      duration_ms: m.type === "video" ? Math.min(Math.max(m.durationMs ?? 15000, 1000), 60000) : 5000,
    }),
  );
}

export async function markStoriesSeen(ids: string[]) {
  const id = await myId();
  await supabase.from("story_views").upsert(
    ids.map((story_id) => ({ story_id, user_id: id })),
    { ignoreDuplicates: true },
  );
}

/* ---------- People ---------- */

export async function getProfile(username: string): Promise<ProfileData | null> {
  const [r] = must(await supabase.rpc("profile_view", { u: username })) as Row[];
  if (!r) return null;
  return {
    id: r.id,
    username: r.username,
    name: r.name,
    bio: r.bio,
    avatar: r.avatar,
    postCount: r.post_count,
    followerCount: r.follower_count,
    followingCount: r.following_count,
    isFollowing: r.is_following,
    followsMe: r.follows_me,
    hasStory: r.has_story,
    isPrivate: !!r.is_private,
    requested: !!r.requested,
    blockedByMe: !!r.blocked_by_me,
  };
}

const toUser = (r: Row): UserRow => ({
  id: r.id,
  username: r.username,
  name: r.name,
  avatar: r.avatar,
  isFollowing: r.is_following ?? false,
  isPrivate: !!r.is_private,
  requested: !!r.requested,
  note: r.note,
});

export async function searchUsers(term: string) {
  return (must(await supabase.rpc("search_users", { term })) as Row[]).map(toUser);
}

export async function getSuggestions() {
  return (must(await supabase.rpc("suggestions")) as Row[]).map(toUser);
}

export async function getFollowList(userId: string, which: "followers" | "following") {
  return (must(await supabase.rpc("follow_list", { uid: userId, which })) as Row[]).map(toUser);
}

export async function toggleFollow(userId: string, follow: boolean) {
  const id = await myId();
  if (follow)
    must(await supabase.from("follows").upsert({ follower_id: id, following_id: userId }, { ignoreDuplicates: true }));
  else must(await supabase.from("follows").delete().eq("follower_id", id).eq("following_id", userId));
}

/** Private accounts: send or withdraw a follow request. */
export async function requestFollow(userId: string, send: boolean) {
  const id = await myId();
  if (send)
    must(await supabase.from("follow_requests").upsert({ requester_id: id, target_id: userId }, { ignoreDuplicates: true }));
  else must(await supabase.from("follow_requests").delete().eq("requester_id", id).eq("target_id", userId));
}

export async function getIncomingRequests(): Promise<FollowRequest[]> {
  const rows = must(await supabase.rpc("incoming_requests")) as Row[];
  return rows.map((r) => ({ id: r.id, username: r.username, name: r.name, avatar: r.avatar, at: r.at }));
}

export async function answerRequest(requesterId: string, accept: boolean) {
  if (accept) must(await supabase.rpc("accept_follow_request", { requester: requesterId }));
  else {
    const id = await myId();
    must(await supabase.from("follow_requests").delete().eq("requester_id", requesterId).eq("target_id", id));
  }
}

export async function getActivity(): Promise<ActivityRow[]> {
  const rows = must(await supabase.rpc("activity")) as Row[];
  return rows.map((r) => ({
    kind: r.kind,
    at: r.at,
    username: r.username,
    avatar: r.avatar,
    postId: r.post_id,
    body: r.body,
    cover: r.cover,
  }));
}

/* ---------- Messages ---------- */

export async function getConversations(): Promise<ConversationRow[]> {
  const rows = must(await supabase.rpc("inbox")) as Row[];
  return rows.map((r) => ({
    id: r.id,
    isGroup: !!r.is_group,
    title: r.title ?? r.username ?? "Sohbet",
    otherId: r.other_id,
    username: r.username,
    avatar: r.avatar,
    memberCount: r.member_count ?? 2,
    lastBody: r.last_body,
    lastSender: r.last_sender,
    lastAt: r.last_at,
    lastFromMe: r.last_from_me,
    unread: r.unread,
  }));
}

/** Chat header + member list. Returns null when the viewer is not a member. */
export async function getConversationInfo(conversationId: string): Promise<ConversationInfo | null> {
  const id = await myId();
  const c = must(
    await supabase.from("conversations").select("id,is_group,name,created_by").eq("id", conversationId).maybeSingle(),
  ) as Row | null;
  if (!c) return null;
  const rows = must(
    await supabase
      .from("conversation_members")
      .select("user_id,profiles(id,username,name,avatar_url)")
      .eq("conversation_id", conversationId),
  ) as Row[];
  const members = rows
    .filter((r) => r.user_id !== id && r.profiles)
    .map((r) => ({ id: r.profiles.id, username: r.profiles.username, name: r.profiles.name, avatar: r.profiles.avatar_url }));
  return { id: c.id, isGroup: !!c.is_group, name: c.name, createdBy: c.created_by, members };
}

/** People you can add to a friend group: everyone you follow plus everyone you already chat with 1:1. */
export async function getGroupCandidates(viewerId: string): Promise<UserRow[]> {
  const [following, convos] = await Promise.all([getFollowList(viewerId, "following"), getConversations()]);
  const seen = new Set(following.map((u) => u.id));
  const fromChats: UserRow[] = convos
    .filter((c) => !c.isGroup && c.otherId && c.username && !seen.has(c.otherId))
    .map((c) => ({
      id: c.otherId!,
      username: c.username!,
      name: c.title,
      avatar: c.avatar,
      isFollowing: false,
      isPrivate: false,
      requested: false,
    }));
  return [...following, ...fromChats];
}

export async function createGroup(name: string, memberIds: string[]) {
  return must(await supabase.rpc("create_group", { group_name: name, members: memberIds })) as string;
}

export async function addGroupMembers(conversationId: string, memberIds: string[]) {
  must(await supabase.rpc("add_group_members", { conv: conversationId, members: memberIds }));
}

export async function renameGroup(conversationId: string, name: string) {
  must(await supabase.rpc("rename_group", { conv: conversationId, new_name: name }));
}

export async function leaveGroup(conversationId: string) {
  must(await supabase.rpc("leave_group", { conv: conversationId }));
}

export async function getUnreadCount() {
  return (must(await supabase.rpc("unread_count")) as number) ?? 0;
}

export async function openConversation(userId: string) {
  return must(await supabase.rpc("open_conversation", { other: userId })) as string;
}

const MSG_COLS = "id,sender_id,body,created_at,post_id,liked_by,image_path";
const toMsg = (r: Row): MessageRow => ({
  id: r.id,
  senderId: r.sender_id,
  body: r.body,
  createdAt: r.created_at,
  postId: r.post_id ?? null,
  imagePath: r.image_path ?? null,
  likedBy: r.liked_by ?? [],
});

export async function getMessages(conversationId: string) {
  const rows = must(
    await supabase.from("messages").select(MSG_COLS).eq("conversation_id", conversationId).order("created_at").limit(500),
  ) as Row[];
  return rows.map(toMsg);
}

export async function sendMessage(
  conversationId: string,
  body: string,
  extra: { postId?: string; imagePath?: string } = {},
) {
  const r = must(
    await supabase
      .from("messages")
      .insert({ conversation_id: conversationId, body, post_id: extra.postId ?? null, image_path: extra.imagePath ?? null })
      .select(MSG_COLS)
      .single(),
  ) as Row;
  return toMsg(r);
}

export async function toggleMessageLike(messageId: string, liked: boolean) {
  must(await supabase.rpc("toggle_message_like", { msg: messageId, liked }));
}

const CHAT_BUCKET = "sohbet";

/** Uploads a photo into the conversation's private folder; only members can read it. Returns the storage path. */
export async function uploadChatPhoto(conversationId: string, file: Blob) {
  const { blob } = await reencodeImage(file);
  const path = `${conversationId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from(CHAT_BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw new Error(friendlyError(error));
  return path;
}

/** Short-lived links (1 hour) for private chat photos. */
export async function signChatPhotos(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const { data, error } = await supabase.storage.from(CHAT_BUCKET).createSignedUrls(paths, 3600);
  if (error) throw new Error(friendlyError(error));
  return Object.fromEntries((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path!, d.signedUrl as string]));
}

/** Small cards for posts shared in chat. Posts the viewer may not see are simply missing. */
export async function getPostPreviews(ids: string[]): Promise<Record<string, PostPreview>> {
  if (!ids.length) return {};
  const rows = must(
    await supabase.from("post_cards").select("id,kind,caption,username,avatar,media").in("id", ids),
  ) as Row[];
  return Object.fromEntries(
    rows.map((r) => [
      r.id,
      { id: r.id, kind: r.kind, caption: r.caption, username: r.username, avatar: r.avatar, cover: r.media?.[0] ?? null },
    ]),
  );
}

/** Everyone you can send a post to: your chats (groups included) first, then people you follow. */
export async function getShareTargets(viewerId: string): Promise<ShareTarget[]> {
  const [convos, following] = await Promise.all([getConversations(), getFollowList(viewerId, "following")]);
  const inChat = new Set(convos.filter((c) => !c.isGroup).map((c) => c.otherId));
  return [
    ...convos
      .filter((c) => c.isGroup || c.otherId)
      .map((c) => ({
        key: `c:${c.id}`,
        conversationId: c.id,
        title: c.title,
        subtitle: c.isGroup ? `${c.memberCount} kişilik grup` : c.username ?? "",
        avatar: c.avatar,
        username: c.username ?? c.title,
        isGroup: c.isGroup,
      })),
    ...following
      .filter((u) => !inChat.has(u.id))
      .map((u) => ({ key: `u:${u.id}`, userId: u.id, title: u.name, subtitle: u.username, avatar: u.avatar, username: u.username, isGroup: false })),
  ];
}

export async function sharePost(postId: string, targets: ShareTarget[], note: string) {
  const text = note.trim().slice(0, 2000);
  for (const t of targets) {
    const conv = t.conversationId ?? (await openConversation(t.userId!));
    await sendMessage(conv, "", { postId });
    if (text) await sendMessage(conv, text);
  }
}

/* ---------- Blocking & account ---------- */

export async function blockUser(userId: string) {
  const id = await myId();
  must(await supabase.from("blocks").upsert({ blocker_id: id, blocked_id: userId }, { ignoreDuplicates: true }));
}

export async function unblockUser(userId: string) {
  const id = await myId();
  must(await supabase.from("blocks").delete().eq("blocker_id", id).eq("blocked_id", userId));
}

export async function getBlockedUsers(): Promise<UserRow[]> {
  const rows = must(await supabase.rpc("blocked_users")) as Row[];
  return rows.map((r) => ({ ...toUser(r), isFollowing: false }));
}

/**
 * Permanently deletes the signed-in account: first the user's uploaded files,
 * then (in the database) the account and everything linked to it.
 */
export async function deleteMyAccount() {
  const id = await myId();
  const bucket = supabase.storage.from(MEDIA_BUCKET);
  for (;;) {
    const { data, error } = await bucket.list(id, { limit: 1000 });
    if (error) throw new Error(friendlyError(error));
    if (!data?.length) break;
    const { error: rmError } = await bucket.remove(data.map((f) => `${id}/${f.name}`));
    if (rmError) throw new Error(friendlyError(rmError));
    if (data.length < 1000) break;
  }
  must(await supabase.rpc("delete_my_account"));
  await supabase.auth.signOut();
}

export async function markRead(conversationId: string) {
  const id = await myId();
  await supabase
    .from("conversation_members")
    .update({ last_read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .eq("user_id", id);
}

/** Live new messages for one conversation. Returns an unsubscribe function. */
export function subscribeMessages(
  conversationId: string,
  onMessage: (m: MessageRow) => void,
  onUpdate?: (m: MessageRow) => void,
) {
  const filter = `conversation_id=eq.${conversationId}`;
  const channel = supabase
    .channel(`sohbet:${conversationId}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter }, (payload) =>
      onMessage(toMsg(payload.new as Row)),
    )
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages", filter }, (payload) =>
      onUpdate?.(toMsg(payload.new as Row)),
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

/* ---------- Uploads ---------- */

const MAX_BYTES = 50 * 1024 * 1024;

/**
 * Photos are redrawn on a canvas before upload: this resizes them and drops EXIF data
 * (including GPS location) for privacy. Videos go up as they are.
 */
export async function uploadMedia(file: Blob, opts: { onProgress?: (p: number) => void } = {}): Promise<Uploaded> {
  const id = await myId();
  const isVideo = file.type.startsWith("video/");
  let body: Blob = file;
  let width: number | null = null;
  let height: number | null = null;
  let ext = "jpg";

  if (isVideo) {
    if (file.size > MAX_BYTES) throw new Error("Video 50 MB'tan büyük olamaz.");
    ext = file.type === "video/quicktime" ? "mov" : file.type === "video/webm" ? "webm" : "mp4";
  } else if (file.type.startsWith("image/")) {
    const out = await reencodeImage(file);
    body = out.blob;
    width = out.width;
    height = out.height;
  } else {
    throw new Error("Bu dosya türü desteklenmiyor. Fotoğraf ya da video seç.");
  }

  const path = `${id}/${crypto.randomUUID()}.${ext}`;
  opts.onProgress?.(0.1);
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, body, {
    contentType: isVideo ? file.type : "image/jpeg",
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw new Error(friendlyError(error));
  opts.onProgress?.(1);
  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, type: isVideo ? "video" : "image", width, height, alt: "" };
}

async function reencodeImage(file: Blob, max = 1440): Promise<{ blob: Blob; width: number; height: number }> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("Bu fotoğraf okunamadı. JPG ya da PNG dene.");
  }
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
  if (!blob) throw new Error("Fotoğraf hazırlanamadı. Tekrar dene.");
  return { blob, width: w, height: h };
}

export function videoDuration(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      resolve(Number.isFinite(v.duration) ? Math.round(v.duration * 1000) : undefined);
      URL.revokeObjectURL(v.src);
    };
    v.onerror = () => resolve(undefined);
    v.src = URL.createObjectURL(file);
  });
}
