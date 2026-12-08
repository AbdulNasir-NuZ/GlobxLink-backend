"use client";

import { useState } from "react";

export type AdminTheme = "light" | "dark";

function applyTheme(theme: AdminTheme) {
  document.cookie = `gxl-theme=${theme}; Path=/; Max-Age=31536000; SameSite=Lax`;
  document.querySelector<HTMLElement>(".admin-shell, .workspace-shell")?.setAttribute("data-theme", theme);
}

/** Switches the current authenticated workspace between light and dark themes. */
export default function ThemeToggle({ initial, labels }: { initial: AdminTheme; labels: { dark: string; light: string } }) {
  const [theme, setTheme] = useState(initial);
  const next: AdminTheme = theme === "dark" ? "light" : "dark";

  function toggle() {
    setTheme(next);
    applyTheme(next);
  }

  return (
    <button aria-label={labels[next]} aria-pressed={theme === "dark"} className="theme-toggle" onClick={toggle} title={labels[next]} type="button">
      {theme === "dark" ? (
        <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" /></svg>
      )}
      <span>{labels[next]}</span>
    </button>
  );
}
