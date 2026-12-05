"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminLanguagePicker from "../admin/AdminLanguagePicker";
import type { AdminLanguage } from "@/lib/admin-languages";

export type LoginText = Record<
  "eyebrow" | "title" | "email" | "password" | "submit" | "submitting" | "failed" | "notConfigured" | "home" | "language",
  string
> & { errors: Record<string, string> };

export default function LoginForm({
  language,
  next,
  supabaseConfigured,
  text,
}: {
  language: AdminLanguage;
  next: string;
  supabaseConfigured: boolean;
  text: LoginText;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    if (!supabaseConfigured) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error ? (text.errors[body.error] ?? body.error) : text.failed);
        setLoading(false);
        return;
      }
      // The workspace is a route handler, not a React page, so it needs a full load.
      if (next.startsWith("/workspace")) {
        window.location.assign(next);
        return;
      }
      router.replace(next);
      router.refresh();
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : text.failed);
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <div className="public-topbar">
        <Link href="/">{text.home}</Link>
        <AdminLanguagePicker currentLanguage={language} label={text.language} />
      </div>
      <form className="login-card" onSubmit={signIn}>
        <Image alt="GlobxLink" className="login-brand-logo" height={85} priority src="/globxlink-logo.png" width={170} />
        <span className="eyebrow">{text.eyebrow}</span>
        <h1>{text.title}</h1>
        {!supabaseConfigured && <p className="setup-warning" role="status">{text.notConfigured}</p>}
        <label>{text.email}<input autoComplete="username" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>{text.password}<input autoComplete="current-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" type="submit" disabled={loading || !supabaseConfigured}>
          {loading ? text.submitting : text.submit}
        </button>
      </form>
    </main>
  );
}
