import { test, expect } from '@playwright/test';
import { writeFile, mkdir } from 'node:fs/promises';
import { readPlanetScene } from './hero-helpers.js';

const samples = [
  ['chem', '.lab-card[data-lab="chemlab"] .art-electrons'],
  ['physics', '.lab-card[data-lab="physicslab"] .art-mass'],
  ['math', '.lab-card[data-lab="mathlab"] .art-runner'],
  ['biology', '.lab-card[data-lab="biolab"] .art-runner'],
  ['it', '.lab-card[data-lab="itlab"] .art-runner'],
  ['faq', '#faq .motif-orbit'],
  ['footer', '.site-footer .motif-orbit'],
];
const motionEvidenceDir = process.env.EDULAB_HOME_QA_DIR
  ? `${process.env.EDULAB_HOME_QA_DIR}/motion`
  : 'test-results/visual-evidence/motion';
const read = element => {
  const s = getComputedStyle(element);
  const matrix = new DOMMatrix(s.transform);
  return [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f, Number.parseFloat(s.strokeDashoffset) || 0];
};
const difference = (a,b) => Math.max(...a.map((value,index) => Math.abs(value-b[index])));

for (const width of [1440, 390]) {
  test(`ambient artwork visibly changes at 0, 2 and 5 seconds without input — ${width}px`, async ({ page }) => {
    test.setTimeout(140000);
    await page.setViewportSize({width,height:width===1440?900:844});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const results=[];
    for (const [name,selector] of samples) {
      const graphic=page.locator(selector).first();
      await graphic.evaluate(element => (element.closest('svg') || element.parentElement).scrollIntoView({block:'center',behavior:'instant'}));
      await page.mouse.move(0,0);
      await page.waitForTimeout(1200);
      const readArtwork = () => page.locator(selector).evaluateAll(elements => elements.flatMap(element => {
        const style = getComputedStyle(element);
        const matrix = new DOMMatrix(style.transform);
        return [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f, Number.parseFloat(style.strokeDashoffset) || 0];
      }));
      // Sample every 250ms instead of only at 2s and 5s: a periodic motion such as the
      // pendulum legitimately passes the same angle again, and two single samples that sit
      // symmetrically around a turning point read as "frozen" although it is moving.
      const samples=[await readArtwork()];
      for (let i=1;i<=20;i+=1) {
        await page.waitForTimeout(250);
        samples.push(await readArtwork());
      }
      const [initial,after2,after5]=[samples[0],samples[8],samples[20]];
      const moved=(from,window)=>Math.max(...window.map(sample=>difference(from,sample)));
      expect(moved(initial,samples.slice(1,9)), `${name}: 0–2s`).toBeGreaterThan(.04);
      expect(moved(after2,samples.slice(9)), `${name}: 2–5s`).toBeGreaterThan(.04);
      results.push({name,initial,after2,after5});
    }
    await mkdir(motionEvidenceDir,{recursive:true});
    await writeFile(`${motionEvidenceDir}/samples-${width}.json`,JSON.stringify(results,null,2));
  });
}

