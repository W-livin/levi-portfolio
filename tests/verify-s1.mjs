import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  documentRoute,
  fixtureFiles,
  gifRoute,
  invalidFixtures,
  knowledgeRoute,
  pdfRoute,
  projectMediaRoute,
  resumeRoute,
  privateRoutes,
  privateTokens,
  visibleMediaRoute,
  writeFixture,
} from './s1-fixtures.mjs';
import { verifyArchives, verifyHome, verifyKnowledgeAndAbout, verifyProductionHasNoFixtures } from './verify-portfolio.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));
const mediaTypes = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml',
  '.gif': 'image/gif', '.pdf': 'application/pdf',
};

function runBuild(content, output, base) {
  const result = spawnSync(process.execPath, ['scripts/build.mjs', '--verify-s1', content, output, base], {
    cwd: project,
    encoding: 'utf8',
    maxBuffer: 2 * 1024 * 1024,
    timeout: 90_000,
  });
  if (result.error) throw result.error;
  return { status: result.status, text: `${result.stdout}\n${result.stderr}` };
}

async function withPreview(root, base, verify) {
  const server = createServer(async (request, response) => {
    try {
      const pathname = new URL(request.url, 'http://localhost').pathname;
      if (!pathname.startsWith(base)) {
        response.writeHead(404).end();
        return;
      }
      const route = decodeURIComponent(pathname.slice(base.length));
      const file = resolve(root, route, pathname.endsWith('/') ? 'index.html' : '');
      const local = relative(root, file);
      if (isAbsolute(local) || local === '..' || local.startsWith(`..${sep}`)) {
        response.writeHead(404).end();
        return;
      }
      const data = await readFile(file);
      response.writeHead(200, { 'Content-Type': mediaTypes[extname(file)] ?? 'application/octet-stream' });
      response.end(data);
    } catch (error) {
      const status = ['ENOENT', 'ENOTDIR', 'EISDIR'].includes(error.code) ? 404 : 500;
      if (status === 404) {
        const page = await readFile(join(root, '404.html'));
        response.writeHead(404, { 'Content-Type': mediaTypes['.html'] }).end(page);
      } else {
        response.writeHead(status).end();
      }
    }
  });

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const origin = `http://127.0.0.1:${server.address().port}`;
    await verify(origin, (route) => `${origin}${base}${route.slice(1)}`);
  } finally {
    await new Promise((done) => server.close(done));
  }
}

async function readResponse(url, status = 200) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  assert.equal(response.status, status, `${url} must return ${status}`);
  return response;
}

