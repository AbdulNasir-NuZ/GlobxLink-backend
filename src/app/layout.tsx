import type { Metadata } from "next";
import "./globals.css";
import { getAdminLanguage } from "@/lib/admin-i18n";


export const metadata: Metadata = {
  title: "GlobxLink Backend",
  description: "GlobxLink public intake and internal operations API",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const language = await getAdminLanguage();
  return (
    <html lang={language} dir={language === "ar" ? "rtl" : "ltr"}>
      <body>{children}</body>
    </html>
  );
}
