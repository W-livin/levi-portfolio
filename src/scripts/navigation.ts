const compactProperty = '--nav-compact';

for (const root of document.querySelectorAll<HTMLElement>('[data-nav-root]')) {
  const toggle = root.querySelector<HTMLButtonElement>('[data-nav-toggle]');
  const panel = root.querySelector<HTMLElement>('[data-nav-panel]');
  if (!toggle || !panel) continue;
  root.setAttribute('data-nav-enhanced', '');

  let compact = false;
  let expanded = false;

  const setExpanded = (open: boolean) => {
    expanded = open;
    toggle.setAttribute('aria-expanded', String(open));
    if (compact && !open && panel.contains(document.activeElement)) {
      toggle.focus({ preventScroll: true });
    }
    panel.hidden = compact && !open;
  };

  const syncLayout = () => {
    const nextCompact = getComputedStyle(root).getPropertyValue(compactProperty).trim() === '1';
    if (compact === nextCompact) return;

    compact = nextCompact;
    if (compact) toggle.hidden = false;
    setExpanded(false);

    if (!compact) {
      if (document.activeElement === toggle) {
        const destination = panel.querySelector<HTMLAnchorElement>('a[aria-current]')
          ?? panel.querySelector<HTMLAnchorElement>('a[href]');
        destination?.focus({ preventScroll: true });
      }
      toggle.hidden = true;
    }
  };

  toggle.addEventListener('click', () => {
    if (compact) setExpanded(!expanded);
  });

  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !compact || !expanded || event.defaultPrevented) return;
    const focus = document.activeElement;
    if (focus !== toggle && !panel.contains(focus)) return;

    event.preventDefault();
    setExpanded(false);
  });

  root.addEventListener('focusout', (event) => {
    if (compact && expanded && event.relatedTarget instanceof Node && !root.contains(event.relatedTarget)) {
      setExpanded(false);
    }
  });

  document.addEventListener('click', (event) => {
    if (compact && expanded && event.target instanceof Node && !root.contains(event.target)) {
      setExpanded(false);
    }
  });

  syncLayout();
  window.addEventListener('resize', syncLayout, { passive: true });
}
