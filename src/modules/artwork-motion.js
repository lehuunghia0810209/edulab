import { LAB_FRAMES, massOffset } from '../data/artwork.js';
import { getMotionState } from './motion-controller.js';

const GROWTH_SECONDS = 2.4;
// Each plate is redrawn at most 60 times a second. On a faster screen the plates share the frames between them, so every
// frame carries the same small load; on a slow processor the budget makes them take turns. Their clocks always run at true speed.
const STEP_MS = 1000 / 60, BUDGET_MS = 5;

// One loop for all five plates. Each plate has its own clock, runs only while its card is on screen, and builds itself the
// first time it is seen. The pointer leans on the phenomenon: it turns the atom or the helix, opens the ruled surface, tips the water.
export function initArtworkMotion() {
  const events = new AbortController();
  const plates = [...document.querySelectorAll('.lab-card')].filter(card => LAB_FRAMES[card.dataset.lab]).map(card => ({
    card, frame: LAB_FRAMES[card.dataset.lab], mass: card.querySelector('.art-mass'),
    curves: [...card.querySelectorAll('[data-live]')], drawn: [], t: 0, grow: 0, lean: 0, target: 0, visible: false, seen: false,
  }));
  if (!plates.length || !('IntersectionObserver' in window)) return () => {};
  let request = 0, last = 0, owed = 0, turn = 0;

  function render(plate) {
    plate.frame(plate).forEach((d, i) => { if (plate.drawn[i] !== d) plate.curves[i].setAttribute('d', plate.drawn[i] = d); });
    if (plate.mass) plate.mass.style.transform = `translateY(${massOffset(plate.t).toFixed(2)}px)`;
  }
  function tick(now) {
    request = requestAnimationFrame(tick);
    const elapsed = now - (last || now), dt = Math.min(elapsed / 1000, .05), started = performance.now();
    last = now;
    const active = plates.filter(plate => plate.visible && plate.seen);
    owed = Math.min(active.length, owed + active.length * elapsed / STEP_MS);
    for (const plate of active) {
      plate.t += dt;
      plate.grow = Math.min(1, plate.grow + dt / GROWTH_SECONDS);
      plate.lean += (plate.target - plate.lean) * (1 - Math.exp(-4 * dt));
    }
    // Frame times jitter a little, so a plate that is almost due is drawn now.
    for (let drawn = 0; owed > .8 && (!drawn || performance.now() - started < BUDGET_MS); drawn++, owed--) render(active[turn++ % active.length]);
  }
  function sync() {
    cancelAnimationFrame(request);
    request = last = owed = 0;
    if (!getMotionState().canAnimate) {
      // Without motion every plate shows its complete drawing: stopping where it is could catch the sort between two runs.
      for (const plate of plates) { plate.grow = 1; plate.t = 0; render(plate); }
    } else if (!document.hidden && plates.some(plate => plate.visible && plate.seen)) request = requestAnimationFrame(tick);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const plate = plates.find(item => item.card === entry.target);
      plate.visible = entry.isIntersecting;
      // First contact clears the finished drawing at once, so it can be built when there is enough of it to watch.
      if (plate.visible && !plate.seen && getMotionState().canAnimate) render(plate);
      if (entry.intersectionRatio >= .2) plate.seen = true;
    }
    sync();
  }, { threshold: [0, .2] });
  for (const plate of plates) {
    observer.observe(plate.card);
    plate.card.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !getMotionState().canAnimate) return;
      const { left, width } = plate.card.getBoundingClientRect();
      plate.target = (event.clientX - left) / width * 2 - 1;
    }, { passive: true, signal: events.signal });
    plate.card.addEventListener('pointerleave', () => { plate.target = 0; }, { signal: events.signal });
  }
  document.addEventListener('visibilitychange', sync, { signal: events.signal });
  document.addEventListener('edulab:motion-change', sync, { signal: events.signal });
  return () => { events.abort(); observer.disconnect(); cancelAnimationFrame(request); };
}
