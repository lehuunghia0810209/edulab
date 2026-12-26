import * as THREE from 'three';

import { getMotionState } from '../modules/motion-controller.js';
import { onPixelRatioChange } from '../utils/helpers.js';
import { sortProgress } from '../data/artwork.js';
import { createStrandField } from './strand-field.js';

const PALETTES = {
  dark: { labs: [0x7edbe2, 0x9fbff4, 0xe4cd98, 0x88cbb6, 0xb5a8de], line: 0x8fb4bd, core: 0x8bdbd4, strength: .62, text: '#edf2ed', halo: '#081922' },
  light: { labs: [0x1f8a93, 0x3d64b0, 0x9a7a2c, 0x2f8a6c, 0x6b58b0], line: 0x4f7178, core: 0x176e70, strength: .8, text: '#173b43', halo: '#e8eee6' },
};
const RADII = [2.05, 2.45, 2.85, 3.25, 3.65];
// Each stream leans its own way, so the five weave over and under one another instead of lying on one plate.
const INCLINES = [[.2, .4], [.15, 2.1], [.17, 4.0], [.11, 5.4], [.07, 1.2]];
const BOUNDARY = 4.15;
const TILT = -.9;
const WOVEN_RADIUS = 3.75;
const SPIN = .07;
// A name hangs clear of the rings around its Lab at every size of the scene.
const LABEL_GAP = .33, LABEL_GAP_PX = 10, LABEL_HEIGHT_PX = 32;
const GENESIS = 2.8, WEAVE = 2.4;
// Left alone, the Galaxy shows what it can do: it waits, weaves all five structures in turn, then rests.
const TOUR = { wait: 9, hold: 8, rest: 14 };
// Pitch, yaw, yaw drift and roll of each structure; the drift keeps the depth readable.
const POSES = [[-1.02, .6, .16, 0], [-.66, .12, .03, 0], [-1.2, 0, .1, 0], [.12, 0, 0, .42], [.1, .1, .22, 0]];

const circle = (radius, segments = 192) => Array.from({ length: segments }, (_, i) => {
  const angle = i / segments * Math.PI * 2;
  return new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
});
const ticks = (inner, outer, count, major, majorOuter) => {
  const points = [];
  for (let i = 0; i < count; i++) {
    const angle = i / count * Math.PI * 2, end = i % major === 0 ? majorOuter : outer;
    points.push(new THREE.Vector3(Math.cos(angle) * inner, Math.sin(angle) * inner, 0), new THREE.Vector3(Math.cos(angle) * end, Math.sin(angle) * end, 0));
  }
  return new THREE.BufferGeometry().setFromPoints(points);
};
const line = (opacity, dashed) => dashed
  ? new THREE.LineDashedMaterial({ transparent: true, opacity, dashSize: .07, gapSize: .11, depthWrite: false })
  : new THREE.LineBasicMaterial({ transparent: true, opacity, depthWrite: false });
const ring = (inner, outer, opacity) => new THREE.Mesh(new THREE.RingGeometry(inner, outer, 72), new THREE.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));

