import { expect, test } from '@playwright/test';

async function open(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/');
  await expect(page.locator('.shin')).toHaveAttribute('data-renderer', 'webgl', { timeout: 20000 });
  return errors;
}
/** Centre of Shin in viewport pixels. */
const where = page => page.locator('.shin-body').evaluate(body => { const box = body.getBoundingClientRect(); return { x: box.x + box.width / 2, y: box.y + box.height / 2 }; });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
async function settled(page) {
  await expect.poll(async () => { const a = await where(page); await page.waitForTimeout(160); return distance(a, await where(page)); }, { timeout: 15000 }).toBeLessThan(6);
  return where(page);
}

test('Shin loads after the page, greets, and never takes a click', async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator('.shin-bubble')).toContainText('Mình là Shin', { timeout: 8000 });
  await expect(page.locator('.shin')).toHaveAttribute('aria-hidden', 'true');
  const cta = await page.locator('.planet-primary-cta').boundingBox();
  await page.mouse.move(cta.x + 30, cta.y + 20);
  await page.waitForTimeout(900);
  await page.mouse.click(cta.x + 30, cta.y + 20);
  await expect(page).toHaveURL(/#kham-pha-lab$/);
  expect(errors).toEqual([]);
});

test('Shin trails the cursor, settles beside it and stays inside the window', async ({ page }) => {
  await open(page);
  await page.mouse.move(300, 420);
  await settled(page);
  const target = { x: page.viewportSize().width - 40, y: 300 };
  await page.mouse.move(target.x, target.y);
  await page.waitForTimeout(60);
  expect(distance(await where(page), target)).toBeGreaterThan(200); // delayed, not glued to the pointer
  const rest = await settled(page);
  expect(distance(rest, target)).toBeLessThan(330);
  expect(distance(rest, target)).toBeGreaterThan(55);
  expect(rest.x).toBeLessThan(page.viewportSize().width - 40);
});

test('hovering a Lab brings Shin over with a line about it, and leaving ends the visit', async ({ page }) => {
  await open(page);
  const card = page.locator('.lab-card[data-lab="biolab"]');
  await card.scrollIntoViewIfNeeded();
  await card.locator('h3').hover();
  await expect(page.locator('.shin')).toHaveAttribute('data-context', 'biolab');
  await expect(page.locator('.shin-bubble')).toContainText(/BioLab|sự sống|bất ngờ/, { timeout: 9000 });
  await expect(page.locator('.shin')).toHaveClass(/is-speaking/);
  await settled(page);
  const [bubble, title] = await Promise.all([page.locator('.shin-bubble').boundingBox(), card.locator('h3').evaluate(element => { const range = document.createRange(); range.selectNodeContents(element); const { x, y, width, height } = range.getBoundingClientRect(); return { x, y, width, height }; })]);
  const apart = bubble.x > title.x + title.width || bubble.x + bubble.width < title.x || bubble.y > title.y + title.height || bubble.y + bubble.height < title.y;
  expect(apart).toBe(true);
  await page.mouse.move(4, 400);
  await expect(page.locator('.shin')).not.toHaveAttribute('data-context', /.+/);
});

test('footer contact, Facebook and credits each have their own reaction', async ({ page }) => {
  await open(page);
  await page.locator('.site-footer').scrollIntoViewIfNeeded();
  for (const [selector, id] of [['.footer-links a[href^="mailto:"]', 'email'], ['.footer-links a[href*="facebook"]', 'facebook'], ['#footer-lab-links li:first-child', 'chemlab'], ['.footer-bottom p', 'credits']]) {
    await page.locator(selector).first().hover();
    await expect(page.locator('.shin')).toHaveAttribute('data-context', id);
  }
});

/** Follows Shin until a condition on its public state holds, recording what happened on the way. */
async function until(page, check, timeout = 30000) {
  return page.evaluate(({ check, timeout }) => new Promise((resolve, reject) => {
    const shin = document.querySelector('.shin'), body = shin.querySelector('.shin-body'), seen = [], test = new Function('data', 'return ' + check), began = performance.now();
    let last = null, jump = 0;
    requestAnimationFrame(function look(stamp) { // The frame's own time: Shin moves by it, and a late callback must not read as a jump.
      const box = body.getBoundingClientRect(), now = { x: box.x + box.width / 2, y: box.y + box.height / 2, page: scrollY, at: stamp };
      // px per second between two frames, page scroll taken out: a teleport shows as an absurd speed.
      if (last && now.at - last.at < 60) jump = Math.max(jump, Math.hypot(now.x - last.x, now.y - last.y + now.page - last.page) - (now.at - last.at) * 2.2);
      last = now;
      const data = { ...shin.dataset }; if (data.perch && data.perch !== seen.at(-1)) seen.push(data.perch);
      if (test(data)) resolve({ seen, jump, data }); else if (performance.now() - began > timeout) reject(new Error('timed out: ' + JSON.stringify({ data, seen }))); else requestAnimationFrame(look);
    });
  }), { check, timeout });
}
const scrollTo = (page, selector, top) => page.locator(selector).first().evaluate((element, top) => scrollBy({ top: element.getBoundingClientRect().top - top, behavior: 'instant' }), top);

