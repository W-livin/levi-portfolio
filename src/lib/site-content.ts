import { resolve } from 'node:path';
import { loadContent, type Content } from './content.ts';
import { normalizeBase } from './urls.ts';

let cached: Promise<Content> | undefined;

export function getSiteContent(): Promise<Content> {
  const options = {
    root: resolve(process.env.LEVI_S1_CONTENT ?? 'content'),
    base: normalizeBase(import.meta.env.BASE_URL),
  };
  if (import.meta.env.DEV) return loadContent(options);
  return cached ??= loadContent(options);
}
