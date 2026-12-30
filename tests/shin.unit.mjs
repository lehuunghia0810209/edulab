import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { SHIN_ASSETS, SHIN_CONTEXTS, SHIN_CUES, SHIN_LINES, SHIN_SKITS, SHIN_PLANETS, SHIN_SECTIONS } from '../src/data/shin.js';
import { CLIPS, createPuppet, EXPRESSIONS, JOINTS, mirror, sample } from '../src/three/shin-puppet.js';
import { GRAVITY, leap, PACE, pace } from '../src/utils/shin-physics.js';

function rig() {
  const file = fs.readFileSync(new URL('../public' + SHIN_ASSETS.model, import.meta.url));
  return { bytes: file.length, gltf: JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString()) };
}

test('the model carries every joint the puppet drives and stays light', () => {
  const { bytes, gltf } = rig(), names = new Set(gltf.nodes.map(node => node.name));
  assert.deepEqual(JOINTS.filter(name => !names.has(name)), []);
  assert.ok(['Shin_Torso', 'Shin_Head', 'Shin_Gloss', 'Shin_Face'].every(name => names.has(name)));
  assert.ok(bytes < 600 * 1024, `${bytes} bytes`);
});

test('clips name real joints and expressions, run forward in time and return to rest', () => {
  const channels = new Set([...JOINTS, 'ears', 'tail', 'hop', 'gaze']);
  for (const [name, clip] of Object.entries(CLIPS)) {
    if (clip.face) assert.ok(EXPRESSIONS[clip.face], `${name}: ${clip.face}`);
    if (clip.faces) assert.ok(clip.faces[0][0] === 0 && clip.faces.every(([time, face], i) => EXPRESSIONS[face] && time < clip.time && (!i || time > clip.faces[i - 1][0])), `${name} faces`);
    for (const [channel, track] of Object.entries(clip)) {
      if (!Array.isArray(track) || channel === 'faces') continue;
      assert.ok(channels.has(channel), `${name}.${channel}`);
      assert.ok(track.every((key, i) => !i || key[0] > track[i - 1][0]), `${name}.${channel} order`);
      assert.ok(track.at(-1)[0] <= clip.time, `${name}.${channel} length`);
      const end = track.at(-1).slice(1).map((value, i) => channel === 'root' && i === 2 ? value - (clip.turn || 0) : value);
      assert.ok(end.every(value => value === 0), `${name}.${channel} ends at rest`);
    }
  }
});

test('sampling eases between keys and holds outside them', () => {
  const track = [[.2, 0, 10], [1.2, 10, 20]];
  assert.deepEqual(sample(track, 0), [0, 10]);
  sample(track, .7).forEach((value, i) => assert.ok(Math.abs(value - [5, 15][i]) < 1e-6));
  assert.deepEqual(sample(track, 9), [10, 20]);
  // A key on the way is passed at speed, a turning point is not, and no key is overshot.
  const through = [[0, 0], [1, 10], [2, 20], [3, 0]], speed = t => (sample(through, t + .001)[0] - sample(through, t - .001)[0]) / .002;
  assert.ok(speed(1) > 8 && Math.abs(speed(2)) < .1, `${speed(1)} ${speed(2)}`);
  for (let t = 0; t <= 3; t += .01) assert.ok(sample(through, t)[0] <= 20 + 1e-9 && sample(through, t)[0] >= -1e-9);
});

test('changing pose starts gently, and a turn cut short never spins back', () => {
  const puppet = createPuppet(() => .4), steps = [];
  for (let i = 0; i < 120; i++) puppet.update(1 / 60, { pose: 'stand' });
  for (let i = 0; i < 60; i++) { const before = puppet.weight.sit; puppet.update(1 / 60, { pose: 'sit' }); steps.push(puppet.weight.sit - before); }
  assert.ok(steps[0] < Math.max(...steps) * .6, 'the first frame is not the fastest'); assert.ok(puppet.weight.sit > .97);
  puppet.play('spin'); for (let i = 0; i < 54; i++) puppet.update(1 / 60, {});
  puppet.stop(); assert.ok(Math.abs(puppet.joints.root.value[2]) <= 180, String(puppet.joints.root.value[2]));
});

