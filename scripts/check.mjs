import { resolve } from 'node:path';
import { loadContent } from '../src/lib/content.ts';
import { standalonePaths } from '../src/lib/standalone.ts';
import { normalizeBase } from '../src/lib/urls.ts';

const content = await loadContent({
  root: resolve('content'),
  base: normalizeBase(process.env.LEVI_SITE_BASE),
  standalonePaths: standalonePaths(process.env),
});
console.log(`Content checked: ${content.pages.length} published pages, ${content.media.length} published media files.`);
