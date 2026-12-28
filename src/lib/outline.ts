import type { Asset, Project } from '../types';

export type Slide = { n: number; layout: string; title: string; focus: string; source: string; visuals: string[] };

const BLUEPRINT: Record<string, string[]> = {
  'Business Presentation': ['Latar Belakang', 'Situasi Saat Ini', 'Peluang', 'Tantangan', 'Strategi', 'Rencana Aksi', 'Indikator Keberhasilan', 'Kebutuhan Sumber Daya'],
  'Company Profile': ['Tentang Kami', 'Visi dan Misi', 'Nilai Perusahaan', 'Produk dan Layanan', 'Struktur Organisasi', 'Jangkauan dan Lokasi', 'Pencapaian', 'Dokumentasi Kegiatan', 'Mitra'],
  'Annual Report': ['Ringkasan Eksekutif', 'Sorotan Kinerja', 'Kinerja Keuangan', 'Kinerja Operasional', 'Program dan Kegiatan', 'Tantangan', 'Tata Kelola', 'Rencana Tahun Depan'],
  'Business Proposal': ['Latar Belakang', 'Masalah', 'Solusi yang Diusulkan', 'Ruang Lingkup', 'Manfaat', 'Jadwal Pelaksanaan', 'Anggaran', 'Profil Pengusul'],
  'Pitch Deck': ['Masalah', 'Solusi', 'Produk', 'Ukuran Pasar', 'Model Bisnis', 'Traction', 'Kompetisi', 'Tim', 'Proyeksi Keuangan', 'Kebutuhan Pendanaan'],
  'Academic Presentation': ['Latar Belakang', 'Rumusan Masalah', 'Tujuan', 'Tinjauan Pustaka', 'Metodologi', 'Hasil', 'Pembahasan', 'Kesimpulan dan Saran'],
  'Training Materials': ['Tujuan Pelatihan', 'Konsep Dasar', 'Prosedur Langkah demi Langkah', 'Contoh Penerapan', 'Kesalahan Umum', 'Latihan', 'Evaluasi', 'Ringkasan'],
  'Seminar': ['Konteks Topik', 'Gagasan Utama', 'Fakta Kunci', 'Studi Kasus', 'Peluang dan Tantangan', 'Rekomendasi', 'Diskusi'],
  'Educational Presentation': ['Tujuan Belajar', 'Pengenalan Konsep', 'Penjelasan Inti', 'Contoh', 'Aktivitas', 'Rangkuman', 'Pertanyaan Refleksi'],
  'Project Presentation': ['Latar Belakang Proyek', 'Tujuan dan Ruang Lingkup', 'Tahapan', 'Jadwal', 'Progres', 'Risiko', 'Anggaran', 'Langkah Berikutnya'],
  'Strategic Planning': ['Analisis Situasi', 'Analisis SWOT', 'Visi Strategis', 'Sasaran', 'Inisiatif Utama', 'Peta Jalan', 'KPI', 'Manajemen Risiko'],
  'Financial Report': ['Ringkasan Keuangan', 'Pendapatan', 'Beban', 'Laba atau Surplus', 'Neraca', 'Arus Kas', 'Rasio Keuangan', 'Rekomendasi'],
  'Product Presentation': ['Kebutuhan Pelanggan', 'Perkenalan Produk', 'Fitur Utama', 'Manfaat', 'Cara Kerja', 'Perbandingan', 'Harga dan Paket', 'Testimoni'],
  'Islamic Organization Presentation': ['Profil Lembaga', 'Visi dan Misi', 'Landasan Nilai Syariah', 'Program Utama', 'Dampak bagi Umat', 'Tata Kelola dan Amanah', 'Rencana Pengembangan', 'Ajakan Kolaborasi'],
};

