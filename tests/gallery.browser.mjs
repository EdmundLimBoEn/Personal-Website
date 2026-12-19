import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { before, after, test } from 'node:test';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';

let browser;
let server;
const baseURL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3187';
before(async () => {
  if (!process.env.TEST_BASE_URL) {
    server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3187'], {
      stdio: 'ignore',
    });
    for (let attempt = 0; ; attempt++) {
      if (server.exitCode !== null) throw new Error('Local test server could not start.');
      try { if ((await fetch(baseURL)).ok) break; } catch {}
      if (attempt === 120) throw new Error('Build the app before running tests (bun run build).');
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  });
});
after(async () => {
  await browser?.close();
  server?.kill();
});

async function withPage({ effects = false, ...options }, run) {
  const context = await browser.newContext({ baseURL, ...options });
  try {
    if (effects) await context.addInitScript(() => localStorage.setItem('motion-fx', '1'));
    await run(await context.newPage());
  } finally {
    await context.close();
  }
}

test('opt-in motion modal isolates background wheel scrolling and restores scrolling on close', async () => {
  await withPage({ effects: true, reducedMotion: 'no-preference', hasTouch: false, viewport: { width: 1000, height: 600 } }, async page => {
    await page.goto('/photos/football');
    await page.waitForFunction(() => document.documentElement.classList.contains('lenis'));
    await page.mouse.move(500, 300);
    await page.mouse.wheel(0, 200);
    await page.waitForFunction(() => window.scrollY > 0);
    const opener = page.getByRole('button', { name: /^Open photo 1 of/ });
    for (const close of ['Escape', 'button']) {
      await opener.click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      await page.waitForTimeout(500);
      const position = await page.evaluate(() => window.scrollY);
      await dialog.locator('img').hover();
      for (const delta of [350, -350]) {
        await page.mouse.wheel(0, delta);
        await page.waitForTimeout(500);
        assert.equal(await page.evaluate(() => window.scrollY), position);
      }
      if (close === 'Escape') await page.keyboard.press('Escape');
      else await dialog.getByRole('button', { name: 'Close photo' }).click();
      await dialog.waitFor({ state: 'detached' });
      const afterClose = await page.evaluate(() => window.scrollY);
      await page.mouse.move(500, 300);
      await page.mouse.wheel(0, 200);
      await page.waitForFunction(previous => window.scrollY > previous, afterClose);
    }
  });
});

test('opt-in motion desktop gallery restores native modal cursors', async () => {
  await withPage({ effects: true, reducedMotion: 'no-preference', hasTouch: false }, async page => {
    await page.goto('/photos/football');
    await page.waitForFunction(() => document.body.classList.contains('has-custom-cursor'));
    assert.equal(await page.evaluate(() => matchMedia('(pointer: fine)').matches), true);
    const opener = page.getByRole('button', { name: /^Open photo 1 of/ });
    assert.equal(await opener.evaluate(el => getComputedStyle(el).cursor), 'none');
    await opener.click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    assert.equal(await dialog.evaluate(el => el.matches(':modal')), true);
    assert.equal(await dialog.evaluate(el => getComputedStyle(el).cursor), 'default');
    assert.equal(await dialog.locator('img').evaluate(el => getComputedStyle(el).cursor), 'default');
    for (const button of await dialog.getByRole('button').all()) {
      await button.hover();
      assert.equal(await button.evaluate(el => getComputedStyle(el).cursor), 'pointer');
    }
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    assert.equal(await opener.evaluate(el => getComputedStyle(el).cursor), 'none');
  });
});

test('gallery contains focus, blocks background focus, navigates and restores the opener', async () => {
  await withPage({ reducedMotion: 'reduce' }, async page => {
    await page.goto('/photos/football');
    const opener = page.getByRole('button', { name: /^Open photo 2 of/ });
    await opener.click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    assert.equal(await page.getByRole('button', { name: 'Close photo' }).evaluate(el => el === document.activeElement), true);
    assert.equal(await dialog.evaluate(el => el.matches(':modal')), true);
    await page.getByRole('button', { name: 'Extra effects' }).evaluate(el => el.focus());
    assert.equal(await dialog.evaluate(el => el.contains(document.activeElement)), true);
    for (const key of ['Shift+Tab', 'Tab', 'Tab', 'Tab', 'Tab', 'Tab']) {
      await page.keyboard.press(key);
      assert.equal(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest('dialog')), true);
    }
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => document.querySelector('dialog').textContent.includes('03/'));
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(() => document.querySelector('dialog').textContent.includes('02/'));
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    assert.equal(await opener.evaluate(el => el === document.activeElement), true);
    await opener.click();
    await page.getByRole('button', { name: 'Close photo' }).click();
    assert.equal(await opener.evaluate(el => el === document.activeElement), true);
    assert.equal(await page.evaluate(() => document.body.style.overflow), '');
  });
});

