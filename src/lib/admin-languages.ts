export const adminLanguages = ["en", "ar", "tr", "fr"] as const;
export type AdminLanguage = (typeof adminLanguages)[number];

export const languageNames: Record<AdminLanguage, string> = {
  en: "English",
  ar: "العربية",
  tr: "Türkçe",
  fr: "Français",
};
