import { test, expect } from '@playwright/test';
import { readPlanetScene } from './hero-helpers.js';

const ready = async page => {
  await expect(page.locator('.planet-canvas')).toBeVisible();
  await expect.poll(async () => (await readPlanetScene(page))?.ready).toBe(true);
  await page.evaluate(() => document.fonts.ready);
};
const motion = (page, action) => page.evaluate(async name => (await import('/src/modules/motion-controller.js'))[name](), action);

test('Hero renders changing sphere frames with no video or remote planetary media', async ({ page }) => {
  const forbidden = [], errors = [];
  page.on('request', request => { if (/\.(mp4|webm|gif)(\?|$)|cloudfront\.net/.test(request.url())) forbidden.push(request.url()); });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await ready(page);
  await page.waitForTimeout(2400);
  const canvas = page.locator('.planet-canvas');
  const before = await canvas.screenshot({ style: '.hero-particles { visibility: hidden; }' });
  const initial = await readPlanetScene(page);
  await page.waitForTimeout(800);
  const after = await canvas.screenshot({ style: '.hero-particles { visibility: hidden; }' });
  expect(before.equals(after)).toBe(false);
  for (const id of ['earth', 'venus', 'mars']) {
    expect((await readPlanetScene(page)).bodies[id].rotation).not.toBe(initial.bodies[id].rotation);
  }
  for (const id of ['venus', 'mars', 'earth']) {
    await page.locator(`.planet-side[data-planet="${id}"]`).click();
    await expect.poll(async () => (await readPlanetScene(page))?.selected).toBe(id);
    await page.waitForTimeout(400);
  }
  expect((await readPlanetScene(page)).resources).toEqual(initial.resources);
  await expect(canvas).toHaveCount(1);
  await expect(page.locator('video, .planet-side img')).toHaveCount(0);
  expect(forbidden).toEqual([]);
  expect(errors).toEqual([]);
});

test('cold reduced motion resumes the selected 3D planet and persists through reload', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await ready(page);
  expect((await readPlanetScene(page)).running).toBe(false);
  const still = (await readPlanetScene(page)).bodies;
  await page.waitForTimeout(300);
  expect((await readPlanetScene(page)).bodies).toEqual(still);
  await page.locator('.planet-side-right').click();
  expect((await readPlanetScene(page)).selected).toBe('mars');
  await motion(page, 'resumeMotion');
  await expect.poll(async () => (await readPlanetScene(page)).running).toBe(true);
  const angle = (await readPlanetScene(page)).bodies.mars.rotation;
  await expect.poll(async () => (await readPlanetScene(page)).bodies.mars.rotation).not.toBe(angle);
  await page.reload();
  await ready(page);
  expect((await readPlanetScene(page)).running).toBe(true);
  await motion(page, 'pauseMotion');
  await page.reload();
  await ready(page);
  expect((await readPlanetScene(page)).running).toBe(false);
});

test('Hero pauses outside the viewport and in a hidden tab without catching up on resume', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await page.locator('#faq').scrollIntoViewIfNeeded();
  await expect.poll(async () => (await readPlanetScene(page)).running).toBe(false);
  const paused = (await readPlanetScene(page)).bodies;
  await page.waitForTimeout(350);
  expect((await readPlanetScene(page)).bodies).toEqual(paused);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(async () => (await readPlanetScene(page)).running).toBe(true);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const hidden = await readPlanetScene(page);
  expect(hidden.running).toBe(false);
  await page.waitForTimeout(500);
  expect((await readPlanetScene(page)).bodies).toEqual(hidden.bodies);
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await expect.poll(async () => (await readPlanetScene(page)).running).toBe(true);
  const resumed = await readPlanetScene(page);
  expect(resumed.bodies.earth.rotation - hidden.bodies.earth.rotation).toBeLessThan(.04);
});

test('teardown and rapid reinitialization retain one renderer and one bounded animation loop', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await page.evaluate(async () => {
    const { initPlanetHero } = await import('/src/modules/planet-hero.js');
    for (let i = 0; i < 4; i++) initPlanetHero();
  });
  await ready(page);
  const initial = await readPlanetScene(page);
  await page.waitForTimeout(1000);
  const final = await readPlanetScene(page);
  expect(final.draws - initial.draws).toBeGreaterThan(1);
  expect(final.draws - initial.draws).toBeLessThan(90);
  expect(final.resources).toEqual(initial.resources);
  await expect(page.locator('.planet-canvas')).toHaveCount(1);
  await page.evaluate(async () => { (await import('/src/modules/planet-hero.js')).initPlanetHero()(); });
  await expect(page.locator('.planet-canvas')).toHaveCount(0);
  expect(await readPlanetScene(page)).toBeNull();
});

