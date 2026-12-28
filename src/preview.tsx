import type { Brand, Look, LogoPos, Project } from './types';
import { heroBackground, onHero } from './lib/color';
import { useUrl } from './ui';

type Kind = 'cover' | 'content' | 'data' | 'closing';
const NAMES: Record<Kind, string> = { cover: 'Cover Slide', content: 'Content Slide', data: 'Data Slide', closing: 'Closing Slide' };

function Logo({ look, kind, url }: { look: Look; kind: Kind; url: string }) {
  const c = look.logo, hero = kind === 'cover' || kind === 'closing';
  if (!url || c.mode === 'none' || (c.mode === 'cover' && kind !== 'cover') || (c.mode === 'coverClosing' && !hero)) return null;
  if (c.mode === 'watermark')
    return <img alt="" data-logo src={url} style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: `${Math.max(c.size, 30)}%`, maxHeight: '70%', objectFit: 'contain', opacity: c.watermark / 100, pointerEvents: 'none' }} />;
  let pos: LogoPos = c.pos;
  if (c.mode === 'footer' && !pos.startsWith('b')) pos = 'br';
  if (pos === 'cc' && !hero) pos = 'tr';
  const m = `${c.margin}cqw`;
  const at = pos === 'cc' ? { left: '50%', top: '6cqw', transform: 'translateX(-50%)' }
    : { [pos[0] === 't' ? 'top' : 'bottom']: m, ...(pos[1] === 'l' ? { left: m } : pos[1] === 'r' ? { right: m } : { left: '50%', transform: 'translateX(-50%)' }) };
  const white = c.bg === 'white' || (c.bg === 'auto' && hero);
  return <img alt="logo" data-logo src={url} style={{ position: 'absolute', ...at, width: `${c.size}cqw`, maxHeight: '22%', objectFit: 'contain', opacity: c.opacity / 100, padding: `${c.padding}cqw`, background: white ? '#fff' : 'transparent', borderRadius: '1cqw' }} />;
}

export function SlidePreview({ look, kind, logoUrl, ratio, title, brandName }: { look: Look; kind: Kind; logoUrl: string; ratio: string; title: string; brandName: string }) {
  const p = look.palette, hero = kind === 'cover' || kind === 'closing', fg = onHero(p, look.gradient);
  const aspect = ratio === '4:3' ? '4/3' : ratio === 'Portrait' ? '3/4' : '16/9';
  const bar = (w: string, color = p.body, o = 0.35) => <div style={{ width: w, height: '1.6cqw', borderRadius: '1cqw', background: color, opacity: o }} />;
  return (
    <figure className="m-0">
      <div data-slide={kind} style={{ containerType: 'inline-size', aspectRatio: aspect, background: hero ? heroBackground(p, look.gradient) : p.background }} className="relative overflow-hidden rounded-lg border border-stone-200">
        {hero ? (
          <div style={{ position: 'absolute', inset: '0 8cqw', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: kind === 'closing' ? 'center' : 'flex-start', textAlign: kind === 'closing' ? 'center' : 'left', gap: '2.5cqw', color: fg }}>
            <div style={{ width: '12cqw', height: '.9cqw', background: p.accent }} />
            <div style={{ fontSize: '7cqw', fontWeight: 700, lineHeight: 1.1 }} className="line-clamp-3">{kind === 'cover' ? title || 'Judul Presentasi' : 'Terima Kasih'}</div>
            <div style={{ fontSize: '3.2cqw', opacity: 0.85 }}>{kind === 'cover' ? brandName || 'Subjudul presentasi' : 'Mari lanjutkan percakapan'}</div>
          </div>
        ) : (
          <div style={{ position: 'absolute', inset: '14cqw 7cqw 8cqw', display: 'flex', flexDirection: 'column', gap: '3cqw' }}>
            <div style={{ fontSize: '5cqw', fontWeight: 700, color: p.heading, lineHeight: 1.1 }}>{kind === 'content' ? 'Strategi Utama' : 'Ringkasan Kinerja'}</div>
            <div style={{ width: '10cqw', height: '.8cqw', background: p.accent }} />
            {kind === 'content' ? (
              <div style={{ display: 'flex', gap: '5cqw', flex: 1 }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2.5cqw', color: p.body, fontSize: '3cqw' }}>
                  {['Poin pendukung pertama', 'Poin pendukung kedua', 'Poin pendukung ketiga'].map(t => <div key={t}><span style={{ color: p.accent }}>● </span>{t}</div>)}
                </div>
                <div style={{ flex: 1, borderRadius: '2cqw', background: p.secondary, opacity: 0.22 }} />
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3cqw', flex: 1, minHeight: 0 }}>
                {[45, 62, 55, 80, 96].map((h, i) => <div key={i} style={{ flex: 1, height: `${h}%`, background: i === 4 ? p.accent : i % 2 ? p.secondary : p.primary, borderRadius: '1cqw 1cqw 0 0' }} />)}
              </div>
            )}
            {kind === 'data' && <div style={{ fontSize: '2.4cqw', color: p.body }}>Contoh tampilan, bukan data Anda</div>}
            {kind === 'content' && bar('60%')}
          </div>
        )}
        <Logo look={look} kind={kind} url={logoUrl} />
      </div>
      <figcaption className="hint mt-1">{NAMES[kind]}</figcaption>
    </figure>
  );
}

export function Preview({ look, brand, project }: { look: Look; brand?: Brand; project?: Project }) {
  const url = useUrl(brand?.logoBlob);
  return (
    <div className="grid grid-cols-2 gap-3" aria-label="Live preview">
      {(['cover', 'content', 'data', 'closing'] as Kind[]).map(k => (
        <SlidePreview key={k} kind={k} look={look} logoUrl={url} ratio={project?.purpose.ratio ?? '16:9'} title={project ? project.content.topic : ''} brandName={brand?.brandName ?? ''} />
      ))}
    </div>
  );
}
