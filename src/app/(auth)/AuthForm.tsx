"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { supabase, isConfigured } from "@/lib/supabase";
import { friendlyError, usernameAvailable } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { asset, routes } from "@/lib/routes";
import { Wordmark } from "@/components/Wordmark";

type Field = { name: string; label: string; type?: string; autoComplete: string; inputMode?: "email" | "text" };
type FormState = { error?: string; info?: string; fields?: Record<string, string> } | undefined;

const LOGIN: Field[] = [
  { name: "email", label: "E-posta", type: "email", autoComplete: "email", inputMode: "email" },
  { name: "password", label: "Şifre", type: "password", autoComplete: "current-password" },
];

const USERNAME = /^[a-z0-9._]{3,24}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function login(form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const fields = { email };
  if (!email || !password) return { error: "E-postanı ve şifreni yaz.", fields };
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: friendlyError(error), fields };
  return undefined;
}

async function signup(form: FormData): Promise<FormState> {
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const email = get("email").toLowerCase();
  const name = get("name");
  const username = get("username").toLowerCase();
  const password = String(form.get("password") ?? "");
  const fields = { email, name, username };
  if (!EMAIL.test(email)) return { error: "Geçerli bir e-posta yaz.", fields };
  if (name.length < 2) return { error: "Adın en az 2 harf olmalı.", fields };
  if (!USERNAME.test(username))
    return { error: "Kullanıcı adı 3–24 karakter olmalı; sadece küçük harf, rakam, nokta ve alt çizgi.", fields };
  if (password.length < 8) return { error: "Şifre en az 8 karakter olmalı.", fields };
  if (form.get("kvkk") !== "on") return { error: "Devam etmek için KVKK aydınlatma metnini okuduğunu onayla.", fields };
  try {
    if (!(await usernameAvailable(username))) return { error: "Bu kullanıcı adı alınmış. Başka bir tane dene.", fields };
  } catch (e) {
    return { error: friendlyError(e), fields };
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username, name }, emailRedirectTo: `${location.origin}${asset("/")}` },
  });
  if (error) return { error: friendlyError(error), fields };
  if (!data.session)
    return { info: `Neredeyse bitti: ${email} adresine bir doğrulama bağlantısı gönderdik. Bağlantıya dokununca giriş yapmış olacaksın.`, fields };
  return undefined;
}
const SIGNUP: Field[] = [
  { name: "email", label: "E-posta", type: "email", autoComplete: "email", inputMode: "email" },
  { name: "name", label: "Ad soyad", autoComplete: "name" },
  { name: "username", label: "Kullanıcı adı", autoComplete: "username" },
  { name: "password", label: "Şifre (en az 8 karakter)", type: "password", autoComplete: "new-password" },
];

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const { status } = useAuth();
  const [state, setState] = useState<FormState>(
    isConfigured ? undefined : { error: "Supabase bağlantısı ayarlanmadı. README'deki adımları izle." },
  );
  const [pending, setPending] = useState(false);
  const errId = useId();
  const fields = mode === "login" ? LOGIN : SIGNUP;

  useEffect(() => {
    if (status === "signedIn") router.replace(routes.home);
  }, [status, router]);

  async function action(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    const form = new FormData(e.currentTarget);
    try {
      setState(await (mode === "login" ? login(form) : signup(form)));
    } catch (err) {
      setState({ error: friendlyError(err) });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="w-full max-w-[350px]">
      <div className="px-6 pt-10 pb-6 sm:rounded-sm sm:border sm:border-line">
        <h1 className="mb-2 text-center">
          <Wordmark className="!text-[2.6rem]" />
        </h1>
        {mode === "signup" && (
          <p className="mb-5 text-center text-[15px] font-semibold text-muted">
            Arkadaşlarının fotoğraflarını ve videolarını görmek için kaydol.
          </p>
        )}
        <form onSubmit={action} className="mt-6 space-y-2" noValidate aria-describedby={state?.error ? errId : undefined}>
          {fields.map((f) => (
            <FloatingInput key={f.name} field={f} defaultValue={state?.fields?.[f.name]} invalid={!!state?.error} />
          ))}
          {mode === "signup" && (
            <label className="flex items-start gap-2.5 pt-2 text-left text-[13px] leading-snug">
              <input type="checkbox" name="kvkk" required className="mt-0.5 size-[18px] shrink-0 accent-[var(--accent)]" />
              <span>
                <Link href={routes.kvkk} className="font-semibold text-accent-text underline">
                  KVKK aydınlatma metnini
                </Link>{" "}
                okudum; kişisel verilerimin bu metinde anlatıldığı şekilde işleneceğini biliyorum.
              </span>
            </label>
          )}
          <button
            type="submit"
            disabled={pending}
            className="mt-3 h-11 w-full rounded-lg bg-accent font-semibold text-white transition-colors hover:bg-accent-press disabled:opacity-60"
          >
            {pending ? "Bekle…" : mode === "login" ? "Giriş yap" : "Kaydol"}
          </button>
          {state?.error && (
            <p id={errId} role="alert" className="pt-2 text-center text-[13px] text-like">
              {state.error}
            </p>
          )}
          {state?.info && (
            <p role="status" className="rounded-lg bg-elev-2 px-3 py-3 text-center text-[13px]">
              {state.info}
            </p>
          )}
        </form>
        {mode === "signup" && (
          <p className="mt-4 text-center text-xs text-muted">Looply şu an test sürümündedir.</p>
        )}
      </div>
      <p className="mt-3 py-5 text-center sm:rounded-sm sm:border sm:border-line">
        {mode === "login" ? (
          <>
            Hesabın yok mu?{" "}
            <Link href="/kayit" className="font-semibold text-accent-text">
              Kaydol
            </Link>
          </>
        ) : (
          <>
            Hesabın var mı?{" "}
            <Link href="/giris" className="font-semibold text-accent-text">
              Giriş yap
            </Link>
          </>
        )}
      </p>
    </div>
  );
}

function FloatingInput({ field, defaultValue, invalid }: { field: Field; defaultValue?: string; invalid: boolean }) {
  const id = useId();
  const [value, setValue] = useState(defaultValue ?? "");
  const [show, setShow] = useState(false);
  const isPw = field.type === "password";
  const filled = value.length > 0;

  return (
    <div className="relative">
      <label
        htmlFor={id}
        className={`pointer-events-none absolute left-2.5 text-muted transition-all ${
          filled ? "top-1 text-[11px]" : "top-1/2 -translate-y-1/2 text-[13px]"
        }`}
      >
        {field.label}
      </label>
      <input
        id={id}
        name={field.name}
        type={isPw && !show ? "password" : isPw ? "text" : field.type ?? "text"}
        inputMode={field.inputMode}
        autoComplete={field.autoComplete}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-invalid={invalid || undefined}
        className={`h-[46px] w-full rounded-[4px] border border-line bg-elev-2 px-2.5 text-[15px] outline-none focus:border-muted ${
          filled ? "pt-3.5" : ""
        } ${isPw ? "pr-14" : ""}`}
      />
      {isPw && filled && (
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Şifreyi gizle" : "Şifreyi göster"}
          aria-pressed={show}
          className="absolute top-0 right-0 grid h-[46px] w-12 place-items-center text-fg"
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      )}
    </div>
  );
}
