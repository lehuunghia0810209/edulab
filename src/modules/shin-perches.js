import { SHIN_PERCHES } from '../data/shin.js';
import { stringOffset } from './section-strings.js';

const CONTROLS = 'a, button, input, label, summary, [role="button"]';
const SIZES = [.86, .74, .62, .55]; // Shin is a little smaller on the page than in the air, and smaller still where headroom is tight.
const TOP = 90;

const clamp = (value, low, high) => Math.min(Math.max(value, low), Math.max(low, high));

/** Everything on screen that must stay readable or clickable: every inked line of text, and whole controls. */
function readObstacles() {
  const boxes = [], range = document.createRange(), seen = box => box.width && box.bottom > 0 && box.top < innerHeight;
  const add = (element, control, { left, right, top, bottom }) => boxes.push({ element, control, left, right, top, bottom });
  const shown = element => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  for (const element of document.querySelectorAll(CONTROLS)) { const box = element.getBoundingClientRect(); if (seen(box) && shown(element)) add(element, true, box); }
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = texts.nextNode(); node; node = texts.nextNode()) {
    const element = node.parentElement;
    if (!node.data.trim() || element.closest('script, style, .shin') || !seen(element.getBoundingClientRect()) || !shown(element)) continue;
    range.selectNodeContents(node);
    for (const line of range.getClientRects()) add(element, false, line);
  }
  // The Galaxy draws its Lab names on canvas, just under each point of light.
  const galaxy = document.querySelector('.nexus-viewport.has-webgl')?.getBoundingClientRect();
  if (galaxy && seen(galaxy)) for (const node of document.querySelectorAll('.nexus-node[data-canvas-point]')) {
    const [px, py] = node.dataset.canvasPoint.split(',').map(Number), x = galaxy.left + px * galaxy.width, y = galaxy.top + py * galaxy.height;
    add(node, false, { left: x - 38, right: x + 38, top: y - 10, bottom: y + 36 });
  }
  return boxes;
}

/** How far a point of the top edge sits below the top of the element's box when the element is tilted in 3D. */
function lean(element) {
  const { transform, transformOrigin } = getComputedStyle(element);
  if (transform === 'none') return () => 0;
  const matrix = new DOMMatrix(transform), [ox, oy] = transformOrigin.split(' ').map(parseFloat), w = element.offsetWidth, h = element.offsetHeight;
  const y = (px, py) => { const point = matrix.transformPoint(new DOMPoint(px - ox, py - oy)); return point.y / point.w; };
  const top = Math.min(y(0, 0), y(w, 0), y(0, h), y(w, h));
  return at => y(at * w, 0) - top;
}

/** One place to land. `at(u)` answers in viewport px; boxes are cached in page px, so scrolling costs no layout. */
function edgePerch(element, { poses, inset = 54 }) {
  let left = 0, top = 0, width = 0, drop = () => 0;
  const perch = {
    element, poses,
    measure() { const box = element.getBoundingClientRect(); left = box.left + scrollX; top = box.top + scrollY; width = box.width; drop = lean(element); },
    at: u => ({ x: left - scrollX + u * width, y: top - scrollY + drop(u) + stringOffset(element, u) }),
    move: (u, px) => width < inset * 2 ? .5 : clamp(u + px / width, inset / width, 1 - inset / width),
    spots: () => width < inset * 2 ? [.5] : [inset / width, .3, .5, .7, 1 - inset / width],
    alive: () => element.isConnected && width > 0,
  };
  perch.measure();
  return perch;
}
export function createPerches() {
  const known = new Map();
  function around(element) {
    const definition = SHIN_PERCHES.find(item => element.matches(item.selector));
    if (!definition) return null;
    if (!known.has(element)) known.set(element, edgePerch(element, definition));
    const perch = known.get(element);
    perch.measure();
    return perch;
  }
  /** The largest Shin that fits above this spot without covering text, a control or the pointer; 0 when none does. */
  function room(perch, u, obstacles, pointer) {
    const { x, y } = perch.at(u);
    return SIZES.find(size => {
      const box = { left: x - 44 * size, right: x + 56 * size, top: y - (perch.poses.includes('stand') ? 118 : 106) * size, bottom: y - 3 };
      if (box.left < 10 || box.right > innerWidth - 22 || box.top < TOP || y > innerHeight - 14) return false;
      if (pointer && pointer.x > box.left - 16 && pointer.x < box.right + 16 && pointer.y > box.top - 16 && pointer.y < box.bottom + 6) return false;
      return !obstacles.some(o => o.left < box.right && o.right > box.left && o.top < box.bottom && o.bottom > box.top);
    }) || 0;
  }
  return {
    obstacles: readObstacles,
    room: (perch, u, pointer) => room(perch, u, readObstacles(), pointer),
    /** Free spots on screen now: everywhere, on and inside one element, or within `reach` px of a box. */
    find({ element, near, reach = 300, pose, pointer } = {}) {
      const obstacles = readObstacles(), found = [];
      const elements = SHIN_PERCHES.flatMap(item => [...document.querySelectorAll(item.selector)]).filter(item => !element || element.contains(item));
      for (const candidate of elements) {
        const box = candidate.getBoundingClientRect();
        if (!box.width || box.top > innerHeight || box.bottom < TOP) continue;
        const perch = around(candidate);
        if (!perch?.alive() || (pose && !perch.poses.includes(pose))) continue;
        for (const u of perch.spots()) { const size = room(perch, u, obstacles, pointer); const at = perch.at(u); if (size && (!near || Math.hypot(at.x - clamp(at.x, near.left, near.right), at.y - clamp(at.y, near.top, near.bottom)) < reach)) found.push({ perch, u, size, ...at }); }
      }
      return found;
    },
  };
}
