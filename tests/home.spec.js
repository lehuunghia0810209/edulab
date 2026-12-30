import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { readPlanetScene } from './hero-helpers.js';

const screenshotDir = process.env.EDULAB_HOME_QA_DIR || 'test-results/visual-evidence';
test.beforeAll(async () => mkdir(screenshotDir, { recursive: true }));

async function revealPageSections(page) {
  const sections = page.locator('.reveal-section');
  for (let index = 0; index < await sections.count(); index += 1) {
    const section = sections.nth(index);
    await section.scrollIntoViewIfNeeded();
    await expect(section).toHaveClass(/is-visible/);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
}

test('official EduLab identity and social metadata use the confirmed Home URL', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page).toHaveTitle(/EduLab — Education Laboratory/);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://edulab-education.pages.dev/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://edulab-education.pages.dev/brand/edulab-og.png');
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', 'https://edulab-education.pages.dev/brand/edulab-og.png');
  await expect(page.locator('link[rel="icon"][sizes="32x32"]')).toHaveAttribute('href', '/brand/edulab-icon-32.png');
  const ogImage = await page.request.get('/brand/edulab-og.png');
  const favicon = await page.request.get('/brand/edulab-icon-32.png');
  expect(ogImage.ok()).toBeTruthy();
  expect(favicon.ok()).toBeTruthy();
  await expect(page.locator('.lab-card')).toHaveCount(5);
  await revealPageSections(page);
  await expect(page.locator('.reveal-section:not(.is-visible)')).toHaveCount(0);
  await page.screenshot({ path: `${screenshotDir}/home-brand-desktop.png`, fullPage: true, animations: 'disabled' });

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#burger-btn')).toBeVisible();
  await expect(page.locator('.lab-card')).toHaveCount(5);
  await page.screenshot({ path: `${screenshotDir}/home-brand-mobile.png`, fullPage: true, animations: 'disabled' });
});

test('desktop navigation and core controls', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const nav = page.locator('#primary-nav');
  await expect(nav).toBeVisible();
  await expect(nav).not.toHaveAttribute('inert');
  await expect(nav).toHaveAttribute('aria-hidden', 'false');
  await page.getByRole('link', { name: 'Knowledge Galaxy', exact: true }).first().click();
  await expect(page).toHaveURL(/#nexus$/);
  await expect(page.locator('.nav-link[href="#nexus"]')).toHaveClass(/is-active/);
  await page.getByRole('link', { name: 'Thông tin', exact: true }).first().focus();
  await expect(page.getByRole('link', { name: 'Thông tin', exact: true }).first()).toBeFocused();
  expect(errors).toEqual([]);
});

test('mobile navigation survives Escape and resize', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const burger = page.locator('#burger-btn');
  const nav = page.locator('#primary-nav');
  await expect(nav).toHaveAttribute('inert');
  await burger.click();
  await expect(nav).not.toHaveAttribute('inert');
  await expect(burger).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('main')).toHaveAttribute('inert');
  const menuBox = await nav.boundingBox();
  expect(menuBox.height).toBeGreaterThan(600);
  expect(await page.evaluate(() => document.elementFromPoint(200, 500)?.closest('#primary-nav') !== null)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(burger).toBeFocused();
  await expect(nav).toHaveAttribute('inert');
  await expect(page.locator('main')).not.toHaveAttribute('inert');
  await burger.click();
  await page.locator('.nav-link[href="#faq"]').click();
  await expect(page).toHaveURL(/#faq$/);
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(nav).not.toHaveAttribute('inert');
  await expect(nav).toHaveAttribute('aria-hidden', 'false');
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(nav).toHaveAttribute('inert');
  await expect(burger).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(nav).toHaveAttribute('inert');
});

test('the logo closes the open mobile menu before returning to the top', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#nexus');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1000);
  await page.locator('#burger-btn').click();
  await expect(page.locator('main')).toHaveAttribute('inert');
  await page.locator('.site-header .brand-link').click();
  await expect(page.locator('#burger-btn')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('main')).not.toHaveAttribute('inert');
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(20);
});

test('exactly one navigation link is announced as the current section', async ({ page }) => {
  await page.goto('/');
  for (const id of ['top', 'nexus', 'faq']) {
    await page.evaluate(hash => { location.hash = hash; }, id);
    await expect(page.locator(`.nav-link[data-nav-section="${id}"]`)).toHaveAttribute('aria-current', 'location');
    await expect(page.locator('.nav-link[aria-current]')).toHaveCount(1);
  }
});

