import test from 'node:test';
import assert from 'node:assert/strict';
import { LAB_FRAMES, SORT_LEVELS, massOffset, sortProgress } from '../src/data/artwork.js';

const points = d => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(match => [Number(match[1]), Number(match[2])]);
const still = { t: 0, grow: 1, lean: 0 };

test('every plate returns the same number of clean curves at any time, while growing and under the pointer', () => {
  for (const [id, frame] of Object.entries(LAB_FRAMES)) {
    const count = frame(still).length;
    for (const input of [{ t: .01, grow: 0, lean: 0 }, { t: 3.7, grow: .4, lean: -1 }, { t: 400.3, grow: 1, lean: 1 }]) {
      const curves = frame(input);
      assert.equal(curves.length, count, id);
      assert.doesNotMatch(curves.join(''), /NaN|undefined|Infinity/, id);
    }
  }
});

test('the wave surface follows the mass on one clock', () => {
  for (const t of [0, .3, .6, 1.2, 1.9]) {
    const surface = points(LAB_FRAMES.physicslab({ ...still, t })[1]);
    // The front row is never hidden: 106.5 units from the source it repeats the mass, late by the time the wave needs (36 units in 2.4 s).
    const [, y] = surface.find(([x]) => x === 180), late = 106.5 / 36 * 2.4;
    assert.ok(Math.abs((y - 168 - 106.5 * .4) / Math.exp(-106.5 / 130) - massOffset(t - late)) < .25, `front row, t=${t}`);
    // With the crest right at the source, nothing hides it and the surface touches the mass itself.
    if (massOffset(t) === -12) assert.ok(surface.some(point => point[0] === 180 && Math.abs(point[1] - 168 - massOffset(t)) < .06), `source, t=${t}`);
  }
});

test('the ruled surface stays made of straight rods while its waist opens and closes', () => {
  const width = t => { const xs = points(LAB_FRAMES.mathlab({ ...still, t })[5].split('M')[1]).map(([x]) => x); return Math.max(...xs) - Math.min(...xs); };
  assert.ok(width(5.7) > width(0) * 1.4);
  for (const t of [0, 2, 5.7]) for (const rod of LAB_FRAMES.mathlab({ ...still, t }).slice(7)) assert.equal(points(rod).length, 2);
});

test('the sort is a real merge sort: every level is sorted inside its groups and ends in order', () => {
  SORT_LEVELS.forEach((row, level) => {
    const size = 2 ** level;
    for (let i = 0; i < 16; i += size) assert.deepEqual(row.slice(i, i + size), row.slice(i, i + size).toSorted((a, b) => a - b));
  });
  assert.deepEqual(SORT_LEVELS[4], Array.from({ length: 16 }, (_, i) => i));
  let previous = 0;
  for (let t = 0; t < 13; t += .05) { const now = sortProgress(t); assert.ok(now >= previous); previous = now; }
  assert.equal(previous, 4);
});

test('the sort card shows every merge where it happens and never sorts backwards', () => {
  // The bars under the weave stand in the slots of the level the sort has reached.
  const slots = t => points(LAB_FRAMES.itlab({ ...still, t })[0].replaceAll('v', ' v')).map(([x]) => Math.round((x - 94) / 11.47));
  SORT_LEVELS.forEach((row, level) => assert.deepEqual(slots(level ? .7 + level * 2 : .79), row.map((_, value) => row.indexOf(value)), `level ${level}`));
  // The finished weave leaves from the top while its lower end is still in order.
  assert.deepEqual(slots(12.4), SORT_LEVELS[4]);
  assert.ok(points(LAB_FRAMES.itlab({ ...still, t: 12.4 })[1])[0][1] > 100);
});
