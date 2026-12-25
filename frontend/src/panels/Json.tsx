import { CopyButton } from "../components/CopyButton";
import { JsonViewer } from "../components/uiarc/json-viewer/json-viewer";
import { useT } from "../lib/i18n";
import type { Result } from "../lib/types";
import { PanelHead } from "./shared";

export default function JsonPanel({ result }: { result: Result }) {
  const t = useT();
  return (
    <>
      <PanelHead title={t.vJson}><CopyButton label={t.copyJson} text={() => JSON.stringify(result, null, 2)} /></PanelHead>
      <div className="arc-theme"><JsonViewer data={result} rootName="result" label={t.vJson} labels={t.json} maxHeight="min(68vh, 720px)" /></div>
    </>
  );
}