test('a jump made while the page is still scrolling to another one is not lost', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const top = id => page.evaluate(name => Math.round(document.getElementById(name).getBoundingClientRect().top), id);
  const near = async id => Math.abs(await top(id) - 100); // The page stops 100 px above a section, under the header.
  // Both jumps are made in the page, the second one while the first is under way.
  const jumps = (first, second) => page.evaluate(async ([a, b]) => {
    document.querySelector(a).click();
    const from = scrollY;
    await new Promise(done => addEventListener('scroll', function seen() { if (Math.abs(scrollY - from) > 80) { removeEventListener('scroll', seen); done(); } }));
    await new Promise(done => setTimeout(done, 40));
    document.querySelector(b).click();
  }, [first, second]);
  await jumps('.nav-link[href="#nexus"]', '.nav-link[href="#faq"]');
  await expect.poll(() => near('faq')).toBeLessThanOrEqual(2);
  await expect(page.locator('.nav-link[data-nav-section="faq"]')).toHaveAttribute('aria-current', 'location');
  await jumps('.nav-link[href="#nexus"]', '#back-to-top');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(5);
  await jumps('.nav-link[href="#faq"]', '.nav-link[href="#nexus"]');
  await expect.poll(() => near('nexus')).toBeLessThanOrEqual(2);
  // The address already says #nexus, so this second jump changes nothing in it.
  await page.evaluate(() => document.getElementById('faq').scrollIntoView({ behavior: 'instant' }));
  await jumps('#back-to-top', '.nav-link[href="#nexus"]');
  await expect.poll(() => near('nexus')).toBeLessThanOrEqual(2);
  expect(await page.evaluate(() => location.hash)).toBe('#nexus');
  // Back is left to the browser: Firefox and WebKit return to where the page was, Chromium to the section in the address.
  await page.evaluate(() => scrollTo({ top: 700, behavior: 'instant' }));
  await page.waitForTimeout(300);
  await page.locator('.nav-link[href="#faq"]').click();
  await expect.poll(() => near('faq')).toBeLessThanOrEqual(2);
  await page.goBack();
  await expect.poll(() => browserName === 'chromium' ? near('nexus') : page.evaluate(() => Math.round(Math.abs(scrollY - 700)))).toBeLessThanOrEqual(2);
  expect(await page.evaluate(() => location.hash)).toBe('#nexus');
});

test('the Hero copy and header stay visible when the application script cannot load', async ({ page }) => {
  await page.route('**/src/main.js*', route => route.abort());
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/anim/);
  for (const selector of ['.brand-link', '.planet-primary-cta', '#planet-lede']) await expect(page.locator(selector).first()).toHaveCSS('opacity', '1');
  expect(await page.locator('#planet-title-text').evaluate(element => element.getBoundingClientRect().bottom - element.parentElement.getBoundingClientRect().bottom)).toBeLessThanOrEqual(1);
});

test('the skip link is readable in both themes', async ({ page }) => {
  await page.goto('/');
  await page.locator('.skip-link').focus();
  await expect(page.locator('.skip-link')).toBeInViewport();
  for (const theme of ['dark', 'light']) {
    const ratio = await page.locator('.skip-link').evaluate((element, name) => {
      document.documentElement.dataset.theme = name;
      const luminance = colour => colour.match(/[\d.]+/g).slice(0, 3).map(value => value / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0);
      const [low, high] = [getComputedStyle(element).color, getComputedStyle(element).backgroundColor].map(luminance).sort((a, b) => a - b);
      return (high + .05) / (low + .05);
    }, theme);
    expect(ratio, theme).toBeGreaterThanOrEqual(4.5);
  }
});

test('links and planet buttons name their target, and new tabs are announced', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.lab-card').getByRole('link', { name: /^Xem Lab ChemLab — Hóa học \(mở trong tab mới\)$/ })).toHaveCount(1);
  const links = await page.locator('a[target="_blank"]').evaluateAll(all => all.map(link => link.textContent.replace(/\s+/g, ' ')));
  expect(links.length).toBeGreaterThan(5);
  expect(links.filter(text => !text.includes('mở trong tab mới'))).toEqual([]);
  // Voice control users say the visible label, also after the planets change places.
  for (let step = 0; step < 3; step += 1) {
    for (const side of ['left', 'right']) {
      const label = await page.locator(`#planet-${side}-label`).textContent();
      await expect(page.locator(`.planet-side-${side}`)).toHaveAttribute('aria-label', new RegExp(label));
    }
    await page.locator('.planet-side-right').click();
  }
});

test('the fallback Nexus never stays tilted after the pointer leaves', async ({ page, browserName }) => {
  await page.addInitScript(() => { window.WebGLRenderingContext = undefined; });
  await page.goto('/');
  const viewport = page.locator('#nexus-viewport');
  test.skip(!(await page.evaluate(() => matchMedia('(pointer: fine)').matches)), `${browserName} has no fine pointer here.`);
  await viewport.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  const move = leave => viewport.evaluate(async (element, leaves) => {
    const { left, top } = element.getBoundingClientRect();
    element.dispatchEvent(new PointerEvent('pointermove', { clientX: left + 10, clientY: top + 10 }));
    if (leaves) element.dispatchEvent(new PointerEvent('pointerleave'));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return element.style.transform;
  }, leave);
  expect(await move(false)).toContain('rotate');
  expect(await move(true)).toBe('');
  expect(await move(false)).toContain('rotate');
  // Turning motion off under a resting pointer must level it as well.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
  await expect.poll(() => viewport.evaluate(element => element.style.transform)).toBe('');
});

test('a reload in the middle of the page shows the scrolled header, progress and back to top', async ({ page }) => {
  await page.goto('/');
  for (let round = 0; round < 3; round += 1) {
    await page.evaluate(() => scrollTo({ top: 2000, behavior: 'instant' }));
    await page.waitForTimeout(200);
    await page.reload();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1500);
    await expect(page.locator('#site-header')).toHaveClass(/is-scrolled/);
    await expect(page.locator('#back-to-top')).toHaveClass(/is-shown/);
    expect(await page.locator('#scroll-progress').evaluate(bar => new DOMMatrix(getComputedStyle(bar).transform).a)).toBeGreaterThan(.2);
  }
});

test('leaving a Nexus selection by keyboard returns focus to that Lab', async ({ page }) => {
  await page.goto('/');
  const node = page.locator('.nexus-node[data-lab="biolab"]');
  for (const control of ['#nexus-reset-btn', '#nexus-core-btn']) {
    await node.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#nexus-hud-name')).toHaveText('BioLab');
    await page.locator(control).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#nexus-hud-name')).toHaveText('EduLab Knowledge Nexus');
    await expect(node).toBeFocused();
  }
});

