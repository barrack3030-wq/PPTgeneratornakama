import PptxGenJS from 'pptxgenjs';
import type { Asset, Brand, LogoPos, Project } from '../types';
import { gradientStops, loadImage, onHero } from './color';
import { placeAssets } from './outline';
import { hasLogo } from './prompts';

export type DeckSlide = { title: string; message: string; points: string[]; data: string[]; layout: string };

const toText = (v: unknown): string =>
  v == null ? '' : typeof v !== 'object' ? String(v).trim()
    : Array.isArray(v) ? v.map(toText).filter(Boolean).join(', ')
      : Object.entries(v).map(([k, x]) => `${k}: ${toText(x)}`).join(' · ');
const toList = (v: unknown) => (Array.isArray(v) ? v : v ? [v] : []).map(toText).filter(Boolean);

/** Baca jawaban AI: boleh ada pagar ```json atau kalimat pembuka di sekitar objeknya. */
export function parseDeck(answer: string): DeckSlide[] {
  const from = answer.indexOf('{'), to = answer.lastIndexOf('}');
  if (from < 0 || to <= from) throw new Error('Tidak ditemukan JSON. Tempel seluruh jawaban Gemini, dari { sampai }.');
  let data: { slides?: unknown };
  try { data = JSON.parse(answer.slice(from, to + 1)); }
  catch { throw new Error('JSON tidak valid, kemungkinan jawabannya terpotong. Minta Gemini mengirim ulang JSON lengkap.'); }
  if (!Array.isArray(data.slides) || !data.slides.length) throw new Error('JSON tidak memiliki daftar "slides".');
  return data.slides.map((s: Record<string, unknown>) => ({
    title: toText(s?.title), message: toText(s?.main_message), points: toList(s?.supporting_points), data: toList(s?.data), layout: toText(s?.layout),
  }));
}

/** Ubah ke PNG/JPEG (PowerPoint lama tidak membaca WEBP/SVG) dan ambil ukuran aslinya. */
async function raster(blob: Blob) {
  const img = await loadImage(blob);
  const w = img.naturalWidth || 600, h = img.naturalHeight || 300;
  const scale = Math.min(1, 2000 / Math.max(w, h)) * (blob.type === 'image/svg+xml' ? Math.max(1, 1200 / Math.max(w, h)) : 1);
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * scale); cv.height = Math.round(h * scale);
  cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height);
  return { data: cv.toDataURL(blob.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.9), ratio: w / h };
}

function gradientPng(project: Project, W: number, H: number) {
  const { palette, gradient } = project.look;
  const cv = document.createElement('canvas');
  cv.width = Math.round(W * 160); cv.height = Math.round(H * 160);
  const c = cv.getContext('2d')!, [a, b] = gradientStops(palette, gradient), w = cv.width, h = cv.height;
  const g = gradient.dir === 'radial' ? c.createRadialGradient(w * 0.3, h * 0.3, 0, w * 0.3, h * 0.3, Math.hypot(w, h) * 0.8)
    : gradient.dir === 'horizontal' ? c.createLinearGradient(0, 0, w, 0)
      : gradient.dir === 'vertical' ? c.createLinearGradient(0, 0, 0, h) : c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, gradient.dir === 'radial' ? b : a); g.addColorStop(1, gradient.dir === 'radial' ? a : b);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  return cv.toDataURL('image/png');
}

/** Ukuran huruf mengecil bila teks panjang; isi tidak pernah dibuang. */
const fit = (text: string, w: number, h: number, max: number, min: number) => {
  for (let size = max; size > min; size--) {
    const perLine = Math.max(1, Math.floor((w * 72) / (size * 0.52)));
    const lines = text.split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / perLine)), 0);
    if (lines * size * 1.3 <= h * 72) return size;
  }
  return min;
};