test('motion starts automatically, ignores the old pause key and never duplicates the Nexus loop', async ({ page }) => {
  const errors=[];
  page.on('pageerror', error => errors.push(error.message));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(() => localStorage.setItem('edulab-motion', 'paused'));
  await page.goto('/');
  const api=await page.evaluate(async()=>Object.keys(await import('/src/modules/motion-controller.js')));
  expect(api).toEqual(expect.arrayContaining(['initializeMotionSystem','pauseMotion','resumeMotion','toggleMotion','getMotionState']));
  const graphic=page.locator('.lab-card[data-lab="chemlab"] .art-electrons').first();
  await graphic.evaluate(element => element.closest('.lab-card').scrollIntoView({block:'center',behavior:'instant'}));
  await expect(graphic).toHaveCSS('animation-play-state','running');
  await expect(page.locator('#motion-toggle')).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('data-motion','on');
  const preference=page.locator('#reduce-motion-setting');
  await preference.check();
  await expect(graphic).toHaveCSS('animation-play-state','paused');
  await expect(page.locator('html')).toHaveAttribute('data-motion','off');
  expect(await page.evaluate(()=>localStorage.getItem('edulab-reduce-motion'))).toBe('true');
  expect(await page.locator('#kham-pha-lab').evaluate(section => section.getAnimations({subtree:true}).filter(animation => animation.effect?.target?.matches('.ambient')).every(animation => animation.playState === 'paused'))).toBe(true);
  const paused=await graphic.evaluate(read);
  await page.waitForTimeout(350);
  expect(await graphic.evaluate(read)).toEqual(paused);
  await preference.uncheck();
  await graphic.evaluate(element => element.closest('.lab-card').scrollIntoView({block:'center',behavior:'instant'}));
  await expect(graphic).toHaveCSS('animation-play-state','running');
  expect(await page.evaluate(()=>localStorage.getItem('edulab-reduce-motion'))).toBe('false');
  await page.locator('#faq').scrollIntoViewIfNeeded();
  await expect(graphic).toHaveCSS('animation-play-state','paused');
  await graphic.evaluate(element => element.closest('.lab-card').scrollIntoView({block:'center',behavior:'instant'}));
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
  await expect(graphic).toHaveCSS('animation-play-state','paused');
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
  await expect(graphic).toHaveCSS('animation-play-state','running');

  await page.locator('#nexus-viewport').scrollIntoViewIfNeeded();
  await expect(page.locator('.nexus-canvas')).toBeVisible();
  const node=page.locator('.nexus-node[data-lab="mathlab"]');
  await page.waitForTimeout(500);
  const movingPoint=await node.getAttribute('data-canvas-point');
  await page.waitForTimeout(500);
  await expect(node).not.toHaveAttribute('data-canvas-point',movingPoint);
  for(let i=0;i<5;i++) {
    await page.evaluate(async()=>{(await import('/src/modules/motion-controller.js')).pauseMotion();});
    const stopped=await node.getAttribute('data-canvas-point');
    await page.waitForTimeout(250);
    await expect(node).toHaveAttribute('data-canvas-point',stopped);
    await page.evaluate(async()=>{(await import('/src/modules/motion-controller.js')).resumeMotion();});
    await page.waitForTimeout(250);
    await expect(node).not.toHaveAttribute('data-canvas-point',stopped);
    await expect(page.locator('.nexus-canvas')).toHaveCount(1);
  }
  await page.locator('.nexus-node[data-lab="mathlab"]').click();
  await expect(page.locator('#nexus-hud-name')).toHaveText('MathLab');
  await preference.check();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-motion','off');
  await expect(preference).toBeChecked();
  await preference.uncheck();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-motion','on');
  expect(errors).toEqual([]);
});

test('reduced motion pauses decoration without disabling functional controls', async ({ page }) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const graphic=page.locator('.lab-card[data-lab="chemlab"] .art-electrons').first();
  await graphic.evaluate(element => element.closest('.lab-card').scrollIntoView({block:'center',behavior:'instant'}));
  await expect(graphic).toHaveCSS('animation-play-state','paused');
  await expect(page.locator('html')).toHaveAttribute('data-motion','off');
  await page.locator('.planet-side-left').click();
  await expect(page.locator('.planet-title')).toHaveText('VENUS');
});

test('legacy running remains an explicit opt-in when the visible control is removed', async ({ page }) => {
  const errors=[];
  page.on('pageerror', error => errors.push(error.message));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(() => {
    localStorage.setItem('edulab-motion','running');
    localStorage.setItem('edulab-theme','light');
  });
  await page.goto('/');
  await expect(page.locator('#motion-toggle')).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('data-motion','on');
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  expect(await page.evaluate(()=>localStorage.getItem('edulab-reduce-motion'))).toBe('false');
  await expect(page.locator('.planet-canvas')).toBeVisible();
  await expect.poll(async () => (await readPlanetScene(page))?.running).toBe(true);
  for (const selector of ['.art-electrons','#faq .motif-orbit']) {
    const artwork=page.locator(selector).first();
    await artwork.evaluate(element => element.scrollIntoView({block:'center',behavior:'instant'}));
    await expect(artwork).toHaveCSS('animation-play-state','running');
  }
  await page.locator('#nexus-viewport').scrollIntoViewIfNeeded();
  const node=page.locator('.nexus-node[data-lab="mathlab"]');
  await expect(page.locator('.nexus-canvas')).toBeVisible();
  await expect.poll(()=>node.getAttribute('data-canvas-point')).toBeTruthy();
  const point=await node.getAttribute('data-canvas-point');
  await page.waitForTimeout(500);
  await expect(node).not.toHaveAttribute('data-canvas-point',point);
  await page.locator('#top').scrollIntoViewIfNeeded();
  await page.locator('#theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-motion','on');
  await page.locator('.planet-side-left').click();
  await expect.poll(async () => (await readPlanetScene(page))?.selected).toBe('venus');
  await page.locator('.planet-side-right').click();
  await expect.poll(async () => (await readPlanetScene(page))?.selected).toBe('mars');
  await page.locator('.planet-side-left').click();
  await expect.poll(async () => (await readPlanetScene(page))?.selected).toBe('earth');
  for (const [width,height] of [[390,844],[320,700]]) {
    await page.setViewportSize({width,height});
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-motion','on');
    await expect.poll(async () => (await readPlanetScene(page))?.running).toBe(true);
  }
  await page.evaluate(()=>localStorage.setItem('edulab-reduce-motion','true'));
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-motion','off');
  await expect(page.locator('#reduce-motion-setting')).toBeChecked();
  await expect.poll(async () => (await readPlanetScene(page))?.running).toBe(false);
  expect(errors).toEqual([]);
});

