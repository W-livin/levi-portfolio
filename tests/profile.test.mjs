import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { loadContent } from '../src/lib/content.ts';
import { fixtureFiles, writeFixture } from './s1-fixtures.mjs';

test('a draft profile hides its writing, game records, contacts and downloadable files together', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'levi-about-draft-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const [path, contents] of Object.entries(fixtureFiles).filter(([path]) => path.startsWith('about/'))) {
    await writeFixture(root, path, path === 'about/profile.yaml' ? contents.replace('status: published', 'status: draft') : contents);
  }
  const { pages, media } = await loadContent({ root, base: '/levi-portfolio/' });
  assert.deepEqual(pages, []);
  assert.deepEqual(media, []);
});

test('text-only profiles keep section boundaries and existing Markdown anchors across both source files', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'levi-about-writing-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFixture(root, 'about/self-assessment.md', '自评正文。\n\n## 职业规划\n\n作者在正文中使用同名子标题。');
  await writeFixture(root, 'about/career-plan.md', '规划正文，请参见[自评](#个人自评)。');
  const { pages: [profile], media } = await loadContent({ root, base: '/' });
  assert.equal(profile.kind, 'profile');
  assert.equal(profile.metadata, undefined);
  assert.deepEqual(profile.gamingExperience, []);
  assert.deepEqual(media, []);
  assert.deepEqual(profile.headings.map(({ id }) => id), ['个人自评', '职业规划', '职业规划-1']);
  assert.equal(profile.html.match(/<section class="about-row">/gu)?.length, 2);
  assert.match(profile.html, /作者在正文中使用同名子标题。<\/p>[\s\S]*?<\/section>[\s\S]*?<section class="about-row"><h2 id="职业规划-1"/u);
});
