export type Palette = { id: string; name: string; primary: string; secondary: string; accent: string; background: string; heading: string; body: string };
export type Gradient = { on: boolean; style: 'subtle' | 'premium' | 'bold' | 'dark'; dir: 'horizontal' | 'vertical' | 'diagonal' | 'radial' };
export type LogoMode = 'none' | 'cover' | 'all' | 'coverClosing' | 'footer' | 'watermark';
export type LogoPos = 'tl' | 'tc' | 'tr' | 'bl' | 'bc' | 'br' | 'cc';
export type LogoCfg = { mode: LogoMode; pos: LogoPos; size: number; margin: number; opacity: number; watermark: number; bg: 'transparent' | 'white' | 'auto'; padding: number };
export type Look = { palette: Palette; gradient: Gradient; logo: LogoCfg };
export type Extracted = { dominant: string; primary: string; secondary: string; accent: string; neutral: string; background: string; text: string };
export type Brand = Look & { id: string; profileName: string; brandName: string; identityNotes: string; logoBlob?: Blob; logoName?: string; extracted?: Extracted; updatedAt: number };
export type Asset = { id: string; blob: Blob; fileName: string; name: string; description: string; category: string; note: string; createdAt: number; generated?: boolean };
export type Assignment = { mode: 'auto' | 'manual' | 'unassigned'; slides: number[]; usage: string };
export type Content = { mode: 'topic' | 'write' | 'upload'; topic: string; text: string; docName: string; docSize: number; docText: string };
export type Purpose = { type: string; audience: string; language: string; slides: number; ratio: '16:9' | '4:3' | 'Portrait'; tone: string };
export type Advanced = { detail: string; density: string; bullets: number; typography: string; titleStyle: string; formality: string; complexity: string; sources: string; special: string; cover: string; closing: string; writing?: string };
export type Outputs = { json: string; visual: string; manifest: string; structure: string; full: string; generatedAt: number; edited: boolean };
export type Project = {
  id: string; name: string; step: number; createdAt: number; updatedAt: number;
  content: Content; purpose: Purpose; style: string; visuals: string[];
  brandId: string; // '' = tanpa branding
  look: Look; advanced: Advanced; assignments: Record<string, Assignment>;
  answer?: string; // jawaban JSON dari AI yang ditempel pengguna
  outputs?: Outputs; history: { at: number; full: string }[];
};
