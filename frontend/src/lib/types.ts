/** The JSON contract from scraper/schemas.py, as the viewer reads it. */
export interface Organic { position: number; title: string; link: string; snippet?: string; page?: number }
export interface Question { question: string; snippet?: string; link?: string }
export interface Place {
  position: number; title: string; address?: string; phone?: string; hours?: string;
  rating?: number | null; reviews?: number | null; website?: string;
}
export interface RunError { code?: string; message?: string }
export interface Solve { outcome?: string; error?: string }
export interface Timing {
  total_ms?: number; search_ms?: number; autocomplete_ms?: number; maps_ms?: number;
  heads?: { paa?: boolean; pasf?: boolean; related?: boolean };
  dupes_dropped?: number; web_fallback?: boolean;
}
export interface Result {
  query: string;
  locale?: { hl?: string; gl?: string; google_domain?: string; city?: string; country?: string };
  organic?: Organic[];
  related_searches?: string[];
  related_questions?: Question[];
  ai_overview?: { text_blocks?: string[]; links?: { title?: string; link: string }[]; source?: string } | null;
  local_results?: Place[];
  autocomplete?: string[];
  maps_local_results?: Place[];
  has_next?: boolean;
  pages_fetched?: number;
  solves?: Solve[];
  timing_ms?: Timing;
  errors?: RunError[];
  mock?: boolean;
}

export interface Preset { hl: string; gl: string; google_domain: string; city?: string }
export interface Health {
  solver?: { configured?: boolean; balance?: number | null };
  egress?: { configured?: boolean; host?: string | null; provider?: string | null; warnings?: string[] };
  run_timeout_s?: number;
}
export interface Session {
  active: boolean; sessid?: string; age_s?: number; ttl_s?: number; expires_in_s?: number;
  exit_ip?: string; exit_geo?: string; user_agent?: string;
  runs?: number; successes?: number; solve_failures?: number; cookies?: number;
}
export interface DemoKeyword { q: string; expects: string }

export interface FormValues {
  q: string; preset: string; pages: "1" | "2" | "3"; source: "live" | "sample";
  location: string; hl: string; gl: string; domain: string; solve: boolean;
}

export type View = "ai" | "paa" | "organic" | "local" | "related" | "suggest" | "maps" | "run" | "json";
