/**
 * GitHub Pages serves fixed files only, so per-item pages use query strings
 * (/u?ad=elif.k) instead of path segments (/u/elif.k).
 */
const q = (base: string, params: Record<string, string>) => `${base}?${new URLSearchParams(params)}`;

export const routes = {
  home: "/",
  explore: (term?: string) => (term ? q("/kesfet", { q: term }) : "/kesfet"),
  reels: "/reels",
  create: (tur?: "hikaye" | "reels") => (tur ? q("/olustur", { tur }) : "/olustur"),
  sipsak: "/sipsak",
  profile: (username: string, sekme?: "reels" | "kaydedilen") =>
    q("/u", sekme ? { ad: username, sekme } : { ad: username }),
  followList: (username: string, tur: "takipciler" | "takip") => q("/u/liste", { ad: username, tur }),
  post: (id: string) => q("/p", { id }),
  story: (userId: string) => q("/hikaye", { k: userId }),
  inbox: "/mesajlar",
  chat: (id: string) => q("/mesajlar/sohbet", { id }),
  newGroup: "/mesajlar/yeni-grup",
  groupInfo: (id: string) => q("/mesajlar/grup", { id }),
  activity: "/bildirimler",
  settings: "/ayarlar",
  blocked: "/ayarlar/engellenenler",
  kvkk: "/kvkk",
  login: "/giris",
  signup: "/kayit",
};

/** Prefix for raw asset URLs (Link and router add it on their own). */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const asset = (path: string) => `${BASE_PATH}${path}`;
