import { parseDocument } from 'yaml';
import type { z } from 'zod';
import { documentTypeLabel } from './archive.ts';
import {
  documentSchema,
  documentTypeOrder,
  experienceSchema,
  gameSchema,
  knowledgeCategories,
  knowledgeSchema,
  profileSchema,
  projectSchema,
  type Archive,
  type Document,
  type GamingExperience,
  type Knowledge,
  type Profile,
} from './content-schema.ts';
import {
  ContentFiles,
  fail,
  resolveReference,
  type ContentSource,
  type PublishedMedia,
} from './content-links.ts';
import { inspectMarkdown, renderMarkdown } from './markdown.ts';
import { sections } from './sections.ts';

export type { PublishedMedia } from './content-links.ts';
export { knowledgeCategories } from './content-schema.ts';

type Section = 'Projects' | 'Research' | 'Knowledge' | 'About';
type Headings = ReturnType<typeof inspectMarkdown>['headings'];

interface PageBase {
  path: string;
  section: Section;
  title: string;
  description?: string;
  englishTitle?: string;
  tags: string[];
  html?: string;
  headings: Headings;
}

interface ArchivePage extends PageBase {
  kind: 'archive';
  section: 'Projects' | 'Research';
  metadata: Archive;
  sections: string[];
}

interface ArchiveSectionPage extends PageBase {
  kind: 'archive-section';
  section: 'Projects' | 'Research';
  slug: string;
  parentPath: string;
  documents: string[];
}

interface DocumentPage extends PageBase {
  kind: 'document';
  section: 'Projects' | 'Research';
  metadata: Document;
  parentPath: string;
  sectionPath: string;
}

interface KnowledgePage extends PageBase {
  kind: 'knowledge';
  section: 'Knowledge';
  metadata: Knowledge;
}

interface AboutPage extends PageBase {
  kind: 'profile';
  section: 'About';
  metadata: Profile | undefined;
  gamingExperience: GamingExperience[];
}

export type PublishedPage = ArchivePage | ArchiveSectionPage | DocumentPage | KnowledgePage | AboutPage;

export interface Content {
  pages: PublishedPage[];
  media: PublishedMedia[];
}

interface ContentOptions {
  root: string;
  base: string;
  standalonePaths?: readonly string[];
}

interface PendingPage {
  page: PublishedPage;
  source: ContentSource;
  body?: string;
  sectionStarts?: number[];
}

const staticPaths = [
  '/',
  ...sections.map(({ path }) => path),
  ...knowledgeCategories.map((category) => `/knowledge/${category}/`),
];
const collections = [
  ['projects', 'Projects', projectSchema],
  ['research', 'Research', gameSchema],
] as const;

function readYaml<Schema extends z.ZodType>(
  source: ContentSource,
  data: string,
  schema: Schema,
): z.output<Schema> {
  const yaml = parseDocument(data, { schema: 'core', strict: true, uniqueKeys: true });
  if (yaml.errors.length || yaml.warnings.length) {
    fail(source, `YAML 格式无效（${(yaml.errors[0] ?? yaml.warnings[0]).code}）`);
  }
  let value: unknown;
  try {
    value = yaml.toJS();
  } catch {
    return fail(source, 'YAML 别名无法解析');
  }
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => {
      const field = issue.path.join('.') || '根对象';
      return `${field}（${issue.code}）`;
    });
    fail(source, `内容结构无效：${fields.join('、')}`);
  }
  return parsed.data;
}

function readArticle<Schema extends z.ZodType>(
  files: ContentFiles,
  source: ContentSource,
  schema: Schema,
): { metadata: z.output<Schema>; body: string } {
  const raw = files.read(source.relative);
  if (raw === undefined) fail(source, 'Markdown 文件不存在');
  const frontmatter = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(raw);
  if (!frontmatter) fail(source, 'Markdown 缺少 YAML frontmatter');
  return {
    metadata: readYaml(source, frontmatter[1], schema),
    body: raw.slice(frontmatter[0].length),
  };
}

function directories(files: ContentFiles, folder: string): string[] {
  return files.entries(folder)
    .filter(({ name }) => !name.startsWith('.') && name.toLowerCase() !== '_drafts')
    .flatMap((entry) => {
      const relative = `${folder}/${entry.name}`;
      if (entry.isDirectory()) return [entry.name];
      if (entry.isSymbolicLink() || /\.(md|ya?ml)$/i.test(entry.name)) {
        throw new Error(`${relative}: 此位置需要内容目录`);
      }
      return [];
    });
}

function markdownSources(files: ContentFiles, scope: string, folder = scope): ContentSource[] {
  return files.entries(folder).flatMap((entry) => {
    if (entry.name.startsWith('.') || ['assets', '_drafts'].includes(entry.name.toLowerCase())) return [];
    const relative = `${folder}/${entry.name}`;
    if (entry.isDirectory()) return markdownSources(files, scope, relative);
    if (entry.isSymbolicLink()) throw new Error(`${relative}: 内容路径不允许使用符号链接`);
    return entry.isFile() && /\.md$/i.test(entry.name) ? [{ relative, scope }] : [];
  });
}