async function verifyPagefind(origin, base, at) {
  // Load the generated API over HTTP. Pagefind fetches the real WASM and index
  // from the same preview without relying on a browser worker.
  const source = await (await readResponse(at('/pagefind/pagefind.js'))).text();
  const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
  const pagefind = await import(moduleUrl);
  await pagefind.options({ basePath: at('/pagefind/'), baseUrl: base, noWorker: true });

  async function search(query, section) {
    const found = await pagefind.search(query, section ? { filters: { section } } : {});
    return Promise.all(found.results.map((result) => result.data()));
  }

  async function expectRoute(query, section, route) {
    const expectedPath = `${base}${route.slice(1)}`;
    const matches = await search(query, section);
    const result = matches.find((match) => match.url === expectedPath);
    assert.ok(result,
      `Pagefind query ${query} (${section}) must return ${expectedPath}`);
    assert.equal(result.meta.path, expectedPath, 'Indexed path must match the generated URL');
    assert.ok(result.meta.title && result.excerpt, 'Results must include a title and excerpt');
    await (await readResponse(`${origin}${expectedPath}`)).body.cancel();
    return result;
  }

  try {
    for (const query of ['架势', '动作取消', 'Input Buffering', 'Boss', '架势 Boss']) {
      await expectRoute(query, 'Research', documentRoute);
    }
    await expectRoute('美术分析', 'Research', '/research/sifu/sections/art-analysis/');
    const inputBuffer = await expectRoute('Input Buffering', 'Knowledge', knowledgeRoute);
    assert.equal(inputBuffer.meta.title, '输入缓冲');
    const resource = '/knowledge/system-design/resource-log/';
    await expectRoute('Resource Ledger', 'Knowledge', resource);
    await expectRoute('资源来源', 'Knowledge', resource);
    await expectRoute('resourcefixturetag', 'Knowledge', resource);
    await expectRoute('Fixture Order Alpha', 'Projects', '/projects/order-alpha/');
    await expectRoute('履历展示样例', 'About', '/about/');
    assert.deepEqual(await search('架势 Boss', 'Knowledge'), [], 'Knowledge filter must exclude Research');
    await expectRoute('联络说明', 'About', '/about/');
    assert.deepEqual(await search('"跳到正文"'), [], 'Search must exclude repeated navigation');
    assert.deepEqual(await search('"显示更多结果"'), [], 'Search must exclude the dialog itself');
    assert.deepEqual(await search('"页面未找到"'), [], 'Search must exclude the recovery page');
    for (const token of privateTokens) {
      const results = await search(`"${token}"`);
      const leaked = results.some((result) =>
        privateRoutes.includes(result.raw_url) ||
        JSON.stringify([result.content, result.meta]).replaceAll('\u200b', '').toLowerCase().includes(token),
      );
      assert.equal(leaked, false, `Pagefind must exclude the private marker ${token}`);
    }
  } finally {
    await pagefind.destroy();
  }
}

async function verifyOutput(output, base) {
  await withPreview(output, base, async (origin, at) => {
    const readHtml = async (route) => (await readResponse(at(route))).text();
    const mainRoutes = ['/', '/projects/', '/research/', '/knowledge/', '/about/', documentRoute, knowledgeRoute];
    const routeHtml = await Promise.all(mainRoutes.map(readHtml));
    verifyHome(routeHtml[0], base);
    for (const [i, route] of mainRoutes.entries()) {
      const page = routeHtml[i];
      const expectedUrl = `https://portfolio.example.test${base}${route.slice(1)}`;
      assert.match(page, /<title>[^<]+<\/title>/u, `${route} needs a title`);
      assert.match(page, /<meta name="description" content="[^"]+"/u, `${route} needs a description`);
      assert.ok(page.includes(`rel="canonical" href="${expectedUrl}"`), `${route} needs a canonical URL with the site base`);
      assert.ok(page.includes(`property="og:url" content="${expectedUrl}"`), `${route} needs a share URL`);
      assert.ok(page.includes(`href="${base}favicon.svg"`), `${route} needs a base-aware favicon`);
    }
    const notFound = await readHtml('/404.html');
    assert.match(notFound, /404 页面未找到/u);
    assert.match(notFound, /name="robots" content="noindex"/u);
    assert.doesNotMatch(notFound, /rel="canonical"/u);
    assert.ok(notFound.includes(`href="${base}#main-content"`), '404 must link to the home menu');
    const missing = await readResponse(at('/missing/document/'), 404);
    assert.equal(await missing.text(), notFound, 'Unknown routes must show the static error without redirecting');
    const icon = await readResponse(at('/favicon.svg'));
    assert.equal(icon.headers.get('content-type'), 'image/svg+xml');
    await icon.body.cancel();
    await verifyArchives(readHtml, base);
    await verifyKnowledgeAndAbout(readHtml, base);
    if (base !== '/') await (await readResponse(`${origin}${documentRoute}`, 404)).body.cancel();

    const landscape = await readResponse(at('/images/home-landscape.webp'));
    const font = await readResponse(at('/fonts/jersey-25-latin.woff2'));
    assert.equal(landscape.headers.get('content-type'), 'image/webp');
    assert.equal(font.headers.get('content-type'), 'font/woff2');
    assert.equal(Buffer.from(await landscape.arrayBuffer()).toString('ascii', 8, 12), 'WEBP');
    assert.equal(Buffer.from(await font.arrayBuffer()).toString('ascii', 0, 4), 'wOF2');

    const html = await readHtml(documentRoute);
    assert.equal(await readHtml(documentRoute), html, 'Direct reload must return the same document');
    for (const marker of ['<table>', 'class="katex"', 'class="shiki', 'data-mermaid-source', 'id="action-steps"',
      'href="#action-steps"', 'alt="接收输入、判断条件与执行动作的示意图"', `src="${base}${visibleMediaRoute.slice(1)}"`,
      `href="${base}${knowledgeRoute.slice(1)}#input-basics"`]) {
      assert.ok(html.includes(marker), `Document must contain ${marker}`);
    }
    assert.doesNotMatch(html, /<script[^>]*>[^<]*fixtureUnsafeMarker/iu, 'Markdown must not emit arbitrary script');
    const knowledge = await (await readResponse(at(knowledgeRoute))).text();
    assert.match(knowledge, /id="input-basics"/u);
    for (const [mediaRoute, type] of [
      [visibleMediaRoute, 'image/png'], [projectMediaRoute, 'image/png'],
      [gifRoute, 'image/gif'], [pdfRoute, 'application/pdf'], [resumeRoute, 'application/pdf'],
    ]) {
      const asset = await readResponse(at(mediaRoute));
      assert.equal(asset.headers.get('content-type'), type);
      assert.deepEqual(Buffer.from(await asset.arrayBuffer()), fixtureFiles[mediaRoute.slice('/media/'.length)]);
    }

    for (const route of privateRoutes) await (await readResponse(at(route), 404)).body.cancel();
    await verifyPagefind(origin, base, at);
  });

  const entries = await readdir(output, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !/\.(?:html|m?js|json|xml|txt)$/iu.test(entry.name)) continue;
    const source = await readFile(join(entry.parentPath, entry.name), 'utf8');
    for (const token of privateTokens) {
      assert.ok(!source.includes(token), `Output ${entry.name} must not contain ${token}`);
    }
  }
}

