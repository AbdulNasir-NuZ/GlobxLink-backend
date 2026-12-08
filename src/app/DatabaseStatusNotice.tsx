"use client";

import { useEffect, useState } from "react";
import type { DbStatus } from "@/lib/db-status";
import styles from "./page.module.css";

const pollIntervalMs = 60 * 60 * 1_000;
const noticeDurationMs = 20_000;

export default function DatabaseStatusNotice({
  initialStatus,
  disconnectedLabel,
  failedDetail,
}: {
  initialStatus: DbStatus;
  disconnectedLabel: string;
  failedDetail: string;
}) {
  const [notice, setNotice] = useState<DbStatus | null>(null);

  useEffect(() => {
    let active = true;
    let previous = initialStatus;
    let hideTimeout: ReturnType<typeof setTimeout> | undefined;

    const showChange = (next: DbStatus) => {
      if (next.state === previous.state) return;
      previous = next;
      setNotice(next);
      if (hideTimeout) clearTimeout(hideTimeout);
      hideTimeout = setTimeout(() => setNotice(null), noticeDurationMs);
    };

    const checkStatus = async () => {
      try {
        const response = await fetch("/api/database-status", { cache: "no-store" });
        if (!response.ok) throw new Error(`Status check returned HTTP ${response.status}`);
        const next = await response.json() as DbStatus;
        if (!["connected", "setup", "down"].includes(next.state) || typeof next.label !== "string" || typeof next.detail !== "string") {
          throw new Error("Status endpoint returned an invalid response");
        }
        if (active) showChange(next);
      } catch {
        if (active) {
          showChange({
            state: "down",
            label: disconnectedLabel,
            detail: failedDetail,
          });
        }
      }
    };

    const interval = setInterval(() => void checkStatus(), pollIntervalMs);
    return () => {
      active = false;
      clearInterval(interval);
      if (hideTimeout) clearTimeout(hideTimeout);
    };
  }, [disconnectedLabel, failedDetail, initialStatus]);

  if (!notice) return null;

  const connected = notice.state === "connected";
  return (
    <div
      className={`${styles.notice} ${connected ? styles.connected : notice.state === "setup" ? styles.setup : styles.down}`}
      role="status"
      aria-live="polite"
    >
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.noticeText}>
        <strong>{notice.label}</strong>
        {!connected && <small>{notice.detail}</small>}
      </span>
    </div>
  );
}