test('live reduced-motion changes stop and restart the cursor and smooth scrolling', async () => {
  await withPage({ effects: true, reducedMotion: 'no-preference', hasTouch: false }, async page => {
    await page.goto('/photos/football');
    const waitForMotion = enabled => page.waitForFunction(expected =>
      document.body.classList.contains('has-custom-cursor') === expected &&
      !!document.querySelector('.vf-cursor') === expected &&
      document.documentElement.classList.contains('lenis') === expected,
    enabled);
    await waitForMotion(true);
    for (let cycle = 0; cycle < 2; cycle++) {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await waitForMotion(false);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await waitForMotion(true);
    }
  });
});

test('Darkroom stops drawing offscreen and resumes when it returns', async t => {
  await withPage({ effects: true, reducedMotion: 'no-preference', viewport: { width: 900, height: 610 } }, async page => {
    if (!await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))) {
      return t.skip('Measuring the Darkroom renderer requires WebGL2');
    }
    await page.addInitScript(() => {
      localStorage.setItem('hero-paused', '1');
      const draw = WebGL2RenderingContext.prototype.drawElements;
      WebGL2RenderingContext.prototype.drawElements = function (...args) {
        this.canvas.draws = (this.canvas.draws ?? 0) + 1;
        return draw.apply(this, args);
      };
    });
    await page.goto('/');
    const center = locator => locator.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await center(page.locator('#photography'));
    const gravity = page.getByRole('button', { name: 'Gravity' });
    const canvas = page.locator('section').filter({ has: gravity }).locator('canvas');
    await center(canvas);
    await page.waitForFunction(() => document.querySelector('main canvas')?.draws > 0);
    await gravity.click();
    assert.equal(await gravity.getAttribute('aria-pressed'), 'false');

    const draws = () => canvas.evaluate(async el => {
      const before = el.draws;
      for (let i = 0; i < 8; i++) await new Promise(requestAnimationFrame);
      return el.draws - before;
    });
    assert.ok(await draws() > 0);
    await center(page.locator('footer'));
    assert.ok(await canvas.evaluate(el => el.getBoundingClientRect().bottom < -innerHeight * 0.15));
    await draws(); // Let the intersection observer deliver the visibility change.
    assert.equal(await draws(), 0);
    await center(canvas);
    await page.waitForFunction(previous => document.querySelector('main canvas')?.draws > previous,
      await canvas.evaluate(el => el.draws));
    assert.ok(await draws() > 0);
    assert.equal(await gravity.getAttribute('aria-pressed'), 'false');
  });
});

test('particles run by default, react to the pointer and pause without disabling the prints', async () => {
  await withPage({ viewport: { width: 1280, height: 810 }, reducedMotion: 'no-preference' }, async page => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (type.startsWith('webgl')) window.triedWebGL = true;
        return getContext.call(this, type, ...args);
      };
    });
    await page.goto('/');
    const hero = page.locator('section[aria-labelledby="name"]');
    const field = hero.locator('canvas');
    const deck = page.getByRole('group', { name: 'Featured albums' });
    const playing = () => page.waitForFunction(() => {
      const canvas = document.querySelector('section[data-playing="true"] canvas');
      return canvas && canvas.width >= innerWidth &&
        canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some(v => v !== 0);
    });
    await playing();
    assert.equal(await field.count(), 1);
    assert.equal(await page.evaluate(() => !!window.triedWebGL), false);
    const initial = await field.evaluate(c => c.toDataURL());
    await page.mouse.move(210, 302);
    await page.waitForFunction(() => [...document.querySelectorAll('h1 span span')]
      .some(el => Math.abs(new DOMMatrix(getComputedStyle(el).transform).m41) > 1));
    assert.notEqual(await field.evaluate(c => c.toDataURL()), initial);
    await page.getByRole('button', { name: 'Pause homepage animation' }).click();
    assert.equal(await field.count(), 0);
    const first = await deck.getByRole('link').getAttribute('href');
    await deck.getByRole('button', { name: 'Next album' }).click();
    assert.notEqual(await deck.getByRole('link').getAttribute('href'), first);
    assert.equal(await deck.locator('[data-depth="0"]').evaluate(el => el.getAnimations().length), 0);
    await page.reload();
    await page.getByRole('button', { name: 'Play homepage animation' }).waitFor();
    assert.equal(await field.count(), 0);
    await page.getByRole('button', { name: 'Play homepage animation' }).click();
    await playing();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await field.waitFor({ state: 'detached' });
    assert.equal(await hero.getByRole('button', { name: /homepage animation/ }).count(), 0);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await playing();
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await field.waitFor({ state: 'detached' });
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await playing();
    assert.deepEqual(errors, []);
  });
});

