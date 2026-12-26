// Scientific line plates: every curve is computed from the relation named in its caption.
const TAU = Math.PI * 2;
const n = value => +value.toFixed(1);
const range = (count, make) => Array.from({ length: count }, (_, i) => make(i));
const line = points => 'M' + points.map(point => point.map(n).join(' ')).join('L');
const path = (kind, d, extra = '') => `<path class="${kind}" d="${d}" ${extra}/>`;
const dot = (kind, [x, y], r) => `<circle class="${kind}" cx="${n(x)}" cy="${n(y)}" r="${r}"/>`;
const runner = (d, delay = 0, seconds = 5) => path('ambient art-runner', d, `pathLength="100" style="animation-delay:${delay}s;animation-duration:${seconds}s"`);

const dial = '<circle class="art-guide" cx="180" cy="130" r="112"/><circle class="art-guide art-dial" cx="180" cy="130" r="88" stroke-dasharray="2 12"/><path class="art-guide" d="M28 130H62M298 130H332M180 12V30M180 230V248"/>';
const plate = (id, formula, content, guide = dial) => `<svg class="science-art art-${id}" viewBox="0 0 360 260" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  ${guide}${content}<text class="art-caption" x="26" y="250">EDULAB / ${id.toUpperCase()}</text><text class="art-formula" x="334" y="250">${formula}</text>
</svg>`;

// Cut a sampled curve into visible and hidden runs that share their end points.
function runs(samples) {
  const parts = { front: '', back: '' };
  let current = [samples[0].point], side = samples[0].front;
  const flush = () => { if (current.length > 1) parts[side ? 'front' : 'back'] += line(current); };
  samples.slice(1).forEach(({ point, front }) => {
    current.push(point);
    if (front !== side) { flush(); current = [point]; side = front; }
  });
  flush();
  return parts;
}
const dots = (kind, points) => path(kind, points.map(point => `M${point.map(n).join(' ')}h0`).join(''));

// Neon, 1s² 2s² 2p⁶: nucleus, two electrons in the K shell, eight in the L shell, and the three 2p orbitals.
function atom() {
  const yaw = .62, pitch = .4;
  const view = ([x, y, z]) => { const near = y * Math.cos(yaw) - x * Math.sin(yaw);
    return { x: x * Math.cos(yaw) + y * Math.sin(yaw), y: near * Math.sin(pitch) - z * Math.cos(pitch), depth: near * Math.cos(pitch) + z * Math.sin(pitch) }; };
  const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const lobes = axes.flatMap((axis, k) => [1, -1].map(sign => {
    const v = axes[(k + 1) % 3], w = axes[(k + 2) % 3];
    const at = (theta, phi) => { const r = 92 * Math.cos(theta) ** 2, side = .66 * r * Math.sin(theta);
      const offset = axis.map((_, i) => v[i] * Math.cos(phi) + w[i] * Math.sin(phi)), p = view(axis.map((u, i) => sign * u * r * Math.cos(theta) + offset[i] * side));
      return { point: [180 + p.x, 130 + p.y], front: view(offset).depth >= 0 }; };
    const curves = [...range(10, i => runs(range(25, j => at(j / 24 * Math.PI / 2, i * TAU / 10 + .1)))), ...[.26, .5, .76].map(theta => runs(range(49, j => at(theta, j / 48 * TAU))))];
    return { depth: view(axis.map(u => u * sign)).depth, svg: path('art-weave art-far', curves.map(curve => curve.back).join('')) + path('art-weave', curves.map(curve => curve.front).join('')) };
  })).sort((a, b) => a.depth - b.depth);
  const shell = (rx, ry, turn) => t => [180 + rx * Math.cos(t) * Math.cos(turn) - ry * Math.sin(t) * Math.sin(turn), 130 + rx * Math.cos(t) * Math.sin(turn) + ry * Math.sin(t) * Math.cos(turn)];
  const orbit = at => line(range(73, i => at(i / 72 * TAU))) + 'Z';
  const outer = [shell(106, 38, -.5), shell(106, 38, .5)], inner = shell(27, 11, 0);
  // Round dashes are the electrons: four on each outer path, two on the inner one.
  const electrons = (at, count, seconds, delay = 0) => path('ambient art-electrons', orbit(at), `pathLength="${count * 10}" style="animation-duration:${seconds}s;animation-delay:${delay}s"`);
  const nucleons = range(7, i => i ? [180 + 7 * Math.cos(i * TAU / 6), 130 + 7 * Math.sin(i * TAU / 6)] : [180, 130]);
  return lobes.map(lobe => lobe.svg).join('')
    + [...outer, inner].map(at => path('art-shell', orbit(at))).join('') + nucleons.map((at, i) => dot(i % 2 ? 'art-atom art-nucleon' : 'art-spark', at, 3.6)).join('')
    + outer.map((at, i) => electrons(at, 4, 3.2, i * -1.1)).join('') + electrons(inner, 2, 2.4)
    + '<path class="art-tile" d="M30 18H66V60H30Z"/><text class="art-element" x="48" y="45">Ne</text><text class="art-number" x="34" y="28">10</text>';
}

