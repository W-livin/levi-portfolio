import { readFile } from 'node:fs/promises';
import type { APIRoute, GetStaticPaths } from 'astro';
import type { PublishedMedia } from '../../lib/content.ts';
import { getSiteContent } from '../../lib/site-content.ts';

export const getStaticPaths = (async () => {
  const { media } = await getSiteContent();
  return media.map((asset) => ({
    params: { path: asset.path.slice('/media/'.length).split('/').map(decodeURIComponent).join('/') },
    props: { asset },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ asset: PublishedMedia }> = async ({ props: { asset } }) => {
  const bytes = await readFile(asset.file);
  return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': asset.type } });
};