export async function buildPptx(project: Project, brand: Brand | undefined, assets: Asset[], deck: DeckSlide[]): Promise<Blob> {
  const [W, H] = project.purpose.ratio === '4:3' ? [10, 7.5] : project.purpose.ratio === 'Portrait' ? [7.5, 10] : [10, 5.625];
  const { palette: p, gradient, logo: cfg } = project.look;
  const hx = (c: string) => c.replace('#', '');
  const serif = /Serif elegan/.test(project.advanced.typography);
  const headFont = serif || /Judul serif/.test(project.advanced.typography) ? 'Georgia' : 'Calibri';
  const bodyFont = serif ? 'Georgia' : 'Calibri';
  const rtl = project.purpose.language === 'Arabic';

  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: 'STUDIO', width: W, height: H }); pptx.layout = 'STUDIO';
  pptx.title = deck[0].title || project.name; pptx.rtlMode = rtl;

  const logo = hasLogo(project, brand) ? await raster(brand!.logoBlob!) : null;
  const placements = await Promise.all(placeAssets(project, assets).filter(x => x.slides.length).map(async x => ({ ...x, img: await raster(x.asset.blob) })));
  const hero = gradient.on ? gradientPng(project, W, H) : null;

  deck.forEach((s, i) => {
    const n = i + 1, first = i === 0, last = i === deck.length - 1 && deck.length > 1, isHero = first || last;
    const slide = pptx.addSlide();
    slide.background = isHero ? (hero ? { data: hero } : { color: hx(p.primary) }) : { color: hx(p.background) };
    const mine = placements.filter(x => x.slides.includes(n));
    const backdrop = mine.find(x => x.usage === 'Background');
    if (backdrop) {
      // penuhi slide tanpa mengubah rasio, lalu beri lapisan warna agar teks terbaca
      const w = Math.max(W, H * backdrop.img.ratio), h = w / backdrop.img.ratio;
      slide.addImage({ data: backdrop.img.data, x: (W - w) / 2, y: (H - h) / 2, w, h });
      slide.addShape('rect', { x: 0, y: 0, w: W, h: H, fill: { color: hx(isHero ? p.primary : p.background), transparency: isHero ? 30 : 12 } });
    }

    // ---- logo dan safe zone ----
    let show = !!logo && !(cfg.mode === 'cover' && !first) && !(cfg.mode === 'coverClosing' && !isHero);
    const margin = (W * cfg.margin) / 100;
    let top = H * 0.07, bottom = H * 0.9;
    let logoPos: LogoPos = cfg.pos;
    if (cfg.mode === 'footer' && !logoPos.startsWith('b')) logoPos = 'br';
    if (logoPos === 'cc' && !isHero) logoPos = 'tr';
    let drawLogo = () => {};
    if (logo && cfg.mode === 'watermark') {
      const h = Math.min((W * Math.max(cfg.size, 30)) / 100 / logo.ratio, H * 0.7), w = h * logo.ratio;
      slide.addImage({ data: logo.data, x: (W - w) / 2, y: (H - h) / 2, w, h, transparency: 100 - cfg.watermark, altText: 'logo' });
      show = false;
    }
    if (logo && show) {
      const h = Math.min((W * cfg.size) / 100 / logo.ratio, H * 0.22), w = h * logo.ratio, pad = (W * cfg.padding) / 100;
      const bw = w + pad * 2, bh = h + pad * 2;
      const x = logoPos === 'cc' || logoPos[1] === 'c' ? (W - bw) / 2 : logoPos[1] === 'l' ? margin : W - margin - bw;
      const y = logoPos === 'cc' || logoPos[0] === 't' ? margin : H - margin - bh;
      if (logoPos === 'cc' || logoPos[0] === 't') top = Math.max(top, y + bh + 0.15); else bottom = Math.min(bottom, y - 0.15);
      drawLogo = () => {
        if (cfg.bg === 'white' || (cfg.bg === 'auto' && isHero)) slide.addShape('rect', { x, y, w: bw, h: bh, fill: { color: 'FFFFFF' } });
        slide.addImage({ data: logo.data, x: x + pad, y: y + pad, w, h, transparency: 100 - cfg.opacity, altText: 'logo' });
      };
    }

    const left = W * 0.07, width = W - left * 2;
    const text = (value: string, x: number, y: number, w: number, h: number, max: number, min: number, color: string, extra: PptxGenJS.TextPropsOptions = {}) =>
      value && slide.addText(value, { x, y, w, h, margin: 0, fontFace: bodyFont, color: hx(color), valign: 'top', rtlMode: rtl, align: rtl ? 'right' : 'left', fontSize: fit(value, w, h, max, min), ...extra });
    const pictures = mine.filter(x => x !== backdrop);
    const place = (x: number, y: number, w: number, h: number) => pictures.forEach((pic, k) => {
      const cell = (h - (pictures.length - 1) * 0.1) / pictures.length;
      const iw = Math.min(w, cell * pic.img.ratio), ih = iw / pic.img.ratio;
      slide.addImage({ data: pic.img.data, x: x + (w - iw) / 2, y: y + k * (cell + 0.1) + (cell - ih) / 2, w: iw, h: ih, altText: pic.asset.name });
    });

    if (isHero) {
      const fg = onHero(p, gradient), tall = project.purpose.ratio === 'Portrait';
      const side = pictures.length > 0, area = side && !tall ? width * 0.55 : width;
      const room = (bottom - top) * (side && tall ? 0.55 : 1);
      const align = last && !side ? 'center' as const : rtl ? 'right' as const : 'left' as const;
      const body = [s.message, ...s.points].filter(Boolean).join('\n');
      slide.addShape('rect', { x: align === 'center' ? (W - 1.2) / 2 : left, y: top + room * 0.12, w: 1.2, h: 0.07, fill: { color: hx(p.accent) } });
      text(s.title, left, top + room * 0.18, area, room * 0.42, 40, 22, fg, { fontFace: headFont, bold: true, valign: 'bottom', align });
      text(body, left, top + room * 0.66, area, room * 0.32, 18, 11, fg, { align });
      if (side) tall ? place(left, top + room + 0.1, width, bottom - top - room - 0.1) : place(left + area + 0.3, top, width - area - 0.3, bottom - top);
    } else {
      const titleH = (bottom - top) * 0.18;
      text(s.title, left, top, width, titleH, 30, 18, p.heading, { fontFace: headFont, bold: true, valign: 'middle' });
      slide.addShape('rect', { x: rtl ? W - left - 1 : left, y: top + titleH + 0.06, w: 1, h: 0.05, fill: { color: hx(p.accent) } });
      let y = top + titleH + 0.3;
      const tall = project.purpose.ratio === 'Portrait';
      const side = pictures.length > 0 && !tall;
      const colW = side ? width * 0.52 : width;
      let end = bottom;
      if (pictures.length && tall) { end = y + (bottom - y) * 0.55; place(left, end + 0.1, width, bottom - end - 0.1); }
      if (side) place(left + colW + 0.3, y, width - colW - 0.3, bottom - y);
      const statement = /Highlight|Quote/.test(s.layout) && !s.points.length && !s.data.length;
      if (statement) text(s.message, left, y, colW, end - y, 30, 16, p.heading, { valign: 'middle', align: side ? (rtl ? 'right' : 'left') : 'center' });
      else {
        if (s.message) { const h = Math.min((end - y) * 0.28, 1.1); text(s.message, left, y, colW, h, 20, 13, p.body, { bold: true }); y += h + 0.15; }
        const bullets = [...s.points, ...s.data];
        if (bullets.length) {
          const size = fit(bullets.join('\n'), colW - 0.3, end - y - bullets.length * 0.08, 18, 10);
          slide.addText(bullets.map(t => ({ text: t, options: { bullet: { indent: 18 }, breakLine: true, paraSpaceAfter: 6 } })),
            { x: left, y, w: colW, h: end - y, margin: 0, fontFace: bodyFont, fontSize: size, color: hx(p.body), valign: 'top', rtlMode: rtl, align: rtl ? 'right' : 'left' });
        }
      }
    }
    drawLogo();
    if (!first) {
      const numX = show && logoPos === 'br' ? left : W - left - 0.6;
      text(String(n), numX, H * 0.92, 0.6, 0.25, 10, 10, isHero ? onHero(p, gradient) : p.body, { align: numX === left ? 'left' : 'right' });
      if (brand?.brandName && !isHero && !(show && logoPos.startsWith('b'))) text(brand.brandName, left, H * 0.92, width * 0.6, 0.25, 10, 8, p.body);
    }
  });
  return (await pptx.write({ outputType: 'blob' })) as Blob;
}
