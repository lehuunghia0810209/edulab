import assert from 'node:assert/strict';
import test from 'node:test';
import { PLANETS } from '../src/data/planets.js';
import { PLANET_QUALITY, selectPlanetQuality, createPlanetQualityController } from '../src/three/planet-quality.js';
import { planetTextureURL, createPlanetModel } from '../src/three/planet-assets.js';

test('quality caps constrained devices and downgrades only after a sustained slow window', () => {
  assert.equal(selectPlanetQuality({ width: 390 }), 'BALANCED');
  assert.equal(selectPlanetQuality({ width: 390, memory: 4 }), 'LITE');
  assert.equal(selectPlanetQuality({ width: 1920, cores: 2 }), 'LITE');
  assert.equal(selectPlanetQuality({ width: 1920, saveData: true }), 'LITE');
  assert.equal(selectPlanetQuality({ width: 1024 }), 'BALANCED');
  const quality = createPlanetQualityController({ width: 1440 });
  for (let i = 0; i < 120; i++) assert.equal(quality.sample(i % 60 ? 16.7 : 2500), 'HIGH', 'stalls are not GPU load');
  quality.resetSamples();
  for (let i = 0; i < 119; i++) assert.equal(quality.sample(30), 'HIGH');
  assert.equal(quality.sample(30), 'BALANCED');
  for (let i = 0; i < 120; i++) quality.sample(40);
  assert.equal(quality.tier, 'LITE');
  for (let i = 0; i < 240; i++) quality.sample(8);
  assert.equal(quality.tier, 'LITE');
  assert.equal(quality.constrain({ width: 1920 }), 'LITE');
});

test('texture interface rejects missing, unprojected and unsafe inputs', () => {
  const base = 'https://example.org/home/';
  assert.equal(planetTextureURL({ projection: 'equirectangular', url: 'earth.webp' }, base), base + 'earth.webp');
  for (const spec of [null, { url: '/flat-planet.png' }, { projection: 'equirectangular', url: '' },
    { projection: 'equirectangular', url: 'javascript:alert(1)' }, { projection: 'equirectangular', url: 'file:///private' }]) {
    assert.throws(() => planetTextureURL(spec, base));
  }
});

test('every baseline planet is a lit 3D sphere with a tilted rotor and owned disposable resources', () => {
  for (const definition of Object.values(PLANETS)) {
    const model = createPlanetModel({ definition, quality: PLANET_QUALITY.HIGH, onInvalidate() {}, onAssetError(error) { throw error; } });
    const mesh = model.rotor.children[0];
    assert.equal(mesh.isMesh, true);
    assert.equal(mesh.geometry.type, 'SphereGeometry');
    assert.equal(mesh.material.type, 'MeshStandardMaterial');
    assert.equal(mesh.material.map, null);
    assert.equal(mesh.geometry.getAttribute('position').itemSize, 3);
    assert.equal(mesh.geometry.getAttribute('normal').itemSize, 3);
    assert.equal(mesh.geometry.getAttribute('color').count, mesh.geometry.getAttribute('position').count);
    assert.ok(Math.abs(model.rotor.parent.rotation.z - definition.axialTilt * Math.PI / 180) < 1e-10);
    let geometriesDisposed = 0, materialsDisposed = 0;
    mesh.geometry.addEventListener('dispose', () => geometriesDisposed++);
    mesh.material.addEventListener('dispose', () => materialsDisposed++);
    model.setQuality(PLANET_QUALITY.LITE);
    assert.equal(geometriesDisposed, 1);
    assert.equal(mesh.geometry.parameters.widthSegments, PLANET_QUALITY.LITE.segments);
    mesh.geometry.addEventListener('dispose', () => geometriesDisposed++);
    model.dispose();
    model.dispose();
    assert.equal(geometriesDisposed, 2);
    assert.equal(materialsDisposed, 1);
  }
});
