import JSZip from 'jszip';
import type { Asset, Brand, Project } from '../types';
import { drawToCanvas } from './color';
import { placeAssets } from './outline';
import { assetFile, extOf, hasLogo, logoFile } from './prompts';
import * as store from './db';

export function download(name: string, data: Blob | string, type = 'text/plain;charset=utf-8') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(typeof data === 'string' ? new Blob([data], { type }) : data);
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
export const safeName = (s: string) => s.replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '_').slice(0, 60) || 'Project';

export async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
    const ok = document.execCommand('copy'); t.remove(); return ok;
  }
}

export const settingsJson = (p: Project, brand?: Brand) => {
  const { outputs: _o, history: _h, answer: _a, content, ...rest } = p;
  return JSON.stringify({ ...rest, content: { ...content, docText: content.docText.slice(0, 500000) }, brand: brand ? { brandName: brand.brandName, profileName: brand.profileName } : null }, null, 2);
};

export async function projectZip(p: Project, brand: Brand | undefined, assets: Asset[]) {
  const zip = new JSZip(), root = zip.folder(safeName(p.name))!, o = p.outputs!;
  root.file('PPT_JSON_Prompt.txt', o.json);
  root.file('Visual_Prompts.txt', o.visual);
  root.file('Asset_Manifest.txt', o.manifest);
  root.file('Full_Prompt.txt', o.full);
  root.file('PPT_Structure.json', o.structure);
  root.file('Project_Settings.json', settingsJson(p, brand));
  const dir = root.folder('assets')!;
  if (hasLogo(p, brand)) {
    const logo = brand!.logoBlob!;
    if (extOf(logo) === 'svg') {
      dir.file('logo.svg', logo);
      const cv = await drawToCanvas(logo, 1600);
      dir.file(logoFile(brand!), await new Promise<Blob>(r => cv.toBlob(b => r(b!), 'image/png')));
    } else dir.file(logoFile(brand!), logo);
  }
  placeAssets(p, assets).forEach((x, i) => dir.file(assetFile(x, i), x.asset.blob));
  return zip.generateAsync({ type: 'blob' });
}

/* ---------- Backup & restore: ZIP berisi data.json + file biner asli ---------- */
type Data = { brands: Brand[]; assets: Asset[]; projects: Project[] };
const PREFS = ['favorites', 'customPalettes', 'language', 'activeBrand'];
export async function backupZip(data: Data, withPrefs = false) {
  const zip = new JSZip();
  const brands = data.brands.map(({ logoBlob, ...b }) => { if (logoBlob) zip.file(`files/brand_${b.id}`, logoBlob); return { ...b, logoType: logoBlob?.type }; });
  const assets = data.assets.map(({ blob, ...a }) => { zip.file(`files/asset_${a.id}`, blob); return { ...a, blobType: blob.type }; });
  zip.file('data.json', JSON.stringify({ app: 'ppt-studio', version: 1, exportedAt: new Date().toISOString(), brands, assets, projects: data.projects, prefs: withPrefs ? Object.fromEntries(PREFS.map(k => [k, store.pref.get(k, undefined)])) : undefined }, null, 2));
  return zip.generateAsync({ type: 'blob' });
}

export async function restore(file: Blob) {
  const zip = await JSZip.loadAsync(file).catch(() => { throw new Error('File backup harus berupa ZIP dari PPT Studio.'); });
  const raw = await zip.file('data.json')?.async('string');
  const data = raw ? JSON.parse(raw) : null;
  if (data?.app !== 'ppt-studio' || ![data.brands, data.assets, data.projects].every(Array.isArray)) throw new Error('Ini bukan file backup PPT Studio.');
  const read = async (path: string, type: string) => {
    const f = zip.file(path); if (!f) throw new Error(`Backup tidak lengkap: ${path} hilang.`);
    return new Blob([await f.async('arraybuffer')], { type });
  };
  // baca semuanya dulu, baru tulis, supaya backup rusak tidak setengah masuk
  const brands: Brand[] = [], assets: Asset[] = [];
  for (const { logoType, ...b } of data.brands) brands.push({ ...b, logoBlob: logoType ? await read(`files/brand_${b.id}`, logoType) : undefined });
  for (const { blobType, ...a } of data.assets) assets.push({ ...a, blob: await read(`files/asset_${a.id}`, blobType) });
  for (const b of brands) await store.put('brands', b);
  for (const a of assets) await store.put('assets', a);
  for (const p of data.projects as Project[]) await store.put('projects', p);
  for (const k of PREFS) if (data.prefs?.[k] !== undefined) store.pref.set(k, data.prefs[k]);
  return { brands: brands.length, assets: assets.length, projects: data.projects.length };
}
