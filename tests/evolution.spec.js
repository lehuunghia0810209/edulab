import { test, expect } from '@playwright/test';

// V6 evolution: hero particle field, card tilt, press feedback and scroll storytelling.
const frameHash = page => page.locator('.hero-particles').evaluate(canvas => {
  const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  let hash = 0;
  for (let i = 0; i < data.length; i += 97) hash = (hash * 31 + data[i]) | 0;
  return hash;
});

test('hero particles draw changing frames and pause off screen, in a hidden tab and under reduce', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const canvas = page.locator('.hero-particles');
  await expect(canvas).toHaveCount(1);
  await expect(canvas).toHaveClass(/is-running/);
  await expect(canvas).toHaveCSS('pointer-events', 'none');
  const first = await frameHash(page);
  await page.waitForTimeout(600);
  expect(await frameHash(page)).not.toBe(first);

  await page.locator('#faq').scrollIntoViewIfNeeded();
  await expect(canvas).not.toHaveClass(/is-running/);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(canvas).toHaveClass(/is-running/);

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(canvas).not.toHaveClass(/is-running/);
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(canvas).toHaveClass(/is-running/);

  // The footer checkbox would scroll the hero away, so use the shared controller in place.
  const motion = action => page.evaluate(async name => (await import('/src/modules/motion-controller.js'))[name](), action);
  await motion('pauseMotion');
  await expect(canvas).not.toHaveClass(/is-running/);
  const still = await frameHash(page);
  await page.waitForTimeout(600);
  expect(await frameHash(page)).toBe(still);
  await motion('resumeMotion');
  await expect(canvas).toHaveClass(/is-running/);
});

test('the particle field keeps its speed on fast screens', async ({ page }) => {
  // 144 Hz clock: every callback is queued by timer, whatever the real display does.
  await page.addInitScript(() => {
    const start = performance.now();
    window.requestAnimationFrame = callback => setTimeout(() => callback(performance.now() - start), 1000 / 144);
    window.cancelAnimationFrame = clearTimeout;
    window.qaClears = 0;
    const { clearRect } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.clearRect = function(...args) { if (this.canvas.classList.contains('hero-particles')) window.qaClears += 1; return clearRect.apply(this, args); };
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('.hero-particles')).toHaveClass(/is-running/);
  const rate = await page.evaluate(async () => { const before = window.qaClears, start = performance.now(); await new Promise(resolve => setTimeout(resolve, 2000)); return (window.qaClears - before) / (performance.now() - start) * 1000; });
  expect(rate).toBeGreaterThan(20);
  expect(rate).toBeLessThan(66);
});

test('the particle field moves again after the window was narrow for a while', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('.hero-particles')).toHaveClass(/is-running/);
  await page.setViewportSize({ width: 600, height: 900 });
  await page.waitForTimeout(700);
  await page.setViewportSize({ width: 1440, height: 900 });
  // Let the redraw that the resize itself causes pass, then ask for real motion twice.
  await page.waitForTimeout(1500);
  for (let round = 0; round < 2; round += 1) {
    const first = await frameHash(page);
    await page.waitForTimeout(400);
    expect(await frameHash(page)).not.toBe(first);
  }
});

test('a click on empty sky bursts particles while hero controls keep working', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.waitForTimeout(2300);
  // The burst is counted from the particles handed to the canvas in one frame.
  const particles = () => page.evaluate(() => new Promise(resolve => {
    const { arc, clearRect } = CanvasRenderingContext2D.prototype;
    let count = 0, frames = 0;
    CanvasRenderingContext2D.prototype.arc = function(...args) { count += 1; return arc.apply(this, args); };
    CanvasRenderingContext2D.prototype.clearRect = function(...args) {
      if (frames++ === 1) { Object.assign(CanvasRenderingContext2D.prototype, { arc, clearRect }); resolve(count); }
      else count = 0;
      return clearRect.apply(this, args);
    };
  }));
  const calm = await particles();
  await page.mouse.click(1120, 260);
  expect(await particles()).toBeGreaterThanOrEqual(calm + 10);
  await page.locator('.planet-side-right').click();
  await expect(page.locator('#planet-title-text')).toHaveText('MARS');
});

test('Lab cards tilt toward the pointer, reset on leave and never change layout', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const card = page.locator('.lab-card[data-lab="mathlab"]');
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  const layout = () => card.evaluate(element => [element.offsetLeft, element.offsetTop, element.offsetWidth, element.offsetHeight]);
  const before = await layout();
  const box = await card.boundingBox();
  await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.2, { steps: 5 });
  await expect.poll(() => card.evaluate(element => getComputedStyle(element).rotate)).not.toBe('0deg');
  expect(await layout()).toEqual(before);
  await page.mouse.move(5, 5, { steps: 3 });
  await expect.poll(() => card.evaluate(element => getComputedStyle(element).rotate)).toBe('0deg');
});