// A mass in harmonic motion drives a circular wave; the surface is z = A·cos(kr)·e^(−r/L), softened at the source.
function oscillation() {
  const radius = 108, centre = [180, 168], tilt = .4, amplitude = 15, wavelength = 36;
  const height = r => amplitude * Math.cos(r / wavelength * TAU) * Math.exp(-r / 95) * Math.min(1, .55 + r / 60);
  const surface = range(49, i => {
    const y = -radius + 1.5 + i * (2 * radius - 3) / 48, half = Math.sqrt(radius ** 2 - y ** 2), count = Math.max(4, Math.round(half / 2.4));
    const row = range(count + 1, j => { const x = -half + 2 * half * j / count; return [centre[0] + x, centre[1] + y * tilt - height(Math.hypot(x, y))]; });
    // Each row hides what lies behind it, never past the front rim.
    const floor = row.map(([x, top]) => [x, Math.max(top, Math.min(top + 26, centre[1] + tilt * Math.sqrt(Math.max(0, radius ** 2 - (x - centre[0]) ** 2))))]).reverse();
    return path('art-cover', line([...row, ...floor]) + 'Z') + path('art-weave', line(row));
  }).join('');
  const spring = line(range(121, i => { const t = i / 120; return [180 + 9 * Math.sin(t * 9 * TAU) * Math.min(1, t * 12, (1 - t) * 12), 26 + 54 * t]; }));
  const ring = `M${180 - radius} ${centre[1]}a${radius} ${radius * tilt} 0 1 0 ${2 * radius} 0a${radius} ${radius * tilt} 0 1 0 ${-2 * radius} 0`;
  return surface + range(3, i => path('ambient art-ripple', ring, `style="transform-origin:180px ${centre[1]}px;animation-delay:${-i * 2.4}s"`)).join('')
    + path('art-link', 'M150 26H210') + path('art-fine', range(8, i => `M${152 + i * 8} 26l5 -6`).join('')) + path('art-ray', 'M206 78H236M206 90H236M206 102H236') + path('art-fine', 'M232 78V102M229.500 81L232 78L234.500 81M229.500 99L232 102L234.500 99') + '<text class="art-label" x="241" y="94">2A</text>'
    + path('ambient art-link art-spring', spring) + `<g class="ambient art-mass">${path('art-link', 'M180 80V159')}${dot('art-atom', [180, 91], 12)}${dot('art-spark', [180, 91], 2.5)}${dot('art-spark', [180, 160], 3)}</g>`;
}

