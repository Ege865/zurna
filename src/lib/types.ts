export type Media = { url: string; type: "image" | "video"; width: number | null; height: number | null; alt: string };

export type FeedPost = {
  id: string;
  kind: "post" | "reel";
  caption: string;
  location: string | null;
  createdAt: string;
  authorId: string;
  username: string;
  avatar: string | null;
  likeCount: number;
  commentCount: number;
  liked: boolean;
  saved: boolean;
  media: Media[];
};

export type GridPost = { id: string; kind: string; cover: Media | null; multi: boolean; likeCount: number; commentCount: number };

export type Viewer = { id: string; username: string; name: string; bio: string; avatar: string | null; isPrivate: boolean };

export type TrayItem = { userId: string; username: string; avatar: string | null; isMe: boolean; unseen: boolean; hasSipsak: boolean };

export type StoryItem = { id: string; kind: "story" | "sipsak"; url: string; type: "image" | "video"; durationMs: number; createdAt: string };
export type StoryReel = { userId: string; username: string; avatar: string | null; items: StoryItem[] };

export type ProfileData = {
  id: string;
  username: string;
  name: string;
  bio: string;
  avatar: string | null;
  postCount: number;
  followerCount: number;
  followingCount: number;
  isFollowing: boolean;
  followsMe: boolean;
  hasStory: boolean;
  isPrivate: boolean;
  requested: boolean;
  blockedByMe: boolean;
};

export type UserRow = {
  id: string;
  username: string;
  name: string;
  avatar: string | null;
  isFollowing: boolean;
  isPrivate: boolean;
  requested: boolean;
  note?: string;
};

export type FollowRequest = { id: string; username: string; name: string; avatar: string | null; at: string };

export type CommentRow = { id: string; body: string; createdAt: string; username: string; avatar: string | null };

export type ConversationRow = {
  id: string;
  isGroup: boolean;
  title: string;
  otherId: string | null;
  username: string | null;
  avatar: string | null;
  memberCount: number;
  lastBody: string | null;
  lastSender: string | null;
  lastAt: string | null;
  lastFromMe: boolean;
  unread: boolean;
};

export type Peer = { id: string; username: string; name: string; avatar: string | null };

/** A chat: either 1:1 (peer) or a friend group. `members` excludes the viewer. */
export type ConversationInfo = { id: string; isGroup: boolean; name: string | null; createdBy: string | null; members: Peer[] };
export type MessageRow = {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
  postId: string | null;
  imagePath: string | null;
  likedBy: string[];
};

export type PostPreview = { id: string; kind: string; caption: string; username: string; avatar: string | null; cover: Media | null };

/** A place a post can be sent: an existing chat (1:1 or group) or a person you follow without a chat yet. */
export type ShareTarget = {
  key: string;
  conversationId?: string;
  userId?: string;
  title: string;
  subtitle: string;
  avatar: string | null;
  username: string;
  isGroup: boolean;
};

export type ActivityRow = {
  kind: "like" | "comment" | "follow";
  at: string;
  username: string;
  avatar: string | null;
  postId: string | null;
  body: string | null;
  cover: string | null;
};

export type Uploaded = { url: string; type: "image" | "video"; width: number | null; height: number | null; alt: string; durationMs?: number };
