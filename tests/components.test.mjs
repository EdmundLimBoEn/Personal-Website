import { afterEach, expect, mock, spyOn, test } from 'bun:test';
import { Window } from 'happy-dom';
import { readFileSync } from 'node:fs';
import { act, createElement as h, StrictMode, Children, useEffect } from 'react';
import { renderToString } from 'react-dom/server';

const window = new Window({
  url: 'http://localhost',
  settings: { disableIframePageLoading: true, disableCSSFileLoading: true },
});

for (const key of ['window', 'document', 'HTMLElement', 'HTMLDialogElement', 'Event', 'KeyboardEvent', 'PointerEvent', 'localStorage']) {
  globalThis[key] = key === 'window' ? window : window[key];
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { createRoot } = await import('react-dom/client');

// Preserve component lifecycles while replacing Three host objects with fragments.
const sceneComponents = new Map();
const sceneResources = new Set();
function SceneHost({ children, map, material }) {
  useEffect(() => {
    if (map) sceneResources.add(map);
    if (material) sceneResources.add(material);
  }, [map, material]);
  return renderScene(children);
}
function renderScene(children) {
  return Children.map(children, child => {
    if (!child || typeof child !== 'object') return child;
    if (typeof child.type !== 'function') return h(SceneHost, child.props);
    if (!sceneComponents.has(child.type)) {
      const Component = child.type;
      sceneComponents.set(Component, props => renderScene(Component(props)));
    }
    return h(sceneComponents.get(child.type), child.props);
  });
}
// Exercise the real Scene hooks without requiring a GPU renderer.
const frameCallbacks = new Set();
mock.module('@react-three/fiber', () => ({
  Canvas: ({ children }) => renderScene(children),
  useLoader: () => ({}),
  useThree: () => ({ viewport: { width: 8, height: 6 }, size: { width: 800, height: 600, left: 0, top: 0 } }),
  useFrame: callback => useEffect(() => {
    frameCallbacks.add(callback);
    return () => frameCallbacks.delete(callback);
  }, [callback]),
}));
mock.module('next/image', () => ({ default: ({ src, alt }) => h('img', { src, alt }) }));
const { default: HeroScene } = await import('../components/scenes/HeroScene');
const { GravityFX } = await import('../components/scenes/PhotoPile');
const { MotionProvider, FxToggle } = await import('../components/motion/MotionMode');
const { default: Reveal } = await import('../components/motion/Reveal');
const { default: Gallery } = await import('../components/Gallery');
let roots = [];
let observers = [];
class Observer {
  constructor(callback) { this.callback = callback; observers.push(this); }
  observe() {}
  disconnect = mock(() => {});
}
window.IntersectionObserver = globalThis.IntersectionObserver = Observer;
async function mount(element) {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  await act(() => root.render(h(StrictMode, null, element)));
  return host;
}
afterEach(async () => {
  for (const root of roots) await act(() => root.unmount());
  roots = [];
  document.body.innerHTML = '';
  document.body.style.overflow = '';
  globalThis.localStorage = window.localStorage;
  localStorage.clear();
  observers = [];
  mock.restore();
});

test('zero-gravity currents deliver consistent impulses per second across frame rates', async () => {
  const makeBody = mass => ({
    mass: () => mass,
    applyImpulse: mock(() => {}),
    wakeUp() {}, setLinearDamping() {}, setAngularDamping() {}, applyTorqueImpulse() {},
  });
  const bodies = { current: [makeBody(1), null, makeBody(3)] };
  await mount(h(GravityFX, { gravityOn: false, bodies }));
  expect(frameCallbacks.size).toBe(1);
  const [frame] = frameCallbacks;
  const schedules = [30, 60, 120, 144].map(fps => Array(fps).fill(1 / fps));
  schedules.push(Array.from({ length: 60 }, (_, i) => i % 2 ? 1 / 40 : 1 / 120));
  for (const deltas of schedules) {
    for (const body of bodies.current) body?.applyImpulse.mockClear();
    let elapsedTime = 0;
    for (const delta of deltas) {
      elapsedTime += delta;
      frame({ clock: { elapsedTime } }, delta);
    }
    bodies.current.forEach((body, i) => {
      if (!body) return;
      expect(body.applyImpulse).toHaveBeenCalledTimes(deltas.length);
      const total = body.applyImpulse.mock.calls.reduce((sum, [impulse, wake]) => {
        expect(wake).toBe(true);
        expect(impulse.z).toBe(0);
        return { x: sum.x + impulse.x, y: sum.y + impulse.y };
      }, { x: 0, y: 0 });
      // Integral of the original 60 FPS current over one second. Allow for
      // endpoint sampling error, including the coarsest (30 FPS) schedule.
      const strength = 0.72 * body.mass();
      const x = strength * (Math.cos(i * 2.1) - Math.cos(0.6 + i * 2.1)) / 0.6;
      const y = strength * (Math.sin(0.5 + i * 1.3) - Math.sin(i * 1.3)) / 0.5;
      expect(Math.abs(total.x - x)).toBeLessThan(0.008 * body.mass());
      expect(Math.abs(total.y - y)).toBeLessThan(0.008 * body.mass());
    });
  }
  // A resumed tab must not accumulate currents for time Rapier does not simulate.
  for (const delta of [0, 0.5, 60, 3600]) {
    for (const body of bodies.current) body?.applyImpulse.mockClear();
    frame({ clock: { elapsedTime: 60 } }, delta);
    bodies.current.forEach((body, i) => {
      if (!body) return;
      expect(body.applyImpulse).toHaveBeenCalledTimes(1);
      const [impulse, wake] = body.applyImpulse.mock.calls[0];
      const strength = (delta === 0 ? 0 : 0.36) * body.mass();
      expect(impulse.x).toBeCloseTo(Math.sin(36 + i * 2.1) * strength, 10);
      expect(impulse.y).toBeCloseTo(Math.cos(30 + i * 1.3) * strength, 10);
      expect(impulse.z).toBe(0);
      expect(wake).toBe(true);
    });
  }
  await act(() => roots.at(-1).render(h(StrictMode, null, h(GravityFX, { gravityOn: true, bodies }))));
  for (const body of bodies.current) body?.applyImpulse.mockClear();
  for (const callback of frameCallbacks) callback({ clock: { elapsedTime: 2 } }, 1 / 60);
  for (const body of bodies.current) if (body) expect(body.applyImpulse).not.toHaveBeenCalled();
});

test('hero has no render-time listeners and releases all listeners on five StrictMode remounts', async () => {
  const targets = [[window, 'pointermove'], [window, 'pointerdown'], [document, 'pointerout']];
  const active = targets.map(() => new Set());
  for (const target of [window, document]) {
    const add = target.addEventListener.bind(target);
    const remove = target.removeEventListener.bind(target);
    spyOn(target, 'addEventListener').mockImplementation((type, fn, options) => {
      targets.forEach(([t, name], i) => { if (t === target && name === type) active[i].add(fn); });
      add(type, fn, options);
    });
    spyOn(target, 'removeEventListener').mockImplementation((type, fn, options) => {
      targets.forEach(([t, name], i) => { if (t === target && name === type) active[i].delete(fn); });
      remove(type, fn, options);
    });
  }
  renderToString(h(HeroScene));
  expect(active.map(s => s.size)).toEqual([0, 0, 0]);
  for (let i = 0; i < 5; i++) {
    await mount(h(HeroScene));
    expect(active.map(s => s.size)).toEqual([1, 1, 1]);
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 400, clientY: 300 }));
    await act(() => roots.pop().unmount());
    expect(active.map(s => s.size)).toEqual([0, 0, 0]);
  }
});

