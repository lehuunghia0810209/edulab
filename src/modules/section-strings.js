import { getMotionState } from './motion-controller.js';

const MODES = 9, POINTS = 97, BASE = 2.1, DECAY = .75, HEIGHT = 72;

const sounding = new WeakMap();
/** How far the string under a holder is displaced right now, in px; 0 for any other element. */
export function stringOffset(holder, at) {
  const string = sounding.get(holder);
  if (!string?.energy) return 0;
  return string.modes.reduce((sum, size, i) => sum + size * Math.cos(Math.PI * 2 * BASE * (i + 1) * string.t) * Math.exp(-DECAY * (i + 1) * string.t) * Math.sin((i + 1) * Math.PI * at), 0);
}

// The rule between two sections is a real string. Plucked by the pointer, or once as it scrolls into view, it takes the
// triangular shape of a plucked string (mode n starts at sin(n·pi·x0) / n²) and rings down, higher modes first.
export function initSectionStrings() {
  const events = new AbortController();
  const strings = [...document.querySelectorAll('main > .section + .section')].map(section => {
    const holder = document.createElement('div');
    holder.className = 'section-string';
    holder.setAttribute('aria-hidden', 'true');
    holder.innerHTML = `<svg viewBox="0 0 1000 ${HEIGHT}" preserveAspectRatio="none" fill="none"><path vector-effect="non-scaling-stroke" d="M0 ${HEIGHT / 2}H1000"/></svg>`;
    section.before(holder);
    const string = { holder, path: holder.querySelector('path'), modes: new Float32Array(MODES), t: 0, energy: 0, visible: false, met: false };
    sounding.set(holder, string);
    return string;
  });
  let request = 0, last = 0, previousY = null;
  const live = () => getMotionState().canAnimate && !document.hidden;
  function pluck(string, at, height) {
    // Touching the string damps what is still ringing, so a quick stroke back never cancels the one before it.
    for (let i = 0; i < MODES; i++) {
      const n = i + 1, ringing = string.modes[i] * Math.cos(Math.PI * 2 * BASE * n * string.t) * Math.exp(-DECAY * n * string.t);
      string.modes[i] = ringing * .4 + height * 1.6 * Math.sin(n * Math.PI * at) / (n * n);
    }
    string.t = 0;
    string.energy = 1;
    if (!request && string.visible) request = requestAnimationFrame(tick);
  }
  function tick(now) {
    const dt = Math.min((now - (last || now)) / 1000, .05);
    last = now;
    let busy = false;
    for (const string of strings) {
      if (!string.energy || !string.visible) continue;
      string.t += dt;
      const levels = Array.from(string.modes, (size, i) => size * Math.cos(Math.PI * 2 * BASE * (i + 1) * string.t) * Math.exp(-DECAY * (i + 1) * string.t));
      string.energy = Math.max(...string.modes.map(Math.abs)) * Math.exp(-DECAY * string.t) > .12 ? 1 : 0;
      string.path.setAttribute('d', string.energy ? 'M' + Array.from({ length: POINTS }, (_, k) => {
        const x = k / (POINTS - 1);
        return `${(x * 1000).toFixed(1)} ${(HEIGHT / 2 + Math.max(-34, Math.min(34, levels.reduce((sum, level, i) => sum + level * Math.sin((i + 1) * Math.PI * x), 0)))).toFixed(2)}`;
      }).join('L') : `M0 ${HEIGHT / 2}H1000`);
      if (string.energy) busy = true;
      else string.modes.fill(0);
    }
    request = busy ? requestAnimationFrame(tick) : 0;
    if (!busy) last = 0;
  }
  const greet = string => { if (string.visible && !string.met && live()) { string.met = true; pluck(string, .28, 22); } };
  function still() {
    previousY = null;
    if (live()) { strings.forEach(greet); return; }
    cancelAnimationFrame(request);
    request = last = 0;
    for (const string of strings) { string.energy = 0; string.modes.fill(0); string.path.setAttribute('d', `M0 ${HEIGHT / 2}H1000`); }
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const string = strings.find(item => item.holder === entry.target);
      string.visible = entry.isIntersecting;
      greet(string);
      if (string.visible && string.energy && !request) request = requestAnimationFrame(tick);
    }
  }, { rootMargin: '0px 0px -18% 0px' });
  strings.forEach(string => observer.observe(string.holder));
  // previousY is unknown until the pointer has been seen once, and again after a scroll: only a real crossing plucks.
  document.addEventListener('scroll', () => { previousY = null; }, { passive: true, signal: events.signal });
  document.documentElement.addEventListener('pointerleave', () => { previousY = null; }, { signal: events.signal });
  document.addEventListener('pointermove', event => {
    if (!live()) return;
    if (previousY === null) { previousY = event.clientY; return; }
    const travelled = Math.abs(event.clientY - previousY);
    for (const string of strings) {
      if (!string.visible) continue;
      const { top, left, width } = string.holder.getBoundingClientRect();
      const x = (event.clientX - left) / width;
      // Plucked only when the pointer crosses the line, harder when it crosses faster.
      if (x > .02 && x < .98 && (previousY - top) * (event.clientY - top) < 0) pluck(string, x, Math.min(20, 5 + travelled * .35) * Math.sign(event.clientY - previousY));
    }
    previousY = event.clientY;
  }, { passive: true, signal: events.signal });
  // Something with weight landed on the string.
  document.addEventListener('edulab:string-pluck', event => {
    const string = strings.find(item => item.holder === event.target);
    if (string && live()) pluck(string, event.detail.at, event.detail.height);
  }, { signal: events.signal });
  document.addEventListener('visibilitychange', still, { signal: events.signal });
  document.addEventListener('edulab:motion-change', still, { signal: events.signal });
  return () => { events.abort(); observer.disconnect(); cancelAnimationFrame(request); strings.forEach(string => string.holder.remove()); };
}
