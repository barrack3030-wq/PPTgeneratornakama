import { useApp } from '../app-context';
import type { Project } from '../types';
import { uid } from '../lib/constants';
import { backupZip, download, safeName } from '../lib/exports';
import { Empty, Thumb } from '../ui';

export default function Home() {
  const app = useApp();
  const projects = [...app.projects].sort((a, b) => b.updatedAt - a.updatedAt);
  const open = (p: Project) => app.go(p.outputs ? { name: 'result', id: p.id } : { name: 'wizard', id: p.id });
  const recent = projects[0];
  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-stone-200 bg-white px-6 py-12 text-center">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Turn Ideas Into Extraordinary Presentations.</h1>
        <p className="mx-auto mt-3 max-w-xl text-stone-600">Susun prompt presentasi profesional untuk Gemini atau AI presentation tools lain, lengkap dengan identitas brand dan foto Anda.</p>
        <button className="btn btn-primary mt-7 !px-10 !py-4 !text-base tracking-wide" onClick={app.createProject}>+ CREATE NEW PRESENTATION</button>
        {recent && <div className="mt-3"><button className="btn" onClick={() => open(recent)}>Continue Recent Project: <b className="max-w-60 truncate">{recent.name}</b> →</button></div>}
      </section>
      <ol className="grid gap-3 sm:grid-cols-5">
        {['Masukkan materi presentasi.', 'Pilih desain dan warna.', 'Tambahkan logo dan gambar.', 'Generate prompt.', 'Gunakan di Gemini, lalu unduh PPTX.'].map((t, i) => <li key={t} className="flex gap-3 text-sm sm:block"><span className="font-serif text-2xl text-amber-700">{i + 1}</span><p>{t}</p></li>)}
      </ol>
      <section>
        <h2 className="h2 mb-3">Recent Projects</h2>
        {!projects.length ? <Empty title="Belum ada proyek" text="Proyek Anda tersimpan otomatis di browser ini dan muncul di sini." /> : (
          <ul className="divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white">
            {projects.map(p => (
              <li key={p.id} className="flex flex-wrap items-center gap-2 p-3" data-project>
                <button className="min-w-0 flex-1 text-left" onClick={() => open(p)}>
                  <span className="block truncate font-medium">{p.name}</span>
                  <span className="hint">{p.purpose.type} · {p.purpose.slides} slide · {p.outputs ? 'prompt siap' : `langkah ${p.step + 1}/6`} · {new Date(p.updatedAt).toLocaleDateString('id-ID')}</span>
                </button>
                <span aria-hidden className="h-4 w-10 rounded" style={{ background: `linear-gradient(90deg,${p.look.palette.primary} 60%,${p.look.palette.accent} 60%)` }} />
                <button className="btn" onClick={() => app.saveProject({ ...structuredClone(p), id: uid(), name: p.name + ' (salinan)', updatedAt: Date.now() })}>Duplikat</button>
                <button className="btn" onClick={async () => download(`Project_${safeName(p.name)}_backup.zip`, await backupZip({ projects: [p], brands: app.brands.filter(b => b.id === p.brandId), assets: app.assets.filter(a => p.assignments[a.id]) }))}>Export</button>
                <button className="btn btn-danger" onClick={async () => { if (await app.confirm(`Hapus proyek "${p.name}" secara permanen?`, 'Hapus')) app.remove('projects', p.id); }}>Hapus</button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="grid gap-5 md:grid-cols-2">
        <section className="card">
          <div className="mb-3 flex justify-between"><h2 className="h2">My Brand Profiles</h2><button className="text-sm underline" onClick={() => app.go({ name: 'brands' })}>Kelola</button></div>
          {!app.brands.length ? <Empty title="Belum ada brand" text="Unggah logo untuk mendapatkan palet warna otomatis."><button className="btn" onClick={() => app.go({ name: 'brands' })}>Tambah brand</button></Empty> : (
            <div className="space-y-2">{app.brands.map(b => <button key={b.id} className="flex w-full items-center gap-3 rounded-lg border border-stone-200 p-2 text-left" onClick={() => app.go({ name: 'brands', id: b.id })}><span className="flex h-9 w-14 items-center justify-center">{b.logoBlob ? <Thumb blob={b.logoBlob} alt="" className="max-h-9 max-w-14" /> : <span className="size-7 rounded" style={{ background: b.palette.primary }} />}</span><span className="text-sm">{b.profileName}{b.id === app.activeBrand && <em className="ml-2 text-amber-700 not-italic">aktif</em>}</span></button>)}</div>
          )}
        </section>
        <section className="card">
          <div className="mb-3 flex justify-between"><h2 className="h2">My Visual Assets</h2><button className="text-sm underline" onClick={() => app.go({ name: 'assets' })}>Buka galeri</button></div>
          {!app.assets.length ? <Empty title="Belum ada gambar" text="Tambahkan foto milik Anda dan tentukan slide tempat foto digunakan."><button className="btn" onClick={() => app.go({ name: 'assets' })}>Upload gambar</button></Empty> : (
            <div className="grid grid-cols-4 gap-2">{app.assets.slice(0, 12).map(a => <Thumb key={a.id} blob={a.blob} alt={a.name} className="h-16 w-full rounded bg-stone-100" />)}</div>
          )}
        </section>
      </div>
    </div>
  );
}
