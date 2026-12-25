import { CopyButton } from "../components/CopyButton";
import { Icon } from "../components/Icon";
import { useT } from "../lib/i18n";
import { safeUrl, urlParts } from "../lib/text";
import type { Place, Result } from "../lib/types";
import { Empty, EmptyBlock, PanelHead } from "./shared";

export function AiPanel({ result }: { result: Result }) {
  const t = useT();
  const blocks = result.ai_overview?.text_blocks ?? [];
  const links = result.ai_overview?.links ?? [];
  return (
    <>
      <PanelHead title={result.ai_overview?.source === "ai_mode" ? t.vAiMode : t.vAi}>
        {blocks.length ? <CopyButton label={t.copyAnswer} text={() => blocks.join("\n\n")} /> : null}
      </PanelHead>
      {blocks.length ? (
        <div className="answer">
          <div className="answer-text">
            {blocks.map((text, i) => (
              <div key={i} className="paragraph"><p>{text}</p><CopyButton icon="copy" label={t.copyBlock} text={() => text} /></div>
            ))}
          </div>
          {links.length ? (
            <section className="sources">
              <h3>{t.sources}</h3>
              <ol>
                {links.map((link, i) => {
                  const href = safeUrl(link.link);
                  return <li key={i}>
                    {href ? <a href={href} target="_blank" rel="noopener noreferrer">{link.title || link.link}</a> : <span>{link.title || link.link}</span>}
                    <span className="cite"><b>{urlParts(link.link).host}</b></span>
                  </li>;
                })}
              </ol>
            </section>
          ) : null}
        </div>
      ) : <EmptyBlock result={result}>{t.emptyAi}</EmptyBlock>}
    </>
  );
}

export function PaaPanel({ result }: { result: Result }) {
  const t = useT();
  const items = result.related_questions ?? [];
  return (
    <>
      <PanelHead title={t.vPaa} />
      {items.length ? (
        <div className="questions">
          {items.map((item, i) => {
            const href = safeUrl(item.link);
            return (
              <details key={i} open={i === 0}>
                <summary><span>{item.question}</span><Icon name="down" /></summary>
                <div className="question-answer">
                  <p className={item.snippet ? undefined : "quiet"}>{item.snippet || t.noAnswer}</p>
                  {href ? <p><a href={href} target="_blank" rel="noopener noreferrer">{t.openSource}</a> <span className="cite"><b>{urlParts(item.link!).host}</b></span></p> : null}
                </div>
              </details>
            );
          })}
        </div>
      ) : <EmptyBlock result={result}>{t.emptyPaa}</EmptyBlock>}
    </>
  );
}

function PhraseList({ items, onUse }: { items: string[]; onUse: (q: string) => void }) {
  const t = useT();
  return (
    <>
      <p className="hint">{t.useHint}</p>
      <ul className="phrases">
        {items.map((item) => (
          <li key={item}><button type="button" onClick={() => onUse(item)}><span>{item}</span><Icon name="use" /></button></li>
        ))}
      </ul>
    </>
  );
}

export function RelatedPanel({ result, onUse }: { result: Result; onUse: (q: string) => void }) {
  const t = useT();
  const items = result.related_searches ?? [];
  return (
    <>
      <PanelHead title={t.vRelated}>{items.length ? <CopyButton label={t.copyAll} text={() => items.join("\n")} /> : null}</PanelHead>
      {items.length ? <PhraseList items={items} onUse={onUse} /> : <EmptyBlock result={result}>{t.emptyRelated}</EmptyBlock>}
    </>
  );
}

export function SuggestPanel({ result, onUse }: { result: Result; onUse: (q: string) => void }) {
  const t = useT();
  const items = result.autocomplete ?? [];
  return (
    <>
      <PanelHead title={t.vSuggest}>{items.length ? <CopyButton label={t.copyAll} text={() => items.join("\n")} /> : null}</PanelHead>
      {items.length ? <PhraseList items={items} onUse={onUse} /> : <Empty>{t.emptyAuto}</Empty>}
    </>
  );
}

function Places({ items }: { items: Place[] }) {
  const t = useT();
  return (
    <table className="places">
      <thead><tr><th scope="col" className="num">#</th><th scope="col">{t.colPlace}</th><th scope="col">{t.colRating}</th><th scope="col">{t.colContact}</th></tr></thead>
      <tbody>
        {items.map((place) => {
          const site = safeUrl(place.website);
          return (
            <tr key={place.position}>
              <td className="num rank">{place.position}</td>
              <td><b className="place-name">{place.title}</b>{place.address ? <span>{place.address}</span> : null}{place.hours ? <span>{place.hours}</span> : null}</td>
              <td className="rating">
                {place.rating != null ? <><span className="stars"><Icon name="star" size={16} /><b>{place.rating.toFixed(1)}</b></span>
                  {place.reviews != null ? <span>{t.reviews(place.reviews.toLocaleString("en-US"))}</span> : null}</> : <span>{t.noRating}</span>}
              </td>
              <td className="contact">
                {place.phone ? <a href={`tel:${place.phone.replace(/[^+\d]/g, "")}`}>{place.phone}</a> : null}
                {site ? <a href={site} target="_blank" rel="noopener noreferrer">{urlParts(place.website!).host}</a> : null}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function LocalPanel({ result }: { result: Result }) {
  const t = useT();
  const items = result.local_results ?? [];
  return <><PanelHead title={t.vLocal} />{items.length ? <Places items={items} /> : <EmptyBlock result={result}>{t.emptyLocal}</EmptyBlock>}</>;
}

export function MapsPanel({ result }: { result: Result }) {
  const t = useT();
  const items = result.maps_local_results ?? [];
  return <><PanelHead title={t.vMaps} />{items.length ? <Places items={items} /> : <Empty>{t.emptyMaps}</Empty>}</>;
}
