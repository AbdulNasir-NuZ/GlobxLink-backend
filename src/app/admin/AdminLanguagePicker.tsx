"use client";

import { useEffect, useId, useRef, useState } from "react";
import { adminLanguages, languageNames, type AdminLanguage } from "@/lib/admin-languages";

function saveLanguage(language: AdminLanguage) {
  document.cookie = `gxl-language=${language}; Path=/; Max-Age=31536000; SameSite=Lax`;
  window.location.reload();
}

/**
 * Language dropdown in the site's own style (a listbox, not the browser's native select).
 * The choice is stored in the gxl-language cookie shared by every page.
 */
export default function AdminLanguagePicker({
  currentLanguage,
  label,
}: {
  currentLanguage: AdminLanguage;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(adminLanguages.indexOf(currentLanguage));
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    list.current?.focus();
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  function choose(language: AdminLanguage) {
    setOpen(false);
    if (language === currentLanguage) {
      button.current?.focus();
      return;
    }
    saveLanguage(language);
  }

  function openList() {
    setActive(adminLanguages.indexOf(currentLanguage));
    setOpen(true);
  }

  function onListKey(event: React.KeyboardEvent) {
    const last = adminLanguages.length - 1;
    if (event.key === "ArrowDown") setActive((index) => Math.min(last, index + 1));
    else if (event.key === "ArrowUp") setActive((index) => Math.max(0, index - 1));
    else if (event.key === "Home") setActive(0);
    else if (event.key === "End") setActive(last);
    else if (event.key === "Enter" || event.key === " ") choose(adminLanguages[active]);
    else if (event.key === "Escape" || event.key === "Tab") {
      setOpen(false);
      if (event.key === "Escape") button.current?.focus();
      return;
    } else return;
    event.preventDefault();
  }

  return (
    <div className="lang-picker" ref={root}>
      <button
        aria-controls={listId}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`${label}: ${languageNames[currentLanguage]}`}
        className="lang-button"
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            openList();
          }
        }}
        ref={button}
        type="button"
      >
        <svg aria-hidden="true" className="lang-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>
        <span lang={currentLanguage}>{languageNames[currentLanguage]}</span>
        <svg aria-hidden="true" className="lang-chevron" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && (
        <ul
          aria-activedescendant={`${listId}-${adminLanguages[active]}`}
          aria-label={label}
          className="lang-menu"
          id={listId}
          onKeyDown={onListKey}
          ref={list}
          role="listbox"
          tabIndex={-1}
        >
          {adminLanguages.map((language, index) => (
            <li
              aria-selected={language === currentLanguage}
              className={index === active ? "active" : undefined}
              id={`${listId}-${language}`}
              key={language}
              lang={language}
              onClick={() => choose(language)}
              onPointerMove={() => setActive(index)}
              role="option"
            >
              <span>{languageNames[language]}</span>
              <small>{language.toUpperCase()}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
