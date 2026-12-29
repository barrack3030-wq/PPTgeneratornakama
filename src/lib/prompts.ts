import type { Asset, Brand, Outputs, Project } from '../types';
import { LOGO_MODES, LOGO_POS } from './constants';
import { gradientStops, onHero } from './color';
import { buildOutline, placeAssets, presentationTitle, sourceText, type Placement, type Slide } from './outline';

export const GEMINI_NOTE = 'User-provided assets are included separately. Please inspect and use the attached images according to the Asset Manifest. Preserve the original identity of logos, people, products, and documented locations. Do not replace provided images with generic alternatives unless explicitly instructed.';

export const extOf = (b: Blob, name = '') => ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/svg+xml': 'svg' } as Record<string, string>)[b.type] ?? name.split('.').pop()?.toLowerCase() ?? 'bin';
/** Nama file di dalam paket; logo SVG juga disertakan sebagai PNG agar mudah dilampirkan. */
export const logoFile = (b: Brand) => (b.logoBlob ? (extOf(b.logoBlob) === 'svg' ? 'logo.png' : `logo.${extOf(b.logoBlob, b.logoName)}`) : '');
export const assetFile = (p: Placement, i: number) => `image_${String(i + 1).padStart(2, '0')}.${extOf(p.asset.blob, p.asset.fileName)}`;

const label = <T extends string>(list: readonly (readonly [T, string])[], k: T) => list.find(x => x[0] === k)![1];
export const hasLogo = (p: Project, b?: Brand) => !!b?.logoBlob && p.look.logo.mode !== 'none';

export function logoOnSlide(p: Project, b: Brand | undefined, s: Slide, total: number) {
  if (!hasLogo(p, b)) return null;
  const c = p.look.logo, hero = s.n === 1 || s.n === total;
  if (c.mode === 'cover' && s.n !== 1) return null;
  if (c.mode === 'coverClosing' && !hero) return null;
  let pos = c.pos;
  if (c.mode === 'footer' && !['bl', 'bc', 'br'].includes(pos)) pos = 'br';
  if (pos === 'cc' && !hero) pos = 'tr';
  if (c.mode === 'watermark') return { position: 'Center watermark', opacity: `${c.watermark}%`, width: `${Math.max(c.size, 30)}% of slide width`, layer: 'behind all content' };
  return { position: label(LOGO_POS, pos), opacity: `${c.opacity}%`, width: `${c.size}% of slide width`, margin_from_edge: `${c.margin}%`, padding: `${c.padding}%`, background: c.bg };
}

function paletteSpec(p: Project) {
  const { palette: c, gradient: g } = p.look;
  return {
    name: c.name, primary: c.primary, secondary: c.secondary, accent: c.accent, background: c.background, heading_text: c.heading, body_text: c.body,
    cover_and_closing_text: onHero(c, g),
    gradient: g.on ? { enabled: true, style: g.style, direction: g.dir, stops: gradientStops(c, g), apply_to: 'cover, closing, section dividers only' } : { enabled: false, note: 'Use solid colors only. No gradients.' },
  };
}

function structure(p: Project, brand: Brand | undefined, outline: Slide[], places: Placement[]) {
  const a = p.advanced;
  return {
    presentation: {
      title: presentationTitle(p), objective: `${p.purpose.type} untuk ${p.purpose.audience}`, type: p.purpose.type, audience: p.purpose.audience,
      language: p.purpose.language, tone: p.purpose.tone, aspect_ratio: p.purpose.ratio, total_slides: outline.length,
      brand: brand?.brandName || null,
      narrative_structure: ['Opening', 'Context', 'Core content', 'Implications / action', 'Closing'],
      storyline: outline.map(s => s.title),
    },
    design_system: {
      style: p.style, color_palette: paletteSpec(p),
      typography: { family: a.typography, title_style: a.titleStyle, minimum_body_size_pt: 18, minimum_title_size_pt: 28 },
      footer: brand ? `${brand.brandName}` : null, slide_number: 'bottom area, not overlapping the logo; hidden on cover',
    },
    slides: outline.map(s => ({
      slide_number: s.n, layout: s.layout, title: s.title, main_message: s.focus, supporting_points: [] as string[], data: [] as string[],
      source_material: s.source || null,
      background: s.n === 1 || s.n === outline.length ? (p.look.gradient.on ? 'gradient' : p.look.palette.primary) : p.look.palette.background,
      visual_elements: s.visuals, logo: logoOnSlide(p, brand, s, outline.length),
      visual_assets: places.map((x, i) => ({ x, i })).filter(({ x }) => x.slides.includes(s.n)).map(({ x, i }) => ({ asset_id: `ASSET_${String(i + 1).padStart(2, '0')}`, file: assetFile(x, i), usage: x.usage })),
      footer: s.n === 1 || !brand ? null : brand.brandName,
    })),
  };
}

