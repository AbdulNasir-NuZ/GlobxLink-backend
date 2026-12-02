import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";

type Row = Record<string, unknown> | null;
const ignoredFields = new Set(["updated_at", "updated_by", "created_at"]);

/** A short "field: old → new" summary of what an audited change did. */
function describeChange(previous: Row, next: Row, details: Row) {
  if (details && Object.keys(details).length) return JSON.stringify(details);
  if (!previous || !next) return "";
  const changes: string[] = [];
  for (const key of Object.keys(next)) {
    if (ignoredFields.has(key)) continue;
    const before = JSON.stringify(previous[key] ?? null);
    const after = JSON.stringify(next[key] ?? null);
    if (before !== after) changes.push(`${key}: ${before.slice(0, 60)} → ${after.slice(0, 60)}`);
  }
  return changes.slice(0, 8).join("; ") + (changes.length > 8 ? ` (+${changes.length - 8})` : "");
}

export default async function AuditPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  // Row-level security limits the audit log to administrators.
  const { data: events } = await supabase
    .from("audit_log")
    .select("id,entity_type,entity_id,action,details,previous_value,new_value,at,created_at,actor:profiles(display_name)")
    .order("at", { ascending: false })
    .limit(250);
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Immutable history")}</span><h1>{t("Audit log")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Action")}</th><th>{t("Entity")}</th><th>{t("Actor")}</th><th>{t("Changes")}</th><th>{t("Time")}</th></tr></thead><tbody>
        {(events || []).map((item) => {
          const actor = item.actor as unknown as { display_name: string | null } | null;
          const when = item.at || item.created_at;
          return <tr key={item.id}><td><strong>{t(item.action)}</strong></td><td>{t(item.entity_type)}</td><td>{actor?.display_name || "-"}</td><td style={{ maxWidth: 480, overflowWrap: "anywhere" }}>{describeChange(item.previous_value as Row, item.new_value as Row, item.details as Row) || "-"}</td><td>{new Date(when).toLocaleString(languageLocale(language))}</td></tr>;
        })}
      </tbody></table></div>
    </div>
  );
}
