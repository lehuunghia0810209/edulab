import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createPuppet } from './shin-puppet.js';

const DEG = Math.PI / 180;

// The face is one decal over the muzzle and eyes. UV holds face metres, so every feature is drawn, blinked and mixed here.
const FACE_VERTEX = `varying vec2 vFace; varying float vFacing;
  #include <common>
  #include <skinning_pars_vertex>
  void main() {
    vFace = vec2(uv.x - .5, 1.5 - uv.y);
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    #include <project_vertex>
    vFacing = dot(normalize(transformedNormal), normalize(-mvPosition.xyz));
  }`;
const FACE_FRAGMENT = `varying vec2 vFace; varying float vFacing;
  uniform vec2 gaze; uniform vec2 open; uniform float wide, arc, pupil, mouth, roundness, smile, browLift, browTilt, blush, spark;
  const vec2 EYE = vec2(.222, .985);
  const vec3 INK = vec3(.20, .15, .29);
  vec4 ink; float px;
  // Not smoothstep: edges run both ways here, and reversed edges are undefined on some mobile GPUs.
  float ss(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
  void lay(vec3 c, float a) { a = clamp(a, 0., 1.); ink = vec4(c * a, a) + ink * (1. - a); }
  float cover(float d) { return clamp(.5 - d / px, 0., 1.); }
  float stroke(vec2 p, vec2 a, vec2 b, float ra, float rb) { vec2 e = b - a; float h = clamp(dot(p - a, e) / max(dot(e, e), 1e-8), 0., 1.); return length(p - a - e * h) - mix(ra, rb, h); }
  float oval(vec2 q, vec2 c, vec2 r) { return length((q - c) / r); }
  float rim(float x) { return pow(max(1. - pow(abs(x), 2.25), 0.), 1. / 2.25); }
  vec3 jewel(vec2 q, vec2 e) {
    vec3 top = vec3(.078, .102, .29), violet = vec3(.227, .31, .816), mid = vec3(.173, .525, .918), low = vec3(.373, .839, .98), glow = vec3(.863, .992, 1.);
    float angle = atan(q.x, q.y + 1e-5), ray = .5 * (sin(angle * 22.) + sin(angle * 37.)), size = pupil;
    vec3 c = mix(low, mid, ss(-.72, -.05, q.y)); c = mix(c, violet, ss(-.05, .42, q.y)); c = mix(c, top, ss(.30, .85, q.y));
    c = mix(c, low, ss(0., 1., ray) * ss(.98, .60, length(q)) * .16); c = mix(c, glow, ss(1.05, .30, oval(q, vec2(0., -.66), vec2(.66, .33))) * .95);
    c = mix(c, top, ss(1.10, .84, oval(q, vec2(0., .05), vec2(.52, .55) * size)) * .97); c = mix(c, violet, ss(1., .2, oval(q, vec2(0., -.16), vec2(.30, .24) * size)) * .45);
    c = mix(c, top, ss(.83, .98, length(e)));
    vec2 s = pow(abs((q - vec2(.36, -.36)) / (vec2(.25, .235) * spark)), vec2(.62));
    float shine = max(max(ss(1.05, .95, oval(q, vec2(-.30, .42), vec2(.29, .265))), ss(1.08, .90, s.x + s.y)), ss(1.1, .9, oval(q, vec2(.14, .66), vec2(.075, .062))) * .85);
    return mix(c, vec3(1.), shine);
  }
  void eye(float side, float lid) {
    vec2 r = vec2(.094, .123) * (1. + wide * .07), p = vFace - vec2(side * EYE.x, EYE.y); float m = p.x * side / r.x;
    if (abs(m) > 1.7 || abs(p.y) > .19) return;
    float x = clamp(m, -1., 1.), curve = arc * r.y * (.52 * (1. - x * x) - .18), h = r.y * rim(x);
    float up = mix(curve, h, lid), down = mix(curve, -h, lid), e = .04;
    float slope = (mix(arc * r.y * -.52 * (x + e) * (x + e), r.y * rim(x + e), lid) - mix(arc * r.y * -.52 * (x - e) * (x - e), r.y * rim(x - e), lid)) / (2. * e * r.x);
    float inside = max(p.y - up, down - p.y) / sqrt(1. + slope * slope);
    vec2 q = p / r;
    lay(jewel(q - gaze, q), cover(max(inside, (abs(m) - 1.) * r.x)) * step(.03, lid));
    float d = 9.; vec2 a, b, mp = vec2(m * r.x, p.y);
    for (int i = 0; i <= 14; i++) {
      float u = float(i) / 14., t = mix(1., -.93, u), s = sin(t * 1.5708), c = arc * r.y * (.52 * (1. - s * s) - .18);
      b = vec2(s * r.x, mix(c, r.y * rim(s), lid)); float w = mix(.0115 * min(1., .35 + 5. * min(u, 1. - u)), .0016 + .0092 * pow(max(sin(3.1416 * min(1., u * .93 + .02)), 0.), .7), lid);
      if (i > 0) d = min(d, stroke(mp, a, b, w, w)); a = b;
    }
    vec2 corner = vec2(.90 * r.x, mix(arc * r.y * -.10, r.y * rim(.90), lid)); d = min(d, stroke(mp, corner, corner + vec2(.024, .016), .0068, .0012));
    lay(INK, cover(d));
    float z = 1.196 + browLift, tilt = browTilt * .016; vec2 bp = vec2(vFace.x * side, vFace.y);
    d = min(stroke(bp, vec2(.192, z - .001 - tilt), vec2(.226, z + .009), .0055, .0088), stroke(bp, vec2(.226, z + .009), vec2(.262, z - .001 + tilt), .0088, .0050));
    lay(vec3(.16, .47, .80), cover(d));
    lay(vec3(1., .46, .58), blush * .55 * ss(1.25, .1, oval(vec2(vFace.x * side, vFace.y), vec2(.318, .862), vec2(.072, .042))));
  }
  void main() {
    if (vFacing < .02) discard;
    ink = vec4(0.); px = max(fwidth(vFace.x), fwidth(vFace.y)) + 1e-5;
    eye(1., open.x); eye(-1., open.y);
    vec2 p = vFace; float o = mouth, W = mix(mix(.074, .046 + .022 * o, ss(.0, .25, o)) + smile * .006, .024, roundness), H = mix(.034 + .066 * o, .062 * o, roundness), t = clamp(p.x / W, -1., 1.);
    float lip = mix(.902 + smile * .004 * t * t - .022 * sin(3.1416 * abs(t)), .878 + .020 * sqrt(max(1. - t * t, 0.)), roundness);
    float jaw = min(mix(.902 - H * pow(max(1. - pow(abs(t), 2.3), 0.), .62), .878 - H * .7 * sqrt(max(1. - t * t, 0.)), roundness), lip), shown = ss(.06, .22, o);
    if (abs(p.x) < .12 && p.y < .94 && p.y > .78) {
      vec3 inner = mix(vec3(.66, .26, .42), vec3(1., .56, .65), ss(1.04, .94, oval(p, vec2(0., jaw - .004), vec2(W * .66, H * .5))) * (1. - roundness));
      lay(inner, cover(max(max(p.y - lip, jaw - p.y), abs(p.x) - W)) * shown);
      float d = 9., g = 9.; vec2 a, b, c, f;
      for (int i = 0; i <= 16; i++) {
        float u = float(i) / 8. - 1.; b = vec2(u * W, mix(.902 + smile * .004 * u * u - .022 * sin(3.1416 * abs(u)), .878 + .020 * sqrt(max(1. - u * u, 0.)), roundness));
        f = vec2(u * W, min(mix(.902 - H * pow(max(1. - pow(abs(u), 2.3), 0.), .62), .878 - H * .7 * sqrt(max(1. - u * u, 0.)), roundness), b.y));
        if (i > 0) { d = min(d, stroke(p, a, b, .0056, .0056)); g = min(g, stroke(p, c, f, .0034, .0034)); } a = b; c = f;
      }
      lay(INK, cover(g) * shown); lay(INK, cover(d));
    }
    ink *= ss(.02, .22, vFacing);
    if (ink.a < .004) discard;
    gl_FragColor = ink;
  }`;

