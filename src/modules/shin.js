import { SHIN_ASSETS, SHIN_CONTEXTS, SHIN_CUES, SHIN_LINES, SHIN_SKITS, SHIN_PLANETS, SHIN_SECTIONS } from '../data/shin.js';
import { GRAVITY, leap, PACE } from '../utils/shin-physics.js';
import { getMotionState } from './motion-controller.js';
import { createPerches } from './shin-perches.js';

const STORAGE_KEY = 'edulab-shin'; // absent = on, 'quiet' = fewer lines, 'off' = hidden
const STAGE = 200, STAGE_COMPACT = 156; // CSS px of the square canvas; Shin fills about 60% of it
const HALF_WIDTH = 48, HALF_HEIGHT = 60;
const CONTROLS = 'a, button, input, label, summary, [role="button"]';
const HEADER = 84;
const SOLE = 61;   // px from Shin's centre to the soles when standing, at full size
const AIR = .9;    // Drawn size in flight; ledges set their own, smaller one.
const UNIT = 71;   // canvas px per rig metre
const STEP = 4 * PACE.leg * Math.sin(PACE.swing * Math.PI / 180) * Math.sin(48 * Math.PI / 180) * UNIT; // Ground covered by one stride, seen three-quarters on.

const clamp = (value, low, high) => Math.min(Math.max(value, low), Math.max(low, high));
const pick = list => list[Math.floor(Math.random() * list.length)];

const LOOKS = { user: [0, -.05], up: [.3, .9], down: [.1, -.9], tail: [.6, -.45], left: [-.9, .05], right: [.9, .05] };

