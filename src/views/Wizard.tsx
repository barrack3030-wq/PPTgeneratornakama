import { useState } from 'react';
import { useApp } from '../app-context';
import type { Assignment, Look, Project } from '../types';
import { AUDIENCES, LANGUAGES, LOGO_MODES, LOGO_POS, RATIOS, SLIDE_COUNTS, STYLES, TONES, TYPES, USAGES, VISUALS } from '../lib/constants';
import { extractDocument } from '../lib/docs';
import { buildOutline, placeAssets, presentationTitle, sourceText } from '../lib/outline';
import { generate, hasContent } from '../lib/prompts';
import { Chips, Drop, Field, Select, Slider, Thumb } from '../ui';
import { LogoControls, PaletteEditor } from '../look';
import { Preview } from '../preview';
import { ImageDrop } from './Assets';
import { blankBrand, withLogo } from './Brands';

const STEPS = ['Content', 'Purpose', 'Design', 'Branding', 'Advanced Settings', 'Review & Generate'];
const TOPICS = ['Strategi Pengembangan Bisnis 2027', 'Laporan Kinerja Tahunan', 'Company Profile', 'Proposal Kerja Sama', 'Rencana Pengembangan Organisasi', 'Strategi Digitalisasi', 'Presentasi Keuangan', 'Program Pemberdayaan UMKM'];

