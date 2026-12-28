import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Hasil build = satu file dist/index.html yang bisa di-host di mana saja.
export default defineConfig({ base: './', plugins: [react(), tailwindcss(), viteSingleFile()] });
