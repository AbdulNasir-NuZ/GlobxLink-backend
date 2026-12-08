import Link from "next/link";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";
import { getDbStatus } from "@/lib/db-status";
import AdminLanguagePicker from "./admin/AdminLanguagePicker";
import BrandLogo from "./BrandLogo";
import DatabaseStatusNotice from "./DatabaseStatusNotice";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [db, language] = await Promise.all([getDbStatus(), getAdminLanguage()]);
  const t = (text: string) => translate(language, text);
  return (
    <main className={styles.page}>
      <div className="public-topbar">
        <span />
        <AdminLanguagePicker currentLanguage={language} label={t("Language")} />
      </div>
      <section className={styles.hero}>
        <BrandLogo className={styles.logo} height={360} priority width={684} />
        <DatabaseStatusNotice
          disconnectedLabel={t("Database is not connected")}
          failedDetail={t("Could not check the database status.")}
          initialStatus={db}
        />
        <h1>{t("Trade operations, in one workspace.")}</h1>
        <p>{t("Enquiries, transactions, documents and the team that delivers them.")}</p>
        <div className={styles.actions}>
          <Link className={styles.primary} href="/workspace">{t("Open workspace")}</Link>
          <Link className={styles.secondary} href="/login?next=/workspace">{t("User login")}</Link>
          <Link className={styles.secondary} href="/login">{t("Admin login")}</Link>
        </div>
      </section>
      <footer className={styles.footer}>© {new Date().getFullYear()} GlobxLink</footer>
    </main>
  );
}
