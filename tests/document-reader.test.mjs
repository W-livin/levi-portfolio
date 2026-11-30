import assert from 'node:assert/strict';
import test from 'node:test';
import { startDocumentReader } from '../src/scripts/document-reader.ts';

test('reader folds each panel at its breakpoint and tracks chapters including a clamped deep link', (t) => {
  const window = new EventTarget();
  const root = { clientHeight: 800, scrollHeight: 2400 };
  const locations = [220, 900, 2080, 2200];
  const links = locations.map((_, i) => ({
    dataset: { readerAnchor: 'chapter-' + i },
    setAttribute(key, value) { this[key] = value; },
    removeAttribute(key) { delete this[key]; },
  }));
  let target;
  const headings = new Map(links.map((link, i) => [link.dataset.readerAnchor, {
    matches: () => link === target,
    getBoundingClientRect: () => ({ top: locations[i] - window.scrollY }),
  }]));
  const queries = ['(max-width: 47.99rem)', '(max-width: 70rem)'];
  const panels = queries.map((query) => Object.assign(new EventTarget(), {
    dataset: { readerFold: query }, clientHeight: 120, scrollHeight: 120,
  }));
  const media = new Map(queries.map((query) => [query, Object.assign(new EventTarget(), { matches: false })]));
  window.matchMedia = (query) => media.get(query);
  window.scrollY = 0;
  panels[1].querySelectorAll = () => links;
  const reader = { querySelectorAll: () => panels, querySelector: () => panels[1] };
  let frame;
  const globals = {
    window,
    document: { documentElement: root, querySelector: () => reader, getElementById: (id) => headings.get(id) },
    getComputedStyle: () => ({ scrollPaddingTop: '80px' }),
    ResizeObserver: class { observe() {} },
    requestAnimationFrame: (callback) => { frame = callback; return 1; },
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else delete globalThis[key];
    });
  }
  startDocumentReader();
  frame();
  const active = () => links.filter((link) => link['aria-current'] === 'location');
  assert.deepEqual(active(), [links[0]]);
  assert.deepEqual(panels.map((p) => p.open), [true, true]);
  for (const [i, expected] of [[1, [true, false]], [0, [false, false]]]) {
    const query = media.get(queries[i]);
    query.matches = true;
    query.dispatchEvent(new Event('change'));
    assert.deepEqual(panels.map((p) => p.open), expected);
  }
  window.scrollY = 850;
  window.dispatchEvent(new Event('scroll'));
  frame();
  assert.deepEqual(active(), [links[1]]);
  window.scrollY = 1600;
  target = links[2];
  window.dispatchEvent(new Event('hashchange'));
  frame();
  assert.deepEqual(active(), [links[2]], 'Keep the linked chapter active when it cannot reach the viewport top');
  target = undefined;
  window.dispatchEvent(new Event('scroll'));
  frame();
  assert.deepEqual(active(), [links[3]]);
});
