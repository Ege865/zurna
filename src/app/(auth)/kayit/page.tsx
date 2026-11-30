import type { Metadata } from "next";
import { AuthForm } from "../AuthForm";

export const metadata: Metadata = { title: "Kaydol" };

export default function SignupPage() {
  return (
    <main className="safe-top grid min-h-dvh place-items-center px-4 py-8">
      <AuthForm mode="signup" />
    </main>
  );
}