test('Nexus selection, reset, raycast and fallback controls', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.locator('#nexus').scrollIntoViewIfNeeded();
  await expect(page.locator('.nexus-canvas')).toBeVisible();
  for (const [id, name] of [['chemlab', 'ChemLab'], ['physicslab', 'PhysicsLab'], ['itlab', 'ITLab']]) {
    await page.locator(`.nexus-node[data-lab="${id}"]`).click();
    await expect(page.locator('#nexus-hud-name')).toHaveText(name);
    await expect(page.locator('.nexus-node[aria-pressed="true"]')).toHaveCount(1);
  }
  await page.locator('#nexus-reset-btn').click();
  await expect(page.locator('#nexus-hud-name')).toHaveText('EduLab Knowledge Nexus');
  await page.locator('.nexus-canvas').scrollIntoViewIfNeeded();
  const box = await page.locator('.nexus-canvas').boundingBox();
  // After the reset the five Labs glide back to their streams; aim once ChemLab has slowed to its usual drift.
  const aim = async () => (await page.locator('.nexus-node[data-lab="chemlab"]').getAttribute('data-canvas-point')).split(',').map(Number);
  await expect.poll(async () => { const from = await aim(); await page.waitForTimeout(200); const to = await aim(); return Math.hypot(to[0] - from[0], to[1] - from[1]); }).toBeLessThan(.006);
  const [x, y] = await aim();
  await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
  await expect(page.locator('#nexus-hud-name')).toHaveText('ChemLab');

  const fallback = await page.context().newPage();
  await fallback.addInitScript(() => { window.WebGLRenderingContext = undefined; });
  await fallback.goto('/');
  await expect(fallback.locator('.nexus-canvas')).toHaveCount(0);
  await fallback.locator('.nexus-node[data-lab="biolab"]').click();
  await expect(fallback.locator('#nexus-hud-name')).toHaveText('BioLab');
  await expect(fallback.locator('.nexus-ring-outer')).toHaveCSS('animation-play-state', 'running');
  await fallback.locator('#reduce-motion-setting').check();
  await expect(fallback.locator('.nexus-ring-outer')).toHaveCSS('animation-play-state', 'paused');
  await fallback.locator('#reduce-motion-setting').uncheck();
  await fallback.locator('#faq').scrollIntoViewIfNeeded();
  await expect(fallback.locator('.nexus-ring-outer')).toHaveCSS('animation-play-state', 'paused');
  await fallback.close();
});

test('theme, FAQ, Lab URL states and toast', async ({ page }) => {
  await page.goto('/');
  await page.locator('#theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('#theme-toggle')).toHaveAttribute('aria-label', 'Chuyển sang giao diện tối');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.locator('#theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const faq = page.locator('#faq-btn-1');
  await faq.focus();
  await page.keyboard.press('Enter');
  await expect(faq).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  await expect(faq).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#faq-ans-1')).toBeVisible();
  for (const item of await page.locator('.faq-item').all()) {
    const trigger = item.locator('.faq-trigger');
    if (await trigger.getAttribute('aria-expanded') === 'true') continue;
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  }
  await expect(page.locator('.lab-card').first().locator('a')).toHaveAttribute('href', 'https://example.org/chem');
  await page.locator('.lab-card').nth(1).getByRole('button', { name: /Chưa cập nhật liên kết/ }).click();
  await expect(page.locator('#status-toast')).toContainText('PhysicsLab');
  await expect(page.locator('#status-toast')).toHaveCSS('pointer-events', 'none');
  await expect(page.locator('.lab-card')).toHaveCount(5);
});

test('Lab actions stay consistent across sections', async ({ page }) => {
  await page.goto('/');
  await page.locator('.nexus-node[data-lab="chemlab"]').click();
  await expect(page.locator('#nexus-hud-cta-slot a')).toHaveAttribute('href', 'https://example.org/chem');
  await page.locator('.nexus-node[data-lab="physicslab"]').click();
  await expect(page.locator('#nexus-hud-cta-slot button')).toContainText('Chưa cập nhật liên kết');
  await expect(page.locator('#footer-lab-links a').first()).toHaveAttribute('href', 'https://example.org/chem');
  await expect(page.locator('#footer-lab-links button').first()).toContainText('PhysicsLab');
});

test('footer navigation and back to top', async ({ page }) => {
  await page.goto('/');
  await page.locator('.site-footer a[href="#faq"]').click();
  await expect(page).toHaveURL(/#faq$/);
  await page.locator('#back-to-top').click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(20);
});

test('WebGL initialization failure keeps Nexus usable', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      return type === 'webgl' || type === 'webgl2' ? null : original.call(this, type, ...args);
    };
  });
  await page.goto('/');
  await expect(page.locator('.nexus-viewport')).not.toHaveClass(/has-webgl/);
  await page.locator('.nexus-node[data-lab="mathlab"]').click();
  await expect(page.locator('#nexus-hud-name')).toHaveText('MathLab');
});

test('WebGL context loss retains fallback and restores the scene', async ({ page }) => {
  await page.goto('/');
  await page.locator('#nexus').scrollIntoViewIfNeeded();
  const canvas = page.locator('.nexus-canvas');
  await expect(canvas).toBeVisible();
  const oldCanvas = await canvas.elementHandle();
  await oldCanvas.evaluate(element => element.dispatchEvent(new Event('webglcontextlost', { cancelable: true })));
  await expect(page.locator('.nexus-viewport')).not.toHaveClass(/has-webgl/);
  await page.locator('.nexus-node[data-lab="itlab"]').click();
  await expect(page.locator('#nexus-hud-name')).toHaveText('ITLab');
  await oldCanvas.evaluate(element => element.dispatchEvent(new Event('webglcontextrestored')));
  await expect(page.locator('.nexus-canvas')).toBeVisible();
  await expect(page.locator('.nexus-viewport')).toHaveClass(/has-webgl/);
});

