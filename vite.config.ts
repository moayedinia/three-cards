import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// A relative base lets the built page work from any folder, such as a GitHub Pages project site.
export default defineConfig({ base: './', plugins: [react()] });
