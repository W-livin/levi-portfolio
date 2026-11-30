export function startHomeBoot(): void {
  const modal = document.querySelector<HTMLDialogElement>('[data-home-boot]');
  if (!modal) return;
  const dialog = modal;

  const text = dialog.querySelector<HTMLElement>('[data-home-boot-text]');
  const enter = dialog.querySelector<HTMLButtonElement>('[data-home-boot-enter]');
  const prompt = dialog.querySelector<HTMLElement>('[data-home-boot-prompt]');
  if (!text || !enter || !prompt) return;

  const storageKey = 'levi-portfolio.home-boot';
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches || window.location.hash === '#main-content' || typeof dialog.showModal !== 'function') {
    dialog.dataset.state = 'done';
    return;
  }

  try {
    if (sessionStorage.getItem(storageKey) === '1') {
      dialog.dataset.state = 'done';
      return;
    }
  } catch {
    dialog.dataset.state = 'done';
    return;
  }

  const welcome = "Welcome to Levi's Portfolio";
  let characterCount = 0;
  let typeTimer = 0;
  let exitTimer = 0;

  function finish(remember: boolean): void {
    window.clearInterval(typeTimer);
    window.clearTimeout(exitTimer);
    motion.removeEventListener?.('change', onMotionChange);
    dialog.close();
    dialog.dataset.state = 'done';
    if (remember) {
      try {
        sessionStorage.setItem(storageKey, '1');
      } catch {
        // The menu is available even if storage became unwritable.
      }
    }
    document.querySelector<HTMLElement>('[data-home-menu-first]')?.focus({ preventScroll: true });
  }

  function exit(): void {
    if (dialog.dataset.state !== 'typing' && dialog.dataset.state !== 'ready') return;
    window.clearInterval(typeTimer);
    dialog.dataset.state = 'exiting';
    exitTimer = window.setTimeout(() => finish(true), 250);
  }

  function onMotionChange(event: MediaQueryListEvent): void {
    if (event.matches) finish(dialog.dataset.state === 'exiting');
  }

  try {
    dialog.dataset.state = 'typing';
    dialog.showModal();
  } catch {
    dialog.dataset.state = 'done';
    return;
  }

  enter.addEventListener('click', exit);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) exit();
  });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    exit();
  });
  motion.addEventListener?.('change', onMotionChange);
  enter.focus({ preventScroll: true });

  typeTimer = window.setInterval(() => {
    characterCount += 1;
    text.textContent = welcome.slice(0, characterCount);
    if (characterCount === welcome.length) {
      window.clearInterval(typeTimer);
      dialog.dataset.state = 'ready';
      prompt.textContent = 'Click to Enter';
    }
  }, 90);
}

// The controller is self-contained so it can run before the browser parses the menu.
export const homeBootBootstrap = `(${startHomeBoot.toString()})();`;
