"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { hasSupabasePublicConfig } from "@/lib/supabase-config";

export default function LoginPage() {
  const router = useRouter();
  const supabaseConfigured = hasSupabasePublicConfig();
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
        setError(body?.error ?? "Sign-in failed. Please try again.");
        setLoading(false);
        return;
      }
      // Only same-site paths: "//host" or "/\\host" would leave the site.
      const requested = new URLSearchParams(window.location.search).get("next") ?? "";
      const next = /^\/(?![/\\])/.test(requested) ? requested : "/admin";
      router.replace(next);
      router.refresh();
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : "Sign-in failed. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={signIn}>
        <Image alt="GlobxLink" className="login-brand-logo" height={85} priority src="/globxlink-logo.png" width={170} />
        <span className="eyebrow">Internal workspace</span>
        <h1>Sign in</h1>
        {!supabaseConfigured && (
          <p className="setup-warning" role="status">
            Supabase is not configured. Copy <code>.env.example</code> to <code>.env.local</code>, add your project URL and anon key, then restart the server.
          </p>
        )}
        <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" type="submit" disabled={loading || !supabaseConfigured}>
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}