test('the soles meet the ledge in every pose, measured on the drawn pixels', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('edulab-shin', 'off'));
  await page.goto('/');
  const gaps = await page.evaluate(async () => {
    const { mountShinScene } = await import('/src/three/shin-scene.js'), size = 400, canvas = document.createElement('canvas'), copy = document.createElement('canvas');
    copy.width = copy.height = size;
    const scene = await mountShinScene(canvas, { url: '/assets/shin/shin.glb', size, pixelRatio: 1 }), pen = copy.getContext('2d', { willReadFrequently: true }), found = {};
    for (const [name, input] of Object.entries({ stand: { pose: 'stand' }, 'walk a': { pose: 'walk', heading: 1, stride: .1 }, 'walk b': { pose: 'walk', heading: -1, stride: .7 }, sit: { pose: 'sit' }, lie: { pose: 'lie' } })) {
      scene.puppet.settle(input); scene.pose();
      const ledge = size / 2 + scene.contact(); scene.draw();
      pen.clearRect(0, 0, size, size); pen.drawImage(canvas, 0, 0);
      const { data } = pen.getImageData(0, 0, size, size);
      let low = 0; for (let i = 3; i < data.length; i += 4) if (data[i] > 128) low = Math.floor(i / 4 / size);
      found[name] = low - ledge;
    }
    scene.dispose();
    return found;
  });
  for (const pose of ['stand', 'walk a', 'walk b']) expect(Math.abs(gaps[pose]), `${pose}: ${gaps[pose]} px of 400`).toBeLessThan(5);
  for (const pose of ['sit', 'lie']) { expect(gaps[pose], pose).toBeGreaterThan(-5); expect(gaps[pose], `${pose}: only toes or the charm hang over`).toBeLessThan(24); }
});

