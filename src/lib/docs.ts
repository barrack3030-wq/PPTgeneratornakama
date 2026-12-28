import DOMPurify from 'dompurify';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import PdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker&inline';
import mammoth from 'mammoth';

export async function extractDocument(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  let text = '';
  if (['txt', 'md', 'markdown'].includes(ext)) text = await file.text();
  else if (ext === 'docx') {
    const { value } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() }, { convertImage: mammoth.images.imgElement(async () => ({ src: '' })) });
    text = htmlToText(value);
  } else if (ext === 'pdf') {
    pdfjs.GlobalWorkerOptions.workerPort ??= new PdfWorker();
    const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
    const doc = await task.promise;
    const pages: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const items = (await (await doc.getPage(i)).getTextContent()).items as { str: string; hasEOL: boolean }[];
      pages.push(items.map(t => t.str + (t.hasEOL ? '\n' : '')).join(''));
    }
    await task.destroy();
    text = pages.join('\n\n');
  } else throw new Error('Format tidak didukung. Gunakan PDF, DOCX, TXT, atau Markdown.');
  text = text.replace(/\u0000/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!text) throw new Error('Tidak ada teks yang bisa diekstrak. Jika ini PDF hasil scan (gambar), salin teksnya secara manual.');
  return text;
}

// Heading dan daftar dipertahankan sebagai penanda Markdown agar struktur slide terbaca.
function htmlToText(html: string) {
  const body = new DOMParser().parseFromString(html, 'text/html').body;
  return [...body.querySelectorAll('h1,h2,h3,h4,p,li,tr')]
    .filter(el => !(el.tagName === 'P' && el.closest('li,tr')))
    .map(el => {
      const t = (el.tagName === 'TR' ? [...el.children].map(c => c.textContent?.trim()).join(' | ') : el.textContent ?? '').trim();
      if (!t) return '';
      const h = /^H(\d)$/.exec(el.tagName);
      return h ? `\n${'#'.repeat(+h[1])} ${t}` : el.tagName === 'LI' ? `- ${t}` : t;
    }).filter(Boolean).join('\n');
}

export async function sanitizeSvg(file: Blob): Promise<Blob> {
  DOMPurify.addHook('afterSanitizeAttributes', node => {
    for (const a of ['href', 'xlink:href']) { const v = node.getAttribute(a); if (v && !v.startsWith('#') && !v.startsWith('data:image/')) node.removeAttribute(a); }
  });
  let clean = DOMPurify.sanitize(await file.text(), { USE_PROFILES: { svg: true, svgFilters: true } });
  DOMPurify.removeAllHooks();
  clean = clean.replace(/@import[^;]*;/gi, '').replace(/url\(\s*['"]?(?!#|data:)[^)]*\)/gi, 'none');
  if (!clean.includes('<svg')) throw new Error('File SVG tidak valid atau seluruh isinya tidak aman.');
  if (!clean.includes('xmlns=')) clean = clean.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  return new Blob([clean], { type: 'image/svg+xml' });
}
