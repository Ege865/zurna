import type { Metadata } from "next";
import { AuthForm } from "../AuthForm";

export const metadata: Metadata = { title: "Giriş yap" };

export default function LoginPage() {
  return (
    <main className="safe-top grid min-h-dvh place-items-center px-4 py-8">
      <AuthForm mode="login" />
    </main>
  );
}