test('going round in depth turns the body along the path and back, without a jump, even when cut short', () => {
  for (const frames of [12, 25, 90, 500]) {
    const puppet = createPuppet(() => .4), yaw = () => puppet.joints.root.value[2];
    let fastest = 0; const turn = facing => { const before = yaw(); puppet.update(1 / 60, { facing }); const step = yaw() - before; fastest = Math.max(fastest, Math.abs(step - Math.round(step / 360) * 360)); };
    for (let i = 0; i < 60; i++) turn(null);
    for (let i = 0; i < frames; i++) turn(-180 - i * 1.43);
    if (frames === 500) assert.ok(Math.abs(Math.sin((yaw() + 180 + 499 * 1.43) * Math.PI / 360)) < .35, String(yaw()));
    for (let i = 0; i < 200; i++) turn(null);
    assert.ok(fastest < 9, `${frames}: ${fastest}`); assert.ok(Math.abs(yaw()) < 8, `${frames}: ${yaw()}`);
  }
});

test('every scene is made of real clips, faces and looks, and ends on time to read its line', () => {
  for (const { id, beats } of [...SHIN_SKITS, ...Object.values(SHIN_CUES), ...SHIN_CONTEXTS.filter(item => item.after).map(item => ({ id: item.id, beats: item.after }))]) {
    for (const beat of beats) {
      assert.ok(beat.for > 0 && (beat.clip || beat.look || beat.mood), id);
      if (beat.clip) assert.ok(CLIPS[beat.clip], `${id}: ${beat.clip}`);
      if (beat.mood) assert.ok(EXPRESSIONS[beat.mood], `${id}: ${beat.mood}`);
      for (const line of beat.say || []) assert.ok(line.length <= 72, line);
    }
  }
  for (const [low, high] of SHIN_SKITS.map(item => item.energy)) assert.ok(low < high);
  for (const place of ['ledge', 'air']) for (let energy = .1; energy < 1; energy += .1) assert.ok(SHIN_SKITS.filter(item => (item.on === place || item.on === 'any') && item.energy[0] <= energy && item.energy[1] >= energy).length > 1, `${place} at ${energy.toFixed(1)}`);
});

test('springs stay finite and bounded through every clip at any frame rate', () => {
  for (const step of [1 / 144, 1 / 60, 1 / 20, .5]) {
    const puppet = createPuppet(() => .4);
    for (const clip of Object.keys(CLIPS)) {
      assert.ok(puppet.play(clip));
      for (let t = 0; t < 3.2; t += step) {
        puppet.update(step, { vx: 1500 * Math.sin(t * 5), vy: -900 * Math.cos(t * 4), look: [1, -1], resting: t > 2 });
        for (const name of JOINTS) assert.ok(puppet.joints[name].value.every(value => Number.isFinite(value) && Math.abs(value) < 460), `${clip} ${name}`);
      }
    }
  }
  assert.equal(createPuppet().play('missing'), false);
});

test('a full spin leaves the body facing forward again', () => {
  const puppet = createPuppet(() => .4);
  puppet.play('spin');
  for (let i = 0; i < 240; i++) puppet.update(1 / 60, {});
  assert.ok(Math.abs(puppet.joints.root.value[2]) < 6, String(puppet.joints.root.value[2]));
});

test('two acts with the same face do not flicker through the mood between them, and a lasting mood still shows', () => {
  const puppet = createPuppet(() => .4), run = (seconds, mood) => { const open = []; for (let i = 0; i < seconds * 120; i++) { puppet.update(1 / 120, { mood }); open.push(puppet.face.open); } return open; };
  run(1, 'happy');
  const smiling = puppet.face.open; // Laughing eyes are shut.
  assert.ok(smiling < .05);
  assert.ok(Math.max(...run(.2, 'neutral'), ...run(.6, 'happy')) < .1);
  assert.ok(run(1.2, 'neutral').at(-1) > .9);
});

test('Shin blinks on its own, but never in the settled reduced-motion pose', () => {
  const puppet = createPuppet();
  let shut = 0;
  for (let i = 0; i < 1200; i++) { puppet.update(1 / 60, {}); if (puppet.face.lid < .3) shut++; }
  assert.ok(shut > 3);
  puppet.settle({ mood: 'happy' });
  assert.equal(puppet.face.lid, 1);
  assert.ok(puppet.face.open < .02);
});

