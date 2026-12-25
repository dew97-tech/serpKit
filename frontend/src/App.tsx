import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BlockMap } from "./components/BlockMap";
import { Header, type Theme } from "./components/Header";
import { Icon } from "./components/Icon";
import { RunForm } from "./components/RunForm";
import { RunTrace } from "./components/RunTrace";
import { StreamError, TimeoutError, getDemoKeywords, getHealth, getLocales, getSample, getSession, runLive, runSample } from "./lib/api";
import { ALL_VIEWS, pageWasRead } from "./lib/blocks";
import { LangContext, STRINGS, type Lang, type Strings } from "./lib/i18n";
import { errorText, isOnlyUrl, seconds } from "./lib/text";
import { applyEvent, endTrace, newTrace, type Trace } from "./lib/trace";
import type { DemoKeyword, FormValues, Health, Preset, Result, Session, View } from "./lib/types";
import { AiPanel, LocalPanel, MapsPanel, PaaPanel, RelatedPanel, SuggestPanel } from "./panels/Blocks";
import { OrganicPanel } from "./panels/Organic";
import { RunPanel } from "./panels/Run";
import { Start } from "./panels/Start";

const JsonPanel = lazy(() => import("./panels/Json"));

const SESSION_POLL_MS = 30_000;
const DEFAULT_TIMEOUT_MS = 660_000;

function stored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const value = localStorage.getItem(key) as T | null;
    return value && allowed.includes(value) ? value : fallback;
  } catch { return fallback; }
}
function store(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* private mode: the choice lasts for this visit */ }
}
function viewFromHash(): View | null {
  const name = window.location.hash.slice(1) as View;
  return ALL_VIEWS.includes(name) ? name : null;
}

/** The sample files are about one keyword per language. */
const sampleKeyword = (hl: string) => STRINGS[hl.startsWith("ja") ? "ja" : "en"].keywordPh;

function useTheme(): [Theme, (theme: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(() => stored("serp-ui-theme", ["light", "dark", "system"], "system"));
  useEffect(() => {
    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const isDark = theme === "dark" || (theme === "system" && dark.matches);
      document.documentElement.dataset.theme = isDark ? "dark" : "light";
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", isDark ? "#0f161c" : "#e8edf0");
    };
    apply();
    store("serp-ui-theme", theme);
    dark.addEventListener("change", apply);
    return () => dark.removeEventListener("change", apply);
  }, [theme]);
  return [theme, setTheme];
}

type Failure = { kind: "timeout" } | { kind: "stream" } | { kind: "other"; message: string };

/** Why the last CAPTCHA stayed unsolved, in words when the reason is a known one. */
function solveProblem(result: Result, t: Strings): string {
  const last = result.solves?.at(-1);
  if (!last || last.outcome === "solved") return "";
  // "solver_fatal" only repeats that an earlier attempt failed for good; show that attempt.
  const cause = result.solves!.find((s) => s.outcome === "error" && s.error) ?? last;
  const raw = cause.error || cause.outcome || "";
  const known = Object.keys(t.solveReasons).find((key) => raw.startsWith(key));
  return t.solveFailed(known ? t.solveReasons[known] : errorText("", raw));
}

