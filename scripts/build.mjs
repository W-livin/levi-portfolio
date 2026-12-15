import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, createReadStream, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../src/lib/content.ts';
import { clockOutDemo, interlockDemoPath, standalonePaths, tidalDemo, tidalVideo } from '../src/lib/standalone.ts';
import { normalizeBase, withBase } from '../src/lib/urls.ts';
import { clockOutFiles } from './clock-out.mjs';

const projectDir = fileURLToPath(new URL('../', import.meta.url));
const cli = process.argv.slice(2);
const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' };
delete env.LEVI_S1_CONTENT;
delete env.LEVI_S1_OUTPUT;
let outDir = join(projectDir, 'dist');

function isWithin(parent, child) {
  const subpath = relative(parent, child);
  return subpath !== '' && subpath !== '..' && !subpath.startsWith(`..${sep}`) && !isAbsolute(subpath);
}

if (cli.length) {
  const [command, contentArg, outputArg, baseArg] = cli;
  if (cli.length !== 4 || command !== '--verify-s1' || !isAbsolute(contentArg) || !isAbsolute(outputArg)) {
    throw new Error('Usage: node scripts/build.mjs --verify-s1 <absolute content directory> <absolute output directory> <base>');
  }

  const temporaryRoot = realpathSync(tmpdir());
  const contentDir = realpathSync(contentArg);
  outDir = existsSync(outputArg)
    ? realpathSync(outputArg)
    : resolve(realpathSync(dirname(outputArg)), relative(dirname(outputArg), outputArg));
  const astroCache = realpathSync(join(projectDir, '.astro'));
  const [runFolder, ...outputParts] = relative(astroCache, outDir).split(sep);
  if (!isWithin(temporaryRoot, contentDir) || isWithin(projectDir, contentDir)) {
    throw new Error('Verification content must be outside the project in the system temporary folder.');
  }
  if (!isWithin(projectDir, astroCache) || !isWithin(astroCache, outDir) || !runFolder.startsWith('s1-output-') || !outputParts.length) {
    throw new Error('Verification builds must write into an ignored .astro/s1-output-* directory.');
  }

  env.LEVI_S1_CONTENT = contentDir;
  env.LEVI_S1_OUTPUT = outDir;
  env.LEVI_SITE_BASE = normalizeBase(baseArg);
  env.LEVI_SITE_URL = 'https://portfolio.example.test';
}