test('hero releases owned textures and shared bracket materials on FX toggles and unmount', async () => {
  const originalComputedStyle = globalThis.getComputedStyle;
  globalThis.getComputedStyle = window.getComputedStyle.bind(window);
  spyOn(window.HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    measureText: text => ({ width: text.length * 24 }),
    clearRect() {}, strokeRect() {}, fillText() {},
  });
  try {
    await mount(h(HeroScene, { full: false }));
    const root = roots.at(-1);
    const render = full => act(() => root.render(h(StrictMode, null, h(HeroScene, { full }))));
    for (let cycle = 0; cycle < 4; cycle++) {
      sceneResources.clear();
      await render(true);
      const resources = [...sceneResources];
      expect(resources.filter(r => r.isCanvasTexture)).toHaveLength(5);
      // Each corner's two bars share one material.
      expect(resources.filter(r => r.isMeshBasicMaterial)).toHaveLength(2);
      const disposals = resources.map(resource => spyOn(resource, 'dispose'));
      await render(true);
      for (const dispose of disposals) expect(dispose).not.toHaveBeenCalled();
      if (cycle === 3) await act(() => roots.pop().unmount());
      else await render(false);
      for (const dispose of disposals) expect(dispose).toHaveBeenCalledTimes(1);
    }
  } finally {
    if (originalComputedStyle) globalThis.getComputedStyle = originalComputedStyle;
    else delete globalThis.getComputedStyle;
    sceneResources.clear();
  }
});

