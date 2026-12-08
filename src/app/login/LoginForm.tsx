"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminLanguagePicker from "../admin/AdminLanguagePicker";
import BrandLogo from "../BrandLogo";
import type { AdminLanguage } from "@/lib/admin-languages";

export type LoginText = Record<
  "eyebrow" | "title" | "email" | "password" | "submit" | "submitting" | "failed" | "notConfigured" | "home" | "language",
  string
> & { errors: Record<string, string> };
export type LoginMode = "admin" | "user";

export default function LoginForm({
  language,
  mode,
  next,
  supabaseConfigured,
  text,
}: {
  language: AdminLanguage;
  mode: LoginMode;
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
        body: JSON.stringify({ email, password, mode }),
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
        <Link aria-label={text.home} className="public-home-link" href="/" title={text.home}>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="m3 10 9-7 9 7M5 9.5V21h14V9.5M9 21v-7h6v7" />
          </svg>
        </Link>
        <AdminLanguagePicker currentLanguage={language} label={text.language} />
      </div>
      <form className="login-card" onSubmit={signIn}>
        <BrandLogo className="login-brand-logo" height={360} priority width={684} />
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