export const sourceText = (p: Project) => (p.content.mode === 'write' ? p.content.text : p.content.mode === 'upload' ? p.content.docText : '').trim();
export function presentationTitle(p: Project) {
  if (p.content.mode === 'topic') return p.content.topic.trim();
  const first = sourceText(p).split('\n').find(l => l.trim()) ?? '';
  return (p.content.topic.trim() || first.replace(/^#+\s*/, '').slice(0, 90)).trim();
}

type Section = { title: string; body: string };
export function sections(text: string): Section[] {
  const out: Section[] = [];
  let cur: Section = { title: '', body: '' };
  const heading = /^(#{1,4}\s+.+|(BAB|Bab)\s+[IVX\d]+.*|\d{1,2}[.)]\s+[^.]{3,70}|[A-Z][A-Z0-9 &,/-]{5,60})$/;
  for (const line of text.split('\n')) {
    const t = line.trim();
    if (heading.test(t)) {
      if (cur.body.trim() || cur.title) out.push(cur);
      cur = { title: t.replace(/^#+\s*/, '').replace(/^\d{1,2}[.)]\s+/, ''), body: '' };
    } else cur.body += line + '\n';
  }
  out.push(cur);
  const real = out.filter(s => s.body.trim());
  if (real.length > 1) return real;
  // tanpa heading: pecah per paragraf / baris
  let parts = text.split(/\n\s*\n/).filter(s => s.trim());
  if (parts.length < 2) parts = text.split(/(?<=[.!?])\s+/).filter(s => s.trim());
  return parts.map(body => ({ title: '', body }));
}

function distribute(list: Section[], n: number): Section[] {
  if (!list.length) return Array.from({ length: n }, () => ({ title: '', body: '' }));
  const items = [...list];
  // pecah bagian terpanjang sampai cukup
  while (items.length < n) {
    let i = 0; items.forEach((s, j) => { if (s.body.length > items[i].body.length) i = j; });
    const lines = items[i].body.split(/(?<=\n|[.!?] )/).filter(s => s.trim());
    if (lines.length < 2) break;
    const half = Math.ceil(lines.length / 2);
    items.splice(i, 1, { title: items[i].title, body: lines.slice(0, half).join('') }, { title: items[i].title && `${items[i].title} (lanjutan)`, body: lines.slice(half).join('') });
  }
  // gabungkan bila terlalu banyak; tidak ada materi yang dibuang
  return Array.from({ length: n }, (_, k) => {
    const g = items.slice(Math.floor((k * items.length) / n), Math.floor(((k + 1) * items.length) / n));
    return { title: g[0]?.title ?? '', body: g.map((s, i) => (i && s.title ? s.title + '\n' : '') + s.body.trim()).join('\n') };
  });
}

const RULES: [RegExp, string, string[]][] = [
  [/jadwal|peta jalan|tahapan|timeline|roadmap|sejarah|milestone/i, 'Timeline', ['Timeline', 'Process Visualization']],
  [/proses|alur|prosedur|cara kerja|langkah|metodologi/i, 'Process Diagram', ['Flowchart', 'Process Visualization', 'Diagram', 'Technical Diagram']],
  [/keuangan|kinerja|pendapatan|beban|laba|neraca|kas|rasio|anggaran|proyeksi|data|statistik|kpi|indikator|pasar|traction|\d+\s?%|Rp\s?\d/i, 'Data Visualization', ['Data Chart', 'Table', 'Infographic']],
  [/banding|swot|kompetisi|versus| vs |peluang dan tantangan/i, 'Comparison', ['Table', 'Infographic', 'Diagram']],
  [/lokasi|jangkauan|wilayah|cabang|peta/i, 'Image Focused Layout', ['Map', 'Topographic Map', 'City Visualization', 'Realistic Photography']],
  [/dokumentasi|produk|profil|tentang|kantor|gedung|tim\b/i, 'Image Focused Layout', ['Realistic Photography', 'Mockup', '3D Architecture', 'Infrastructure']],
  [/visi|misi|nilai|landasan|ajakan|gagasan/i, 'Highlight Statement', ['Quote', 'Icons', 'Geometric Shapes']],
];
const ROTATE = ['Two Column Layout', 'Image Focused Layout', 'Highlight Statement', 'Two Column Layout', 'Quote Slide'];

export function buildOutline(p: Project): Slide[] {
  const n = Math.max(3, Math.min(60, p.purpose.slides));
  const title = presentationTitle(p);
  const text = sourceText(p);
  const middle = n - 2;
  const blue = BLUEPRINT[p.purpose.type] ?? BLUEPRINT['Business Presentation'];
  let parts: Section[];
  if (text) parts = distribute(sections(text), middle);
  else parts = Array.from({ length: middle }, (_, i) => {
    const pick = middle <= blue.length ? blue[Math.floor((i * blue.length) / middle)] : blue[i % blue.length];
    return { title: i >= blue.length ? `${pick} — Pendalaman` : pick, body: '' };
  });
  const visualsFor = (wanted: string[]) => {
    const hit = p.visuals.filter(v => wanted.includes(v));
    return (hit.length ? hit : p.visuals.filter(v => ['Icons', 'Geometric Shapes', 'Illustration', 'Realistic Photography', '3D Visual'].includes(v))).slice(0, 2);
  };
  let rot = 0, prev = '';
  const body = parts.map((s, i): Slide => {
    const fallbackTitle = s.body.trim().split(/[\n.!?]/)[0].replace(/^[-*#\s]+/, '').slice(0, 60);
    const heading = s.title || fallbackTitle || blue[i % blue.length];
    const hit = RULES.find(r => r[0].test(heading)) ?? RULES.slice(0, 3).find(r => r[0].test(s.body));
    let layout = hit?.[1] ?? '';
    if (!layout || layout === prev) layout = ROTATE[rot++ % ROTATE.length];
    if (layout === prev) layout = ROTATE[rot++ % ROTATE.length];
    prev = layout;
    return {
      n: i + 2, layout, title: heading, source: s.body.trim(),
      focus: s.body.trim() ? `Sampaikan satu pesan utama dari materi bagian "${heading}".` : `Bahas "${heading}" untuk topik "${title}". Jika data spesifik tidak tersedia, tulis "[Data belum tersedia]".`,
      visuals: visualsFor(hit?.[2] ?? []),
    };
  });
  return [
    { n: 1, layout: 'Title Slide', title, focus: p.advanced.cover || 'Judul kuat, subjudul singkat, identitas penyaji.', source: '', visuals: visualsFor(['Realistic Photography', 'Geometric Shapes', '3D Visual', '3D Architecture']) },
    ...body,
    { n, layout: 'Closing Slide', title: p.purpose.language === 'English' ? 'Thank You' : 'Penutup', focus: p.advanced.closing || 'Rangkum pesan inti dan berikan ajakan tindak lanjut yang jelas.', source: '', visuals: visualsFor(['Realistic Photography', 'Quote', 'Geometric Shapes', 'Icons']) },
  ];
}

export type Placement = { asset: Asset; slides: number[]; usage: string; how: 'manual' | 'auto' | 'reference' };
const words = (s: string) => new Set((s.toLowerCase().match(/[a-zà-ÿ0-9]{4,}/g) ?? []).filter(w => !['yang', 'untuk', 'dengan', 'pada', 'dari', 'slide', 'foto', 'gambar', 'gunakan', 'sebagai', 'utama', 'visual', 'image', 'jpeg', 'this', 'that'].includes(w)));
const CAT_HINT: Record<string, string> = { Office: 'kantor gedung profil cabang lokasi tentang', Employee: 'karyawan tim struktur organisasi pegawai', Product: 'produk layanan fitur', Activity: 'kegiatan program aktivitas', Documentation: 'dokumentasi kegiatan pencapaian', Background: '', Illustration: '', Others: '' };

/** Penempatan gambar berbasis kata kunci (bukan analisis visual). Hanya aset yang dipilih di proyek. */
export function placeAssets(p: Project, assets: Asset[], outline = buildOutline(p)): Placement[] {
  const used = new Map<number, number>();
  const chosen = assets.filter(a => p.assignments[a.id]).sort((a, b) => a.createdAt - b.createdAt);
  chosen.forEach(a => { const x = p.assignments[a.id]; if (x.mode === 'manual') x.slides.forEach(s => used.set(s, (used.get(s) ?? 0) + 1)); });
  return chosen.map(asset => {
    const x = p.assignments[asset.id];
    if (x.mode === 'unassigned') return { asset, slides: [], usage: x.usage, how: 'reference' };
    if (x.mode === 'manual') return { asset, slides: x.slides.filter(s => s <= outline.length).sort((a, b) => a - b), usage: x.usage, how: 'manual' };
    const mine = words(`${asset.name} ${asset.description} ${asset.note} ${CAT_HINT[asset.category] ?? ''}`);
    let best = 0, bestScore = 0;
    for (const s of outline) {
      const theirs = words(`${s.title} ${s.source}`);
      const inTitle = words(s.title);
      let score = 0; mine.forEach(w => { if (theirs.has(w)) score += inTitle.has(w) ? 3 : 1; });
      if (x.usage === 'Closing Visual' && s.layout === 'Closing Slide') score += 100;
      if (x.usage === 'Background' && s.n === 1) score += 2;
      score -= (used.get(s.n) ?? 0) * 4;
      if (score > bestScore) { bestScore = score; best = s.n; }
    }
    if (best) used.set(best, (used.get(best) ?? 0) + 1);
    return { asset, slides: best ? [best] : [], usage: x.usage, how: 'auto' };
  });
}
