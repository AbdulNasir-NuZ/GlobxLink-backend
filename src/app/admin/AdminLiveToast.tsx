"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

function ToastTimer({ message }: { message: string }) {
  const [leaving, setLeaving] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const leaveTimer = window.setTimeout(() => setLeaving(true), 9700);
    const dismissTimer = window.setTimeout(() => setDismissed(true), 10000);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(dismissTimer);
    };
  }, []);

  if (dismissed) return null;

  return (
    <p aria-atomic="true" aria-live="polite" className={`admin-live-toast${leaving ? " is-leaving" : ""}`} role="status">
      <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>
      <span>{message}</span>
    </p>
  );
}

export default function AdminLiveToast({ message }: { message: string }) {
  const pathname = usePathname();
  return pathname === "/admin" ? <ToastTimer message={message} /> : null;
}
