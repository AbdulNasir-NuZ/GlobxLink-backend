import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";
import {
  changeBanner, changeExample, changeSteps, checkDepths, checkLevels, checkNote, corridors, evidenceLegend,
  feeBanner, feeCopy, feeModels, guideDescriptions, guides, guideTitles, type Guide,
} from "@/lib/reference-content";

export default async function GuidePage({ params }: { params: Promise<{ guide: string }> }) {
  const { guide } = await params;
  if (!(guides as readonly string[]).includes(guide)) notFound();
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const key = guide as Guide;
  const related: Record<Guide, [string, string] | null> = {
    checks: ["/admin/evidence", "Open evidence records"],
    changes: ["/admin/issues", "Open issue register"],
    fees: null,
    corridors: null,
  };
  const action = related[key];

  return (
    <div>
      <header className="page-header">
        <div><span className="eyebrow">GlobxLink / {t("Reference guides")}</span><h1>{t(guideTitles[key])}</h1><p className="page-intro">{t(guideDescriptions[key])}</p></div>
        {action && <Link className="secondary-button" href={action[0]}>{t(action[1])}</Link>}
      </header>

      {key === "checks" && <>
        <div className="ref-grid three">
          {checkLevels.map((level, index) => (
            <article className={`ref-card tone-${index}`} key={level.title}>
              <div className="ref-card-head"><h2>{t(level.title)}</h2><p>{t(level.description)}</p></div>
              <div className="ref-body"><div className="ref-kicker">{t("Examples")}</div><ul>{level.examples.map((item) => <li key={item}>{t(item)}</li>)}</ul></div>
            </article>
          ))}
        </div>
        <section className="ref-levels"><h2>{t("Two Levels of Checks")}</h2>{checkDepths.map(([title, text]) => <div key={title}><h3>{t(title)}</h3><p>{t(text)}</p></div>)}</section>
        <p className="ref-note">{t(checkNote)}</p>
        <div className="ref-note"><strong>{t("Evidence legend")}</strong><p>{t(evidenceLegend)}</p></div>
      </>}

      {key === "changes" && <>
        <ol className="ref-grid five ref-steps">
          {changeSteps.map(([title, text], index) => (
            <li className={`ref-card tone-${index < 2 ? 1 : 2}`} key={title}>
              <div className="ref-card-head"><small>0{index + 1}</small><h2>{t(title)}</h2></div>
              <div className="ref-body"><p>{t(text)}</p></div>
            </li>
          ))}
        </ol>
        <section className="ref-example">
          <h2>{t(changeExample.title)}</h2><p>{t(changeExample.description)}</p>
          <dl className="ref-facts">{changeExample.facts.map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd>{t(value)}</dd></div>)}</dl>
        </section>
        <div className="ref-banner"><strong>{t(changeBanner[0])}</strong><p>{t(changeBanner[1])}</p></div>
      </>}

      {key === "fees" && <>
        <div className="ref-grid three">
          {feeModels.map((model) => (
            <article className="ref-card" key={model.title}>
              <div className="ref-card-head"><h2>{t(model.title)}</h2><p>{t(model.description)}</p></div>
              <div className="ref-body"><div className="ref-kicker">{t("Example")}</div><h3>{t(model.exampleTitle)}</h3><p>{t(model.example)}</p></div>
            </article>
          ))}
        </div>
        <div className="ref-note fee-copy">{feeCopy.map((text) => <p key={text}>{t(text)}</p>)}</div>
        <div className="ref-banner"><strong>{t(feeBanner)}</strong></div>
      </>}

      {key === "corridors" && <>
        <div className="corridor-current">
          <div className="corridor-node"><strong>{t(corridors.current[0][0])}</strong><p>{t(corridors.current[0][1])}</p></div>
          <span className="corridor-arrow" aria-hidden="true">→</span>
          <div className="corridor-node"><strong>{t(corridors.current[1][0])}</strong><p>{t(corridors.current[1][1])}</p></div>
        </div>
        <div className="ref-note"><strong>{t(corridors.direction[0])}</strong><p>{t(corridors.direction[1])}</p></div>
        <div className="corridor-future"><h2>{t(corridors.future[0])}</h2><p>{t(corridors.future[1])}</p></div>
        <article className="sector-card"><h2>{t(corridors.sector[0])}</h2><p>{t(corridors.sector[1])}</p></article>
        <p className="ref-note">{t(corridors.note)}</p>
      </>}
    </div>
  );
}
