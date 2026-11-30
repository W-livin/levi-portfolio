import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { homeBootBootstrap } from '../src/scripts/home-boot.ts';

const welcome = "Welcome to Levi's Portfolio";
const storageKey = 'levi-portfolio.home-boot';

function runBoot({ hash = '', seen = false, reduced = false, storageBlocked = false } = {}) {
  const dialog = new EventTarget();
  dialog.dataset = { state: 'idle' };
  dialog.open = false;
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  const button = new EventTarget();
  button.focus = () => {};
  const text = { textContent: '' };
  const prompt = { hidden: false };
  let menuFocused = false;
  const firstLink = { focus: () => { menuFocused = true; } };

  const elements = {
    '[data-home-boot]': dialog,
    '[data-home-boot-text]': text,
    '[data-home-boot-enter]': button,
    '[data-home-boot-prompt]': prompt,
    '[data-home-menu-first]': firstLink,
  };
  const querySelector = (selector) => elements[selector] ?? null;
  dialog.querySelector = querySelector;
  const storage = new Map(seen ? [[storageKey, '1']] : []);
  const pendingIntervals = new Set();
  const pendingTimeouts = new Set();
  const addTimer = (timers) => (callback, delay) => {
    const timer = { callback, delay };
    timers.add(timer);
    return timer;
  };

  const browser = {
    location: { hash },
    matchMedia: () => ({ matches: reduced }),
    sessionStorage: {
      getItem(key) {
        if (storageBlocked) throw new Error('Storage unavailable');
        return storage.get(key) ?? null;
      },
      setItem: (key, value) => storage.set(key, value),
    },
    setInterval: addTimer(pendingIntervals),
    clearInterval: (timer) => pendingIntervals.delete(timer),
    setTimeout: addTimer(pendingTimeouts),
    clearTimeout: (timer) => pendingTimeouts.delete(timer),
  };

  runInNewContext(homeBootBootstrap, { document: { querySelector }, window: browser, ...browser });
  return { dialog, button, text, storage, pendingIntervals, pendingTimeouts, menuFocused: () => menuFocused };
}

test('home opening types the exact welcome and becomes ready in 2–3 seconds', () => {
  const { dialog, text, pendingIntervals } = runBoot();
  assert.equal(dialog.open, true);
  assert.equal(dialog.dataset.state, 'typing');
  assert.equal(pendingIntervals.size, 1);
  const [timer] = pendingIntervals;
  timer.callback();
  assert.ok(text.textContent.length < welcome.length && welcome.startsWith(text.textContent));
  let ticks = 1;
  while (pendingIntervals.size > 0 && ticks < 40) {
    ticks++;
    timer.callback();
  }
  assert.equal(dialog.dataset.state, 'ready');
  assert.equal(text.textContent, welcome);
  assert.equal(pendingIntervals.size, 0);
  assert.ok(ticks * timer.delay >= 2_000 && ticks * timer.delay <= 3_000);
});

test('click skips typing, completes the session once, and transfers focus to the menu', () => {
  const { dialog, button, storage, pendingIntervals, pendingTimeouts, menuFocused } = runBoot();
  button.dispatchEvent(new Event('click'));
  button.dispatchEvent(new Event('click'));
  assert.equal(dialog.dataset.state, 'exiting');
  assert.equal(storage.has(storageKey), false);
  assert.equal(pendingIntervals.size, 0);
  assert.equal(pendingTimeouts.size, 1);
  const [finish] = pendingTimeouts;
  assert.ok(finish.delay >= 200 && finish.delay <= 350);
  finish.callback();
  assert.equal(storage.get(storageKey), '1');
  assert.equal(dialog.dataset.state, 'done');
  assert.equal(dialog.open, false);
  assert.equal(menuFocused(), true);
});

test('home opening yields to session completion, the menu anchor, reduced motion, or blocked storage', () => {
  for (const options of [{ seen: true }, { hash: '#main-content' }, { reduced: true }, { storageBlocked: true }]) {
    const { dialog, pendingIntervals } = runBoot(options);
    assert.equal(dialog.open, false, JSON.stringify(options));
    assert.equal(dialog.dataset.state, 'done', JSON.stringify(options));
    assert.equal(pendingIntervals.size, 0);
  }
});