test('Shin lands on the main button in stages, sits, and leaves the label and the click alone', async ({ page }) => {
  await open(page);
  const cta = page.locator('.planet-primary-cta');
  await page.evaluate(() => { const shin = document.querySelector('.shin'); window.shinSaid = []; new MutationObserver(() => { if (shin.classList.contains('is-speaking')) window.shinSaid.push(shin.querySelector('.shin-bubble').textContent); }).observe(shin, { attributes: true, attributeFilter: ['class'] }); });
  await cta.hover();
  const { seen, jump } = await until(page, "data.perch === 'ground' && data.pose === 'sit'");
  expect(seen).toEqual(['approach', 'ready', 'drop', 'ground']);
  expect(jump).toBeLessThan(6);
  const [button, shin, label] = await Promise.all([cta.boundingBox(), where(page), cta.evaluate(element => { const range = document.createRange(); range.selectNodeContents(element); const box = range.getBoundingClientRect(); return { top: box.top }; })]);
  expect(shin.y).toBeLessThan(button.y);
  expect(shin.x).toBeGreaterThan(button.x);
  expect(shin.x).toBeLessThan(button.x + button.width);
  expect(label.top - button.y).toBeGreaterThan(8);
  await expect.poll(() => page.evaluate(() => window.shinSaid.join(' ')), { timeout: 8000 }).toMatch(/Đi thôi|Bấm vào đây/); // The line about this button, over it or already on it.
  await cta.click();
  await expect(page).toHaveURL(/#kham-pha-lab$/);
});

test('a perched Shin rides the page with its card, and lets go before the card leaves', async ({ page }) => {
  await open(page);
  await scrollTo(page, '.lab-card[data-lab="biolab"]', 330);
  await page.locator('.lab-card[data-lab="biolab"] h3').hover();
  await until(page, "data.perch === 'ground' && data.pose === 'sit'");
  const gap = () => page.evaluate(() => document.querySelector('.shin-body').getBoundingClientRect().top - document.querySelector('.lab-card[data-lab="biolab"]').getBoundingClientRect().top);
  const before = await gap();
  await page.evaluate(() => scrollBy({ top: 60, behavior: 'instant' }));
  await page.waitForTimeout(700);
  expect(Math.abs(await gap() - before)).toBeLessThan(12);
  // The first frames after letting go start where the card was, not where it used to be on screen.
  const moved = await page.evaluate(async () => {
    const top = () => document.querySelector('.shin-body').getBoundingClientRect().top, frame = () => new Promise(requestAnimationFrame), from = top(), start = performance.now();
    scrollBy({ top: 1400, behavior: 'instant' }); await frame(); await frame(); await frame(); const seconds = (performance.now() - start) / 1000;
    return { by: top() - from, seconds };
  });
  expect(moved.by).toBeLessThan(-1400 + 60 + 1500 * (moved.seconds + .15)); // It flies back in at its own speed, a slow frame of .15 s included; it never snaps.
  const { jump } = await until(page, "data.perch !== 'ground' && data.perch !== 'crouch'");
  expect(jump).toBeLessThan(6);
  const shin = await settled(page);
  expect(shin.y).toBeGreaterThan(84);
  expect(shin.y).toBeLessThan(page.viewportSize().height);
});

test('Shin settles nearby when the visitor pauses, and takes off to follow a far cursor', async ({ page }) => {
  test.setTimeout(60000);
  await open(page);
  await scrollTo(page, '.site-footer', 300);
  await page.mouse.move(500, 200);
  await page.mouse.move(520, 210, { steps: 4 });
  await until(page, "data.perch === 'ground'", 40000);
  const at = await where(page), far = { x: at.x > page.viewportSize().width / 2 ? 60 : page.viewportSize().width - 60, y: 160 };
  await page.mouse.move(far.x, far.y, { steps: 8 });
  const { jump } = await until(page, '!data.perch');
  expect(jump).toBeLessThan(6);
  await expect.poll(async () => distance(await where(page), far), { timeout: 8000 }).toBeLessThan(330);
});

test('resizing while perched keeps Shin on the ledge or in the air, never off screen', async ({ page }) => {
  await open(page);
  await scrollTo(page, '.lab-card[data-lab="mathlab"]', 330);
  await page.locator('.lab-card[data-lab="mathlab"] h3').hover();
  await until(page, "data.perch === 'ground'");
  await page.setViewportSize({ width: 1024, height: 700 });
  await page.waitForTimeout(2500);
  const shin = await where(page);
  expect(shin.x).toBeGreaterThan(0); expect(shin.x).toBeLessThan(1024);
  expect(shin.y).toBeGreaterThan(0); expect(shin.y).toBeLessThan(700);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1024);
});

test('Shin hides behind the card, looks over its rim and vaults back, never seen through it or jumping', async ({ page }) => {
  test.setTimeout(60000);
  // Which game comes next is up to chance; here it is settled.
  await page.route('**/src/modules/shin.js*', async route => { const response = await route.fetch(), text = await response.text(), call = 'act(pick(options.filter(item => item !== lastAct)))'; expect(text).toContain(call); await route.fulfill({ response, body: text.replace(call, "act('peek')") }); });
  await open(page);
  await scrollTo(page, '.lab-card[data-lab="biolab"]', 330);
  // Straight to a visible part of the card: hover() on the heading makes Firefox scroll the rim out of the window.
  const card = await page.locator('.lab-card[data-lab="biolab"]').boundingBox();
  await page.mouse.move(card.x + card.width * .62, card.y + 180, { steps: 6 });
  await until(page, "data.act === 'peek' && data.pose === 'walk'", 40000);
  const clipped = () => page.evaluate(() => { const body = document.querySelector('.shin-body'); return Boolean(body.style.clipPath) || document.querySelector('.shin').dataset.pose === 'fall'; });
  expect(await clipped()).toBe(true);
  const up = await until(page, "data.pose === 'hang'");
  expect(up.jump).toBeLessThan(8);
  await page.waitForTimeout(500);
  expect(await clipped()).toBe(true);
  const back = await until(page, "data.pose === 'stand' || data.pose === 'sit'");
  expect(back.jump).toBeLessThan(8);
  await page.waitForTimeout(300);
  expect(await page.locator('.shin-body').evaluate(body => body.style.clipPath)).toBe('');
});

test('Shin still lands on a string that lies just under the menu instead of hovering above it', async ({ page }) => {
  await page.addInitScript(() => { const random = Math.random; Math.random = () => .7 + random() * .29; }); // Shin goes for a perch, not for a game in the air.
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page);
  const holder = page.locator('.section-string').first();
  await scrollTo(page, '.section-string', 200);
  const box = await holder.boundingBox(), line = box.y + box.height / 2;
  expect(line).toBeGreaterThan(185); expect(line).toBeLessThan(215);
  await page.mouse.move(600, 250);
  const landed = holder.evaluate(element => new Promise(resolve => { element.addEventListener('edulab:string-pluck', () => resolve(true)); setTimeout(resolve, 20000, false); }));
  await page.mouse.move(620, 262, { steps: 3 });
  expect(await landed).toBe(true);
});

