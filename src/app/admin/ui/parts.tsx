import Link from "next/link";
import type { ReactNode } from "react";
import { statusTone } from "@/lib/format";

/** A coloured status label. `value` is the stored value; `label` its translated text. */
export function Pill({ value, label, tone }: { value: string | null | undefined; label: string; tone?: ReturnType<typeof statusTone> }) {
  if (!value) return <span className="muted">—</span>;
  return <span className={`status tone-${tone ?? statusTone(value)}`}>{label}</span>;
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return <tr className="empty-row"><td colSpan={colSpan}>{children}</td></tr>;
}

export function PageHeader({ eyebrow, title, intro, actions }: { eyebrow: string; title: string; intro?: string; actions?: ReactNode }) {
  return (
    <header className="page-header">
      <div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{intro ? <p className="page-intro">{intro}</p> : null}</div>
      {actions ? <div className="header-actions">{actions}</div> : null}
    </header>
  );
}

export type FilterField =
  | { kind: "search"; name: string; label: string; placeholder?: string }
  | { kind: "select"; name: string; label: string; options: ReadonlyArray<readonly [string, string]> };

/** A filter bar submitted as a plain GET form, so filters live in the URL and survive reloads. */
export function FilterBar({
  fields,
  values,
  basePath,
  resetLabel = "Clear",
  applyLabel = "Apply",
}: {
  fields: FilterField[];
  values: Record<string, string | undefined>;
  basePath: string;
  resetLabel?: string;
  applyLabel?: string;
}) {
  const active = fields.some((field) => values[field.name]);
  return (
    <form className="filter-bar" method="get" action={basePath}>
      {fields.map((field) => field.kind === "search" ? (
        <label key={field.name} className="filter-search">
          <span className="sr-only">{field.label}</span>
          <input type="search" name={field.name} defaultValue={values[field.name] ?? ""} placeholder={field.placeholder ?? field.label} />
        </label>
      ) : (
        <label key={field.name}>
          <span className="sr-only">{field.label}</span>
          <select name={field.name} defaultValue={values[field.name] ?? ""}>
            <option value="">{field.label}: all</option>
            {field.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      ))}
      <button className="secondary-button" type="submit">{applyLabel}</button>
      {active ? <Link className="clear-link" href={basePath}>{resetLabel}</Link> : null}
    </form>
  );
}

/** Previous / next links that keep the current filters. */
export function Pagination({
  basePath,
  params,
  page,
  pageSize,
  total,
}: {
  basePath: string;
  params: Record<string, string | undefined>;
  page: number;
  pageSize: number;
  total: number;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const href = (target: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) if (value && key !== "page") query.set(key, value);
    if (target > 1) query.set("page", String(target));
    const text = query.toString();
    return text ? `${basePath}?${text}` : basePath;
  };
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(total, page * pageSize);
  return (
    <nav className="pagination" aria-label="Pages">
      <span className="muted">{from}–{to} of {total}</span>
      <span>
        {page > 1 ? <Link className="secondary-button" href={href(page - 1)}>← Previous</Link> : null}
        {page < pages ? <Link className="secondary-button" href={href(page + 1)}>Next →</Link> : null}
      </span>
    </nav>
  );
}

/** Reads ?page= as a positive integer. */
export function pageNumber(value: string | undefined) {
  const parsed = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 10000) : 1;
}

/** Escapes characters PostgREST treats specially inside an or() / ilike filter. */
export function searchTerm(value: string | undefined) {
  return (value ?? "").replace(/[%_,()*\\]/g, " ").trim().slice(0, 80);
}

export function TransactionLink({ id, reference }: { id: string | null | undefined; reference: string | null | undefined }) {
  if (!id) return <span className="muted">—</span>;
  return <Link className="ref-link" href={`/admin/transactions/${id}`}>{reference || "Open"}</Link>;
}