/** Soft velvet: standard light plus an edge glow on dark pages and a blue contour on light ones. */
function velvet(edge, roughness) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0 });
  material.onBeforeCompile = shader => {
    shader.uniforms.edgeColour = edge.colour; shader.uniforms.edgeMix = edge.mix;
    shader.fragmentShader = 'uniform vec3 edgeColour; uniform float edgeMix;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      float edge = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.4);
      outgoingLight = mix(outgoingLight + edgeColour * edge * .55, mix(outgoingLight, edgeColour, edge * .8), edgeMix);
      #include <opaque_fragment>`);
  };
  return material;
}

/** Draws Shin into one small transparent canvas. The caller owns the clock: there is no loop in here. */
export async function mountShinScene(canvas, { url, size, pixelRatio, onLost, onRestored }) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(pixelRatio); renderer.setSize(size, size, false);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(18, 1, 1, 20);
  camera.position.set(0, 1.12, 8.9); camera.lookAt(0, .86, 0);
  const sky = new THREE.HemisphereLight(0xf2f7ff, 0xb0c0e6, 1.95), key = new THREE.DirectionalLight(0xfff3e6, 1.55), fill = new THREE.DirectionalLight(0xdcecff, .35);
  key.position.set(-2.6, 3.6, 4); fill.position.set(3, 1, 3); scene.add(sky, key, fill);

  const edge = { colour: { value: new THREE.Color() }, mix: { value: 0 } };
  const uniforms = { gaze: { value: new THREE.Vector2() }, open: { value: new THREE.Vector2(1, 1) } };
  for (const name of ['wide', 'arc', 'pupil', 'mouth', 'roundness', 'smile', 'browLift', 'browTilt', 'blush', 'spark']) uniforms[name] = { value: 0 };
  const materials = { fur: velvet(edge, .86), gloss: velvet(edge, .22), face: new THREE.ShaderMaterial({ vertexShader: FACE_VERTEX, fragmentShader: FACE_FRAGMENT, uniforms, transparent: true, premultipliedAlpha: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) };
  materials.face.blending = THREE.CustomBlending; materials.face.blendSrc = THREE.OneFactor; materials.face.blendDst = THREE.OneMinusSrcAlphaFactor;

  const bones = {}, model = gltf.scene, holder = new THREE.Group();
  model.traverse(node => {
    if (node.isBone) { bones[node.name] = node; node.userData.rest = node.quaternion.clone(); node.userData.home = node.position.clone(); }
    if (!node.isMesh) return;
    node.frustumCulled = false; node.material.dispose();
    node.material = node.name.includes('Face') ? materials.face : node.name.includes('Gloss') ? materials.gloss : materials.fur;
    node.renderOrder = node.name.includes('Face') ? 1 : 0;
  });
  holder.add(model); scene.add(holder);

  const puppet = createPuppet(), turn = new THREE.Quaternion(), angles = new THREE.Euler(0, 0, 0, 'ZYX');
  function pose() {
    for (const name in puppet.joints) {
      const bone = bones[name], v = puppet.joints[name].value;
      if (bone) bone.quaternion.copy(bone.userData.rest).multiply(turn.setFromEuler(angles.set(v[0] * DEG, v[1] * DEG, v[2] * DEG)));
    }
    // Rubber-hose reach: short paws stretch a little so a wave clears the big head.
    for (const side of ['L', 'R']) if (bones['hand' + side]) bones['hand' + side].position.copy(bones['hand' + side].userData.home).multiplyScalar(1 + puppet.reach[side]);
    const [x, y, squash] = puppet.hop.value, tall = 1 + squash, broad = 1 / Math.sqrt(tall);
    holder.position.set(x, y, 0); holder.scale.set(broad, tall, broad);
    const f = puppet.face;
    uniforms.gaze.value.fromArray(puppet.gaze);
    uniforms.open.value.set(f.open * f.lid, f.open * f.lid * (1 - f.wink));
    for (const name of ['wide', 'arc', 'pupil', 'mouth', 'smile', 'browLift', 'browTilt', 'blush', 'spark']) uniforms[name].value = f[name];
    uniforms.roundness.value = f.round;
  }
  // What can touch a ledge: a few low vertices of the feet, and of the seat, belly, chin and paws.
  const feet = [], seat = [], spot = new THREE.Vector3();
  model.traverse(node => {
    if (!node.isSkinnedMesh || !/Torso|Head/.test(node.name)) return;
    const { position, skinIndex, skinWeight } = node.geometry.attributes, all = { feet: [], seat: [] };
    for (let i = 0; i < position.count; i++) {
      let top = 0;
      for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, top)) top = k;
      const bone = node.skeleton.bones[skinIndex.getComponent(i, top)].name, height = node.getVertexPosition(i, spot).applyMatrix4(node.matrixWorld).y;
      if (/^foot/.test(bone) && height < .05) all.feet.push(i);
      else if ((bone === 'body' && height < .3) || /^hand/.test(bone) || (bone === 'head' && height < .74 && spot.z > .1)) all.seat.push(i);
    }
    for (const [list, into, size] of [[all.feet, feet, 40], [all.seat, seat, 70]]) for (let k = 0; k < size && list.length; k++) into.push([node, list[Math.floor(k * list.length / size)]]);
  });
  const lowest = points => points.reduce((low, [mesh, index]) => Math.min(low, mesh.getVertexPosition(index, spot).applyMatrix4(mesh.matrixWorld).project(camera).y), 9);

  const tint = { page: new THREE.Color(), own: new THREE.Color(), near: null };
  const events = new AbortController();
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); onLost?.(); }, { signal: events.signal });
  canvas.addEventListener('webglcontextrestored', () => onRestored?.(), { signal: events.signal });

  return {
    puppet,
    setTheme(light) { edge.mix.value = light ? 1 : 0; tint.own.set(light ? '#5f9fdc' : '#8fd4ff'); edge.colour.value.copy(tint.own); tint.page.copy(tint.own); tint.near = null; },
    /** Lets the colour of what Shin stands by fall on the outline of the fur; null returns to Shin's own. */
    setTint(colour) { if (tint.near !== colour) { tint.near = colour; tint.page.copy(tint.own); if (colour) tint.page.lerp(new THREE.Color(colour), .62); } },
    setPixelRatio(ratio) { renderer.setPixelRatio(ratio); },
    setSize(next) { size = next; renderer.setSize(size, size, false); },
    pose,
    /** Where the body rests in the current pose: canvas px below the centre, less any jump the clip adds. */
    contact() {
      holder.position.y = Math.max(0, holder.position.y); holder.updateMatrixWorld(true); camera.updateMatrixWorld();
      const { sit } = puppet.weight, step = sit > .98 ? 9 : lowest(feet), base = lowest(seat);
      const low = Math.min(step, base) * (1 - sit) + base * sit, hop = holder.position.y / (Math.tan(9 * DEG) * camera.position.z);
      return (hop - low) * size / 2;
    },
    /** Top of the head in canvas px from the centre, where the speech bubble is anchored. */
    head() { model.updateMatrixWorld(true); bones.tuft.getWorldPosition(spot).project(camera); return { x: spot.x * size / 2, y: -spot.y * size / 2 - 9 }; },
    /** Both front paws in canvas px from the centre: they hold the rim when Shin peeks over it. */
    paws: () => ['handL', 'handR'].map(name => { bones[name].getWorldPosition(spot).project(camera); return { x: spot.x * size / 2, y: -spot.y * size / 2 }; }),
    draw() { edge.colour.value.lerp(tint.page, .07); renderer.render(scene, camera); },
    render() { pose(); renderer.render(scene, camera); },
    dispose() {
      events.abort();
      model.traverse(node => { if (node.isMesh) { node.geometry.dispose(); node.skeleton?.dispose(); } });
      Object.values(materials).forEach(material => material.dispose()); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