test('Shin rings the string between sections by landing on it; it still settles by itself and nothing else rings it', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  const holder = page.locator('.section-string').first(), path = holder.locator('path'), straight = 'M0 36H1000';
  await scrollTo(page, '.section-string', 470);
  await page.mouse.move(700, 560);
  await page.mouse.move(720, 570, { steps: 3 });
  // Every frame of the string until Shin has landed on it and it has come to rest again.
  const seen = await holder.evaluate((element, straight) => new Promise((resolve, reject) => {
    const path = element.querySelector('path'), began = performance.now(), out = { landings: 0, onString: 0, unexplained: 0, settle: 0, peak: 0 };
    let last = began, ringing = true, pending = false; // It greets the visitor once by itself, which may be under way.
    element.addEventListener('edulab:string-pluck', () => { out.landings++; out.onString += +Boolean(document.querySelector('.shin').dataset.perch); last = performance.now(); pending = true; });
    requestAnimationFrame(function look() {
      const now = path.getAttribute('d') !== straight, at = performance.now();
      if (now && !ringing && !pending) out.unexplained++;
      if (now) { pending = false; if (out.landings) out.peak = Math.max(out.peak, ...path.getAttribute('d').slice(1).split('L').map(point => Math.abs(point.split(' ')[1] - 36))); }
      if (!now && ringing && out.landings) { out.settle = at - last; return resolve(out); }
      ringing = now;
      if (at - began > 60000) reject(new Error('timed out: ' + JSON.stringify(out))); else requestAnimationFrame(look);
    });
  }), straight);
  expect(seen.landings).toBeGreaterThan(0);
  expect(seen.onString).toBe(seen.landings);
  expect(seen.peak).toBeGreaterThan(2);
  expect(seen.unexplained).toBe(0);
  expect(seen.settle).toBeLessThan(12000);
  // The pointer plucks it just as well with Shin there.
  const y = (await holder.boundingBox()).y;
  await page.mouse.move(300, y + 30);
  await page.mouse.move(300, y - 30);
  await expect.poll(() => path.getAttribute('d')).not.toBe(straight);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.shin')).toHaveAttribute('data-state', 'still');
  await page.mouse.move(300, y + 30);
  await page.mouse.move(300, y - 30);
  await page.waitForTimeout(200);
  await expect(path).toHaveAttribute('d', straight);
});

test('stroking a perched Shin with the pointer is enjoyed, and still clicks nothing', async ({ page }) => {
  const errors = await open(page);
  await scrollTo(page, '.lab-card[data-lab="biolab"]', 330);
  await page.locator('.lab-card[data-lab="biolab"] h3').hover();
  await until(page, "data.perch === 'ground' && data.pose === 'sit'");
  await page.evaluate(() => { window.shinClips = new Set(); const shin = document.querySelector('.shin'); new MutationObserver(() => window.shinClips.add(shin.dataset.clip)).observe(shin, { attributes: true, attributeFilter: ['data-clip'] }); });
  for (let i = 0; i < 60; i++) { const { x, y } = await where(page); await page.mouse.move(x + Math.sin(i / 3) * 24, y - 8); }
  await expect.poll(() => page.evaluate(() => [...window.shinClips].join()), { timeout: 4000 }).toContain('nuzzle');
  expect(errors).toEqual([]);
});

test('a window opened narrow and then widened gets Shin at full size, on the ledge', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 800 });
  await open(page);
  const side = () => page.locator('.shin-canvas').evaluate(canvas => [canvas.clientWidth, canvas.width / Math.min(devicePixelRatio, 2)]);
  expect(await side()).toEqual([156, 156]);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(side).toEqual([200, 200]);
});