for (const mode of ['read', 'write', 'both']) {
  test(`FX works with denied storage ${mode}`, async () => {
    const deny = () => { throw new Error('Storage denied'); };
    globalThis.localStorage = {
      getItem: mode !== 'write' ? deny : () => null,
      setItem: mode !== 'read' ? deny : () => {},
    };
    const host = await mount(h(MotionProvider, null, h(FxToggle)));
    const toggle = host.querySelector('button');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    await act(() => toggle.click());
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    await act(() => toggle.click());
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
  });
}

test('FX initializes from storage and persists one write per committed toggle in StrictMode', async () => {
  localStorage.setItem('motion-fx', '1');
  const writes = mock((...args) => window.localStorage.setItem(...args));
  globalThis.localStorage = {
    getItem: key => window.localStorage.getItem(key),
    setItem: writes,
  };
  const host = await mount(h(MotionProvider, null, h(FxToggle)));
  expect(host.querySelector('button').getAttribute('aria-pressed')).toBe('true');
  expect(localStorage.getItem('motion-fx')).toBe('1');
  writes.mockClear();
  await act(() => host.querySelector('button').click());
  expect(localStorage.getItem('motion-fx')).toBe('0');
  expect(writes).toHaveBeenCalledTimes(1);
});

function addRevealStyles() {
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
  const style = document.createElement('style');
  style.textContent = css.slice(css.indexOf('/* ---- scroll-triggered reveal'), css.indexOf('/* ---- viewfinder cursor'));
  document.body.append(style);
}

test('server-rendered reveal content is visible before client initialization', () => {
  addRevealStyles();
  const host = document.createElement('div');
  host.innerHTML = renderToString(h(Reveal, null, 'Visible content'));
  document.body.append(host);
  expect(window.getComputedStyle(host.firstChild).opacity).toBe('1');
});

test('reveal arms only on mount, reveals on intersection, and disconnects on unmount', async () => {
  addRevealStyles();
  const host = await mount(h(Reveal, null, 'Content'));
  const el = host.firstChild;
  expect(window.getComputedStyle(el).opacity).toBe('0');
  const observer = observers.at(-1);
  observer.callback([{ isIntersecting: true }]);
  expect(window.getComputedStyle(el).opacity).toBe('1');
  expect(observer.disconnect).toHaveBeenCalledTimes(1);
  await act(() => roots.pop().unmount());
  expect(observer.disconnect).toHaveBeenCalledTimes(2);
  expect(el.classList.contains('reveal-ready')).toBe(false);
});

test('gallery opens a native modal, keeps it open when stepping, and restores focus/scroll on close', async () => {
  const show = spyOn(HTMLDialogElement.prototype, 'showModal');
  const close = spyOn(HTMLDialogElement.prototype, 'close');
  const photos = [1, 2].map(i => ({ src: `/photo${i}.webp`, width: 100, height: 100, blurDataURL: '' }));
  const host = await mount(h(Gallery, { photos, albumTitle: 'Test' }));
  const opener = host.querySelector('button');
  document.body.style.overflow = 'clip';
  opener.focus();
  await act(() => opener.click());
  const dialog = host.querySelector('dialog');
  expect(dialog?.open).toBe(true);
  expect(show).toHaveBeenCalledTimes(1);
  expect(document.body.style.overflow).toBe('hidden');
  dialog.querySelector('button').focus();
  await act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })));
  expect(dialog.textContent).toContain('02/02');
  expect(show).toHaveBeenCalledTimes(1);
  expect(close).not.toHaveBeenCalled();
  await act(() => dialog.dispatchEvent(new Event('cancel', { cancelable: true })));
  expect(host.querySelector('dialog')).toBeNull();
  expect(document.activeElement).toBe(opener);
  expect(document.body.style.overflow).toBe('clip');
  expect(close).toHaveBeenCalledTimes(1);
});

