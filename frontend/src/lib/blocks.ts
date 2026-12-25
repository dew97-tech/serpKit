import type { Strings } from "./i18n";
import { stageStatus, type Stage, type Trace } from "./trace";
import type { Result, View } from "./types";

export const PAGE_VIEWS: View[] = ["ai", "paa", "organic", "local", "related"];
export const SEPARATE_VIEWS: View[] = ["suggest", "maps"];
export const RUN_VIEWS: View[] = ["run", "json"];
export const ALL_VIEWS = [...PAGE_VIEWS, ...SEPARATE_VIEWS, ...RUN_VIEWS];

const STAGE_OF: Partial<Record<View, Stage>> = {
  ai: "ai", paa: "paa", organic: "organic", local: "related", related: "related", suggest: "autocomplete", maps: "maps",
};

export interface Block {
  /** The words or number at the right of the row. */
  value: string;
  /** One bar per item, up to six, as a share of the widest text. Drawn from the real content. */
  bars: number[];
  state: "present" | "absent" | "pending" | "active";
}

export function viewName(view: View, t: Strings, result: Result | null): string {
  switch (view) {
    case "ai": return result?.ai_overview?.source === "ai_mode" ? t.vAiMode : t.vAi;
    case "paa": return t.vPaa;
    case "organic": return t.vOrganic;
    case "local": return t.vLocal;
    case "related": return t.vRelated;
    case "suggest": return t.vSuggest;
    case "maps": return t.vMaps;
    case "run": return t.vRun;
    case "json": return t.vJson;
  }
}

function texts(view: View, r: Result): string[] {
  switch (view) {
    case "ai": return r.ai_overview?.text_blocks ?? [];
    case "paa": return (r.related_questions ?? []).map((x) => x.question);
    case "organic": return (r.organic ?? []).map((x) => x.title);
    case "local": return (r.local_results ?? []).map((x) => x.title);
    case "related": return r.related_searches ?? [];
    case "suggest": return r.autocomplete ?? [];
    case "maps": return (r.maps_local_results ?? []).map((x) => x.title);
    default: return [];
  }
}

/** A page that gave no organic results was blocked or misread, so a missing block says nothing about Google. */
export const pageWasRead = (r: Result) => (r.organic ?? []).length > 0;

export function describeBlock(view: View, t: Strings, result: Result | null, trace: Trace | null): Block {
  if (!result) {
    const stage = STAGE_OF[view];
    if (!trace || !stage) return { value: "", bars: [], state: "pending" };
    const status = stageStatus(trace, stage);
    const words = { waiting: t.stWaiting, running: t.stRunning, done: t.stDone, failed: t.stFailed, stopped: t.stStopped, skipped: t.stSkipped };
    return { value: words[status], bars: [], state: status === "running" ? "active" : "pending" };
  }
  const items = texts(view, result);
  if (items.length) {
    const longest = Math.max(...items.map((x) => x.length), 1);
    return { value: String(items.length), bars: items.slice(0, 6).map((x) => Math.max(0.12, x.length / longest)), state: "present" };
  }
  const heads = result.timing_ms?.heads ?? {};
  const seen = (view === "paa" && heads.paa) || (view === "related" && (heads.related || heads.pasf));
  if (seen) return { value: t.servedNotRead, bars: [], state: "absent" };
  if (view === "suggest" || view === "maps") return { value: t.none, bars: [], state: "absent" };
  return { value: pageWasRead(result) ? t.notServed : t.noData, bars: [], state: "absent" };
}