test('real Hero context loss retains selection and recovers on the same canvas', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  const supported = await page.locator('.planet-canvas').evaluate(canvas => {
    const extension = canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context');
    if (!extension) return false;
    window.qaRestorePlanetContext = () => extension.restoreContext();
    extension.loseContext();
    return true;
  });
  test.skip(!supported, 'This engine does not expose WEBGL_lose_context.');
  await expect(page.locator('.planet-hero')).toHaveAttribute('data-planet-renderer', 'fallback');
  expect((await readPlanetScene(page)).running).toBe(false);
  await page.locator('.planet-side-right').click();
  await page.locator('#theme-toggle').click();
  await page.evaluate(() => window.qaRestorePlanetContext());
  await ready(page);
  await expect(page.locator('.planet-hero')).toHaveAttribute('data-planet-renderer', 'webgl');
  const initial = await readPlanetScene(page);
  expect(initial.selected).toBe('mars');
  await expect.poll(async () => (await readPlanetScene(page)).bodies.mars.rotation).not.toBe(initial.bodies.mars.rotation);
  await expect(page.locator('.planet-canvas')).toHaveCount(1);
  // The canvas still paints its own sky: nothing behind it may show through.
  await page.addStyleTag({ content: '.planet-sky { background: red !important; } .hero-particles, .site-header, .planet-hero-content { visibility: hidden; }' });
  await page.waitForTimeout(700);
  const sky = (await page.screenshot({ clip: { x: 300, y: 100, width: 40, height: 40 } })).toString('base64');
  const red = await page.evaluate(async data => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + data;
    await image.decode();
    const context = document.createElement('canvas').getContext('2d');
    context.drawImage(image, 0, 0);
    const values = [...context.getImageData(0, 0, 40, 40).data].filter((_, i) => i % 4 === 0).sort((a, b) => a - b);
    return values[values.length >> 1];
  }, sky);
  expect(red).toBeLessThan(40);
});

test('a failed small map does not flash the fallback sphere while the full map is on its way', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  let failSmall, sendLarge;
  await page.route('**/venus-surface-1024.webp', route => { failSmall = () => route.abort(); });
  await page.route(/venus-surface-(2048|4096)\.webp/, route => { sendLarge = () => route.continue(); });
  await page.goto('/');
  await ready(page);
  await expect.poll(() => Boolean(failSmall)).toBe(true);
  await page.locator('.planet-side[data-planet="venus"]').click();
  await expect.poll(() => Boolean(sendLarge)).toBe(true);
  const warned = page.waitForEvent('console', message => message.text().includes('Planet texture unavailable'));
  await failSmall();
  await warned;
  expect((await readPlanetScene(page)).bodies.venus.assetState).toBe('loading');
  await sendLarge();
  await expect.poll(async () => (await readPlanetScene(page)).bodies.venus.assetState).toBe('loaded');
});

