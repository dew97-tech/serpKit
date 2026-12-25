/** Turns the server's stage events into timed rows for the run trace. */
export const STAGES = ["session", "autocomplete", "ai", "paa", "organic", "related", "maps", "finalize"] as const;
export type Stage = (typeof STAGES)[number];

export interface Span { start: number; end: number | null; failed: boolean; stopped?: boolean }
export interface StageRow { spans: Span[]; detail: string }
export interface Trace {
  rows: Record<Stage, StageRow>;
  notes: { at: number; text: string }[];
  startedAt: number;
  endedAt: number | null;
}
export interface StageEvent { stage: string; state: string; detail?: string }

export function newTrace(now: number): Trace {
  const rows = {} as Trace["rows"];
  for (const stage of STAGES) rows[stage] = { spans: [], detail: "" };
  return { rows, notes: [], startedAt: now, endedAt: null };
}

export function applyEvent(trace: Trace, event: StageEvent, now: number): Trace {
  const at = now - trace.startedAt;
  const detail = event.detail ?? "";
  if (event.stage === "note") {
    return detail ? { ...trace, notes: [...trace.notes, { at, text: detail }] } : trace;
  }
  const row = trace.rows[event.stage as Stage];
  if (!row) return trace;
  const spans = [...row.spans];
  const last = spans[spans.length - 1];
  const open = last && last.end === null;

  if (event.state === "running") {
    // A second "running" while a span is open is progress on it (page 2 of 3).
    if (!open) spans.push({ start: at, end: null, failed: false });
  } else {
    const failed = event.state === "error";
    // The collector closes the organic stage with "done, 0 results" straight
    // after an error. The error is the real outcome, so it stays.
    if (!open && last?.failed && !failed) return trace;
    if (open) spans[spans.length - 1] = { ...last, end: at, failed };
    // Some stages only report "done" because they are read from a page that
    // was already fetched. They get a mark, not a duration.
    else if (!last || last.end !== at) spans.push({ start: at, end: at, failed });
  }
  return { ...trace, rows: { ...trace.rows, [event.stage]: { spans, detail } } };
}

/** A stage that is still open when the run ends never reported back, so it is stopped, not done. */
export function endTrace(trace: Trace, now: number): Trace {
  const at = now - trace.startedAt;
  const rows = { ...trace.rows };
  for (const stage of STAGES) {
    const row = rows[stage];
    if (row.spans.some((s) => s.end === null)) {
      rows[stage] = { ...row, spans: row.spans.map((s) => (s.end === null ? { ...s, end: at, stopped: true } : s)) };
    }
  }
  return { ...trace, rows, endedAt: at };
}

export type StageStatus = "waiting" | "running" | "done" | "failed" | "stopped" | "skipped";
export function stageStatus(trace: Trace, stage: Stage): StageStatus {
  const last = trace.rows[stage].spans.at(-1);
  if (!last) return trace.endedAt === null ? "waiting" : "skipped";
  if (last.end === null) return "running";
  if (last.stopped) return "stopped";
  return last.failed ? "failed" : "done";
}

/** Round axis steps so the trace shows between three and six ticks. */
export function axisTicks(total: number): number[] {
  const steps = [250, 500, 1000, 2000, 5000, 10_000, 15_000, 30_000, 60_000, 120_000];
  const step = steps.find((s) => total / s <= 5) ?? 120_000;
  const ticks: number[] = [];
  for (let at = 0; at <= total; at += step) ticks.push(at);
  return ticks;
}
