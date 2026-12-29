import { useRef, useState } from 'react';
import { useApp } from '../app-context';
import type { Asset, Assignment, Brand, Project } from '../types';
import { randomArt } from '../lib/art';
import { uid } from '../lib/constants';
import { buildOutline, placeAssets } from '../lib/outline';
import { parseDeck } from '../lib/parse';
import { fullPrompt, generate } from '../lib/prompts';
import { Thumb } from '../ui';
import { addImages } from './Assets';

const shuffle = <T,>(list: T[]) => list.map(v => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(x => x[1]);

export default function SlideImages({ project: p, brand }: { project: Project; brand?: Brand }) {
  const app = useApp();
  const input = useRef<HTMLInputElement>(null);
  const target = useRef(0);
  const [busy, setBusy] = useState(false);
  const outline = buildOutline(p);
  let titles = outline.map(s => s.title);
  try { const deck = parseDeck(p.answer ?? ''); titles = outline.map((s, i) => deck[i]?.title || s.title); } catch { /* belum ada jawaban AI */ }
  const places = placeAssets(p, app.assets, outline);
  const on = (n: number) => places.filter(x => x.slides.includes(n)).map(x => x.asset);

  /** Semua penempatan saat ini dibekukan menjadi manual, supaya saran otomatis tidak bergeser. */
  const current = () => {
    const next: Record<string, Assignment> = { ...p.assignments };
    for (const x of places) if (x.how === 'auto' && x.slides.length) next[x.asset.id] = { ...next[x.asset.id], mode: 'manual', slides: x.slides };
    return next;
  };
  const put = (map: Record<string, Assignment>, id: string, n: number, usage = 'Main Visual') => {
    const a = map[id];
    map[id] = { usage: a?.usage ?? usage, mode: 'manual', slides: [...new Set([...(a?.mode === 'manual' ? a.slides : []), n])] };
  };
  const commit = (assignments: Record<string, Assignment>, added: Asset[] = []) => {
    const next = { ...p, assignments, updatedAt: Date.now() };
    // Manifest harus selalu cocok dengan file di ZIP; editan manual pada prompt tetap dipertahankan.
    if (p.outputs) {
      const fresh = generate(next, brand, [...app.assets, ...added]), o = p.outputs;
      next.outputs = o.edited ? { ...o, manifest: fresh.manifest, structure: fresh.structure, full: fullPrompt(o.json, o.visual, fresh.manifest) } : fresh;
    }
    app.saveProject(next);
  };

  const upload = async (files: File[]) => {
    const n = target.current, added = await addImages(files, app.saveAsset, app.toast);
    if (!added.length) return;
    const map = current(); added.forEach(a => put(map, a.id, n)); commit(map, added);
  };
  const remove = (n: number, a: Asset) => {
    const map = current(), slides = map[a.id].slides.filter(s => s !== n);
    if (slides.length) map[a.id] = { ...map[a.id], slides }; else delete map[a.id];
    commit(map);
    // hiasan acak yang tidak dipakai lagi tidak perlu menumpuk di galeri
    if (a.generated && !slides.length && !app.projects.some(x => x.id !== p.id && x.assignments[a.id])) void app.remove('assets', a.id);
  };
  const empty = () => outline.map(s => s.n).filter(n => !on(n).length);

  const fromGallery = () => {
    const used = new Set(places.filter(x => x.slides.length).map(x => x.asset.id));
    const pool = shuffle(app.assets.filter(a => !a.generated && !used.has(a.id)));
    if (!pool.length) return app.toast('Tidak ada foto yang belum dipakai. Upload gambar dulu.', true);
    const map = current(), slots = empty();
    const count = Math.min(pool.length, slots.length);
    shuffle(slots).slice(0, count).forEach((n, i) => put(map, pool[i].id, n));
    commit(map); app.toast(`${count} slide diisi foto acak dari galeri.`);
  };
  const decorate = async () => {
    const slots = empty().filter(n => n > 1 && n < outline.length);
    if (!slots.length) return app.toast('Semua slide isi sudah memiliki gambar.');
    setBusy(true);
    const map = current(), added: Asset[] = [];
    for (const n of slots) {
      const a: Asset = { id: uid(), blob: await randomArt(p.look.palette), fileName: `hiasan_slide_${n}.png`, name: `Hiasan slide ${n}`, description: 'Hiasan abstrak warna brand (bukan foto).', category: 'Illustration', note: '', createdAt: Date.now() + n, generated: true };
      app.saveAsset(a); added.push(a); put(map, a.id, n, 'Supporting Illustration');
    }
    commit(map, added); setBusy(false); app.toast(`${added.length} slide diberi hiasan acak.`);
  };

  return (
    <section className="card space-y-3" aria-label="Gambar per slide">
      <div>
        <h2 className="h2">Gambar per slide</h2>
        <p className="hint">Tambahkan foto langsung ke slide, atau isi slide yang kosong secara acak. Gambar ikut masuk ke PPTX dan paket ZIP.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn" onClick={fromGallery}>🎲 Acak dari foto saya</button>
        <button className="btn" disabled={busy} onClick={decorate}>✦ Hiasan acak (tanpa foto)</button>
      </div>
      {p.outputs?.edited && <p className="rounded-lg bg-amber-50 p-3 text-[13px] text-amber-900">Prompt sudah Anda edit. Manifest sudah mengikuti gambar terbaru; klik Regenerate bila teks prompt juga ingin diperbarui (editan akan diganti).</p>}
      <ol className="max-h-[28rem] divide-y divide-stone-100 overflow-y-auto">
        {outline.map(s => (
          <li key={s.n} data-slide-row={s.n} className="flex flex-wrap items-center gap-2 py-2">
            <span className="min-w-0 flex-1 basis-40 truncate text-sm"><b>{s.n}.</b> {titles[s.n - 1]}</span>
            {on(s.n).map(a => (
              <span key={a.id} className="relative">
                <Thumb blob={a.blob} alt={a.name} className="h-12 w-16 rounded bg-stone-100" />
                <button aria-label={`Lepas ${a.name} dari slide ${s.n}`} className="absolute -top-1.5 -right-1.5 size-5 rounded-full bg-stone-900 text-xs leading-none text-white" onClick={() => remove(s.n, a)}>×</button>
              </span>
            ))}
            <button className="btn !py-1.5" aria-label={`Tambah gambar ke slide ${s.n}`} onClick={() => { target.current = s.n; input.current!.click(); }}>+ Upload</button>
            <select aria-label={`Pilih dari galeri untuk slide ${s.n}`} className="input !w-28" value="" onChange={e => { const map = current(); put(map, e.target.value, s.n); commit(map); }}>
              <option value="" disabled>Galeri…</option>
              {app.assets.filter(a => !on(s.n).some(x => x.id === a.id)).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </li>
        ))}
      </ol>
      <input ref={input} data-slide-upload type="file" hidden multiple accept=".png,.jpg,.jpeg,.webp" onChange={e => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void upload(f); }} />
    </section>
  );
}