export function initShin() {
  const root = document.createElement('div');
  root.className = 'shin';
  root.setAttribute('aria-hidden', 'true'); // Decorative guide: every line repeats what the page already says.
  root.innerHTML = '<span class="shin-shadow"></span><div class="shin-body"><canvas class="shin-canvas"></canvas></div><p class="shin-bubble"></p>';
  const control = document.createElement('div');
  control.className = 'shin-control';
  control.innerHTML = `<button type="button" class="shin-control-button" aria-expanded="false" aria-controls="shin-options" aria-label="Tùy chọn cho Shin, mèo đồng hành"><img src="${SHIN_ASSETS.face}" alt="" width="34" height="34"></button>
    <div class="shin-options" id="shin-options" role="group" aria-label="Tùy chọn Shin" hidden>
      <p class="shin-options-title">Shin, mèo đồng hành</p>
      <label><input type="checkbox" data-shin-option="shown"> Hiện Shin</label>
      <label><input type="checkbox" data-shin-option="quiet"> Shin nói ít hơn</label>
    </div>`;
  document.body.append(root, control);

  const events = new AbortController(), on = (target, type, handler, options = {}) => target.addEventListener(type, handler, { signal: events.signal, ...options });
  const body = root.querySelector('.shin-body'), shadow = root.querySelector('.shin-shadow'), bubble = root.querySelector('.shin-bubble'), canvas = root.querySelector('canvas');
  const button = control.querySelector('button'), panel = control.querySelector('.shin-options');
  const shownInput = control.querySelector('[data-shin-option="shown"]'), quietInput = control.querySelector('[data-shin-option="quiet"]');
  const compactQuery = window.matchMedia('(hover: none), (pointer: coarse), (max-width: 760px)');

  let preference = readPreference(), scene = null, loading = false, disposed = false, frame = 0, last = 0, beat = 0, clock = 0;
  let state = 'away', stage = STAGE, wide = innerWidth, high = innerHeight;
  let x = innerWidth + 160, y = innerHeight * .4, vx = 0, vy = 0, goalX = x, goalY = innerHeight * .6;
  let pointer = null, pointerSpeed = 0, anchor = null, anchorAt = -9, active = 0;
  let context = null, contextElement = null, hoverTimer = 0, leaveTimer = 0;
  let bubbleTimer = 0, cue = null, ring = null, lastLineAt = -99, lastClipAt = -99, nextWhim = 6, idleLineAt = 40, orbitAt = 18, orbit = null, outUntil = 0, pets = 0, petAt = -9;
  let slowFor = 0, slow = false, eased = 0, turn = 0, drew = 0, probe = -1, patience = .75, span = 0, mood = 'neutral', greeted = false;
  const cost = [0, 0]; let own = 0; // Mean ms to the next frame in a trial: after one without Shin, and after one with.
  const spoken = new Map(), visitedSections = new Set();
  // Life on the page. `perch` is where Shin is, or is heading; `phase` runs approach → ready → drop → ground → crouch → (leap to another perch | launch).
  const perches = createPerches(), recent = [];
  let perch = null, spot = 0, phase = '', phaseAt = 0, pose = 'fly', posture = 'sit', size = AIR, perchSize = 1, crown = { x: 0, y: -58 };
  let slip = { x: 0, y: 0, speed: 0 }, ledge = null, measureUntil = 0, measuredAt = 0, next = null, stride = 0, heading = 0, walkTo = 0;
  let sink = 0, peek = null, hunt = null, watching = null, perchAfter = 8, actAt = 0, lastAct = '', errand = '', farSince = 0, cramped = false;
  // Temper: `energy` follows how much is going on; `skit` is the scene being acted; `glance` is where the eyes wander meanwhile.
  let energy = .5, skit = null, glance = null, glanceAt = 0, dozed = false, stroked = 0, voice = 0, wound = 0, windAt = 0, gait = 0;

  function readPreference() { try { const saved = localStorage.getItem(STORAGE_KEY); return saved === 'off' || saved === 'quiet' ? saved : 'on'; } catch { return 'on'; } }
  function savePreference(next) {
    preference = next;
    try { if (next === 'on') localStorage.removeItem(STORAGE_KEY); else localStorage.setItem(STORAGE_KEY, next); } catch {}
    sync();
  }
  const compact = () => compactQuery.matches;
  const still = () => !getMotionState().canAnimate;
  const setState = next => { if (state !== next) { state = next; root.dataset.state = next; } };

  // --- speech
  const pause = () => preference === 'quiet' ? 5 : 1, told = key => clock - (spoken.get(key)?.at ?? -999) < 45 * pause();
  function tell() { if (still()) { const now = performance.now(); clock += (now - last) / 1000; last = now; } } // No frames run while still, so time is read when it matters.
  function say(lines, { key, gap = 6, force = false } = {}) {
    if (preference === 'off' || !lines?.length) return false;
    tell();
    if (!force && (clock - lastLineAt < gap * pause() || (key && told(key)))) return false;
    const past = key ? spoken.get(key)?.index ?? -1 : -1, index = key ? (past + 1) % lines.length : Math.floor(Math.random() * lines.length);
    const line = bubble.textContent;
    bubble.textContent = lines[index];
    if (Math.floor(placeBubble(true)) > (context && !still() ? 1 : 0) && (still() || !force && !compact())) { bubble.textContent = line; if (root.classList.contains('is-speaking')) placeBubble(true); if (key) spoken.set(key, { at: clock - 45 * pause() + 5, index: past }); return false; } // Better silent than over the page.
    lastLineAt = clock; voice = .5 + lines[index].length * .036; if (!skit) { glance = LOOKS.user; glanceAt = clock + 1.4; } // Speaks to the visitor first, then turns back to the subject.
    if (key) spoken.set(key, { at: clock, index });
    root.classList.add('is-speaking');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => { hush(); if (still()) drawStill(); }, 1700 + lines[index].length * 52);
    return true;
  }
  function hush() { root.classList.remove('is-speaking'); clearTimeout(bubbleTimer); }
  /** How much a bubble here would hide, line spacing aside: the subject itself counts most, then other controls, then lines of text. */
  function blocked(left, top, width, height, obstacles) {
    let score = 0; const slack = still() ? 1 : 6;
    for (const box of obstacles) if (box.left < left + width && box.right > left && box.top + slack < top + height && box.bottom - slack > top) score += contextElement?.contains(box.element) && box.control ? 5 : box.control || box.element.closest('h1, h2, h3') ? 2 : 1;
    return score;
  }
  // Seated for good, Shin cannot move away from the text, so the bubble may also slide up and down beside the body.
  const BESIDE = Array.from({ length: 20 }, (_, i) => (i % 2 ? -.12 : .12) * (1 + (i >> 1))).flatMap(shift => ['right', 'left'].map(side => [side, .5 + Math.abs(shift) * .3, shift]));
  let bubbleSide = 'above', bubbleShift = 0, bubbleSettled = false, bubbleWidth = 0, bubbleHeight = 0, bubbleAt = 0, bubbleX = 0, bubbleY = 0, bubbleLast = 0;
  function placeBubble(choose = false) {
    // The bubble hangs from the top of the head, so it follows a nod, a crouch or a nap; it goes where it hides least.
    if (choose) { bubbleWidth = bubble.offsetWidth; bubbleHeight = bubble.offsetHeight; }
    const width = bubbleWidth, height = bubbleHeight, headX = x + crown.x * size, top = y + crown.y * size, reach = 50 * size + 14;
    const at = (side, shift = 0) => side === 'above' ? [clamp(headX - width / 2 + shift * (width / 2 - 26), 12, wide - width - 12), top - 10 - height] : side === 'below' ? [clamp(headX - width / 2, 12, wide - width - 12), y + SOLE * size + 12] : [side === 'right' ? headX + reach : headX - reach - width, top + 34 * size - height / 2 + shift * 90];
    const fits = ([left, up]) => left > 8 && left + width < wide - 8 && up > HEADER && up + height < high - 8;
    let hidden = 0; const speaking = root.classList.contains('is-speaking'); // Once up, it stays on its side unless it hides something.
    if (choose || (clock - bubbleAt > .4 && !fits(at(bubbleSide, bubbleShift)))) {
      bubbleAt = clock;
      const sides = [['above', 0, 0], ['above', .05, .5], ['above', .05, -.5], ['above', .1, 1], ['above', .1, -1], ['right', .5, 0], ['left', .5, 0], ['below', grounded() ? 9 : .4, 0], ...(still() ? BESIDE : [])].filter(([side, , shift]) => fits(at(side, shift)));
      const obstacles = perches.obstacles();
      [bubbleSide, bubbleShift, hidden] = sides.map(([side, bias, shift]) => [side, shift, blocked(...at(side, shift), width, height, obstacles) + bias - (speaking && !still() && side === bubbleSide && shift === bubbleShift ? .6 : 0)]).sort((a, b) => a[2] - b[2])[0] || ['above', 0, 9];
    }
    const [toX, toY] = at(bubbleSide, bubbleShift), glide = speaking && !still() ? 1 - Math.exp(-(clock - bubbleLast) * 9) : 1; bubbleLast = clock;
    bubbleX += (toX - x - bubbleX) * glide; bubbleY += (toY - y - bubbleY) * glide; // Changing sides, the bubble slides over instead of jumping.
    const left = x + bubbleX, up = y + bubbleY;
    bubble.dataset.side = bubbleSide;
    bubble.style.setProperty('--bubble-x', `${Math.round(left - x)}px`);
    bubble.style.setProperty('--bubble-y', `${Math.round(up - y)}px`);
    bubble.style.setProperty('--tail-y', `${Math.round(clamp(top + 34 * size - up, 20, height - 20))}px`);
    bubble.style.setProperty('--tail-x', `${Math.round(clamp(headX - left, 20, width - 20))}px`);
    return hidden;
  }
  function play(name, { gap = 0 } = {}) {
    if (!scene || clock - lastClipAt < gap) return;
    lastClipAt = clock;
    root.dataset.clip = name;
    if (still()) return;
    // Paws point towards the subject, whichever side it is on.
    scene.puppet.play(name, gaze()[0] < -.12);
  }

  // --- where to stand: beside the subject, away from controls, text and the header
  /** What Shin's body would hide here: controls first, then every line of text it touches. */
  function crowd(cx, cy, obstacles) {
    const left = cx - 44, right = cx + 64, top = cy - 54, bottom = cy + 56;
    let score = 0;
    for (const box of obstacles) if (box.left < right && box.right > left && box.top < bottom && box.bottom > top) score += box.control ? 3 : 2.2;
    return score;
  }
  function best(spots, keep) {
    const obstacles = perches.obstacles();
    let winner = null;
    for (const [sx, sy, bias = 0] of spots) {
      const cx = clamp(sx, HALF_WIDTH + 14, wide - HALF_WIDTH - 22), cy = clamp(sy, HEADER + HALF_HEIGHT + 6, high - HALF_HEIGHT - 16);
      const hides = crowd(cx, cy, obstacles); let score = hides + bias + Math.hypot(cx - x, cy - y) * .0022 + Math.hypot(cx - sx, cy - sy) * .02;
      if (pointer && Math.abs(cx - pointer.x) < HALF_WIDTH + 10 && Math.abs(cy - pointer.y) < HALF_HEIGHT + 8) score += 7;
      if (keep && !hides && Math.hypot(cx - keep.x, cy - keep.y) < 60) score -= .8;
      if (!winner || score < winner.score) winner = { x: cx, y: cy, score };
    }
    return winner;
  }
  function nearPointer() {
    const ahead = clamp(vxPointer * .05, -40, 40);
    return [[126 + ahead, -66], [-126 + ahead, -66], [138 + ahead, 46], [-138 + ahead, 46], [ahead, -142, .5], [ahead, 138, .5], [220, -20, 1], [-220, -20, 1], [200, 130, 1.2], [-200, 130, 1.2], [210, -150, 1.2], [-210, -150, 1.2], [310, 20, 1.8], [-310, 20, 1.8]].map(([dx, dy, bias]) => [pointer.x + dx, pointer.y + dy, bias]);
  }
  function besideElement(rect) {
    const middle = clamp(rect.top + rect.height / 2, HEADER, high);
    return [[rect.right - 26, rect.top - 40], [rect.left + 26, rect.top - 40], [rect.right + HALF_WIDTH + 14, middle], [rect.left - HALF_WIDTH - 14, middle], [rect.right + HALF_WIDTH + 8, rect.top + 20], [rect.left + rect.width / 2, rect.bottom + HALF_HEIGHT + 12, .4], [rect.left + rect.width / 2, rect.top - HALF_HEIGHT - 10, .2]];
  }
  let vxPointer = 0;

  // --- living on the page: landing, sitting, walking, jumping and leaving again
  const enter = next => { phase = next; phaseAt = clock; if (perch) root.dataset.perch = next; else delete root.dataset.perch; };
  const grounded = () => phase === 'ground' || phase === 'crouch';
  function setPose(next) { pose = next; root.dataset.pose = next; }
  /** Heads for a spot: by jumping when already on the page and it is near, otherwise by air. */
  function goPerch(target, { pose: wanted } = {}) {
    if (!target) return false;
    if (peek) { peek.hurry = true; peek.then = () => goPerch(target, { pose: wanted }); return true; } // Out from behind the card first.
    const { perch: to, u, size: room, x: tx, y: ty } = target;
    recent.unshift(to.element); recent.length = Math.min(recent.length, 3);
    posture = wanted || pick(to.poses.filter(item => item === 'sit' || item === 'stand' || (item === 'lie' && clock - active > 20)));
    peek = hunt = watching = null; orbit = null; errand = ''; walkTo = 0; next = null; scene.puppet.stop(); // Limbs are free for the flight.
    const near = Math.abs(tx - x) < 560 && ty - y < 420 && y - ty < 260;
    if (grounded()) { next = { perch: to, u, size: room, fly: !near }; setPose('stand'); scene.puppet.impact(500); enter('crouch'); return true; }
    perch = to; spot = u; perchSize = room; setPose('fly'); enter('approach');
    return true;
  }
  /** Leaves the ledge. A calm exit gathers itself first; `now` is for when the ledge itself is going away. */
  function leavePerch({ now = false, wait = 6 } = {}) {
    if (!perch) return;
    if (peek && !now) { peek.hurry = true; peek.then ??= () => leavePerch({ wait }); return; }
    perchAfter = Math.max(perchAfter, clock + wait); peek = null; walkTo = 0; next = null; anchorAt = -9; farSince = 0;
    if (grounded() && !now) { if (phase !== 'crouch') { setPose('stand'); scene.puppet.impact(500); enter('crouch'); } return; }
    if (grounded()) lift();
    else { perch = null; setPose('fly'); enter(''); }
  }
  function lift() {
    hush(); vx = clamp((goalX - x) * .9, -260, 260); vy = y < HEADER + 170 ? 60 : -430; scene.puppet.impact(-360); perch = null; ledge = null; setPose('fly'); enter('');
  }
  function touch(speed) {
    const across = vx;
    slip = { x: x - ledge.x, y: 0, speed: perches.room(perch, perch.move(spot, Math.sign(across) * 26)) >= perchSize ? clamp(across * .32, -110, 110) : 0 }; vx = vy = 0; setPose('stand'); enter('ground'); actAt = clock + 1.6 + Math.random() * 1.6; farSince = 0;
    // A sideways landing really ends up a little further on: the spot moves there instead of pulling Shin back.
    const from = spot; if (slip.speed) spot = perch.move(spot, slip.x); slip.x -= perch.at(spot).x - perch.at(from).x;
    scene.puppet.impact(speed);
    if (Math.abs(across) > 210) play('wobble');
    if (perch.element.matches('.section-string')) perch.element.dispatchEvent(new CustomEvent('edulab:string-pluck', { bubbles: true, detail: { at: spot, height: clamp(speed / 26, 6, 20) } }));
    else press(clamp(speed / 130, 1.5, 4));
  }
  /** The ledge gives a little under a landing or a paw. */
  function press(depth) { perch.element.animate([{ translate: '0 0' }, { translate: `0 ${depth.toFixed(1)}px` }, { translate: '0 0' }], { duration: 380, easing: 'cubic-bezier(.3, .7, .3, 1)', composite: 'add' }); measureUntil = clock + .5; }
  const choose = options => {
    const spots = perches.find({ pointer, ...options });
    return spots.map(item => ({ ...item, cost: Math.hypot(item.x - x, item.y - y) * .35 + (pointer ? Math.abs(Math.hypot(item.x - pointer.x, item.y - pointer.y) - 190) * .5 : 0) - item.size * 120 + Math.random() * 170 + (recent.includes(item.perch.element) ? 190 : 0) }))
      .sort((a, b) => a.cost - b.cost)[0];
  };
  /** Physics of the current phase. Moves x, y; the draw step pins the soles to the ledge once Shin is down. */
  function inhabit(dt) {
    const since = clock - phaseAt;
    if (clock < measureUntil || clock - measuredAt > .5) { perch.measure(); measuredAt = clock; }
    const was = ledge; ledge = perch.alive() ? perch.at(spot) : null;
    const lost = !ledge || ledge.y < HEADER + 96 * perchSize || ledge.y > high - 10 || ledge.x < 20 || ledge.x > wide - 20;
    // The ledge jumped, left the window or vanished: never ride along, never snap.
    if (lost || (grounded() && was && Math.abs(ledge.x - was.x) > 30)) { if (state === 'rest') setState('follow'); leavePerch({ now: true, wait: 1.5 }); if (!perch) { move(dt); return; } }
    const rest = SOLE * perchSize, stand = ledge.y - rest, over = ledge.x;
    if (phase === 'approach' || phase === 'ready') {
      goalX = over; goalY = Math.min(stand, Math.max(stand - 58, HEADER + 46)); move(dt); // Not up in the menu: move() holds Shin out of there, and it would hang above the ledge.
      const off = Math.hypot(goalX - x, goalY - y);
      if (phase === 'approach' && off < 34 && Math.hypot(vx, vy) < 300) { setPose('fall'); enter('ready'); }
      else if (phase === 'ready' && since > .17) enter('drop');
      else if (since > 5) leavePerch({ wait: 4 });
    } else if (phase === 'drop' || phase === 'leap') {
      vy += GRAVITY * dt; x += vx * dt; y += vy * dt;
      if (phase === 'drop') { vx += ((over - x) * 160 - vx * 24) * dt; }
      else x += (over - (x + vx * Math.max(0, next.time - since))) * Math.min(1, dt * 5); // Homes in if the target moved meanwhile.
      if (vy > 40) setPose('fall');
      if (vy > 0 && y > stand + 90) { next = null; enter('approach'); } // The page scrolled the ledge past Shin: come round again.
      else if (vy > 0 && y >= stand) { y = stand; next = null; touch(vy); }
    } else if (phase === 'crouch' && since > .25) {
      if (!next) { lift(); return; }
      if (next.fly) { const { perch: to, u, size: room } = next; goalX = to.at(u).x; next = null; lift(); perch = to; spot = u; perchSize = room; enter('approach'); return; }
      const target = next.perch.at(next.u), low = SOLE * next.size, jump = leap(target.x - x, target.y - low - y, y - HEADER - 62 * next.size);
      perch = next.perch; spot = next.u; perchSize = next.size; next = jump; vx = jump.vx; vy = jump.vy; ledge = null; setPose('fly'); scene.puppet.impact(-420); enter('leap');
    } else if (phase === 'ground') live(dt, since);
  }
  /** On the ledge: settle, then one small thing at a time. */
  function live(dt, since) {
    slip.x += slip.speed * dt; slip.speed *= Math.exp(-dt * 7);
    if (Math.abs(slip.speed) > 2) { const moved = perch.move(spot, slip.speed * dt); slip.x -= perch.at(moved).x - perch.at(spot).x; spot = moved; ledge = perch.at(spot); }
    slip.x *= Math.exp(-dt * 12); slip.y *= Math.exp(-dt * 12);
    if (since > .5 && pose === 'stand' && !walkTo && !peek && posture !== 'stand') { setPose(posture); scene.puppet.impact(150); }
    if (state === 'rest') { mood = pose === 'lie' ? 'resting' : 'sleepy'; return; }
    if (walkTo) {
      const way = perch.at(walkTo).x - ledge.x; gait += (Math.min(42, 12 + Math.abs(way) * 1.6) - gait) * Math.min(1, dt * 5); // Sets off and pulls up over a step or two.
      const px = Math.sign(way) * gait * perchSize * dt, step = perch.move(spot, px), done = Math.abs(walkTo - spot) <= Math.abs(step - spot) + 1e-5 || step === spot;
      heading += (Math.sign(px) - heading) * Math.min(1, dt * 9); stride += Math.abs(px) / (STEP * perchSize); spot = step; ledge = perch.at(spot);
      if (done) { walkTo = gait = 0; setPose('stand'); phaseAt = clock; actAt = clock + 2; }
      return;
    }
    if (peek) { hide(dt); return; }
    if (pointer) {
      const dx = pointer.x - x, dy = pointer.y - y, over = Math.abs(dx) < 46 * size && Math.abs(dy) < 60 * size;
      // Someone needs what is under Shin: make way at once. Otherwise a visit from the pointer is welcome.
      if (over && document.elementFromPoint(pointer.x, pointer.y)?.closest(CONTROLS)) return leavePerch();
      if (Math.hypot(dx, dy) > 500 && state === 'follow' && skit?.id !== 'rouse') { farSince ||= clock; if (clock - farSince > .4) return leavePerch({ wait: 3 }); } else farSince = 0;
    }
    if (errand && since > .7) { const name = errand; errand = ''; act(name); return; }
    if (skit || clock < actAt || scene.puppet.clip || root.classList.contains('is-speaking')) return;
    actAt = clock + 2.2 + Math.random() * 2.8; watching = null;
    const still = clock - active, options = ['look', 'swish', 'paw', 'pose', 'watch', ...skits('ledge')];
    if (still > 1.5) options.push('hop', 'hop', 'peek', 'walk', 'walk', 'hunt');
    if (still > 18) options.push('yawn');
    act(pick(options.filter(item => item !== lastAct)));
  }
  function act(name) {
    lastAct = name; root.dataset.act = name;
    const spots = () => perches.find({ element: perch.element, pointer }).filter(item => item.perch === perch && Math.abs(item.x - ledge.x) > 70);
    if (name === 'walk' && perch.poses.includes('walk')) {
      const target = pick(spots().filter(item => Math.abs(item.x - ledge.x) < 420));
      // Every step of the way must stay clear, not only its end.
      if (target && [.25, .5, .75].every(part => perches.room(perch, spot + (target.u - spot) * part, pointer) >= perchSize)) { walkTo = target.u; setPose('walk'); return; }
    }
    if (start(SHIN_SKITS.find(item => item.id === name))) return;
    if (name === 'peek' && perch.poses.includes('peek')) { peek = { step: 'plan', t: 0, v: 0, low: 0, u: pick(spots().filter(item => item.size >= perchSize && Math.abs(item.x - ledge.x) < 260))?.u ?? spot }; setPose('stand'); return; }
    if (name === 'peek' && !perch.poses.includes('peek')) {
      // Nothing to hide behind here: hop up to the edge of the card around, and play there.
      const target = choose({ pose: 'peek', near: (perch.element.closest('.lab-card') || perch.element).getBoundingClientRect(), reach: 160 });
      if (target && goPerch(target, { pose: 'sit' })) { errand = 'peek'; return; }
    }
    if (name === 'hop') { const target = choose({}); if (target && target.perch !== perch && goPerch(target)) return; }
    if (name === 'hunt' && playInGalaxy()) return;
    if (name === 'pose') { const other = perch.poses.filter(item => ['sit', 'stand', 'lie'].includes(item) && item !== pose); if (other.length) { posture = pick(other); setPose(posture); return; } }
    if (name === 'watch') { watching = pick([...document.querySelectorAll('.planet-side, .galaxy-controls .nexus-node[data-canvas-point], .lab-artwork-box')].filter(item => { const box = item.getBoundingClientRect(); return box.bottom > HEADER && box.top < high; })) || null; watchUntil = clock + 3.4; mood = watching ? 'curious' : 'neutral'; return; }
    play(['look', 'swish', 'groom', 'paw', 'yawn'].includes(name) ? name : pose === 'lie' ? 'swish' : 'groom');
  }
  /** Behind the card and back: a look each way, a hop down behind the rim, along it with only the ears showing, up to the eyes, paws on the rim, and a vault back over. */
  function hide(dt) {
    const go = step => { peek.step = step; peek.t = 0; }, early = peek.hurry;
    peek.t += dt; mood = { plan: 'smug', duck: 'smug', creep: 'curious', rise: 'curious' }[peek.step] || 'playful';
    if (peek.step === 'plan') {
      if (early) return finish();
      if (peek.t > .85 && !peek.set) { peek.set = true; scene.puppet.impact(300); }
      if (peek.t > 1.08) { peek.v = -Math.min(410 * size, Math.sqrt(3400 * size * Math.max(6, y - HEADER - 60 * size))); peek.way = Math.sign(perch.at(peek.u).x - ledge.x) || 1; setPose('fall'); scene.puppet.impact(-380); go('duck'); }
    } else if (peek.step === 'duck') {
      peek.v += 1700 * size * dt; sink += peek.v * dt; peek.facing = peek.way * 62; // Up, round, and down behind it in one curve.
      if (Math.abs(perch.at(peek.u).x - ledge.x) > 40) { spot = perch.move(spot, peek.way * 70 * size * dt); ledge = perch.at(spot); }
      if (sink > 118 * size) { setPose('walk'); gait = 0; go('creep'); }
    } else if (peek.step === 'creep') {
      sink += ((101 + Math.sin(stride * Math.PI * 4) * 5) * size - sink) * (1 - Math.exp(-dt * 11));
      if (!peek.trip) { const away = perch.move(spot, -peek.way * 84 * size); peek.trip = Math.abs(perch.at(peek.u).x - ledge.x) < 60 && !early ? [away, peek.u] : [peek.u]; }
      if (early) peek.trip.length = 1; else if (peek.trip[1] !== undefined && Math.abs(perch.at(peek.trip[0]).x - ledge.x) < 3) { peek.trip.shift(); peek.t = 0; }
      const way = perch.at(peek.trip[0]).x - ledge.x; gait += ((early ? 0 : Math.min(120, 10 + Math.abs(way) * 4)) - gait) * Math.min(1, dt * 6);
      const px = Math.sign(way) * Math.min(Math.abs(way), gait * dt); spot = perch.move(spot, px); ledge = perch.at(spot);
      heading += (Math.sign(way) * Math.min(1, Math.abs(way) / 20) - heading) * Math.min(1, dt * 9); stride += Math.abs(px) / (STEP * perchSize);
      if (peek.t > .45 && (early || peek.trip.length === 1 && Math.abs(way) < 3)) { setPose('hang'); peek.facing = null; peek.low = 56 * size; go('rise'); }
    } else if (peek.step === 'rise') {
      peek.low += ((peek.t < .3 ? 54 : peek.t < 1.25 && !early ? 27 : 0) * size - peek.low) * (1 - Math.exp(-dt * 9));
      if (peek.t > 1.3 && !peek.told) { peek.told = true; scene.puppet.perk(); play('boo'); say(SHIN_LINES.boo, { gap: 9 }); }
      if (peek.t > (early ? .5 : 1.7)) go('hold');
    } else if (peek.step === 'hold') {
      peek.low = Math.max(0, Math.sin(peek.t * 4.2)) * 5 * size; // Bounces on the paws.
      if (early || (peek.t > 1 && !root.classList.contains('is-speaking')) || peek.t > 4) go('dip');
    } else if (peek.step === 'dip') { // Sinks a little to push off from the paws.
      peek.low += (9 * size - peek.low) * (1 - Math.exp(-dt * 14));
      if (peek.t > .2) { sink = y - (ledge.y - scene.contact() * size); peek.v = -Math.sqrt(2 * 1700 * size * (Math.max(0, sink) + 17 * size)); setPose('fall'); scene.puppet.impact(-360); go('vault'); }
    } else {
      peek.v += 1700 * size * dt; sink += peek.v * dt;
      if (peek.v > 0 && sink >= 0) { setPose('stand'); scene.puppet.impact(320); press(2); phaseAt = clock; finish(); }
    }
  }
  function finish() { const { then } = peek; peek = null; sink = 0; mood = 'neutral'; actAt = clock + 1.6; then?.(); }

  // --- little scenes: action, look, face and line, one beat after another
  const skits = place => SHIN_SKITS.filter(item => (item.on === place || item.on === 'any') && energy >= item.energy[0] && energy <= item.energy[1]).map(item => item.id);
  function start(scene) { if (!scene || still() || compact()) return false; skit = { ...scene, beat: null, i: -1, t: 0, seat: Boolean(perch) }; return true; }
  function perform(dt) {
    const free = perch ? phase === 'ground' && !walkTo && !peek && clock - phaseAt > .5 : !ring && !hunt && !orbit && pointerSpeed < 260;
    if (cue || state === 'rest' || Boolean(perch) !== skit.seat || (!free && skit.beat)) { skit = null; return; }
    if (!free) return;
    skit.t += dt;
    if (!skit.beat || skit.t >= skit.beat.for) {
      skit.beat = skit.beats[++skit.i]; skit.t = 0;
      if (!skit.beat) { skit = null; glanceAt = clock + .8; actAt = clock + 1.6 + Math.random() * 2.4; nextWhim = clock + 5 + Math.random() * 6; return; }
      if (skit.beat.clip) play(skit.beat.clip); else scene.puppet.blink();
      if (skit.beat.say) say(skit.beat.say, { key: `skit-${skit.id}`, gap: 7 });
    }
    if (perch) for (const at of skit.beat.nudge || []) if (skit.t >= at && skit.t - dt < at) press(3);
  }
  /** Nothing holds a stare for long: to the visitor, to the pointer, somewhere else. */
  function wander() {
    if (clock < glanceAt) return;
    const guide = state === 'guide', roll = Math.random();
    glanceAt = clock + .9 + Math.random() * (guide ? 1.3 : 2.4);
    const to = !guide && clock - active < .9 ? null : roll < (guide ? .5 : .32) ? LOOKS.user : guide || roll < .55 ? null : [(Math.random() - .5) * 1.9, Math.random() * .95 - .4];
    if (to !== glance) scene.puppet.blink();
    glance = to;
  }
  /** Position of a glowing subject in the Galaxy; the 3D scene publishes it on its button every frame. */
  function lightAt(node) {
    const point = node.dataset.canvasPoint?.split(',').map(Number), box = node.closest('#nexus-viewport')?.getBoundingClientRect();
    return point && box ? { x: box.left + point[0] * box.width, y: box.top + point[1] * box.height } : null;
  }
  /** Two games in the Galaxy: circling its core, half of each lap hidden behind it, or stalking a point of light. */
  function playInGalaxy() {
    const core = document.querySelector('.nexus-viewport.has-webgl:not(.is-woven) .nexus-core'), box = core?.getBoundingClientRect();
    if (!box || Math.random() < .5 || box.top < HEADER + 90 || box.bottom > high - 90) return startHunt();
    ring = { core, t: 0, from: x < box.x + box.width / 2 ? Math.PI : 0, x: 0, y: 0, radius: 0, size: .7, behind: false }; if (perch) leavePerch({ wait: 9 });
    return true;
  }
  function circle(dt) {
    ring.t += dt;
    const box = ring.core.getBoundingClientRect(), lap = Math.PI * 2 * (ring.t - .9) / 4.2;
    if (state !== 'follow' || pointerSpeed > 260 || !box.width || ring.core.closest('.is-woven') || ring.t > 9.6) { ring = null; anchorAt = -9; return; }
    ring.x = box.x + box.width / 2; ring.y = box.y + box.height / 2; ring.radius = box.width / 2 + 1;
    const angle = ring.from + Math.max(0, lap), depth = Math.sin(angle);
    ring.facing = ring.t > .5 && ring.t < 9.1 ? -angle * 180 / Math.PI : null; // Along the path, in depth.
    goalX = ring.x + Math.cos(angle) * 116; goalY = ring.y + depth * (depth > 0 ? 88 : 48); // Under the logo in front; ears over the rim behind.
    // Nearer is lower and larger; the far half of the lap runs behind the disc.
    ring.size = .62 + depth * .13; ring.behind = ring.t > .9 && y < ring.y - 2 && ring.t < 9.4; mood = 'happy';
    if (ring.t > .9) { const w = 12; vx += (w * w * (goalX - x) - 1.7 * w * vx) * dt; vy += (w * w * (goalY - y) - 1.7 * w * vy) * dt; x += vx * dt; y += vy * dt; } else move(dt);
  }
  function startHunt() {
    const lights = [...document.querySelectorAll('.nexus-viewport.has-webgl .nexus-node[data-canvas-point]')].map(node => ({ node, at: lightAt(node) })).filter(({ at }) => at && at.y > HEADER + 110 && at.y < high - 130 && at.x > 120 && at.x < wide - 120);
    if (!lights.length) return false;
    hunt = { ...pick(lights), t: 0, leapt: false }; if (perch) leavePerch({ wait: 5 });
    return true;
  }

  // --- context: Shin notices what the visitor points at, taps or focuses
  function find(element) {
    if (!(element instanceof Element) || element.closest('.shin-control')) return null;
    for (const item of SHIN_CONTEXTS) { const match = element.closest(item.selector); if (match) return { item, match }; }
    return null;
  }
  function attend({ item, match }, { keyboard = false } = {}) {
    if (!ready()) return;
    context = item; contextElement = match; root.dataset.context = item.id;
    if (still()) {
      if (say(item.lines, { key: item.id, gap: 2.5 })) { mood = 'guide'; drawStill(); }
      return;
    }
    hunt = ring = watching = null; cue = { at: clock, reacted: 0, ...item }; scene.puppet.perk();
    if (compact()) { outUntil = clock + 5; return; }
    const rect = match.getBoundingClientRect(), huge = rect.width * rect.height > wide * high * .4;
    orbit = null; setState('guide');
    if (keyboard && perch && match.contains(perch.element)) leavePerch(); // The focused control stays clear.
    // Already sitting close by: turning to look is enough. Otherwise take a seat by the subject, or hover beside it.
    if (perch && grounded() && phase !== 'crouch' && Math.hypot(x - clamp(x, rect.left, rect.right), y - clamp(y, rect.top, rect.bottom)) < 300) return;
    const seat = keyboard ? null : choose({ element: match }) || choose({ near: rect });
    if (seat && goPerch(seat, { pose: 'sit' })) return;
    if (perch) leavePerch();
    anchor = best(item.corner ? [[rect.left + 70, rect.top + 84], [rect.right - 70, rect.top + 84, .3]] : huge && pointer ? nearPointer() : besideElement(rect)); anchorAt = clock;
  }
  /** Notice → look → react → speak. Shin turns to the subject first and only talks once settled. */
  function answer() {
    const calm = perch ? phase === 'ground' && clock - phaseAt > .4 && !walkTo && !peek : Math.hypot(vx, vy) < 110;
    if (!cue || !calm) return;
    if (clock - cue.at > 9) { cue = null; return; } // The moment has passed.
    if (cue.reacted) { if (clock - cue.reacted > .3) { const said = say(cue.lines, { key: cue.id, gap: 2.5 }), { id, after } = cue; cue = null; if (said && after) start({ id, beats: after }); } return; }
    if (clock - cue.at < .35) return;
    if (told(cue.id)) { play('acknowledge', { gap: 9 }); cue = null; return; }
    if (clock - lastLineAt < 2.6 * pause()) return;
    play(cue.clip); cue.reacted = clock;
  }
  function leave() { context = null; contextElement = null; cue = null; delete root.dataset.context; mood = 'neutral'; if (state === 'guide') { setState('follow'); anchorAt = -9; } if (still()) drawStill(); }
  function onOver(event) {
    if (event.pointerType === 'touch' || !ready()) return;
    // Pointing at a seated Shin is not pointing at whatever lies behind; a control there still counts.
    const onShin = perch && Math.hypot(event.clientX - x, event.clientY - y) < 56 * size && !event.target.closest?.(CONTROLS);
    const found = onShin ? null : find(event.target);
    if (found && found.match === contextElement) { clearTimeout(leaveTimer); leaveTimer = 0; clearTimeout(hoverTimer); return; }
    clearTimeout(hoverTimer);
    if (found) { clearTimeout(leaveTimer); leaveTimer = 0; hoverTimer = setTimeout(attend, 240, found); }
    else if (context && !leaveTimer) leaveTimer = setTimeout(() => { leaveTimer = 0; leave(); }, 420);
  }
  function wake(source) {
    const slept = state === 'rest'; if (source === 'pointer') { glance = null; glanceAt = Math.max(glanceAt, clock + .9); }
    active = clock; idleLineAt = Math.max(idleLineAt, clock + 30); nextWhim = clock + 6 + Math.random() * 5;
    if (skit?.id === 'doze') skit = null;
    dozed = false;
    if (slept) { setState('follow'); mood = 'neutral'; if (perch) { posture = 'sit'; if (grounded()) setPose('stand'); phaseAt = Math.max(phaseAt, clock - .5); } if (!source || !start(SHIN_CUES.rouse)) play('stretch'); }
  }
  function onMove(event) {
    if (event.pointerType === 'touch') return;
    const now = event.timeStamp, dt = Math.max(8, now - (pointer?.at || now - 16));
    if (pointer) { const moved = Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y); vxPointer += ((event.clientX - pointer.x) / dt * 1000 - vxPointer) * .3; pointerSpeed += (moved / dt * 1000 - pointerSpeed) * .3; }
    if (pointer) feel(event.clientX, event.clientY);
    pointer = { x: event.clientX, y: event.clientY, at: now };
    if (perch && event.target instanceof Element && (perch.element.closest('.lab-card') || perch.element).contains(event.target)) measureUntil = clock + .3; // Cards tilt under the pointer.
    if (ready()) wake('pointer');
  }
  /** Two things a pointer can do to a cat: stroke it, or run rings round it. */
  function feel(px, py) {
    if (!ready() || still() || compact()) return;
    const dx = px - x, dy = py - y, far = Math.hypot(dx, dy);
    if (perch && far < 62 * size) { stroked += Math.hypot(px - pointer.x, py - pointer.y); if (stroked > 190 && !peek && !walkTo && clock - petAt > 3.5) { stroked = 0; petAt = clock; energy = Math.min(1, energy + .15); skit = cue = null; clearTimeout(hoverTimer); play('nuzzle'); say(SHIN_LINES.pet, { gap: 7 }); } }
    if (!context && far > 40 && far < 380) { let turn = Math.atan2(dy, dx) - Math.atan2(pointer.y - y, pointer.x - x); turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2; if (clock - windAt > .5) wound = 0; windAt = clock; wound += turn; if (Math.abs(wound) > Math.PI * 5) { wound = 0; if (!peek) start(SHIN_CUES.dizzy); } }
  }
  function onDown(event) {
    if (!ready()) return;
    const interactive = event.target instanceof Element && event.target.closest(CONTROLS);
    if (!interactive && Math.hypot(event.clientX - x, event.clientY - y) < 58) return pet();
    if (event.pointerType === 'touch' || compact()) { active = clock; const found = find(event.target); if (found) attend(found); return; }
    if (interactive && !still()) { mood = 'happy'; play('acknowledge', { gap: 2 }); setTimeout(() => { if (mood === 'happy') mood = 'neutral'; }, 900); }
  }
  function pet() {
    tell();
    pets = clock - petAt < 4 ? pets + 1 : 1; petAt = clock; active = clock; outUntil = clock + 5; energy = Math.min(1, energy + .25); skit = null;
    if (state === 'rest') { setState('follow'); mood = 'neutral'; posture = 'sit'; }
    if (pets >= 3) { pets = 0; play('spin'); say(SHIN_LINES.petMany, { force: true }); }
    else { play(pets === 2 ? 'bounce' : 'cuddle'); say(SHIN_LINES.pet, { force: true }); }
    if (still()) { mood = 'happy'; drawStill(); }
  }
  function enterSection(id) {
    if (!SHIN_SECTIONS[id] || visitedSections.has(id) || !ready() || context) return;
    visitedSections.add(id); outUntil = clock + 5.5;
    if (still()) { say(SHIN_SECTIONS[id].lines); drawStill(); } else cue = { at: clock, reacted: 0, id: `section-${id}`, ...SHIN_SECTIONS[id] };
  }

  // --- one step of behaviour
  function behave(dt) {
    const idle = clock - active;
    if (watchUntil && clock > watchUntil) { watchUntil = 0; watching = null; if (mood === 'curious') mood = 'neutral'; }
    energy += ((idle < 3 ? .75 : idle < 12 ? .5 : idle < 30 ? .3 : .1) - energy) * (1 - Math.exp(-dt * .12)); stroked *= Math.exp(-dt);
    pointerSpeed *= Math.exp(-dt * 4); vxPointer *= Math.exp(-dt * 4);
    if (compact()) {
      if (perch) leavePerch({ now: true });
      const out = clock < outUntil;
      if (!out && context) leave(); // A tap has no way of pointing elsewhere.
      setState(out ? 'out' : 'peek');
      goalX = wide - (out ? cramped ? 14 : HALF_WIDTH + 14 : 2); // Where a button is in the way, only half of Shin leans in.
      if (clock - anchorAt > 2) { anchorAt = clock; const obstacles = perches.obstacles(), spots = [.6, .5, .7, .78, .42].map((part, i) => ({ y: high * part, score: crowd(wide - HALF_WIDTH - 14, high * part, obstacles) + i * .3 - (Math.abs(high * part - goalY) < 30 ? .9 : 0) })); const spot = spots.reduce((a, b) => b.score < a.score ? b : a); cramped = spot.score > 2.6; goalY = clamp(spot.y, 170, high - 150); } mood = out || idle < 20 ? 'neutral' : 'sleepy';
      return;
    }
    if (idle > 48 && state !== 'rest' && !peek && !skit) {
      if (context) leave(); // The pointer was left lying on something.
      if (perch && phase === 'ground' && !walkTo && !dozed) { dozed = true; start(SHIN_CUES.doze); return; } // Yawns and nods off first.
      // Naps belong on a ledge; the corner is for when there is none.
      setState('rest'); hush(); orbit = hunt = ring = watching = peek = null; walkTo = 0;
      if (perch && grounded() && perch.poses.includes('lie')) { posture = 'lie'; setPose('lie'); say(SHIN_LINES.sleep, { gap: 3 }); } else if (!goPerch(choose({ pose: 'lie' }), { pose: 'lie' })) leavePerch({ wait: 0 });
    }
    if (state === 'rest') { if (!perch) { goalX = 66; goalY = high - 146; mood = 'resting'; } return; }
    if (state === 'guide' && contextElement) {
      if (!contextElement.isConnected) leave();
      else if (clock - anchorAt > 1.4) { const rect = contextElement.getBoundingClientRect(); if (rect.bottom < HEADER || rect.top > high) leave(); else if (!perch && anchor && !anchor.settled) { anchor = { ...best([[anchor.x, anchor.y], ...besideElement(rect)], anchor), settled: true }; anchorAt = clock; } }
    }
    if (hunt) {
      hunt.t += dt; const light = lightAt(hunt.node);
      if (!light || state !== 'follow' || pointerSpeed > 260 || hunt.t > 5) { hunt = null; mood = 'neutral'; anchorAt = -9; }
      else {
        // Stalk the light from the side, wiggle, then swat at it as it drifts on.
        const side = light.x > wide / 2 ? -1 : 1, close = clamp((hunt.t - 2.2) / .5, 0, 1);
        goalX = light.x + side * ((side < 0 ? 122 : 100) - close * 28); goalY = light.y - 26; mood = 'excited'; watching = hunt.node;
        if (hunt.t > 2.1 && !hunt.leapt) { hunt.leapt = true; play('pounce'); }
        return;
      }
    }
    if (perch || ring) return;
    if (idle > 3 && clock > perchAfter && !orbit && !cue && !skit && !root.classList.contains('is-speaking') && pointerSpeed < 30) {
      perchAfter = clock + 4;
      if (Math.random() < .35 && start(SHIN_SKITS.find(item => item.id === pick(skits('air'))))) return;
      if ((state === 'follow' && Math.random() < .5 && playInGalaxy()) || goPerch(choose({}))) return;
    }
    if (state === 'follow' && pointer) {
      const drifted = !anchor || Math.hypot(pointer.x - anchor.px, pointer.y - anchor.py) > 74, close = Math.abs(pointer.x - x) < HALF_WIDTH + 4 && Math.abs(pointer.y - y) < HALF_HEIGHT + 4;
      if (!orbit && ((drifted && clock - anchorAt > .22) || (close && clock - anchorAt > .5) || clock - anchorAt > 2.4)) { anchor = { ...best(nearPointer(), anchor), px: pointer.x, py: pointer.y }; anchorAt = clock; }
      if (!orbit && !skit && pointerSpeed < 30 && idle < 4 && clock > orbitAt) {
        orbitAt = clock + 26 + Math.random() * 18;
        if (pointer.x > 200 && pointer.x < wide - 200 && pointer.y > HEADER + 200 && pointer.y < high - 190) orbit = { from: Math.atan2(y - pointer.y, x - pointer.x), t: 0, way: Math.random() < .5 ? 1 : -1 };
      }
    }
    if (orbit) {
      orbit.t += dt / 2.9;
      const angle = orbit.from + orbit.way * Math.PI * 2 * (orbit.t * orbit.t * (3 - 2 * orbit.t));
      if (orbit.t >= 1 || pointerSpeed > 260) { orbit = null; anchorAt = -9; } else { goalX = pointer.x + Math.cos(angle) * 142; goalY = pointer.y + Math.sin(angle) * 112; return; }
    }
    const spot = anchor || { x: wide - 150, y: high * .56 };
    goalX = spot.x; goalY = spot.y;
    if (idle > 5 && clock > nextWhim && state !== 'guide' && !skit) {
      nextWhim = clock + 5 + Math.random() * 6;
      if (Math.random() < .6 && start(SHIN_SKITS.find(item => item.id === pick(skits('air'))))) return;
      play(pick(['look', 'look', 'swish', 'twitch', 'chase', 'stretch', 'spin', 'think']));
      if (idle > 16 && clock > idleLineAt && preference === 'on') { idleLineAt = clock + 90; say(SHIN_LINES.idle, { gap: 30 }); }
    } else if (clock > nextWhim && pointerSpeed < 20 && !skit) { nextWhim = clock + 6 + Math.random() * 6; play(pick(['twitch', 'swish'])); }
  }
  /** A long flight goes round what the visitor reads: the straight line or one of four detours, whichever crosses least. */
  function route() {
    aimX = goalX; aimY = goalY; via = null;
    const far = Math.hypot(goalX - x, goalY - y); if (far < 260) return;
    const obstacles = perches.obstacles(), nx = -(goalY - y) / far, ny = (goalX - x) / far;
    let least = Infinity;
    for (const off of [0, 130, -130, 240, -240]) {
      const mx = (x + goalX) / 2 + nx * off, my = (y + goalY) / 2 + ny * off;
      if (mx < 60 || mx > wide - 60 || my < HEADER + 60 || my > high - 60) continue;
      const cost = Math.abs(off) * .018 + [[(x + mx) / 2, (y + my) / 2], [mx, my], [(goalX + mx) / 2, (goalY + my) / 2]].reduce((sum, [px, py]) => sum + crowd(px, py, obstacles), 0);
      if (cost < least) { least = cost; via = off ? { x: mx, y: my } : null; }
    }
  }
  let aimX = 0, aimY = 0, via = null;
  function move(dt) {
    if (!compact() && !orbit && !hunt && Math.hypot(goalX - aimX, goalY - aimY) > 90) route();
    if (via && (orbit || hunt || Math.hypot(via.x - x, via.y - y) < 120)) via = null;
    const dx = (via?.x ?? goalX) - x, dy = (via?.y ?? goalY) - y, far = Math.hypot(dx, dy), calm = state === 'rest' || compact();
    // Under-damped, so Shin overshoots a touch and settles. Long trips bow sideways into an arc.
    const w = calm ? 2.7 : 3.9 + clamp((far - 260) / 420, 0, 1) * 1.5, bow = calm || orbit || via ? 0 : clamp(far * .16, 0, 74) * (dx > 0 ? -1 : 1);
    const nx = far > 1 ? -dy / far : 0, ny = far > 1 ? dx / far : 0;
    vx += (w * w * (dx + nx * bow) - 2 * .74 * w * vx) * dt; vy += (w * w * (dy + ny * bow) - 2 * .74 * w * vy) * dt;
    if (y < HEADER + 46 && !compact()) vy += (Math.min(60, HEADER + 46 - y) * 160 - Math.min(0, vy) * 10) * dt; // Off the menu, even when the page is flung.
    const speed = Math.hypot(vx, vy), limit = 1500; if (speed > limit) { vx *= limit / speed; vy *= limit / speed; }
    x += vx * dt; y += vy * dt;
  }
  function gaze() {
    let tx = pointer?.x ?? wide / 2, ty = pointer?.y ?? high / 2;
    if (ring) return [clamp(vx / 170, -1, 1) * .9, .15];
    if (peek) return peek.step === 'plan' ? (peek.t < .45 ? LOOKS.left : LOOKS.right) : peek.step === 'creep' ? [heading * .8, 0] : peek.step === 'rise' && peek.t < 1.25 ? [peek.t < .8 ? -.75 : .75, 0] : [clamp((tx - x) / 500, -.45, .45), 0];
    if (!perch && Math.hypot(vx, vy) > 380) return [clamp(vx / 380, -1, 1), clamp(-vy / 600, -.8, .8)]; // Looks where it is going.
    if (phase === 'crouch' && next) { const to = next.perch.at(next.u); return [clamp((to.x - x) / 170, -1, 1), clamp((y - to.y) / 170, -1, 1)]; } // Eyes go first, then the jump.
    if (skit?.beat?.look) return LOOKS[skit.beat.look];
    if (phase === 'approach' || phase === 'ready' || phase === 'drop') { tx = ledge?.x ?? tx; ty = (ledge?.y ?? ty) + 60; }
    else if (watching) { const light = lightAt(watching), box = light || watching.getBoundingClientRect(); if (watching === hero) return [clamp((wide / 2 - x) / 240, -1, 1), -.7]; tx = light ? light.x : clamp(box.x + box.width / 2, 0, wide); ty = light ? light.y : box.y + box.height / 2; }
    else if (state === 'guide' && contextElement) { const rect = contextElement.getBoundingClientRect(); tx = clamp(tx, rect.left, rect.right); ty = clamp(ty, rect.top, rect.bottom); }
    if (compact()) { tx = wide * .3; ty = y - 20; } else if (glance && !watching && (state === 'guide' || state === 'follow') && !(phase === 'approach' || phase === 'ready' || phase === 'drop')) return glance;
    return [clamp((tx - x) / 240, -.9, .9), clamp((y - 30 - ty) / 200, -1, 1)]; // Never so far round that the face is lost.
  }
  function draw() {
    // On a ledge the layer is laid out in the page itself, so it scrolls with the card in the same frame.
    const page = grounded();
    if (page !== inPage) { inPage = page; root.style.position = page ? 'absolute' : ''; }
    if (page || root.style.top) root.style.top = page ? `${scrollY}px` : '';
    body.style.transform = `translate3d(${(x - stage / 2).toFixed(1)}px, ${(y - stage / 2).toFixed(1)}px, 0) scale(${size.toFixed(3)})`;
    body.style.clipPath = sink > .5 && ledge ? behind(stage / 2 + (ledge.y - y) / size) : '';
    // Passing behind the core of the Galaxy: its disc is cut out of Shin.
    const hole = ring?.behind ? ring : null;
    body.style.maskImage = hole ? `radial-gradient(circle ${(hole.radius / size).toFixed(1)}px at ${(stage / 2 + (hole.x - x) / size).toFixed(1)}px ${(stage / 2 + (hole.y - y) / size).toFixed(1)}px, transparent 98%, #000)` : '';
    // A shadow only where there is a surface to receive it: under the paws, on the face of the ledge.
    const solid = perch && ledge && !perch.element.matches('.section-string'), height = solid ? ledge.y - (y + SOLE * size) : 99;
    shadow.style.opacity = !solid || sink > 4 || phase === 'approach' ? 0 : grounded() ? 1 : clamp(1 - height / 70, 0, 1).toFixed(2);
    if (solid) shadow.style.transform = `translate3d(${(ledge.x + slip.x).toFixed(1)}px, ${ledge.y.toFixed(1)}px, 0) scale(${(size * (pose === 'lie' ? 1.25 : 1)).toFixed(2)})`;
    bubble.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
  }
  /** Everything under the rim is hidden by the card, except the two paws that hold on to it. */
  function behind(rim) {
    const grip = scene.puppet.weight.hang > .5 ? scene.paws().sort((a, b) => b.x - a.x).flatMap(paw => [[9, 0], [8.5, 5], [5.5, 9], [0, 10.5], [-5.5, 9], [-8.5, 5], [-9, 0]].map(([dx, dy]) => [stage / 2 + paw.x + dx, rim + dy * clamp(1 - (peek?.low || 0) / (12 * size), 0, 1)])) : [];
    return `polygon(${[[0, 0], [stage, 0], [stage, rim], ...grip, [0, rim]].map(([px, py]) => `${px.toFixed(1)}px ${py.toFixed(1)}px`).join(', ')})`;
  }
  let watchUntil = 0, inPage = false, accentOf = null;
  /** With weight on the ledge, the lowest point of the pose is the fixed point and the body moves around it. */
  function stand() {
    const drop = scene.contact() * size; // Measured on the posed rig every frame: no pose, squash or step can float or sink.
    x = ledge.x + slip.x; y = ledge.y - drop + slip.y + sink;
    const { hang } = scene.puppet.weight; // Hanging: the paws are the fixed point instead of the soles.
    if (peek && pose === 'hang') { const [a, b] = scene.paws(); y += (ledge.y + peek.low - ((a.y + b.y) / 2 - 7) * size - y) * hang; }
  }

  const ready = () => root.dataset.renderer === 'webgl' && Boolean(scene) && preference !== 'off' && !disposed;
  function advance(dt) {
    clock += dt;
    behave(dt);
    if (perch) inhabit(dt); else if (ring) circle(dt); else move(dt);
    if (!ring && mood === 'happy' && clock - active > 1) mood = 'neutral';
    answer(); if (skit) perform(dt); wander();
    // Growth goes with distance: smaller only as the ledge comes near, larger only as it falls behind.
    const drawn = perch ? perchSize + (phase === 'approach' ? (AIR - perchSize) * clamp((Math.hypot(goalX - x, goalY - y) - 40) / 240, 0, 1) : 0) : ring ? ring.size : AIR; size += (drawn - size) * (1 - Math.exp(-dt * (perch || ring ? 8 : 2.6)));
    if (!grounded()) sink = 0;
    if (!walkTo) heading *= Math.exp(-dt * 6);
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const raw = (now - last) / 1000, gap = now - beat; beat = now;
    // Judged on the browser's own frames, not on the ones skipped below.
    const beatFor = Math.min(gap, 200); if (slow && probe >= 0 && probe < 24) cost[drew] += Math.min(beatFor, eased * 2) / 12; // One hitch must not decide it.
    eased += (beatFor - eased) * .05;
    // The page may be fast again only because Shin holds back: it goes on doing so, and each return to full quality waits longer.
    slowFor = clamp(slowFor + (eased > 27 ? beatFor : own > 5 ? 0 : -beatFor / patience), 0, 450);
    if (slow ? !slowFor : slowFor === 450) { slow = !slow; if (slow) patience *= 4; turn = probe = -1; own = 0; scene.setPixelRatio(slow ? 1 : Math.min(devicePixelRatio || 1, 2)); } // Drawn at once: a resized canvas is empty.
    // Resting or peeking, every second frame is enough. On a slow machine frames are left out only while drawing Shin is what
    // slows the page: a short trial now and then compares frames with and without it. Otherwise Shin moves on every frame there is.
    if (slow) { probe = (probe + 1) % (own > 5 ? 150 : 600); if (!probe) cost.fill(0); else if (probe === 24) own = cost[1] - cost[0]; }
    turn = (turn + 1) % (slow ? probe < 24 ? 2 : own > 16 && eased < 60 ? 3 : own > 5 ? 2 : 1 : Math.hypot(vx, vy) < 12 && (state === 'rest' || state === 'peek') ? 2 : 1); drew = +!turn;
    span++;
    if (turn) return;
    last = now;
    // Real time at any steady frame rate, walked through in short steps. A frame much longer than usual is a hitch: going on from
    // where Shin was looks smoother than catching up in one leap.
    const dt = Math.min(raw, .25, Math.max(.025, eased * span * .00125)), steps = Math.ceil(dt / .05); span = 0;
    for (let i = 0; i < steps; i++) advance(dt / steps);
    scene.puppet.update(dt, { vx, vy, look: gaze(), mood: skit?.beat?.mood || (root.classList.contains('is-speaking') && mood === 'neutral' ? 'guide' : mood), resting: state === 'rest' && (!perch || pose === 'lie'), pose, stride, heading, facing: ring?.facing ?? peek?.facing ?? null, talking: root.classList.contains('is-speaking') && state !== 'rest' && clock - lastLineAt < voice });
    scene.pose();
    if (grounded() && ledge) stand();
    const head = scene.head(); crown.x += (head.x - crown.x) * Math.min(1, dt * 14); crown.y += (head.y - crown.y) * Math.min(1, dt * 14);
    const accent = perch?.element.closest('[data-lab]') || contextElement?.closest('[data-lab]') || null;
    if (accent !== accentOf) { accentOf = accent; scene.setTint(accent ? getComputedStyle(accent).getPropertyValue('--lab-accent').trim() || null : null); }
    if (root.dataset.clip && !scene.puppet.clip) delete root.dataset.clip;
    draw();
    if (!compact() && root.classList.contains('is-speaking') && Math.hypot(vx, vy) > 420) hush(); // Nobody reads a line that flies past.
    if (root.classList.contains('is-speaking')) { const settled = Math.hypot(vx, vy) < 40; placeBubble(settled && !bubbleSettled); bubbleSettled = settled; }
    scene.draw();
  }
  /** Reduced motion: Shin sits by the corner, changes face and line, but never travels or animates. */
  function drawStill() {
    if (!ready()) return;
    perch = null; ledge = null; next = peek = hunt = watching = null; cue = ring = skit = glance = null; size = 1; sink = 0; setPose('fly'); enter('');
    wide = innerWidth; high = innerHeight; x = compact() ? wide - 2 : 60; y = high - (compact() ? 190 : 140); vx = vy = 0; setState('still');
    scene.puppet.stop(); scene.puppet.settle({ mood: root.classList.contains('is-speaking') ? mood === 'neutral' ? 'guide' : mood : 'neutral', look: [compact() ? -.5 : .4, .1] });
    draw(); scene.render(); const head = scene.head(); crown.x = head.x; crown.y = head.y;
    if (placeBubble(true) >= 1) hush(); // Better silent than over the page.
  }
  function sync() {
    if (disposed) return;
    const shown = preference !== 'off';
    root.hidden = !shown; shownInput.checked = shown; quietInput.checked = preference === 'quiet'; quietInput.disabled = !shown;
    if (!shown) hush();
    if (shown && !scene) load();
    cancelAnimationFrame(frame); frame = 0;
    if (!ready() || document.hidden) return;
    last = beat = performance.now();
    if (still()) { drawStill(); return; }
    if (state === 'still' || state === 'away') setState('follow');
    eased = 16; frame = requestAnimationFrame(tick);
  }
  function setTheme() { accentOf = undefined; scene?.setTheme(document.documentElement.dataset.theme === 'light'); if (ready() && !frame) scene.render(); }
  function fit() { stage = compact() ? STAGE_COMPACT : STAGE; root.style.setProperty('--shin-stage', `${stage}px`); }
  function resize() {
    if (scene && stage !== (compact() ? STAGE_COMPACT : STAGE)) { fit(); scene.setSize(stage); }
    wide = innerWidth; high = innerHeight; anchor = null; anchorAt = -9; hunt = null;
    if (perch) { perch.measure(); if (walkTo || peek || !perch.alive() || !perches.room(perch, spot)) leavePerch({ now: Boolean(walkTo || peek), wait: 1 }); }
    if (scene && still()) drawStill();
  }

  function greeting() { const hour = new Date().getHours(); return Math.random() < .5 ? SHIN_LINES.hello : hour < 5 || hour > 22 ? SHIN_LINES.late : hour < 11 ? SHIN_LINES.morning : hour > 17 ? SHIN_LINES.evening : SHIN_LINES.hello; }
  async function load() {
    if (loading || scene || disposed) return;
    loading = true;
    try {
      if (!window.WebGLRenderingContext) throw new Error('WebGL');
      const { mountShinScene } = await import('../three/shin-scene.js');
      if (disposed) return;
      fit();
      const mounted = await mountShinScene(canvas, { url: SHIN_ASSETS.model, size: stage, pixelRatio: Math.min(devicePixelRatio || 1, 2), onLost: () => { root.dataset.renderer = 'lost'; cancelAnimationFrame(frame); frame = 0; hush(); }, onRestored: () => { root.dataset.renderer = 'webgl'; sync(); } });
      if (disposed) { mounted.dispose(); return; }
      scene = mounted; scene.puppet.settle(); root.dataset.renderer = 'webgl'; setTheme(); active = clock; outUntil = clock + 6;
      sync();
      if (!greeted && ready()) { greeted = true; if (still() || compact()) setTimeout(function hello() { if (document.hidden) { on(document, 'visibilitychange', hello, { once: true }); return; } if (!ready()) return; play('wave'); say(compact() ? SHIN_LINES.touch : greeting(), { force: true }); if (still()) drawStill(); }, still() ? 0 : 1300); else cue = { at: clock + 1, reacted: 0, id: 'hello', clip: 'wave', lines: greeting() }; }
    } catch (error) {
      root.dataset.renderer = 'unavailable'; root.hidden = true; control.hidden = true;
      console.warn('Shin không khởi tạo được; trang vẫn hoạt động bình thường.', error);
    } finally { loading = false; }
  }

  // --- wiring
  on(document, 'pointerover', onOver); on(document, 'pointermove', onMove, { passive: true }); on(document, 'pointerdown', onDown, { passive: true });
  on(document.documentElement, 'pointerleave', event => { if (event.pointerType === 'touch') return; clearTimeout(hoverTimer); if (context) leave(); });
  on(document, 'focusin', event => { if (!ready() || !(event.target instanceof Element) || !event.target.matches(':focus-visible')) return; active = clock; const found = find(event.target); if (found && found.match !== contextElement) attend(found, { keyboard: true }); else if (!found && context) leave(); });
  let scrolled = scrollY;
  on(window, 'scroll', () => { const moved = scrollY - scrolled; scrolled = scrollY; if (!ready()) return; if (still()) { if (root.classList.contains('is-speaking') && placeBubble(true) >= 1) hush(); return; } if (grounded()) { y -= moved; scene.puppet.impact(clamp(moved * 3, -160, 160)); if (Math.abs(moved) > 70 && !peek && state !== 'rest') play('brace', { gap: 4 }); } else vy = clamp(vy - moved * 2.2, -clamp((y - HEADER - 60) * 5, 0, 900), 900); wake('scroll'); anchorAt = Math.min(anchorAt, clock - 2.2); }, { passive: true });
  on(window, 'resize', resize); on(document, 'visibilitychange', sync); on(document, 'edulab:motion-change', () => { if (!still()) { mood = 'neutral'; anchor = null; } sync(); });
  on(compactQuery, 'change', resize);
  // Cards rise on hover and the FAQ opens: follow the ledge while it moves, and only then.
  for (const type of ['transitionrun', 'transitionend', 'animationstart']) on(document, type, event => { if (perch && event.target instanceof Element && (event.target === perch.element || event.target.contains(perch.element))) measureUntil = clock + .7; });
  const hero = document.querySelector('.planet-hero');
  let planetTimer = 0;
  const planetObserver = new MutationObserver(() => {
    const planet = hero.dataset.featured; if (!SHIN_PLANETS[planet] || !ready() || still() || compact()) return;
    // Wide-eyed, turned to the planet that rises, for as long as it takes to arrive.
    clearTimeout(hoverTimer); clearTimeout(planetTimer); leave(); wake(); watching = hero; watchUntil = clock + 5; scene.puppet.perk(); play('notice');
    planetTimer = setTimeout(() => { anchorAt = -9; if (ready() && watching === hero) cue = { at: clock, reacted: 0, id: `planet-${planet}`, clip: 'acknowledge', lines: SHIN_PLANETS[planet] }; }, 1500);
  });
  if (hero) planetObserver.observe(hero, { attributes: true, attributeFilter: ['data-featured'] });
  const layoutObserver = new ResizeObserver(() => { if (perch) measureUntil = clock + .3; }); layoutObserver.observe(document.body);
  const themeObserver = new MutationObserver(() => {
    setTheme(); if (!ready() || still() || compact()) return;
    const light = document.documentElement.dataset.theme === 'light'; clearTimeout(hoverTimer); cue = { at: clock - .3, reacted: 0, id: light ? 'light' : 'dark', clip: light ? 'dazzle' : 'notice', lines: light ? SHIN_LINES.light : SHIN_LINES.dark };
  }); themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const sections = new IntersectionObserver(entries => { for (const entry of entries) if (entry.isIntersecting) enterSection(entry.target.id || 'footer'); }, { rootMargin: '-45% 0px -45% 0px' });
  document.querySelectorAll('#kham-pha-lab, #nexus, #faq, .site-footer').forEach(section => sections.observe(section));

  const toggle = open => { panel.hidden = !open; button.setAttribute('aria-expanded', String(open)); };
  on(button, 'click', () => toggle(panel.hidden));
  on(document, 'keydown', event => { if (event.key === 'Escape' && !panel.hidden) { toggle(false); button.focus(); } });
  on(document, 'pointerdown', event => { if (!panel.hidden && !control.contains(event.target)) toggle(false); });
  on(shownInput, 'change', () => { savePreference(shownInput.checked ? 'on' : 'off'); if (shownInput.checked && ready() && !still()) { leavePerch({ now: true }); ring = hunt = orbit = anchor = null; x = 40; y = high - 120; wake(); play('wave'); } });
  on(quietInput, 'change', () => savePreference(quietInput.checked ? 'quiet' : 'on'));

  // After the page itself: the Hero and its textures always load first.
  let idleHandle = 0;
  const begin = () => { idleHandle = window.requestIdleCallback ? requestIdleCallback(sync, { timeout: 3000 }) : setTimeout(sync, 900); };
  root.hidden = preference === 'off'; shownInput.checked = preference !== 'off'; quietInput.checked = preference === 'quiet'; quietInput.disabled = preference === 'off';
  if (document.readyState === 'complete') begin(); else on(window, 'load', begin, { once: true });

  return () => {
    disposed = true; events.abort(); themeObserver.disconnect(); planetObserver.disconnect(); layoutObserver.disconnect(); sections.disconnect(); cancelAnimationFrame(frame);
    if (window.cancelIdleCallback) cancelIdleCallback(idleHandle); else clearTimeout(idleHandle);
    [hoverTimer, leaveTimer, bubbleTimer, planetTimer].forEach(clearTimeout); scene?.dispose(); scene = null; root.remove(); control.remove();
  };
}
