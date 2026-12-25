import { useEffect, useRef, useState } from "react";
import { useT } from "../lib/i18n";
import { Icon, type IconName } from "./Icon";
import { writeClipboard } from "./uiarc/use-copy-feedback";

/** Copies text and says so in place. Without `icon` it shows its label. */
export function CopyButton({ text, label, icon }: { text: () => string; label: string; icon?: IconName }) {
  const t = useT();
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    window.clearTimeout(timer.current);
    try { await writeClipboard(text()); setState("done"); } catch { setState("failed"); }
    timer.current = window.setTimeout(() => setState("idle"), 1600);
  };
  const said = state === "done" ? t.copied : state === "failed" ? t.copyFailed : "";

  return (
    <button type="button" className={icon ? "btn btn-icon" : "btn"} data-copy={state} onClick={copy}
      aria-label={icon ? label : undefined} title={icon ? label : undefined}>
      <span className="t-icon-swap" data-state={state === "idle" ? "a" : "b"} aria-hidden="true">
        <span className="t-icon" data-icon="a"><Icon name={icon ?? "copy"} /></span>
        <span className="t-icon" data-icon="b"><Icon name={state === "failed" ? "cross" : "check"} /></span>
      </span>
      {icon ? null : <span>{label}</span>}
      <span className="sr-only" role="status">{said}</span>
    </button>
  );
}
