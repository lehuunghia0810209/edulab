import * as THREE from 'three';
import { PLANET_ORDER, PLANETS, PLANET_SCENE } from '../data/planets.js';
import { createPlanetModel } from './planet-assets.js';
import { PLANET_QUALITY, createPlanetQualityController } from './planet-quality.js';
import { onPixelRatioChange } from '../utils/helpers.js';

// Fixed seed: the sky must match the poster and stay put between frames.
function createStars() {
  let seed = 11;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const positions = [], colours = [];
  for (let i = 0; i < 1100; i++) {
    positions.push((random() - .5) * 90, (random() - .5) * 46, -45);
    const brightness = .1 + random() ** 7 * 1.3, warmth = random() * .3;
    colours.push(brightness * (.8 + warmth), brightness * .92, brightness * (1.1 - warmth));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, depthWrite: false, depthTest: false }));
}

export function mountPlanetScene(hero, { definitions = PLANETS, configuration = PLANET_SCENE, createModel = createPlanetModel, onStateChange = () => {}, onAssetError = () => {} } = {}) {
  const environment = () => ({ width: hero.clientWidth, saveData: navigator.connection?.saveData, memory: navigator.deviceMemory, cores: navigator.hardwareConcurrency });
  const quality = createPlanetQualityController(environment());
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  const canvas = renderer.domElement;
  canvas.className = 'planet-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  // On the scene, not the renderer: a restored context resets the renderer's clear colour.
  scene.background = new THREE.Color('#02060f');
  const { camera: cameraSettings, lights } = configuration;
  // One sun for every body: shaders share this vector, so moving it moves the light on all of them at once.
  const noon = new THREE.Vector3(...lights.keyPosition).normalize(), night = new THREE.Vector3(...lights.nightPosition).normalize(), sun = noon.clone();
  const parallax = new THREE.Vector2();
  let dawn = 1, spin = 0;
  const camera = new THREE.PerspectiveCamera(cameraSettings.fov, 1, cameraSettings.near, cameraSettings.far);
  camera.position.z = cameraSettings.distance;
  scene.add(new THREE.AmbientLight(0xffffff, lights.ambient));
  const key = new THREE.DirectionalLight(0xffffff, lights.key);
  key.position.set(...lights.keyPosition);
  scene.add(key);
  const stars = createStars();
  stars.visible = PLANET_QUALITY[quality.tier].atmosphere;
  stars.renderOrder = -1;
  scene.add(stars);
  const events = new AbortController();
  let disposed = false, lost = false, visible = true, canAnimate = false;
  let frame = 0, previousTime = 0, due = 0, draws = 0, selected = 'earth', outgoing = null, tier = quality.tier;
  let ready = false;
  const models = new Map();
  const targets = new Map();
  const poses = new Map();

  function state() {
    return {
      selected, quality: tier, contextLost: lost, ready, running: !!frame, draws,
      pixelRatio: renderer.getPixelRatio(),
      bodies: Object.fromEntries([...models].map(([id, model]) => [id, {
        rotation: model.rotor.rotation.y, axialTilt: definitions[id].axialTilt,
        assetState: model.assetState, position: model.object.position.toArray(), scale: model.object.scale.x,
      }])),
      resources: { ...renderer.info.memory }, drawCalls: renderer.info.render.calls,
    };
  }
  function publish() { onStateChange(state()); }
  // Compile off the main thread and upload one map per task, so new planets never stall a frame.
  async function prepare(material, textures) {
    if (disposed || lost) return;
    const sample = new THREE.Mesh(new THREE.PlaneGeometry(), material);
    try {
      await renderer.compileAsync(sample, camera, scene);
      for (const texture of textures) {
        if (disposed || lost) return;
        renderer.initTexture(texture);
        await new Promise(resolve => setTimeout(resolve));
      }
    } finally { sample.geometry.dispose(); }
  }
  function draw() {
    if (disposed || lost || !visible) return;
    renderer.render(scene, camera);
    draws++;
    // The poster stays up until the featured planet has its maps (or has fallen back), so no untextured sphere flashes.
    if (!ready && models.get(selected)?.assetState !== 'loading') { ready = true; publish(); }
  }
  // Moving a planet along its own view ray while scaling it keeps the picture identical but settles the depth order,
  // so crossing planets pass in front of or behind each other instead of cutting through: outgoing, selected, then the third.
  function place() {
    const reach = id => {
      const pose = poses.get(id), radius = pose.scale * (definitions[id].atmosphere?.scale ?? 1), distance = camera.position.z - pose.position.z;
      return { near: distance - radius, far: distance + radius };
    };
    const front = reach(selected);
    for (const [id, pose] of poses) {
      const own = reach(id);
      const depth = id === selected ? 1 : id === outgoing ? Math.min(1, front.near / own.far) * .98 : Math.max(1, front.far / own.near) * 1.02;
      models.get(id).object.position.copy(pose.position).sub(camera.position).multiplyScalar(depth).add(camera.position);
      models.get(id).object.scale.setScalar(pose.scale * depth);
    }
  }
  // A chosen planet arrives by night, rolling in, and the sun comes round its limb.
  function light(dt) {
    dawn = Math.min(1, dawn + dt / configuration.dawnSeconds);
    const k = 1 - (1 - dawn) ** 3;
    sun.lerpVectors(night, noon, k).normalize();
    key.position.copy(sun).multiplyScalar(10);
    spin *= Math.exp(-1.7 * dt);
    const follow = 1 - Math.exp(-2.6 * dt);
    camera.position.x += (parallax.x - camera.position.x) * follow;
    camera.position.y += (parallax.y - camera.position.y) * follow;
    camera.lookAt(0, 0, 0);
  }
  function rest() {
    dawn = 1; spin = 0;
    parallax.set(0, 0);
    camera.position.x = camera.position.y = 0;
    light(0);
  }
  function snapLayout() {
    for (const [id, target] of targets) {
      poses.set(id, { position: target.position.clone(), scale: target.scale, velocity: new THREE.Vector4() });
    }
    place();
  }
  function applyQuality(next) {
    if (next === tier) return;
    tier = next;
    models.forEach(model => model.setQuality(PLANET_QUALITY[tier]));
    stars.visible = PLANET_QUALITY[tier].atmosphere;
    const dpr = Math.min(devicePixelRatio || 1, PLANET_QUALITY[tier].dpr);
    if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr);
    publish();
  }
  function tick(now) {
    frame = 0;
    if (disposed || lost || !visible || !canAnimate) return;
    const elapsed = previousTime ? (now - previousTime) / 1000 : 0;
    const interval = 1000 / configuration.maxFPS;
    // Pacing by due time holds the cap on 75, 90 and 144 Hz screens; waiting a full interval from the last frame would halve their rate.
    if (poses.size && now >= due - 2) {
      due = Math.max(due, now - interval) + interval;
      previousTime = now;
      const dt = elapsed;
      if (elapsed) applyQuality(quality.sample(elapsed * 1000));
      light(dt);
      for (const [id, model] of models) {
        model.rotor.rotation.y = (model.rotor.rotation.y + (definitions[id].angularVelocity + (id === selected ? spin : 0)) * dt) % (Math.PI * 2);
        const target = targets.get(id);
        model.advance?.(dt);
        // Critically damped spring: eases in and out, keeps its velocity through rapid switching, never overshoots.
        const rate = configuration.transitionRate, decay = Math.exp(-rate * dt), pose = poses.get(id), { position, velocity } = pose;
        const spring = (value, goal, axis) => {
          const offset = value - goal, drive = velocity[axis] + rate * offset;
          velocity[axis] = (velocity[axis] - rate * drive * dt) * decay;
          return goal + (offset + drive * dt) * decay;
        };
        position.set(spring(position.x, target.position.x, 'x'), spring(position.y, target.position.y, 'y'), spring(position.z, target.position.z, 'z'));
        pose.scale = spring(pose.scale, target.scale, 'w');
      }
      place();
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame = previousTime = due = 0;
    quality.resetSamples();
    if (!canAnimate) { rest(); snapLayout(); }
    if (disposed || lost || !visible) { publish(); return; }
    draw();
    if (canAnimate) frame = requestAnimationFrame(tick);
    publish();
  }
  function layout() {
    const width = hero.clientWidth, height = hero.clientHeight;
    if (!width || !height || disposed) return;
    applyQuality(quality.constrain(environment()));
    const dpr = Math.min(devicePixelRatio || 1, PLANET_QUALITY[tier].dpr);
    if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr);
    const resized = canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr);
    if (resized) renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const worldHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const worldWidth = worldHeight * camera.aspect;
    // The horizon stays clear of the copy above it; portrait screens also clear the side labels and use a tighter radius to keep the curvature visible.
    const portrait = camera.aspect < 1;
    const bottom = selector => Math.max(...[...hero.querySelectorAll(selector)].map(element => {
      let y = element.offsetHeight;
      for (; element && element !== hero; element = element.offsetParent) y += element.offsetTop;
      return y;
    }));
    const horizon = Math.min(height * .82, Math.max(height * (portrait ? .69 : .55), bottom('.planet-lede') + 24, portrait ? bottom('.planet-side-label') + 16 : 0));
    const radius = portrait ? worldWidth * .92 : Math.max(worldWidth * .48, worldHeight * .7);
    // Exact perspective: the view ray through the horizon line is tangent to the sphere.
    const slope = worldHeight * (.5 - horizon / height) / camera.position.z;
    targets.set(selected, { position: new THREE.Vector3(0, (camera.position.z + radius * .7) * slope - radius * Math.hypot(1, slope), -radius * .7), scale: radius });
    const heroRect = hero.getBoundingClientRect();
    hero.querySelectorAll('.planet-side').forEach(button => {
      const rect = button.getBoundingClientRect();
      const z = 2, perspective = (camera.position.z - z) / camera.position.z;
      targets.set(button.dataset.planet, {
        position: new THREE.Vector3(((rect.x + rect.width / 2 - heroRect.x) / width - .5) * worldWidth * perspective,
          (.5 - (rect.y + rect.height / 2 - heroRect.y) / height) * worldHeight * perspective, z),
        scale: button.offsetWidth / width * worldWidth * perspective * .49,
      });
    });
    // Copy that rewraps while planets travel only moves the targets; the spring carries on.
    if (resized || !poses.size || !canAnimate) snapLayout();
    else place();
    draw();
  }
  try {
    for (const id of PLANET_ORDER) {
      const model = createModel({ definition: definitions[id], quality: PLANET_QUALITY[tier], configuration: { ...configuration, sun }, prepare, onInvalidate: draw, onAssetError });
      models.set(id, model);
      scene.add(model.object);
    }
    hero.querySelector('.planet-sky').append(canvas);
    layout();
  } catch (error) {
    models.forEach(model => model.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    throw error;
  }
  const observer = new ResizeObserver(layout);
  observer.observe(hero);
  observer.observe(hero.querySelector('.planet-hero-content'));
  document.fonts?.ready.then(layout);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    ready = false;
    sync();
  }, { signal: events.signal });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    layout();
    sync();
  }, { signal: events.signal });
  const themeObserver = new MutationObserver(draw);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  hero.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !canAnimate) return;
    const { left, top, width, height } = hero.getBoundingClientRect();
    parallax.set((event.clientX - left) / width - .5, .5 - (event.clientY - top) / height).multiplyScalar(configuration.parallax);
  }, { passive: true, signal: events.signal });
  hero.addEventListener('pointerleave', () => parallax.set(0, 0), { signal: events.signal });
  window.addEventListener('resize', layout, { passive: true, signal: events.signal });
  onPixelRatioChange(layout, events.signal);
  return {
    select(id) {
      if (!models.has(id) || disposed) return;
      if (id !== selected) { outgoing = selected; if (canAnimate) { dawn = 0; spin = .75; } }
      selected = id;
      models.forEach((model, key) => model.setFeatured?.(key === id));
      layout();
      publish();
    },
    setState(next) {
      if (disposed) return;
      visible = next.visible;
      canAnimate = next.canAnimate;
      sync();
    },
    getState: state,
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);
      frame = 0;
      events.abort();
      observer.disconnect();
      themeObserver.disconnect();
      models.forEach(model => model.dispose());
      stars.geometry.dispose();
      stars.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