test('a link to a lower section does not load the Hero scene until the Hero is on screen', async ({ page }) => {
  const maps = [];
  page.on('request', request => { if (/assets\/planets\//.test(request.url())) maps.push(request.url()); });
  await page.route('**/three/planet-scene.js*', async route => { await new Promise(resolve => setTimeout(resolve, 1200)); await route.continue(); });
  await page.goto('/#faq');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1500);
  await page.waitForTimeout(2200);
  expect(maps).toEqual([]);
  await expect(page.locator('.planet-canvas')).toHaveCount(0);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await ready(page);
});

test('every canvas follows a pixel ratio change that comes without a resize', async ({ page }) => {
  // Emulation changes devicePixelRatio silently, so the media query event is delivered by hand.
  await page.addInitScript(() => {
    const native = window.matchMedia.bind(window), queries = [];
    window.matchMedia = query => { const list = native(query); if (query.includes('dppx')) queries.push(list); return list; };
    window.qaPixelRatio = value => {
      Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value });
      queries.splice(0).forEach(list => list.dispatchEvent(new Event('change')));
    };
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await ready(page);
  await expect(page.locator('.hero-particles')).toHaveCount(1);
  await page.locator('#nexus-viewport').scrollIntoViewIfNeeded();
  await expect(page.locator('.nexus-canvas')).toBeVisible();
  const ratios = () => page.evaluate(() => ['.planet-canvas', '.nexus-canvas', '.hero-particles'].map(selector => { const canvas = document.querySelector(selector); return Number((canvas.width / canvas.clientWidth).toFixed(2)); }));
  for (const value of [1.5, 1, 1.25]) {
    await page.evaluate(ratio => window.qaPixelRatio(ratio), value);
    expect(await ratios()).toEqual([value, value, value]);
  }
});

for (const specification of ["{ projection: 'equirectangular', url: '/missing-planet.webp' }", "{ projection: 'disc', url: '/assets/planet-earth.webp' }"]) {
  test(`invalid texture recovers to a lit sphere: ${specification}`, async ({ page }) => {
    const errors = [], warnings = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'warning') warnings.push(message.text()); });
    await page.route('**/src/data/planets.js*', async route => {
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()).replace("texture: map('earth-surface', 1024, 2048, 4096)", `texture: ${specification}`) });
    });
    await page.route('**/missing-planet.webp', route => route.fulfill({ status: 404, body: 'missing' }));
    await page.goto('/');
    await ready(page);
    await expect.poll(async () => (await readPlanetScene(page)).bodies.earth.assetState).toBe('fallback');
    const angle = (await readPlanetScene(page)).bodies.earth.rotation;
    await expect.poll(async () => (await readPlanetScene(page)).bodies.earth.rotation).not.toBe(angle);
    expect(warnings.filter(message => message.includes('Planet texture unavailable'))).toHaveLength(1);
    expect(errors).toEqual([]);
  });
}

test('full-resolution maps load only for the featured planet and are replaced without leaking textures', async ({ page }) => {
  const maps = [];
  page.on('request', request => { const name = request.url().match(/planets\/([a-z]+)-[a-z]+-(\d+)\.webp/); if (name) maps.push(`${name[1]}-${name[2]}`); });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await ready(page);
  const loaded = async () => Object.values((await readPlanetScene(page)).bodies).every(body => body.assetState === 'loaded');
  await expect.poll(loaded).toBe(true);
  const large = () => [...new Set(maps.filter(name => !name.endsWith('-1024')))].map(name => name.split('-')[0]).filter((name, i, all) => all.indexOf(name) === i);
  expect(large()).toEqual(['earth']);
  expect(maps).not.toContain('earth-1024');
  await page.waitForTimeout(300);
  const { textures } = (await readPlanetScene(page)).resources;
  await page.locator('.planet-side[data-planet="mars"]').click();
  await expect.poll(large).toEqual(['earth', 'mars']);
  await page.waitForTimeout(1500);
  expect((await readPlanetScene(page)).resources.textures).toBe(textures);
});

test('planets never cut through each other during rapid switching on a wide screen', async ({ page }) => {
  await page.setViewportSize({ width: 1700, height: 720 });
  await page.goto('/');
  await expect(page.locator('.planet-hero')).toHaveAttribute('data-planet-renderer', 'webgl');
  const result = await page.evaluate(async () => {
    const { getPlanetHeroState } = await import('/src/modules/planet-hero.js');
    let gap = Infinity, travelled = 0;
    for (const id of ['venus', 'mars', 'earth']) {
      document.querySelector(`.planet-side[data-planet="${id}"]`).click();
      const until = performance.now() + 450;
      while (performance.now() < until) {
        await new Promise(requestAnimationFrame);
        const bodies = Object.values(getPlanetHeroState().bodies);
        bodies.forEach((a, i) => bodies.slice(i + 1).forEach(b => {
          gap = Math.min(gap, Math.hypot(...a.position.map((value, axis) => value - b.position[axis])) - a.scale - b.scale);
        }));
        travelled++;
      }
    }
    return { gap, travelled };
  });
  expect(result.travelled).toBeGreaterThan(5);
  expect(result.gap).toBeGreaterThan(0);
});

