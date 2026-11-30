import { sections } from '../lib/sections.ts';

type Section = (typeof sections)[number]['name'];
type Result = {
  url: string;
  excerpt: string;
  meta: { title?: string; description?: string };
};
type Match = { data: () => Promise<Result> };
type PagefindModule = {
  createInstance(options: { baseUrl: string }): {
    search(query: string, options: { filters?: { section: Section } }): Promise<{ results: Match[] }>;
  };
};

const pageSize = 10;

function resultRow(result: Result, base: string): HTMLLIElement {
  const url = new URL(result.url, location.origin);
  const relativePath = `/${url.pathname.slice(base.length)}`;
  const section = sections.find(({ path }) => relativePath.startsWith(path));
  if (url.origin !== location.origin || !url.pathname.startsWith(base) || !section || !result.meta.title) {
    throw new Error('Invalid Pagefind result');
  }

  const trail = relativePath.slice(section.path.length).split('/').filter(Boolean);
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = url.href;
  const title = document.createElement('strong');
  title.textContent = result.meta.title;
  const path = document.createElement('span');
  path.className = 'site-search__path';
  path.textContent = [section.name, ...trail].join(' / ');
  const excerpt = document.createElement('span');
  excerpt.className = 'site-search__excerpt';
  // Pagefind escapes the indexed text before adding its own <mark> elements.
  if (result.excerpt) excerpt.innerHTML = result.excerpt;
  else excerpt.textContent = result.meta.description ?? '';
  link.append(title, path, excerpt);
  item.append(link);
  return item;
}

export function startSiteSearch(): void {
  const dialogElement = document.querySelector<HTMLDialogElement>('#site-search');
  const toggle = document.querySelector<HTMLButtonElement>('[data-search-toggle]');
  if (!dialogElement?.showModal || !toggle) return;

  const dialog = dialogElement;
  const input = dialog.querySelector<HTMLInputElement>('input[type="search"]')!;
  const status = dialog.querySelector<HTMLParagraphElement>('[data-search-status]')!;
  const results = dialog.querySelector<HTMLOListElement>('[data-search-results]')!;
  const scroll = dialog.querySelector<HTMLElement>('[data-search-scroll]')!;
  const more = dialog.querySelector<HTMLButtonElement>('[data-search-more]')!;
  const filters = Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-search-section]'));
  const base = dialog.dataset.searchBase ?? '/';
  const available = dialog.dataset.searchAvailable === 'true';
  let loadIndex: Promise<ReturnType<PagefindModule['createInstance']>> | undefined;
  let section: Section | '' = '';
  let returnFocus: HTMLElement | null = null;
  let timer: number | undefined;
  let version = 0;
  let matches: Match[] = [];
  let displayed = 0;

  function index() {
    if (!loadIndex) {
      const moduleUrl = `${base}pagefind/pagefind.js`;
      loadIndex = (import(/* @vite-ignore */ moduleUrl) as Promise<PagefindModule>)
        .then((module) => module.createInstance({ baseUrl: base }));
    }
    return loadIndex;
  }

  async function appendResults(request: number): Promise<void> {
    const data = await Promise.all(matches.slice(displayed, displayed + pageSize).map((match) => match.data()));
    if (!dialog.open || request !== version) return;
    const rows = data.map((result) => resultRow(result, base));
    const focusMore = document.activeElement === more;
    results.append(...rows);
    displayed += rows.length;
    more.hidden = displayed >= matches.length;
    more.removeAttribute('aria-disabled');
    status.textContent = displayed < matches.length
      ? `找到 ${matches.length} 项结果，已显示 ${displayed} 项。`
      : `找到 ${matches.length} 项结果。`;
    if (focusMore) rows[0]?.querySelector('a')?.focus();
  }

  async function run(query: string, filter: Section | '', request: number): Promise<void> {
    try {
      const pagefind = await index();
      if (!dialog.open || request !== version) return;
      const found = await pagefind.search(query, filter ? { filters: { section: filter } } : {});
      if (!dialog.open || request !== version) return;
      matches = found.results;
      if (matches.length) await appendResults(request);
      else status.textContent = '未找到匹配内容。试试其他关键词或栏目。';
    } catch {
      if (dialog.open && request === version) status.textContent = '搜索索引暂不可用，请刷新页面后重试。';
    }
  }

  function refresh(delay = 0, composing = false): void {
    const request = ++version;
    window.clearTimeout(timer);
    const query = input.value.trim();
    matches = [];
    displayed = 0;
    results.replaceChildren();
    scroll.scrollTop = 0;
    more.hidden = true;
    more.removeAttribute('aria-disabled');
    if (!available) {
      status.textContent = '暂无已发布的可搜索内容。';
    } else if (!query || composing) {
      status.textContent = '输入关键词开始搜索。';
    } else {
      status.textContent = '正在搜索…';
      const filter = section;
      timer = window.setTimeout(() => { void run(query, filter, request); }, delay);
    }
  }

  function open(trigger: Element | null): void {
    if (dialog.open) return;
    returnFocus = trigger instanceof HTMLElement ? trigger : null;
    dialog.showModal();
    input.focus();
    input.select();
    refresh();
  }

  toggle.hidden = false;
  toggle.addEventListener('click', () => open(toggle));
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    window.clearTimeout(timer);
    ++version;
    const destination = returnFocus?.isConnected && returnFocus.getClientRects().length > 0 && returnFocus !== document.body
      ? returnFocus : toggle;
    destination.focus({ preventScroll: true });
    returnFocus = null;
  });
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      open(document.activeElement);
    }
  });

  input.addEventListener('input', (event) => refresh(150, (event as InputEvent).isComposing));
  input.addEventListener('compositionend', () => refresh(150));
  for (const button of filters) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      section = (button.dataset.searchSection ?? '') as Section | '';
      for (const filter of filters) filter.setAttribute('aria-pressed', String(button === filter));
      refresh();
    });
  }

  more.addEventListener('click', async () => {
    if (more.hasAttribute('aria-disabled')) return;
    const request = version;
    more.setAttribute('aria-disabled', 'true');
    try {
      await appendResults(request);
    } catch {
      if (dialog.open && request === version) {
        more.removeAttribute('aria-disabled');
        status.textContent = '其余结果暂不可用，请重试。';
      }
    }
  });

  dialog.addEventListener('keydown', (event) => {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
      return;
    }
    const links = Array.from(results.querySelectorAll('a'));
    if (!links.length) return;
    const active = links.findIndex((link) => link === event.target);
    const fromInput = event.target === input;
    if (fromInput && event.key === 'Enter') {
      event.preventDefault();
      links[0].click();
    } else if ((fromInput || active >= 0) && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      const next = fromInput ? (event.key === 'ArrowDown' ? 0 : links.length - 1)
        : (active + (event.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
      links[next].focus();
    }
  });
  results.addEventListener('click', (event) => {
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.target instanceof Element
      && event.target.closest('a')) dialog.close();
  });
}
