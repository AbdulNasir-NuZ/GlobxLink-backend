import Image from "next/image";
import Link from "next/link";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <Image alt="GlobxLink" className={styles.logo} height={72} priority src="/globxlink-logo.png" width={145} />
        <h1>Trade operations, in one workspace.</h1>
        <p>Enquiries, transactions, documents and the team that delivers them.</p>
        <div className={styles.actions}>
          <Link className={styles.primary} href="/workspace">Open workspace</Link>
          <Link className={styles.secondary} href="/login">Admin login</Link>
        </div>
      </section>
      <footer className={styles.footer}>© {new Date().getFullYear()} GlobxLink</footer>
    </main>
  );
}
