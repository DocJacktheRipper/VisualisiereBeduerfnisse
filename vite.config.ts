import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative Pfade, damit der Build in jedem Unterordner und später in einer App-Hülle läuft.
  base: './',
  plugins: [svelte()],
  test: { include: ['tests/**/*.test.ts'] },
});