test('Hero spheres rotate independently for ten seconds without a Play control', async ({ page }) => {
  test.setTimeout(30000);
  await page.setViewportSize({width:1440,height:900});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await expect(page.locator('#motion-toggle')).toHaveCount(0);
  await expect(page.locator('.planet-canvas')).toBeVisible();
  await expect.poll(async () => (await readPlanetScene(page))?.running).toBe(true);
  // Each planet reaches the GPU when its maps arrive; the resource baseline starts once all three are in.
  await expect.poll(async () => Object.values((await readPlanetScene(page)).bodies).every(body => body.assetState === 'loaded'), { timeout: 12000 }).toBe(true);
  const initial = await readPlanetScene(page);
  await page.waitForTimeout(5000);
  const halfway = await readPlanetScene(page);
  for (const id of ['earth', 'venus', 'mars']) expect(halfway.bodies[id].rotation).not.toBe(initial.bodies[id].rotation);
  await page.waitForTimeout(5000);
  const final = await readPlanetScene(page);
  for (const id of ['earth', 'venus', 'mars']) expect(final.bodies[id].rotation).not.toBe(halfway.bodies[id].rotation);
  expect(final.running).toBe(true);
  expect(final.resources.geometries).toBe(initial.resources.geometries);
  await expect(page.locator('.planet-canvas')).toHaveCount(1);
  await expect(page.locator('video')).toHaveCount(0);
});

