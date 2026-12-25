import { useState } from "react";
import { CopyButton } from "../components/CopyButton";
import { useT } from "../lib/i18n";
import { safeUrl, urlParts } from "../lib/text";
import type { Organic, Result } from "../lib/types";
import { Empty, PanelHead } from "./shared";

const LONG = 160;

export function OrganicPanel({ result }: { result: Result }) {
  const t = useT();
  const items = result.organic ?? [];
  const [open, setOpen] = useState<ReadonlySet<Organic>>(new Set());
  const long = items.filter((x) => (x.snippet ?? "").length > LONG);
  const allOpen = long.length > 0 && long.every((x) => open.has(x));

  const pages = new Map<number, Organic[]>();
  for (const item of items) pages.set(item.page ?? 1, [...(pages.get(item.page ?? 1) ?? []), item]);
  const toggle = (item: Organic) => {
    const next = new Set(open);
    if (!next.delete(item)) next.add(item);
    setOpen(next);
  };

  return (
    <>
      <PanelHead title={t.vOrganic}>
        {long.length ? (
          <button type="button" className="btn" onClick={() => setOpen(new Set(allOpen ? [] : long))}>{allOpen ? t.collapseAll : t.expandAll}</button>
        ) : null}
        {items.length ? (
          <CopyButton label={t.copyAll} text={() => items.map((r) => `${r.position}. ${r.title}\n${r.link}${r.snippet ? `\n${r.snippet}` : ""}`).join("\n\n")} />
        ) : null}
      </PanelHead>
      {items.length ? [...pages.entries()].sort(([a], [b]) => a - b).map(([page, rows]) => (
        <section key={page} aria-label={t.pageN(page)}>
          {pages.size > 1 ? <h3 className="page-break">{t.pageN(page)}</h3> : null}
          <ol className="results">
            {rows.map((r) => {
              const href = safeUrl(r.link);
              const { host, path } = urlParts(r.link);
              const isLong = (r.snippet ?? "").length > LONG;
              return (
                <li key={`${r.position}-${r.link}`} className="result">
                  <span className="rank">{r.position}</span>
                  <div className="result-body">
                    {href ? <a className="result-title" href={href} target="_blank" rel="noopener noreferrer">{r.title}</a> : <span className="result-title">{r.title}</span>}
                    <p className="cite" title={r.link}><b>{host}</b>{path}</p>
                    {r.snippet ? <p className={isLong && !open.has(r) ? "snippet clamp" : "snippet"}>{r.snippet}</p> : null}
                    {isLong ? <button type="button" className="textbtn" aria-expanded={open.has(r)} onClick={() => toggle(r)}>{open.has(r) ? t.showLess : t.showMore}</button> : null}
                  </div>
                  <div className="result-actions">
                    <CopyButton icon="link" label={t.copyLink} text={() => r.link} />
                    {r.snippet ? <CopyButton icon="text" label={t.copySnippet} text={() => r.snippet!} /> : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )) : <Empty>{t.emptyOrganic}</Empty>}
    </>
  );
}
