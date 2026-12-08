"use client";

import { usePathname } from "next/navigation";
import AdminNavigation, { type AdminNavItem } from "./AdminNavigation";

export default function AdminMoreTools({ items, label, title }: { items: AdminNavItem[]; label: string; title: string }) {
  const pathname = usePathname();
  const active = items.some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));

  return (
    <details className="admin-more-tools" open={active || undefined}>
      <summary>
        <svg aria-hidden="true" className="more-tools-icon" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg>
        <span>{title}</span>
        <svg aria-hidden="true" className="more-tools-chevron" viewBox="0 0 24 24"><path d="m8 10 4 4 4-4" /></svg>
      </summary>
      <AdminNavigation items={items} label={label} />
    </details>
  );
}
