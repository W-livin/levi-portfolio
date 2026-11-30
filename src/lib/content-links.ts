import { readdirSync, readFileSync, realpathSync, type Dirent } from 'node:fs';
import { extname, resolve } from 'node:path';
import { withBase } from './urls.ts';

export interface ContentSource {
  relative: string;
  scope: string;
}

export interface PublishedMedia {
  path: string;
  file: string;
  type: string;
}

const mediaTypes: Record<string, string> = {
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const invalidCharacters = /[\u0000-\u001f\u007f\\]/;
const scheme = /^[a-z][a-z\d+.-]*:/i;

export class ContentFiles {
  readonly root: string;
  readonly media = new Map<string, PublishedMedia>();
  private readonly folders = new Map<string, Dirent[]>();

  constructor(root: string) {
    this.root = resolve(root);
  }

  private readDirectory(folder: string): Dirent[] {
    const cached = this.folders.get(folder);
    if (cached) return cached;

    let entries: Dirent[];
    try {
      entries = readdirSync(resolve(this.root, folder), { withFileTypes: true });
    } catch (error) {
      if (folder !== '' || (error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      entries = [];
    }
    this.folders.set(folder, entries);
    return entries;
  }

  private locate(relative: string): Dirent | undefined {
    const segments = relative.split('/');
    let parent = '';
    let entry: Dirent | undefined;
    for (const [index, segment] of segments.entries()) {
      const names = this.readDirectory(parent);
      const matches = names.filter(({ name }) => name.toLowerCase() === segment.toLowerCase());
      if (!matches.length) return;
      if (matches.length !== 1 || matches[0].name !== segment) {
        throw new Error(`路径大小写必须唯一且与实际文件一致：${relative}`);
      }
      entry = matches[0];
      if (entry.isSymbolicLink()) throw new Error(`内容路径不允许使用符号链接：${relative}`);
      if (index < segments.length - 1 && !entry.isDirectory()) {
        throw new Error(`内容路径需要目录：${relative}`);
      }
      parent = [parent, segment].filter(Boolean).join('/');
    }
    return entry;
  }

  entries(relative: string): Dirent[] {
    const entry = this.locate(relative);
    if (!entry) return [];
    if (!entry.isDirectory()) throw new Error(`内容路径需要目录：${relative}`);
    return this.readDirectory(relative);
  }

  read(relative: string): string | undefined {
    const entry = this.locate(relative);
    if (!entry) return;
    if (!entry.isFile()) throw new Error(`内容路径需要普通文件：${relative}`);
    return readFileSync(resolve(this.root, relative), 'utf8').replace(/^\uFEFF/, '');
  }

  publish(source: ContentSource, url: string, kind: 'image' | 'link' | 'pdf', base: string): string {
    const match = /^([^?#]+)([?#].*)?$/.exec(url);
    if (!match) fail(source, '站内媒体需使用有效的源文件相对路径');
    const [, rawPath, suffix = ''] = match;
    const segments = source.relative.split('/').slice(0, -1);

    for (const rawSegment of rawPath.split('/')) {
      const segment = decode(source, rawSegment);
      if (!segment || segment.includes('/') || segment.includes(':') || invalidCharacters.test(segment)) {
        fail(source, '站内媒体需使用有效的源文件相对路径');
      }
      if (segment.toLowerCase() === '_drafts') fail(source, '公开内容引用了草稿资源');
      if (segment === '..') {
        if (!segments.length) fail(source, '媒体路径超出了内容目录');
        segments.pop();
      } else if (segment !== '.') {
        segments.push(segment);
      }
    }

    const relative = segments.join('/');
    if (!relative.startsWith(`${source.scope}/`) || segments.some((part) => part.startsWith('.'))) {
      fail(source, '媒体资源必须保存在所属档案或分类的内容目录内');
    }
    const type = mediaTypes[extname(relative).toLowerCase()];
    if (!type || (kind === 'image' && !type.startsWith('image/')) || (kind === 'pdf' && type !== 'application/pdf')) {
      fail(source, `不支持此媒体类型：${relative}`);
    }
    if (!this.locate(relative)?.isFile()) fail(source, `媒体文件不存在：${relative}`);

    const path = `/media/${segments.map(encodeURIComponent).join('/')}`;
    this.media.set(path, { path, file: realpathSync(resolve(this.root, relative)), type });
    return withBase(path + suffix, base);
  }
}

export function fail(source: ContentSource, message: string): never {
  throw new Error(`${source.relative}: ${message}`);
}

function decode(source: ContentSource, part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return fail(source, 'URL 百分号编码无效');
  }
}

type PublicRoutes = ReadonlyMap<string, ReadonlySet<string>>;

export function resolveReference(
  files: ContentFiles,
  routes: PublicRoutes,
  base: string,
  source: ContentSource,
  pagePath: string,
  url: string,
  kind: 'link' | 'image',
  label: string,
): string {
  if (!url || url !== url.trim() || invalidCharacters.test(url) || url.startsWith('//')) {
    fail(source, 'URL 格式无效');
  }
  if (kind === 'image' && !label.trim()) fail(source, '图片须提供替代文字');

  if (scheme.test(url)) {
    if (kind === 'image' || !/^https?:\/\//i.test(url)) {
      fail(source, '图片须使用本地相对路径，外部链接只允许 HTTP(S)');
    }
    let external: URL;
    try {
      external = new URL(url);
    } catch {
      return fail(source, 'HTTP(S) URL 无效');
    }
    if (external.username || external.password || !external.hostname) {
      fail(source, 'HTTP(S) URL 不允许携带凭据或缺少主机名');
    }
    return url;
  }

  if (!url.startsWith('/') && !url.startsWith('#')) return files.publish(source, url, kind, base);
  if (kind === 'image') fail(source, '图片须使用本地相对路径');

  const fragmentIndex = url.indexOf('#');
  const fragment = fragmentIndex < 0 ? '' : url.slice(fragmentIndex + 1);
  const anchor = fragment ? decode(source, fragment) : '';
  if (url.startsWith('#')) {
    if (!anchor || !routes.get(pagePath)?.has(anchor)) fail(source, `找不到章节锚点：${url}`);
    return url;
  }

  const suffixIndex = url.search(/[?#]/);
  const path = suffixIndex < 0 ? url : url.slice(0, suffixIndex);
  const suffix = suffixIndex < 0 ? '' : url.slice(suffixIndex);
  const prefix = base.replace(/\/+$/, '');
  const logicalPath = prefix && (path === prefix || path.startsWith(`${prefix}/`))
    ? path.slice(prefix.length) || '/'
    : path;
  const normalized = logicalPath.endsWith('/') ? logicalPath : logicalPath + '/';
  const headings = routes.get(normalized);
  if (!headings) fail(source, `站内目标不存在或未公开：${logicalPath}`);
  if (anchor && !headings.has(anchor)) fail(source, `找不到章节锚点：${normalized}#${fragment}`);
  return withBase(normalized + suffix, base);
}