// B-DNA: right-handed, 10.5 base pairs per turn, pitch 3.4 radii, strands 2.5 rad apart (major and minor groove).
function doubleHelix() {
  const radius = 35, pitch = 3.4 * radius, steps = 420, from = [56, 208], to = [304, 50];
  const reach = Math.hypot(to[0] - from[0], to[1] - from[1]), along = [(to[0] - from[0]) / reach, (to[1] - from[1]) / reach], across = [-along[1], along[0]];
  const place = (distance, offset) => [0, 1].map(k => from[k] + along[k] * distance + across[k] * offset);
  const strand = shift => distance => { const phase = distance / pitch * TAU + shift; return { point: place(distance, radius * Math.sin(phase)), front: Math.cos(phase) >= 0 }; };
  const trace = shift => runs(range(steps + 1, i => strand(shift)(i / steps * reach)));
  // Each backbone is a ribbon: two firm edges with fine lines between them.
  const ribbons = shifts => [0, 2.5].flatMap(start => shifts.map(shift => trace(start + shift)));
  const edges = ribbons([-.3, .3]), weave = ribbons([-.18, -.06, .06, .18]), joined = (list, side) => list.map(run => run[side]).join('');
  const bases = 'GATTACAGCCTGAATCGGCTATTCGACG', gap = 3;
  const pairs = range(Math.floor(reach / pitch * 10.5), i => {
    const distance = (i + .5) * pitch / 10.5, [a, b] = [0, 2.5].map(shift => strand(shift)(distance).point);
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), unit = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    // The purine (A, G) is the longer half; A–T has two hydrogen bonds and G–C three.
    const base = bases[i % bases.length], split = length * ('AG'.includes(base) ? .58 : .42), bonds = 'AT'.includes(base) ? [-1.3, 1.3] : [-2.2, 0, 2.2];
    const on = (d, side = 0) => [a[0] + unit[0] * d - unit[1] * side, a[1] + unit[1] * d + unit[0] * side];
    return { bars: line([a, on(split - gap)]) + line([on(split + gap), b]), bonds: bonds.map(side => line([on(split - gap + .8, side), on(split + gap - .8, side)])).join('') };
  });
  return path('art-weave art-far', joined(weave, 'back')) + path('art-link art-far', joined(edges, 'back'))
    + path('art-base', pairs.map(pair => pair.bars).join('')) + path('art-bond', pairs.map(pair => pair.bonds).join(''))
    + path('art-gap', joined(weave, 'front')) + path('art-weave', joined(weave, 'front')) + path('art-strand', joined(edges, 'front'))
    + [0, 2.5].map((shift, i) => runner(line(range(121, k => strand(shift)(k / 120 * reach).point)), i * -4.5, 9)).join('');
}

// Merge sort inside a block of code: sixteen values pass four merge levels, top to bottom, and leave in order.
function mergeSort() {
  const values = [9, 3, 14, 6, 11, 0, 8, 15, 2, 12, 5, 10, 1, 13, 7, 4], x = slot => 94 + slot * 11.47, y = level => 80 + level * 27;
  const levels = [values];
  for (let size = 2; size <= 16; size *= 2) levels.push(range(16 / size, i => levels.at(-1).slice(i * size, (i + 1) * size).sort((a, b) => a - b)).flat());
  const flow = value => levels.slice(1).reduce((d, row, i) => { const to = x(row.indexOf(value)), top = y(i), next = y(i + 1); return `${d}C${n(x(levels[i].indexOf(value)))} ${top + 14} ${n(to)} ${next - 14} ${n(to)} ${next}`; }, `M${n(x(values.indexOf(value)))} ${y(0)}`);
  const bars = (row, base, up) => row.map((value, i) => `M${n(x(i))} ${base}v${n(up * (3 + value * 1.7))}`).join('');
  const groups = levels.slice(0, 4).map((_, level) => { const size = 2 ** (level + 1); return range(16 / size, i => `M${n(x(i * size) - 3)} ${y(level + 1) + 3}v3H${n(x((i + 1) * size - 1) + 3)}v-3`).join(''); }).join('');
  const brace = side => { const at = value => n(180 + side * value); return `M${at(112)} 28C${at(130)} 28 ${at(126)} 44 ${at(126)} 62V108C${at(126)} 122 ${at(130)} 130 ${at(144)} 130C${at(130)} 130 ${at(126)} 138 ${at(126)} 152V198C${at(126)} 216 ${at(130)} 232 ${at(112)} 232`; };
  return path('art-strong', brace(-1) + brace(1)) + path('art-bar', bars(values, 74, -1) + bars(levels[4], 198, 1)) + path('art-fine', groups)
    + values.map(value => path('art-flow', flow(value), `stroke-opacity="${n(.35 + value / 15 * .65)}"`)).join('') + dots('art-grain art-node', levels.flatMap((row, level) => row.map((_, i) => [x(i), y(level)])))
    + path('art-strong', flow(0)) + path('art-strong', flow(15)) + runner(flow(0), 0, 5) + runner(flow(15), -1.7, 5) + runner(flow(8), -3.4, 5);
}

