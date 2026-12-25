import { useEffect, useState, type CSSProperties } from "react";
import { useT } from "../lib/i18n";
import { STAGES, axisTicks, stageStatus, type Trace } from "../lib/trace";
import { seconds } from "../lib/text";

/** Every collection stage on one time axis. Two bars in a row mean the stage ran twice, after a retry. */
export function RunTrace({ trace }: { trace: Trace }) {
  const t = useT();
  const [now, setNow] = useState(() => Date.now());
  const live = trace.endedAt === null;
  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [live]);

  const elapsed = trace.endedAt ?? Math.max(0, now - trace.startedAt);
  const total = Math.max(elapsed, live ? 10_000 : 1);
  const at = (ms: number) => `${(Math.min(ms, total) / total) * 100}%`;
  const words = { waiting: t.stWaiting, running: t.stRunning, done: t.stDone, failed: t.stFailed, stopped: t.stStopped, skipped: t.stSkipped };
  const ticks = axisTicks(total);

  return (
    <div className="trace">
      <p className="trace-elapsed">{t.elapsed} <b>{seconds(elapsed)}</b></p>
      <ol aria-label={t.traceLabel}>
        {STAGES.map((stage) => {
          const row = trace.rows[stage];
          const status = stageStatus(trace, stage);
          const spent = row.spans.reduce((sum, s) => sum + ((s.end ?? elapsed) - s.start), 0);
          return (
            <li key={stage} data-status={status}>
              <span className="trace-name">{t.stages[stage]}</span>
              <span className="trace-state">{words[status]}{row.detail && status !== "waiting" ? `, ${row.detail}` : ""}</span>
              <span className="trace-track" aria-hidden="true">
                {row.spans.map((span, i) => (
                  <i key={i} data-failed={span.failed || span.stopped || undefined} data-live={span.end === null || undefined} data-mark={span.end === span.start || undefined}
                    style={{ "--from": at(span.start), "--size": at((span.end ?? elapsed) - span.start) } as CSSProperties} />
                ))}
              </span>
              <span className="trace-time">{spent > 0 ? seconds(spent) : ""}</span>
            </li>
          );
        })}
      </ol>
      <div className="trace-axis" aria-hidden="true">
        <span>{ticks.map((tick) => <i key={tick} style={{ "--from": at(tick) } as CSSProperties}>{tick < 1000 && tick > 0 ? `${tick / 1000}s` : `${Math.round(tick / 100) / 10}s`}</i>)}</span>
      </div>
      {trace.notes.length ? (
        <section className="notes">
          <h3>{t.notes}</h3>
          <div role="log"><ol>{trace.notes.map((note, i) => <li key={i}><time>{seconds(note.at)}</time><span>{note.text}</span></li>)}</ol></div>
        </section>
      ) : null}
    </div>
  );
}
