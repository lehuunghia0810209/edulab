// Scientific line plates: every curve is computed from the relation named in its caption.
// A plate has fixed parts and live curves: its frame function returns the path data of the live curves at time t, so the whole
// structure moves by its own law. `grow` (0 to 1) builds it up on first sight; `lean` (-1 to 1) follows the pointer.
const TAU = Math.PI * 2;
const n = value => Math.round(value * 10) / 10;
// Live curves write thousands of coordinates a second; one decimal in this range is looked up instead of formatted.
const DECIMALS = Array.from({ length: 4400 }, (_, i) => String((i - 400) / 10));
const num = value => DECIMALS[Math.round(value * 10) + 400];
const range = (count, make) => Array.from({ length: count }, (_, i) => make(i));
const line = points => 'M' + points.map(([x, y]) => num(x) + ' ' + num(y)).join(' ');
const path = (kind, d, extra = '') => `<path class="${kind}" d="${d}" ${extra}/>`;
const dot = (kind, [x, y], r) => `<circle class="${kind}" cx="${n(x)}" cy="${n(y)}" r="${r}"/>`;

const dial = '<circle class="art-guide" cx="180" cy="130" r="112"/><circle class="art-guide" cx="180" cy="130" r="88" stroke-dasharray="2 12"/><path class="art-guide" d="M28 130H62M298 130H332M180 12V30M180 230V248"/>';
const REST = { t: 0, grow: 1, lean: 0 };
const live = (kinds, frame, input = REST) => frame(input).map((d, i) => path(kinds[i][0], d, `data-live ${kinds[i][1] || ''}`)).join('');
const plate = (id, note, formula, content, guide = dial) => `<svg class="science-art art-${id}" viewBox="0 0 360 260" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  ${guide}${content}<text class="art-caption" x="26" y="250">${note}</text><text class="art-formula" x="334" y="250">${formula}</text>
</svg>`;
const ease = x => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const noise = seed => { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); };

const segment = (a, b) => `M${num(a[0])} ${num(a[1])} ${num(b[0])} ${num(b[1])}`;
const dotted = points => points.map(([x, y]) => `M${num(x)} ${num(y)}h0`).join('');

