// Scroll only the sidebar, so revealing its current item never moves the article.
function revealCurrent(panel: HTMLDetailsElement): void {
  if (!panel.open || panel.scrollHeight <= panel.clientHeight) return;
  const link = panel.querySelector<HTMLAnchorElement>('a[aria-current]');
  if (!link) return;
  const bounds = panel.getBoundingClientRect();
  const item = link.getBoundingClientRect();
  const top = bounds.top + (panel.querySelector('summary')?.offsetHeight ?? 0);
  if (item.top < top) panel.scrollTop += item.top - top;
  else if (item.bottom > bounds.bottom) panel.scrollTop += item.bottom - bounds.bottom;
}

export function startDocumentReader(): void {
  const reader = document.querySelector('.reader');
  if (!reader) return;

  for (const panel of reader.querySelectorAll<HTMLDetailsElement>('details[data-reader-fold]')) {
    const compact = window.matchMedia(panel.dataset.readerFold!);
    const setDefault = () => { panel.open = !compact.matches; };
    setDefault();
    revealCurrent(panel);
    panel.addEventListener('toggle', () => revealCurrent(panel));
    compact.addEventListener('change', setDefault);
  }

  const toc = reader.querySelector<HTMLDetailsElement>('.reader-toc');
  if (!toc) return;
  const chapters = Array.from(toc.querySelectorAll<HTMLAnchorElement>('a[data-reader-anchor]')).flatMap((link) => {
    const heading = document.getElementById(link.dataset.readerAnchor!);
    return heading ? [{ heading, link }] : [];
  });
  if (!chapters.length) return;

  let current: HTMLAnchorElement | undefined;
  let frame = 0;
  function updateChapter() {
    frame = 0;
    const root = document.documentElement;
    const top = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    const atEnd = Math.ceil(window.scrollY + root.clientHeight) >= root.scrollHeight;
    const scrollable = root.scrollHeight > root.clientHeight;
    let selected = chapters[0];
    for (const chapter of chapters) {
      const y = chapter.heading.getBoundingClientRect().top;
      if (y <= top + 2 || (scrollable && atEnd)) selected = chapter;
      // A native fragment jump can stop short when the target is near the end.
      if (atEnd && y >= top - 2 && chapter.heading.matches(':target')) {
        selected = chapter;
        break;
      }
      if (!atEnd && y > top + 2) break;
    }
    if (selected.link !== current) {
      current?.removeAttribute('aria-current');
      selected.link.setAttribute('aria-current', 'location');
      current = selected.link;
      revealCurrent(toc!);
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(updateChapter);
  }

  toc.addEventListener('click', (event) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest('a[data-reader-anchor]')
      && window.matchMedia(toc.dataset.readerFold!).matches) toc.open = false;
  });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', schedule);
  window.addEventListener('pageshow', schedule);
  new ResizeObserver(schedule).observe(reader);
  schedule();
}