test('a real Nexus context loss is survived repeatedly with one live scene', async ({ page }) => {
  await page.goto('/');
  await page.locator('#nexus-viewport').scrollIntoViewIfNeeded();
  const viewport = page.locator('.nexus-viewport');
  for (let round = 0; round < 3; round += 1) {
    await expect(viewport).toHaveClass(/has-webgl/);
    const supported = await page.locator('.nexus-canvas').evaluate(canvas => {
      (window.qaNexusCanvases ||= []).push(canvas);
      window.qaNexusContext = canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context');
      window.qaNexusContext?.loseContext();
      return Boolean(window.qaNexusContext);
    });
    test.skip(!supported, 'This engine does not expose WEBGL_lose_context.');
    await expect(viewport).not.toHaveClass(/has-webgl/);
    await page.evaluate(() => window.qaNexusContext.restoreContext());
  }
  await expect(viewport).toHaveClass(/has-webgl/);
  await expect(page.locator('.nexus-canvas')).toHaveCount(1);
  // Browsers cap live contexts; ones left behind here would in the end take the Hero's.
  await expect.poll(() => page.evaluate(() => window.qaNexusCanvases.filter(canvas => !canvas.getContext('webgl2').isContextLost()).length)).toBe(0);
  const node = page.locator('.nexus-node[data-lab="itlab"]'), point = await node.getAttribute('data-canvas-point');
  await expect(node).not.toHaveAttribute('data-canvas-point', point);
});

test('reduced motion, responsive widths and screenshots', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  for (const [width, height] of [[320, 700], [360, 780], [375, 812], [390, 844], [430, 932], [580, 900], [768, 1024], [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440], [1024, 600], [390, 560]]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.planet-title')).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    if ([320, 390, 768, 1024, 1440, 1920].includes(width)) {
      await page.screenshot({ path: `${screenshotDir}/home-${width}.png`, fullPage: true });
    }
    if ([320, 390, 768, 1024, 1440, 1920].includes(width)) {
      await page.locator('.planet-hero').screenshot({ path: `${screenshotDir}/hero-${width}-${height}.png` });
    }
  }
  await page.locator('.nexus-node[data-lab="mathlab"]').click();
  await expect(page.locator('#nexus-hud-name')).toHaveText('MathLab');
  await expect.poll(async () => (await readPlanetScene(page))?.running).toBe(false);
});

