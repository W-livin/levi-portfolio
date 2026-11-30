import rehypeShiki from '@shikijs/rehype';
import GithubSlugger, { slug as slugText } from 'github-slugger';
import type { Root as HtmlRoot, Element as HtmlElement } from 'hast';
import type { Definition, Root as MarkdownRoot } from 'mdast';
import { toString } from 'mdast-util-to-string';
import rehypeKatex from 'rehype-katex';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { SKIP, visit } from 'unist-util-visit';

export interface MarkdownHeading {
  id: string;
  text: string;
  depth: number;
}

type ResolveMarkdownUrl = (url: string, kind: 'link' | 'image', label: string) => string;

const markdownParser = unified().use(remarkParse).use(remarkGfm).use(remarkMath).freeze();

function assignHeadingIds(tree: MarkdownRoot): MarkdownHeading[] {
  const headings: MarkdownHeading[] = [];
  const slugger = new GithubSlugger();
  // These IDs belong to the shared page shell and GFM footnotes.
  for (const id of ['main-content', 'primary-navigation', 'footnote-label']) slugger.slug(id);

  visit(tree, (node) => {
    if (node.type === 'footnoteDefinition') return SKIP;
    if (node.type !== 'heading') return;
    if (node.depth === 1) throw new Error('Markdown 正文标题从二级标题开始。');
    const text = toString(node, { includeHtml: false }).trim();
    const id = slugger.slug(slugText(text) ? text : 'section');
    node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id, tabIndex: -1 } };
    headings.push({ id, text: text || '章节', depth: node.depth });
  });

  return headings;
}

export function inspectMarkdown(source: string): { headings: MarkdownHeading[] } {
  return { headings: assignHeadingIds(markdownParser.parse(source)) };
}

function prepareMarkdown(tree: MarkdownRoot, resolve: ResolveMarkdownUrl): void {
  const definitions = new Map<string, Definition>();
  visit(tree, 'definition', (definition) => {
    const id = definition.identifier.toUpperCase();
    if (!definitions.has(id)) definitions.set(id, definition);
  });

  visit(tree, (node) => {
    const isImage = node.type === 'image' || node.type === 'imageReference';
    const isLink = node.type === 'link' || node.type === 'linkReference';
    if (!isImage && !isLink) return;
    const url = 'url' in node ? node.url : definitions.get(node.identifier.toUpperCase())?.url;
    if (url === undefined) return;

    if (isImage) {
      const alt = node.alt?.trim();
      if (!alt) throw new Error('Markdown 图片缺少替代文本。');
      node.data = {
        ...node.data,
        hProperties: {
          ...node.data?.hProperties,
          src: resolve(url, 'image', alt),
          loading: 'lazy',
          decoding: 'async',
        },
      };
      return;
    }

    const href = resolve(url, 'link', toString(node, { includeHtml: false }));
    const external = /^https?:\/\//i.test(href);
    node.data = {
      ...node.data,
      hProperties: {
        ...node.data?.hProperties,
        href,
        ...(external && { rel: ['noopener', 'noreferrer'] }),
      },
    };
  });

  visit(tree, 'code', (node) => {
    if (node.lang?.toLowerCase() !== 'mermaid') return;
    node.lang = undefined;
    node.data = { ...node.data, hProperties: { dataMermaidSource: '' } };
  });
}

function prepareReadingBlocks() {
  return (tree: HtmlRoot) => {
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName === 'pre') node.properties.tabIndex = 0;
      if (node.tagName !== 'table' || index === undefined || !parent) return;
      parent.children[index] = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['table-scroll'], tabIndex: 0, role: 'region', ariaLabel: '表格' },
        children: [node],
      };
      return SKIP;
    });
  };
}

export async function renderMarkdown(
  source: string,
  resolve: ResolveMarkdownUrl,
  sectionStarts?: number[],
): Promise<{ html: string; headings: MarkdownHeading[] }> {
  const processor = markdownParser()
    .use(remarkRehype, { allowDangerousHtml: false, footnoteLabel: '注释' })
    .use(rehypeKatex, { trust: false })
    .use(rehypeShiki, {
      themes: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' },
      defaultColor: false,
      fallbackLanguage: 'text',
      lazy: true,
    })
    .use(prepareReadingBlocks)
    .use(rehypeStringify);
  const tree = processor.parse(source);
  const headings = assignHeadingIds(tree);
  prepareMarkdown(tree, resolve);
  const htmlTree = await processor.run(tree);
  if (sectionStarts?.length) groupSections(htmlTree, sectionStarts);
  return { html: processor.stringify(htmlTree), headings };
}

// The two authored About files share heading IDs, references and footnotes.
// Only their injected titles start a layout row. Author-written H2s stay in the body.
function groupSections(tree: HtmlRoot, starts: number[]): void {
  const nodes = tree.children;
  tree.children = [];
  let body: HtmlElement | undefined;
  for (const node of nodes) {
    if (node.type === 'element' && node.tagName === 'h2' && starts.includes(node.position?.start.offset ?? -1)) {
      body = { type: 'element', tagName: 'div', properties: { className: ['reader-prose'] }, children: [] };
      tree.children.push({ type: 'element', tagName: 'section', properties: { className: ['about-row'] }, children: [node, body] });
    } else if (body && node.type !== 'doctype') {
      body.children.push(node);
    } else {
      tree.children.push(node);
    }
  }
}
