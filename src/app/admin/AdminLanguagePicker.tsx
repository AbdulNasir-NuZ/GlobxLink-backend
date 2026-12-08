"use client";

import { adminLanguages, languageNames, type AdminLanguage } from "@/lib/admin-languages";

function saveLanguage(language: AdminLanguage) {
  document.cookie = `gxl-language=${language}; Path=/; Max-Age=31536000; SameSite=Lax`;
  window.location.reload();
}

function isAdminLanguage(value: string): value is AdminLanguage {
  return adminLanguages.some((language) => language === value);
}

export default function AdminLanguagePicker({
  currentLanguage,
  label,
}: {
  currentLanguage: AdminLanguage;
  label: string;
}) {
  return (
    <select
      aria-label={label}
      className="admin-language-select"
      onChange={(event) => {
        if (isAdminLanguage(event.currentTarget.value)) saveLanguage(event.currentTarget.value);
      }}
      value={currentLanguage}
    >
      {adminLanguages.map((language) => <option key={language} lang={language} value={language}>{languageNames[language]}</option>)}
    </select>
  );
}
