import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import {
  archiveBodyMarker, documentRoute, gifRoute, knowledgeRoute, pdfRoute, projectMediaRoute, resumeRoute, videoUrl, visibleMediaRoute,
} from './s1-fixtures.mjs';

const projectRoute = '/projects/order-alpha/';
const gameRoute = '/research/sifu/';

function href(base, path) {
  return `href="${base}${path.slice(1)}"`;
}

function contains(html, markers, description) {
  for (const marker of markers) assert.ok(html.includes(marker), `${description} must contain ${marker}`);
}

function inOrder(html, markers, description) {
  let previous = -1;
  for (const marker of markers) {
    const index = html.indexOf(marker);
    assert.ok(index > previous, `${description} must contain ${marker} in order`);
    previous = index;
  }
}

export function verifyHome(html, base) {
  const menu = html.match(/<main\b[^>]*\bdata-home-menu(?=[\s=>])[^>]*>([\s\S]*?)<\/main>/u)?.[1];
  assert.ok(menu, 'Home HTML must contain its main menu');
  const expected = ['/projects/', '/research/', '/knowledge/', '/about/'].map((path) => href(base, path));
  assert.deepEqual(Array.from(menu.matchAll(/<a\b[^>]*(href="[^"]+")/gu), (match) => match[1]), expected);
  assert.match(menu.replace(/<[^>]+>/gu, ''), /Gameplay\s+Designer/u);
  contains(menu, ['data-home-menu-first', `src="${base}images/home-landscape.webp"`], 'Home menu');
  assert.doesNotMatch(menu, /Zhejiang University|浙江大学|Fixture Order Alpha|Local Verification Fixture/u);

  const boot = html.match(/<dialog\b[^>]*\bdata-home-boot(?=[\s=>])[^>]*>/u)?.[0];
  assert.ok(boot, 'Home must render an opening dialog');
  assert.doesNotMatch(boot, /\sopen(?=[\s=>])/u, 'Opening must be enhanced only when JavaScript runs');
  contains(html, ['data-home-boot-enter', 'data-home-boot-script', "Welcome to Levi's Portfolio"], 'Opening');
  assert.ok(html.includes(`${base}fonts/jersey-25-latin.woff2`), 'Home font must respect the deployment base');
  assert.doesNotMatch(html, /<audio\b/iu);
}

export async function verifyArchives(readHtml, base) {
  const [projectIndex, researchIndex, project, game, noOptions, projectDocument, researchDocument] =
    await Promise.all([
      '/projects/', '/research/', projectRoute, gameRoute, '/projects/order-beta/',
      `${projectRoute}z-last/`, documentRoute,
    ].map(readHtml));

  for (const [index, path, asset, alt] of [
    [projectIndex, projectRoute, projectMediaRoute, 'Local project fixture image'],
    [researchIndex, gameRoute, visibleMediaRoute, '接收输入、判断条件与执行动作的示意图'],
  ]) {
    contains(index, ['class="archive-list"', `src="${base}${asset.slice(1)}"`, `alt="${alt}"`], 'Archive index');
    assert.match(index, /<h1 id="archive-index-title" class="visually-hidden">/u);
    assert.doesNotMatch(index, /archive-index__summary|archive-cover--empty|暂无封面/u);
    const rows = [...index.matchAll(/<a\b[^>]*\bclass="archive-row"[^>]*>/gu)].map((row) => row[0]);
    assert.equal(rows.filter((row) => row.includes(href(base, path))).length, 1,
      `Each archive row must be one link to ${path}`);
  }

  const textOnlyRow = [...projectIndex.matchAll(/<a\b[^>]*\bclass="archive-row"[^>]*>[\s\S]*?<\/a>/gu)]
    .map(([row]) => row).find((row) => row.includes(href(base, '/projects/order-beta/')));
  assert.ok(textOnlyRow, 'A project without a cover remains a linked row');
  assert.doesNotMatch(textOnlyRow, /<img\b/u);
  contains(projectIndex, ['Local fixture tool', '原型阶段'], 'Projects index');
  contains(researchIndex, ['战斗拆解', '系统拆解'], 'Research index');
  inOrder(projectIndex, ['order-alpha', 'order-beta', 'order-last'].map((slug) => href(base, `/projects/${slug}/`)),
    'Projects order then slug');

  contains(project, [
    'archive-detail', 'archive-overview', 'Portfolio verification overview token', 'Local verifier', '原型阶段',
    'archive-demos', 'archive-links', 'href="https://example.com/fixture-video"',
    'href="https://example.com/fixture-reference"', 'src="' + base + projectMediaRoute.slice(1) + '"',
  ], 'Project detail');
  assert.doesNotMatch(project, /<iframe\b|<video\b|>published</iu, 'Project links must not embed or reveal publishing state');
  contains(game, ['archive-detail', 'archive-overview', 'Research verification overview token', 'class="archive-documents"'],
    'Research detail');
  assert.doesNotMatch(noOptions, /archive-demos|archive-links|archive-cover|archive-documents/u,
    'Detail with no optional inputs must hide those sections');

  inOrder(project, [
    '战斗设计', ...['a-first', 'b-tie', 'z-last'].map((slug) => href(base, `${projectRoute}${slug}/`)),
    '系统设计', href(base, `${projectRoute}system-note/`),
  ], 'Project document groups and order');
  inOrder(game, ['战斗拆解', href(base, documentRoute), '系统拆解', href(base, `${gameRoute}system-note/`)],
    'Game document groups and order');
  assert.doesNotMatch(project, new RegExp(archiveBodyMarker, 'u'), 'Project index must not duplicate document body');
  contains(projectDocument, [archiveBodyMarker], 'Independent project document');
  for (const [doc, parent, current] of [
    [projectDocument, projectRoute, projectRoute + 'z-last/'],
    [researchDocument, gameRoute, documentRoute],
    [await readHtml(knowledgeRoute), '/knowledge/combat-design/', knowledgeRoute],
  ]) {
    const siblings = doc.match(/<nav aria-label="同级文档">([\s\S]*?)<\/nav>/u)?.[1];
    assert.ok(siblings);
    contains(siblings, [href(base, parent), `${href(base, current)} aria-current="page"`], 'Reader siblings');
    assert.equal(siblings.match(/aria-current="page"/gu)?.length, 1);
    assert.doesNotMatch(siblings, /draft-note|draft-word|draftdocumenttoken/u);
    const toc = doc.match(/<nav aria-label="本文目录">([\s\S]*?)<\/nav>/u)?.[1];
    assert.ok(toc);
    const article = doc.match(/<article id="main-content"[^>]*>([\s\S]*?)<\/article>/u)?.[1];
    assert.ok(article);
    const ids = [...article.matchAll(/<h[2-6]\b[^>]* id="([^"]+)"/gu)].map((match) => match[1]);
    const targets = [...toc.matchAll(/href="#([^"]+)"/gu)].map((match) => decodeURIComponent(match[1]));
    assert.deepEqual(targets, ids, 'Every chapter must point to the corresponding body heading in order');
    assert.equal(new Set(targets).size, targets.length);
    assert.match(doc, /<article id="main-content"[^>]*tabindex="-1"/u);
  }
  contains(researchDocument, ['data-reader-anchor="记录方式-1"', 'datetime="2026-11-30"',
    `href="${videoUrl}"`, href(base, pdfRoute), `src="${base}${gifRoute.slice(1)}"`], 'Rich reading sample');
  inOrder(projectDocument.match(/<nav aria-label="同级文档">([\s\S]*?)<\/nav>/u)[1],
    ['a-first', 'b-tie', 'z-last', 'system-note'].map((slug) => href(base, projectRoute + slug + '/')), 'Sibling order');
  const short = await readHtml(projectRoute + 'a-first/');
  assert.doesNotMatch(short, /<nav aria-label="本文目录">|reader--with-toc/u);
  for (const document of [projectDocument, researchDocument]) {
    assert.doesNotMatch(document, /<dialog\b[^>]*data-home-boot/u, 'Direct inner pages must bypass the opening');
    contains(document, [`href="${base}#main-content"`], 'Logo must link directly to the home menu');
  }
}

export async function verifyKnowledgeAndAbout(readHtml, base) {
  const slugs = ['combat-design', 'system-design', 'design-method', 'technical-understanding'];
  const parent = (slug) => '/knowledge/' + slug + '/';
  const indexes = await Promise.all(['/knowledge/', ...slugs.map(parent)].map(readHtml));
  const entries = [];
  for (const [i, html] of indexes.entries()) {
    const current = slugs[Math.max(0, i - 1)];
    assert.match(html, /<h1 class="visually-hidden" lang="en">Knowledge<\/h1>/u);
    assert.doesNotMatch(html, /class="knowledge-heading"/u);
    const nav = html.match(/<nav aria-label="知识分类"[^>]*>([\s\S]*?)<\/nav>/u)?.[1];
    assert.ok(nav);
    inOrder(nav, slugs.map((slug) => href(base, parent(slug))), 'Category navigation');
    assert.equal(nav.match(/aria-current="page"/gu)?.length, 1);
    contains(nav, [href(base, parent(current)) + ' aria-current="page"'], 'Selected category');
    const list = html.match(/<section class="knowledge-entries"[^>]*>([\s\S]*?)<\/section>/u)?.[1];
    assert.ok(list);
    entries.push(list);
    assert.doesNotMatch(list, /draft-word|local-draft|反向引用/u);
  }
  assert.equal(entries[0], entries[1], 'Default and direct Combat Design routes must show the same entries');
  inOrder(entries[1], [href(base, parent(slugs[0]) + 'observation-window/'), href(base, knowledgeRoute),
    '输入缓冲', 'Input Buffering', '用输入记录说明'], 'Published glossary entries');
  assert.doesNotMatch(entries[1], /Resource Ledger/u);
  contains(entries[2], [href(base, parent(slugs[1]) + 'resource-log/'), 'Resource Ledger'], 'System Design');
  contains(entries[3], [href(base, parent(slugs[2]) + 'test-notes/')], 'Design Method');
  contains(entries[4], ['该分类暂无已发布词条。'], 'Empty category');
  assert.doesNotMatch(entries[4], /<a\b/u);
  const system = await readHtml(parent(slugs[1]) + 'resource-log/');
  contains(system, [href(base, parent(slugs[1])), 'id="记录顺序"'], 'Direct glossary entry');
  for (const doc of [documentRoute, projectRoute + 'z-last/']) {
    contains(await readHtml(doc), [href(base, knowledgeRoute + '#input-basics')], 'Project and research references');
  }
  const about = await readHtml('/about/');
  const profile = about.match(/<article class="about-profile">([\s\S]*?)<\/article>/u)?.[1];
  assert.ok(profile);
  inOrder(profile, ['本地履历样稿', '履历展示样例', '教育与技能', '教育经历示例', '原型记录示例',
    '项目与研究', href(base, projectRoute), '游戏经历', '样例 A', '0 小时', href(base, documentRoute + '#action-steps'),
    '样例 B', '个人自评', 'id="联络说明"', '职业规划', '简历与联系', href(base, resumeRoute)], 'Published profile');
  assert.match(profile, /sample-resume\.pdf" download/u);
  assert.equal(profile.match(/<section class="about-row">/gu)?.length, 6);
  assert.doesNotMatch(profile, /class="about-avatar"|undefined|null/u);
  const footer = system.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/u)?.[1];
  contains(footer, [href(base, '/about/#联络说明')], 'About fragment contact from an inner page');
}

export async function verifyProductionHasNoFixtures(output) {
  const entries = await readdir(output, { recursive: true, withFileTypes: true });
  const markers = [archiveBodyMarker, 'Portfolio verification overview token', 'Local verification fixture',
    'Fixture Order Alpha', 'SIFU Local Fixture', '本地履历样稿', 'Local Verification Fixture'];
  assert.ok(entries.some((entry) => entry.name === 'index.html'), 'Build normal production output before running this check');
  for (const entry of entries) {
    assert.ok(!['order-alpha', 'verification-project.png', 'verification-cover.png', 'reading-check.pdf',
      'sample-resume.pdf', 'reading-states.gif'].includes(entry.name),
      `Normal output must exclude fixture path ${entry.name}`);
    if (!entry.isFile() || !/\.(?:html|m?js|json)$/iu.test(entry.name)) continue;
    const file = join(entry.parentPath, entry.name);
    const text = (await readFile(file, 'utf8')).toLowerCase();
    for (const marker of markers) {
      assert.ok(!text.includes(marker.toLowerCase()), `Normal output ${file} must exclude fixture text ${marker}`);
    }
  }
}
