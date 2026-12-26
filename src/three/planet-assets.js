import * as THREE from 'three';
import { PLANET_SCENE } from '../data/planets.js';

export function planetTextureURL(specification, baseURL) {
  if (specification?.projection !== 'equirectangular') throw new Error('Planet texture must use an equirectangular projection.');
  if (typeof specification.url !== 'string' || !specification.url.trim()) throw new Error('Planet texture URL is missing.');
  const url = new URL(specification.url, baseURL);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Planet texture URL must use HTTP(S).');
  return url.href;
}

function surfaceGeometry(definition, quality) {
  const geometry = new THREE.SphereGeometry(1, quality.segments, quality.rings);
  const position = geometry.getAttribute('position');
  const colours = definition.colours.map(colour => new THREE.Color(colour));
  const values = new Float32Array(position.count * 3);
  const colour = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const variation = Math.sin(x * 9 + z * 6) * Math.cos(y * 11 - x * 4) + Math.sin(z * 19 + y * 7) * .35;
    const mix = THREE.MathUtils.clamp((variation + 1.35) / 2.7, 0, 1);
    colour.copy(colours[0]).lerp(colours[1], mix);
    if (Math.abs(y) > .88) colour.lerp(colours[2], (Math.abs(y) - .88) / .12);
    colour.toArray(values, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(values, 3));
  return geometry;
}

