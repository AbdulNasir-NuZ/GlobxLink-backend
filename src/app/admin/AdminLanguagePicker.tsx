"use client";

import { useState } from "react";
import { adminLanguages, languageNames, type AdminLanguage } from "@/lib/admin-languages";

export default function AdminLanguagePicker({
  currentLanguage,
  label,
}: {
  currentLanguage: AdminLanguage;
  label: string;
}) {
  const [language, setLanguage] = useState(currentLanguage);

  function changeLanguage(value: string) {
    if (!adminLanguages.includes(value as AdminLanguage)) return;
    const selected = value as AdminLanguage;
    setLanguage(selected);
    document.cookie = `gxl-language=${selected}; Path=/; Max-Age=31536000; SameSite=Lax`;
    window.location.reload();
  }

  return (
    <label className="language-picker">
      <span>{label}</span>
      <select
        aria-label={label}
        onChange={(event) => changeLanguage(event.target.value)}
        value={language}
      >
        {adminLanguages.map((option) => (
          <option key={option} value={option}>{languageNames[option]}</option>
        ))}
      </select>
    </label>
  );
}
