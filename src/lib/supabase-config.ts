function isConfiguredValue(value: string | undefined) {
  return Boolean(value && value.trim() && !/(your-|placeholder|example)/i.test(value));
}

export function getSupabasePublicConfig() {
  // The NEXT_PUBLIC_ names are still accepted for existing deployments.
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (typeof url !== "string" || typeof key !== "string") return null;
  if (!isConfiguredValue(url) || !isConfiguredValue(key)) return null;

  try {
    const parsedUrl = new URL(url);
    const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
    if (parsedUrl.protocol !== "https:" && !(parsedUrl.protocol === "http:" && localHosts.has(parsedUrl.hostname))) {
      return null;
    }
  } catch {
    return null;
  }

  return { url, key };
}

export function hasSupabasePublicConfig() {
  return getSupabasePublicConfig() !== null;
}

export function getSupabaseServerKey() {
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  return isConfiguredValue(key) ? key : null;
}

export function hasSupabaseAdminConfig() {
  return hasSupabasePublicConfig() && getSupabaseServerKey() !== null;
}
