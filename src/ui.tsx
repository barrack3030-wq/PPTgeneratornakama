import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { isHex } from './lib/color';

export function useUrl(blob?: Blob) {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : ''), [blob]);
  useEffect(() => () => { if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); }, [url]);
  return url;
}
export function Thumb({ blob, alt, className = '' }: { blob?: Blob; alt: string; className?: string }) {
  const url = useUrl(blob);
  return url ? <img src={url} alt={alt} className={`object-contain ${className}`} /> : null;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="block"><span className="label">{label}</span>{children}{hint && <span className="hint mt-1 block">{hint}</span>}</label>;
}
export function Select({ label, value, options, onChange }: { label: string; value: string; options: readonly (string | readonly [string, string])[]; onChange: (v: string) => void }) {
  return (
    <Field label={label}>
      <select className="input" value={value} onChange={e => onChange(e.target.value)}>
        {options.map(o => { const [v, l] = typeof o === 'string' ? [o, o] : o; return <option key={v} value={v}>{l}</option>; })}
      </select>
    </Field>
  );
}
export function Chips({ options, value, onPick }: { options: readonly (string | readonly [string, string])[]; value: string | string[]; onPick: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(o => {
        const [v, l] = typeof o === 'string' ? [o, o] : o;
        const on = Array.isArray(value) ? value.includes(v) : value === v;
        return <button type="button" key={v} aria-pressed={on} className={`chip ${on ? 'chip-on' : ''}`} onClick={() => onPick(v)}>{l}</button>;
      })}
    </div>
  );
}
export function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="flex items-center gap-3 text-sm font-medium" onClick={() => onChange(!on)}>
      <span className={`relative h-6 w-11 rounded-full transition ${on ? 'bg-stone-900' : 'bg-stone-300'}`}><span className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${on ? 'left-5.5' : 'left-0.5'}`} /></span>
      {label}
    </button>
  );
}
export function Slider({ label, value, min, max, unit = '%', onChange }: { label: string; value: number; min: number; max: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <Field label={`${label}: ${value}${unit}`}>
      <input type="range" className="w-full accent-stone-900" min={min} max={max} value={value} onChange={e => onChange(+e.target.value)} />
    </Field>
  );
}
export function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-2">
        <input type="color" aria-label={`${label} (pemilih warna)`} value={value} onChange={e => onChange(e.target.value.toUpperCase())} className="h-9 w-10 shrink-0 cursor-pointer rounded border border-stone-300 bg-white p-0.5" />
        <input aria-label={`${label} (HEX)`} className="input font-mono uppercase" maxLength={7} value={text}
          onChange={e => { const v = e.target.value.startsWith('#') ? e.target.value : '#' + e.target.value; setText(v); if (isHex(v)) onChange(v.toUpperCase()); }}
          onBlur={() => setText(value)} />
      </div>
    </div>
  );
}
export function Drop({ accept, multiple, onFiles, children }: { accept: string; multiple?: boolean; onFiles: (f: File[]) => void; children: ReactNode }) {
  const [over, setOver] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div role="button" tabIndex={0} onClick={() => ref.current?.click()} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), ref.current?.click())}
      onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); const f = [...e.dataTransfer.files]; if (f.length) onFiles(multiple ? f : f.slice(0, 1)); }}
      className={`rounded-xl border-2 border-dashed p-6 text-center text-sm ${over ? 'border-stone-900 bg-stone-100' : 'border-stone-300 hover:border-stone-500'}`}>
      {children}
      <input ref={ref} type="file" hidden accept={accept} multiple={multiple} onClick={e => e.stopPropagation()} onChange={e => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) onFiles(f); }} />
    </div>
  );
}
export function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-stone-300 px-6 py-10 text-center">
      <div aria-hidden className="mx-auto mb-3 flex h-10 w-16 items-center justify-center rounded-md border border-stone-300 bg-white"><div className="h-1 w-8 rounded bg-amber-600/60" /></div>
      <p className="font-medium">{title}</p><p className="hint mx-auto mt-1 max-w-md">{text}</p>
      {children && <div className="mt-4 flex justify-center gap-2">{children}</div>}
    </div>
  );
}
