import { svelte } from '@sveltejs/vite-plugin-svelte';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { mistralDevProxy } from './dev-proxy.ts';

/** Im fertigen Build darf die Seite nur mit sich selbst und Mistral sprechen. */
const contentSecurityPolicy: Plugin = {
  name: 'visbed-csp',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace(
      '<meta charset="UTF-8" />',
      `<meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://api.mistral.ai https://api.eu.mistral.ai" />`,
    ),
};

export default defineConfig({
  // Relative Pfade, damit der Build in jedem Unterordner und später in einer App-Hülle läuft.
  base: './',
  plugins: [svelte(), mistralDevProxy(), contentSecurityPolicy],
  test: { include: ['tests/**/*.test.ts'] },
});
