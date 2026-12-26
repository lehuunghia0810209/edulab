import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const url = process.env.QA_URL || 'http://127.0.0.1:4188';
const destination = process.env.QA_OUTPUT || 'artifacts/3d-foundation/performance';
const cpuRate = Number(process.env.QA_CPU_RATE || 1);
const baseline = process.env.QA_BASELINE === 'true';
const browser = await chromium.launch({ channel: 'chrome' });
const results = [];

async function sample(page, target) {
  return page.evaluate(target => new Promise(resolve => {
    const intervals = [];
    let previous;
    window.qaPerformance.sample = { target, frame: 0, rendered: new Set(), calls: 0 };
    function tick(time) {
      if (previous !== undefined) intervals.push(time - previous);
      previous = time;
      window.qaPerformance.sample.frame++;
      if (intervals.length < 120) requestAnimationFrame(tick);
      else {
        const sampled = window.qaPerformance.sample;
        window.qaPerformance.sample = null;
        intervals.sort((a, b) => a - b);
        resolve({ samples: intervals.length, medianMs: intervals[60], p95Ms: intervals[114], maxMs: intervals.at(-1),
          sampledMs: intervals.reduce((sum, value) => sum + value, 0), renderedFrames: sampled.rendered.size, drawCalls: sampled.calls });
      }
    }
    requestAnimationFrame(tick);
  }), target);
}

try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: width === 1440 ? 900 : 844 },
      deviceScaleFactor: 1, reducedMotion: 'no-preference', hasTouch: width === 390, isMobile: width === 390 });
    const page = await context.newPage();
    const errors = [], requests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => requests.push(request.url()));
    const client = await context.newCDPSession(page);
    await client.send('Network.enable');
    await client.send('Network.setCacheDisabled', { cacheDisabled: true });
    await client.send('Emulation.setCPUThrottlingRate', { rate: cpuRate });
    let wireBytes = 0;
    client.on('Network.loadingFinished', entry => { wireBytes += entry.encodedDataLength; });
    await page.addInitScript(() => {
      window.qaPerformance = { lcpMs: null, cls: 0, longTasks: [], interactions: [], sample: null };
      for (const [type, observe] of [
        ['largest-contentful-paint', entry => { window.qaPerformance.lcpMs = entry.startTime; }],
        ['layout-shift', entry => { if (!entry.hadRecentInput) window.qaPerformance.cls += entry.value; }],
        ['longtask', entry => window.qaPerformance.longTasks.push({ startMs: entry.startTime, durationMs: entry.duration })],
        ['event', entry => { if (entry.interactionId) window.qaPerformance.interactions.push({ name: entry.name, durationMs: entry.duration }); }],
      ]) new PerformanceObserver(list => list.getEntries().forEach(observe)).observe({ type, buffered: true, durationThreshold: 16 });
      for (const name of ['drawElements', 'drawArrays']) {
        const prototype = window.WebGL2RenderingContext?.prototype;
        if (!prototype) continue;
        const original = prototype[name];
        prototype[name] = function (...args) {
          const sample = window.qaPerformance.sample;
          const matches = sample && this.canvas.classList.contains(sample.target === 'hero' ? 'planet-canvas' : 'nexus-canvas');
          if (matches) { sample.rendered.add(sample.frame); sample.calls++; }
          return original.apply(this, args);
        };
      }
    });
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    if (!baseline) await page.locator('.has-planet-webgl').waitFor();
    await page.waitForTimeout(3500);
    const hero = await page.evaluate(() => ({ ...window.qaPerformance, sample: undefined,
      renderer: document.querySelector('.planet-hero').dataset.planetRenderer || 'legacy-media',
      quality: document.querySelector('.planet-hero').dataset.planetQuality || null,
      nexusLoaded: !!document.querySelector('.nexus-canvas'),
      videoElements: document.querySelectorAll('video').length,
      heap: performance.memory ? performance.memory.usedJSHeapSize : null }));
    const heroFrames = await sample(page, 'hero');
    const heroWireBytes = wireBytes;
    await page.locator('.planet-side-right').click();
    await page.locator('#nexus').scrollIntoViewIfNeeded();
    await page.locator('.nexus-canvas').waitFor();
    await page.waitForTimeout(800);
    const nexusFrames = await sample(page, 'nexus');
    await page.locator('.nexus-node[data-lab="physicslab"]').click();
    await page.locator('#faq-btn-3').click();
    await page.waitForTimeout(400);
    const final = await page.evaluate(() => ({ ...window.qaPerformance, sample: undefined }));
    assert.equal(heroFrames.samples, 120);
    assert.equal(nexusFrames.samples, 120);
    if (!baseline) {
      assert.equal(hero.videoElements, 0);
      assert.equal(requests.some(request => /\.(mp4|webm|gif)(\?|$)|cloudfront\.net/.test(request)), false);
      assert.ok(heroFrames.renderedFrames > 0);
    }
    results.push({ url, baseline, width, cpuRate, browser: browser.version(), dpr: 1,
      methodology: 'One navigation per configuration; local production preview; browser cache disabled; live fonts/CDN network; desktop hardware with viewport/touch emulation. Draw-call instrumentation counts submitted WebGL frames, not GPU completion time.',
      hero, heroFrames, nexusFrames, heroWireBytes, wireBytes, final,
      longestObservedInteractionMs: Math.max(0, ...final.interactions.map(entry => entry.durationMs)), errors,
      note: 'Synthetic measurements, not field INP/CWV percentiles or physical mobile/GPU/energy results. Baseline Hero uses video, so its WebGL renderedFrames=0 is expected.' });
    await context.close();
    console.log(`Measured ${width}px CPU ${cpuRate}x (${baseline ? 'baseline' : '3D'})`);
  }
  await mkdir(destination, { recursive: true });
  await writeFile(path.join(destination, 'measurements.json'), JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
} finally { await browser.close(); }