// Neon, 1s² 2s² 2p⁶: nucleus, two electrons in the K shell, eight in the L shell, and the three 2p orbitals.
// The shells are Bohr's diagram; the orbitals (r = cos²θ, drawn a third narrower so the shells stay legible) turn slowly, and each grain in them is one place an electron could be found.
// The lobes never change shape: position and outward direction of every sample are computed once, then only turned.
const LOBES = [0, 1, 2].flatMap(axis => [1, -1].map(sign => {
  const at = (theta, phi) => {
    const r = Math.cos(theta) ** 2, side = .66 * r * Math.sin(theta), turned = (a, b, c) => axis === 0 ? [a, b, c] : axis === 1 ? [c, a, b] : [b, c, a];
    return [...turned(sign * r * Math.cos(theta), Math.cos(phi) * side, Math.sin(phi) * side), ...turned(0, Math.cos(phi), Math.sin(phi))];
  };
  return { axis, sign, at, curves: [...range(10, i => range(17, j => at(j / 16 * Math.PI / 2, i * TAU / 10 + .1))), ...[.26, .5, .76].map(theta => range(33, j => at(theta, j / 32 * TAU)))].map(points => Float64Array.from(points.flat())) };
}));
function atomFrame({ t, grow, lean }) {
  const yaw = .62 + t * .3 + lean * .7, pitch = .4 + Math.sin(t * .23) * .1, size = 92 * ease(grow);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const screenX = (x, y) => 180 + size * (x * cy + y * sy), screenY = (x, y, z) => 130 + size * ((y * cy - x * sy) * sp - z * cp), towards = (x, y, z) => (y * cy - x * sy) * cp + z * sp;
  const lobes = LOBES.map(({ axis, sign, curves }) => {
    let back = '', front = '';
    for (const c of curves) {
      let side = towards(c[3], c[4], c[5]) >= 0, run = 'M' + num(screenX(c[0], c[1])) + ' ' + num(screenY(c[0], c[1], c[2]));
      for (let i = 6; i < c.length; i += 6) {
        const point = num(screenX(c[i], c[i + 1])) + ' ' + num(screenY(c[i], c[i + 1], c[i + 2])), now = towards(c[i + 3], c[i + 4], c[i + 5]) >= 0;
        run += ' ' + point;
        // Where a curve turns from front to back, both runs share the point.
        if (now !== side) { if (side) front += run; else back += run; run = 'M' + point; side = now; }
      }
      if (run.includes(' ', run.indexOf(' ') + 1)) { if (side) front += run; else back += run; }
    }
    return { depth: towards(...[0, 1, 2].map(k => k === axis ? sign : 0)), back, front };
  }).sort((a, b) => a.depth - b.depth);
  const grains = range(26, i => { const turn = Math.floor(t / 2.6 + i / 26) * 26 + i;
    // The power gathers grains around the lobe axis, where the 2p probability is highest.
    const [x, y, z] = LOBES[Math.floor(noise(turn) * 6)].at(noise(turn + .3) ** 1.6 * .9, noise(turn + .6) * TAU), depth = .45 + .5 * noise(turn + .8);
    return [screenX(x * depth, y * depth), screenY(x * depth, y * depth, z * depth)]; });
  return [...lobes.flatMap(lobe => [lobe.back, lobe.front]), dotted(grains)];
}
const ATOM_KINDS = [...range(12, i => [i % 2 ? 'art-weave' : 'art-weave art-far']), ['art-grain']];
function atom() {
  const shell = (rx, ry, turn) => a => [180 + rx * Math.cos(a) * Math.cos(turn) - ry * Math.sin(a) * Math.sin(turn), 130 + rx * Math.cos(a) * Math.sin(turn) + ry * Math.sin(a) * Math.cos(turn)];
  const orbit = at => line(range(73, i => at(i / 72 * TAU))) + 'Z';
  const outer = [shell(106, 38, -.5), shell(106, 38, .5)], inner = shell(27, 11, 0);
  // Round dashes are the electrons: four on each outer path, two on the inner one.
  const electrons = (at, count, seconds, delay = 0) => path('ambient art-electrons', orbit(at), `pathLength="${count * 10}" style="animation-duration:${seconds}s;animation-delay:${delay}s"`);
  const nucleons = range(7, i => i ? [180 + 7 * Math.cos(i * TAU / 6), 130 + 7 * Math.sin(i * TAU / 6)] : [180, 130]);
  return live(ATOM_KINDS, atomFrame)
    + [...outer, inner].map(at => path('art-shell', orbit(at))).join('') + nucleons.map((at, i) => dot(i % 2 ? 'art-atom art-nucleon' : 'art-spark', at, 3.6)).join('')
    + outer.map((at, i) => electrons(at, 4, 5.2, i * -1.7)).join('') + electrons(inner, 2, 3.6)
    + '<path class="art-tile" d="M30 18H66V60H30Z"/><text class="art-element" x="48" y="45">Ne</text><text class="art-number" x="34" y="28">10</text>';
}

