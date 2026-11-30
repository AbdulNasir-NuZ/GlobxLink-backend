"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type AdminNavItem = {
  href: string;
  label: string;
};

export default function AdminNavigation({
  items,
  label,
}: {
  items: AdminNavItem[];
  label: string;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label={label} className="admin-navigation">
      {items.map((item, index) => {
        const active = item.href === "/admin"
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={active ? "active" : undefined}
            href={item.href}
            key={item.href}
          >
            <span aria-hidden="true" className="nav-icon">{String(index + 1).padStart(2, "0")}</span>
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
