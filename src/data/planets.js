export const PLANET_ORDER = ['earth', 'venus', 'mars'];

const map = (name, ...sizes) => ({ projection: 'equirectangular', url: `./assets/planets/${name}-{size}.webp`, sizes });

// Maps: NASA Blue Marble, VIIRS clouds and city lights; Viking and MOLA for Mars. Venus is a procedural cloud deck (see docs/PROJECT_CONTEXT.md).
// `colours` only drive the fallback material. `pitch` turns the pole away from the viewer for framing; it is not an axial tilt.
// Rotation speeds are illustrative, not a time-scale simulation.
export const PLANETS = {
  earth: {
    title: 'EARTH', name: 'Trái Đất',
    lede: 'Từ hành tinh xanh của chúng ta, bắt đầu hành trình khám phá khoa học qua năm không gian học tập tương tác của EduLab.',
    axialTilt: 23.44, pitch: -34, angularVelocity: .032, cloudDrift: .0006, cloudPhase: .8, phase: 3.05,
    colours: ['#154879', '#457e68', '#dce7df'], roughness: .72,
    sunlight: 2.15, softness: .07,
    atmosphere: { colour: '#4f9dff', opacity: 1.15, scale: 1.05, haze: .8 },
    texture: map('earth-surface', 1024, 2048, 4096),
    layers: { clouds: map('earth-clouds', 1024, 2048, 4096), lights: map('earth-lights', 1024, 2048) },
  },
  venus: {
    title: 'VENUS', name: 'Sao Kim',
    lede: 'Một thế giới nóng rực sau lớp mây dày. Khơi gợi câu hỏi, quan sát hiện tượng và khám phá khoa học cùng EduLab.',
    axialTilt: 177.36, pitch: 24, angularVelocity: .022, phase: 1.8,
    colours: ['#a8784b', '#d6b380', '#eee0b8'], roughness: .95,
    sunlight: 1.3, softness: .28,
    atmosphere: { colour: '#f0c987', opacity: .7, scale: 1.05, haze: .7 },
    texture: map('venus-surface', 1024, 2048, 4096),
  },
  mars: {
    title: 'MARS', name: 'Sao Hỏa',
    lede: 'Hành tinh đỏ với những sa mạc và núi lửa khổng lồ. Tiếp tục hành trình tìm hiểu vũ trụ qua các phòng Lab của EduLab.',
    axialTilt: 25.19, pitch: -30, angularVelocity: .03, phase: 2.9,
    colours: ['#793f2e', '#bd7651', '#dcb590'], roughness: .92,
    sunlight: 2.5, softness: .02,
    atmosphere: { colour: '#e2946a', opacity: .55, scale: 1.035, haze: .4 },
    texture: map('mars-surface', 1024, 2048, 4096),
    layers: { relief: map('mars-normal', 1024, 2048) },
  },
};

export const PLANET_SCENE = {
  camera: { fov: 22, distance: 25.6, near: .1, far: 100 },
  lights: { ambient: .65, key: 3.2, keyPosition: [-5, 9, 1.6], nightPosition: [-9, 5, -9] },
  dawnSeconds: 3.4,
  parallax: .7,
  transitionRate: 4.4,
  maxFPS: 60,
};
