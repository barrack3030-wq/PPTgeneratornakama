import { openDB, type IDBPDatabase } from 'idb';
import type { Asset, Brand, Project } from '../types';

export type Stores = { brands: Brand; assets: Asset; projects: Project };
export type StoreName = keyof Stores;
let db: Promise<IDBPDatabase> | undefined;
const open = () => (db ??= openDB('ppt-studio', 1, {
  upgrade(d) { for (const s of ['brands', 'assets', 'projects']) d.createObjectStore(s, { keyPath: 'id' }); },
}));

export const all = async <K extends StoreName>(s: K) => (await (await open()).getAll(s)) as Stores[K][];
export const put = async <K extends StoreName>(s: K, v: Stores[K]) => { await (await open()).put(s, v); };
export const del = async (s: StoreName, id: string) => { await (await open()).delete(s, id); };
export const clearAll = async () => {
  const d = await open();
  await Promise.all(['brands', 'assets', 'projects'].map(s => d.clear(s)));
  Object.keys(localStorage).filter(k => k.startsWith('ppts.')).forEach(k => localStorage.removeItem(k));
};

export const pref = {
  get<T>(k: string, fallback: T): T { try { const v = localStorage.getItem('ppts.' + k); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
  set(k: string, v: unknown) { try { localStorage.setItem('ppts.' + k, JSON.stringify(v)); } catch { /* preferensi opsional */ } },
};