// One-sheeted hyperboloid: a curved surface woven only from straight lines.
function hyperboloid() {
  const top = 1.95, project = (x, y, z) => [180 + 43 * x, 130 + 43 * y * .3 - 43 * z * .95];
  const ruling = (angle, hand) => z => project(Math.cos(angle) - hand * z * Math.sin(angle), Math.sin(angle) + hand * z * Math.cos(angle), z);
  const split = (angle, hand) => {
    const at = ruling(angle, hand), turn = -hand * Math.tan(angle), cuts = [-top, ...(Math.abs(turn) < top ? [turn] : []), top];
    return cuts.slice(1).map((end, i) => ({ front: Math.sin(angle) + hand * (cuts[i] + end) / 2 * Math.cos(angle) > 0, d: line([at(cuts[i]), at(end)]) }));
  };
  const lines = [1, -1].flatMap(hand => range(30, i => split(i * TAU / 30 + .02, hand).map(part => ({ ...part, hand }))).flat());
  const group = (front, hand) => lines.filter(part => part.front === front && part.hand === hand).map(part => part.d).join('');
  const ring = (z, from, to) => line(range(49, i => { const a = from + (to - from) * i / 48, r = Math.hypot(1, z); return project(r * Math.cos(a), r * Math.sin(a), z); }));
  const full = (angle, hand) => { const at = ruling(angle, hand); return line([at(-top), at(top)]); };
  return path('art-axis', 'M180 26V234') + path('art-weave art-far', group(false, 1) + group(false, -1)) + path('art-orbit', ring(0, Math.PI, TAU)) + path('art-link', ring(-top, Math.PI, TAU))
    + path('art-weave art-soft', group(true, -1)) + path('art-weave', group(true, 1)) + path('art-link', ring(0, 0, Math.PI) + ring(-top, 0, Math.PI) + ring(top, 0, TAU))
    + path('art-strong', full(1.3, 1) + full(1.3, -1)) + dot('art-spark', ruling(1.3, 1)(0), 4) + runner(full(1.3, 1), 0, 6) + runner(full(1.3, -1), -3, 6);
}

export const LAB_ILLUSTRATIONS = {
  chemlab: plate('chemlab', '1s² 2s² 2p⁶', atom()),
  physicslab: plate('physicslab', 'x = A cos ωt', oscillation()),
  mathlab: plate('mathlab', 'x² + y² − z² = 1', hyperboloid()),
  biolab: plate('biolab', 'A–T · G–C', doubleHelix(), ''),
  itlab: plate('itlab', 'merge(sort(L), sort(R))', mergeSort()),
};

export const ORBIT_MOTIF = `<svg class="orbit-motif" viewBox="0 0 360 260" fill="none" aria-hidden="true">
  <g class="ambient motif-orbit"><ellipse cx="180" cy="130" rx="146" ry="69"/><circle cx="326" cy="130" r="5"/></g>
  <g class="ambient motif-orbit reverse"><ellipse cx="180" cy="130" rx="114" ry="90" transform="rotate(44 180 130)"/><circle cx="66" cy="130" r="4" transform="rotate(44 180 130)"/></g>
  <circle class="motif-center" cx="180" cy="130" r="30"/><path d="M168 130H192M180 118V142"/>
</svg>`;
