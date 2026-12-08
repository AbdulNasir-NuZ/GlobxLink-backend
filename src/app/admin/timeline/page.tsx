import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { formatDate } from "@/lib/format";
import { eventSources, eventTypes, optionList, timelineTracks } from "@/lib/options";
import { EmptyRow, FilterBar, PageHeader, Pagination, Pill, TransactionLink, pageNumber, searchTerm } from "../ui/parts";

const PAGE_SIZE = 30;

export default async function TimelinePage({ searchParams }: { searchParams: Promise<{ q?: string; track?: string; source?: string; type?: string; page?: string }> }) {
  const params = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const locale = languageLocale(language);
  const supabase = await createServerSupabase();
  const page = pageNumber(params.page);
  const term = searchTerm(params.q);

  let query = supabase
    .from("transaction_events")
    .select("id,transaction_id,track,event_type,goods_step,title,event_date,source_type,description,transactions(id,reference)", { count: "exact" })
    .order("event_date", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (term) query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
  if (params.track && (timelineTracks as readonly string[]).includes(params.track)) query = query.eq("track", params.track);
  if (params.source && (eventSources as readonly string[]).includes(params.source)) query = query.eq("source_type", params.source);
  if (params.type && (eventTypes as readonly string[]).includes(params.type)) query = query.eq("event_type", params.type);
  const { data: events, count, error } = await query;
  const filtered = Boolean(term || params.track || params.source || params.type);

  return (
    <div>
      <PageHeader eyebrow={t("History")} title={t("Transaction timeline")}
        intro={t("Events across all transactions, newest first. Add or correct events from a transaction record.")} />
      <FilterBar basePath="/admin/timeline" values={params} fields={[
        { kind: "search", name: "q", label: t("Search"), placeholder: t("Search event title or description") },
        { kind: "select", name: "track", label: t("Track"), options: optionList(timelineTracks, t) },
        { kind: "select", name: "source", label: t("Source"), options: optionList(eventSources, t) },
        { kind: "select", name: "type", label: t("Event"), options: optionList(eventTypes, t) },
      ]} />
      {error ? <p className="form-error" role="alert">{error.message}</p> : null}
      <div className="data-card">
        <table className="data-table wrap">
          <thead><tr><th>{t("Transaction")}</th><th>{t("Track")}</th><th>{t("Event")}</th><th>{t("Event date")}</th><th>{t("Source")}</th><th>{t("Description")}</th><th></th></tr></thead>
          <tbody>
            {(events ?? []).map((item) => {
              const transaction = item.transactions as unknown as { id: string; reference: string } | null;
              return (
                <tr key={item.id}>
                  <td><TransactionLink id={transaction?.id ?? item.transaction_id} reference={transaction?.reference} /></td>
                  <td><Pill value={item.track} label={t(item.track)} tone={item.track === "goods" ? "info" : "neutral"} /></td>
                  <td className="text-cell"><strong>{item.title}</strong><br /><span className="cell-sub">{t(item.goods_step || item.event_type)}</span></td>
                  <td>{formatDate(item.event_date, locale)}</td>
                  <td>{t(item.source_type)}</td>
                  <td className="text-cell">{item.description || "—"}</td>
                  <td>{item.transaction_id ? <Link className="ref-link" href={`/admin/transactions/${item.transaction_id}?tab=timeline`}>{t("Open")}</Link> : null}</td>
                </tr>
              );
            })}
            {!events?.length && <EmptyRow colSpan={7}>{filtered ? t("No events match these filters.") : t("No events recorded yet. Add events from the Timeline tab of a transaction record.")}</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pagination basePath="/admin/timeline" params={params} page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </div>
  );
}
