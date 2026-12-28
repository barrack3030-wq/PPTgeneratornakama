import type { Advanced, Gradient, LogoCfg, Palette, Project } from '../types';

const P = (id: string, name: string, primary: string, secondary: string, accent: string, background: string, heading: string, body: string): Palette =>
  ({ id, name, primary, secondary, accent, background, heading, body });

export const PALETTES: Palette[] = [
  P('emerald', 'Emerald & Champagne', '#0F5C46', '#1F7A5E', '#C9A86A', '#FBF9F4', '#0B3D2F', '#33403B'),
  P('navy', 'Midnight Navy & Gold', '#14213D', '#27406B', '#C9A227', '#FAF9F6', '#14213D', '#333A48'),
  P('platinum', 'Black & Platinum', '#111111', '#3A3A3C', '#A8A9AD', '#F7F7F7', '#111111', '#3A3A3C'),
  P('burgundy', 'Burgundy & Ivory', '#6D1A36', '#8E3B54', '#B08D57', '#FBF7EF', '#4F1127', '#43363A'),
  P('forest', 'Forest Green & Gold', '#1E4D2B', '#3B6E47', '#C49A3A', '#FAFAF5', '#173A21', '#343D35'),
  P('royal', 'Royal Blue & Silver', '#1D4ED8', '#1E3A8A', '#9CA3AF', '#F9FAFB', '#1E3A8A', '#374151'),
  P('teal', 'Teal & Silver', '#0F6E73', '#14919B', '#A7B0B8', '#F8FAFA', '#0A4C50', '#35454A'),
  P('copper', 'Charcoal & Copper', '#2B2D2F', '#4A4D50', '#B87333', '#FAF8F6', '#232425', '#404244'),
  P('purple', 'Royal Purple & Champagne', '#4C1D95', '#6D3BBF', '#CBB079', '#FBF9FD', '#3B1575', '#3F3A4A'),
  P('white', 'Minimalist White', '#27272A', '#71717A', '#2563EB', '#FFFFFF', '#18181B', '#3F3F46'),
  P('corporate', 'Modern Corporate', '#0B5394', '#1C7ED6', '#F08C00', '#FFFFFF', '#0A3D6B', '#343A40'),
  P('executive', 'Dark Executive', '#1F2937', '#374151', '#D4AF37', '#111827', '#F9FAFB', '#D1D5DB'),
  P('arctic', 'Arctic Blue', '#1B4965', '#5FA8D3', '#62B6CB', '#F4F9FC', '#14374D', '#344955'),
  P('sandstone', 'Sandstone & Olive', '#6B705C', '#A5A58D', '#CB997E', '#F9F5EE', '#3F4238', '#4A4B42'),
  P('obsidian', 'Obsidian & Bronze', '#16161A', '#2E2E36', '#CD7F32', '#0F0F12', '#F5EBDD', '#CFC8BE'),
  P('pearl', 'Pearl & Sage', '#5E7D6A', '#8FA998', '#B8A07E', '#F7F6F1', '#2F4438', '#45514A'),
];

export const DEFAULT_GRADIENT: Gradient = { on: false, style: 'subtle', dir: 'diagonal' };
export const DEFAULT_LOGO: LogoCfg = { mode: 'all', pos: 'tr', size: 12, margin: 4, opacity: 100, watermark: 8, bg: 'auto', padding: 1 };
export const DEFAULT_ADVANCED: Advanced = {
  detail: 'Seimbang', density: 'Sedang', bullets: 4, typography: 'Sans-serif modern', titleStyle: 'Pernyataan pesan utama',
  formality: 'Formal', complexity: 'Sedang', sources: 'Cantumkan hanya sumber yang ada di materi', special: '', cover: '', closing: '', writing: 'Formal Baku',
};

export const TYPES = ['Business Presentation', 'Company Profile', 'Annual Report', 'Business Proposal', 'Pitch Deck', 'Academic Presentation', 'Training Materials', 'Seminar', 'Educational Presentation', 'Project Presentation', 'Strategic Planning', 'Financial Report', 'Product Presentation', 'Islamic Organization Presentation'];
export const AUDIENCES = ['Directors', 'Management', 'Investors', 'Business Partners', 'Customers', 'Employees', 'General Public', 'Students', 'Government', 'Professional Audience'];
export const LANGUAGES = ['Bahasa Indonesia', 'English', 'Spanish', 'Arabic', 'Follow Source Language'];
export const SLIDE_COUNTS = [5, 8, 10, 12, 15, 20];
export const RATIOS = [['16:9', '16:9 Widescreen'], ['4:3', '4:3 Standard'], ['Portrait', 'Portrait']] as const;
export const TONES = ['Formal', 'Professional', 'Persuasive', 'Educational', 'Storytelling', 'Academic', 'Inspirational', 'Executive', 'Conversational Professional'];
export const STYLES = ['Modern Corporate', 'Minimalist Premium', 'Executive Luxury', 'Editorial', 'Futuristic', 'Technology', 'Academic', 'Islamic Modern', 'Creative', 'Elegant Business', 'Infographic', 'Dark Professional', 'Clean White', 'Cinematic Presentation', 'Natural & Organic', 'Swiss Minimalist'];
export const VISUALS = ['Realistic Photography', 'Illustration', 'Icons', 'Diagram', 'Infographic', 'Data Chart', 'Timeline', 'Table', 'Flowchart', 'Mockup', 'Map', 'Quote', 'Geometric Shapes', '3D Visual', '3D Architecture', 'Infrastructure', 'Topographic Map', 'City Visualization', 'Process Visualization', 'Exploded View', 'Technical Diagram'];
export const CATEGORIES = ['Office', 'Employee', 'Product', 'Activity', 'Documentation', 'Background', 'Illustration', 'Others'];
export const USAGES = ['Main Visual', 'Background', 'Supporting Illustration', 'Product Image', 'Company Documentation', 'Data Reference', 'Closing Visual'];
export const LOGO_MODES = [['none', 'No Logo'], ['cover', 'Cover Only'], ['all', 'All Slides'], ['coverClosing', 'Cover & Closing'], ['footer', 'Footer on Every Slide'], ['watermark', 'Watermark']] as const;
export const LOGO_POS = [['tl', 'Top Left'], ['tc', 'Top Center'], ['tr', 'Top Right'], ['bl', 'Bottom Left'], ['bc', 'Bottom Center'], ['br', 'Bottom Right'], ['cc', 'Cover Center']] as const;
export const SIZES = [['Extra Small', 6], ['Small', 9], ['Medium', 12], ['Large', 18]] as const;

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function newProject(): Project {
  const now = Date.now();
  return {
    id: uid(), name: 'Presentasi tanpa judul', step: 0, createdAt: now, updatedAt: now,
    content: { mode: 'topic', topic: '', text: '', docName: '', docSize: 0, docText: '' },
    purpose: { type: 'Business Presentation', audience: 'Management', language: 'Bahasa Indonesia', slides: 10, ratio: '16:9', tone: 'Professional' },
    style: 'Modern Corporate', visuals: ['Realistic Photography', 'Icons', 'Diagram', 'Data Chart'], brandId: '',
    look: { palette: { ...PALETTES[1] }, gradient: { ...DEFAULT_GRADIENT }, logo: { ...DEFAULT_LOGO } },
    advanced: { ...DEFAULT_ADVANCED }, assignments: {}, history: [],
  };
}