test('a one-photo album only offers the close button in its viewer', async () => {
  const photos = [{ src: '/solo.webp', width: 100, height: 100, blurDataURL: '' }];
  const host = await mount(h(Gallery, { photos, albumTitle: 'Solo' }));
  await act(() => host.querySelector('button').click());
  expect(host.querySelectorAll('dialog button')).toHaveLength(1);
  expect(host.querySelector('dialog button').getAttribute('aria-label')).toBe('Close photo');
});

const lenisInstances = [];
mock.module('lenis', () => ({ default: class {
  constructor() {
    this.isStopped = false;
    this.stop = mock(() => { this.isStopped = true; });
    this.start = mock(() => { this.isStopped = false; });
    this.destroy = mock(() => {});
    lenisInstances.push(this);
  }
} }));
mock.module('next/dynamic', () => ({ default: () => () => h('canvas') }));
const { default: SmoothScroll } = await import('../components/motion/SmoothScroll');
const { default: Cursor } = await import('../components/motion/Cursor');
const { default: Parallax } = await import('../components/motion/Parallax');
const { default: Magnetic } = await import('../components/motion/Magnetic');
const { default: FloatingLetters } = await import('../components/motion/FloatingLetters');
const { LazyPhotoPile } = await import('../components/motion/LazyScene');
const { HeroMotion, HeroPause } = await import('../components/motion/HeroMotion');

for (const initiallyStopped of [false, true]) {
  for (const closeVia of ['cancel', 'button', 'unmount']) {
    test(`gallery restores Lenis state (stopped=${initiallyStopped}, close=${closeVia})`, async () => {
      const host = await mount(h('div', null, h(SmoothScroll), h(Gallery, {
        photos: [1, 2].map(i => ({ src: `/photo${i}.webp`, width: 100, height: 100, blurDataURL: '' })),
        albumTitle: 'Test',
      })));
      const lenis = lenisInstances.at(-1);
      if (initiallyStopped) lenis.stop();
      await act(() => host.querySelector('button').click());
      expect(lenis.isStopped).toBe(true);
      await act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })));
      expect(lenis.isStopped).toBe(true);
      expect(lenis.start).not.toHaveBeenCalled();
      await act(() => {
        if (closeVia === 'cancel') host.querySelector('dialog').dispatchEvent(new Event('cancel', { cancelable: true }));
        else if (closeVia === 'button') host.querySelector('dialog button').click();
        // Remove only the gallery so its cleanup must restore the surviving Lenis.
        else roots.at(-1).render(h(StrictMode, null, h('div', null, h(SmoothScroll))));
      });
      expect(lenis.isStopped).toBe(initiallyStopped);
      expect(lenis.start).toHaveBeenCalledTimes(initiallyStopped ? 0 : 1);
    });
  }
}

test('Lenis created after motion is enabled stays stopped until the gallery closes', async () => {
  const listeners = new Set();
  const query = {
    matches: true,
    addEventListener: (_, fn) => listeners.add(fn),
    removeEventListener: (_, fn) => listeners.delete(fn),
  };
  spyOn(window, 'matchMedia').mockReturnValue(query);
  const host = await mount(h('div', null, h(SmoothScroll), h(Gallery, {
    photos: [{ src: '/photo.webp', width: 100, height: 100, blurDataURL: '' }], albumTitle: 'Test',
  })));
  await act(() => host.querySelector('button').click());
  for (let cycle = 0; cycle < 2; cycle++) {
    await act(() => { query.matches = false; for (const listener of listeners) listener(); });
    expect(lenisInstances.at(-1).isStopped).toBe(true);
    if (cycle === 0) {
      await act(() => { query.matches = true; for (const listener of listeners) listener(); });
      expect(lenisInstances.at(-1).destroy).toHaveBeenCalledTimes(1);
      expect(lenisInstances.at(-1).start).not.toHaveBeenCalled();
    }
  }
  const lenis = lenisInstances.at(-1);
  await act(() => host.querySelector('dialog button').click());
  expect(lenis.isStopped).toBe(false);
});

