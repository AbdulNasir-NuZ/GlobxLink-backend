import Image from "next/image";
import { redirect } from "next/navigation";
import { signOut } from "@/app/auth-actions";
import { createServerSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export default async function UserDashboard() {
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role,active")
    .eq("id", auth.user.id)
    .maybeSingle();
  if (error) throw new Error(`Could not verify account access: ${error.message}`);
  if (!profile?.active) redirect("/login");
  if (profile.role !== "user") redirect(profile.role === "admin" ? "/admin" : "/workspace");

  return (
    <main className="setup-page">
      <section className="setup-card">
        <Image alt="GlobxLink" className="setup-logo" height={85} priority src="/globxlink-logo.png" width={170} />
        <span className="eyebrow">GlobxLink account</span>
        <h1>Your dashboard</h1>
        <p>You are signed in as {auth.user.email}. Your account has standard user access.</p>
        <form action={signOut}>
          <button className="primary-button" type="submit">Sign out</button>
        </form>
      </section>
    </main>
  );
}