test('the homepage stays usable without the optional 3D effects and the photo stack wraps', async () => {
  await withPage({ viewport: { width: 1366, height: 768 } }, async page => {
    await page.goto('/');
    const deck = page.getByRole('group', { name: 'Featured albums' });
    const photo = deck.getByRole('link');
    await page.waitForFunction(() => document.querySelector('time')?.textContent.includes(':'));
    assert.equal(await page.locator('.vf-cursor, html.lenis').count(), 0);
    const firstAlbum = await photo.getAttribute('href');
    await deck.getByRole('button', { name: 'Previous album' }).click();
    assert.notEqual(await photo.getAttribute('href'), firstAlbum);
    await page.keyboard.press('ArrowRight');
    assert.equal(await photo.getAttribute('href'), firstAlbum);
    const { albums } = JSON.parse(await readFile(
      new URL('../content/photos.json', import.meta.url), 'utf8'
    ));
    const visited = new Set();
    for (let i = 0; i < albums.length; i++) {
      visited.add(await photo.getAttribute('href'));
      await deck.getByRole('button', { name: 'Next album' }).click();
    }
    assert.equal(await photo.getAttribute('href'), firstAlbum);
    assert.equal(visited.size, albums.length);
    for (const { slug } of albums) assert.ok(visited.has(`/photos/${slug}?from=home`));
    await photo.click();
    await page.waitForURL(firstAlbum);
    await page.getByRole('navigation', { name: 'Photo navigation' }).getByRole('link', { name: 'Home' }).click();
    await page.waitForURL('/');
  });
});

test('dragging a print changes albums without following the link', async () => {
  await withPage({ viewport: { width: 1040, height: 800 } }, async page => {
    await page.goto('/');
    const photo = page.getByRole('group', { name: 'Featured albums' }).getByRole('link');
    await page.waitForFunction(() => document.querySelector('time')?.textContent.includes(':'));
    const href = await photo.getAttribute('href');
    const box = await photo.boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    for (const delta of [-120, 120]) {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + delta, y, { steps: 10 });
      await page.mouse.up();
      assert.equal(new URL(page.url()).pathname, '/');
      assert.equal((await photo.getAttribute('href')) === href, delta > 0);
    }
    await photo.click();
    await page.waitForURL(href);
  });
});

async function swipeLeft(page, locator) {
  const box = await locator.boundingBox();
  const session = await page.context().newCDPSession(page);
  try {
    for (const [type, x] of [['touchStart', .8], ['touchMove', .6], ['touchMove', .3], ['touchMove', .2], ['touchMove', .19], ['touchEnd']]) {
      await session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: x ? [{ x: box.x + box.width * x, y: box.y + box.height / 2 }] : [],
      });
      if (type === 'touchMove') await page.waitForTimeout(45);
    }
  } finally {
    await session.detach();
  }
}

test('a touch swipe springs to the next print and the pause control works with storage blocked', async () => {
  await withPage({ hasTouch: true, isMobile: true, reducedMotion: 'no-preference', viewport: { width: 390, height: 844 } }, async page => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() { throw new DOMException('Storage disabled', 'SecurityError'); },
      });
      window.landings = 0;
      document.addEventListener('animationstart', event => {
        if (event.target.matches('[data-depth="0"]')) window.landings++;
      });
    });
    await page.goto('/');
    const photo = page.getByRole('group', { name: 'Featured albums' }).getByRole('link');
    await page.locator('canvas').waitFor();
    const first = await photo.getAttribute('href');
    await swipeLeft(page, photo);
    await page.waitForFunction(() => window.landings === 1);
    assert.notEqual(await photo.getAttribute('href'), first);
    await page.getByRole('button', { name: 'Pause homepage animation' }).tap();
    await page.locator('canvas').waitFor({ state: 'detached' });
    await page.getByRole('button', { name: 'Play homepage animation' }).tap();
    await page.locator('canvas').waitFor();
    assert.equal(await photo.locator('[data-depth="0"]').evaluate(el =>
      el.getAnimations().filter(animation => animation instanceof CSSAnimation).length
    ), 0);
    await photo.tap();
    await page.waitForURL(/\/photos\/.+\?from=home/);
  });
});