function bySlug(left: string, right: string): number {
  return left === right ? 0 : left < right ? -1 : 1;
}

function byOrder(left: { order: number; slug: string }, right: { order: number; slug: string }): number {
  return left.order - right.order || bySlug(left.slug, right.slug);
}

function fields(
  path: string,
  metadata: Pick<PageBase, 'title' | 'description' | 'englishTitle' | 'tags'>,
): Pick<PageBase, 'path' | 'title' | 'description' | 'englishTitle' | 'tags' | 'headings'> {
  const { title, description, englishTitle, tags } = metadata;
  return { path, title, description, englishTitle, tags, headings: [] };
}

function collectArchives(files: ContentFiles): PendingPage[] {
  const pending: PendingPage[] = [];
  for (const [folder, section, schema] of collections) {
    const archives: { archive: ArchivePage; pages: PendingPage[] }[] = [];
    for (const parent of directories(files, folder)) {
      const scope = `${folder}/${parent}`;
      const source = { scope, relative: `${scope}/index.yaml` };
      const input = files.read(source.relative);
      if (input === undefined) fail(source, '档案目录缺少 index.yaml');
      const metadata = readYaml(source, input, schema);
      if (metadata.slug !== parent) fail(source, '档案 slug 必须与目录名称一致');
      const path = `/${scope}/`;
      const documents: { page: DocumentPage; source: ContentSource; body: string }[] = [];
      const seen = new Set<string>();
      for (const documentSource of markdownSources(files, scope)) {
        const document = readArticle(files, documentSource, documentSchema);
        if (document.metadata.owner !== parent) {
          fail(documentSource, 'owner 必须与父档案 slug 一致');
        }
        if (seen.has(document.metadata.slug)) fail(documentSource, `重复 slug 或路由：${document.metadata.slug}`);
        seen.add(document.metadata.slug);
        if (metadata.status !== 'published' || document.metadata.status !== 'published') continue;
        const page: DocumentPage = {
          ...fields(path + document.metadata.slug + '/', document.metadata),
          kind: 'document',
          section,
          metadata: document.metadata,
          parentPath: path,
          sectionPath: `${path}sections/${document.metadata.type}/`,
        };
        documents.push({ page, source: documentSource, body: document.body });
      }
      if (metadata.status !== 'published') continue;
      documents.sort(({ page: left }, { page: right }) => byOrder(left.metadata, right.metadata));
      const byType = new Map<string, string[]>();
      for (const { page } of documents) {
        const { type } = page.metadata;
        const group = byType.get(type);
        if (group) group.push(page.path);
        else byType.set(type, [page.path]);
      }
      const configured = new Map(metadata.sections.map((item) => [item.slug, item]));
      const defaults: readonly string[] = documentTypeOrder[section];
      const archiveSections = [...byType].map(([slug, documents]) => {
        const item = configured.get(slug);
        const index = defaults.indexOf(slug);
        const page: ArchiveSectionPage = {
          ...fields(`${path}sections/${slug}/`, { title: item?.title ?? documentTypeLabel(slug), tags: [] }),
          kind: 'archive-section',
          section,
          slug,
          parentPath: path,
          documents,
        };
        return { slug, order: item?.order ?? (index < 0 ? 100 : (index + 1) * 10), page, source };
      }).sort(byOrder);
      const archive: ArchivePage = {
        ...fields(path, metadata),
        kind: 'archive',
        section,
        metadata,
        sections: archiveSections.map(({ page }) => page.path),
      };
      archives.push({ archive, pages: [{ page: archive, source }, ...archiveSections, ...documents] });
    }
    archives.sort((left, right) => byOrder(left.archive.metadata, right.archive.metadata));
    pending.push(...archives.flatMap(({ pages }) => pages));
  }
  return pending;
}

function collectKnowledge(files: ContentFiles): PendingPage[] {
  for (const folder of directories(files, 'knowledge')) {
    if (!knowledgeCategories.some((category) => category === folder)) {
      throw new Error(`knowledge/${folder}: 未知知识分类`);
    }
  }
  const pending: PendingPage[] = [];
  for (const category of knowledgeCategories) {
    const articles: { page: KnowledgePage; source: ContentSource; body: string }[] = [];
    const seen = new Set<string>();
    for (const source of markdownSources(files, `knowledge/${category}`)) {
      const { metadata, body } = readArticle(files, source, knowledgeSchema);
      if (metadata.category !== category) fail(source, '知识分类必须与所在目录一致');
      if (seen.has(metadata.slug)) fail(source, '重复 slug 或路由');
      seen.add(metadata.slug);
      if (metadata.status !== 'published') continue;
      const page: KnowledgePage = {
        ...fields(`/knowledge/${category}/${metadata.slug}/`, metadata),
        kind: 'knowledge',
        section: 'Knowledge',
        metadata,
      };
      articles.push({ page, source, body });
    }
    articles.sort((left, right) => byOrder(left.page.metadata, right.page.metadata));
    pending.push(...articles);
  }
  return pending;
}