async function previewSample(content, output) {
  const build = runBuild(content, output, '/');
  assert.equal(build.status, 0, `Document preview build failed\n${build.text}`);
  const { preview } = await import('astro');
  const server = await preview({ root: project, outDir: output, base: '/', server: { host: '127.0.0.1', port: 4324 } });
  const stop = () => { void server.stop(); };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  console.log(`Local reading sample: http://127.0.0.1:${server.port}${documentRoute}`);
  console.log(`Knowledge: http://127.0.0.1:${server.port}/knowledge/\nAbout: http://127.0.0.1:${server.port}/about/`);
  await server.closed();
}

async function withFixtureBuilds(previewOnly) {
  const astroCache = join(project, '.astro');
  await mkdir(astroCache, { recursive: true });
  const scratch = await mkdtemp(join(tmpdir(), 'levi-s1-'));
  let buildScratch;
  try {
    // Astro moves prerendered files with rename(), which needs the same drive on Windows.
    buildScratch = await mkdtemp(join(astroCache, 's1-output-'));
    const content = join(scratch, 'content');
    for (const [path, contents] of Object.entries(fixtureFiles)) await writeFixture(content, path, contents);

    if (previewOnly) {
      await previewSample(content, join(buildScratch, 'reading-preview'));
      return;
    }

    const ignored = spawnSync('git', ['check-ignore', '-q', 'content/_drafts/verification-asset.png'], { cwd: project });
    if (ignored.error) throw ignored.error;
    assert.equal(ignored.status, 0, 'Git must ignore a file under content/_drafts/');
    console.log('C02: Git draft ignore rule verified');

    for (const [base, directory] of [['/', 'root-output'], ['/levi-portfolio/', 'pages-output']]) {
      const output = join(buildScratch, directory);
      const build = runBuild(content, output, base);
      assert.equal(build.status, 0, `Fixture build with base ${base} failed\n${build.text}`);
      await verifyOutput(output, base);
      console.log(`${base}: home, archives, reader, knowledge categories, profile, media, draft exclusion and Pagefind verified over HTTP`);
    }

    for (const invalid of invalidFixtures) {
      const file = await writeFixture(content, invalid.path, invalid.contents);
      try {
        const build = runBuild(content, join(buildScratch, 'invalid-output'), '/');
        assert.equal(typeof build.status, 'number', `Build must exit normally for ${invalid.name}`);
        assert.notEqual(build.status, 0, `Build must reject ${invalid.name}`);
        assert.match(build.text, invalid.details, `Build failure must identify ${invalid.name}`);
      } finally {
        if (Object.hasOwn(fixtureFiles, invalid.path)) await writeFixture(content, invalid.path, fixtureFiles[invalid.path]);
        else await rm(file);
      }
      console.log(`C04: rejected ${invalid.name}`);
    }
  } finally {
    try {
      if (buildScratch) await rm(buildScratch, { recursive: true, force: true });
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  }
}

if (process.argv[2] === '--production') {
  await verifyProductionHasNoFixtures(join(project, 'dist'));
  console.log('Normal dist excludes the verification content and media');
  if (process.env.LEVI_CLOCK_OUT_DEMO) {
    const { clockOutDemo } = await import('../src/lib/standalone.ts');
    const { normalizeBase, withBase } = await import('../src/lib/urls.ts');
    const base = normalizeBase(process.env.LEVI_SITE_BASE);
    const html = await readFile(join(project, 'dist', clockOutDemo.project, 'index.html'), 'utf8');
    assert.ok(html.includes(`href="${withBase(clockOutDemo.route, base)}"`), 'Missing Clock Out demo link');
    assert.ok(html.includes(`href="${withBase(clockOutDemo.project + 'design-document/', base)}"`), 'Missing Clock Out design link');
    const { clockOutFiles } = await import('../scripts/clock-out.mjs');
    const files = await clockOutFiles(await readFile(process.env.LEVI_CLOCK_OUT_DEMO, 'utf8'));
    for (const [name, bytes] of files) {
      const published = await readFile(join(project, 'dist', clockOutDemo.route, name));
      assert.ok(published.equals(bytes), 'Unexpected Clock Out output: ' + name);
    }
    const game = files.get('index.html').toString('utf8');
    assert.ok(game.length < 500000 && !game.includes(';base64,'), 'Clock Out art must load on demand');
    assert.ok(game.includes('window.inlineArt={') && game.includes('准点下班！4.3.2'));
    console.log('Clock Out project links, game entry and artwork verified');
  }
  if (process.env.LEVI_TIDAL_VIDEO) {
    const { tidalVideo } = await import('../src/lib/standalone.ts');
    const { normalizeBase, withBase } = await import('../src/lib/urls.ts');
    const html = await readFile(join(project, 'dist', tidalVideo.project, 'index.html'), 'utf8');
    const url = withBase(tidalVideo.path, normalizeBase(process.env.LEVI_SITE_BASE));
    assert.match(html, /<video\b[^>]*preload="none"/u);
    assert.doesNotMatch(html, /<video\b[^>]*\bautoplay\b/u);
    assert.ok(html.includes(`href="${url}"`), 'The poster must link to the same-origin video');
    for (const { seconds } of tidalVideo.chapters) {
      assert.ok(html.includes(`href="${url}#t=${seconds}"`), `Missing video chapter at ${seconds}s`);
    }
    const { stat } = await import('node:fs/promises');
    assert.equal((await stat(join(project, 'dist', tidalVideo.path))).size, (await stat(process.env.LEVI_TIDAL_VIDEO)).size);
    console.log('Tidal Archive video, player and chapter URLs verified');
  }
} else {
  await withFixtureBuilds(['--preview-documents', '--preview-sample'].includes(process.argv[2]));
}