// A mass in harmonic motion drives a circular wave: y = A·cos(ωt) at the source and z = A·cos(kr − ωt)·e^(−r/L) around it, one clock and one A for both.
const WAVE = { radius: 108, x: 180, y: 168, tilt: .4, rows: 45, columns: 81, omega: TAU / 2.4, travel: 12 };
// Rows share one grid of columns, so distances and the x half of every coordinate are computed once. Front row first.
const WAVE_ROWS = range(WAVE.rows, i => {
  const { radius, rows, columns } = WAVE, y = radius - 1.5 - i * (2 * radius - 3) / (rows - 1), half = Math.sqrt(radius ** 2 - y ** 2), step = 2 * radius / (columns - 1);
  const inside = range(columns, column => ({ column, x: column * step - radius })).filter(({ x }) => Math.abs(x) < half - .5);
  const samples = [{ column: Math.max(0, inside[0].column - 1), x: -half }, ...inside, { column: Math.min(columns - 1, inside.at(-1).column + 1), x: half }];
  return { y, column: samples.map(sample => sample.column), x: samples.map(sample => WAVE.x + sample.x), distance: samples.map(({ x }) => Math.round(Math.hypot(x, y) * 4)) };
});
const HEIGHTS = new Float64Array(WAVE.radius * 4 + 1), horizon = new Float64Array(WAVE.columns);
function oscillationFrame({ t, grow, lean }) {
  const { radius, omega, travel, columns } = WAVE, tilt = WAVE.tilt + lean * .07, phase = omega * t, front = grow * 1.4 * radius;
  // The surface starts flat and the first crest really runs outward from the mass.
  for (let i = 0; i < HEIGHTS.length; i++) HEIGHTS[i] = travel * Math.cos(i / 144 * TAU - phase) * Math.exp(-i / 520) * (grow < 1 ? ease((front - i / 4) / 26) : 1);
  // From front to back, a row shows only where it rises above everything drawn before it.
  horizon.fill(1e3);
  let surface = '';
  for (const { y, column, x, distance } of WAVE_ROWS) {
    const base = WAVE.y + y * tilt;
    let drawing = false, before = 0, previous = 0;
    for (let k = 0; k < x.length; k++) {
      const at = base - HEIGHTS[distance[k]], clear = horizon[column[k]] - at;
      if (k && clear >= 0 !== before >= 0) {
        const part = Math.abs(before) > 500 || clear > 500 ? .5 : before / (before - clear);
        surface += (drawing ? ' ' : 'M') + num(x[k - 1] + (x[k] - x[k - 1]) * part) + ' ' + num(previous + (at - previous) * part);
        drawing = !drawing;
      }
      if (clear >= 0) { surface += (drawing ? ' ' : 'M') + num(x[k]) + ' ' + num(at); drawing = true; }
      before = clear; previous = at;
    }
    for (let k = 1; k < x.length - 1; k++) horizon[column[k]] = Math.min(horizon[column[k]], base - HEIGHTS[distance[k]]);
  }
  // One sheet of paper under the whole surface keeps the dial from showing through it.
  let paper = '';
  for (let k = 0; k < columns; k++) if (horizon[k] < 1e3) paper += (paper ? ' ' : 'M') + num(WAVE.x - radius + k * 2 * radius / (columns - 1)) + ' ' + num(horizon[k]);
  const rim = range(25, i => { const a = i / 24 * Math.PI; return num(WAVE.x + radius * Math.cos(a)) + ' ' + num(WAVE.y + tilt * radius * Math.sin(a) - HEIGHTS[HEIGHTS.length - 1]); }).join(' ');
  const mass = -travel * Math.cos(phase);
  let spring = '';
  for (let i = 0; i < 91; i++) { const k = i / 90; spring += (i ? ' ' : 'M') + num(180 + 9 * Math.sin(k * 9 * TAU) * Math.min(1, k * 12, (1 - k) * 12)) + ' ' + num(26 + (54 + mass) * k); }
  return [paper + ' ' + rim + 'Z', surface, spring];
}
const WAVE_KINDS = [['art-cover'], ['art-weave'], ['art-link art-spring']];
function oscillation() {
  return live(WAVE_KINDS, oscillationFrame)
    + path('art-link', 'M150 26H210') + path('art-fine', range(8, i => `M${152 + i * 8} 26l5 -6`).join('')) + path('art-ray', 'M206 78H236M206 90H236M206 102H236') + path('art-fine', 'M232 78V102M229.500 81L232 78L234.500 81M229.500 99L232 102L234.500 99') + '<text class="art-label" x="241" y="94">2A</text>'
    + `<g class="art-mass" style="transform:translateY(-12px)">${path('art-link', 'M180 80V168')}${dot('art-atom', [180, 90], 12)}${dot('art-spark', [180, 90], 2.5)}${dot('art-spark', [180, 168], 3)}</g>`;
}

