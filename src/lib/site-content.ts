import { resolve } from 'node:path';
import { loadContent, type Content } from './content.ts';
import { standalonePaths, tidalDemo } from './standalone.ts';
import { normalizeBase, withBase } from './urls.ts';

let cached: Promise<Content> | undefined;

export function getSiteContent(): Promise<Content> {
  const options = {
    root: resolve(process.env.LEVI_S1_CONTENT ?? 'content'),
    base: normalizeBase(import.meta.env.BASE_URL),
    standalonePaths: standalonePaths(process.env.LEVI_INTERLOCK_DEMO_DIR),
  };
  if (import.meta.env.DEV) return loadContent(options);
  return cached ??= loadContent(options).then((content) => {
    if (process.env.LEVI_INCLUDE_TIDAL === '1') {
      const page = content.pages.find((item) => item.path === tidalDemo.project);
      if (page?.kind === 'archive' && 'projectStatus' in page.metadata) {
        (page.metadata.links ??= []).unshift({
          label: tidalDemo.label, kind: 'demo', placement: 'overview',
          url: withBase(tidalDemo.path, options.base),
        });
      }
    }
    return content;
  });
}
