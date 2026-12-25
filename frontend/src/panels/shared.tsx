import type { ReactNode } from "react";
import { pageWasRead } from "../lib/blocks";
import { useT } from "../lib/i18n";
import type { Result } from "../lib/types";

export function PanelHead({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="panel-head"><h2>{title}</h2><div className="panel-actions">{children}</div></div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}

/** An absent block means something only when the page itself was read. */
export function EmptyBlock({ result, children }: { result: Result; children: ReactNode }) {
  const t = useT();
  return <Empty>{pageWasRead(result) ? children : t.emptyBlocked}</Empty>;
}
