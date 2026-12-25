import type { StageEvent } from "./trace";
import type { DemoKeyword, FormValues, Health, Preset, Result, Session } from "./types";

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok && response.status !== 502) throw new Error(`HTTP ${response.status}`);
  return response.json() as Promise<T>;
}

export const getHealth = () => getJson<Health>("/api/health");
export const getLocales = () => getJson<{ default_preset: string; presets: Record<string, Preset> }>("/api/locales");
export const getDemoKeywords = (preset: string) =>
  getJson<{ keywords: DemoKeyword[] }>(`/api/demo-keywords?preset=${encodeURIComponent(preset)}`);
export const getSession = (preset: string) =>
  getJson<{ presets: Session[] }>(`/api/session?preset=${encodeURIComponent(preset)}`);

export const getSample = (hl: string, q: string) =>
  getJson<Result>(`/api/scrape?${new URLSearchParams({ mock: "1", hl, q })}`);

function query(form: FormValues): URLSearchParams {
  return new URLSearchParams({
    q: form.q.trim(), preset: form.preset, hl: form.hl.trim(), gl: form.gl.trim(),
    domain: form.domain.trim(), location: form.location.trim(), pages: form.pages,
    mock: form.source === "sample" ? "1" : "0", solve: form.solve ? "1" : "0",
  });
}

export class TimeoutError extends Error {}
/** The event stream dropped before a result arrived. */
export class StreamError extends Error {}

export async function runSample(form: FormValues): Promise<Result> {
  try {
    return await getJson<Result>(`/api/scrape?${query(form)}`, AbortSignal.timeout(30_000));
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") throw new TimeoutError();
    throw error;
  }
}

export function runLive(form: FormValues, timeoutMs: number, onStage: (event: StageEvent) => void): Promise<Result> {
  return new Promise((resolve, reject) => {
    const source = new EventSource(`/api/scrape/stream?${query(form)}`);
    const stop = () => { clearTimeout(timer); source.close(); };
    const timer = setTimeout(() => { stop(); reject(new TimeoutError()); }, timeoutMs);
    source.onmessage = (message) => {
      let event;
      try { event = JSON.parse(message.data); } catch { return; }
      if (event.type === "stage") onStage(event);
      else if (event.type === "result") { stop(); resolve(event.result); }
      else if (event.type === "error") { stop(); reject(new Error(event.message || "error")); }
    };
    // EventSource would reconnect by itself and start a second run.
    source.onerror = () => { stop(); reject(new StreamError()); };
  });
}
