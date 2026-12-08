"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type AdminNavItem = {
  href: string;
  label: string;
};

function NavigationIcon({ href }: { href: string }) {
  let shape;
  if (href === "/admin") shape = <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>;
  else if (href.startsWith("/admin/enquiries")) shape = <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>;
  else if (href.startsWith("/admin/transactions")) shape = <><path d="M7 7h13l-3-3M17 17H4l3 3" /><path d="M20 7v5M4 17v-5" /></>;
  else if (href.startsWith("/admin/requirements") || href.startsWith("/admin/checklists")) shape = <><path d="M8 4h11v17H5V7z" /><path d="M8 4V2h8v2M8 11h7M8 15h7" /></>;
  else if (href.startsWith("/admin/evidence")) shape = <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" /></>;
  else if (href.startsWith("/admin/organizations")) shape = <><path d="M3 21h18M5 21V5l7-3 7 3v16M9 9h1M14 9h1M9 13h1M14 13h1M10 21v-4h4v4" /></>;
  else if (href.startsWith("/admin/documents")) shape = <><path d="M6 3h8l5 5v13H6z" /><path d="M14 3v5h5M9 13h7M9 17h7" /></>;
  else if (href.startsWith("/admin/milestones")) shape = <><path d="M5 21V4M6 5h12l-3 4 3 4H6" /></>;
  else if (href.startsWith("/admin/tasks")) shape = <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="m8 12 2.5 2.5L16 9M8 7h.01" /></>;
  else if (href.startsWith("/admin/timeline")) shape = <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>;
  else if (href.startsWith("/admin/inspections")) shape = <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5M8 10h5M8 13h3" /></>;
  else if (href.startsWith("/admin/issues")) shape = <><path d="M12 3 2.8 19h18.4L12 3Z" /><path d="M12 9v4M12 16h.01" /></>;
  else if (href.startsWith("/admin/decisions")) shape = <><path d="M4 20h16M7 17l10-10M6 6l3-3 4 4-3 3zM12 12l4-4 4 4-4 4z" /></>;
  else if (href.startsWith("/admin/audit")) shape = <><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>;
  else if (href.startsWith("/admin/reports")) shape = <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>;
  else shape = <><path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h5" /></>;

  return <svg aria-hidden="true" className="nav-icon" viewBox="0 0 24 24">{shape}</svg>;
}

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
      {items.map((item) => {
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
            <NavigationIcon href={item.href} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
