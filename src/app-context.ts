import { createContext, useContext } from 'react';
import type { Asset, Brand, Project } from './types';

export type View = { name: 'home' } | { name: 'brands'; id?: string } | { name: 'assets' } | { name: 'wizard'; id: string } | { name: 'result'; id: string } | { name: 'settings' };
export type SaveState = '' | 'saving' | 'saved' | 'failed';
export type App = {
  brands: Brand[]; assets: Asset[]; projects: Project[]; activeBrand: string;
  go: (v: View) => void;
  saveBrand: (b: Brand) => void; saveAsset: (a: Asset) => void; saveProject: (p: Project) => void;
  remove: (s: 'brands' | 'assets' | 'projects', id: string) => Promise<void>;
  setActiveBrand: (id: string) => void;
  createProject: () => void;
  reload: () => Promise<void>;
  toast: (msg: string, error?: boolean) => void;
  confirm: (msg: string, action?: string) => Promise<boolean>;
};
export const Ctx = createContext<App>(null!);
export const useApp = () => useContext(Ctx);