test('visibility reports delivered in one batch leave every loop in the latest state', async ({ page }) => {
  // A busy main thread makes browsers hand over several reports for one element in a single call, oldest first.
  await page.addInitScript(() => {
    const Native = window.IntersectionObserver;
    window.IntersectionObserver = class extends Native {
      constructor(callback, options) {
        let batch = [], timer = 0;
        super((entries, observer) => {
          batch.push(...entries);
          timer ||= setTimeout(() => { const all = batch; batch = []; timer = 0; callback(all, observer); }, 400);
        }, options);
      }
    };
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect.poll(async () => (await readPlanetScene(page))?.running).toBe(true);
  await expect(page.locator('.hero-particles')).toHaveClass(/is-running/);
  const bounce = (away, back) => page.evaluate(async positions => {
    for (const top of positions) {
      scrollTo({ top, behavior: 'instant' });
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
  }, [away, back]);
  await bounce(2600, 0);
  await page.waitForTimeout(600);
  expect((await readPlanetScene(page)).running).toBe(true);
  await expect(page.locator('.hero-particles')).toHaveClass(/is-running/);

  const top = await page.locator('#nexus-viewport').evaluate(element => element.getBoundingClientRect().top + scrollY - 100);
  await page.evaluate(value => scrollTo({ top: value, behavior: 'instant' }), top);
  const node = page.locator('.nexus-node[data-lab="itlab"]');
  await expect.poll(() => node.getAttribute('data-canvas-point')).toBeTruthy();
  await page.waitForTimeout(600);
  await bounce(0, top);
  await page.waitForTimeout(600);
  const point = await node.getAttribute('data-canvas-point');
  await expect(node).not.toHaveAttribute('data-canvas-point', point);
});

test('Nexus renders distinct frames and maintains one canvas through pause and selection', async ({ page }) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await page.locator('#nexus-viewport').scrollIntoViewIfNeeded();
  const canvas=page.locator('.nexus-canvas');
  await expect(canvas).toBeVisible();
  await page.waitForTimeout(1800);
  const a=await canvas.screenshot();
  await page.waitForTimeout(2000);
  const b=await canvas.screenshot();
  expect(a.equals(b)).toBe(false);
  await page.locator('.nexus-node[data-lab="itlab"]').click();
  await expect(page.locator('#nexus-hud-name')).toHaveText('ITLab');
  await page.locator('#nexus-reset-btn').click();
  await expect(canvas).toHaveCount(1);
  const point=await page.locator('.nexus-node[data-lab="itlab"]').getAttribute('data-canvas-point');
  await page.waitForTimeout(500);
  await expect(page.locator('.nexus-node[data-lab="itlab"]')).not.toHaveAttribute('data-canvas-point',point);
});


test('the main structure of every Lab plate moves, builds itself once, and is complete and still under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const shapes = card => card.locator('[data-live]').evaluateAll(paths => paths.map(path => path.getAttribute('d')));
  for (const id of ['chemlab', 'physicslab', 'mathlab', 'biolab', 'itlab']) {
    const card = page.locator(`.lab-card[data-lab="${id}"]`);
    await card.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForTimeout(1600);
    const before = await shapes(card);
    await page.waitForTimeout(900);
    const after = await shapes(card);
    expect(after.filter((d, i) => d !== before[i]).length, id).toBeGreaterThan(before.length * .25);
  }
  // Motion switched off in the middle of a sort leaves the finished drawing, the same one a fresh page shows.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const sort = page.locator('.lab-card[data-lab="itlab"]');
  await page.waitForTimeout(200);
  const stopped = await shapes(sort);
  await page.reload();
  expect(stopped).toEqual(await shapes(sort));
  const card = page.locator('.lab-card[data-lab="biolab"]');
  await card.scrollIntoViewIfNeeded();
  const complete = await shapes(card);
  expect(complete.join('').length).toBeGreaterThan(5000);
  await page.waitForTimeout(500);
  expect(await shapes(card)).toEqual(complete);
});

test('the Galaxy weaves the chosen Lab, steps the logo aside and returns, and tours by itself without choosing', async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const stage = page.locator('#nexus-viewport'), core = page.locator('#nexus-core-btn');
  await stage.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(page.locator('.nexus-canvas')).toBeVisible();
  await page.locator('.nexus-node[data-lab="biolab"]').click();
  await expect(stage).toHaveAttribute('data-form', '4');
  await expect(page.locator('.nexus-form-note')).toContainText('DNA');
  await expect.poll(async () => (await core.boundingBox()).width).toBeLessThan(60);
  // Changing one's mind half-way ends on the last choice.
  await page.locator('.nexus-node[data-lab="mathlab"]').click();
  await page.waitForTimeout(500);
  await page.locator('.nexus-node[data-lab="itlab"]').click();
  await expect(stage).toHaveAttribute('data-form', '5');
  await core.click();
  await expect(stage).toHaveAttribute('data-form', '0');
  await expect.poll(async () => (await core.boundingBox()).width).toBeGreaterThan(90);
  await page.mouse.move(2, 2);
  await expect(stage).toHaveAttribute('data-form', '1', { timeout: 20000 });
  await expect(page.locator('.nexus-node[aria-pressed="true"]')).toHaveCount(0);
  await expect(page.locator('#nexus-hud-name')).toHaveText('EduLab Knowledge Nexus');
});

test('the string between sections rings when crossed, settles by itself and stays straight under reduced motion', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('edulab-shin', 'off')); // Shin likes to land on this string, and rings it too.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const holder = page.locator('.section-string').first(), path = holder.locator('path'), straight = 'M0 36H1000';
  const cross = async () => { const y = (await holder.boundingBox()).y; await page.mouse.move(500, y - 30); await page.mouse.move(500, y + 30); };
  await holder.evaluate(element => scrollTo({ top: element.getBoundingClientRect().top + scrollY - innerHeight / 2, behavior: 'instant' }));
  await expect(path).not.toHaveAttribute('d', straight);
  await expect(path).toHaveAttribute('d', straight, { timeout: 12000 });
  // The first time the pointer is seen it has crossed nothing yet.
  await page.mouse.move(500, (await holder.boundingBox()).y + 90);
  await page.waitForTimeout(150);
  await expect(path).toHaveAttribute('d', straight);
  await cross();
  await expect.poll(() => path.getAttribute('d')).not.toBe(straight);
  await expect(path).toHaveAttribute('d', straight, { timeout: 12000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
  await cross();
  await page.waitForTimeout(200);
  await expect(path).toHaveAttribute('d', straight);
});
