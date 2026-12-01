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
  vite: {
    plugins: [{
      name: 'levi-dev-media-paths',
      configureServer(server) {
        server.middlewares.use((request, _response, next) => {
          // Astro strips the site base before routing dynamic media in dev.
          if (request.url?.startsWith('/media/')) {
            const [pathname] = request.url.split('?', 1);
            if (!pathname.endsWith('/')) {
              request.url = `${pathname}/${request.url.slice(pathname.length)}`;
            }
          }
          next();
        });
      },
    }],
  },
});
