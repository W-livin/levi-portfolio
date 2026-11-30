type Theme = 'dark' | 'light';

const storageKey = 'levi-portfolio-theme';

function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme);
}

function restoreTheme(key: string, fallback: Theme, apply: (theme: Theme) => void): void {
  let theme = fallback;
  try {
    theme = localStorage.getItem(key) === 'light' ? 'light' : 'dark';
  } catch {
    // Use the default on first load or retain the active page theme on restore.
  }
  apply(theme);
}

// Run these self-contained functions before the page content is parsed.
export const themeBootstrap = `(${restoreTheme.toString()})(${JSON.stringify(storageKey)}, 'dark', ${applyTheme.toString()});`;

export function startThemeToggle(): void {
  const button = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
  if (!button) return;

  const currentTheme = (): Theme => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  const updateButton = (theme: Theme) => button.setAttribute('aria-pressed', String(theme === 'light'));
  const setTheme = (theme: Theme) => {
    applyTheme(theme);
    updateButton(theme);
  };

  updateButton(currentTheme());
  button.hidden = false;

  button.addEventListener('click', () => {
    const next = currentTheme() === 'light' ? 'dark' : 'light';
    setTheme(next);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // The active page can still switch themes without persistent storage.
    }
  });

  window.addEventListener('pageshow', ({ persisted }) => {
    if (persisted) restoreTheme(storageKey, currentTheme(), setTheme);
  });
}