test('at 30, 15 or 4 frames a second every clip passes through the same poses at the same time as at 120', () => {
  const pose = puppet => [...Object.values(puppet.joints).flatMap(joint => [...joint.value]), ...puppet.hop.value, ...puppet.gaze];
  for (const name of Object.keys(CLIPS)) for (const slices of [4, 8, 30]) {
    const smooth = createPuppet(() => .4), slow = createPuppet(() => .4), steady = { vx: 90, vy: -30, look: [.5, .2], mood: 'happy' };
    for (const puppet of [smooth, slow]) { for (let i = 0; i < 60; i++) puppet.update(1 / 120, steady); assert.ok(puppet.play(name), name); }
    for (let at = 0; at < 3.6; at += slices / 120) {
      // Gathering speed all the while: the lean of the body comes from it.
      const input = time => ({ ...steady, vx: 90 + 900 * time });
      for (let i = 1; i <= slices; i++) smooth.update(1 / 120, input(at + i / 120));
      slow.update(slices / 120, input(at + slices / 120));
      const a = pose(smooth), b = pose(slow);
      assert.ok(a.length > 60 && a.every((value, i) => Math.abs(value - b[i]) < 1e-6), `${name}, ${120 / slices} fps, ${at.toFixed(2)} s`);
    }
  }
});

test('every line is short enough to read at a glance and every reaction has a clip', () => {
  const groups = [...SHIN_CONTEXTS.map(item => item.lines), ...Object.values(SHIN_SECTIONS).map(item => item.lines), ...Object.values(SHIN_LINES), ...Object.values(SHIN_PLANETS)];
  for (const line of groups.flat()) assert.ok(line.length > 3 && line.length <= 72, `${line.length}: ${line}`);
  for (const item of [...SHIN_CONTEXTS, ...Object.values(SHIN_SECTIONS)]) assert.ok(CLIPS[item.clip], item.clip);
  assert.equal(new Set(SHIN_CONTEXTS.map(item => item.id)).size, SHIN_CONTEXTS.length);
});

test('a jump lands exactly on its target and clears the higher ledge', () => {
  for (const [dx, dy] of [[300, 0], [-420, -160], [80, 300], [0, -40]]) {
    const { vx, vy, time } = leap(dx, dy);
    assert.ok(Math.abs(vx * time - dx) < 1e-6);
    assert.ok(Math.abs(vy * time + GRAVITY * time * time / 2 - dy) < 1e-6);
    assert.ok(vy + GRAVITY * time > 0, 'comes down onto the ledge');
    assert.ok(vy * vy / (2 * GRAVITY) >= Math.max(0, -dy) + 25);
  }
});

test('a planted foot moves back exactly as fast as the ground passes', () => {
  const reach = phase => -PACE.leg * Math.sin(pace(phase)[0] * Math.PI / 180), stride = 4 * PACE.leg * Math.sin(PACE.swing * Math.PI / 180);
  for (let phase = 0; phase < .5; phase += .02) assert.ok(Math.abs(reach(phase) + stride * phase - reach(0)) < 1e-9, String(phase));
  for (let phase = 0; phase < 1; phase += .02) assert.ok(pace(phase)[1] === 0 || pace(phase + .5)[1] === 0, 'one foot always carries the weight');
});

test('mirroring swaps the paws, keeps the timing and undoes itself', () => {
  const flipped = mirror(CLIPS.present);
  assert.deepEqual(flipped.armR, CLIPS.present.armL);
  assert.equal(flipped.time, CLIPS.present.time);
  for (const [name, clip] of Object.entries(CLIPS)) assert.deepEqual(JSON.parse(JSON.stringify(mirror(mirror(clip))).replaceAll('-0,', '0,')), JSON.parse(JSON.stringify(clip)), name);
});

test('Shin gives under a landing, then stands still', () => {
  const puppet = createPuppet(() => .4);
  for (let i = 0; i < 120; i++) puppet.update(1 / 60, { pose: 'stand' });
  puppet.impact(500);
  let lowest = 0;
  for (let i = 0; i < 90; i++) { puppet.update(1 / 60, { pose: 'stand' }); lowest = Math.min(lowest, puppet.hop.value[2]); }
  assert.ok(lowest < -.06 && lowest > -.3, String(lowest));
  assert.ok(Math.abs(puppet.hop.value[2]) < .02);
});

test('a yawn closes its mouth before the body has come back to rest', () => {
  const puppet = createPuppet(() => .4), open = [];
  for (let i = 0; i < 60; i++) puppet.update(1 / 60, { pose: 'sit', mood: 'sleepy' });
  puppet.play('yawn');
  for (let t = 0; t < CLIPS.yawn.time; t += 1 / 60) { puppet.update(1 / 60, { pose: 'sit', mood: 'sleepy' }); open.push(puppet.face.mouth); }
  assert.ok(Math.max(...open) > .9, 'it does yawn');
  assert.ok(open[Math.round(2.2 * 60)] < .05, String(open[Math.round(2.2 * 60)]));
});
