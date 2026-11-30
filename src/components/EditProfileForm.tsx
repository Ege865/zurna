"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { updateProfile, uploadMedia, usernameAvailable } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { routes } from "@/lib/routes";
import type { Viewer } from "@/lib/types";
import { Avatar } from "./Avatar";

const USERNAME = /^[a-z0-9._]{3,24}$/;

export function EditProfileForm({ viewer }: { viewer: Viewer }) {
  const router = useRouter();
  const { refreshViewer } = useAuth();
  const [name, setName] = useState(viewer.name);
  const [username, setUsername] = useState(viewer.username);
  const [bio, setBio] = useState(viewer.bio);
  const [avatar, setAvatar] = useState(viewer.avatar);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const ids = { name: useId(), username: useId(), bio: useId(), err: useId() };

  async function pick(f: File | undefined) {
    if (!f) return;
    setUploading(true);
    setError(null);
    try {
      const up = await uploadMedia(f);
      setAvatar(up.url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const u = username.trim().toLowerCase();
    const n = name.trim();
    setError(null);
    if (n.length < 2) return setError("Adın en az 2 harf olmalı.");
    if (!USERNAME.test(u))
      return setError("Kullanıcı adı 3–24 karakter olmalı; sadece küçük harf, rakam, nokta ve alt çizgi.");
    setSaving(true);
    try {
      if (u !== viewer.username && !(await usernameAvailable(u))) throw new Error("Bu kullanıcı adı alınmış.");
      await updateProfile({ name: n, username: u, bio: bio.trim().slice(0, 150), avatar });
      await refreshViewer();
      router.push(routes.profile(u));
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  const field = "h-11 w-full rounded-lg border border-line bg-bg px-3 text-[15px] outline-none focus:border-muted";

  return (
    <form onSubmit={submit} noValidate className="space-y-5 px-4 py-6" aria-describedby={error ? ids.err : undefined}>
      <div className="flex items-center gap-4 rounded-2xl bg-elev-2 p-4">
        <Avatar src={avatar} username={viewer.username} size={60} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{viewer.username}</p>
          <p className="truncate text-muted">{viewer.name}</p>
        </div>
        <button
          type="button"
          onClick={() => file.current?.click()}
          disabled={uploading}
          className="h-9 rounded-lg bg-accent px-3 text-[13px] font-semibold text-white disabled:opacity-60"
        >
          {uploading ? "Yükleniyor…" : "Fotoğrafı değiştir"}
        </button>
        <input
          ref={file}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => pick(e.target.files?.[0])}
        />
      </div>

      <div>
        <label htmlFor={ids.name} className="mb-1.5 block font-semibold">
          Ad
        </label>
        <input id={ids.name} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="name" className={field} />
      </div>
      <div>
        <label htmlFor={ids.username} className="mb-1.5 block font-semibold">
          Kullanıcı adı
        </label>
        <input
          id={ids.username}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          maxLength={24}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className={field}
        />
      </div>
      <div>
        <label htmlFor={ids.bio} className="mb-1.5 block font-semibold">
          Biyografi
        </label>
        <textarea
          id={ids.bio}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={150}
          rows={3}
          className="w-full resize-none rounded-lg border border-line bg-bg px-3 py-2.5 text-[15px] outline-none focus:border-muted"
        />
        <p className="tabular mt-1 text-right text-xs text-muted">{bio.length}/150</p>
      </div>
      {error && (
        <p id={ids.err} role="alert" className="text-[13px] text-like">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={saving || uploading}
        className="h-11 w-full rounded-lg bg-accent font-semibold text-white hover:bg-accent-press disabled:opacity-60"
      >
        {saving ? "Kaydediliyor…" : "Kaydet"}
      </button>
    </form>
  );
}
