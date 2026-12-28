import { useEffect, useState } from 'react';
import { useApp } from '../app-context';
import { LANGUAGES } from '../lib/constants';
import { clearAll, pref } from '../lib/db';
import { backupZip, download, restore } from '../lib/exports';
import { Drop, Select } from '../ui';

export default function Settings() {
  const app = useApp();
  const [lang, setLang] = useState(() => pref.get('language', 'Bahasa Indonesia'));
  const [usage, setUsage] = useState('');
  useEffect(() => { navigator.storage?.estimate?.().then(e => setUsage(`${((e.usage ?? 0) / 1048576).toFixed(1)} MB terpakai`)); }, [app.assets, app.brands]);
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight">Pengaturan</h1>
      <section className="card"><Select label="Bahasa presentasi bawaan untuk proyek baru" value={lang} options={LANGUAGES} onChange={v => { setLang(v); pref.set('language', v); }} /></section>
      <section className="card space-y-3">
        <h2 className="h2">Backup & Restore</h2>
        <p className="hint">File backup berisi semua profil, proyek, logo, dan gambar asli. {usage}</p>
        <button className="btn btn-primary" onClick={async () => download(`PPT_Studio_Backup_${new Date().toISOString().slice(0, 10)}.zip`, await backupZip(app, true))}>Export All Data</button>
        <Drop accept=".zip" onFiles={async ([f]) => {
          if (!(await app.confirm('Impor backup? Data dengan ID yang sama akan ditimpa. Data lain tetap ada.', 'Impor'))) return;
          try { const r = await restore(f); await app.reload(); app.setActiveBrand(pref.get('activeBrand', app.activeBrand)); app.toast(`Diimpor: ${r.brands} brand, ${r.assets} gambar, ${r.projects} proyek.`); }
          catch (e) { app.toast((e as Error).message, true); }
        }}><b>Import Backup</b><p className="hint">Pilih file .zip dari PPT Studio.</p></Drop>
      </section>
      <section className="card space-y-2 text-sm">
        <h2 className="h2">Privasi & penyimpanan</h2>
        <p>Logo, gambar, dan dokumen diproses di browser Anda dan tidak diunggah ke server aplikasi. Tidak ada akun, API key, atau database cloud.</p>
        <p>Data terikat pada alamat website, browser, dan perangkat ini. Tidak ada sinkronisasi antar perangkat. Menghapus data situs, memakai mode penyamaran, atau berganti browser membuat data tidak tersedia. Export backup secara berkala.</p>
      </section>
      <section className="card">
        <h2 className="h2 mb-2 text-red-700">Zona berbahaya</h2>
        <button className="btn btn-danger" onClick={async () => { if (await app.confirm('Hapus SEMUA brand, logo, gambar, proyek, dan preferensi di browser ini? Tidak bisa dibatalkan.', 'Hapus semua')) { await clearAll(); app.setActiveBrand(''); setLang('Bahasa Indonesia'); await app.reload(); app.toast('Semua data lokal dihapus.'); } }}>Clear All Local Data</button>
      </section>
    </div>
  );
}
