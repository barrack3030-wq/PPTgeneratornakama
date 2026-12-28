import type { Extracted, Gradient, Palette } from '../types';

type RGB = [number, number, number];
export const isHex = (s: string) => /^#[0-9a-f]{6}$/i.test(s);
export const rgb = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB;
export const hex = (c: number[]) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
export const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
const lum = (h: string) => {
  const [r, g, b] = rgb(h).map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
export const sat = (h: string) => { const c = rgb(h), max = Math.max(...c), min = Math.min(...c); return max === 0 ? 0 : (max - min) / max; };
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Gelapkan/terangkan warna sampai kontrasnya terhadap bg mencapai target. */
export function ensureContrast(color: string, bg: string, target: number) {
  const toward = lum(bg) > 0.4 ? '#000000' : '#FFFFFF';
  let c = color;
  for (let i = 1; i <= 20 && contrast(c, bg) < target; i++) c = mix(color, toward, i / 20);
  return c;
}

/** K-means sederhana atas piksel buram. Mengembalikan warna terurut dari yang paling luas. */
export function cluster(data: Uint8ClampedArray, k = 6): { color: string; share: number }[] {
  const px: RGB[] = [];
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 200) px.push([data[i], data[i + 1], data[i + 2]]);
  if (!px.length) return [];
  // inisialisasi farthest-point agar deterministik
  const centers: number[][] = [px[0]];
  while (centers.length < k) {
    let best = px[0], bd = -1;
    for (let i = 0; i < px.length; i += 3) { const d = Math.min(...centers.map(c => dist(px[i], c))); if (d > bd) { bd = d; best = px[i]; } }
    if (bd < 24) break;
    centers.push(best);
  }
  let counts: number[] = [];
  for (let it = 0; it < 10; it++) {
    const sum = centers.map(() => [0, 0, 0]); counts = centers.map(() => 0);
    for (const p of px) {
      let n = 0, nd = Infinity;
      centers.forEach((c, i) => { const d = dist(p, c); if (d < nd) { nd = d; n = i; } });
      counts[n]++; p.forEach((v, j) => (sum[n][j] += v));
    }
    centers.forEach((c, i) => { if (counts[i]) centers[i] = sum[i].map(v => v / counts[i]); });
  }
  return centers.map((c, i) => ({ color: hex(c), share: counts[i] / px.length })).filter(c => c.share > 0.01).sort((a, b) => b.share - a.share);
}

export function loadImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(blob), img = new Image();
    img.onload = () => { res(img); URL.revokeObjectURL(url); };
    img.onerror = () => { rej(new Error('Gambar tidak bisa dibaca. File mungkin rusak.')); URL.revokeObjectURL(url); };
    img.src = url;
  });
}

export async function drawToCanvas(blob: Blob, max: number) {
  const img = await loadImage(blob);
  const w = img.naturalWidth || 512, h = img.naturalHeight || 512, s = max / Math.max(w, h);
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w * s)); cv.height = Math.max(1, Math.round(h * s));
  cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height);
  return cv;
}

export async function extractColors(blob: Blob): Promise<Extracted> {
  const cv = await drawToCanvas(blob, 120);
  const found = cluster(cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data);
  if (!found.length) throw new Error('Logo tidak memiliki piksel berwarna yang bisa dibaca.');
  return roles(found);
}

export function roles(found: { color: string; share: number }[]): Extracted {
  const dominant = found[0].color;
  // putih/hitam/abu-abu dianggap netral, bukan warna identitas
  const chroma = found.filter(f => sat(f.color) > 0.22 && lum(f.color) > 0.015 && lum(f.color) < 0.85);
  const primary = (chroma[0] ?? found.find(f => lum(f.color) < 0.6) ?? found[0]).color;
  const others = chroma.filter(f => dist(rgb(f.color), rgb(primary)) > 60);
  // logo dua warna: warna kedua jadi accent, secondary diturunkan dari primary
  const secondary = others.length > 1 ? others[0].color : mix(primary, '#FFFFFF', 0.25);
  const accent = others[1]?.color ?? others[0]?.color ?? mix(primary, '#C9A86A', 0.7);
  const neutral = found.find(f => sat(f.color) <= 0.22 && lum(f.color) > 0.03 && lum(f.color) < 0.8)?.color ?? mix(primary, '#808080', 0.85);
  const background = mix(primary, '#FFFFFF', 0.965);
  return { dominant, primary, secondary, accent, neutral, background, text: ensureContrast(mix(primary, '#222222', 0.8), background, 9) };
}

export function autoMatch(e: Extracted): Palette {
  return {
    id: 'auto', name: 'Auto Match Logo', primary: e.primary, secondary: e.secondary, accent: e.accent, background: e.background,
    heading: ensureContrast(e.primary, e.background, 7), body: ensureContrast(e.text, e.background, 9),
  };
}

export function gradientStops(p: Palette, g: Gradient): [string, string] {
  switch (g.style) {
    case 'subtle': return [p.primary, mix(p.primary, p.secondary, 0.5)];
    case 'premium': return [mix(p.primary, '#000000', 0.25), p.secondary];
    case 'bold': return [p.primary, mix(p.secondary, p.accent, 0.55)];
    case 'dark': return [mix(p.primary, '#000000', 0.7), mix(p.primary, '#000000', 0.2)];
  }
}
export function heroBackground(p: Palette, g: Gradient) {
  if (!g.on) return p.primary;
  const [a, b] = gradientStops(p, g);
  if (g.dir === 'radial') return `radial-gradient(circle at 30% 30%, ${b}, ${a})`;
  return `linear-gradient(${{ horizontal: '90deg', vertical: '180deg', diagonal: '135deg' }[g.dir]}, ${a}, ${b})`;
}
/** Warna teks terbaik di atas latar cover/penutup. */
export function onHero(p: Palette, g: Gradient) {
  const stops = g.on ? gradientStops(p, g) : [p.primary];
  const score = (c: string) => Math.min(...stops.map(s => contrast(c, s)));
  return score('#FFFFFF') >= score('#141414') ? '#FFFFFF' : '#141414';
}
