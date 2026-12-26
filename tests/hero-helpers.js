export const readPlanetScene = page => page.evaluate(async () =>
  (await import('/src/modules/planet-hero.js')).getPlanetHeroState());