test('mobile swipes work on prints and the full gallery, including with reduced motion', async () => {
  await withPage({ reducedMotion: 'reduce', hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } }, async page => {
    await page.goto('/');
    const photo = page.getByRole('group', { name: 'Featured albums' }).getByRole('link');
    await page.waitForFunction(() => document.querySelector('time')?.textContent.includes(':'));
    const before = await photo.getAttribute('href');
    assert.equal(await page.locator('canvas').count(), 0);
    await swipeLeft(page, photo);
    await page.waitForFunction(href => document.querySelector('[aria-roledescription="carousel"] a')?.getAttribute('href') !== href, before);
    assert.equal(new URL(page.url()).pathname, '/');
    await page.getByRole('link', { name: 'View photos' }).tap();
    await page.waitForURL('/photos');
    await page.getByRole('button', { name: /^All photos/ }).tap();
    await page.getByRole('button', { name: /^Open photo 1 of/ }).tap();
    const dialog = page.getByRole('dialog');
    await swipeLeft(page, dialog.locator('img'));
    await page.waitForFunction(() => document.querySelector('dialog').textContent.includes('02/'));
    await dialog.getByRole('button', { name: 'Close photo' }).tap();
    await dialog.waitFor({ state: 'detached' });
    await page.getByRole('button', { name: /^Albums/ }).tap();
    assert.equal(await page.getByRole('button', { name: /^Open photo/ }).count(), 0);
  });
});

test('mobile navigation reaches the right section from an album and fits a small screen', async () => {
  await withPage({ viewport: { width: 320, height: 680 }, reducedMotion: 'reduce' }, async page => {
    await page.goto('/photos/football');
    const nav = page.getByRole('navigation', { name: 'Main' });
    for (const name of ['Projects', 'About']) {
      const link = nav.getByRole('link', { name });
      await link.click();
      const id = name.toLowerCase();
      await page.waitForURL('/#' + id);
      await page.waitForFunction(id => document.querySelector('nav [aria-current]')?.hash === '#' + id, id);
      const section = await page.locator('#' + id).boundingBox();
      assert.ok(section.y >= 70 && section.y < 200);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    }
    await nav.getByRole('link', { name: 'Photos' }).click();
    await page.waitForURL('/photos');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  });
});

test('album links, covers and share metadata follow the same order without JavaScript', async () => {
  await withPage({ javaScriptEnabled: false }, async page => {
    await page.goto('/photos');
    const cards = page.locator('main a[href^="/photos/"]');
    const paths = await cards.evaluateAll(links => links.map(link => link.pathname));
    assert.ok(paths.length > 1);
    await cards.first().click();
    for (const path of paths) {
      await page.waitForURL(path);
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      const shared = await page.locator('meta[property="og:url"]').getAttribute('content');
      const cover = await page.locator('meta[property="og:image"]').getAttribute('content');
      assert.equal(new URL(canonical).pathname, path);
      assert.equal(shared, canonical);
      assert.ok(new URL(cover).pathname.startsWith(path + '/'));
      await page.getByRole('link', { name: /^Next album/ }).click();
    }
    await page.waitForURL(paths[0]);
  });
});

test('opting into effects on a device without WebGL leaves the print stack usable', async () => {
  await withPage({ effects: true, reducedMotion: 'no-preference' }, async page => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (type === 'webgl2') {
          window.triedWebGL = true;
          return null;
        }
        return original.call(this, type, ...args);
      };
    });
    await page.goto('/');
    await page.waitForFunction(() => window.triedWebGL);
    const deck = page.getByRole('group', { name: 'Featured albums' });
    const href = await deck.getByRole('link').getAttribute('href');
    await deck.getByRole('button', { name: 'Next album' }).click();
    assert.notEqual(await deck.getByRole('link').getAttribute('href'), href);
    assert.equal(await page.locator('canvas').count(), 1);
    assert.equal(await page.locator('canvas').evaluate(el => !!el.getContext('2d')), true);
  });
});
