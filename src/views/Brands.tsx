import { useApp } from '../app-context';
import type { Brand } from '../types';
import { DEFAULT_GRADIENT, DEFAULT_LOGO, PALETTES, uid } from '../lib/constants';
import { autoMatch, extractColors } from '../lib/color';
import { sanitizeSvg } from '../lib/docs';
import { backupZip, download, safeName } from '../lib/exports';
import { Drop, Empty, Field, Thumb } from '../ui';
import { LogoControls, PaletteEditor } from '../look';
import { Preview } from '../preview';

export const blankBrand = (n: number): Brand => ({
  id: uid(), profileName: `Profil Brand ${n}`, brandName: '', identityNotes: '',
  palette: { ...PALETTES[1] }, gradient: { ...DEFAULT_GRADIENT }, logo: { ...DEFAULT_LOGO }, updatedAt: Date.now(),
});

/** Baca file logo: validasi, sanitasi SVG, ekstrak warna, lalu siapkan palet otomatis. */
export async function withLogo(brand: Brand, file: File): Promise<Brand> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const type = ({ png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml' } as Record<string, string>)[ext];
  if (!type) throw new Error('Format logo harus PNG, JPG, JPEG, WEBP, atau SVG.');
  const logoBlob = ext === 'svg' ? await sanitizeSvg(file) : new Blob([await file.arrayBuffer()], { type });
  const extracted = await extractColors(logoBlob);
  return { ...brand, logoBlob, logoName: file.name, extracted, palette: autoMatch(extracted) };
}

export default function Brands({ id }: { id?: string }) {
  const app = useApp();
  const brand = app.brands.find(b => b.id === id) ?? app.brands.find(b => b.id === app.activeBrand) ?? app.brands[0];
  const create = () => { const b = blankBrand(app.brands.length + 1); app.saveBrand(b); app.go({ name: 'brands', id: b.id }); };
  const save = (patch: Partial<Brand>) => app.saveBrand({ ...brand!, ...patch, updatedAt: Date.now() });
  const upload = async (files: File[]) => {
    try { app.saveBrand({ ...(await withLogo(brand!, files[0])), updatedAt: Date.now() }); app.toast('Logo tersimpan dan warnanya sudah diekstrak.'); }
    catch (e) { app.toast((e as Error).message, true); }
  };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-semibold tracking-tight">My Brand Identity</h1><p className="hint">Unggah logo sekali, pakai kembali untuk presentasi berikutnya.</p></div>
        <button className="btn btn-primary" onClick={create}>+ Create New Brand</button>
      </div>
      {!brand ? (
        <Empty title="Belum ada profil brand" text="Buat profil untuk perusahaan, organisasi, personal brand, atau klien Anda."><button className="btn btn-primary" onClick={create}>Buat profil pertama</button></Empty>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {app.brands.map(b => <button key={b.id} className={`chip ${b.id === brand.id ? 'chip-on' : ''}`} onClick={() => app.go({ name: 'brands', id: b.id })}>{b.profileName}{b.id === app.activeBrand ? ' • aktif' : ''}</button>)}
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn" disabled={brand.id === app.activeBrand} onClick={() => { app.setActiveBrand(brand.id); app.toast(`"${brand.profileName}" menjadi brand aktif.`); }}>Set Active Brand</button>
            <button className="btn" onClick={() => { const c = { ...structuredClone(brand), id: uid(), profileName: brand.profileName + ' (salinan)', updatedAt: Date.now() }; app.saveBrand(c); app.go({ name: 'brands', id: c.id }); }}>Duplicate Brand</button>
            <button className="btn" onClick={async () => download(`Brand_${safeName(brand.profileName)}.zip`, await backupZip({ brands: [brand], assets: [], projects: [] }))}>Export Brand</button>
            <button className="btn btn-danger" onClick={async () => { if (await app.confirm(`Hapus profil "${brand.profileName}" beserta logonya secara permanen?`, 'Hapus')) { await app.remove('brands', brand.id); app.go({ name: 'brands' }); } }}>Delete Brand</button>
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-[1.1fr_1fr]">
            <div className="space-y-5">
              <section className="card space-y-4">
                <h2 className="h2">Logo & nama</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Nama profil"><input className="input" value={brand.profileName} onChange={e => save({ profileName: e.target.value })} /></Field>
                  <Field label="Nama brand"><input className="input" value={brand.brandName} onChange={e => save({ brandName: e.target.value })} /></Field>
                </div>
                {brand.logoBlob && (
                  <div className="flex items-center gap-4">
                    <div className="rounded-lg border border-stone-200 p-2" style={{ background: 'repeating-conic-gradient(#eee 0 25%,#fff 0 50%) 0 0/16px 16px' }}><Thumb blob={brand.logoBlob} alt="Preview logo" className="h-20 w-36" /></div>
                    <div><p className="text-sm">{brand.logoName}</p><button className="btn btn-danger mt-2" onClick={() => save({ logoBlob: undefined, logoName: undefined, extracted: undefined })}>Hapus logo</button></div>
                  </div>
                )}
                <Drop accept=".png,.jpg,.jpeg,.webp,.svg" onFiles={upload}><b>{brand.logoBlob ? 'Ganti logo' : 'Upload logo'}</b><p className="hint">Seret ke sini atau klik. PNG, JPG, WEBP, SVG. Rasio asli dipertahankan.</p></Drop>
                {brand.extracted && (
                  <div><span className="label">Warna terdeteksi</span>
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                      {Object.entries(brand.extracted).map(([k, v]) => <div key={k} data-swatch={k} className="text-center"><div className="h-10 rounded-lg border border-stone-200" style={{ background: v }} /><div className="mt-1 text-[11px] capitalize">{k}</div><div className="font-mono text-[11px] text-stone-500">{v}</div></div>)}
                    </div>
                  </div>
                )}
                <Field label="Catatan identitas visual (opsional)" hint="Contoh: gaya foto, font perusahaan, hal yang harus dihindari."><textarea className="input" rows={2} value={brand.identityNotes} onChange={e => save({ identityNotes: e.target.value })} /></Field>
              </section>
              <section className="card"><h2 className="h2 mb-3">Warna & gradient</h2><PaletteEditor value={brand} brand={brand} onChange={l => save(l)} /></section>
              <section className="card"><h2 className="h2 mb-3">Penempatan logo</h2><LogoControls value={brand} onChange={l => save(l)} /></section>
            </div>
            <aside className="card lg:sticky lg:top-20"><h2 className="h2 mb-3">Live preview</h2><Preview look={brand} brand={brand} /></aside>
          </div>
        </>
      )}
    </div>
  );
}
