import { useState } from 'react';
import type { Brand, Look, Palette } from './types';
import { LOGO_MODES, LOGO_POS, PALETTES, SIZES } from './lib/constants';
import { autoMatch, contrast } from './lib/color';
import { pref } from './lib/db';
import { Chips, ColorInput, Select, Slider, Toggle } from './ui';

const KEYS = [['primary', 'Primary'], ['secondary', 'Secondary'], ['accent', 'Accent'], ['background', 'Background'], ['heading', 'Heading'], ['body', 'Body text']] as const;

function Swatch({ p, on, fav, onPick, onFav, onDelete }: { p: Palette; on: boolean; fav: boolean; onPick: () => void; onFav: () => void; onDelete?: () => void }) {
  return (
    <div className={`relative rounded-xl border p-1.5 ${on ? 'border-stone-900 ring-1 ring-stone-900' : 'border-stone-200'}`}>
      <button type="button" className="block w-full text-left" aria-pressed={on} onClick={onPick}>
        <div className="rounded-lg p-2" style={{ background: p.background, border: '1px solid #0001' }}>
          <div className="text-[13px] font-bold" style={{ color: p.heading }}>Aa Judul</div>
          <div className="text-[11px]" style={{ color: p.body }}>Teks isi slide</div>
          <div className="mt-1.5 flex h-3 overflow-hidden rounded"><span className="flex-[3]" style={{ background: p.primary }} /><span className="flex-[2]" style={{ background: p.secondary }} /><span className="flex-1" style={{ background: p.accent }} /></div>
        </div>
        <div className="mt-1 pr-6 text-xs font-medium">{p.name}</div>
      </button>
      <button type="button" aria-label={`Favoritkan ${p.name}`} aria-pressed={fav} className="absolute right-2 bottom-1 text-base text-amber-600" onClick={onFav}>{fav ? '★' : '☆'}</button>
      {onDelete && <button type="button" aria-label={`Hapus palet ${p.name}`} className="absolute top-1 right-2 text-stone-400" onClick={onDelete}>×</button>}
    </div>
  );
}

export function PaletteEditor({ value, brand, onChange }: { value: Look; brand?: Brand; onChange: (l: Look) => void }) {
  const [favs, setFavs] = useState(() => pref.get<string[]>('favorites', []));
  const [saved, setSaved] = useState(() => pref.get<Palette[]>('customPalettes', []));
  const p = value.palette, g = value.gradient;
  const set = (palette: Palette) => onChange({ ...value, palette: { ...palette } });
  const toggleFav = (id: string) => { const n = favs.includes(id) ? favs.filter(f => f !== id) : [...favs, id]; setFavs(n); pref.set('favorites', n); };
  const keep = (list: Palette[]) => { setSaved(list); pref.set('customPalettes', list); };
  const all = [...saved, ...PALETTES].sort((a, b) => Number(favs.includes(b.id)) - Number(favs.includes(a.id)));
  const low = contrast(p.body, p.background) < 4.5 || contrast(p.heading, p.background) < 3;
  return (
    <div className="space-y-5">
      <div>
        <button type="button" className="btn btn-primary" disabled={!brand?.extracted} onClick={() => set(autoMatch(brand!.extracted!))}>✦ AUTO MATCH MY LOGO</button>
        <p className="hint mt-1">{brand?.extracted ? 'Sistem membuat kombinasi warna presentasi dari warna utama logo Anda.' : 'Unggah logo pada profil brand untuk memakai Auto Match.'}</p>
      </div>
      <div>
        <h3 className="label">Premium Palette <span className="hint">(☆ = favorit)</span></h3>
        <div className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
          {all.map(x => <Swatch key={x.id} p={x} on={p.id === x.id} fav={favs.includes(x.id)} onPick={() => set(x)} onFav={() => toggleFav(x.id)}
            onDelete={x.id.startsWith('custom') ? () => keep(saved.filter(s => s.id !== x.id)) : undefined} />)}
        </div>
      </div>
      <div>
        <h3 className="label">Custom Color</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {KEYS.map(([k, l]) => <ColorInput key={k} label={l} value={p[k]} onChange={v => set({ ...p, [k]: v, id: 'edited', name: 'Custom Color' })} />)}
        </div>
        {low && <p role="alert" className="mt-2 text-sm text-red-700">Kontras teks terhadap background rendah. Teks bisa sulit dibaca.</p>}
        <button type="button" className="btn mt-3" onClick={() => { const n = { ...p, id: 'custom-' + Date.now(), name: `Palet Saya ${saved.length + 1}` }; keep([n, ...saved]); set(n); }}>Simpan sebagai palet saya</button>
      </div>
      <div className="space-y-3 border-t border-stone-200 pt-4">
        <Toggle label="USE GRADIENT" on={g.on} onChange={on => onChange({ ...value, gradient: { ...g, on } })} />
        <p className="hint">Tambahkan perpaduan warna lembut pada cover dan penutup. Jika mati, warna solid dipakai.</p>
        {g.on && <>
          <Chips value={g.style} options={[['subtle', 'Subtle Gradient'], ['premium', 'Premium Gradient'], ['bold', 'Bold Gradient'], ['dark', 'Dark Gradient']]} onPick={v => onChange({ ...value, gradient: { ...g, style: v as typeof g.style } })} />
          <Chips value={g.dir} options={[['horizontal', 'Horizontal'], ['vertical', 'Vertical'], ['diagonal', 'Diagonal'], ['radial', 'Radial']]} onPick={v => onChange({ ...value, gradient: { ...g, dir: v as typeof g.dir } })} />
        </>}
      </div>
    </div>
  );
}

export function LogoControls({ value, onChange }: { value: Look; onChange: (l: Look) => void }) {
  const c = value.logo;
  const set = (patch: Partial<typeof c>) => onChange({ ...value, logo: { ...c, ...patch } });
  return (
    <div className="space-y-3">
      <p className="hint">Logo Placement — tentukan posisi logo pada slide. Saat dipakai di Gemini, lampirkan file logo asli.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Mode tampilan logo" value={c.mode} options={LOGO_MODES} onChange={v => set({ mode: v as typeof c.mode })} />
        <Select label="Posisi logo" value={c.pos} options={LOGO_POS} onChange={v => set({ pos: v as typeof c.pos })} />
      </div>
      <div><span className="label">Ukuran logo</span>
        <Chips value={String(SIZES.find(s => s[1] === c.size)?.[1] ?? 'custom')} options={[...SIZES.map(s => [String(s[1]), s[0]] as const), ['custom', 'Custom Size'] as const]} onPick={v => v !== 'custom' && set({ size: +v })} />
      </div>
      <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2">
        <Slider label="Lebar logo" value={c.size} min={4} max={40} onChange={size => set({ size })} />
        <Slider label="Margin dari tepi" value={c.margin} min={1} max={10} onChange={margin => set({ margin })} />
        <Slider label="Opacity" value={c.opacity} min={20} max={100} onChange={opacity => set({ opacity })} />
        <Slider label="Transparansi watermark (opacity)" value={c.watermark} min={3} max={30} onChange={watermark => set({ watermark })} />
        <Slider label="Padding logo" value={c.padding} min={0} max={4} onChange={padding => set({ padding })} />
        <Select label="Background logo" value={c.bg} options={[['transparent', 'Transparent'], ['white', 'White'], ['auto', 'Automatic']]} onChange={v => set({ bg: v as typeof c.bg })} />
      </div>
    </div>
  );
}