const SURFACE_VERTEX = `varying vec2 vUv; varying vec3 vNormal; varying vec3 vEast; varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vUv = vec2(uv.x, 1.0 - uv.y); vWorld = world.xyz;
    vNormal = mat3(modelMatrix) * normal; vEast = mat3(modelMatrix) * vec3(position.z, 0.0, -position.x);
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

// One lit shell per planet: relief, ocean glint, clouds with a sun-side shadow, city lights and the inner limb share a draw call.
const SURFACE_FRAGMENT = `uniform sampler2D surfaceMap;
  uniform vec3 sun; uniform vec3 air; uniform float sunlight; uniform float haze; uniform float softness;
  varying vec2 vUv; varying vec3 vNormal; varying vec3 vEast; varying vec3 vWorld;
  #ifdef RELIEF
    uniform sampler2D reliefMap;
  #endif
  #ifdef CLOUDS
    uniform sampler2D cloudsMap; uniform sampler2D lightsMap; uniform float cloudShift;
  #endif
  void main() {
    vec3 normal = normalize(vNormal), east = normalize(vEast), north = cross(normal, east);
    vec3 view = normalize(cameraPosition - vWorld);
    vec3 colour = texture2D(surfaceMap, vUv).rgb;
    float height = dot(normal, sun);
    vec3 shaded = normal;
    #ifdef RELIEF
      vec3 slope = texture2D(reliefMap, vUv).xyz * 2.0 - 1.0;
      shaded = normalize(east * slope.x + north * slope.y + normal * slope.z);
    #endif
    float day = pow(clamp((dot(shaded, sun) + softness) / (1.0 + softness), 0.0, 1.0), 1.15);
    vec3 light = vec3(day * sunlight);
    #ifdef CLOUDS
      vec2 cloudUv = vUv + vec2(cloudShift, 0.0);
      float cloud = texture2D(cloudsMap, cloudUv).r;
      float shade = texture2D(cloudsMap, cloudUv + vec2(dot(sun, east), -2.0 * dot(sun, north)) * 0.0022).r;
      float water = smoothstep(0.012, 0.05, colour.b - colour.r) * (1.0 - cloud);
      float facing = max(dot(normal, normalize(sun + view)), 0.0);
      vec3 ground = colour * light * (1.0 - 0.6 * shade);
      ground += water * day * sunlight * (vec3(0.30, 0.33, 0.34) * pow(facing, 60.0) + vec3(0.03, 0.055, 0.08) * pow(facing, 9.0));
      vec3 deck = vec3(0.80, 0.84, 0.88) * light * (1.0 - 0.34 * shade * cloud);
      vec3 lit = mix(ground, deck, cloud * 0.94);
      lit += texture2D(lightsMap, vUv).r * vec3(1.0, 0.62, 0.28) * 1.5 * smoothstep(0.08, -0.14, height) * (1.0 - 0.85 * cloud);
    #else
      vec3 lit = colour * light;
    #endif
    float limb = pow(1.0 - max(dot(normal, view), 0.0), 3.2);
    float glow = smoothstep(-0.22, 0.55, height);
    gl_FragColor = vec4(mix(lit, air * glow * sunlight * 0.55, limb * haze) + air * glow * haze * 0.018, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function surfaceMaterial(definition, configuration, textures) {
  const defines = {};
  if (textures.relief) defines.RELIEF = '';
  if (textures.clouds) defines.CLOUDS = '';
  return new THREE.ShaderMaterial({
    defines, vertexShader: SURFACE_VERTEX, fragmentShader: SURFACE_FRAGMENT,
    uniforms: {
      sun: { value: new THREE.Vector3(...configuration.lights.keyPosition).normalize() },
      sunlight: { value: definition.sunlight }, softness: { value: definition.softness },
      air: { value: new THREE.Color(definition.atmosphere.colour) }, haze: { value: definition.atmosphere.haze },
      cloudShift: { value: definition.cloudPhase || 0 },
      ...Object.fromEntries(Object.entries(textures).map(([name, texture]) => [`${name}Map`, { value: texture }])),
    },
  });
}

// Glow falls off with the view ray's closest approach to the planet, so the halo stays even around the whole limb.
function atmosphereMaterial({ colour, opacity, scale }, configuration) {
  return new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color(colour) }, opacity: { value: opacity }, shell: { value: scale },
      sun: { value: new THREE.Vector3(...configuration.lights.keyPosition).normalize() } },
    vertexShader: `varying vec3 vWorld; varying vec3 vCentre; varying float vRadius;
      void main() { vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz; vCentre = modelMatrix[3].xyz; vRadius = length(modelMatrix[0].xyz);
        gl_Position = projectionMatrix * viewMatrix * world; }`,
    fragmentShader: `uniform vec3 tint; uniform vec3 sun; uniform float opacity; uniform float shell;
      varying vec3 vWorld; varying vec3 vCentre; varying float vRadius;
      void main() { vec3 ray = normalize(vWorld - cameraPosition);
        vec3 nearest = cameraPosition + ray * dot(vCentre - cameraPosition, ray) - vCentre;
        float altitude = clamp((length(nearest) / vRadius * shell - 1.0) / (shell - 1.0), 0.0, 1.0);
        float lit = smoothstep(-0.3, 0.6, dot(normalize(nearest), sun));
        float density = exp(-altitude * 5.0) * (1.0 - altitude) * lit * opacity;
        gl_FragColor = vec4(mix(tint, vec3(1.0), 0.35 * exp(-altitude * 16.0)) * density, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
  });
}

const mapSize = (specification, limit) => specification.sizes?.filter(size => size <= limit).at(-1) ?? specification.sizes?.[0] ?? 0;

async function loadTexture(name, specification, limit) {
  const url = planetTextureURL(specification, document.baseURI).replace('%7Bsize%7D', mapSize(specification, limit));
  // Bitmaps decode off the main thread; the shader flips V because bitmap uploads ignore flipY.
  const image = await new THREE.ImageBitmapLoader().setOptions({ colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).loadAsync(url);
  if (Math.abs(image.width / image.height - 2) > .05) {
    image.close();
    throw new Error('Planet texture must have a 2:1 equirectangular aspect ratio.');
  }
  const texture = new THREE.Texture(image);
  texture.flipY = false;
  texture.wrapS = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  if (name === 'surface') texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
const release = textures => Object.values(textures).forEach(texture => { texture.dispose(); texture.image.close(); });

async function loadTextures(definition, limit) {
  const entries = Object.entries({ surface: definition.texture, ...definition.layers });
  const results = await Promise.allSettled(entries.map(([name, specification]) => loadTexture(name, specification, limit)));
  const textures = Object.fromEntries(results.flatMap((result, i) => result.status === 'fulfilled' ? [[entries[i][0], result.value]] : []));
  const failure = results.find(result => result.status === 'rejected');
  if (failure) { release(textures); throw failure.reason; }
  return textures;
}

// Model factory contract: object owns layout, rotor owns axial rotation; dispose owns every GPU asset created here.
// Unfeatured planets use the smallest maps; setFeatured() fetches the tier's full resolution on first selection.
export function createPlanetModel({ definition, quality, configuration = PLANET_SCENE, prepare, onInvalidate, onAssetError }) {
  const object = new THREE.Group();
  const presentation = new THREE.Group();
  presentation.rotation.x = THREE.MathUtils.degToRad(definition.pitch || 0);
  const axis = new THREE.Group();
  axis.rotation.z = THREE.MathUtils.degToRad(definition.axialTilt);
  const rotor = new THREE.Group();
  rotor.rotation.y = definition.phase;
  const baseline = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: definition.roughness, metalness: 0 });
  const surface = new THREE.Mesh(surfaceGeometry(definition, quality), baseline);
  rotor.add(surface);
  axis.add(rotor);
  presentation.add(axis);
  object.add(presentation);
  const atmosphere = definition.atmosphere
    ? new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), atmosphereMaterial(definition.atmosphere, configuration)) : null;
  if (atmosphere) {
    atmosphere.scale.setScalar(definition.atmosphere.scale);
    atmosphere.visible = quality.atmosphere;
    object.add(atmosphere);
  }
  let disposed = false, featured = false, textures = {}, material = null, requested = 0, attached = 0, pending = 0, profile = quality;
  let assetState = definition.texture ? 'loading' : 'procedural';
  // Nothing to show yet: skipping the draw also avoids compiling the baseline material nobody would see.
  object.visible = assetState !== 'loading';
  async function requestTextures() {
    const limit = featured ? profile.texture : 1024;
    const largest = definition.texture ? mapSize(definition.texture, limit) || 1 : 0;
    if (disposed || largest <= requested) return;
    requested = largest;
    pending++;
    let loaded = {}, next = null;
    try {
      loaded = await loadTextures(definition, limit);
      next = surfaceMaterial(definition, configuration, loaded);
      if (!disposed && largest > attached) await prepare?.(next, Object.values(loaded));
      if (disposed || largest <= attached) { next.dispose(); release(loaded); return; }
      if (material) next.uniforms.cloudShift.value = material.uniforms.cloudShift.value;
      material?.dispose();
      release(textures);
      [textures, material, surface.material] = [loaded, next, next];
      attached = largest;
      assetState = 'loaded';
      object.visible = true;
    } catch (error) {
      next?.dispose();
      release(loaded);
      if (disposed) return;
      // Forget the failed size so the next selection can retry it.
      if (requested === largest) requested = attached;
      // Another size may still be on its way; the fallback is for when nothing is.
      if (!material && pending === 1) { assetState = 'fallback'; object.visible = true; }
      onAssetError(error);
    } finally { pending--; }
    onInvalidate();
  }
  // Deferred one microtask so a planet featured straight after creation skips the small maps.
  queueMicrotask(requestTextures);
  return {
    object, rotor,
    get assetState() { return assetState; },
    setFeatured(next) { featured = next; queueMicrotask(requestTextures); },
    advance(seconds) { if (material) material.uniforms.cloudShift.value = (material.uniforms.cloudShift.value - (definition.cloudDrift || 0) * seconds) % 1; },
    setQuality(next) {
      profile = next;
      const previous = surface.geometry;
      surface.geometry = surfaceGeometry(definition, next);
      previous.dispose();
      if (atmosphere) atmosphere.visible = next.atmosphere;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      surface.geometry.dispose();
      baseline.dispose();
      material?.dispose();
      release(textures);
      atmosphere?.geometry.dispose();
      atmosphere?.material.dispose();
      object.removeFromParent();
    },
  };
}