function runPackageBin(name, args) {
  const packageDir = join(projectDir, 'node_modules', name);
  const { bin } = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8'));
  const executable = typeof bin === 'string' ? bin : bin[name];
  const result = spawnSync(process.execPath, [resolve(packageDir, executable), ...args], {
    cwd: projectDir,
    env,
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.signal) throw new Error(`${name} stopped on signal ${result.signal}`);
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const base = normalizeBase(env.LEVI_SITE_BASE);
const demoDirectory = env.LEVI_INTERLOCK_DEMO_DIR;
const content = await loadContent({
  root: env.LEVI_S1_CONTENT ?? join(projectDir, 'content'),
  base,
  standalonePaths: standalonePaths(env),
});
const demoLinked = content.pages.some((page) => page.kind === 'archive' && page.metadata.links?.some(
  ({ kind, url }) => kind === 'demo' && url === withBase(interlockDemoPath, base),
));
if (demoDirectory && !demoLinked) {
  throw new Error('The Interlock demo package must have a published project demo link.');
}
let demoAssets = [];
if (demoLinked) {
  const entry = join(demoDirectory, 'index.html');
  const assets = join(demoDirectory, 'assets');
  const notices = join(demoDirectory, 'third-party-notices.txt');
  if (!lstatSync(entry).isFile() || !lstatSync(assets).isDirectory() || !lstatSync(notices).isFile()) {
    throw new Error('The Interlock demo requires index.html, assets, and third-party-notices.txt.');
  }
  demoAssets = readdirSync(assets, { withFileTypes: true });
  if (demoAssets.some((asset) => !asset.isFile() || !/^[\w-]+\.(?:js|css|webp)$/i.test(asset.name))) {
    throw new Error('Unexpected files in the Interlock demo assets directory.');
  }
  const references = [...readFileSync(entry, 'utf8').matchAll(/(?:src|href)="\.\/assets\/([\w.-]+)"/g)];
  if (!references.some((match) => match[1].endsWith('.js')) ||
      references.some((match) => !demoAssets.some(({ name }) => name === match[1]))) {
    throw new Error('The Interlock demo entry must reference existing relative assets.');
  }
}
// Keep release assets out of Git, fixture builds and Pagefind. Only expose verified files.
const releases = [
  { asset: clockOutDemo, source: env.LEVI_CLOCK_OUT_DEMO, flag: 'LEVI_INCLUDE_CLOCK_OUT' },
  { asset: tidalDemo, source: env.LEVI_TIDAL_DEMO_ZIP, flag: 'LEVI_INCLUDE_TIDAL' },
  { asset: tidalVideo, source: env.LEVI_TIDAL_VIDEO, flag: 'LEVI_INCLUDE_TIDAL_VIDEO' },
];
for (const { asset, source, flag } of releases) {
  delete env[flag];
  if (cli.length || !source) continue;
  if (!content.pages.some((page) => page.kind === 'archive' && page.path === asset.project)) {
    throw new Error(`Missing published project for ${asset.path}`);
  }
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(source)) hash.update(chunk);
  if (hash.digest('hex') !== asset.sha256) {
    throw new Error(`Unexpected SHA-256 for ${asset.path}. Check the release version.`);
  }
  env[flag] = '1';
}
runPackageBin('astro', ['build']);
if (content.pages.length) {
  runPackageBin('pagefind', ['--site', outDir]);
} else {
  console.log('Pagefind skipped: no published content to index.');
}

if (demoLinked) {
  // Add the standalone game after indexing so only the portfolio pages are searchable.
  const destination = join(outDir, interlockDemoPath.slice(1));
  mkdirSync(join(destination, 'assets'), { recursive: true });
  copyFileSync(join(demoDirectory, 'index.html'), join(destination, 'index.html'));
  copyFileSync(join(demoDirectory, 'third-party-notices.txt'), join(destination, 'third-party-notices.txt'));
  for (const { name } of demoAssets) {
    copyFileSync(join(demoDirectory, 'assets', name), join(destination, 'assets', name));
  }
}

for (const { asset, source, flag } of releases) {
  if (!env[flag]) continue;
  const destination = join(outDir, asset.path.slice(1));
  if (asset === clockOutDemo) {
    const directory = dirname(destination);
    mkdirSync(join(directory, 'assets'), { recursive: true });
    const files = await clockOutFiles(readFileSync(source, 'utf8'));
    for (const [name, bytes] of files) {
      writeFileSync(join(directory, name), bytes);
    }
    continue;
  }
  mkdirSync(dirname(destination), { recursive: true });
  copyFileSync(source, destination);
}

for (const route of ['', 'projects', 'research', 'knowledge', 'about']) {
  if (!existsSync(join(outDir, route, 'index.html'))) {
    throw new Error(`Expected static output for /${route}`);
  }
}
if (!existsSync(join(outDir, '404.html'))) throw new Error('Expected the static 404.html page');

for (const entry of readdirSync(outDir, { recursive: true, withFileTypes: true })) {
  const outputPath = relative(outDir, join(entry.parentPath, entry.name)).split(sep).join('/');
  if (
    entry.isSymbolicLink() ||
    /(?:^|\/)(?:_drafts|node_modules|\.git)(?:\/|$)/i.test(outputPath) ||
    /(?:^|\/)docs\/prototypes(?:\/|$)/i.test(outputPath) ||
    /(?:^|\/)\.env(?:\.|$)/i.test(outputPath) ||
    /\.(?:md|ya?ml)$/i.test(outputPath)
  ) {
    throw new Error(`Unexpected file in build output: ${outputPath}`);
  }
}
console.log('Static output checked.');
