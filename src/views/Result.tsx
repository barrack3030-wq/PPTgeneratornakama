import { useState } from 'react';
import { useApp } from '../app-context';
import type { Project } from '../types';
import { fullPrompt, generate, hasLogo, slidePrompt } from '../lib/prompts';
import { buildPptx } from '../lib/pptx';
import { parseDeck } from '../lib/parse';
import { backupZip, copy, download, projectZip, safeName, settingsJson } from '../lib/exports';

import SlideImages from './SlideImages';

const AI_LINKS = [['ChatGPT', 'https://chatgpt.com/'], ['Claude', 'https://claude.ai/'], ['Copilot', 'https://copilot.microsoft.com/'], ['DeepSeek', 'https://chat.deepseek.com/']] as const;

const TABS = [['json', 'PPT JSON Prompt', 'PPT_JSON_Prompt'], ['visual', 'Visual Prompts', 'Visual_Prompts'], ['manifest', 'Asset Manifest', 'Asset_Manifest']] as const;
type Tab = (typeof TABS)[number][0];

function highlight(line: string) {
  if (/^#{1,3} /.test(line)) return <span className="font-bold text-amber-300">{line}</span>;
  const kv = /^(\s*(?:- )?)("[^"]+"|[A-Za-z][A-Za-z _]{1,28})(:)(.*)$/.exec(line);
  const parts = (s: string) => s.split(/(#[0-9A-Fa-f]{6}\b|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|\b\d+(?:\.\d+)?%?)/g).map((t, i) =>
    i % 2 === 0 ? t : <span key={i} className={t.startsWith('"') ? 'text-emerald-300' : 'text-orange-300'}>{t}{t.startsWith('#') && <span className="ml-1 inline-block size-2.5 border border-white/40" style={{ background: t }} />}</span>);
  return kv ? <>{kv[1]}<span className="text-sky-300">{kv[2]}</span>{kv[3]}{parts(kv[4])}</> : <>{parts(line)}</>;
}

export default function Result({ id }: { id: string }) {
  const app = useApp();
  const p = app.projects.find(x => x.id === id);
  const [tab, setTab] = useState<Tab>('json');
  const [editing, setEditing] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [building, setBuilding] = useState(false);
  const [pptError, setPptError] = useState('');
  const o = p?.outputs;
  if (!p || !o) return <p>Belum ada hasil. <button className="btn" onClick={() => app.go(p ? { name: 'wizard', id } : { name: 'home' })}>Kembali</button></p>;
  const brand = app.brands.find(b => b.id === p.brandId);
  const [, title, file] = TABS.find(t => t[0] === tab)!;
  const text = o[tab];
  const update = (outputs: Project['outputs']) => app.saveProject({ ...p, outputs, updatedAt: Date.now() });
  const doCopy = async (t: string, what: string) => (await copy(t)) ? app.toast(`${what} disalin.`) : app.toast('Browser menolak menyalin. Pilih teks lalu salin manual.', true);
  const regenerate = async () => {
    if (o.edited && !(await app.confirm('Editan manual Anda akan diganti. Regenerate?', 'Regenerate'))) return;
    update(generate(p, brand, app.assets)); setEditing(false); app.toast('Prompt dibuat ulang dari pengaturan proyek.');
  };
  const zip = async () => {
    setZipping(true);
    try { download(`${safeName(p.name)}.zip`, await projectZip(p, brand, app.assets)); app.toast('Project package diunduh.'); }
    catch (e) { app.toast('Gagal membuat ZIP: ' + (e as Error).message, true); }
    setZipping(false);
  };
  const pptx = async () => {
    setBuilding(true); setPptError('');
    try {
      const deck = parseDeck(p.answer ?? '');
      download(`${safeName(p.name)}.pptx`, await buildPptx(p, brand, app.assets, deck));
      app.toast(`PPTX ${deck.length} slide diunduh.`);
    } catch (e) { setPptError((e as Error).message); }
    setBuilding(false);
  };
  const needs = (hasLogo(p, brand) ? 1 : 0) + Object.keys(p.assignments).filter(k => app.assets.some(a => a.id === k)).length;
  let count = 0;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-semibold tracking-tight">{p.name}</h1><p className="hint">Dibuat {new Date(o.generatedAt).toLocaleString('id-ID')}{o.edited ? ' · sudah diedit' : ''}</p></div>
        <button className="btn" onClick={() => app.go({ name: 'wizard', id })}>← Ubah pengaturan</button>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-5">
        <SlideImages project={p} brand={brand} />
        <section className="card space-y-3" aria-label="Buat PPTX">
          <h2 className="h2">Ingin file PowerPoint? Pilih salah satu</h2>
          <div className="rounded-xl border border-stone-200 p-4">
            <h3 className="text-sm font-semibold">Cara 1 — Buat PPTX di sini (warna, logo, dan gambar sesuai pengaturan)</h3>
            <ol className="hint mt-2 list-decimal space-y-1 pl-4">
              <li>Salin prompt JSON, tempel di AI apa pun (Gemini, ChatGPT, Claude, Copilot, DeepSeek, dll.), lalu kirim.</li>
              <li>Klik tombol salin pada blok kode jawabannya. Gambar tidak perlu dilampirkan ke AI; aplikasi yang memasukkannya.</li>
              <li>Tempel di bawah, lalu klik Download PPTX.</li>
            </ol>
            <button className="btn mt-3" onClick={() => doCopy(o.full, 'Prompt JSON')}>1. Salin prompt JSON</button>
            <textarea aria-label="Jawaban JSON dari AI" className="input mt-3 h-32 font-mono text-xs" spellCheck={false} placeholder='Tempel jawaban AI di sini: { "presentation": …, "slides": [ … ] }'
              value={p.answer ?? ''} onChange={e => { setPptError(''); app.saveProject({ ...p, answer: e.target.value, updatedAt: Date.now() }); }} />
            {pptError && <p role="alert" className="mt-2 text-sm text-red-700">{pptError}</p>}
            <button className="btn btn-primary mt-3" disabled={building || !p.answer?.trim()} onClick={pptx}>{building ? 'Menyusun PPTX…' : 'Download PPTX'}</button>
          </div>
          <div className="rounded-xl border border-stone-200 p-4">
            <h3 className="text-sm font-semibold">Cara 2 — Gemini yang membuat slidenya (khusus Gemini Canvas)</h3>
            <p className="hint mt-1">Di Gemini pilih Canvas, lampirkan file dari folder assets, lalu tempel prompt ini. Ekspor ke Google Slides, kemudian File → Download → .pptx. Tata letak dari Gemini bisa berbeda dari preview.</p>
            <button className="btn mt-3" onClick={() => doCopy(slidePrompt(o), 'Prompt untuk slide')}>Copy Prompt untuk Slide Gemini</button>
          </div>
        </section>
        <section className="card min-w-0 !p-0">
          <div role="tablist" className="flex overflow-x-auto border-b border-stone-200 px-2">
            {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`border-b-2 px-4 py-3 text-sm font-medium whitespace-nowrap ${tab === k ? 'border-stone-900' : 'border-transparent text-stone-500'}`} onClick={() => { setTab(k); setEditing(false); }}>{l}</button>)}
          </div>
          <div className="flex flex-wrap gap-2 p-3">
            <button className="btn" onClick={() => doCopy(text, title)}>Copy</button>
            <button className="btn" onClick={() => doCopy(o.full, 'Semua hasil')}>Copy All</button>
            <button className="btn" onClick={() => download(`${file}.txt`, text)}>Download</button>
            <button className="btn" aria-pressed={editing} onClick={() => setEditing(!editing)}>{editing ? 'Selesai edit' : 'Edit'}</button>
            <button className="btn" onClick={regenerate}>Regenerate</button>
          </div>
          {editing ? (
            <textarea aria-label={`Edit ${title}`} spellCheck={false} className="block h-[34rem] w-full resize-y rounded-b-2xl bg-stone-950 p-4 font-mono text-xs leading-5 text-stone-100" value={text}
              onChange={e => { const n = { ...o, [tab]: e.target.value, edited: true }; n.full = fullPrompt(n.json, n.visual, n.manifest); update(n); }} />
          ) : (
            <div data-code tabIndex={0} className="h-[34rem] overflow-auto rounded-b-2xl bg-stone-950 py-3 font-mono text-xs leading-5 text-stone-200">
              {text.split('\n').map((l, i) => <div key={i} className="flex"><span className="w-12 shrink-0 pr-3 text-right text-stone-600 select-none">{++count}</span><span className="min-w-0 flex-1 pr-4 break-words whitespace-pre-wrap">{highlight(l)}</span></div>)}
            </div>
          )}
        </section>
        </div>
        <aside className="card space-y-4" aria-label="Export ke AI">
          <h2 className="text-sm font-bold tracking-widest">EXPORT KE AI</h2>
          <ol className="hint list-decimal space-y-1 pl-4">
            <li>Unduh project package dan ekstrak.</li><li>Buka AI pilihan Anda.</li>
            <li>{needs ? <b className="text-stone-800">Lampirkan sendiri gambar/logo dari folder assets.</b> : 'Proyek ini tidak memakai gambar.'}</li>
            <li>Ikuti Cara 1 atau Cara 2 untuk mendapatkan file PowerPoint.</li>
          </ol>
          <p className="rounded-lg bg-amber-50 p-3 text-[13px] text-amber-900">PPT Studio tidak mengirim apa pun ke AI. File yang tidak Anda lampirkan tidak akan terbaca oleh AI.</p>
          <div className="space-y-2">
            <button className="btn btn-primary w-full" disabled={zipping} onClick={zip}>{zipping ? 'Menyiapkan ZIP…' : 'Download Project Package (.zip)'}</button>
            <a className="btn w-full" href="https://gemini.google.com/" target="_blank" rel="noopener noreferrer">Buka Gemini ↗</a>
            <div className="grid grid-cols-2 gap-2">{AI_LINKS.map(([name, url]) => <a key={name} className="btn" href={url} target="_blank" rel="noopener noreferrer">{name} ↗</a>)}</div>
          </div>
          <div className="space-y-1.5">
            <h3 className="label">Copy Prompt</h3>
            {([['Copy Full Prompt', o.full], ['Copy PPT JSON Prompt', o.json], ['Copy Visual Prompts', o.visual], ['Copy Asset Manifest', o.manifest], ['Copy All', o.full]] as const).map(([l, t]) => <button key={l} className="btn w-full" onClick={() => doCopy(t, l.replace('Copy ', ''))}>{l}</button>)}
          </div>
          <div className="space-y-1.5">
            <h3 className="label">Download</h3>
            {([['PPT JSON Prompt (.txt)', 'PPT_JSON_Prompt.txt', () => o.json], ['PPT JSON (.json)', 'PPT_Structure.json', () => o.structure], ['Visual Prompts (.txt)', 'Visual_Prompts.txt', () => o.visual], ['Asset Manifest (.txt)', 'Asset_Manifest.txt', () => o.manifest], ['Project Settings (.json)', 'Project_Settings.json', () => settingsJson(p, brand)]] as const).map(([l, f, get]) => <button key={f} className="btn w-full !justify-start" onClick={() => download(f, get())}>{l}</button>)}
            <p className="hint">PPT JSON (.json) adalah kerangka yang disusun PPT Studio. Isi final dibuat oleh AI Anda. Editan teks di tab tidak mengubah file ini.</p>
            <button className="btn w-full !justify-start" onClick={async () => download(`Project_${safeName(p.name)}_backup.zip`, await backupZip({ projects: [p], brands: brand ? [brand] : [], assets: app.assets.filter(a => p.assignments[a.id]) }))}>Export project (backup)</button>
          </div>
          {p.history.length > 1 && <details><summary className="text-sm font-medium">Riwayat prompt ({p.history.length})</summary><ul className="mt-2 space-y-1">{p.history.map(h => <li key={h.at} className="flex items-center justify-between text-xs">{new Date(h.at).toLocaleString('id-ID')}<button className="underline" onClick={() => doCopy(h.full, 'Versi lama')}>Salin</button></li>)}</ul></details>}
        </aside>
      </div>
    </div>
  );
}