const motionGlobals = ['requestAnimationFrame', 'cancelAnimationFrame', 'innerWidth', 'innerHeight'];
const originalMotionGlobals = motionGlobals.map(key => Object.getOwnPropertyDescriptor(globalThis, key));
afterEach(() => {
  motionGlobals.forEach((key, i) => {
    if (originalMotionGlobals[i]) Object.defineProperty(globalThis, key, originalMotionGlobals[i]);
    else delete globalThis[key];
  });
});

function motionFrames() {
  const frames = new Map();
  let frameId = 0;
  globalThis.requestAnimationFrame = fn => { frames.set(++frameId, fn); return frameId; };
  globalThis.cancelAnimationFrame = id => frames.delete(id);
  globalThis.innerWidth = 800;
  globalThis.innerHeight = 600;
  return frames;
}

test('the cursor rests between moves, frames a button, and stops on exit', async () => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  spyOn(window, 'matchMedia').mockImplementation(q => q.includes('pointer') ? { matches: true } : motion);
  const frames = motionFrames();
  const host = await mount(h('div', null, h(Cursor), h('button', null, 'Target')));
  const cursor = host.querySelector('.vf-cursor');
  const button = host.querySelector('button');
  button.getBoundingClientRect = () => new window.DOMRect(180, 120, 96, 48);
  const move = (target, x, y) => target.dispatchEvent(new PointerEvent('pointermove', {
    clientX: x, clientY: y, bubbles: true,
  }));
  function settle() {
    for (let i = 0; frames.size && i < 60; i++) {
      const pending = [...frames.values()];
      frames.clear();
      for (const fn of pending) fn(i * 16);
    }
    expect(frames.size).toBe(0);
  }

  expect(frames.size).toBe(0);
  move(host, 40, 60);
  settle();
  const start = cursor.style.transform;
  expect(start).not.toBe('');
  move(button, 190, 125);
  move(button, 195, 125);
  expect(frames.size).toBe(1);
  settle();
  expect(cursor.style.transform).not.toBe(start);
  expect(parseFloat(cursor.style.width)).toBeGreaterThan(96);
  expect(parseFloat(cursor.style.height)).toBeGreaterThan(48);

  move(host, 700, 500);
  document.dispatchEvent(new PointerEvent('pointerout'));
  expect(frames.size).toBe(0);
  expect(cursor.classList.contains('on')).toBe(false);
  move(host, 40, 60);
  settle();
  expect(cursor.classList.contains('on')).toBe(true);
  expect(cursor.style.transform).toBe(start);
});

