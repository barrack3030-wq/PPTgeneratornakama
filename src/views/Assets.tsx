import { useState } from 'react';
import { useApp } from '../app-context';
import type { Asset } from '../types';
import { CATEGORIES, uid } from '../lib/constants';
import { loadImage } from '../lib/color';
import { Drop, Empty, Field, Select, Thumb } from '../ui';

export async function addImages(files: File[], save: (a: Asset) => void, toast: (m: string, e?: boolean) => void) {
  const added: Asset[] = [], failed: string[] = [];
  let t = Date.now();
  for (const f of files) {
    const type = ({ png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' } as Record<string, string>)[f.name.split('.').pop()!.toLowerCase()];
    try {
      if (!type) throw new Error('format');
      const blob = new Blob([await f.arrayBuffer()], { type });
      await loadImage(blob);
      const a: Asset = { id: uid(), blob, fileName: f.name, name: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '), description: '', category: 'Others', note: '', createdAt: t++ };
      save(a); added.push(a);
    } catch { failed.push(f.name); }
  }
  if (failed.length) toast(`Gagal dibaca (hanya PNG/JPG/WEBP): ${failed.join(', ')}`, true);
  else toast(`${added.length} gambar ditambahkan.`);
  return added;
}

export function ImageDrop({ onAdded }: { onAdded?: (a: Asset[]) => void }) {
  const app = useApp();
  return (
    <Drop multiple accept=".png,.jpg,.jpeg,.webp" onFiles={async f => { const added = await addImages(f, app.saveAsset, app.toast); onAdded?.(added); }}>
      <b>Upload gambar</b><p className="hint">Seret beberapa file sekaligus atau klik. PNG, JPG, JPEG, WEBP.</p>
    </Drop>
  );
}

export default function Assets() {
  const app = useApp();
  const [filter, setFilter] = useState('Semua');
  const [zoom, setZoom] = useState<Asset>();
  const list = app.assets.filter(a => filter === 'Semua' || a.category === filter);
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-semibold tracking-tight">My Visual Assets</h1><p className="hint">Tambahkan foto milik Anda. Sistem tidak menganalisis isi gambar; nama, kategori, dan deskripsi Anda yang dipakai.</p></div>
      <ImageDrop />
      {!app.assets.length ? <Empty title="Galeri masih kosong" text="Foto kantor, karyawan, produk, kegiatan, peta, atau diagram bisa disimpan di sini." /> : (
        <>
          <div className="flex flex-wrap gap-2">{['Semua', ...CATEGORIES].map(c => <button key={c} className={`chip ${filter === c ? 'chip-on' : ''}`} onClick={() => setFilter(c)}>{c}</button>)}</div>
          {!list.length && <p className="hint">Tidak ada gambar di kategori ini.</p>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map(a => {
              const save = (p: Partial<Asset>) => app.saveAsset({ ...a, ...p });
              return (
                <article key={a.id} className="card space-y-3 !p-4" data-asset>
                  <button className="block w-full rounded-lg bg-stone-100" aria-label={`Perbesar ${a.name}`} onClick={() => setZoom(a)}><Thumb blob={a.blob} alt={a.name} className="h-44 w-full" /></button>
                  <Field label="Nama file"><input className="input" value={a.fileName} onChange={e => save({ fileName: e.target.value })} /></Field>
                  <Field label="Nama aset"><input className="input" value={a.name} onChange={e => save({ name: e.target.value })} /></Field>
                  <Field label="Deskripsi"><textarea className="input" rows={2} placeholder="Mis. Foto gedung kantor cabang, untuk slide profil." value={a.description} onChange={e => save({ description: e.target.value })} /></Field>
                  <Select label="Kategori" value={a.category} options={CATEGORIES} onChange={v => save({ category: v })} />
                  <Field label="Catatan penggunaan"><input className="input" value={a.note} onChange={e => save({ note: e.target.value })} /></Field>
                  <button className="btn btn-danger" onClick={async () => { if (await app.confirm(`Hapus gambar "${a.name}" secara permanen?`, 'Hapus')) app.remove('assets', a.id); }}>Hapus gambar</button>
                </article>
              );
            })}
          </div>
        </>
      )}
      {zoom && <div role="dialog" aria-label={zoom.name} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6" onClick={() => setZoom(undefined)}><Thumb blob={zoom.blob} alt={zoom.name} className="max-h-full max-w-full" /></div>}
    </div>
  );
}