test('Shin can be hidden or quietened, and the choice is remembered', async ({ page }) => {
  await open(page);
  const button = page.locator('.shin-control-button');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await page.getByLabel('Shin nói ít hơn').check();
  expect(await page.evaluate(() => localStorage.getItem('edulab-shin'))).toBe('quiet');
  await page.getByLabel('Hiện Shin').uncheck();
  await expect(page.locator('.shin')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  const model = [];
  page.on('request', request => { if (request.url().includes('shin.glb')) model.push(request.url()); });
  await page.reload();
  await page.waitForTimeout(4000);
  await expect(page.locator('.shin')).toBeHidden();
  expect(model).toEqual([]);
  await button.click();
  await page.getByLabel('Hiện Shin').check();
  await expect(page.locator('.shin')).toHaveAttribute('data-renderer', 'webgl', { timeout: 20000 });
  expect(await page.evaluate(() => localStorage.getItem('edulab-shin'))).toBeNull();
});

test('reduced motion keeps Shin seated but still helpful', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await expect(page.locator('.shin')).toHaveAttribute('data-state', 'still');
  const seat = await where(page);
  await page.waitForTimeout(3200);
  await page.locator('.lab-card[data-lab="mathlab"] h3').hover();
  await expect(page.locator('.shin-bubble')).toContainText(/MathLab|Toán|nghĩ/, { timeout: 6000 });
  await page.mouse.move(200, 300);
  await page.waitForTimeout(500);
  expect(await where(page)).toEqual(seat);
  // The footer switch hands motion back without a reload.
  await page.locator('#reduce-motion-setting').uncheck();
  await expect(page.locator('.shin')).toHaveAttribute('data-state', /follow|guide/);
  await page.locator('#reduce-motion-setting').check();
  await expect(page.locator('.shin')).toHaveAttribute('data-state', 'still');
});

test('with reduced motion the bubble never covers text, on any Lab and while the page scrolls under it', async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.waitForTimeout(5500); // The greeting is over.
  const covered = () => page.evaluate(() => {
    if (!document.querySelector('.shin').classList.contains('is-speaking')) return null;
    const bubble = document.querySelector('.shin-bubble').getBoundingClientRect(), range = document.createRange(), found = [];
    const texts = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
    for (let node = texts.nextNode(); node; node = texts.nextNode()) {
      if (!node.data.trim() || !node.parentElement.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      range.selectNodeContents(node);
      for (const line of range.getClientRects()) if (line.left < bubble.right && line.right > bubble.left && line.top + 2 < bubble.bottom && line.bottom - 2 > bubble.top) found.push(node.data.trim());
    }
    return found;
  });
  let spoken = 0;
  for (const lab of ['chemlab', 'physicslab', 'mathlab', 'biolab', 'itlab']) {
    await scrollTo(page, `.lab-card[data-lab="${lab}"] h3`, 520); // The description lies level with Shin.
    await page.locator(`.lab-card[data-lab="${lab}"] h3`).hover();
    await page.waitForTimeout(500);
    const now = await covered();
    if (now) { spoken++; expect(now, lab).toEqual([]); }
    for (let i = 0; i < 5; i++) {
      await page.evaluate(() => scrollBy({ top: 30, behavior: 'instant' }));
      await page.waitForTimeout(60);
      expect(await covered() ?? [], `${lab}, scrolled`).toEqual([]);
    }
    await page.mouse.move(720, 90);
    await page.waitForTimeout(2600);
  }
  expect(spoken).toBeGreaterThanOrEqual(3);
});

test('the page is complete without the model', async ({ page }) => {
  await page.route('**/shin.glb', route => route.abort());
  await page.goto('/');
  await expect(page.locator('.shin')).toHaveAttribute('data-renderer', 'unavailable', { timeout: 20000 });
  await expect(page.locator('.shin-control')).toBeHidden();
  await expect(page.locator('.lab-card')).toHaveCount(5);
});

test.describe('touch', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });
  test('Shin peeks from the edge, answers a tap and causes no overflow', async ({ page }) => {
    await open(page);
    await expect(page.locator('.shin')).toHaveAttribute('data-state', 'peek', { timeout: 15000 });
    await settled(page);
    expect((await where(page)).x).toBeGreaterThan(300);
    const art = page.locator('.lab-card[data-lab="chemlab"] .lab-artwork-box');
    await art.scrollIntoViewIfNeeded();
    await page.waitForTimeout(4500);
    await art.tap();
    await expect(page.locator('.shin')).toHaveAttribute('data-context', 'chemlab');
    await expect(page.locator('.shin')).toHaveAttribute('data-state', 'out');
    await expect(page.locator('.shin-bubble')).toContainText(/ChemLab|phản ứng|Hóa/, { timeout: 8000 });
    await expect(page.locator('.shin')).toHaveClass(/is-speaking/);
    const bubble = await page.locator('.shin-bubble').boundingBox();
    expect(bubble.x).toBeGreaterThanOrEqual(0);
    expect(bubble.x + bubble.width).toBeLessThanOrEqual(320);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await expect(page.locator('.shin')).not.toHaveAttribute('data-context', /./, { timeout: 12000 }); // The visit ends by itself.
  });
});