for (const initiallyReduced of [false, true]) {
  test(`live reduced motion stops/restarts effects and releases subscriptions (initial reduce=${initiallyReduced})`, async () => {
    spyOn(window.HTMLCanvasElement.prototype, 'getContext').mockImplementation(kind =>
      kind === 'webgl2' ? { getExtension: () => null } : null
    );
    const listeners = new Set();
    const query = {
      matches: initiallyReduced,
      addEventListener: (type, fn) => { if (type === 'change') listeners.add(fn); },
      removeEventListener: (type, fn) => { if (type === 'change') listeners.delete(fn); },
    };
    spyOn(window, 'matchMedia').mockImplementation(q => q.includes('prefers-reduced-motion') ? query : { matches: true });
    const frames = motionFrames();
    const targets = [[window, 'pointermove'], [document, 'pointerout'], [window, 'scroll']];
    const active = targets.map(() => new Set());
    for (const target of [window, document]) {
      const add = target.addEventListener.bind(target);
      const remove = target.removeEventListener.bind(target);
      spyOn(target, 'addEventListener').mockImplementation((type, fn, options) => {
        targets.forEach(([t, name], i) => { if (t === target && name === type) active[i].add(fn); });
        add(type, fn, options);
      });
      spyOn(target, 'removeEventListener').mockImplementation((type, fn, options) => {
        targets.forEach(([t, name], i) => { if (t === target && name === type) active[i].delete(fn); });
        remove(type, fn, options);
      });
    }
    lenisInstances.length = 0;
    localStorage.setItem('motion-fx', '1');
    const host = await mount(h(MotionProvider, null,
      h(SmoothScroll), h(Cursor),
      h(LazyPhotoPile, { prints: [{ src: '/test.webp', width: 1, height: 1, album: 'test', title: 'Test' }] }),
      h(Parallax, { className: 'test-parallax' }, 'Photo'),
      h(Magnetic, { className: 'test-magnetic' }, 'Link'),
      h(HeroMotion, { className: 'hero' },
        h(HeroPause),
        h(FloatingLetters, { className: 'test-letters', text: 'Test' }),
      ),
      h(Reveal, null, 'Visible content'),
    ));
    await act(() => { for (const observer of observers) observer.callback([{ isIntersecting: true }]); });
    expect(listeners.size).toBe(initiallyReduced ? 7 : 8);
    expect(host.querySelectorAll('canvas').length).toBe(initiallyReduced ? 0 : 3);
    expect(lenisInstances.length).toBe(initiallyReduced ? 0 : 1);
    const change = async reduced => {
      await act(() => {
        query.matches = reduced;
        for (const listener of listeners) listener();
      });
    };
    for (let cycle = 0; cycle < 3; cycle++) {
      await change(false);
      expect(host.querySelectorAll('canvas').length).toBe(3);
      expect(host.querySelector('.vf-cursor')).not.toBeNull();
      expect(document.body.classList.contains('has-custom-cursor')).toBe(true);
      expect(active.map(s => s.size)).toEqual([2, 1, 1]);
      expect(lenisInstances.at(-1).destroy).not.toHaveBeenCalled();
      host.querySelector('.test-magnetic').dispatchEvent(new PointerEvent('pointermove', { clientX: 100, clientY: 100 }));
      const pending = [...frames.entries()];
      for (const [id, callback] of pending) { frames.delete(id); callback(100); }
      expect(host.querySelector('.test-magnetic span').style.transform).not.toBe('');
      expect(host.querySelector('.test-letters span').style.transform).not.toBe('');
      await act(() => host.querySelector('button[aria-label="Pause homepage animation"]').click());
      expect(host.querySelector('.hero canvas')).toBeNull();
      expect(host.querySelector('.test-letters span').style.transform).toBe('');
      await act(() => host.querySelector('button[aria-label="Play homepage animation"]').click());
      expect(host.querySelectorAll('.hero canvas').length).toBe(2);
      await change(true);
      expect(host.querySelectorAll('canvas').length).toBe(0);
      expect(host.querySelector('.vf-cursor')).toBeNull();
      expect(document.body.classList.contains('has-custom-cursor')).toBe(false);
      expect(active.map(s => s.size)).toEqual([0, 0, 0]);
      expect(frames.size).toBe(0);
      for (const instance of lenisInstances) expect(instance.destroy).toHaveBeenCalledTimes(1);
      for (const selector of ['.test-parallax', '.test-magnetic span', '.test-letters span']) {
        expect(host.querySelector(selector).style.transform).toBe('');
      }
      host.querySelector('.test-magnetic').dispatchEvent(new PointerEvent('pointermove'));
      expect(frames.size).toBe(0);
      expect(host.querySelector('.reveal').classList.contains('reveal-ready')).toBe(false);
    }
    await change(false);
    await act(() => roots.pop().unmount());
    expect(listeners.size).toBe(0);
    expect(frames.size).toBe(0);
    expect(active.map(s => s.size)).toEqual([0, 0, 0]);
    expect(document.body.classList.contains('has-custom-cursor')).toBe(false);
    for (const instance of lenisInstances) expect(instance.destroy).toHaveBeenCalledTimes(1);
    for (const observer of observers) expect(observer.disconnect).toHaveBeenCalled();
  });
}