function collectAbout(files: ContentFiles): PendingPage[] {
  const scope = 'about';
  const profileSource = { scope, relative: 'about/profile.yaml' };
  const profile = files.read(profileSource.relative);
  const metadata = profile === undefined ? undefined : readYaml(profileSource, profile, profileSchema);
  if (metadata?.status === 'draft') return [];

  const experienceSource = { scope, relative: 'about/gaming-experience.yaml' };
  const experience = files.read(experienceSource.relative);
  const gamingExperience = experience === undefined ? [] : readYaml(experienceSource, experience, experienceSchema);
  gamingExperience.sort((left, right) => left.order - right.order || bySlug(left.title, right.title));

  const aboutSections = [
    ['about/self-assessment.md', '个人自评'],
    ['about/career-plan.md', '职业规划'],
  ] as const;
  let body = '';
  const sectionStarts: number[] = [];
  for (const [file, title] of aboutSections) {
    const text = files.read(file)?.trim();
    if (!text) continue;
    if (body) body += '\n\n';
    sectionStarts.push(body.length);
    body += `## ${title}\n\n${text}`;
  }
  const hasProfileFields = metadata && Object.entries(metadata).some(([key, value]) => (
    key !== 'status' && value !== undefined && (!Array.isArray(value) || value.length > 0)
  ));
  if (!hasProfileFields && !gamingExperience.length && !body) return [];

  const page: AboutPage = {
    ...fields('/about/', {
      title: metadata?.displayName ?? 'About',
      description: metadata?.description,
      englishTitle: metadata?.englishTitle,
      tags: metadata?.tags ?? [],
    }),
    kind: 'profile',
    section: 'About',
    metadata,
    gamingExperience,
  };
  return [{ page, source: { scope, relative: 'about/' }, body: body || undefined, sectionStarts }];
}

function markdownFailure(source: ContentSource, operation: '解析' | '渲染', error: unknown): never {
  if (error instanceof Error) {
    if (error.message.startsWith(source.relative + ':')) throw error;
    if (error.message === 'Markdown 正文标题从二级标题开始。'
      || error.message === 'Markdown 图片缺少替代文本。') {
      fail(source, error.message);
    }
  }
  const reason = error instanceof Error ? error.name : 'UnknownError';
  return fail(source, `Markdown ${operation}失败（${reason}）`);
}

export async function loadContent({ root, base, standalonePaths = [] }: ContentOptions): Promise<Content> {
  const files = new ContentFiles(root);
  const pending = [...collectArchives(files), ...collectKnowledge(files), ...collectAbout(files)];
  const routes = new Map<string, ReadonlySet<string>>(
    [...staticPaths, ...standalonePaths].map((path) => [path, new Set()]),
  );

  for (const { page, source, body } of pending) {
    if (routes.has(page.path) && page.kind !== 'profile') fail(source, '重复 slug 或路由');
    if (body) {
      try {
        page.headings = inspectMarkdown(body).headings;
      } catch (error) {
        markdownFailure(source, '解析', error);
      }
    }
    if (page.headings.some(({ depth }) => depth === 1)) {
      fail(source, '页面标题由内容字段生成，正文请从二级标题开始');
    }
    routes.set(page.path, new Set(page.headings.map(({ id }) => id)));
  }

  for (const { page, source, body, sectionStarts } of pending) {
    const resolve = (url: string, kind: 'link' | 'image', label: string) => (
      resolveReference(files, routes, base, source, page.path, url, kind, label)
    );
    if (page.kind === 'archive') {
      const { cover, coverAlt, links } = page.metadata;
      if (cover) page.metadata.cover = resolve(cover, 'image', coverAlt ?? '');
      if (links) {
        page.metadata.links = links.map((link) => ({ ...link, url: resolve(link.url, 'link', link.label) }));
      }
    }
    if (page.kind === 'profile') {
      const profile = page.metadata;
      if (profile) {
        if (profile.avatar) profile.avatar = resolve(profile.avatar, 'image', profile.avatarAlt ?? '');
        if (profile.resume) profile.resume = files.publish(source, profile.resume, 'pdf', base);
        if (profile.projectLinks) {
          profile.projectLinks = profile.projectLinks.map((link) => ({
            ...link,
            url: resolve(link.url, 'link', link.label),
          }));
        }
        if (profile.contacts) {
          profile.contacts = profile.contacts.map((link) => ({ ...link, url: resolve(link.url, 'link', link.label) }));
        }
      }
      page.gamingExperience = page.gamingExperience.map((item) => ({
        ...item,
        researchLink: item.researchLink ? resolve(item.researchLink, 'link', item.title) : undefined,
      }));
    }
    if (body) {
      try {
        page.html = (await renderMarkdown(body, resolve, sectionStarts)).html;
      } catch (error) {
        markdownFailure(source, '渲染', error);
      }
    }
  }

  return {
    pages: pending.map(({ page }) => page),
    media: [...files.media.values()].sort((left, right) => bySlug(left.path, right.path)),
  };
}