test('normal motion visual states', async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    await page.goto('/');
    for (const section of await page.locator('.reveal-section').all()) {
      await section.scrollIntoViewIfNeeded();
    }
    await page.locator('#top').scrollIntoViewIfNeeded();
    await page.waitForTimeout(2200);
    await page.screenshot({ path: `${screenshotDir}/normal-${width}.png`, fullPage: true });
    await page.locator('.planet-hero').screenshot({ path: `${screenshotDir}/hero-normal-${width}.png` });
    await page.locator('.nexus-node[data-lab="physicslab"]').click();
    await page.locator('.nexus-stage').screenshot({ path: `${screenshotDir}/nexus-selected-${width}.png` });
    if (width === 390) {
      await page.locator('#burger-btn').click();
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => document.elementFromPoint(200, 500)?.closest('#primary-nav') !== null)).toBe(true);
      await page.screenshot({ path: `${screenshotDir}/mobile-menu.png` });
    } else {
      await page.locator('#theme-toggle').click();
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${screenshotDir}/light-hero.png` });
    }
  }
});

test('planet switcher is reversible and keeps labels, artwork and media in sync', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const hero = page.locator('.planet-hero');
  const left = hero.locator('.planet-side-left');
  const right = hero.locator('.planet-side-right');
  const assertState = async (featured, leftPlanet, rightPlanet) => {
    await expect.poll(() => hero.evaluate(element => ({
      featured: element.dataset.featured,
      title: element.querySelector('.planet-title').textContent.trim(),
      left: element.querySelector('.planet-side-left').dataset.planet,
      right: element.querySelector('.planet-side-right').dataset.planet,
      posters: [...element.querySelectorAll('.planet-poster.is-active')].map(poster => poster.dataset.planet),
      leftLabel: element.querySelector('#planet-left-label').textContent,
      rightLabel: element.querySelector('#planet-right-label').textContent,
      scrollX, scrollLeft: element.scrollLeft,
      canvases: element.querySelectorAll('.planet-canvas').length,
    }))).toEqual({ featured, title: featured.toUpperCase(), left: leftPlanet, right: rightPlanet,
      posters: [featured], leftLabel: leftPlanet.toUpperCase(), rightLabel: rightPlanet.toUpperCase(), scrollX: 0, scrollLeft: 0, canvases: 1 });
    await expect.poll(async () => (await readPlanetScene(page))?.selected).toBe(featured);
  };
  await assertState('earth', 'venus', 'mars');
  await expect(hero.locator('.planet-canvas')).toHaveCount(1);
  await page.waitForTimeout(2200);
  await hero.screenshot({ path: `${screenshotDir}/planet-earth.png` });
  await right.click();
  await assertState('mars', 'earth', 'venus');
  await page.waitForTimeout(700);
  await hero.screenshot({ path: `${screenshotDir}/planet-mars.png` });
  await left.click();
  await assertState('earth', 'venus', 'mars');
  await left.click();
  await assertState('venus', 'earth', 'mars');
  await page.waitForTimeout(700);
  await hero.screenshot({ path: `${screenshotDir}/planet-venus.png` });
  await right.click();
  await assertState('mars', 'earth', 'venus');
  await right.click();
  await assertState('venus', 'earth', 'mars');
  await left.click();
  await assertState('earth', 'venus', 'mars');
  await expect(hero.locator('.planet-canvas')).toHaveCount(1);
  await page.setViewportSize({ width: 390, height: 844 });
  await right.focus();
  await page.keyboard.press('Enter');
  await assertState('mars', 'earth', 'venus');
  await page.waitForTimeout(700);
  await hero.screenshot({ path: `${screenshotDir}/planet-mobile-mars.png` });
  await page.setViewportSize({ width: 320, height: 700 });
  await left.click();
  await assertState('earth', 'venus', 'mars');
});

test('planet poster and controls survive unavailable WebGL and reduced motion', async ({ page }) => {
  await page.addInitScript(() => { window.WebGLRenderingContext = undefined; });
  await page.goto('/');
  await page.getByRole('button', { name: 'Khám phá Sao Kim' }).click();
  await expect(page.locator('.planet-poster.is-active')).toHaveAttribute('data-planet', 'venus');
  await expect(page.locator('.planet-poster.is-active')).toHaveCSS('opacity', '1');
  await expect(page.locator('.planet-title')).toHaveText('VENUS');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
  await expect(page.locator('.planet-canvas')).toHaveCount(0);
  await expect(page.locator('.planet-primary-cta')).toBeVisible();
  await page.locator('.planet-primary-cta').click();
  await expect(page).toHaveURL(/#kham-pha-lab$/);
  await page.goto('/');
  await page.locator('.planet-scroll').click();
  await expect(page).toHaveURL(/#kham-pha-lab$/);
});

test('rapid planet switching settles on the last requested state', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator('.planet-hero');
  await hero.locator('.planet-side-right').click();
  await hero.locator('.planet-side-right').click();
  await hero.locator('.planet-side-left').click();
  await hero.locator('.planet-side-right').click();
  await expect(hero).toHaveAttribute('data-featured', 'mars');
  await expect(hero.locator('.planet-poster.is-active')).toHaveCount(1);
  await expect.poll(async () => (await readPlanetScene(page))?.selected).toBe('mars');
  await expect(hero.locator('.planet-canvas')).toHaveCount(1);
});

test('poster failure activates the geometric hero fallback', async ({ page }) => {
  await page.route('**/assets/planet-*.webp', route => route.abort());
  await page.goto('/');
  await expect(page.locator('.planet-hero')).toHaveClass(/has-poster-fallback/);
  await expect(page.locator('.planet-poster[data-planet="earth"]')).toHaveClass(/is-broken/);
  await expect(page.locator('.planet-primary-cta')).toBeVisible();
});

test('unavailable WebGL keeps recognizable side planet fallbacks', async ({ page }) => {
  await page.addInitScript(() => { window.WebGLRenderingContext = undefined; });
  await page.goto('/');
  await expect(page.locator('.planet-side.has-fallback')).toHaveCount(2);
  await page.locator('.planet-side-right').click();
  await expect(page.locator('.planet-title')).toHaveText('MARS');
  await expect(page.locator('.planet-side.has-fallback')).toHaveCount(2);
});

test('core Lab content and configured links work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('.lab-card')).toHaveCount(5);
  await expect(page.locator('.lab-card').first().getByRole('link')).toHaveAttribute('href', 'https://example.org/chem');
  await expect(page.locator('#footer-lab-links a[href="https://example.org/chem"]')).toHaveCount(1);
  // No script means no accordion: every answer and the contact links are readable.
  for (const panel of await page.locator('.faq-panel').all()) await expect(panel).toBeVisible();
  await expect(page.locator('.faq-contact a[href="mailto:huwnghiax0810@gmail.com"]')).toBeVisible();
  await expect(page.locator('a[href="#bo-kham-pha"], a[href="#he-sinh-thai"]')).toHaveCount(0);
  await context.close();
});

test('planet controls support keyboard activation', async ({ page }) => {
  await page.goto('/');
  const planet = page.getByRole('button', { name: 'Khám phá Sao Hỏa' });
  await planet.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.planet-title')).toHaveText('MARS');
});

test('page supports 200 percent pinch zoom and equivalent layout reflow', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  if (browserName === 'chromium') {
  const client = await page.context().newCDPSession(page);
  await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 });
  await expect(page.locator('.planet-primary-cta')).toBeVisible();
  await page.locator('#kham-pha-lab').scrollIntoViewIfNeeded();
  await expect(page.locator('.lab-card').first()).toBeVisible();
  await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
  }
  // 1440px at 200% browser zoom has a 720 CSS pixel layout viewport.
  await page.setViewportSize({ width: 720, height: 450 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  await expect(page.locator('#burger-btn')).toBeVisible();
});

test('every Lab keeps artwork, status and one safe action', async ({ page }) => {
  await page.goto('/');
  for (const card of await page.locator('.lab-card').all()) {
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator('.lab-artwork-box svg')).toBeVisible();
    expect(await card.locator('.lab-artwork-box svg').innerHTML()).not.toMatch(/NaN|undefined/);
    await expect(card.locator('.lab-status-pill')).toBeVisible();
    await expect(card.locator('.lab-card-footer').locator('a, button')).toHaveCount(1);
  }
});

test('Lab artwork stays inside its card at every layout width', async ({ page }) => {
  await page.goto('/');
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const outside = await page.locator('.lab-card').evaluateAll(cards => cards.filter(card => {
      const frame = card.getBoundingClientRect();
      const box = card.querySelector('.lab-artwork-box svg').getBoundingClientRect();
      return box.width < 150 || box.left < frame.left - 1 || box.right > frame.right + 1;
    }).map(card => card.dataset.lab));
    expect(outside, `artwork outside its card at ${width}px`).toEqual([]);
  }
});

test('the first section heading appears on a phone as soon as it scrolls into view', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.evaluate(() => {
    const hero = document.querySelector('.planet-hero').getBoundingClientRect();
    window.scrollTo({ top: hero.bottom + scrollY - innerHeight * .6, behavior: 'instant' });
  });
  await expect(page.locator('#kham-pha-lab .section-header-row')).toHaveCSS('opacity', '1');
});

test('the Hero introduction is readable during the entrance', async ({ page }) => {
  await page.addInitScript(() => {
    window.ledeOpacity = [];
    new MutationObserver(() => {
      const lede = document.getElementById('planet-lede');
      if (lede && document.documentElement.classList.contains('anim')) window.ledeOpacity.push(getComputedStyle(lede).opacity);
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  });
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => window.ledeOpacity.length)).toBeGreaterThan(0);
  expect(await page.evaluate(() => [...new Set(window.ledeOpacity)])).toEqual(['1']);
});

test('major sections resolve their individual reveal states', async ({ page }) => {
  await page.goto('/');
  for (const id of ['kham-pha-lab', 'nexus', 'faq']) {
    const section = page.locator('#' + id);
    await section.scrollIntoViewIfNeeded();
    await expect(section).toHaveClass(/is-visible/);
    await expect(section.locator('.motion-item').first()).toHaveCSS('opacity', '1');
  }
});

test('all Hero fallback media can fail without broken-image UI', async ({ page }) => {
  await page.addInitScript(() => { window.WebGLRenderingContext = undefined; });
  await page.route('**/assets/planet-*.webp', route => route.abort());
  await page.goto('/');
  await expect(page.locator('.planet-hero')).toHaveClass(/has-poster-fallback/);
  await expect(page.locator('.planet-side.has-fallback')).toHaveCount(2);
  await page.locator('.planet-side-left').click();
  await expect(page.locator('.planet-title')).toHaveText('VENUS');
  await expect(page.locator('.planet-primary-cta')).toBeVisible();
});

test('footer links resolve and the redundant final CTA is gone', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#nexus-heading')).toHaveText(/^Tri thức luôn\s*chuyển động\.$/);
  await expect(page.getByText('Hành trình khám phá bắt đầu từ đây')).toHaveCount(0);
  await expect(page.locator('.final-cta-box')).toHaveCount(0);
  await expect(page.locator('.footer-bottom')).toContainText('5 phòng Lab');
  await expect(page.getByText('1 nền tảng đánh giá', { exact: true })).toHaveCount(0);
  const targets = await page.locator('a[href^="#"]').evaluateAll(links => links.map(link => link.getAttribute('href')));
  for (const hash of new Set(targets)) await expect(page.locator(hash), hash).toHaveCount(1);
  for (const title of ['Khám phá', 'Sản phẩm', 'Thông tin']) await expect(page.locator('.footer-col-title', { hasText: title })).toHaveCount(1);
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  }
});

test('Knowledge Galaxy fills its enlarged stage', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.locator('#nexus').scrollIntoViewIfNeeded();
  await expect(page.locator('.nexus-canvas')).toBeVisible();
  const box = await page.locator('#nexus-viewport').boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(700);
  // The Labs come out of the core when the Galaxy is first seen; measure the finished system.
  await page.waitForTimeout(3600);
  // The core badge is sized from the fitted camera distance (108px here), so it detects both a shrunken and an overflowing system.
  const core = await page.locator('#nexus-viewport').evaluate(element => Number.parseFloat(element.style.getPropertyValue('--nexus-core-size')));
  expect(core).toBeGreaterThanOrEqual(98);
  expect(core).toBeLessThanOrEqual(120);
  const layout = await page.locator('#nexus-viewport').evaluate(element => ({
    points: [...element.querySelectorAll('.nexus-node')].map(node => node.dataset.canvasPoint.split(',').map(Number)),
    controlsTop: 1 - element.querySelector('.galaxy-controls').offsetHeight / element.clientHeight,
  }));
  const xs = layout.points.map(point => point[0]), ys = layout.points.map(point => point[1]);
  expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(.42);
  expect(Math.min(...xs)).toBeGreaterThan(.06);
  expect(Math.max(...xs)).toBeLessThan(.94);
  expect(Math.max(...ys)).toBeLessThan(layout.controlsTop);
});

// Each centre comes from different rendered pixels: the badge's CSS border, the WebGL core dash ring and the WebGL ITLab orbit.
async function measureGalaxyCentres(page, scale) {
  const viewport = page.locator('#nexus-viewport');
  const nodes = await viewport.evaluate(element => [...element.querySelectorAll('.nexus-node')].map(node => {
    const [x, y] = node.dataset.canvasPoint.split(',').map(Number);
    return [x * element.clientWidth, y * element.clientHeight + 12];
  }));
  const png = await page.screenshot({ clip: await viewport.boundingBox() });
  return page.evaluate(async ({ data, scale, nodes }) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + data;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const px = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const bg = [0, 1, 2].map(channel => { const values = []; for (let i = channel; i < px.length; i += 388) values.push(px[i]); values.sort((a, b) => a - b); return values[values.length >> 1]; });
    const select = test => { const out = []; for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) { const i = (y * canvas.width + x) * 4; if (test(px[i] - bg[0], px[i + 1] - bg[1], px[i + 2] - bg[2], px[i])) out.push([x / scale, y / scale]); } return out; };
    const solve = (matrix, vector) => {
      const a = matrix.map((row, i) => [...row, vector[i]]), n = vector.length;
      for (let i = 0; i < n; i++) { for (let k = i + 1; k < n; k++) { const f = a[k][i] / a[i][i]; for (let j = i; j <= n; j++) a[k][j] -= f * a[i][j]; } }
      const x = Array(n).fill(0);
      for (let i = n - 1; i >= 0; i--) { let s = a[i][n]; for (let j = i + 1; j < n; j++) s -= a[i][j] * x[j]; x[i] = s / a[i][i]; }
      return x;
    };
    const leastSquares = (rows, rhs) => { const n = rows[0].length, m = Array.from({ length: n }, () => Array(n).fill(0)), v = Array(n).fill(0); rows.forEach((row, k) => { for (let i = 0; i < n; i++) { v[i] += row[i] * rhs[k]; for (let j = 0; j < n; j++) m[i][j] += row[i] * row[j]; } }); return solve(m, v); };
    const circle = points => { const [d, e] = leastSquares(points.map(([x, y]) => [x, y, 1]), points.map(([x, y]) => -(x * x + y * y))); return [-d / 2, -e / 2]; };
    const ellipse = (points, origin) => {
      let keep = points, result;
      for (const tolerance of [25, 10, 5, 3]) {
        const q = keep.map(([x, y]) => [x - origin[0], y - origin[1]]);
        const [a, b, c, d, e] = leastSquares(q.map(([x, y]) => [x * x, x * y, y * y, x, y]), q.map(() => 1));
        const [u, v] = solve([[2 * a, b], [b, 2 * c]], [-d, -e]);
        const k = a * u * u + b * u * v + c * v * v + d * u + e * v;
        result = { centre: [u + origin[0], v + origin[1]], rx: Math.sqrt(Math.abs((1 - k) / a)), ry: Math.sqrt(Math.abs((1 - k) / c)) };
        keep = keep.filter(([x, y]) => Math.abs(Math.hypot((x - result.centre[0]) / result.rx, (y - result.centre[1]) / result.ry) - 1) * Math.min(result.rx, result.ry) < tolerance);
      }
      return result;
    };
    const teal = select((dr, dg, db) => dg > 35 && dg > dr + 15 && db > dr + 10);
    const ring = (start, inner, outer) => {
      let centre = start;
      for (let pass = 0; pass < 4; pass++) {
        const sectors = Array.from({ length: 48 }, () => []);
        teal.forEach(([x, y]) => { const d = Math.hypot(x - centre[0], y - centre[1]); if (d > inner && d < outer) sectors[Math.floor((Math.atan2(y - centre[1], x - centre[0]) + Math.PI) / (2 * Math.PI) * 48) % 48].push([x, y, d]); });
        const picks = sectors.filter(list => list.length).map(list => list.sort((a, b) => a[2] - b[2])[list.length >> 1]);
        const median = picks.map(p => p[2]).sort((a, b) => a - b)[picks.length >> 1];
        centre = circle(picks.filter(p => Math.abs(p[2] - median) < 4).map(([x, y]) => [x, y]));
      }
      return centre;
    };
    const purple = select((dr, dg, db, r) => dr > 25 && dr > dg + 4 && db > dg + 8 && r < 230).filter(([x, y]) => nodes.every(([nx, ny]) => Math.hypot(x - nx, y - ny) > 38));
    const start = [purple.reduce((s, p) => s + p[0], 0) / purple.length, purple.reduce((s, p) => s + p[1], 0) / purple.length];
    const orbit = ellipse(purple, start);
    const unit = orbit.rx / 3.65;
    // Lab labels can also be >235 in Firefox. Isolate the badge's connected white field before fitting its rendered border.
    const mask = new Uint8Array(canvas.width * canvas.height);
    for (let i = 0; i < mask.length; i++) mask[i] = px[i * 4] > 235 && px[i * 4 + 1] > 235 && px[i * 4 + 2] > 235 ? 1 : 0;
    const queue = new Int32Array(mask.length);
    let largest = { count: 0, x: 0, y: 0 };
    for (let start = 0; start < mask.length; start++) {
      if (!mask[start]) continue;
      let read = 0, end = 1, x = 0, y = 0;
      queue[0] = start;
      mask[start] = 0;
      while (read < end) {
        const point = queue[read++], column = point % canvas.width;
        x += column; y += Math.floor(point / canvas.width);
        for (const next of [column > 0 ? point - 1 : -1, column + 1 < canvas.width ? point + 1 : -1, point - canvas.width, point + canvas.width]) {
          if (next >= 0 && next < mask.length && mask[next]) { mask[next] = 0; queue[end++] = next; }
        }
      }
      if (end > largest.count) largest = { count: end, x, y };
    }
    const disc = [largest.x / largest.count / scale, largest.y / largest.count / scale];
    return { badge: ring(disc, .5 * unit, .66 * unit), core: ring(orbit.centre, .88 * unit, 1.03 * unit), orbit: orbit.centre };
  }, { data: png.toString('base64'), scale, nodes });
}

for (const deviceScaleFactor of [1, 1.25]) {
  test(`Knowledge Galaxy core, badge and orbits share one rendered centre — DPR ${deviceScaleFactor}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor });
    const page = await context.newPage();
    // The centres are measured from the colours of a screenshot, so nothing else may be drawn over the Galaxy.
    await page.addInitScript(() => localStorage.setItem('edulab-shin', 'off'));
    await page.goto('/');
    await page.locator('#nexus-viewport').scrollIntoViewIfNeeded();
    await expect(page.locator('.nexus-canvas')).toBeVisible();
    await page.evaluate(() => { document.querySelector('.site-header').style.visibility = 'hidden'; });
    await page.waitForTimeout(3600);
    const sizes = await page.evaluate(() => [document.querySelector('.nexus-canvas'), document.querySelector('#nexus-viewport')].map(element => Math.round(element.getBoundingClientRect().width)));
    expect(sizes[0], `canvas CSS width at DPR ${deviceScaleFactor}`).toBe(sizes[1]);
    const { badge, core, orbit } = await measureGalaxyCentres(page, deviceScaleFactor);
    for (const [name, centre] of [['core rings', core], ['ITLab orbit', orbit]]) {
      expect(Math.hypot(centre[0] - badge[0], centre[1] - badge[1]), `${name} vs badge at DPR ${deviceScaleFactor}`).toBeLessThanOrEqual(3);
    }
    await page.evaluate(async () => (await import('/src/modules/motion-controller.js')).pauseMotion());
    await context.close();
  });
}

