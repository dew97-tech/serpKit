import { RunTrace } from "../components/RunTrace";
import { useT } from "../lib/i18n";
import { errorText, seconds } from "../lib/text";
import type { Trace } from "../lib/trace";
import type { Result } from "../lib/types";
import { PanelHead } from "./shared";

export function RunPanel({ result, trace }: { result: Result; trace: Trace | null }) {
  const t = useT();
  const time = result.timing_ms ?? {};
  const heads = time.heads ?? {};
  const solves = result.solves ?? [];
  const lastSolve = solves.at(-1);
  const errors = result.errors ?? [];
  const timings = ([[t.tTotal, time.total_ms], [t.tSearch, time.search_ms], [t.tAuto, time.autocomplete_ms], [t.tMaps, time.maps_ms]] as const)
    .filter((row): row is readonly [string, number] => typeof row[1] === "number");

  return (
    <>
      <PanelHead title={t.vRun} />
      {result.mock ? <p className="empty">{t.runSample}</p> : trace ? <RunTrace trace={trace} /> : null}
      <div className="run-facts">
        <section>
          <h3>{t.facts}</h3>
          <dl className="facts">
            <div><dt>{t.fPages}</dt><dd>{result.pages_fetched ?? 0}</dd></div>
            <div><dt>{t.fNext}</dt><dd>{result.has_next ? t.yes : t.no}</dd></div>
            {heads.pasf !== undefined ? <div><dt>{t.fPasf}</dt><dd>{heads.pasf ? t.served : t.notServed}</dd></div> : null}
            {time.dupes_dropped ? <div><dt>{t.fDupes}</dt><dd>{time.dupes_dropped}</dd></div> : null}
            {solves.length ? <div><dt>{t.fSolves}</dt><dd>
              {t.fSolvesValue(solves.filter((s) => s.outcome === "solved").length, solves.length)}
              {lastSolve?.outcome !== "solved" && lastSolve?.error ? `, ${errorText("", lastSolve.error)}` : ""}
            </dd></div> : null}
          </dl>
        </section>
        {!result.mock && timings.length ? (
          <section>
            <h3>{t.timings}</h3>
            <dl className="facts">{timings.map(([label, ms]) => <div key={label}><dt>{label}</dt><dd>{seconds(ms)}</dd></div>)}</dl>
          </section>
        ) : null}
      </div>
      {errors.length ? (
        <section className="problems">
          <h3>{t.problems}</h3>
          <dl className="facts">{errors.map((e, i) => <div key={i}><dt><code>{e.code || "error"}</code></dt><dd>{errorText(e.code ?? "", e.message ?? "")}</dd></div>)}</dl>
        </section>
      ) : null}
    </>
  );
}