test('LITE keeps real-time rotation with bounded DPR under Save-Data', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } }));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await ready(page);
  const initial = await readPlanetScene(page);
  expect(initial.quality).toBe('LITE');
  expect(initial.pixelRatio).toBeLessThanOrEqual(1);
  expect(initial.drawCalls).toBe(3);
  await expect.poll(async () => (await readPlanetScene(page)).bodies.earth.rotation).not.toBe(initial.bodies.earth.rotation);
  await page.setViewportSize({ width: 390, height: 844 });
  expect((await readPlanetScene(page)).quality).toBe('LITE');
});

test('navigation contrast and focus remain readable in light and dark mobile menus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForTimeout(2400);
  for (const theme of ['dark', 'light']) {
    if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('#theme-toggle').click();
    await page.locator('#burger-btn').click();
    await page.waitForTimeout(400);
    for (const link of await page.locator('.nav-link').all()) {
      await link.hover();
      await link.focus();
      const contrast = await link.evaluate(element => {
        const luminance = colour => {
          const rgb = colour.match(/[\d.]+/g).slice(0, 3).map(value => Number(value) / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
          return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
        };
        const foreground = luminance(getComputedStyle(element).color);
        const background = luminance(getComputedStyle(element.closest('ul')).backgroundColor);
        return (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05);
      });
      expect(contrast).toBeGreaterThanOrEqual(4.5);
      await expect(link).toBeFocused();
    }
    await page.keyboard.press('Escape');
  }
});

test('selected Nexus actions stay within the clipped section at tablet breakpoints', async ({ page }) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const width of [760, 768, 1024, 1030, 1031]) {
    await page.setViewportSize({ width, height: width === 1024 ? 768 : 1024 });
    for (const theme of ['dark', 'light']) {
      if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('#theme-toggle').click();
      for (const id of ['chemlab', 'physicslab', 'mathlab', 'biolab', 'itlab']) {
        await page.locator(`.nexus-node[data-lab="${id}"]`).click();
        const reset = page.locator('#nexus-reset-btn');
        await reset.scrollIntoViewIfNeeded();
        for (const selector of ['#nexus-reset-btn', '#nexus-hud-cta-slot a, #nexus-hud-cta-slot button']) {
          const box = await page.locator(selector).boundingBox();
          const section = await page.locator('#nexus').boundingBox();
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width).toBeLessThanOrEqual(width);
          expect(box.y).toBeGreaterThanOrEqual(section.y);
          expect(box.y + box.height).toBeLessThanOrEqual(section.y + section.height);
          await page.locator(selector).click({ trial: true });
        }
        await reset.focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('#nexus-hud-name')).toHaveText('EduLab Knowledge Nexus');
      }
    }
  }
});

test('3D Hero preserves controls and overflow across the eight viewport sizes and both themes', async ({ page }) => {
  test.setTimeout(90000);
  for (const [width, height] of [[320,720], [375,812], [390,844], [430,932], [768,1024], [1024,768], [1440,900], [1920,1080]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await ready(page);
    for (const theme of ['dark', 'light']) {
      if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('#theme-toggle').click();
      await page.locator('.planet-side-right').click();
      const state = await readPlanetScene(page);
      expect(state.ready).toBe(true);
      expect(state.running).toBe(true);
      expect(Object.keys(state.bodies)).toEqual(['earth', 'venus', 'mars']);
      await expect(page.locator('.planet-canvas')).toHaveCount(1);
      await expect(page.locator('.planet-primary-cta')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    }
  }
});

test('text reflow updates planet poses without reallocating an unchanged drawing buffer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await ready(page);
  await page.waitForTimeout(200);
  const initial = (await readPlanetScene(page)).bodies.venus.position;
  await page.locator('.planet-canvas').evaluate(canvas => {
    window.qaPlanetBufferWrites = 0;
    for (const key of ['width', 'height']) {
      const descriptor = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, key);
      Object.defineProperty(canvas, key, { configurable: true,
        get() { return descriptor.get.call(this); },
        set(value) { window.qaPlanetBufferWrites++; descriptor.set.call(this, value); },
      });
    }
    document.querySelector('.planet-lede').style.maxWidth = '280px';
  });
  await expect.poll(async () => (await readPlanetScene(page)).bodies.venus.position).not.toEqual(initial);
  expect(await page.evaluate(() => window.qaPlanetBufferWrites)).toBe(0);
});
