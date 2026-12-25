import { BlockMap } from "../components/BlockMap";
import { Icon } from "../components/Icon";
import { useT } from "../lib/i18n";
import type { DemoKeyword, Result, View } from "../lib/types";

export function Start({ noProxy, keywords, sample, onSample, onUse }: {
  noProxy: boolean; keywords: DemoKeyword[]; sample: Result | null; onSample: (view?: View) => void; onUse: (q: string) => void;
}) {
  const t = useT();
  return (
    <div className="start">
      <div className="start-text">
      <h1>{t.startTitle}</h1>
      <p className="lead">{t.startBody}</p>
      {noProxy ? <p className="lead">{t.startNoProxy}</p> : null}
      <button type="button" className="btn btn-strong" onClick={() => onSample()}>{t.openSample}</button>
      {keywords.length ? (
        <section className="try">
          <h2>{t.tryTitle}</h2>
          <ul>
            {keywords.map((item) => (
              <li key={item.q}>
                <button type="button" onClick={() => onUse(item.q)}>
                  <b>{item.q}</b><span>{t.expects[item.expects] ?? item.expects}</span><Icon name="use" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      </div>
      {sample ? (
        <div className="preview">
          <p>{t.previewLabel(sample.query)}</p>
          <BlockMap preview result={sample} trace={null} view={null} onView={onSample} />
        </div>
      ) : null}
    </div>
  );
}