/** Aturan bahasa agar teks slide tidak terdengar seperti tulisan AI. Proyek lama ikut memakai Formal Baku. */
function writingRules(p: Project) {
  if (p.advanced.writing === 'Bebas (bawaan AI)') return '';
  const id = p.purpose.language === 'Bahasa Indonesia';
  const rules = id ? [
    'Gunakan Bahasa Indonesia baku sesuai EYD: formal, lugas, dan tertata seperti laporan resmi yang ditulis manusia.',
    'Kalimat pendek dan konkret, maksimal 15 kata per poin.',
    'Judul slide berupa frasa jelas 3–7 kata, tanpa gaya slogan.',
    'Semua poin dalam satu slide memakai pola kalimat yang sejajar.',
    'Hindari kata dan pola klise: "di era digital", "tidak hanya... tetapi juga", "solusi inovatif", "sinergi", "transformasi", "mengoptimalkan", "memberdayakan", "holistik", "komprehensif", "revolusioner". Pengecualian: istilah yang memang ada di materi atau judul.',
    'Jangan memakai tanda seru, pertanyaan retoris, emoji, atau pujian berlebihan.',
    'Jangan menambah klaim yang tidak ada di materi.',
    'Sebelum menjawab, baca ulang seluruh teks slide sebagai editor bahasa dan perbaiki kalimat yang kaku atau berulang.',
  ] : [
    'Write formal, plain, well-structured language, like an official report written by a careful human editor.',
    'Keep points short and concrete (at most 15 words each), with parallel grammar within a slide.',
    'Use clear 3–7 word titles, not slogans.',
    'Avoid cliches, buzzwords, exclamation marks, rhetorical questions, emoji and inflated praise.',
    'Do not add claims that are not in the source material. Proofread every slide before answering.',
  ];
  return `\n## Language quality (mandatory)\n${rules.map(r => `- ${r}`).join('\n')}\n`;
}

function jsonPrompt(p: Project, brand: Brand | undefined, spec: ReturnType<typeof structure>) {
  const a = p.advanced, lang = p.purpose.language === 'Follow Source Language' ? 'the same language as the source material' : p.purpose.language;
  const logo = hasLogo(p, brand);
  return `# PPT JSON PROMPT — ${spec.presentation.title}

## Role
You are a senior presentation strategist and designer. Create a complete ${p.purpose.type} of exactly ${spec.presentation.total_slides} slides (${p.purpose.ratio}) for this audience: ${p.purpose.audience}.

## Output rules
1. Return ONE valid JSON object inside a single \`\`\`json code block. No explanation before or after it.
2. Follow exactly the structure of SPECIFICATION below. Do not add undefined properties. Keep types consistent.
3. Every slide must have content: fill "supporting_points" (max ${a.bullets} per slide) and "data" (empty array if none).
4. Rewrite "main_message" into the actual on-slide message. You may sharpen titles; keep the slide order.
5. Write all slide text in ${lang}.
6. "source_material" is reference input: condense it, never copy long paragraphs onto slides. In your answer set "source_material" to null to keep it short.
7. Send the complete JSON; never shorten it with "..." or comments.

## Content rules
- One main message per slide. No long paragraphs. Never use tiny text.
- Use storytelling with logical transitions; do not repeat content.
- Vary layouts according to content; never reuse one template for every slide.
- Use data accurately. NEVER invent statistics, names, dates, or sources. Mark missing information as "[Data belum tersedia]".
- Use only relevant visuals; do not force every element onto each slide.
${writingRules(p)}
## Preferences
- Tone: ${p.purpose.tone}; formality: ${a.formality}
- Content detail: ${a.detail}; text density: ${a.density}; visual complexity: ${a.complexity}
- Typography: ${a.typography}; title style: ${a.titleStyle}
- Source references: ${a.sources}
- Design style: ${p.style}
${a.cover ? `- Cover instructions: ${a.cover}\n` : ''}${a.closing ? `- Closing instructions: ${a.closing}\n` : ''}${a.special ? `- Special instructions: ${a.special}\n` : ''}${brand?.identityNotes ? `- Brand identity notes: ${brand.identityNotes}\n` : ''}
## Logo and safe zone
${logo ? `- Use ONLY the attached file "${logoFile(brand!)}" as the logo (mode: ${label(LOGO_MODES, p.look.logo.mode)}). Never redraw, recreate, recolor, crop, stretch or distort it. Keep its aspect ratio.
- Reserve a safe zone around the logo (its size plus ${p.look.logo.margin}% margin). Titles, text, tables, diagrams and key image areas must never overlap it.` : '- Do not add any logo, and do not invent one.'}

## Attached assets
${GEMINI_NOTE}

## SPECIFICATION
${JSON.stringify(spec, null, 2)}
`;
}

