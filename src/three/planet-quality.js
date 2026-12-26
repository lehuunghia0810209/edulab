export const PLANET_QUALITY = {
  HIGH: { dpr: 2, segments: 160, rings: 96, texture: 4096, atmosphere: true },
  BALANCED: { dpr: 1.75, segments: 128, rings: 72, texture: 2048, atmosphere: true },
  LITE: { dpr: 1, segments: 96, rings: 56, texture: 1024, atmosphere: false },
};
const ORDER = ['LITE', 'BALANCED', 'HIGH'];

export function selectPlanetQuality({ width, saveData = false, memory = 8, cores = 8 }) {
  // Phones are not LITE by width alone: their dense screens need the sharper maps. Safari hides memory and reports 4 cores on iPhone.
  if (saveData || memory <= 4 || cores < 4) return 'LITE';
  return width >= 1280 && cores >= 8 ? 'HIGH' : 'BALANCED';
}

export function createPlanetQualityController(environment) {
  let tier = selectPlanetQuality(environment);
  let samples = 0, total = 0;
  return {
    get tier() { return tier; },
    constrain(nextEnvironment) {
      const cap = selectPlanetQuality(nextEnvironment);
      if (ORDER.indexOf(cap) < ORDER.indexOf(tier)) tier = cap;
      samples = total = 0;
      return tier;
    },
    resetSamples() { samples = total = 0; },
    sample(frameMs) {
      // A gap over 250 ms is a stalled or throttled page, not a slow GPU.
      if (!Number.isFinite(frameMs) || frameMs <= 0 || frameMs > 250) return tier;
      total += frameMs;
      if (++samples < 120) return tier;
      const average = total / samples;
      // Downgrade only: avoid resolution oscillation after short stalls or resize.
      if (tier === 'HIGH' && average > 24) tier = 'BALANCED';
      else if (tier === 'BALANCED' && average > 34) tier = 'LITE';
      samples = total = 0;
      return tier;
    },
  };
}
