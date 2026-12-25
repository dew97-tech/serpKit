import { useEffect, useRef, type CSSProperties } from "react";
import { PAGE_VIEWS, RUN_VIEWS, SEPARATE_VIEWS, describeBlock, viewName } from "../lib/blocks";
import { useT } from "../lib/i18n";
import type { Trace } from "../lib/trace";
import type { Result, View } from "../lib/types";

/** The results page as a scheme: one row per block, one bar per item Google served. Also the navigation. */
export function BlockMap({ result, trace, view, onView, preview = false }: {
  result: Result | null; trace: Trace | null; view: View | null; onView: (view: View) => void;
  /** On the start page: only the blocks of the sample, and no current one. */
  preview?: boolean;
}) {
  const t = useT();
  const nav = useRef<HTMLElement>(null);

  // On phones the map is a strip that scrolls sideways; keep the current block in it.
  useEffect(() => {
    const strip = nav.current;
    const current = strip?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!strip || !current || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollTo({ left: current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2 });
  }, [view, result]);

  const row = (id: View) => {
    const block = describeBlock(id, t, result, trace);
    const plain = RUN_VIEWS.includes(id);
    return (
      <li key={id}>
        <button type="button" className="block" data-state={plain ? "plain" : block.state} disabled={!result}
          aria-current={result && view === id ? "true" : undefined} onClick={() => onView(id)}>
          <span className="block-name">{viewName(id, t, result)}</span>
          {plain ? null : <span className="block-value">{block.value}</span>}
          {block.bars.length ? (
            <span className="block-bars" aria-hidden="true">
              {block.bars.map((share, i) => <i key={i} style={{ "--w": `${share * 100}%` } as CSSProperties} />)}
            </span>
          ) : null}
        </button>
      </li>
    );
  };

  return (
    <nav className={preview ? "map map-preview" : result ? "map" : "map map-pending"} aria-label={t.mapLabel} ref={nav}>
      <div className="map-group map-page"><h2>{t.mapPage}</h2><ul>{PAGE_VIEWS.map(row)}</ul></div>
      <div className="map-group"><h2>{t.mapSeparate}</h2><ul>{SEPARATE_VIEWS.map(row)}</ul></div>
      {preview || !result ? null : <div className="map-group"><h2>{t.mapRun}</h2><ul>{RUN_VIEWS.map(row)}</ul></div>}
    </nav>
  );
}