function visualPrompts(p: Project, brand: Brand | undefined, outline: Slide[], places: Placement[]) {
  const c = p.look.palette, g = p.look.gradient, total = outline.length;
  const dark = /Dark|Cinematic|Futuristic/.test(p.style);
  const light = dark ? 'low-key directional light with soft rim highlights' : 'soft diffused natural light, gentle shadows';
  const mood = ({ Persuasive: 'confident and energetic', Inspirational: 'uplifting and hopeful', Educational: 'clear and welcoming', Academic: 'calm and rigorous', Executive: 'restrained and authoritative', Storytelling: 'warm and narrative' } as Record<string, string>)[p.purpose.tone] ?? 'polished and trustworthy';
  const compo: Record<string, string> = {
    'Title Slide': 'full-bleed hero; title block on the left two thirds, generous negative space', 'Closing Slide': 'centered, calm composition with one clear call to action',
    'Two Column Layout': 'text column 45%, visual column 55%, aligned to a 12-column grid', 'Image Focused Layout': 'image occupies 60–70% of the frame, short text panel beside it',
    'Data Visualization': 'one dominant chart or table with a single highlighted takeaway', 'Timeline': 'horizontal timeline with evenly spaced milestones',
    'Process Diagram': 'left-to-right flow of numbered steps with thin connectors', 'Comparison': 'two or three equal columns with matching row order',
    'Highlight Statement': 'one large statement, small supporting line, abundant whitespace', 'Quote Slide': 'large typographic quote; quote only words found in the source material',
  };
  const vertical = p.purpose.ratio === 'Portrait';
  const head = `# SLIDE VISUAL PROMPTS — ${presentationTitle(p)}

## Global visual system (apply to every slide)
- Style: ${p.style}; aspect ratio ${p.purpose.ratio}${vertical ? ' (stack columns vertically)' : ''}
- Colors: primary ${c.primary}, secondary ${c.secondary}, accent ${c.accent} (use sparingly), background ${c.background}, headings ${c.heading}, body ${c.body}
- Gradient: ${g.on ? `${g.style}, ${g.dir}, from ${gradientStops(c, g)[0]} to ${gradientStops(c, g)[1]} on cover/closing only; keep text readable` : 'none — solid colors only'}
- Keep one consistent photographic treatment, icon family, corner radius and grid across all slides.
- Do not repeat the same image without a reason. Do not generate, imitate or alter any logo.
- ${GEMINI_NOTE}
`;
  const slides = outline.map(s => {
    const mine = places.map((x, i) => ({ x, i })).filter(({ x }) => x.slides.includes(s.n));
    const lg = logoOnSlide(p, brand, s, total);
    const photo = s.visuals.some(v => /Photography|3D|Architecture|Infrastructure|City|Map|Mockup/.test(v));
    const hero = s.n === 1 || s.n === total;
    return `## Slide ${s.n}/${total} — ${s.title}
- Subject: ${mine.length ? `the attached image(s) listed below, supporting "${s.title}"` : `${s.visuals.join(' + ') || 'clean typography'} that explains "${s.title}"`}
- Relationship to content: ${s.source ? `illustrate this material: "${s.source.replace(/\s+/g, ' ').slice(0, 280)}${s.source.length > 280 ? '…' : ''}"` : s.focus}
- Layout: ${s.layout} — ${compo[s.layout] ?? 'balanced grid layout'}
- Camera: ${photo || mine.length ? (hero ? 'wide establishing shot, eye level, 24–35mm' : 'eye level, 35–50mm, natural perspective') : 'not applicable (flat graphic)'}
- Lighting: ${photo || mine.length ? light : 'flat, even'}
- Color: ${hero ? `${g.on ? 'brand gradient' : c.primary} background, text ${onHero(c, g)}, accent ${c.accent}` : `${c.background} background, ${c.primary} shapes, ${c.accent} for one highlight only`}
- Mood: ${mood}
- User images: ${mine.length ? mine.map(({ x, i }) => `\n  - ASSET_${String(i + 1).padStart(2, '0')} (${assetFile(x, i)}) as ${x.usage}: ${x.asset.description || x.asset.name}. Keep its real content; only crop or color-balance.`).join('') : 'none'}
- Logo: ${lg ? `use attached ${logoFile(brand!)}, ${lg.position}, ${lg.width}, opacity ${lg.opacity}; keep its safe zone clear` : 'no logo on this slide'}
`;
  });
  return head + '\n' + slides.join('\n');
}