test('the four retired sections are gone, with nothing left pointing at them', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  for (const id of ['bo-kham-pha', 've-edulab', 'cach-hoat-dong', 'he-sinh-thai']) {
    await expect(page.locator('#' + id)).toHaveCount(0);
    await expect(page.locator('a[href="#' + id + '"]')).toHaveCount(0);
  }
  await expect(page.locator('.explorer-workspace, .philosophy-list, .steps-timeline, .eco-architecture, #lab-search-input')).toHaveCount(0);
  for (const heading of ['Một cánh cửa. Nhiều hành trình học tập.', 'Học không chỉ là ghi nhớ.', 'Tra cứu & Xem trước không gian Lab.', 'Độc lập trong trải nghiệm. Kết nối trong tầm nhìn.']) {
    await expect(page.getByText(heading)).toHaveCount(0);
  }
  // Every in-page anchor and every aria reference still resolves.
  const dangling = await page.evaluate(() => {
    const anchors = [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href')).filter(href => href.length > 1 && !document.querySelector(href));
    const aria = [...document.querySelectorAll('[aria-labelledby], [aria-controls]')].flatMap(el => [el.getAttribute('aria-labelledby'), el.getAttribute('aria-controls')]).filter(Boolean).flatMap(value => value.split(' ')).filter(id => !document.getElementById(id));
    return [...anchors, ...aria];
  });
  expect(dangling).toEqual([]);
  // The five Labs are still one click away, in the cards and in the footer.
  await expect(page.locator('.lab-card .lab-card-footer').locator('a, button')).toHaveCount(5);
  await expect(page.locator('#footer-lab-links li')).toHaveCount(5);
  expect(errors).toEqual([]);
});

