import Image from "next/image";
import Link from "next/link";
import styles from "./page.module.css";

const features = [
  {
    tag: "Intake",
    title: "Enquiry inbox",
    text: "Website enquiries land in one queue, ready to review, qualify and turn into a transaction.",
  },
  {
    tag: "Deals",
    title: "Transaction lifecycle",
    text: "Follow every deal from first contact to close, with stages, parties and organisations in one record.",
  },
  {
    tag: "Scope",
    title: "Requirements & evidence",
    text: "Capture product, quantity, quality, packaging and delivery requirements, then attach the evidence that meets them.",
  },
  {
    tag: "Files",
    title: "Secure documents",
    text: "Upload contracts, certificates and reports to private storage, shared only through short-lived links.",
  },
  {
    tag: "Delivery",
    title: "Checklists, milestones & tasks",
    text: "Plan the work, assign tasks and see what is due, late or done on a single timeline.",
  },
  {
    tag: "Control",
    title: "Inspections, issues & decisions",
    text: "Record inspections, raise and resolve issues, and keep a clear history of every decision made.",
  },
  {
    tag: "Trust",
    title: "Roles & audit log",
    text: "Admin, operations and viewer roles enforced by the database, with every change written to the audit log.",
  },
  {
    tag: "Global",
    title: "Four languages",
    text: "The workspace runs in English, Arabic, Turkish and French, with full right-to-left support.",
  },
];

const steps = [
  { title: "Capture", text: "An enquiry arrives from the website or is entered by the team." },
  { title: "Coordinate", text: "It becomes a transaction with requirements, documents, tasks and milestones." },
  { title: "Close", text: "Inspections, decisions and the audit log show the deal was delivered as agreed." },
];

const tools = [
  { href: "/signature-studio", title: "Signature Studio", text: "Build email signatures for the team in four languages." },
  { href: "/sector-inquiry", title: "Sector Inquiry", text: "Draft a sector-based supplier inquiry in the browser." },
];

export default function Home() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" aria-label="GlobxLink home">
            <Image alt="GlobxLink" height={44} priority src="/globxlink-logo.png" width={89} />
          </Link>
          <nav className={styles.nav} aria-label="Main">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#tools">Tools</a>
          </nav>
          <Link className={styles.buttonPrimary} href="/login">Sign in</Link>
        </div>
      </header>

      <main>
        <section className={styles.hero}>
          <div className={styles.heroInner}>
            <span className={styles.eyebrow}>GlobxLink operations</span>
            <h1>Every trade deal, from first enquiry to final delivery, in one workspace.</h1>
            <p>
              GlobxLink brings enquiries, transactions, documents and the team that delivers them together,
              with secure access and a full record of every change.
            </p>
            <div className={styles.heroActions}>
              <Link className={styles.buttonLight} href="/login">Sign in to your workspace</Link>
              <a className={styles.buttonGhost} href="#features">See the features</a>
            </div>
            <ul className={styles.heroStats}>
              <li><strong>15</strong><span>workspace modules</span></li>
              <li><strong>3</strong><span>access roles</span></li>
              <li><strong>4</strong><span>languages</span></li>
            </ul>
          </div>
        </section>

        <section className={styles.section} id="features">
          <div className={styles.sectionHead}>
            <span className={styles.eyebrow}>Features</span>
            <h2>Everything the operations team needs</h2>
            <p>One place to receive work, run it and prove it was done.</p>
          </div>
          <div className={styles.featureGrid}>
            {features.map((feature) => (
              <article className={styles.featureCard} key={feature.title}>
                <span className={styles.featureTag}>{feature.tag}</span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={`${styles.section} ${styles.sectionAlt}`} id="how-it-works">
          <div className={styles.sectionHead}>
            <span className={styles.eyebrow}>How it works</span>
            <h2>From enquiry to close in three steps</h2>
          </div>
          <ol className={styles.steps}>
            {steps.map((step, index) => (
              <li key={step.title}>
                <span className={styles.stepNumber}>{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.section} id="tools">
          <div className={styles.sectionHead}>
            <span className={styles.eyebrow}>Tools</span>
            <h2>Free tools for the team</h2>
            <p>These run in the browser and need no sign-in.</p>
          </div>
          <div className={styles.toolGrid}>
            {tools.map((tool) => (
              <Link className={styles.toolCard} href={tool.href} key={tool.href}>
                <h3>{tool.title}</h3>
                <p>{tool.text}</p>
                <span aria-hidden="true">Open →</span>
              </Link>
            ))}
          </div>
        </section>

        <section className={styles.cta}>
          <h2>Ready to get to work?</h2>
          <p>Sign in with the account your administrator set up for you.</p>
          <Link className={styles.buttonLight} href="/login">Sign in</Link>
        </section>
      </main>

      <footer className={styles.footer}>
        <span>© {new Date().getFullYear()} GlobxLink</span>
        <span>Access is by invitation. Contact your administrator for an account.</span>
      </footer>
    </div>
  );
}