export function mountNexusScene(viewport, labs, onSelect, onForm = () => {}) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  const pixelRatio = () => Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pixelRatio());
  renderer.domElement.className = 'nexus-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  viewport.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  // Orthographic projection keeps every tilted orbit concentric with the core; perspective would push the ellipse centres below the logo.
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 50);
  camera.position.set(0, 0, 20);
  scene.add(new THREE.AmbientLight(0xffffff, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(-4, 6, 9);
  scene.add(key);

  const plane = new THREE.Group();
  plane.rotation.x = TILT;
  const markers = new THREE.Group();
  const core = new THREE.Group();
  const world = new THREE.Group();
  world.add(plane, markers, core);
  scene.add(world);
  const themed = [];

  const boundary = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(circle(BOUNDARY, 240)), line(.26, true));
  boundary.computeLineDistances();
  boundary.renderOrder = -1;
  const scale = new THREE.LineSegments(ticks(BOUNDARY - .07, BOUNDARY - .02, 120, 10, BOUNDARY + .06), line(.3));
  scale.renderOrder = -1;
  plane.add(boundary, scale);
  themed.push([boundary, 'line'], [scale, 'line']);
  const field = createStrandField(viewport.clientWidth < 520 ? 110 : 170), uniforms = field.material.uniforms;
  uniforms.radii.value.set(RADII);
  INCLINES.forEach((pair, i) => uniforms.inclines.value[i].fromArray(pair));
  world.add(field);

  const coreRing = ring(.69, .702, .6);
  const coreTicks = new THREE.LineSegments(ticks(.76, .79, 72, 6, .82), line(.5));
  const coreDash = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(circle(.93, 128)), line(.42, true));
  coreDash.computeLineDistances();
  core.add(coreRing, coreTicks, coreDash);
  themed.push([coreRing, 'core'], [coreTicks, 'core'], [coreDash, 'core']);

  const sphere = new THREE.SphereGeometry(.155, 40, 26);
  const textures = [];
  const nodes = labs.map((lab, index) => {
    const radius = RADII[index];
    const node = new THREE.Mesh(sphere, new THREE.MeshStandardMaterial({ metalness: .35, roughness: .32, transparent: true }));
    node.userData.labId = lab.id;
    const glow = new THREE.Mesh(new THREE.CircleGeometry(.24, 48), new THREE.MeshBasicMaterial({ transparent: true, opacity: .14, depthWrite: false }));
    glow.position.z = -.02;
    const halo = ring(.235, .246, .7);
    const outer = ring(.325, .331, .25);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    node.add(glow, halo, outer, hit);

    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 80;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    textures.push(texture);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, depthTest: false, opacity: 0 }));
    // Names lie over every strand and orbit but never over a Lab.
    label.renderOrder = -.5;

    markers.add(node, label);
    themed.push([node, index], [glow, index], [halo, index], [outer, index]);
    return { lab, index, radius, node, label, canvas, texture, button: viewport.querySelector(`[data-lab="${lab.id}"]`) };
  });

  function drawLabel(item, palette) {
    const context = item.canvas.getContext('2d');
    context.clearRect(0, 0, item.canvas.width, item.canvas.height);
    context.font = '600 34px "Be Vietnam Pro", system-ui, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    // Strands and orbits fade out into a soft patch of the page colour, so nothing ever runs through the letters.
    const reach = context.measureText(item.lab.name).width / 2 - 8;
    context.strokeStyle = context.shadowColor = palette.halo;
    context.shadowBlur = 14;
    context.lineWidth = 44;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(item.canvas.width / 2 - reach, item.canvas.height / 2);
    context.lineTo(item.canvas.width / 2 + reach, item.canvas.height / 2);
    context.stroke();
    context.shadowBlur = 0;
    context.fillStyle = palette.text;
    context.fillText(item.lab.name, item.canvas.width / 2, item.canvas.height / 2);
    item.texture.needsUpdate = true;
  }
  function applyTheme() {
    if (disposed) return;
    const palette = PALETTES[document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'];
    for (const [object, key] of themed) object.material.color.setHex(typeof key === 'number' ? palette.labs[key] : palette[key]);
    palette.labs.forEach((colour, i) => uniforms.tints.value[i].setHex(colour));
    uniforms.strength.value = palette.strength;
    nodes.forEach(item => {
      item.node.material.emissive.setHex(palette.labs[item.index]).multiplyScalar(.18);
      drawLabel(item, palette);
    });
    draw();
  }

  const events = new AbortController();
  let selected = null, hovered = null, visible = false, disposed = false, frame = 0, last = 0, elapsed = 0, turn = 0, pixelsPerUnit = 100;
  let form = 0, idle = 0, woven = 0, born = 0, met = false, inside = false, touch = 0, began = 0;
  const pose = new THREE.Matrix4(), poseEuler = new THREE.Euler();
  const pointer = new THREE.Vector2(), tiltTarget = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  const projected = new THREE.Vector3(), lastSpot = new THREE.Vector3();
  const canMove = () => getMotionState().canAnimate;
  const place = (item, angle, spread) => {
    const radius = THREE.MathUtils.lerp(item.radius, WOVEN_RADIUS, spread), [lean, phase] = INCLINES[item.index];
    return item.node.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, radius * lean * (1 - spread) * Math.sin(angle + phase)).applyEuler(plane.rotation);
  };
  function setPose(target, kind) {
    if (!kind) return;
    const [pitch, yaw, drift, roll] = POSES[kind - 1];
    // Structures stand on their own z axis: spin about it first, then lean the whole towards the viewer.
    if (kind === 5) poseEuler.set(pitch + plane.rotation.x - TILT, yaw + Math.sin(elapsed * drift * 2) * .38 + plane.rotation.y, 0);
    else if (kind === 4) poseEuler.set(pitch, plane.rotation.y * 2, roll + Math.sin(elapsed * .3) * .06);
    else poseEuler.set(pitch + (plane.rotation.x - TILT) * 2, plane.rotation.y * 2, yaw + elapsed * drift);
    target.setFromMatrix4(pose.makeRotationFromEuler(poseEuler));
  }
  // The tour only runs while nobody has chosen or is pointing at a Lab.
  function wanted(dt) {
    const chosen = nodes.findIndex(item => item.lab.id === selected);
    if (chosen >= 0) { idle = 0; return chosen + 1; }
    if (hovered || !canMove() || born < 1) { idle = 0; return 0; }
    idle += dt;
    const step = Math.floor((idle - TOUR.wait) / TOUR.hold);
    if (step >= nodes.length) { idle = TOUR.wait - TOUR.rest; return 0; }
    return Math.max(0, step + 1);
  }
  function weave(dt) {
    const next = wanted(dt), moving = uniforms.blend.value < 1;
    if (!canMove()) { form = next; uniforms.source.value = uniforms.goal.value = next; uniforms.blend.value = born = 1; }
    else {
      met ||= next > 0;
      if (met) born = Math.min(1, born + dt / GENESIS);
      // A change of mind mid-way first finishes the current weave at speed, so strands never jump.
      if (moving) uniforms.blend.value = Math.min(1, uniforms.blend.value + dt / WEAVE * (next === form ? 1 : 3.5));
      else if (next !== form) { uniforms.source.value = form; uniforms.goal.value = form = next; uniforms.blend.value = 0; if (form) began = elapsed + WEAVE * .75; }
    }
    uniforms.grow.value = born;
    const target = uniforms.goal.value ? 1 : 0;
    woven = canMove() ? THREE.MathUtils.damp(woven, target, 2.6, dt) : target;
    // From one structure to the next, the note changes as the old one is drawn into the cord.
    const shown = form && uniforms.blend.value < .25 && uniforms.source.value || form;
    if (viewport.dataset.form !== String(shown)) {
      viewport.dataset.form = shown;
      onForm(shown ? nodes[shown - 1].lab.id : null);
    }
  }

  function draw(dt = 0) {
    if (disposed) return;
    weave(dt);
    plane.rotation.x = THREE.MathUtils.damp(plane.rotation.x, TILT + tiltTarget.y, 4, dt || 1);
    plane.rotation.y = THREE.MathUtils.damp(plane.rotation.y, tiltTarget.x, 4, dt || 1);
    world.updateMatrixWorld();
    // Kepler's order without his numbers: inner Labs drift a little ahead of outer ones, but never lap them.
    const offset = index => -1.1 + index * Math.PI * 2 / 5 + Math.sin(elapsed * (.19 + index * .037) + index * 1.7) * .12 * (1 - woven);
    const chosen = form - 1;
    if (chosen < 0) turn += SPIN * dt;
    else {
      // The system turns the chosen Lab to the front by the shorter way round and holds it there.
      const remaining = -Math.PI / 2 - offset(chosen) - turn;
      turn += Math.atan2(Math.sin(remaining), Math.cos(remaining)) * (canMove() ? 1 - Math.exp(-2.4 * dt) : 1);
    }
    nodes.forEach(item => {
      const { lab, index, node, label, button } = item;
      // Around a structure the other four step aside to the left and right of it.
      const free = offset(index) + turn, ahead = free + Math.PI / 2, angle = free + woven * (.233 * Math.sin(ahead * 2) - .365 * Math.sin(ahead)), open = 1 - (1 - THREE.MathUtils.clamp(born * 1.5 - index * .08, 0, 1)) ** 3;
      uniforms.angles.value[index] = angle;
      place(item, angle - (1 - open) * 5, woven).multiplyScalar(open);
      const active = chosen === index;
      uniforms.focus.value[index] = THREE.MathUtils.damp(uniforms.focus.value[index], hovered === lab.id ? 1 : 0, 6, dt || 1);
      const scale = (active ? 1.05 : hovered === lab.id ? 1.25 : 1 - woven * .3) * (1 + node.position.z * .09) * Math.max(open, .001);
      node.scale.setScalar(dt ? THREE.MathUtils.damp(node.scale.x, scale, 6, dt) : scale);
      label.material.opacity = THREE.MathUtils.smoothstep(open, .95, 1);
      label.position.copy(node.position).y -= LABEL_GAP * node.scale.x + LABEL_GAP_PX / pixelsPerUnit;
      const labelHeight = LABEL_HEIGHT_PX / pixelsPerUnit;
      label.scale.set(labelHeight * 4, labelHeight, 1);
      projected.copy(node.position).applyMatrix4(world.matrixWorld).project(camera);
      button?.setAttribute('data-canvas-point', `${((projected.x + 1) / 2).toFixed(4)},${((1 - projected.y) / 2).toFixed(4)}`);
    });
    uniforms.time.value = elapsed;
    // A structure on its way out keeps the state it had. The sort runs once, at 3.2 times the pace of the ITLab card, and then stays sorted.
    const since = Math.max(0, elapsed - began), goal = uniforms.goal.value;
    if (!canMove()) { uniforms.sorted.value = 4; uniforms.twist.value = 1.1; }
    else if (goal === 5) uniforms.sorted.value = sortProgress(.8 + since * 3.2);
    else if (goal === 3) uniforms.twist.value = 1.1 - .98 * (.5 + .5 * Math.cos(since * .75));
    uniforms.pluck.value = canMove() ? THREE.MathUtils.damp(uniforms.pluck.value, touch, touch > uniforms.pluck.value ? 9 : 2.2, dt) : 0;
    touch = Math.max(0, touch - dt * 1.6);
    uniforms.plane.value.setFromMatrix4(pose.makeRotationFromEuler(plane.rotation));
    setPose(uniforms.sourcePose.value, uniforms.source.value);
    setPose(uniforms.goalPose.value, uniforms.goal.value);
    boundary.rotation.z = elapsed * .012;
    core.scale.setScalar(Math.max(.001, (1 - Math.min(1, woven * 2.5)) * Math.min(1, born * 3)));
    coreTicks.rotation.z = -elapsed * .05;
    coreDash.rotation.z = elapsed * .08;
    renderer.render(scene, camera);
  }
  function tick(now) {
    frame = 0;
    if (disposed || !visible || document.hidden || !canMove()) return;
    const dt = Math.min((now - (last || now)) / 1000, .05);
    last = now;
    elapsed += dt;
    draw(dt);
    frame = requestAnimationFrame(tick);
  }
  function syncLoop() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    if (disposed) return;
    if (visible && !document.hidden && canMove()) frame = requestAnimationFrame(tick);
    else draw();
  }

  const onPlane = (radius, angle) => new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), TILT);
  const bounds = [];
  for (let i = 0; i < 96; i++) {
    const angle = i / 96 * Math.PI * 2;
    bounds.push(onPlane(BOUNDARY + .06, angle));
    const labelPoint = onPlane(WOVEN_RADIUS, angle);
    labelPoint.y -= .54;
    bounds.push(labelPoint);
  }
  // Fit the system into the area above the Lab buttons and anchor its exact centre there; the HTML badge uses the same point.
  const controls = viewport.querySelector('.galaxy-controls');
  function resize() {
    const width = viewport.clientWidth, height = viewport.clientHeight;
    if (!width || !height) return;
    const available = Math.max(80, height - (controls?.offsetHeight || 0) - 12);
    const fill = .92;
    const unit = Math.min(width / 2 * fill / Math.max(...bounds.map(point => Math.abs(point.x))), available / 2 * fill / Math.max(...bounds.map(point => Math.abs(point.y))));
    const centreY = available / 2;
    camera.left = -width / 2 / unit;
    camera.right = width / 2 / unit;
    camera.top = centreY / unit;
    camera.bottom = -(height - centreY) / unit;
    camera.updateProjectionMatrix();
    pixelsPerUnit = unit;
    nodes.forEach(item => { item.label.visible = width >= 520; });
    viewport.style.setProperty('--nexus-core-size', `${Math.round(Math.max(48, 1.24 * unit))}px`);
    viewport.style.setProperty('--nexus-core-y', `${centreY}px`);
    if (renderer.getPixelRatio() !== pixelRatio()) renderer.setPixelRatio(pixelRatio());
    renderer.setSize(width, height, false);
    draw();
  }
  function hit(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    let object = raycaster.intersectObjects(nodes.map(item => item.node), true)[0]?.object;
    while (object && !object.userData.labId) object = object.parent;
    return object?.userData.labId || null;
  }
  renderer.domElement.addEventListener('pointermove', event => {
    const before = hovered;
    hovered = hit(event);
    nodes.forEach(item => item.button?.classList.toggle('is-hinted', item.lab.id === hovered));
    renderer.domElement.style.cursor = hovered ? 'pointer' : '';
    const spot = projected.set(pointer.x, pointer.y, 0).unproject(camera);
    if (canMove()) { if (inside) touch = Math.min(1, touch + spot.distanceTo(lastSpot) * .9); inside = true; uniforms.pointer.value.set(spot.x, spot.y); lastSpot.copy(spot); }
    if (canMove() && event.pointerType === 'mouse') tiltTarget.set(pointer.x * .1, -pointer.y * .08);
    else if (!canMove() && hovered !== before) draw();
  }, { signal: events.signal });
  renderer.domElement.addEventListener('pointerleave', () => { hovered = null; inside = false; tiltTarget.set(0, 0); nodes.forEach(item => item.button?.classList.remove('is-hinted')); if (!canMove()) draw(); }, { signal: events.signal });
  renderer.domElement.addEventListener('click', event => { const id = hit(event); if (id) onSelect(id); }, { signal: events.signal });
  onPixelRatioChange(resize, events.signal);
  document.addEventListener('visibilitychange', syncLoop, { signal: events.signal });
  document.addEventListener('edulab:motion-change', syncLoop, { signal: events.signal });
  document.fonts?.ready.then(applyTheme);
  const themeObserver = new MutationObserver(applyTheme);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  // The opening waits until enough of the stage is on screen to be seen.
  const observer = new IntersectionObserver(entries => { visible = entries.at(-1).isIntersecting; met ||= entries.at(-1).intersectionRatio >= .35; syncLoop(); }, { threshold: [0, .35] });
  const resizeObserver = new ResizeObserver(resize);
  observer.observe(viewport);
  resizeObserver.observe(viewport);
  if (controls) resizeObserver.observe(controls);
  applyTheme();
  resize();
  return {
    select(id) { selected = id; if (!canMove()) draw(); },
    highlight(id) { hovered = id; if (!canMove()) draw(); },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      events.abort();
      observer.disconnect();
      resizeObserver.disconnect();
      themeObserver.disconnect();
      nodes.forEach(item => item.button?.classList.remove('is-hinted'));
      const geometries = new Set(), materials = new Set();
      scene.traverse(object => { if (object.geometry) geometries.add(object.geometry); if (object.material) materials.add(object.material); });
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
      textures.forEach(texture => texture.dispose());
      renderer.dispose();
      renderer.domElement.remove();
      delete viewport.dataset.form;
      viewport.style.removeProperty('--nexus-core-size');
      viewport.style.removeProperty('--nexus-core-y');
    },
  };
}
