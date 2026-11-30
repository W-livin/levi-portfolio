export async function startMermaid(): Promise<void> {
  const diagrams = Array.from(document.querySelectorAll<HTMLElement>('pre > code[data-mermaid-source]'))
    .map((code) => ({
      pre: code.parentElement!,
      source: code.textContent?.trim() ?? '',
      region: undefined as HTMLDivElement | undefined,
      details: undefined as HTMLDetailsElement | undefined,
    })).filter(({ source }) => source);
  if (!diagrams.length) return;

  if (typeof IntersectionObserver === 'function') {
    await new Promise<void>((resolve) => {
      const observer = new IntersectionObserver((entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        observer.disconnect();
        resolve();
      }, { rootMargin: '120px 0px' });
      for (const { pre } of diagrams) observer.observe(pre);
    });
  }

  try {
    const { default: mermaid } = await import('mermaid');
    const root = document.documentElement;
    const readTheme = () => root.dataset.theme === 'light' ? 'default' : 'dark';
    let renderedTheme: string | undefined;
    let rendering = false;

    // Mermaid configuration is shared. Finish the current pass before changing themes.
    async function render() {
      if (rendering) return;
      rendering = true;
      try {
        while (renderedTheme !== readTheme()) {
          const theme = readTheme();
          mermaid.initialize({
            startOnLoad: false, securityLevel: 'strict', htmlLabels: false,
            suppressErrorRendering: true, theme,
            secure: ['secure', 'securityLevel', 'startOnLoad', 'maxTextSize', 'maxEdges',
              'suppressErrorRendering', 'htmlLabels', 'theme', 'themeCSS'],
          });
          for (const [index, diagram] of diagrams.entries()) {
            if (readTheme() !== theme) break;
            try {
              const { svg } = await mermaid.render(`portfolio-mermaid-${index + 1}`, diagram.source);
              const image = await diagramImage(svg);
              if (readTheme() !== theme) break;
              if (!diagram.region) {
                diagram.region = document.createElement('div');
                diagram.region.className = 'diagram-scroll';
                diagram.region.tabIndex = 0;
                diagram.region.setAttribute('role', 'region');
                diagram.region.setAttribute('aria-label', image.alt);
                diagram.details = document.createElement('details');
                const summary = document.createElement('summary');
                summary.textContent = '查看流程图源码';
                diagram.details.append(summary);
                diagram.pre.before(diagram.region, diagram.details);
                diagram.details.append(diagram.pre);
              }
              diagram.region.replaceChildren(image);
            } catch {
              // On initial failure the original fence remains in place.
              if (diagram.details) diagram.details.open = true;
              diagram.region?.replaceChildren();
            }
          }
          renderedTheme = theme;
        }
      } finally {
        rendering = false;
      }
    }

    new MutationObserver(() => { void render(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    await render();
  } catch {
    // The fenced source also remains usable if the optional bundle cannot load.
  }
}

async function diagramImage(svg: string): Promise<HTMLImageElement> {
  const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const title = parsed.querySelector('title')?.textContent?.trim();
  const description = parsed.querySelector('desc')?.textContent?.trim();
  const image = new Image();
  image.className = 'mermaid-diagram';
  image.alt = [title || '流程图', description].filter(Boolean).join('。');
  const viewBox = parsed.documentElement.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number);
  if (viewBox?.length === 4 && viewBox[2] > 0 && viewBox[3] > 0) {
    image.width = Math.ceil(viewBox[2]);
    image.height = Math.ceil(viewBox[3]);
  }
  // Image mode isolates the SVG markup from the page DOM.
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}
