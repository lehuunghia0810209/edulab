import { getMotionState } from './motion-controller.js';
import { PLANET_ORDER, PLANETS } from '../data/planets.js';

const instances = new WeakMap();

export function getPlanetHeroState(hero = document.querySelector('.planet-hero')) {
  return instances.get(hero)?.getState() || null;
}

export function initPlanetHero() {
  const hero = document.querySelector('.planet-hero');
  if (!hero) return () => {};
  instances.get(hero)?.dispose();
  const events = new AbortController();
  const title = document.getElementById('planet-title-text');
  const lede = document.getElementById('planet-lede');
  const buttons = [...hero.querySelectorAll('.planet-side')];
  const posters = [...hero.querySelectorAll('.planet-poster')];
  const probes = new Map();
  const labels = { left: document.getElementById('planet-left-label'), right: document.getElementById('planet-right-label') };
  // Measured at once: waiting for the observer's first report delays the Hero on slow networks.
  let featured = null, visible = hero.getBoundingClientRect().bottom > 0, disposed = false, loading = false, failed = false, scene = null;

  function renderState(state) {
    const ready = state.ready && !state.contextLost;
    hero.classList.toggle('has-planet-webgl', ready);
    hero.dataset.planetRenderer = ready ? 'webgl' : 'fallback';
    hero.dataset.planetQuality = state.quality;
    buttons.forEach(button => button.classList.toggle('has-fallback', !ready));
  }
  async function loadScene() {
    if (scene || loading || failed || disposed || !visible || document.hidden || !window.WebGLRenderingContext) return;
    loading = true;
    try {
      const { mountPlanetScene } = await import('../three/planet-scene.js');
      // The page may have moved on (a link to a lower section, a hidden tab) while the module loaded.
      if (disposed || !visible || document.hidden) return;
      scene = mountPlanetScene(hero, { onStateChange: renderState, onAssetError: error => console.warn('Planet texture unavailable; using the baseline 3D material.', error) });
      scene.select(featured);
      sync();
    } catch (error) {
      failed = true;
      hero.dataset.planetRenderer = 'fallback';
      console.warn('WebGL Hero không khởi tạo được; đang dùng poster cục bộ.', error);
    } finally { loading = false; }
  }
  function sync() {
    if (disposed) return;
    scene?.setState({ visible: visible && !document.hidden, canAnimate: getMotionState().canAnimate });
    if (!getMotionState().canAnimate) [title, lede, ...Object.values(labels)].forEach(element => element.getAnimations().forEach(animation => animation.cancel()));
  }
  function revealText() {
    if (!getMotionState().canAnimate) return;
    for (const element of [title, lede]) {
      element.getAnimations().forEach(animation => animation.cancel());
      element.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: element === title ? 620 : 480, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
    // The side names wait until the planets have passed over their places.
    for (const element of Object.values(labels)) {
      element.getAnimations().forEach(animation => animation.cancel());
      element.animate([{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: 1 }], 1700);
    }
  }
  function show(planet) {
    if (!PLANETS[planet] || featured === planet) return;
    const switching = featured !== null;
    featured = planet;
    hero.dataset.featured = planet;
    title.textContent = PLANETS[planet].title;
    lede.textContent = PLANETS[planet].lede;
    const remaining = PLANET_ORDER.filter(id => id !== planet);
    buttons.forEach((button, index) => {
      button.dataset.planet = remaining[index];
      button.setAttribute('aria-label', `Khám phá ${PLANETS[remaining[index]].name} (${PLANETS[remaining[index]].title})`);
      labels[button.dataset.slot].textContent = PLANETS[remaining[index]].title;
    });
    for (const poster of posters) {
      const active = poster.dataset.planet === planet;
      poster.classList.toggle('is-active', active);
      if (active && !probes.has(planet)) {
        const probe = new Image();
        probes.set(planet, probe);
        poster.style.backgroundImage = `url("${poster.dataset.poster}")`;
        probe.onerror = () => {
          if (disposed) return;
          poster.classList.add('is-broken');
          if (featured === planet) hero.classList.add('has-poster-fallback');
        };
        probe.onload = () => {
          if (disposed) return;
          poster.classList.remove('is-broken');
          if (featured === planet) hero.classList.remove('has-poster-fallback');
        };
        probe.src = poster.dataset.poster;
      }
    }
    hero.classList.toggle('has-poster-fallback', posters.some(poster => poster.dataset.planet === planet && poster.classList.contains('is-broken')));
    scene?.select(planet);
    if (switching) revealText();
  }

  hero.dataset.planetRenderer = 'fallback';
  buttons.forEach(button => {
    button.classList.add('has-fallback');
    button.addEventListener('click', () => show(button.dataset.planet), { signal: events.signal });
  });
  document.addEventListener('visibilitychange', () => { sync(); loadScene(); }, { signal: events.signal });
  document.addEventListener('edulab:motion-change', () => { sync(); loadScene(); }, { signal: events.signal });
  const observer = new IntersectionObserver(entries => { visible = entries.at(-1).isIntersecting; sync(); loadScene(); }, { threshold: .05 });
  observer.observe(hero);
  const instance = {
    getState: () => scene?.getState() || { selected: featured, ready: false, running: false },
    dispose() {
      if (disposed) return;
      disposed = true;
      events.abort();
      observer.disconnect();
      probes.forEach(probe => { probe.onerror = probe.onload = null; });
      scene?.dispose();
      hero.classList.remove('has-planet-webgl');
      hero.dataset.planetRenderer = 'fallback';
      buttons.forEach(button => button.classList.add('has-fallback'));
      if (instances.get(hero) === instance) instances.delete(hero);
    },
  };
  instances.set(hero, instance);
  show('earth');
  loadScene();
  return instance.dispose;
}
