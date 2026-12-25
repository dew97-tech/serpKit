import { useId, useState, type FormEvent, type RefObject } from "react";
import { useT } from "../lib/i18n";
import type { FormValues } from "../lib/types";
import { SegmentedControl } from "./affectui/segmented-control";
import { Select } from "./affectui/select";
import { Icon } from "./Icon";

export function RunForm({ values, onChange, onPreset, onSubmit, running, presets, keywordRef }: {
  values: FormValues;
  onChange: (patch: Partial<FormValues>) => void;
  onPreset: (preset: string) => void;
  onSubmit: () => void;
  running: boolean;
  presets: string[];
  keywordRef: RefObject<HTMLInputElement | null>;
}) {
  const t = useT();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [missing, setMissing] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (running) return;
    if (!values.q.trim()) { setMissing(true); keywordRef.current?.focus(); return; }
    onSubmit();
  };

  return (
    <form className="runform" aria-label={t.formLabel} aria-busy={running} onSubmit={submit} noValidate>
      <div className="runform-main">
        <div className="f-market">
          <Select size="lg" label={t.market} value={values.preset} onChange={onPreset} disabled={running}
            options={presets.map((name) => ({ value: name, label: t.marketNames[name] ?? name }))} />
        </div>
        <div className="f-keyword">
          <label className="label" htmlFor={`${id}-q`}>{t.keyword}</label>
          <input id={`${id}-q`} ref={keywordRef} className="input input-lead" type="search" enterKeyHint="search" autoComplete="off"
            value={values.q} placeholder={t.keywordPh} disabled={running} aria-invalid={missing || undefined}
            aria-describedby={missing ? `${id}-miss` : undefined}
            onChange={(e) => { setMissing(false); onChange({ q: e.target.value }); }} />
          {missing ? <p id={`${id}-miss`} className="field-error" role="alert">{t.keywordMissing}</p> : null}
        </div>
        <div className="f-pages">
          <span className="label" id={`${id}-pages`}>{t.pages}</span>
          <SegmentedControl<FormValues["pages"]> variant="tray" size="lg" fullWidth aria-labelledby={`${id}-pages`} value={values.pages}
            disabled={running} onChange={(pages) => onChange({ pages })}
            options={[{ value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3", label: "3" }]} />
        </div>
        <button type="submit" className="btn btn-run" disabled={running}>{running ? t.running : t.run}</button>
      </div>

      <div className="runform-more">
        <SegmentedControl<FormValues["source"]> variant="tray" size="lg" aria-label={t.source} value={values.source} disabled={running}
          onChange={(source) => onChange({ source })}
          options={[{ value: "live", label: t.sourceLive }, { value: "sample", label: t.sourceSample }]} />
        <button type="button" className="btn btn-quiet" aria-expanded={open} aria-controls={`${id}-more`} onClick={() => setOpen(!open)}>
          <Icon name="options" /><span>{t.options}</span>
        </button>
        <p className="target">{values.domain}<span>hl={values.hl}</span><span>gl={values.gl}</span></p>
      </div>

      <div id={`${id}-more`} className="options" hidden={!open}>
        <div className="f-location">
          <label className="label" htmlFor={`${id}-loc`}>{t.location}</label>
          <input id={`${id}-loc`} className="input" value={values.location} placeholder={t.locationPh} disabled={running}
            aria-describedby={`${id}-loch`} onChange={(e) => onChange({ location: e.target.value })} />
          <p id={`${id}-loch`} className="hint">{t.locationHint}</p>
        </div>
        {(["hl", "gl", "domain"] as const).map((key) => (
          <div key={key} className={`f-${key}`}>
            <label className="label" htmlFor={`${id}-${key}`}>{t[key]}</label>
            <input id={`${id}-${key}`} className="input" value={values[key]} disabled={running} autoCapitalize="none" spellCheck={false}
              onChange={(e) => onChange({ [key]: e.target.value })} />
          </div>
        ))}
        <label className="check">
          <input type="checkbox" checked={values.solve} disabled={running} onChange={(e) => onChange({ solve: e.target.checked })} />
          <span>{t.solve}</span>
        </label>
      </div>
    </form>
  );
}
