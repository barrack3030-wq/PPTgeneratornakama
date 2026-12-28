import type { Palette } from '../types';
import { mix } from './color';

/** Hiasan abstrak acak dari warna brand. Dibuat di browser, tanpa internet. */
export async function randomArt(p: Palette): Promise<Blob> {
  const cv = document.createElement('canvas');
  cv.width = 1200; cv.height = 900;
  const c = cv.getContext('2d')!;
  const r = (a: number, b: number) => a + Math.random() * (b - a);
  const colors = [p.primary, p.secondary, p.accent];
  const pick = () => colors[Math.floor(r(0, 3))];
  c.fillStyle = mix(p.primary, '#FFFFFF', 0.9); c.fillRect(0, 0, 1200, 900);
  const kind = Math.floor(r(0, 3));
  if (kind === 0) for (let i = 0; i < 9; i++) {          // lingkaran
    c.globalAlpha = r(0.25, 0.85); c.fillStyle = pick();
    c.beginPath(); c.arc(r(0, 1200), r(0, 900), r(60, 320), 0, Math.PI * 2); c.fill();
  } else if (kind === 1) for (let i = 0; i < 6; i++) {   // gelombang
    c.globalAlpha = r(0.3, 0.7); c.fillStyle = pick();
    const y = 180 + i * 120;
    c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(350, y + r(-220, 220), 800, y + r(-220, 220), 1200, y + r(-100, 100));
    c.lineTo(1200, 900); c.lineTo(0, 900); c.fill();
  } else for (let x = 0; x < 4; x++) for (let y = 0; y < 3; y++) { // ubin geometris
    c.globalAlpha = r(0.3, 0.95); c.fillStyle = pick();
    const X = x * 300, Y = y * 300;
    c.beginPath();
    if (Math.random() < 0.5) { c.moveTo(X, Y); c.arc(X, Y, 300, 0, Math.PI / 2); }
    else { c.moveTo(X + 300, Y); c.lineTo(X + 300, Y + 300); c.lineTo(X, Y + 300); }
    c.fill();
  }
  return new Promise(res => cv.toBlob(b => res(b!), 'image/png'));
}
