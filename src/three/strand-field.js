import * as THREE from 'three';
import { SORT_LEVELS } from '../data/artwork.js';

// One bundle of strands, six forms. At rest the strands are five twisted streams, one per Lab; for a chosen Lab the
// same strands re-weave into that subject's structure. Every form is evaluated in the vertex shader from its own relation,
// so each one keeps moving by its own law: waves travel, the helix turns, straight rulings twist, a sort advances.
const STRANDS = 120;
// Slot of each value after every merge level: SORT_SLOTS[value * 5 + level].
const SORT_SLOTS = Array.from({ length: 80 }, (_, i) => SORT_LEVELS[i % 5].indexOf(Math.floor(i / 5)));

const VERTEX = `
  attribute float strand; attribute float along;
  uniform float time, blend, grow, sorted, pluck, twist; uniform int source, goal; uniform vec2 pointer;
  uniform float angles[5], radii[5], focus[5], slots[80]; uniform vec2 inclines[5];
  uniform mat3 plane, sourcePose, goalPose; uniform vec3 tints[5];
  uniform float strength;
  varying vec4 vColour;
  const float TAU = 6.2831853;
  float hash(float n) { return fract(n * .6180339887); }

  vec4 stream(float i, float s) {
    int lab = int(mod(i, 5.)); float j = floor(i / 5.), radius = radii[lab];
    float shut = 1. - clamp(grow * 1.55 - hash(j) * .3 - float(lab) * .05, 0., 1.), open = 1. - shut * shut * shut;
    // The Lab sits at s = 0 inside a cage of strands; the wake behind it narrows to a thread.
    float width = (.035 + .2 * exp(-s * 6.) + .2 * exp(-(1. - s) * 13.)) * (1. + .55 * focus[lab]);
    float turn = TAU * j / 24. + s * TAU * 4. + time * (.42 + .06 * float(lab)), r = width * (.4 + .6 * hash(j * 3.));
    float a = angles[lab] - s * TAU - (1. - open) * 5.;
    float lift = radius * inclines[lab].x * sin(a + inclines[lab].y);
    float reach = (radius + r * cos(turn) + .03 * sin(time * .5 + s * TAU * 2. + float(lab) * 1.3)) * open;
    return vec4(plane * vec3(cos(a) * reach, sin(a) * reach, lift * open + r * sin(turn) * 1.35), (.22 + .6 * exp(-s * 2.6) + .6 * exp(-(1. - s) * 12.)) * open);
  }
  // Neon's three 2p orbitals: polar plot of the angular density, r = cos^2(theta), two lobes on each axis.
  vec4 orbitals(float i, float s) {
    float lobe = mod(i, 6.), m = floor(i / 6.), theta = (s - .5) * TAU * .5, phi = m / 20. * TAU * .5;
    float r = 2.0 * cos(theta) * cos(theta) * (1. + .035 * sin(time * 1.1 + floor(lobe / 2.) * 2.1)), side = r * sin(theta), up = r * cos(theta) * (mod(lobe, 2.) < .5 ? 1. : -1.);
    vec3 p = vec3(side * cos(phi), side * sin(phi), up);
    if (lobe >= 4.) p = p.zxy; else if (lobe >= 2.) p = p.yzx;
    return vec4(p, .66);
  }
  // Two sources in phase: the heights of both circular waves simply add, which leaves the still lines of interference.
  vec4 waves(float i, float s) {
    float lane = (floor(i / 2.) + .5) / 57. * 2. - 1., disc = 2.95, half_ = sqrt(max(0., 1. - lane * lane)), run = (s * 2. - 1.) * half_;
    vec2 q = (mod(i, 2.) < .5 ? vec2(run, lane) : vec2(lane, run)) * disc;
    // The last six strands ring the two sources.
    if (i >= 114.) q = vec2(mod(i, 2.) < .5 ? -.95 : .95, 0.) + (.07 + .075 * floor((i - 114.) / 2.)) * vec2(cos(s * TAU), sin(s * TAU));
    float a = distance(q, vec2(-.95, 0.)), b = distance(q, vec2(.95, 0.));
    float h = .27 * (cos(8.4 * a - time * 3.) / sqrt(1. + 2.6 * a) + cos(8.4 * b - time * 3.) / sqrt(1. + 2.6 * b));
    // Bright where crest meets crest, dark along the still hyperbolas.
    float loud = abs(cos(4.2 * (a - b))), source = i >= 114. ? 1.4 : 0.;
    return vec4(q, h, (.05 + .85 * loud * loud * loud + .6 * loud * smoothstep(-.05, .35, h)) * (1. - smoothstep(.82, 1., length(q) / disc)) + source);
  }
  // Straight rods between two rings. Turning the rings against each other bends the surface into a one-sheeted hyperboloid.
  vec4 rulings(float i, float s) {
    float hand = mod(i, 2.) < .5 ? 1. : -1., theta = floor(i / 2.) / 60. * TAU, turned = hand * twist;
    vec3 low = vec3(cos(theta - turned) * 1.75, sin(theta - turned) * 1.75, -1.95), high = vec3(cos(theta + turned) * 1.75, sin(theta + turned) * 1.75, 1.95);
    return vec4(mix(low, high, s), hand > 0. ? .8 : .48);
  }
  // B-DNA: right-handed, 10.5 pairs per turn, pitch 3.4 radii, backbones 2.5 rad apart.
  vec4 helix(float i, float s) {
    float radius = .78, pitch = 3.4 * .78, spin = time * .55, size = 24. / 10.5 * pitch;
    if (i < 72.) {
      float phase = s * size / pitch * TAU + mod(i, 2.) * 2.5 + (floor(i / 2.) / 35. - .5) * .62 - spin;
      return vec4((s - .5) * size, cos(phase) * radius, sin(phase) * radius, mix(.2, .85, smoothstep(-.6, .6, sin(phase))) * smoothstep(0., .035, s) * smoothstep(0., .035, 1. - s));
    }
    float x = (floor((i - 72.) / 2.) + .5) / 24. * size, phase = x / pitch * TAU - spin;
    vec3 a = vec3(0., cos(phase), sin(phase)) * radius, b = vec3(0., cos(phase + 2.5), sin(phase + 2.5)) * radius;
    return vec4(mix(a, b, s) + vec3(x - size * .5 + (mod(i, 2.) - .5) * .05, 0., 0.), .75 * smoothstep(.02, .045, abs(s - .5)));
  }
  // Bottom-up merge sort of sixteen values; later merges reach further and get more height. Below the working level nothing has moved yet, so strands hang straight.
  vec4 sorting(float i, float s) {
    // Both ends stand out by the value they carry: a jagged row on top, a staircase below once sorted.
    float value = mod(i, 16.), m = floor(i / 16.), inside = clamp((s - .08) / .84, 0., 1.), bar = (.06 + value / 15. * .5) * (clamp(1. - s / .08, 0., 1.) - clamp((s - .92) / .08, 0., 1.));
    float level = min(4., 4.35 * sqrt(inside * sqrt(inside))), at = min(level, sorted), step_ = min(floor(at), 3.);
    int base = int(value) * 5 + int(step_);
    float x = mix(slots[base], slots[base + 1], smoothstep(0., 1., at - step_));
    float near = (level - sorted) * 3.2, glow = exp(-near * near) * step(.02, sorted) * step(sorted, 3.98);
    return vec4((x - 7.5) * .345 + (m - 3.) * .02, 1.42 - inside * 2.75 + bar, (value / 15. - .5) * .9, .4 + .85 * value / 15. + .7 * glow);
  }
  vec4 form(int kind, float i, float s, mat3 pose) {
    vec4 p = vec4(0.);
    if (kind == 0) p = stream(i, s);
    else {
      if (kind == 1) p = orbitals(i, s); else if (kind == 2) p = waves(i, s); else if (kind == 3) p = rulings(i, s); else if (kind == 4) p = helix(i, s); else p = sorting(i, s);
      p.xyz = pose * p.xyz * .9 + vec3(0., .16, 0.);
      p.a *= mix(.3, 1., smoothstep(-1.4, 1.1, p.z));
    }
    return p;
  }
  // Between two forms all strands meet in one twisted cord: the old structure is drawn into it, the new one is woven out of it.
  vec4 rope(float i, float s) {
    float ply = mod(i, 5.) / 5. * TAU, x = s - .5, turn = x * 15. + time * 1.6 + ply, inner = i * 2.4 + x * 40.;
    float r = .17 * (1. - 1.6 * x * x), fine = .085 * sqrt(hash(i * 7.));
    return vec4(x * 5.4, .16 + sin(turn) * r + sin(inner) * fine + .22 * sin(x * 5. + time * .8), cos(turn) * r + cos(inner) * fine, .5);
  }
  vec3 tint(int kind, float i) {
    vec3 own = tints[int(mod(i, 5.))], colour = own;
    // The three orbitals of ChemLab keep apart by hue; the other structures carry a trace of all five Labs.
    if (kind == 1) { float axis = floor(mod(i, 6.) / 2.); colour = axis < .5 ? tints[0] : mix(tints[0], axis < 1.5 ? tints[1] : tints[2], .7); }
    else if (kind > 1) colour = mix(tints[kind - 1], own, .16);
    return colour;
  }

  void main() {
    // Bundles leave just after one another, yet for a moment every strand is in the cord: only then is the new form woven.
    float bundle = mod(strand, 5.);
    float e = clamp(blend * 1.22 - bundle * .02 - hash(strand) * .03 - along * .11, 0., 1.);
    float gather = smoothstep(0., .4, e), spread = smoothstep(.6, 1., e);
    vec4 p = blend <= 0. ? form(source, strand, along, sourcePose) : blend >= 1. ? form(goal, strand, along, goalPose) : e < .5 ? mix(form(source, strand, along, sourcePose), rope(strand, along), gather) : mix(rope(strand, along), form(goal, strand, along, goalPose), spread);
    vec4 world = modelMatrix * vec4(p.xyz, 1.);
    // The pointer plucks the strands: they part around it, then ring and settle.
    vec2 away = world.xy - pointer; float gap = length(away);
    world.xy += away / max(gap, .05) * pluck * .3 * exp(-gap * gap * 2.4) * (.65 + .35 * sin(time * 21. - gap * 9. + strand));
    int own = int(mod(strand, 5.));
    float lit = source == 0 && blend < .5 || goal == 0 && blend >= .5 ? 1. + focus[own] * .6 : 1.;
    vColour = vec4(e < .5 ? mix(tint(source, strand), tints[own], gather) : mix(tints[own], tint(goal, strand), spread), p.a * strength * lit);
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

export function createStrandField(samples) {
  const strand = [], along = [], index = [];
  for (let i = 0; i < STRANDS; i++) for (let k = 0; k < samples; k++) {
    strand.push(i);
    along.push(k / (samples - 1));
    if (k) index.push(i * samples + k - 1, i * samples + k);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('strand', new THREE.Float32BufferAttribute(strand, 1));
  geometry.setAttribute('along', new THREE.Float32BufferAttribute(along, 1));
  geometry.setIndex(index);
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, vertexShader: VERTEX,
    fragmentShader: 'varying vec4 vColour; void main() { gl_FragColor = vec4(vColour.rgb, min(vColour.a, 1.)); \n#include <colorspace_fragment>\n }',
    uniforms: {
      time: { value: 0 }, blend: { value: 1 }, grow: { value: 0 }, sorted: { value: 0 }, twist: { value: 1 }, pluck: { value: 0 }, strength: { value: 1 },
      source: { value: 0 }, goal: { value: 0 }, pointer: { value: new THREE.Vector2(99, 99) },
      angles: { value: new Float32Array(5) }, radii: { value: new Float32Array(5) }, focus: { value: new Float32Array(5) }, slots: { value: new Float32Array(SORT_SLOTS) },
      inclines: { value: Array.from({ length: 5 }, () => new THREE.Vector2()) }, tints: { value: Array.from({ length: 5 }, () => new THREE.Color()) },
      plane: { value: new THREE.Matrix3() }, sourcePose: { value: new THREE.Matrix3() }, goalPose: { value: new THREE.Matrix3() },
    },
  });
  const lines = new THREE.LineSegments(geometry, material);
  lines.frustumCulled = false;
  lines.renderOrder = -1;
  return lines;
}
