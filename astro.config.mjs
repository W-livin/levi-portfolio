import { defineConfig } from 'astro/config';
import { normalizeBase } from './src/lib/urls.ts';

export default defineConfig({
  output: 'static',
  build: { format: 'directory' },
  base: normalizeBase(process.env.LEVI_SITE_BASE),
  site: process.env.LEVI_SITE_URL || undefined,
  outDir: process.env.LEVI_S1_OUTPUT || './dist',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
});