test('information and policies state the confirmed facts and official contacts', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#faq');
  await expect(section.locator('#faq-heading')).toHaveText('Thông tin & Chính sách EduLab.');
  await expect(section.locator('.faq-item')).toHaveCount(6);
  const text = await section.evaluate(element => element.textContent.replace(/\s+/g, ' '));
  expect(text).toContain('EduLab thuộc sở hữu của REVENGER STUDIO.');
  expect(text).not.toContain('của Huu Nghia');
  expect(text).toContain('Bạn cần được cho phép trước khi sao chép, tái sử dụng, phân phối hoặc chỉnh sửa');
  expect(text).toContain('tuân theo giấy phép riêng của họ');
  expect(text).toContain('EduLab được cập nhật khi có tính năng mới, nội dung học tập bổ sung hoặc bản sửa lỗi.');
  expect(text).not.toMatch(/không thu thập bất kỳ dữ liệu|mã hóa tuyệt đối|trong vòng \d+ (giờ|ngày)/i);
  for (const scope of ['.faq-contact', '#faq-ans-5', '.site-footer']) {
    await expect(page.locator(scope + ' a[href="mailto:huwnghiax0810@gmail.com"]')).toHaveCount(1);
    const facebook = page.locator(scope + ' a[href="https://www.facebook.com/huwnghiax/"]');
    await expect(facebook).toHaveCount(1);
    await expect(facebook).toHaveAttribute('rel', 'noopener noreferrer');
  }
  await expect(page.locator('.site-footer .footer-bottom')).toContainText('REVENGER STUDIO');
  // What the answer about stored data claims is what the page really stores.
  await page.locator('#theme-toggle').click();
  await page.locator('#reduce-motion-setting').check();
  expect(await page.evaluate(() => ({ keys: Object.keys(localStorage).sort(), session: sessionStorage.length, cookie: document.cookie }))).toEqual({ keys: ['edulab-reduce-motion', 'edulab-theme'], session: 0, cookie: '' });
});

test('the accordion works from the keyboard and keeps one name per panel', async ({ page }) => {
  await page.goto('/');
  const triggers = page.locator('.faq-trigger');
  await triggers.nth(2).focus();
  await page.keyboard.press('Space');
  await expect(triggers.nth(2)).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#faq-ans-3')).toBeVisible();
  await expect(page.locator('#faq-ans-3')).toContainText('giao diện sáng/tối');
  await page.keyboard.press('Tab');
  await expect(triggers.nth(3)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(triggers.nth(2)).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#faq-ans-3')).toBeHidden();
  for (const trigger of await triggers.all()) {
    const panel = page.locator('#' + await trigger.getAttribute('aria-controls'));
    await expect(panel).toHaveAttribute('role', 'region');
    await expect(panel).toHaveAttribute('aria-labelledby', await trigger.getAttribute('id'));
  }
});
