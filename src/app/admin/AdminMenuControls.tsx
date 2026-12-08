"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import type { AdminNavItem } from "./AdminNavigation";

export default function AdminMenuControls({
  items,
  workspace,
}: {
  items: AdminNavItem[];
  workspace: string;
}) {
  const pathname = usePathname();
  const currentItem = [...items]
    .filter((item) => item.href === "/admin" ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((left, right) => right.href.length - left.href.length)[0];

  useEffect(() => {
    const shell = document.querySelector<HTMLElement>(".admin-shell");
    const button = shell?.querySelector<HTMLButtonElement>(".admin-menu-toggle");
    shell?.setAttribute("data-nav-open", "false");
    button?.setAttribute("aria-expanded", "false");
    button?.setAttribute("aria-label", "Open navigation");
  }, [pathname]);

  function setOpen(button: HTMLButtonElement, open: boolean) {
    const shell = document.querySelector<HTMLElement>(".admin-shell");
    shell?.setAttribute("data-nav-open", String(open));
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  }

  function toggle(button: HTMLButtonElement) {
    const isOpen = document.querySelector<HTMLElement>(".admin-shell")?.dataset.navOpen === "true";
    setOpen(button, !isOpen);
  }

  function close() {
    const button = document.querySelector<HTMLButtonElement>(".admin-menu-toggle");
    if (button) setOpen(button, false);
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      const shell = document.querySelector<HTMLElement>(".admin-shell");
      const button = document.querySelector<HTMLButtonElement>(".admin-menu-toggle");
      if (shell?.dataset.navOpen !== "true" || !button) return;
      shell.setAttribute("data-nav-open", "false");
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-label", "Open navigation");
      button.focus();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      <button
        aria-controls="admin-sidebar"
        aria-expanded="false"
        aria-label="Open navigation"
        className="admin-menu-toggle"
        onClick={(event) => toggle(event.currentTarget)}
        type="button"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
      </button>
      <div className="topbar-breadcrumb">
        <span>{workspace}</span>
        <span aria-hidden="true">/</span>
        <strong>{currentItem?.label ?? items[0]?.label}</strong>
      </div>
      <button
        aria-label="Close navigation"
        className="admin-nav-overlay"
        onClick={close}
        tabIndex={-1}
        type="button"
      />
    </>
  );
}
