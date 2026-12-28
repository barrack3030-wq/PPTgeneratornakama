import { useCallback, useEffect, useRef, useState } from 'react';
import { Ctx, type App as Api, type SaveState, type View } from './app-context';
import type { Asset, Brand, Project } from './types';
import { newProject } from './lib/constants';
import * as store from './lib/db';
import Home from './views/Home';
import Brands from './views/Brands';
import Assets from './views/Assets';
import Wizard from './views/Wizard';
import Result from './views/Result';
import Settings from './views/Settings';

const readHash = (): View => {
  const [name, id] = location.hash.slice(1).split('/');
  return ['brands', 'assets', 'wizard', 'result', 'settings'].includes(name) ? ({ name, id } as View) : { name: 'home' };
};
type Data = { brands: Brand[]; assets: Asset[]; projects: Project[] };

export default function App() {
  const [data, setData] = useState<Data>();
  const [loadError, setLoadError] = useState('');
  const [view, setView] = useState<View>(readHash);
  const [save, setSave] = useState<SaveState>('');
  const [activeBrand, setActive] = useState(() => store.pref.get('activeBrand', ''));
  const [toasts, setToasts] = useState<{ id: number; msg: string; error?: boolean }[]>([]);
  const [ask, setAsk] = useState<{ msg: string; action: string; done: (v: boolean) => void }>();
  const pending = useRef(0);
  const failed = useRef(false);

  const reload = useCallback(async () => {
    const [brands, assets, projects] = await Promise.all([store.all('brands'), store.all('assets'), store.all('projects')]);
    assets.sort((a, b) => a.createdAt - b.createdAt);
    setData({ brands, assets, projects });
  }, []);
  useEffect(() => { reload().catch(e => setLoadError(String(e?.message ?? e))); navigator.storage?.persist?.(); }, [reload]);
  useEffect(() => { const f = () => { setView(readHash()); window.scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => {
    const f = (e: BeforeUnloadEvent) => { if (pending.current) e.preventDefault(); };
    addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f);
  }, []);

  const toast = useCallback((msg: string, error?: boolean) => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t.slice(-2), { id, msg, error }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), error ? 8000 : 3500);
  }, []);

  // Autosave: state diperbarui seketika, lalu ditulis ke IndexedDB.
  const upsert = <K extends store.StoreName>(k: K, v: store.Stores[K]) => {
    setData(d => { if (!d) return d; const list = d[k] as { id: string }[]; const i = list.findIndex(x => x.id === v.id); return { ...d, [k]: i < 0 ? [...list, v] : list.map(x => (x.id === v.id ? v : x)) }; });
    pending.current++; setSave('saving');
    store.put(k, v).catch(() => { failed.current = true; toast('Gagal menyimpan. Penyimpanan browser mungkin penuh atau diblokir.', true); })
      .finally(() => { if (--pending.current === 0) { setSave(failed.current ? 'failed' : 'saved'); failed.current = false; } });
  };

  if (loadError) return <p role="alert" className="p-8">Penyimpanan browser tidak bisa dibuka ({loadError}). Nonaktifkan mode penyamaran atau izinkan penyimpanan situs, lalu muat ulang.</p>;
  if (!data) return <p role="status" className="p-8">Memuat PPT Studio…</p>;

  const go = (v: View) => { const h = v.name === 'home' ? '' : v.name + ('id' in v && v.id ? '/' + v.id : ''); if (location.hash.slice(1) === h) setView(v); else location.hash = h; };
  const api: Api = {
    ...data, activeBrand, go, toast, reload,
    saveBrand: b => upsert('brands', b), saveAsset: a => upsert('assets', a), saveProject: p => upsert('projects', p),
    remove: async (k, id) => {
      try { await store.del(k, id); await reload(); toast('Berhasil dihapus.'); }
      catch { toast('Gagal menghapus.', true); }
    },
    setActiveBrand: id => { setActive(id); store.pref.set('activeBrand', id); },
    createProject: () => {
      const p = newProject();
      p.purpose.language = store.pref.get('language', p.purpose.language);
      const b = data.brands.find(x => x.id === activeBrand);
      if (b) { p.brandId = b.id; p.look = structuredClone({ palette: b.palette, gradient: b.gradient, logo: b.logo }); }
      upsert('projects', p); go({ name: 'wizard', id: p.id });
    },
    confirm: (msg, action = 'Ya') => new Promise(done => setAsk({ msg, action, done })),
  };
  const active = data.brands.find(b => b.id === activeBrand);
  const answer = (v: boolean) => { ask?.done(v); setAsk(undefined); };

  return (
    <Ctx.Provider value={api}>
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5">
          <button className="flex items-center gap-2 font-semibold tracking-tight" onClick={() => go({ name: 'home' })}>
            <span aria-hidden className="flex size-8 items-center justify-center rounded-lg bg-stone-900"><span className="h-2.5 w-4 rounded-[2px] border-2 border-[#d6b56c]" /></span>PPT Studio
          </button>
          <nav className="order-last flex w-full gap-1 text-sm sm:order-none sm:w-auto">
            {([['home', 'Dashboard'], ['brands', 'Brand'], ['assets', 'Visual Assets']] as const).map(([n, l]) => <button key={n} className={`rounded-md px-3 py-1.5 ${view.name === n ? 'bg-stone-100 font-medium' : 'text-stone-600'}`} onClick={() => go({ name: n })}>{l}</button>)}
          </nav>
          <span role="status" className={`ml-auto text-xs ${save === 'failed' ? 'text-red-700' : 'text-stone-500'}`}>{{ '': '', saving: 'Saving...', saved: 'Saved', failed: 'Save Failed' }[save]}</span>
          <button className="max-w-40 truncate text-xs text-stone-600" title="Profil brand aktif" onClick={() => go({ name: 'brands', id: active?.id })}>Brand: <b>{active?.profileName ?? 'belum ada'}</b></button>
          <button className="btn !px-2.5" aria-label="Pengaturan" title="Pengaturan" onClick={() => go({ name: 'settings' })}>⚙</button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        {view.name === 'home' && <Home />}
        {view.name === 'brands' && <Brands id={view.id} />}
        {view.name === 'assets' && <Assets />}
        {view.name === 'wizard' && <Wizard key={view.id} id={view.id} />}
        {view.name === 'result' && <Result key={view.id} id={view.id} />}
        {view.name === 'settings' && <Settings />}
      </main>
      <footer className="hint px-4 pb-8 text-center">Data tersimpan hanya di browser ini. PPT Studio menyusun prompt; presentasinya dibuat oleh AI pilihan Anda.</footer>
      {ask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onKeyDown={e => e.key === 'Escape' && answer(false)}>
          <div role="alertdialog" aria-modal="true" aria-label="Konfirmasi" className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <p className="text-sm">{ask.msg}</p>
            <div className="mt-5 flex justify-end gap-2"><button autoFocus className="btn" onClick={() => answer(false)}>Batal</button><button className="btn btn-primary" onClick={() => answer(true)}>{ask.action}</button></div>
          </div>
        </div>
      )}
      <div aria-live="polite" className="fixed right-4 bottom-4 z-50 max-w-sm space-y-2">
        {toasts.map(t => <div key={t.id} className={`rounded-lg px-4 py-2.5 text-sm text-white shadow-lg ${t.error ? 'bg-red-700' : 'bg-stone-900'}`}>{t.msg}</div>)}
      </div>
    </Ctx.Provider>
  );
}