// B-DNA: right-handed, 10.5 base pairs per turn, pitch 3.4 radii, strands 2.5 rad apart (major and minor groove).
const HELIX = { radius: 35, pitch: 119, from: [56, 208], to: [304, 50], bases: 'GATTACAGCCTGAATCGGCTATTCGACG' };
HELIX.reach = Math.hypot(HELIX.to[0] - HELIX.from[0], HELIX.to[1] - HELIX.from[1]);
function helixFrame({ t, grow, lean }) {
  const { radius, pitch, from, to, reach, bases } = HELIX, along = [(to[0] - from[0]) / reach, (to[1] - from[1]) / reach], across = [-along[1], along[0]];
  // It turns about its own axis and is laid down from one end to the other when it first appears.
  const spin = t * .5 + lean * 1.6, length = reach * (.3 + .7 * ease(grow)), steps = 110, gap = 3;
  const place = (distance, offset) => [from[0] + along[0] * distance + across[0] * offset, from[1] + along[1] * distance + across[1] * offset];
  const strand = shift => distance => place(distance, radius * Math.sin(distance / pitch * TAU + shift - spin));
  // Each backbone is a ribbon: two firm edges with fine lines between them, split where it passes behind the axis.
  const step = length / steps, turn = step / pitch * TAU, cos = Math.cos(turn), sin = Math.sin(turn);
  const ribbons = shifts => {
    const parts = { front: '', back: '' };
    for (const start of [0, 2.5]) for (const shift of shifts) {
      let s = Math.sin(start + shift - spin), c = Math.cos(start + shift - spin), side = c >= 0, run = '';
      for (let i = 0; i <= steps; i++) {
        const distance = i * step, point = num(from[0] + along[0] * distance + across[0] * radius * s) + ' ' + num(from[1] + along[1] * distance + across[1] * radius * s);
        run += (i ? ' ' : 'M') + point;
        if (c >= 0 !== side) { parts[side ? 'front' : 'back'] += run; run = 'M' + point; side = !side; }
        [s, c] = [s * cos + c * sin, c * cos - s * sin];
      }
      parts[side ? 'front' : 'back'] += run;
    }
    return parts;
  };
  const edges = ribbons([-.3, .3]), weave = ribbons([-.18, -.06, .06, .18]);
  const pairs = range(Math.floor(reach / pitch * 10.5), i => {
    const distance = (i + .5) * pitch / 10.5;
    if (distance > length) return { bars: '', bonds: '' };
    const [a, b] = [0, 2.5].map(shift => strand(shift)(distance)), span = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, unit = [(b[0] - a[0]) / span, (b[1] - a[1]) / span];
    // The purine (A, G) is the longer half; A–T has two hydrogen bonds and G–C three. Seen end-on, a pair has no room for its bonds.
    const base = bases[i % bases.length], split = span * ('AG'.includes(base) ? .58 : .42), bonds = 'AT'.includes(base) ? [-1.3, 1.3] : [-2.2, 0, 2.2], open = Math.min(gap, span * .16);
    const on = (d, side = 0) => [a[0] + unit[0] * d - unit[1] * side, a[1] + unit[1] * d + unit[0] * side];
    return { bars: segment(a, on(split - open)) + segment(on(split + open), b), bonds: span < 16 ? '' : bonds.map(side => segment(on(split - open + .8, side), on(split + open - .8, side))).join('') };
  });
  return [weave.back, edges.back, pairs.map(pair => pair.bars).join(''), pairs.map(pair => pair.bonds).join(''), weave.front, weave.front, edges.front,
    ...[0, 2.5].map(shift => line(range(81, k => strand(shift)(k / 80 * length))))];
}
const RUNNER = (delay, seconds) => ['ambient art-runner', `pathLength="100" style="animation-delay:${delay}s;animation-duration:${seconds}s"`];
const HELIX_KINDS = [['art-weave art-far'], ['art-link art-far'], ['art-base'], ['art-bond'], ['art-gap'], ['art-weave'], ['art-strand'], RUNNER(0, 9), RUNNER(-4.5, 9)];