function manifest(p: Project, brand: Brand | undefined, places: Placement[]) {
  let out = `# ASSET MANIFEST — ${presentationTitle(p)}\n\n`;
  if (hasLogo(p, brand)) out += `LOGO\nFilename: ${logoFile(brand!)}\nOriginal name: ${brand!.logoName}\nDescription: Logo resmi ${brand!.brandName}. Jangan diubah atau dibuat ulang.\nUsage: ${label(LOGO_MODES, p.look.logo.mode)}.\n\n`;
  out += places.map((x, i) => `ASSET_${String(i + 1).padStart(2, '0')}
Filename: ${assetFile(x, i)}
Original name: ${x.asset.fileName}
Name: ${x.asset.name}
Description: ${x.asset.description || '(belum diisi)'}
Category: ${x.asset.category}
${x.asset.note ? `Notes: ${x.asset.note}\n` : ''}Assigned To: ${x.slides.length ? x.slides.map(s => `Slide ${s}`).join(', ') : 'Unassigned (reference only)'}
Assignment: ${{ manual: 'Manual', auto: 'Auto (keyword match)', reference: 'Reference' }[x.how]}
Usage: ${x.usage}.
`).join('\n');
  if (!places.length && !hasLogo(p, brand)) out += 'Tidak ada aset. Tidak ada file yang perlu dilampirkan.\n';
  return out;
}

export function generate(p: Project, brand: Brand | undefined, assets: Asset[]): Outputs {
  const outline = buildOutline(p), places = placeAssets(p, assets, outline);
  const spec = structure(p, brand, outline, places);
  const json = jsonPrompt(p, brand, spec), visual = visualPrompts(p, brand, outline, places), man = manifest(p, brand, places);
  return { json, visual, manifest: man, structure: JSON.stringify(spec, null, 2), full: fullPrompt(json, visual, man), generatedAt: Date.now(), edited: false };
}
export const fullPrompt = (json: string, visual: string, man: string) =>
  `${json}\n---\n\nUse the following visual direction when filling the specification (the output is still the single JSON object).\n\n${visual}\n---\n\n${man}`;
/** Versi siap tempel ke Gemini Canvas: minta slide deck, bukan JSON. Diturunkan dari hasil (termasuk editan). */
export function slidePrompt(o: Pick<Outputs, 'json' | 'visual' | 'manifest'>) {
  const rules = `## Output rules
1. Create the actual presentation as a slide deck in Canvas. Do NOT answer with JSON, code, or a text outline.
2. Build exactly the slides listed in SPECIFICATION, in that order, with its colors, layouts and logo placement.
3. Write the on-slide text yourself from "title", "main_message" and "source_material"; do not show field names on slides.
4. Write all slide text in ${/Write all slide text in (.*)\.$/m.exec(o.json)?.[1] ?? 'the language named in SPECIFICATION'}.

`;
  const body = o.json.replace(/^# PPT JSON PROMPT/, '# BUATKAN SLIDE PRESENTASI').replace(/## Output rules[\s\S]*?(?=## Content rules)/, () => rules);
  return `Buatkan presentasi (slide deck) di Canvas.\n\n${body}\n---\n\n${o.visual}\n---\n\n${o.manifest}`;
}
export const hasContent = (p: Project) => (p.content.mode === 'topic' ? !!p.content.topic.trim() : !!sourceText(p));