/** What went wrong, in one place above the result. Off-topic page skips are normal and stay a quiet line. */
function Problems({ result, t }: { result: Result; t: Strings }) {
  const errors = result.errors ?? [];
  const visible = errors.filter((e) => e.code !== "page_off_query");
  const skipped = errors.filter((e) => e.code === "page_off_query");
  const read = pageWasRead(result);
  const solve = read ? "" : solveProblem(result, t);
  return (
    <>
      {visible.length || !read ? (
        <div className="notice" data-kind={read ? "warn" : "danger"} role={read ? "status" : "alert"}>
          <Icon name="alert" size={20} />
          <div>
            <h2>{read ? t.partialTitle : t.blockedTitle}</h2>
            <ul>{visible.map((e, i) => {
              const text = errorText(e.code ?? "", e.message ?? "");
              // A bare challenge URL helps nobody here. Run details still lists it.
              return <li key={i}><b>{t.errors[e.code ?? ""] ?? e.code ?? "error"}.</b> {isOnlyUrl(text) ? "" : text}</li>;
            })}{solve ? <li>{solve}</li> : null}</ul>
          </div>
        </div>
      ) : null}
      {skipped.map((e, i) => <p key={i} className="aside">{t.pageSkipped(/page (\d+)/.exec(e.message ?? "")?.[1] ?? "?")}</p>)}
      {result.timing_ms?.web_fallback ? <p className="aside">{t.webFallback}</p> : null}
    </>
  );
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => stored("serp-ui-lang", ["en", "ja"], "en"));
  const [theme, setTheme] = useTheme();
  const t = STRINGS[lang];

  const [form, setForm] = useState<FormValues>({
    q: "", preset: "us", pages: "3", source: "live", location: "", hl: "en", gl: "us", domain: "www.google.com", solve: true,
  });
  const [presets, setPresets] = useState<Record<string, Preset>>({});
  const [health, setHealth] = useState<Health | null>(null);
  const [reachable, setReachable] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [keywords, setKeywords] = useState<DemoKeyword[]>([]);

  const [preview, setPreview] = useState<Result | null>(null);

  const [running, setRunning] = useState<string | null>(null);
  const [trace, setTrace] = useState<Trace | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [view, setViewState] = useState<View>(() => viewFromHash() ?? "organic");

  const keywordRef = useRef<HTMLInputElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const busy = useRef(false);

  const patch = useCallback((next: Partial<FormValues>) => setForm((old) => ({ ...old, ...next })), []);
  // The preset sets the locale fields only. The keyword belongs to the user and is never overwritten.
  const applyPreset = useCallback((name: string, all: Record<string, Preset>) => {
    const p = all[name];
    patch(p ? { preset: name, hl: p.hl, gl: p.gl, domain: p.google_domain, location: "" } : { preset: name });
  }, [patch]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.docTitle;
    store("serp-ui-lang", lang);
  }, [lang, t]);

  const setView = useCallback((next: View) => {
    setViewState(next);
    window.history.replaceState(null, "", `#${next}`);
  }, []);
  useEffect(() => {
    const onHash = () => { const next = viewFromHash(); if (next) setViewState(next); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const start = useCallback(async (values: FormValues, open?: View) => {
    if (busy.current) return;
    busy.current = true;
    const live = values.source === "live";
    let current = newTrace(Date.now());
    setRunning(values.q.trim());
    setResult(null);
    setFailure(null);
    setTrace(live ? current : null);
    // On a phone the form fills the screen, so bring the run into view.
    const top = mainRef.current?.getBoundingClientRect().top ?? 0;
    if (top > window.innerHeight * 0.45) requestAnimationFrame(() => mainRef.current?.scrollIntoView({ block: "start" }));
    try {
      const timeout = health?.run_timeout_s ? health.run_timeout_s * 1000 + 60_000 : DEFAULT_TIMEOUT_MS;
      const data = live
        ? await runLive(values, timeout, (event) => { current = applyEvent(current, event, Date.now()); setTrace(current); })
        : await runSample(values);
      setResult(data);
      if (open) setView(open);
      else setView(pageWasRead(data) ? "organic" : "run");
    } catch (error) {
      setFailure(error instanceof TimeoutError ? { kind: "timeout" }
        : error instanceof StreamError ? { kind: "stream" }
        : { kind: "other", message: error instanceof Error ? error.message : String(error) });
    } finally {
      if (live) setTrace(endTrace(current, Date.now()));
      setRunning(null);
      busy.current = false;
    }
  }, [health, setView]);

  const openSample = useCallback((values: FormValues, open?: View) => {
    const next = { ...values, q: values.q.trim() || sampleKeyword(values.hl), source: "sample" as const };
    setForm(next);
    void start(next, open);
  }, [start]);

  // Load the server's facts once. `/?sample=1` opens the sample result directly, for links and demos.
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    getHealth().then(setHealth, () => setReachable(false));
    getLocales().then((data) => {
      setPresets(data.presets);
      const search = new URLSearchParams(window.location.search);
      const wanted = search.get("preset");
      const name = wanted && data.presets[wanted] ? wanted : data.default_preset;
      applyPreset(name, data.presets);
      if (search.get("sample") === "1") {
        const p = data.presets[name];
        openSample({ ...form, preset: name, hl: p.hl, gl: p.gl, domain: p.google_domain }, viewFromHash() ?? undefined);
      }
    }, () => setReachable(false));
  }, [applyPreset, form, openSample]);

  useEffect(() => {
    let stale = false;
    getDemoKeywords(form.preset).then((data) => { if (!stale) setKeywords(data.keywords); }, () => { /* optional */ });
    return () => { stale = true; };
  }, [form.preset]);

  // The start page previews the block map with the sample for this market. No network leaves the server.
  const previewHl = presets[form.preset]?.hl;
  useEffect(() => {
    if (!previewHl) return;
    let stale = false;
    getSample(previewHl, sampleKeyword(previewHl)).then((data) => { if (!stale) setPreview(data); }, () => { /* optional */ });
    return () => { stale = true; };
  }, [previewHl]);

  const sessionKey = presets[form.preset] ? `${presets[form.preset].hl}-${presets[form.preset].gl}` : "";
  useEffect(() => {
    if (running !== null || !sessionKey) return;
    let stale = false;
    const load = () => getSession(sessionKey).then(
      (data) => { if (!stale) { setSession(data.presets[0] ?? null); setReachable(true); } },
      () => { if (!stale) setReachable(false); });
    void load();
    const timer = window.setInterval(load, SESSION_POLL_MS);
    return () => { stale = true; window.clearInterval(timer); };
  }, [sessionKey, running]);

  const pickKeyword = useCallback((q: string) => {
    patch({ q });
    keywordRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, [patch]);

  const facts = useMemo(() => {
    if (!result) return [];
    const total = result.timing_ms?.total_ms;
    const pages = t.resultPages(result.pages_fetched ?? 0);
    return [
      result.locale?.google_domain, `hl=${result.locale?.hl ?? ""}`, `gl=${result.locale?.gl ?? ""}`,
      result.has_next ? `${pages}, ${t.resultMore}` : pages,
      total ? t.resultTook(seconds(total)) : null,
    ].filter(Boolean);
  }, [result, t]);

  const failureText = failure?.kind === "timeout" ? t.timeout : failure?.kind === "stream" ? t.streamLost
    : failure ? t.requestFailed(failure.message) : "";

  let panel = null;
  if (result) {
    switch (view) {
      case "ai": panel = <AiPanel result={result} />; break;
      case "paa": panel = <PaaPanel result={result} />; break;
      case "organic": panel = <OrganicPanel result={result} />; break;
      case "local": panel = <LocalPanel result={result} />; break;
      case "related": panel = <RelatedPanel result={result} onUse={pickKeyword} />; break;
      case "suggest": panel = <SuggestPanel result={result} onUse={pickKeyword} />; break;
      case "maps": panel = <MapsPanel result={result} />; break;
      case "run": panel = <RunPanel result={result} trace={trace} />; break;
      case "json": panel = <Suspense fallback={<div className="skeleton" role="status" aria-label={t.vJson} />}><JsonPanel result={result} /></Suspense>; break;
    }
  }
  const showMap = result !== null || running !== null;

  return (
    <LangContext value={t}>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>{t.skipToResult}</a>
      <div className="frame">
        <Header lang={lang} onLang={setLang} theme={theme} onTheme={setTheme} health={health} session={session} reachable={reachable} />
        <RunForm values={form} onChange={patch} onPreset={(name) => applyPreset(name, presets)} onSubmit={() => void start(form)}
          running={running !== null} presets={Object.keys(presets).length ? Object.keys(presets) : ["us"]} keywordRef={keywordRef} />
        <main ref={mainRef} id="main" tabIndex={-1} className={showMap ? "work" : "work work-single"}>
          {showMap ? <BlockMap result={result} trace={trace} view={view} onView={setView} /> : null}
          <div className="sheet">
            {running !== null ? (
              <div className="collecting">
                <h1>{t.runningTitle(running)}</h1>
                {trace ? <><p className="lead">{t.runningBody}</p><RunTrace trace={trace} /></> : <div className="skeleton" />}
              </div>
            ) : result ? (
              <>
                <div className="result-head">
                  <h1>{result.query}</h1>
                  <p className="result-facts">{facts.map((fact, i) => <span key={i}>{fact}</span>)}</p>
                  {result.mock ? <p className="aside">{t.sampleNote}</p> : null}
                  <Problems result={result} t={t} />
                </div>
                <section className="panel" key={view}>{panel}</section>
              </>
            ) : failure ? (
              <>
                <div className="notice" data-kind="danger" role="alert">
                  <Icon name="alert" size={20} /><div><h1>{t.failedTitle}</h1><p>{failureText}</p></div>
                </div>
                {trace ? <RunTrace trace={trace} /> : null}
              </>
            ) : (
              <Start noProxy={health !== null && !health.egress?.configured} keywords={keywords}
                sample={preview} onSample={(open) => openSample(form, open)} onUse={pickKeyword} />
            )}
          </div>
        </main>
      </div>
    </LangContext>
  );
}
