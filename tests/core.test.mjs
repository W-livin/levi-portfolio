import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeBase, withBase } from '../src/lib/urls.ts';
import { startThemeToggle } from '../src/scripts/theme.ts';

test('normalizes the Pages project prefix and accepts root', () => {
  assert.equal(normalizeBase(undefined), '/');
  assert.equal(normalizeBase('/levi-portfolio'), '/levi-portfolio/');
  assert.equal(normalizeBase('/levi-portfolio/'), '/levi-portfolio/');
  assert.throws(() => normalizeBase('//example.com'), /Invalid site base/);
  assert.throws(() => normalizeBase('/a/../b'), /Invalid site base/);
});

test('applies a base once and preserves query, anchor, and external links', () => {
  const base = '/levi-portfolio/';
  assert.equal(withBase('/', base), base);
  assert.equal(withBase('/research/sifu/?view=notes#架势', base), '/levi-portfolio/research/sifu/?view=notes#架势');
  assert.equal(withBase('/levi-portfolio/research/', base), '/levi-portfolio/research/');
  assert.equal(withBase('/levi-portfolio?view=notes', base), '/levi-portfolio?view=notes');
  assert.equal(withBase('/research/', '/'), '/research/');
  assert.equal(withBase('https://example.com/', base), 'https://example.com/');
  assert.equal(withBase('#toc', base), '#toc');
});

test('recovers the latest theme when a cached inner page returns', (context) => {
  const root = { dataset: { theme: 'dark' } };
  const meta = { setAttribute: (key, value) => { meta[key] = value; } };
  const button = new EventTarget();
  button.setAttribute = (key, value) => { button[key] = value; };
  const window = new EventTarget();
  let stored = 'light';
  let storageBlocked = false;
  const globals = {
    window,
    document: {
      documentElement: root,
      querySelector: (selector) => selector === '[data-theme-toggle]' ? button : meta,
    },
    localStorage: {
      getItem: () => {
        if (storageBlocked) throw new Error('Storage unavailable');
        return stored;
      },
    },
  };

  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    context.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else delete globalThis[key];
    });
  }

  startThemeToggle();
  window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: false }));
  assert.equal(root.dataset.theme, 'dark');

  window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
  assert.equal(root.dataset.theme, 'light');
  assert.equal(meta.content, 'light');
  assert.equal(button['aria-pressed'], 'true');

  stored = 'dark';
  storageBlocked = true;
  window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
  assert.equal(root.dataset.theme, 'light');
  assert.equal(button['aria-pressed'], 'true');
});
