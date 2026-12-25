import { useState } from "react";
import type { Lang } from "../lib/i18n";
import { useT } from "../lib/i18n";
import type { Health, Session } from "../lib/types";
import { Popover } from "./affectui/popover";
import { SegmentedControl } from "./affectui/segmented-control";
import { Icon } from "./Icon";

export type Theme = "light" | "dark" | "system";
const minutes = (s = 0) => Math.max(0, Math.ceil(s / 60));

function Setup({ health, session, reachable }: { health: Health | null; session: Session | null; reachable: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const proxy = health?.egress?.configured;
  const summary = !reachable ? t.setupUnknown
    : !health ? t.setup
    : !proxy ? t.setupNoProxy
    : session?.active ? t.setupSession(minutes(session.expires_in_s))
    : t.setupReady;
  const attention = !reachable || (health !== null && !proxy);

  return (
    <div className="setup">
      <button type="button" className="btn btn-quiet" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name={attention ? "alert" : "setup"} />
        <span>{summary}</span>
      </button>
      <Popover open={open} onClose={() => setOpen(false)} title={t.setup} align="end" width={360} focusOnOpen={false}>
        <dl className="facts facts-tight">
          <div><dt>{t.proxy}</dt><dd>{proxy ? health?.egress?.host || health?.egress?.provider : t.proxyOff}</dd></div>
          <div>
            <dt>{t.solver}</dt>
            <dd>{health?.solver?.configured ? t.solverOn : t.solverOff}</dd>
          </div>
          <div>
            <dt>{t.session}</dt>
            <dd>{session?.active ? t.sessionLeft(minutes(session.expires_in_s), minutes(session.ttl_s)) : t.sessionNone}</dd>
          </div>
          {session?.active ? <>
            <div><dt>{t.exitIp}</dt><dd>{session.exit_ip || "?"}{session.exit_geo ? `, ${session.exit_geo}` : ""}</dd></div>
            <div><dt>{t.sessionRuns}</dt><dd>{t.sessionRunsValue(session.runs ?? 0, session.successes ?? 0)}</dd></div>
            <div><dt>{t.cookies}</dt><dd>{session.cookies ?? 0}</dd></div>
            {session.user_agent ? <div><dt>{t.userAgent}</dt><dd className="break">{session.user_agent}</dd></div> : null}
          </> : null}
        </dl>
      </Popover>
    </div>
  );
}

export function Header(props: {
  lang: Lang; onLang: (lang: Lang) => void; theme: Theme; onTheme: (theme: Theme) => void;
  health: Health | null; session: Session | null; reachable: boolean;
}) {
  const t = useT();
  return (
    <header className="header">
      <a className="brand" href="/">
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
          <rect width="32" height="32" rx="6" className="brand-ground" />
          <rect x="7" y="7" width="18" height="4" className="brand-line" />
          <rect x="7" y="14" width="18" height="4" className="brand-hit" />
          <rect x="7" y="21" width="11" height="4" className="brand-line" />
        </svg>
        <span>SERP KIT</span>
      </a>
      <div className="header-tools">
        <Setup health={props.health} session={props.session} reachable={props.reachable} />
        <SegmentedControl<Lang> variant="tray" size="lg" aria-label={t.language} value={props.lang} onChange={props.onLang}
          options={[{ value: "en", label: "EN", ariaLabel: "English" }, { value: "ja", label: "日本語" }]} />
        <SegmentedControl<Theme> variant="tray" size="lg" aria-label={t.theme} value={props.theme} onChange={props.onTheme}
          options={[
            { value: "light", icon: <Icon name="light" size={16} />, ariaLabel: t.themeLight },
            { value: "dark", icon: <Icon name="dark" size={16} />, ariaLabel: t.themeDark },
            { value: "system", icon: <Icon name="system" size={16} />, ariaLabel: t.themeSystem },
          ]} />
      </div>
    </header>
  );
}
