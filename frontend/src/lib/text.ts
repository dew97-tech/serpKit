export function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

/** Scraped links are untrusted: only http(s) may become an href. */
export function safeUrl(link: string | undefined): string | undefined {
  if (!link) return undefined;
  try {
    const url = new URL(link);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function urlParts(link: string): { host: string; path: string } {
  try {
    const url = new URL(link);
    if (!url.hostname) return { host: link, path: "" };
    let path = url.pathname + url.search;
    try { path = decodeURI(path); } catch { /* keep the encoded form */ }
    return { host: url.hostname.replace(/^www\./, ""), path: path === "/" ? "" : path };
  } catch {
    return { host: link, path: "" };
  }
}

export function seconds(ms: number): string {
  if (ms >= 60_000) return `${Math.floor(ms / 60_000)}m ${String(Math.floor((ms % 60_000) / 1000)).padStart(2, "0")}s`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export const isOnlyUrl = (value: string) => /^https?:\/\/\S+$/.test(value);

/** Drops the "code: " prefix the API repeats and Playwright's call log, and shortens long URLs. */
export function errorText(code: string, message: string): string {
  const body = message.startsWith(`${code}:`) ? message.slice(code.length + 1).trim() : message;
  return truncate(body.replace(/\s*Call log:[\s\S]*$/, "").replace(/https?:\/\/\S+/g, (url) => truncate(url, 90)), 320);
}
