import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../src/lib/content.ts';
import { normalizeBase } from '../src/lib/urls.ts';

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

const content = await loadContent({
  root: env.LEVI_S1_CONTENT ?? join(projectDir, 'content'),
  base: normalizeBase(env.LEVI_SITE_BASE),
});
runPackageBin('astro', ['build']);
if (content.pages.length) {
  runPackageBin('pagefind', ['--site', outDir]);
} else {
  console.log('Pagefind skipped: no published content to index.');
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