export default function Wizard({ id }: { id: string }) {
  const app = useApp();
  const p = app.projects.find(x => x.id === id);
  const [extract, setExtract] = useState<{ busy?: boolean; error?: string }>({});
  const [busy, setBusy] = useState(false);
  if (!p) return <p>Proyek tidak ditemukan. <button className="btn" onClick={() => app.go({ name: 'home' })}>Ke dashboard</button></p>;
  const brand = app.brands.find(b => b.id === p.brandId);
  const set = (patch: Partial<Project>) => app.saveProject({ ...p, ...patch, updatedAt: Date.now() });
  const content = (c: Partial<Project['content']>) => {
    const next = { ...p, content: { ...p.content, ...c } };
    set({ content: next.content, name: presentationTitle(next).slice(0, 80) || 'Presentasi tanpa judul' });
  };
  const purpose = (x: Partial<Project['purpose']>) => set({ purpose: { ...p.purpose, ...x } });
  const adv = (x: Partial<Project['advanced']>) => set({ advanced: { ...p.advanced, ...x } });
  const look = (l: Look) => set({ look: { palette: l.palette, gradient: l.gradient, logo: l.logo } });
  const pickBrand = (bid: string) => {
    const b = app.brands.find(x => x.id === bid);
    set({ brandId: bid, look: b ? structuredClone({ palette: b.palette, gradient: b.gradient, logo: b.logo }) : { ...p.look, logo: { ...p.look.logo } } });
  };
  const step = p.step, ready = hasContent(p);
  const goStep = (n: number) => { set({ step: n }); window.scrollTo(0, 0); };

  const onDoc = async ([file]: File[]) => {
    setExtract({ busy: true });
    try {
      const docText = await extractDocument(file);
      content({ docName: file.name, docSize: file.size, docText }); setExtract({});
    } catch (e) {
      content({ docName: file.name, docSize: file.size, docText: '' });
      setExtract({ error: `Gagal membaca "${file.name}": ${(e as Error).message}` });
    }
  };

  const run = async () => {
    if (p.outputs?.edited && !(await app.confirm('Hasil yang sudah Anda edit akan diganti dengan hasil baru. Lanjutkan?', 'Ganti'))) return;
    setBusy(true);
    await new Promise(r => setTimeout(r, 30));
    try {
      const outputs = generate(p, brand, app.assets);
      set({ outputs, history: [{ at: outputs.generatedAt, full: outputs.full }, ...p.history].slice(0, 5) });
      app.go({ name: 'result', id: p.id });
    } catch (e) { app.toast('Gagal membuat prompt: ' + (e as Error).message, true); }
    setBusy(false);
  };

  const outline = step >= 3 && ready ? buildOutline(p) : [];
  const places = outline.length ? placeAssets(p, app.assets, outline) : [];
  const assign = (aid: string, a?: Assignment) => {
    const next = { ...p.assignments };
    if (a) next[aid] = a; else delete next[aid];
    set({ assignments: next });
  };

  return (
    <div className="space-y-5">
      <nav aria-label="Langkah" className="flex gap-1.5 overflow-x-auto">
        {STEPS.map((s, i) => (
          <button key={s} aria-current={i === step ? 'step' : undefined} disabled={i > 0 && !ready} onClick={() => goStep(i)} className="min-w-28 flex-1 text-left disabled:opacity-40">
            <div className={`h-1 rounded ${i <= step ? 'bg-stone-900' : 'bg-stone-200'}`} />
            <div className={`mt-1.5 text-xs font-semibold uppercase tracking-wide ${i === step ? '' : 'text-stone-500'}`}>{i + 1}. {s}</div>
          </button>
        ))}
      </nav>

      <div className={step === 2 || step === 3 || step === 5 ? 'grid items-start gap-5 lg:grid-cols-[1.15fr_1fr]' : 'mx-auto max-w-3xl'}>
        <div className="space-y-5">
          {step === 0 && (
            <section className="card space-y-4">
              <h1 className="text-xl font-semibold">Apa materi presentasi Anda?</h1>
              <div className="grid gap-2 sm:grid-cols-3">
                {([['topic', 'Start with a Topic', 'Cukup tema presentasi'], ['write', 'Write Your Own Content', 'Tulis atau tempel materi'], ['upload', 'Upload Document', 'PDF, DOCX, TXT, MD']] as const).map(([m, t, d]) => (
                  <button key={m} aria-pressed={p.content.mode === m} onClick={() => content({ mode: m })} className={`rounded-xl border p-3 text-left ${p.content.mode === m ? 'border-stone-900 ring-1 ring-stone-900' : 'border-stone-200'}`}><div className="text-sm font-semibold">{t}</div><div className="hint">{d}</div></button>
                ))}
              </div>
              <Field label={p.content.mode === 'topic' ? 'Tema presentasi' : 'Judul presentasi (opsional)'}><input className="input" value={p.content.topic} onChange={e => content({ topic: e.target.value })} placeholder="Mis. Strategi Pengembangan Bisnis 2027" /></Field>
              {p.content.mode === 'topic' && <div className="flex flex-wrap gap-2">{TOPICS.map(t => <button key={t} className="chip" onClick={() => content({ topic: t })}>{t}</button>)}</div>}
              {p.content.mode === 'write' && <Field label="Materi" hint={`${p.content.text.length.toLocaleString('id')} karakter. Baris "# Judul" atau "1. Judul" menjadi pemisah bagian.`}><textarea className="input min-h-80 leading-relaxed" value={p.content.text} onChange={e => content({ text: e.target.value })} /></Field>}
              {p.content.mode === 'upload' && (
                <div className="space-y-3">
                  <Drop accept=".pdf,.docx,.txt,.md,.markdown" onFiles={onDoc}><b>Upload dokumen</b><p className="hint">Diproses di browser Anda, tidak dikirim ke server.</p></Drop>
                  {extract.busy && <p role="status" className="text-sm">Mengekstrak teks…</p>}
                  {extract.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{extract.error}</p>}
                  {p.content.docName && <p className="text-sm" data-docinfo><b>{p.content.docName}</b> · {(p.content.docSize / 1024).toFixed(1)} KB · {p.content.docText ? `berhasil diekstrak (${p.content.docText.length.toLocaleString('id')} karakter)` : 'tidak ada teks'}</p>}
                  {p.content.docText && <Field label="Preview teks hasil ekstraksi (bisa Anda koreksi)"><textarea className="input h-64 font-mono text-xs" value={p.content.docText} onChange={e => content({ docText: e.target.value })} /></Field>}
                </div>
              )}
            </section>
          )}

          {step === 1 && (
            <section className="card space-y-5">
              <h1 className="text-xl font-semibold">Untuk apa dan untuk siapa?</h1>
              <div className="grid gap-4 sm:grid-cols-2">
                <Select label="Presentation Type" value={p.purpose.type} options={TYPES} onChange={type => purpose({ type })} />
                <Select label="Target Audience" value={p.purpose.audience} options={AUDIENCES} onChange={audience => purpose({ audience })} />
                <Select label="Language" value={p.purpose.language} options={LANGUAGES} onChange={language => purpose({ language })} />
                <Select label="Presentation Tone" value={p.purpose.tone} options={TONES} onChange={tone => purpose({ tone })} />
              </div>
              <div><span className="label">Slide Count</span>
                <div className="flex flex-wrap items-center gap-2">
                  <Chips value={String(p.purpose.slides)} options={SLIDE_COUNTS.map(n => [String(n), `${n} Slides`] as const)} onPick={v => purpose({ slides: +v })} />
                  <label className="flex items-center gap-2 text-sm">Custom <input type="number" min={3} max={60} className="input !w-20" value={p.purpose.slides || ''} onChange={e => purpose({ slides: Math.min(60, Math.floor(+e.target.value)) })} onBlur={() => p.purpose.slides < 3 && purpose({ slides: 3 })} /></label>
                </div>
              </div>
              <div><span className="label">Aspect Ratio</span><Chips value={p.purpose.ratio} options={RATIOS} onPick={v => purpose({ ratio: v as Project['purpose']['ratio'] })} /></div>
            </section>
          )}

          {step === 2 && (
            <section className="card space-y-5">
              <h1 className="text-xl font-semibold">Pilih gaya desain</h1>
              <Chips value={p.style} options={STYLES} onPick={style => set({ style })} />
              <div><span className="label">Visual Elements</span><p className="hint mb-2">Pilih yang boleh dipakai. Sistem memilih yang sesuai isi tiap slide.</p>
                <Chips value={p.visuals} options={VISUALS} onPick={v => set({ visuals: p.visuals.includes(v) ? p.visuals.filter(x => x !== v) : [...p.visuals, v] })} />
              </div>
            </section>
          )}

          {step === 3 && (
            <>
              <section className="card space-y-3">
                <h1 className="text-xl font-semibold">Branding</h1>
                <Chips value={p.brandId || 'none'} options={[['none', 'No Branding'] as const, ...app.brands.map(b => [b.id, b.profileName] as const)]} onPick={v => pickBrand(v === 'none' ? '' : v)} />
                <Drop accept=".png,.jpg,.jpeg,.webp,.svg" onFiles={async ([f]) => {
                  try {
                    const b = await withLogo(brand ?? blankBrand(app.brands.length + 1), f);
                    app.saveBrand(b); set({ brandId: b.id, look: structuredClone({ palette: b.palette, gradient: b.gradient, logo: b.logo }) });
                  } catch (e) { app.toast((e as Error).message, true); }
                }}><b>Upload logo baru</b><p className="hint">{brand ? `Mengganti logo profil "${brand.profileName}".` : 'Profil brand baru dibuat otomatis.'}</p></Drop>
                {brand?.logoBlob && <Thumb blob={brand.logoBlob} alt="Logo brand" className="h-14" />}
              </section>
              <details className="card" open><summary className="h2">Warna & gradient</summary><div className="mt-3"><PaletteEditor value={p.look} brand={brand} onChange={look} /></div></details>
              {brand?.logoBlob && <details className="card" open><summary className="h2">Logo placement</summary><div className="mt-3"><LogoControls value={p.look} onChange={look} /></div></details>}
              <section className="card space-y-3">
                <h2 className="h2">Visual Assets untuk proyek ini</h2>
                <p className="hint">Centang foto yang dipakai, lalu pilih penempatannya. AUTO mencocokkan kata kunci nama/deskripsi dengan materi (bukan analisis visual AI).</p>
                <ImageDrop onAdded={added => set({ assignments: { ...p.assignments, ...Object.fromEntries(added.map(a => [a.id, { mode: 'auto', slides: [], usage: 'Main Visual' } as Assignment])) } })} />
                {app.assets.map(a => {
                  const x = p.assignments[a.id];
                  const auto = places.find(q => q.asset.id === a.id);
                  return (
                    <div key={a.id} className="rounded-xl border border-stone-200 p-3" data-assign={a.fileName}>
                      <label className="flex items-center gap-3">
                        <input type="checkbox" className="size-4 accent-stone-900" checked={!!x} onChange={e => assign(a.id, e.target.checked ? { mode: 'auto', slides: [], usage: 'Main Visual' } : undefined)} />
                        <Thumb blob={a.blob} alt={a.name} className="h-14 w-20 rounded bg-stone-100" />
                        <span className="min-w-0"><span className="block truncate text-sm font-medium">{a.name}</span><span className="hint line-clamp-1">{a.description || 'Belum ada deskripsi'}</span></span>
                      </label>
                      {x && (
                        <div className="mt-3 space-y-3">
                          <Field label="Deskripsi gambar"><input className="input" value={a.description} onChange={e => app.saveAsset({ ...a, description: e.target.value })} /></Field>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <Select label="Penempatan" value={x.mode} options={[['auto', 'AUTO ASSIGN'], ['manual', 'MANUAL ASSIGN'], ['unassigned', 'UNASSIGNED (referensi)']]} onChange={v => assign(a.id, { ...x, mode: v as Assignment['mode'], slides: v === 'manual' && !x.slides.length ? auto?.slides ?? [] : x.slides })} />
                            <Select label="Fungsi gambar" value={x.usage} options={USAGES} onChange={usage => assign(a.id, { ...x, usage })} />
                          </div>
                          {x.mode === 'auto' && <p className="text-sm">{auto?.slides.length ? `Saran: Slide ${auto.slides.join(', ')} — ${outline[auto.slides[0] - 1]?.title}` : 'Belum ada slide yang cocok. Lengkapi deskripsi atau pilih manual.'}</p>}
                          {x.mode === 'manual' && (
                            <div><span className="label">Pilih slide (bisa beberapa)</span><div className="flex flex-wrap gap-1.5">
                              {outline.map(s => <button key={s.n} title={s.title} aria-pressed={x.slides.includes(s.n)} className={`chip !px-2.5 ${x.slides.includes(s.n) ? 'chip-on' : ''}`} onClick={() => assign(a.id, { ...x, slides: x.slides.includes(s.n) ? x.slides.filter(n => n !== s.n) : [...x.slides, s.n] })}>Slide {s.n}</button>)}
                            </div></div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </section>
            </>
          )}

          {step === 4 && (
            <section className="space-y-3">
              <h1 className="text-xl font-semibold">Pengaturan lanjutan <span className="hint font-normal">(opsional — bawaannya sudah baik)</span></h1>
              <details className="card" open><summary className="h2">Isi & kepadatan</summary><div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Select label="Content Detail Level" value={p.advanced.detail} options={['Ringkas', 'Seimbang', 'Mendalam']} onChange={detail => adv({ detail })} />
                <Select label="Text Density" value={p.advanced.density} options={['Rendah', 'Sedang', 'Padat']} onChange={density => adv({ density })} />
                <Slider label="Maksimum bullet per slide" unit="" value={p.advanced.bullets} min={2} max={7} onChange={bullets => adv({ bullets })} />
                <Select label="Source References" value={p.advanced.sources} options={['Cantumkan hanya sumber yang ada di materi', 'Tambahkan slide/catatan referensi dari materi', 'Tanpa referensi']} onChange={sources => adv({ sources })} />
              </div></details>
              <details className="card"><summary className="h2">Tipografi & gaya bahasa</summary><div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Select label="Gaya Bahasa" value={p.advanced.writing ?? 'Formal Baku'} options={['Formal Baku', 'Bebas (bawaan AI)']} onChange={writing => adv({ writing })} />
                <Select label="Typography Style" value={p.advanced.typography} options={['Sans-serif modern', 'Serif elegan', 'Judul serif + isi sans', 'Geometris', 'Humanis']} onChange={typography => adv({ typography })} />
                <Select label="Title Style" value={p.advanced.titleStyle} options={['Pernyataan pesan utama', 'Judul singkat', 'Pertanyaan pemantik']} onChange={titleStyle => adv({ titleStyle })} />
                <Select label="Formality Level" value={p.advanced.formality} options={['Sangat formal', 'Formal', 'Semi-formal', 'Santai profesional']} onChange={formality => adv({ formality })} />
                <Select label="Visual Complexity" value={p.advanced.complexity} options={['Sederhana', 'Sedang', 'Kaya']} onChange={complexity => adv({ complexity })} />
              </div></details>
              <details className="card"><summary className="h2">Instruksi khusus</summary><div className="mt-4 space-y-4">
                {([['special', 'Special Instructions'], ['cover', 'Custom Cover Instructions'], ['closing', 'Custom Closing Instructions']] as const).map(([k, l]) => <Field key={k} label={l}><textarea className="input" rows={3} value={p.advanced[k]} onChange={e => adv({ [k]: e.target.value })} /></Field>)}
              </div></details>
              <p className="hint">Selalu disertakan: satu pesan per slide, tanpa paragraf panjang, layout bervariasi, tidak mengarang data atau sumber, dan informasi yang belum ada ditandai.</p>
            </section>
          )}

          {step === 5 && (
            <section className="card space-y-4">
              <h1 className="text-xl font-semibold">Periksa sebelum membuat prompt</h1>
              <dl className="divide-y divide-stone-100 text-sm">
                {([
                  ['Presentation Topic', presentationTitle(p), 0],
                  ['Sumber materi', sourceText(p) ? `${sourceText(p).length.toLocaleString('id')} karakter materi Anda` : 'Kerangka dari tema', 0],
                  ['Presentation Purpose', p.purpose.type, 1], ['Target Audience', p.purpose.audience, 1], ['Language', p.purpose.language, 1],
                  ['Slide Count', `${p.purpose.slides} slide · ${p.purpose.ratio} · ${p.purpose.tone}`, 1],
                  ['Design Style', `${p.style} (${p.visuals.join(', ') || 'tanpa elemen visual khusus'})`, 2],
                  ['Color Palette', p.look.palette.name, 3], ['Gradient Setting', p.look.gradient.on ? `${p.look.gradient.style}, ${p.look.gradient.dir}` : 'Mati (solid)', 3],
                  ['Logo Profile', brand ? brand.profileName : 'No Branding', 3],
                  ['Logo Placement', brand?.logoBlob ? `${LOGO_MODES.find(m => m[0] === p.look.logo.mode)![1]} · ${LOGO_POS.find(m => m[0] === p.look.logo.pos)![1]} · ${p.look.logo.size}%` : 'Tanpa logo', 3],
                  ['Visual Assets', places.length ? places.map(x => `${x.asset.name} → ${x.slides.length ? 'Slide ' + x.slides.join(', ') : 'referensi'}`).join('; ') : 'Tidak ada', 3],
                  ['Advanced Settings', `${p.advanced.detail}, kepadatan ${p.advanced.density.toLowerCase()}, maks. ${p.advanced.bullets} bullet, bahasa ${p.advanced.writing ?? 'Formal Baku'}, ${p.advanced.typography}${p.advanced.special ? ', + instruksi khusus' : ''}`, 4],
                ] as [string, string, number][]).map(([k, v, s]) => (
                  <div key={k} className="grid grid-cols-[9rem_1fr_auto] gap-3 py-2"><dt className="text-stone-500">{k}</dt><dd className="min-w-0 break-words">{v}</dd><button className="text-xs underline" onClick={() => goStep(s)}>Ubah</button></div>
                ))}
              </dl>
              <details><summary className="text-sm font-medium">Lihat rencana {outline.length} slide</summary><ol className="mt-2 list-decimal pl-5 text-sm">{outline.map(s => <li key={s.n}>{s.title} <span className="hint">— {s.layout}</span></li>)}</ol></details>
              <button className="btn btn-primary w-full !py-3.5" disabled={!ready || busy} onClick={run}>{busy ? 'Menyusun prompt…' : 'GENERATE PRESENTATION PROMPTS'}</button>
            </section>
          )}

          <div className="flex items-center justify-between gap-3">
            <button className="btn" onClick={() => (step ? goStep(step - 1) : app.go({ name: 'home' }))}>← {step ? 'Kembali' : 'Dashboard'}</button>
            {!ready && <span className="hint">{p.content.mode === 'topic' ? 'Isi tema untuk melanjutkan.' : 'Masukkan materi untuk melanjutkan.'}</span>}
            {step < 5 && <button className="btn btn-primary" disabled={!ready} onClick={() => goStep(step + 1)}>Lanjut: {STEPS[step + 1]} →</button>}
          </div>
        </div>
        {(step === 2 || step === 3 || step === 5) && <aside className="card lg:sticky lg:top-20"><h2 className="h2 mb-3">Live preview</h2><Preview look={p.look} brand={brand} project={p} /></aside>}
      </div>
    </div>
  );
}
