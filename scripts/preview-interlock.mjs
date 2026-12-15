import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeBase } from '../src/lib/urls.ts';

const project = fileURLToPath(new URL('../', import.meta.url));
const root = join(project, 'content');
const draft = join(root, '_drafts', 'interlock');
const base = normalizeBase(process.env.LEVI_SITE_BASE);
const cache = join(project, '.astro');
const publicArchive = join(root, 'projects', 'interlock');
const draftArchive = join(draft, 'projects', 'interlock');
const demo = process.env.LEVI_INTERLOCK_DEMO_DIR ?? join(draft, 'demo');
const hasPublicArchive = existsSync(join(publicArchive, 'index.yaml'));

if ((!hasPublicArchive && !existsSync(join(draftArchive, 'index.yaml'))) || !existsSync(join(demo, 'index.html'))) {
  throw new Error('本地预览需要《序间》档案与普通网页试玩包。试玩包目录可通过 LEVI_INTERLOCK_DEMO_DIR 提供。');
}

mkdirSync(cache, { recursive: true });
const content = mkdtempSync(join(tmpdir(), 'levi-interlock-'));
const scratch = mkdtempSync(join(cache, 's1-output-interlock-'));
const output = join(scratch, 'site');
try {
  for (const collection of ['projects', 'research', 'knowledge', 'about']) {
    const source = join(root, collection);
    // The isolated preview has no release bundles for other playable projects.
    if (existsSync(source)) cpSync(source, join(content, collection), {
      recursive: true,
      filter: (path) => path !== join(root, 'projects', 'clock-out'),
    });
  }
  if (!hasPublicArchive) cpSync(draftArchive, join(content, 'projects', 'interlock'), { recursive: true });

  const build = spawnSync(process.execPath, ['scripts/build.mjs', '--verify-s1', content, output, base], {
    cwd: project,
    env: { ...process.env, LEVI_INTERLOCK_DEMO_DIR: demo },
    stdio: 'inherit',
  });
  if (build.error) throw build.error;
  if (build.status !== 0) throw new Error('《序间》本地预览构建失败。');

  const { preview } = await import('astro');
  const server = await preview({ root: project, outDir: output, base, server: { host: '127.0.0.1', port: 4325 } });
  const stop = () => { void server.stop(); };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  console.log(`《序间》项目预览 http://127.0.0.1:${server.port}${base}projects/interlock/`);
  await server.closed();
} finally {
  rmSync(scratch, { recursive: true, force: true });
  rmSync(content, { recursive: true, force: true });
}