// Merge sort inside a block of code: sixteen values pass four merge levels, top to bottom, and leave in order.
export const SORT_LEVELS = [[9, 3, 14, 6, 11, 0, 8, 15, 2, 12, 5, 10, 1, 13, 7, 4]];
for (let size = 2; size <= 16; size *= 2) SORT_LEVELS.push(range(16 / size, i => SORT_LEVELS.at(-1).slice(i * size, (i + 1) * size).sort((a, b) => a - b)).flat());
// One merge level at a time with a rest between them. A sort never runs backwards: the result stays.
export const sortProgress = time => [0, 1, 2, 3].reduce((sum, level) => sum + ease((time - .8 - level * 2) / 1.7), 0);
const slotX = slot => 94 + slot * 11.47, levelY = level => 80 + level * 27;
const sortBar = (at, base, height) => `M${n(at)} ${base}v${n(height)}`;
const sortGroup = (level, i) => { const size = 2 ** (level + 1); return `M${n(slotX(i * size) - 3)} ${levelY(level + 1) + 3}v3H${n(slotX((i + 1) * size - 1) + 3)}v-3`; };
// Work done so far is woven; below the working level the strands still hang straight, carrying their bars with them.
// Every 13 seconds the finished weave runs out at the bottom and the same unsorted row is let down again from the top.
function sortFrame({ t, grow }) {
  const still = !t && grow === 1, cycle = t % 13, sorted = still ? 4 : sortProgress(cycle), top = still ? 0 : 4 * ease((cycle - 11.8) / 1.1), low = still ? 4 : 4 * ease(cycle / .8), present = still ? 1 : ease((cycle - .5) / .3) * (1 - ease((cycle - 12.6) / .3));
  const at = (value, level) => { const i = Math.min(3, Math.floor(level)), from = SORT_LEVELS[i].indexOf(value), to = SORT_LEVELS[i + 1].indexOf(value); return slotX(from + (to - from) * ease(level - i)); };
  const flow = value => low - top < .01 ? '' : line([top, ...range(25, i => i / 6).filter(level => level > top && level < Math.min(low, sorted)), ...(sorted > top && sorted < low ? [sorted] : []), low].map(level => [at(value, Math.min(level, sorted)), levelY(level)]));
  const working = Math.min(3, Math.floor(sorted + .001)), busy = sorted > .01 && sorted < 3.99;
  return [range(16, value => sortBar(at(value, sorted), 198, (3 + value * 1.7) * present)).join(''), ...range(16, flow), flow(0), flow(15),
    busy ? range(16 / 2 ** (working + 1), i => sortGroup(working, i)).join('') : '', flow(0), flow(15), flow(8)];
}
const SORT_KINDS = [['art-bar'], ...range(16, value => ['art-flow', `stroke-opacity="${n(.35 + value / 15 * .65)}"`]), ['art-strong'], ['art-strong'], ['art-strong art-work'], RUNNER(0, 5), RUNNER(-1.7, 5), RUNNER(-3.4, 5)];
function mergeSort() {
  const groups = range(4, level => range(16 / 2 ** (level + 1), i => sortGroup(level, i)).join('')).join('');
  const brace = side => { const at = value => n(180 + side * value); return `M${at(112)} 28C${at(130)} 28 ${at(126)} 44 ${at(126)} 62V108C${at(126)} 122 ${at(130)} 130 ${at(144)} 130C${at(130)} 130 ${at(126)} 138 ${at(126)} 152V198C${at(126)} 216 ${at(130)} 232 ${at(112)} 232`; };
  return path('art-strong', brace(-1) + brace(1)) + path('art-bar', SORT_LEVELS[0].map((value, i) => sortBar(slotX(i), 74, -(3 + value * 1.7))).join('')) + path('art-fine', groups)
    + path('art-grain art-node', dotted(SORT_LEVELS.flatMap((row, level) => row.map((_, i) => [slotX(i), levelY(level)])))) + live(SORT_KINDS, sortFrame);
}

