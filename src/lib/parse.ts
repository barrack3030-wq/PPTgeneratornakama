/** Pembaca jawaban dari AI mana pun: pagar kode, kalimat pembuka/penutup, koma berlebih, nama kunci berbeda. */
export type DeckSlide = { title: string; message: string; points: string[]; data: string[]; layout: string };
type Obj = Record<string, unknown>;

const toText = (v: unknown): string =>
  v == null ? '' : typeof v !== 'object' ? String(v).replace(/\*\*/g, '').trim()
    : Array.isArray(v) ? v.map(toText).filter(Boolean).join(', ')
      : Object.entries(v).map(([k, x]) => (/^(text|point|value|content)$/i.test(k) ? toText(x) : `${k}: ${toText(x)}`)).join(' · ');
const toList = (v: unknown) => (Array.isArray(v) ? v : v ? [v] : []).map(toText).filter(Boolean);
const first = (o: Obj, ...keys: string[]) => keys.map(k => o?.[k]).find(v => v != null && v !== '' && !(Array.isArray(v) && !v.length));

/** Potongan {...} atau [...] terluar yang seimbang, dengan memperhatikan isi string. */
function blocks(s: string) {
  const out: string[] = [];
  let depth = 0, start = 0, str = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (str) { if (c === '\\') i++; else if (c === '"') str = false; continue; }
    if (c === '"' && depth) str = true;
    else if (c === '{' || c === '[') { if (!depth++) start = i; }
    else if ((c === '}' || c === ']') && depth && !--depth) out.push(s.slice(start, i + 1));
  }
  return out.sort((a, b) => b.length - a.length);
}

/** Buang koma sebelum } atau ] dan komentar //, tanpa menyentuh isi string. */
const tidy = (s: string) => s.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|,(?=\s*[}\]])/g, (_, str) => str ?? '');

function tryParse(s: string): unknown {
  for (const candidate of [s, tidy(s), tidy(s.replace(/[\u201C\u201D]/g, '"'))]) {
    try { return JSON.parse(candidate); } catch { /* coba perbaikan berikutnya */ }
  }
  return undefined;
}

function findSlides(v: unknown, depth = 0): Obj[] | undefined {
  if (!v || typeof v !== 'object' || depth > 3) return;
  if (Array.isArray(v)) return v.length && v.every(x => x && typeof x === 'object' && first(x as Obj, 'title', 'judul') != null) ? (v as Obj[]) : undefined;
  const direct = first(v as Obj, 'slides', 'Slides');
  if (Array.isArray(direct) && direct.length) return direct as Obj[];
  for (const child of Object.values(v)) { const hit = findSlides(child, depth + 1); if (hit) return hit; }
}

export function parseDeck(answer: string): DeckSlide[] {
  const found = blocks(answer);
  if (!found.length) {
    throw new Error(answer.includes('{')
      ? 'JSON belum lengkap, kemungkinan jawabannya terpotong. Minta AI mengirim ulang JSON lengkap.'
      : 'Tidak ditemukan JSON. Tempel seluruh jawaban AI, dari { sampai }.');
  }
  let parsed = false;
  for (const block of found) {
    const data = tryParse(block);
    if (data === undefined) continue;
    parsed = true;
    const slides = findSlides(data);
    if (slides) return slides.map(s => ({
      title: toText(first(s, 'title', 'judul')),
      message: toText(first(s, 'main_message', 'message', 'subtitle', 'pesan_utama')),
      points: toList(first(s, 'supporting_points', 'points', 'bullets', 'bullet_points', 'content', 'poin')),
      data: toList(first(s, 'data')),
      layout: toText(first(s, 'layout')),
    }));
  }
  throw new Error(parsed ? 'JSON terbaca, tetapi tidak memiliki daftar "slides".' : 'JSON tidak valid atau terpotong. Minta AI mengirim ulang JSON lengkap.');
}