test('reduced motion: no tilt, no scroll-driven drift, no press effects, content complete', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.hero-particles')).not.toHaveClass(/is-running/);
  const card = page.locator('.lab-card[data-lab="mathlab"]');
  await card.scrollIntoViewIfNeeded();
  const box = await card.boundingBox();
  await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.2, { steps: 5 });
  await page.waitForTimeout(300);
  expect(await card.evaluate(element => [element, element.querySelector('.lab-artwork-box svg')].flatMap(item => { const style = getComputedStyle(item); return [style.rotate, style.translate, style.transform]; }))).toEqual(Array(6).fill('none'));
  expect(await page.locator('.lab-artwork-box').first().evaluate(element => element.getAnimations().length)).toBe(0);
  await page.locator('.planet-primary-cta').click();
  await card.locator('.btn').click({ trial: true });
  await page.locator('#faq .faq-trigger').nth(1).click();
  await expect(page.locator('.fx-ripple, .fx-orbit')).toHaveCount(0);
  await expect(page.locator('#faq-ans-2')).toBeVisible();
});

test('press feedback never blocks navigation and cleans up after itself', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.waitForTimeout(2300);
  await page.evaluate(() => {
    window.qaEffects = 0;
    new MutationObserver(records => { for (const { addedNodes } of records) for (const node of addedNodes) if (node.matches?.('.fx-ripple, .fx-orbit')) window.qaEffects += 1; })
      .observe(document.body, { childList: true, subtree: true });
    window.qaPrevented = [];
    document.addEventListener('click', event => window.qaPrevented.push(event.defaultPrevented));
  });
  await page.locator('.planet-primary-cta').click();
  await expect(page).toHaveURL(/#kham-pha-lab$/);
  expect(await page.evaluate(() => window.qaPrevented)).toEqual([false]);
  await page.locator('.planet-side-left').scrollIntoViewIfNeeded();
  await page.locator('.planet-side-left').click();
  expect(await page.evaluate(() => window.qaEffects)).toBe(2);
  await expect(page.locator('.fx-ripple, .fx-orbit')).toHaveCount(0, { timeout: 2000 });
});

test('fast scrolling never leaves headings or answers hidden', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(1500);
  for (const selector of ['#faq .section-title', '#faq .faq-item', '.site-footer .footer-grid']) {
    const element = page.locator(selector).first();
    await element.scrollIntoViewIfNeeded();
    await expect(element).toHaveCSS('opacity', '1');
  }
  // The heading colour is scroll-driven; anywhere in the reading zone it must keep AA contrast for large text or better.
  const contrast = await page.locator('#faq .section-title').evaluate(element => {
    const luminance = colour => { const context = document.createElement('canvas').getContext('2d'); context.fillStyle = colour; context.fillRect(0, 0, 1, 1); return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map(value => value / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0); };
    const [low, high] = [getComputedStyle(element).color, getComputedStyle(document.body).backgroundColor].map(luminance).sort((a, b) => a - b);
    return (high + .05) / (low + .05);
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
});

test('phones and touch screens keep the plain hero without the particle canvas', async ({ browser, browserName }) => {
  // Two full page loads, each waiting for `load` (the field would only appear after it),
  // and the field is only created after load/idle.
  test.setTimeout(90000);
  for (const options of [{ viewport: { width: 390, height: 844 } }, { viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true }]) {
    const compatible = { ...options };
    if (browserName === 'firefox') delete compatible.isMobile;
    const context = await browser.newContext({ ...compatible, reducedMotion: 'no-preference' });
    const page = await context.newPage();
    await page.goto('/');
    await page.waitForLoadState('load');
    await page.waitForTimeout(2500);
    await expect(page.locator('.hero-particles')).toHaveCount(0);
    await expect(page.locator('.planet-primary-cta')).toBeVisible();
    await context.close();
  }
});

test('choosing a Lab turns the galaxy until that Lab stands in front, and buttons and spheres highlight together', async ({ page }) => {
  await page.goto('/');
  await page.locator('#nexus-viewport').scrollIntoViewIfNeeded();
  await expect(page.locator('.nexus-canvas')).toBeVisible();
  const point = id => page.locator(`.nexus-node[data-lab="${id}"]`).evaluate(node => node.dataset.canvasPoint.split(',').map(Number));
  for (const id of ['mathlab', 'biolab']) {
    await page.locator(`.nexus-node[data-lab="${id}"]`).click();
    // A Lab at the far side is centred too, so being centred only counts once it is also the nearest one.
    await expect.poll(async () => {
      const [x, front] = await point(id), others = await Promise.all(['chemlab', 'physicslab', 'itlab'].map(point));
      return Math.abs(x - .5) < .02 && others.every(other => other[1] < front);
    }, { timeout: 8000 }).toBe(true);
  }
  const [x, y] = await point('biolab');
  const box = await page.locator('.nexus-canvas').boundingBox();
  await page.mouse.move(box.x + x * box.width, box.y + y * box.height);
  await expect(page.locator('.nexus-node[data-lab="biolab"]')).toHaveClass(/is-hinted/);
  await page.mouse.move(box.x + 4, box.y + 4);
  await expect(page.locator('.nexus-node.is-hinted')).toHaveCount(0);
});

test('with reduced motion a chosen Lab is placed in front at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#nexus-viewport').scrollIntoViewIfNeeded();
  await expect(page.locator('.nexus-canvas')).toBeVisible();
  const node = page.locator('.nexus-node[data-lab="mathlab"]');
  await node.click();
  expect(Math.abs(await node.evaluate(element => Number(element.dataset.canvasPoint.split(',')[0])) - .5)).toBeLessThan(.02);
});