// One-sheeted hyperboloid woven only from straight rods between two rings. Turning the rings against each other opens and
// closes its waist: no twist gives a cylinder, and at every moment each rod is still a straight line.
const RULED = { top: 1.95, ring: Math.hypot(1, 1.95), full: Math.atan(1.95) };
function ruledFrame({ t, grow, lean }) {
  const { top, ring: wide, full } = RULED, turn = t * .16, twist = (full - .46 * (1 - Math.cos(t * .55))) * ease(grow) * (1 - .3 * Math.abs(lean)) + .04;
  const project = (x, y, z) => [180 + 43 * x, 130 + 43 * y * .3 - 43 * z * .95];
  const ends = (angle, hand) => [-1, 1].map(side => { const a = angle + turn + side * hand * twist; return [wide * Math.cos(a), wide * Math.sin(a), side * top]; });
  const between = ([a, b], k) => project(...a.map((value, i) => value + (b[i] - value) * k));
  const out = { front: { 1: '', '-1': '' }, back: { 1: '', '-1': '' } };
  for (const hand of [1, -1]) for (let i = 0; i < 30; i++) {
    const rod = ends(i * TAU / 30 + .02, hand), [y0, y1] = [rod[0][1], rod[1][1]], cut = y0 * y1 < 0 ? y0 / (y0 - y1) : null, cuts = cut === null ? [0, 1] : [0, cut, 1];
    cuts.slice(1).forEach((end, k) => { const middle = (cuts[k] + end) / 2; out[y0 + (y1 - y0) * middle > 0 ? 'front' : 'back'][hand] += line([between(rod, cuts[k]), between(rod, end)]); });
  }
  const hoop = (z, from, to) => { const r = z ? wide : wide * Math.cos(twist); return line(range(33, i => { const a = from + (to - from) * i / 32; return project(r * Math.cos(a), r * Math.sin(a), z); })); };
  const strong = [1, -1].map(hand => { const rod = ends(1.3 - turn, hand); return line([between(rod, 0), between(rod, 1)]); });
  return [out.back[1] + out.back[-1], hoop(0, Math.PI, TAU), hoop(-top, Math.PI, TAU), out.front[-1], out.front[1], hoop(0, 0, Math.PI) + hoop(-top, 0, Math.PI) + hoop(top, 0, TAU), strong[0] + strong[1], ...strong];
}
const RULED_KINDS = [['art-weave art-far'], ['art-orbit'], ['art-link'], ['art-weave art-soft'], ['art-weave'], ['art-link'], ['art-strong'], RUNNER(0, 6), RUNNER(-3, 6)];

export const LAB_ILLUSTRATIONS = {
  chemlab: plate('chemlab', 'VỎ BOHR + ORBITAL 2p', '1s² 2s² 2p⁶', atom()),
  physicslab: plate('physicslab', 'DAO ĐỘNG TẠO SÓNG', 'y = A cos ωt', oscillation()),
  mathlab: plate('mathlab', 'MẶT CONG TỪ ĐOẠN THẲNG', 'x²/a² + y²/a² − z²/c² = 1', path('art-axis', 'M180 26V234') + live(RULED_KINDS, ruledFrame)),
  biolab: plate('biolab', 'DNA DẠNG B, XOẮN PHẢI', 'A–T · G–C', live(HELIX_KINDS, helixFrame), ''),
  itlab: plate('itlab', '16 GIÁ TRỊ, 4 LƯỢT TRỘN', 'merge(sort(L), sort(R))', mergeSort()),
};
export const LAB_FRAMES = { chemlab: atomFrame, physicslab: oscillationFrame, mathlab: ruledFrame, biolab: helixFrame, itlab: sortFrame };
export const massOffset = t => -WAVE.travel * Math.cos(WAVE.omega * t);

export const ORBIT_MOTIF = `<svg class="orbit-motif" viewBox="0 0 360 260" fill="none" aria-hidden="true">
  <g class="ambient motif-orbit"><ellipse cx="180" cy="130" rx="146" ry="69"/><circle cx="326" cy="130" r="5"/></g>
  <g class="ambient motif-orbit reverse"><ellipse cx="180" cy="130" rx="114" ry="90" transform="rotate(44 180 130)"/><circle cx="66" cy="130" r="4" transform="rotate(44 180 130)"/></g>
  <circle class="motif-center" cx="180" cy="130" r="30"/><path d="M168 130H192M180 118V142"/>
</svg>`;
