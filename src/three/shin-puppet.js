// Shin's puppet: poses, clips, expressions and springs. No WebGL here, so Node can test it.
// Angles are degrees in the rig's own axes: x = nod/pitch, y = tilt/roll, z = turn/yaw. Shin faces -y.

import { pace } from '../utils/shin-physics.js';

export const JOINTS = ['root', 'body', 'chest', 'head', 'earL', 'earR', 'tuft', 'charm', 'armL', 'handL', 'armR', 'handR', 'legL', 'footL', 'legR', 'footR',
  'tail0', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6', 'tail7'];
const TAIL = 8;

const FACE = { open: 1, wide: 0, wink: 0, arc: 1, pupil: 1, mouth: 0, round: 0, smile: 0, browLift: 0, browTilt: 0, blush: 0, spark: 1 };
export const EXPRESSIONS = {
  neutral: {},
  happy: { open: 0, arc: 1, mouth: .85, blush: .45, browLift: .012 },
  curious: { wide: .5, pupil: 1.08, browLift: .02, browTilt: .5, smile: .3 },
  excited: { wide: .8, pupil: 1.16, mouth: 1, browLift: .022, blush: .35, spark: 1.35 },
  sleepy: { open: .5, arc: .15, pupil: 1.06, browLift: .016, browTilt: -.7, blush: .2 },
  surprised: { wide: 1, pupil: .82, mouth: .55, round: 1, browLift: .03 },
  shy: { open: .72, blush: 1, browTilt: -.6, browLift: .008, smile: .5 },
  playful: { wink: 1, mouth: .6, browLift: .014, blush: .3, arc: 1 },
  guide: { mouth: .45, browLift: .012, smile: .6, spark: 1.15 },
  thinking: { open: .86, pupil: .95, browTilt: .9, browLift: .012, smile: -.25 },
  yawn: { open: .08, arc: -1, mouth: 1, round: .75, blush: .2 },
  resting: { open: 0, arc: -1, blush: .2, smile: .4 },
  bliss: { open: 0, arc: 1, blush: .85, smile: .9 },
  smug: { open: .58, pupil: 1.04, smile: 1, browTilt: .35, blush: .15 },
  whistle: { pupil: .95, mouth: .22, round: 1, browLift: .022 },
  squint: { open: .24, arc: .3, mouth: .2, round: .5, browTilt: -.5, browLift: .012 },
  sneeze: { open: 0, arc: 1, mouth: .95, round: .45, browLift: .02 },
  dizzy: { open: .7, wide: .3, pupil: .68, mouth: .4, round: .7, browTilt: -.55, browLift: .012 },
};

// Clip tracks are [seconds, a, b, c]. arm* = [lift, forward, twist]; ears = [droop, back]; tail = [lift, wag, curl]; hop = [x, y, squash].
// `faces` changes expression on the way. Every value then passes through a spring, which adds the overlap and follow-through.
export const CLIPS = {
  wave: { time: 2.1, face: 'happy', armL: [[0, 0, 0, 0], [.16, -14, 0, 0], [.42, 44, 46, 0], [1.65, 44, 46, 0], [2, 0, 0, 0]], handL: [[.4, 0, 0, 0], [.58, 34, 0, 0], [.80, -26, 0, 0], [1.02, 34, 0, 0], [1.24, -26, 0, 0], [1.46, 26, 0, 0], [1.7, 0, 0, 0]], head: [[0, 0, 0, 0], [.4, -4, 11, 0], [1.6, -4, 9, 0], [2, 0, 0, 0]], hop: [[0, 0, 0, 0], [.16, 0, -.03, -.05], [.4, 0, .05, .04], [.8, 0, 0, 0]] },
  present: { time: 2.6, face: 'guide', armL: [[0, 0, 0, 0], [.18, -12, -8, 0], [.46, 32, 26, 0], [1.2, 27, 22, 0], [1.5, 35, 28, 0], [2.2, 30, 24, 0], [2.55, 0, 0, 0]], handL: [[.3, 0, 0, 0], [.5, 18, 0, 0], [2.2, 14, 0, 0], [2.5, 0, 0, 0]], armR: [[0, 0, 0, 0], [.5, -10, 30, 0], [2.2, -10, 30, 0], [2.5, 0, 0, 0]], head: [[0, 0, 0, 0], [.4, 2, -9, 8], [2.1, 0, -7, 6], [2.5, 0, 0, 0]], body: [[0, 0, 0, 0], [.18, 0, -5, 0], [.5, 0, 7, 0], [2.2, 0, 6, 0], [2.5, 0, 0, 0]] },
  notice: { time: 1.1, face: 'surprised', hop: [[0, 0, 0, 0], [.1, 0, -.04, -.08], [.26, 0, .11, .08], [.55, 0, 0, 0]], ears: [[0, 0, 0], [.12, -12, -6], [.8, -9, -4], [1.05, 0, 0]], head: [[0, 0, 0, 0], [.2, -9, 0, 0], [.9, -4, 0, 0], [1.1, 0, 0, 0]], armL: [[0, 0, 0, 0], [.22, 26, 22, 0], [.8, 14, 14, 0], [1.1, 0, 0, 0]], armR: [[0, 0, 0, 0], [.22, 26, 22, 0], [.8, 14, 14, 0], [1.1, 0, 0, 0]] },
  lean: { time: 2.2, face: 'curious', body: [[0, 0, 0, 0], [.16, -5, 0, 0], [.5, 13, 0, 0], [1.7, 11, 0, 0], [2.1, 0, 0, 0]], head: [[0, 0, 0, 0], [.5, -6, 17, 0], [1.1, -6, 15, 0], [1.3, -6, -13, 0], [1.8, -4, -11, 0], [2.15, 0, 0, 0]], ears: [[0, 0, 0], [.4, -10, -5], [1.7, -8, -4], [2.1, 0, 0]], armR: [[0, 0, 0, 0], [.5, 30, 78, 0], [1.7, 28, 76, 0], [2.1, 0, 0, 0]] },
  bounce: { time: 1.7, face: 'excited', hop: [[0, 0, 0, 0], [.14, 0, -.06, -.12], [.32, 0, .16, .10], [.52, 0, -.03, -.09], [.70, 0, .14, .08], [.90, 0, -.02, -.07], [1.08, 0, .07, .04], [1.35, 0, 0, 0]], armL: [[0, 0, 0, 0], [.14, -16, 0, 0], [.32, 52, 40, 0], [.52, 18, 22, 0], [.70, 52, 40, 0], [.95, 18, 22, 0], [1.1, 34, 26, 0], [1.6, 0, 0, 0]], armR: [[0, 0, 0, 0], [.14, -16, 0, 0], [.32, 52, 40, 0], [.52, 18, 22, 0], [.70, 52, 40, 0], [.95, 18, 22, 0], [1.1, 34, 26, 0], [1.6, 0, 0, 0]], tail: [[0, 0, 0, 0], [.3, 18, 26, 0], [.6, 10, -26, 0], [.9, 18, 24, 0], [1.2, 8, -14, 0], [1.6, 0, 0, 0]] },
  spin: { time: 1.55, face: 'playful', root: [[0, 0, 0, 0], [.22, 0, 6, -34], [.95, -6, -10, 372], [1.2, 0, 0, 360]], turn: 360, hop: [[0, 0, 0, 0], [.2, 0, -.05, -.08], [.6, 0, .13, .06], [1.05, 0, 0, -.04], [1.3, 0, 0, 0]], armL: [[0, 0, 0, 0], [.2, -10, 30, 0], [.6, 52, -10, 0], [1.1, 34, 0, 0], [1.5, 0, 0, 0]], armR: [[0, 0, 0, 0], [.2, -10, 30, 0], [.6, 52, -10, 0], [1.1, 34, 0, 0], [1.5, 0, 0, 0]], tail: [[0, 0, 0, 0], [.3, 0, 34, 0], [.8, 12, -46, 0], [1.2, 6, 20, 0], [1.5, 0, 0, 0]] },
  think: { time: 2.8, face: 'thinking', armR: [[0, 0, 0, 0], [.4, 34, 84, 0], [2.3, 34, 84, 0], [2.7, 0, 0, 0]], handR: [[.4, 0, 0, 0], [.9, 14, 0, 0], [1.2, 0, 0, 0], [1.5, 14, 0, 0], [1.8, 0, 0, 0]], head: [[0, 0, 0, 0], [.4, -7, 12, -10], [1.5, -8, 12, -12], [2.3, -6, 10, -8], [2.7, 0, 0, 0]], tail: [[0, 0, 0, 0], [.7, 6, 16, 10], [1.5, 6, -14, 10], [2.3, 4, 12, 6], [2.7, 0, 0, 0]] },
  acknowledge: { time: 1.25, face: 'happy', head: [[0, 0, 0, 0], [.12, -7, 0, 0], [.32, 13, 5, 0], [.52, -4, 5, 0], [.72, 11, 5, 0], [1.1, 0, 0, 0]], hop: [[0, 0, 0, 0], [.14, 0, -.02, -.03], [.34, 0, .045, .03], [.7, 0, 0, 0]], ears: [[0, 0, 0], [.3, 8, 6], [.7, -4, 0], [1.1, 0, 0]] },
  cuddle: { time: 2.4, face: 'shy', head: [[0, 0, 0, 0], [.3, 9, 13, 0], [.9, 9, -9, 0], [1.5, 9, 12, 0], [2.1, 4, 4, 0], [2.4, 0, 0, 0]], armL: [[0, 0, 0, 0], [.4, 24, 82, 0], [1.9, 24, 82, 0], [2.3, 0, 0, 0]], armR: [[0, 0, 0, 0], [.4, 24, 82, 0], [1.9, 24, 82, 0], [2.3, 0, 0, 0]], ears: [[0, 0, 0], [.3, 16, 10], [1.9, 13, 8], [2.3, 0, 0]], tail: [[0, 0, 0, 0], [.5, 12, 22, 8], [1, 12, -20, 8], [1.5, 12, 20, 8], [2.3, 0, 0, 0]] },
  look: { time: 2.8, face: 'neutral', gaze: [[0, 0, 0], [.35, -.85, .1], [1.05, -.85, .15], [1.4, .8, .35], [2.2, .8, .3], [2.7, 0, 0]], head: [[0, 0, 0, 0], [.45, 0, -5, -24], [1.1, 0, -5, -24], [1.55, -7, 5, 24], [2.2, -7, 5, 22], [2.75, 0, 0, 0]] },
  twitch: { time: .7, earL: [[0, 0, 0, 0], [.07, 0, 17, 0], [.16, 0, -6, 0], [.25, 0, 14, 0], [.42, 0, 0, 0]] },
  swish: { time: 1.6, tail: [[0, 0, 0, 0], [.25, 8, -30, 0], [.65, 14, 38, 6], [1.05, 6, -18, 0], [1.5, 0, 0, 0]] },
  groom: { time: 3.1, face: 'happy', armR: [[0, 0, 0, 0], [.35, 36, 74, 0], [.6, 50, 70, 0], [.85, 34, 76, 0], [1.1, 50, 70, 0], [1.35, 34, 76, 0], [1.6, 50, 70, 0], [1.9, 34, 76, 0], [2.3, 40, 70, 0], [2.8, 0, 0, 0]], head: [[0, 0, 0, 0], [.35, 10, -13, -8], [.6, 6, -16, -8], [.85, 11, -12, -8], [1.1, 6, -16, -8], [1.35, 11, -12, -8], [1.6, 6, -16, -8], [2.3, 4, -8, 0], [2.9, 0, 0, 0]], earR: [[.3, 0, 0, 0], [.6, 0, -12, 0], [.85, 0, 5, 0], [1.1, 0, -12, 0], [1.35, 0, 5, 0], [1.6, 0, -12, 0], [2, 0, 0, 0]] },
  yawn: { time: 2.7, faces: [[0, 'yawn'], [1.8, 'sleepy']], head: [[0, 0, 0, 0], [.5, -12, 5, 0], [1.4, -15, 7, 0], [1.9, 5, 0, 0], [2.5, 0, 0, 0]], hop: [[0, 0, 0, 0], [.9, 0, 0, .07], [1.5, 0, 0, .06], [1.9, 0, 0, -.04], [2.4, 0, 0, 0]], armL: [[0, 0, 0, 0], [.5, 14, 56, 0], [1.6, 20, 62, 0], [2.3, 0, 0, 0]], ears: [[0, 0, 0], [.7, 14, 10], [1.6, 14, 10], [2.2, 0, 0]] },
  wobble: { time: 1.35, face: 'surprised', root: [[0, 0, 0, 0], [.14, 0, 15, 0], [.36, 0, -12, 0], [.6, 0, 8, 0], [.86, 0, -4, 0], [1.2, 0, 0, 0]], armL: [[0, 0, 0, 0], [.12, 46, 0, 0], [.3, 8, 0, 0], [.48, 46, 0, 0], [.66, 14, 0, 0], [1.1, 0, 0, 0]], armR: [[0, 0, 0, 0], [.12, 8, 0, 0], [.3, 46, 0, 0], [.48, 10, 0, 0], [.66, 40, 0, 0], [1.1, 0, 0, 0]], tail: [[0, 0, 0, 0], [.16, 14, -34, 0], [.4, 14, 34, 0], [.7, 8, -16, 0], [1.15, 0, 0, 0]] },
  pounce: { time: 1.7, face: 'excited', root: [[0, 0, 0, 0], [.2, 6, 5, 0], [.32, 6, -5, 0], [.44, 6, 5, 0], [.56, 6, -5, 0], [.72, -4, 0, 0], [1.1, 4, 0, 0], [1.6, 0, 0, 0]], hop: [[0, 0, 0, 0], [.2, 0, 0, -.12], [.56, 0, 0, -.13], [.76, 0, .2, .12], [1.02, 0, 0, -.1], [1.3, 0, 0, 0]], armL: [[0, 0, 0, 0], [.2, -8, 34, 0], [.56, -8, 34, 0], [.76, 48, 64, 0], [1.02, 10, 74, 0], [1.5, 0, 0, 0]], armR: [[0, 0, 0, 0], [.2, -8, 34, 0], [.56, -8, 34, 0], [.76, 48, 64, 0], [1.02, 10, 74, 0], [1.5, 0, 0, 0]], tail: [[0, 0, 0, 0], [.2, 16, 18, 0], [.32, 16, -18, 0], [.44, 16, 18, 0], [.56, 16, -18, 0], [.8, 26, 0, -8], [1.5, 0, 0, 0]] },
  paw: { time: 1.8, face: 'playful', armL: [[0, 0, 0, 0], [.24, 46, 30, 0], [.4, 18, 62, 0], [.62, 48, 26, 0], [.78, 18, 62, 0], [1, 44, 30, 0], [1.16, 16, 58, 0], [1.6, 0, 0, 0]], head: [[0, 0, 0, 0], [.24, -8, 8, 12], [.7, -4, 12, 14], [1.2, -6, 8, 12], [1.7, 0, 0, 0]], body: [[0, 0, 0, 0], [.4, 0, 5, 0], [1.2, 0, 5, 0], [1.7, 0, 0, 0]] },
  chase: { time: 2.6, face: 'playful', root: [[0, 0, 0, 0], [.4, 0, 8, 40], [.8, 0, 10, 62], [1.2, 0, -6, -36], [1.7, 0, -8, -52], [2.2, 0, 0, 0]], head: [[0, 0, 0, 0], [.4, 8, 0, 30], [.9, 10, 0, 34], [1.3, 8, 0, -30], [1.8, 10, 0, -32], [2.3, 0, 0, 0]], tail: [[0, 0, 0, 0], [.4, 8, -26, 12], [1, 14, 30, 16], [1.6, 10, -30, 14], [2.3, 0, 0, 0]] },
  stretch: { time: 2.4, face: 'happy', armL: [[0, 0, 0, 0], [.5, 56, 30, 0], [1.5, 60, 30, 0], [2.2, 0, 0, 0]], armR: [[0, 0, 0, 0], [.5, 56, 30, 0], [1.5, 60, 30, 0], [2.2, 0, 0, 0]], hop: [[0, 0, 0, 0], [.3, 0, -.02, -.05], [.8, 0, .04, .09], [1.5, 0, .04, .08], [1.9, 0, -.01, -.03], [2.3, 0, 0, 0]], head: [[0, 0, 0, 0], [.7, -12, 0, 0], [1.5, -13, 0, 0], [2.2, 0, 0, 0]], tail: [[0, 0, 0, 0], [.7, 22, 0, -12], [1.5, 22, 6, -12], [2.2, 0, 0, 0]] },
  sneeze: { time: 2.3, faces: [[0, 'curious'], [.3, 'squint'], [.92, 'sneeze'], [1.3, 'surprised'], [1.75, 'shy']], head: [[0, 0, 0, 0], [.3, -9, 0, 0], [.46, -5, 0, 0], [.84, -21, 4, 0], [.98, 25, 0, 0], [1.25, 7, 0, 0], [1.6, 4, 9, 0], [2.25, 0, 0, 0]], ears: [[0, 0, 0], [.82, 10, 8], [.98, -14, -10], [1.25, 12, 8], [2, 0, 0]], hop: [[0, 0, 0, 0], [.84, 0, .01, .06], [.98, 0, -.02, -.17], [1.16, 0, .06, .05], [1.5, 0, 0, 0]], armL: [[0, 0, 0, 0], [.84, 12, 34, 0], [.98, -14, 8, 0], [1.4, 26, 72, 0], [1.8, 26, 72, 0], [2.25, 0, 0, 0]], armR: [[0, 0, 0, 0], [.84, 12, 34, 0], [.98, -14, 8, 0], [1.4, 18, 40, 0], [2.2, 0, 0, 0]], tail: [[0, 0, 0, 0], [.84, 22, 0, -10], [1, -8, 34, 0], [1.3, 10, -22, 0], [2, 0, 0, 0]] },
  tailcheck: { time: 3.2, faces: [[0, 'curious'], [1.05, 'excited'], [1.5, 'surprised'], [2.05, 'thinking']], root: [[0, 0, 0, 0], [.5, 0, -3, 8], [1.15, 4, -5, 11], [1.42, 2, 8, 34], [1.9, 0, 0, 10], [2.8, 0, 0, 0]], head: [[0, 0, 0, 0], [.4, 10, 0, 2], [1.15, 16, -9, 4], [1.42, 14, 0, 8], [1.95, 2, 9, -6], [2.9, 0, 0, 0]], ears: [[0, 0, 0], [.4, -10, -5], [1.3, -10, -5], [1.6, 10, 6], [2.6, 0, 0]], armL: [[0, 0, 0, 0], [1, -6, 16, 0], [1.24, 42, 46, 0], [1.42, 4, 84, 0], [1.85, 14, 42, 0], [2.6, 0, 0, 0]], tail: [[0, 0, 0, 0], [.5, 6, 12, 0], [.85, 8, -14, 0], [1.2, 10, 12, 0], [1.48, 24, -48, 0], [1.95, 8, 20, 0], [2.8, 0, 0, 0]] },
  nudge: { time: 2.3, face: 'smug', body: [[0, 0, 0, 0], [.4, 6, 4, 0], [1.7, 8, 5, 0], [2.2, 0, 0, 0]], head: [[0, 0, 0, 0], [.35, 13, -7, 6], [1.65, 14, -5, 6], [2.2, 0, 0, 0]], armL: [[0, 0, 0, 0], [.32, 26, 44, 0], [.6, -8, 74, 0], [.85, 14, 56, 0], [1.1, -9, 76, 0], [1.35, 14, 56, 0], [1.6, -10, 78, 0], [2.2, 0, 0, 0]], tail: [[0, 0, 0, 0], [.5, 10, 16, 0], [1, 10, -16, 0], [1.6, 10, 16, 0], [2.2, 0, 0, 0]] },
  catch: { time: 3.1, faces: [[0, 'excited'], [.95, 'curious'], [2.05, 'surprised']], hop: [[0, 0, 0, 0], [.28, 0, -.05, -.11], [.6, 0, .17, .1], [.95, 0, 0, -.05], [1.3, 0, 0, 0]], head: [[0, 0, 0, 0], [.28, -12, 0, 0], [.62, -22, 0, 0], [1.15, 14, 7, 0], [1.75, 15, -7, 0], [2.2, 0, 0, 0], [2.6, 0, 11, 0], [3.05, 0, 0, 0]], armL: [[0, 0, 0, 0], [.28, -12, 20, 0], [.58, 62, 16, 0], [.8, 34, 88, 0], [1.9, 30, 88, 0], [2.2, 34, 22, 0], [2.6, 30, 10, 0], [3.05, 0, 0, 0]], armR: [[0, 0, 0, 0], [.28, -12, 20, 0], [.58, 62, 16, 0], [.8, 34, 88, 0], [1.9, 30, 88, 0], [2.2, 34, 22, 0], [2.6, 30, 10, 0], [3.05, 0, 0, 0]], ears: [[0, 0, 0], [.3, -12, -6], [1.8, -10, -5], [2.3, 12, 8], [3, 0, 0]], tail: [[0, 0, 0, 0], [.3, 18, 20, 0], [.7, 8, -30, 0], [1.4, 12, 12, 6], [2.2, 4, -14, 0], [3, 0, 0, 0]] },
  boo: { time: 2.2, face: 'playful', head: [[0, 0, 0, 0], [.2, -5, 0, 0], [.5, 0, 15, 0], [1, 0, -14, 0], [1.5, 0, 12, 0], [2.1, 0, 0, 0]], ears: [[0, 0, 0], [.2, -14, -6], [.5, 6, 0], [.75, -10, 0], [1, 6, 0], [1.25, -10, 0], [2, 0, 0]], tail: [[0, 0, 0, 0], [.4, 12, 34, 0], [.8, 12, -34, 0], [1.2, 12, 34, 0], [1.6, 10, -22, 0], [2.1, 0, 0, 0]] },
  shrug: { time: 1.8, face: 'smug', armL: [[0, 0, 0, 0], [.14, -8, 0, 0], [.42, 36, 14, 0], [1.05, 33, 14, 0], [1.6, 0, 0, 0]], armR: [[0, 0, 0, 0], [.14, -8, 0, 0], [.42, 36, 14, 0], [1.05, 33, 14, 0], [1.6, 0, 0, 0]], head: [[0, 0, 0, 0], [.42, 2, 14, 0], [1.05, 2, 12, 0], [1.7, 0, 0, 0]], hop: [[0, 0, 0, 0], [.14, 0, 0, -.04], [.42, 0, .02, .05], [1.05, 0, .01, .03], [1.5, 0, 0, 0]], ears: [[0, 0, 0], [.42, 9, 5], [1.6, 0, 0]] },
  shake: { time: 1.4, face: 'squint', root: [[0, 0, 0, 0], [.13, 4, 0, 20], [.29, 4, 0, -26], [.45, 4, 0, 26], [.61, 3, 0, -22], [.77, 2, 0, 14], [.95, 0, 0, -6], [1.25, 0, 0, 0]], head: [[0, 0, 0, 0], [.2, 6, 8, -14], [.36, 6, -8, 22], [.52, 6, 8, -22], [.68, 4, -6, 18], [.86, 2, 3, -8], [1.25, 0, 0, 0]], ears: [[0, 0, 0], [.2, 16, 0], [.36, -8, 0], [.52, 16, 0], [.68, -8, 0], [.86, 8, 0], [1.2, 0, 0]], tail: [[0, 0, 0, 0], [.2, 12, 40, 0], [.38, 12, -44, 0], [.56, 12, 40, 0], [.76, 8, -26, 0], [1.2, 0, 0, 0]] },
  dizzy: { time: 2.9, face: 'dizzy', head: [[0, 0, 0, 0], [.25, -8, 0, 0], [.5, 0, 14, 0], [.75, 10, 0, 0], [1, 0, -14, 0], [1.25, -8, 0, 0], [1.5, 0, 12, 0], [1.75, 8, 0, 0], [2, 0, -8, 0], [2.4, 0, 3, 0], [2.8, 0, 0, 0]], root: [[0, 0, 0, 0], [.6, 0, -9, 0], [1.15, 0, 8, 0], [1.7, 0, -6, 0], [2.2, 0, 3, 0], [2.8, 0, 0, 0]], gaze: [[0, 0, 0], [.25, 0, .9], [.5, .9, 0], [.75, 0, -.9], [1, -.9, 0], [1.25, 0, .8], [1.5, .8, 0], [1.75, 0, -.7], [2, -.5, 0], [2.6, 0, 0]], armL: [[0, 0, 0, 0], [.5, 34, 12, 0], [1.1, 16, 12, 0], [1.7, 30, 12, 0], [2.6, 0, 0, 0]], armR: [[0, 0, 0, 0], [.5, 14, 12, 0], [1.1, 34, 12, 0], [1.7, 14, 12, 0], [2.6, 0, 0, 0]], ears: [[0, 0, 0], [.5, 12, 6], [2, 10, 5], [2.7, 0, 0]] },
  doze: { time: 4.4, faces: [[0, 'sleepy'], [1.5, 'resting'], [2.42, 'surprised'], [2.95, 'sleepy']], head: [[0, 0, 0, 0], [.9, 13, 4, 0], [1.25, 8, 3, 0], [2.3, 27, 9, 0], [2.48, -11, 0, 0], [2.95, -3, 0, 0], [3.8, 15, 5, 0], [4.4, 0, 0, 0]], ears: [[0, 0, 0], [2.3, 13, 9], [2.48, -13, -7], [3, 6, 4], [4.3, 0, 0]], hop: [[0, 0, 0, 0], [2.3, 0, 0, -.05], [2.5, 0, .03, .07], [2.8, 0, 0, 0]] },
  hum: { time: 3.4, face: 'happy', head: [[0, 0, 0, 0], [.4, -5, 12, 0], [.9, -3, -12, 0], [1.4, -5, 12, 0], [1.9, -3, -12, 0], [2.4, -5, 11, 0], [2.9, -2, -6, 0], [3.35, 0, 0, 0]], body: [[0, 0, 0, 0], [.4, 0, -5, 0], [.9, 0, 5, 0], [1.4, 0, -5, 0], [1.9, 0, 5, 0], [2.4, 0, -4, 0], [3.2, 0, 0, 0]], hop: [[0, 0, 0, 0], [.4, 0, 0, -.03], [.65, 0, 0, .025], [.9, 0, 0, -.03], [1.15, 0, 0, .025], [1.4, 0, 0, -.03], [1.65, 0, 0, .025], [1.9, 0, 0, -.03], [2.4, 0, 0, 0]], tail: [[0, 0, 0, 0], [.4, 10, 24, 0], [.9, 10, -24, 0], [1.4, 10, 24, 0], [1.9, 10, -24, 0], [2.4, 8, 18, 0], [3.2, 0, 0, 0]] },
  dazzle: { time: 2.5, faces: [[0, 'squint'], [1.35, 'curious']], armL: [[0, 0, 0, 0], [.2, 56, 70, 0], [1.1, 54, 70, 0], [1.5, 44, 60, 0], [2.3, 0, 0, 0]], armR: [[0, 0, 0, 0], [.24, 48, 74, 0], [.95, 46, 74, 0], [1.35, 16, 40, 0], [2.1, 0, 0, 0]], head: [[0, 0, 0, 0], [.2, -3, -9, -20], [1.05, -2, -8, -20], [1.5, -3, 9, 0], [2.4, 0, 0, 0]], body: [[0, 0, 0, 0], [.2, -5, 0, 0], [1.1, -4, 0, 0], [1.7, 0, 0, 0]], ears: [[0, 0, 0], [.2, 12, 10], [1.2, 10, 8], [1.6, -8, -4], [2.3, 0, 0]] },
  nuzzle: { time: 2.4, face: 'bliss', head: [[0, 0, 0, 0], [.35, 3, 17, 6], [.85, -5, 6, 4], [1.3, 4, 18, 6], [1.8, -4, 9, 3], [2.35, 0, 0, 0]], body: [[0, 0, 0, 0], [.4, 0, 7, 0], [1.6, 0, 6, 0], [2.3, 0, 0, 0]], ears: [[0, 0, 0], [.3, 16, 11], [1.8, 14, 9], [2.3, 0, 0]], tail: [[0, 0, 0, 0], [.6, 16, 18, 8], [1.2, 16, -14, 8], [1.8, 12, 14, 4], [2.35, 0, 0, 0]] },
  swim: { time: 3, face: 'playful', root: [[0, 0, 0, 0], [.4, 16, 5, 0], [.9, 16, -5, 0], [1.4, 16, 5, 0], [1.9, 16, -5, 0], [2.4, 10, 2, 0], [2.9, 0, 0, 0]], head: [[0, 0, 0, 0], [.4, -14, 0, 0], [2.4, -10, 0, 0], [2.9, 0, 0, 0]], armL: [[0, 0, 0, 0], [.4, 34, 74, 0], [.9, 10, -30, 0], [1.4, 34, 74, 0], [1.9, 10, -30, 0], [2.4, 20, 30, 0], [2.9, 0, 0, 0]], armR: [[0, 0, 0, 0], [.4, 10, -30, 0], [.9, 34, 74, 0], [1.4, 10, -30, 0], [1.9, 34, 74, 0], [2.4, 20, 30, 0], [2.9, 0, 0, 0]], legL: [[0, 0, 0, 0], [.4, 24, 0, 0], [.65, -22, 0, 0], [.9, 24, 0, 0], [1.15, -22, 0, 0], [1.4, 24, 0, 0], [1.65, -22, 0, 0], [1.9, 24, 0, 0], [2.4, 0, 0, 0]], legR: [[0, 0, 0, 0], [.4, -22, 0, 0], [.65, 24, 0, 0], [.9, -22, 0, 0], [1.15, 24, 0, 0], [1.4, -22, 0, 0], [1.65, 24, 0, 0], [1.9, -22, 0, 0], [2.4, 0, 0, 0]] },
  brace: { time: 1.1, face: 'surprised', body: [[0, 0, 0, 0], [.1, 9, 0, 0], [.6, 6, 0, 0], [1, 0, 0, 0]], hop: [[0, 0, 0, 0], [.1, 0, 0, -.09], [.55, 0, 0, -.05], [.95, 0, 0, 0]], ears: [[0, 0, 0], [.1, 8, 16], [.6, 5, 10], [1, 0, 0]], armL: [[0, 0, 0, 0], [.1, 34, 10, 0], [.55, 26, 10, 0], [1, 0, 0, 0]], armR: [[0, 0, 0, 0], [.1, 34, 10, 0], [.55, 26, 10, 0], [1, 0, 0, 0]], tail: [[0, 0, 0, 0], [.12, 26, 0, 0], [.6, 16, 14, 0], [1.05, 0, 0, 0]] },
  innocent: { time: 2.6, face: 'whistle', gaze: [[0, 0, 0], [.3, -.8, .7], [1.2, -.8, .75], [1.55, .7, .7], [2.1, .7, .6], [2.5, 0, 0]], head: [[0, 0, 0, 0], [.35, -9, 7, -16], [1.2, -9, 7, -16], [1.6, -8, -7, 14], [2.1, -7, -6, 12], [2.55, 0, 0, 0]], tail: [[0, 0, 0, 0], [.6, 6, 18, 8], [1.3, 6, -16, 8], [2, 6, 14, 4], [2.55, 0, 0, 0]] },
};

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const ease = t => t * t * (3 - 2 * t);
/** Value of a keyed track at a time; outside the keys it holds. It passes through a key at speed while the motion carries on, and rests only where it turns or ends. */
export function sample(track, time) {
  const next = track.findIndex(key => key[0] > time);
  if (next === 0) return track[0].slice(1);
  if (next < 0) return track.at(-1).slice(1);
  const from = track[next - 1], to = track[next], span = to[0] - from[0], k = (time - from[0]) / span;
  const slope = (at, i) => {
    const a = track[at - 1], b = track[at], c = track[at + 1]; if (!a || !c) return 0;
    const before = (b[i] - a[i]) / (b[0] - a[0]), after = (c[i] - b[i]) / (c[0] - b[0]);
    return before * after <= 0 ? 0 : 2 * before * after / (before + after); // Harmonic mean: never overshoots a key.
  };
  return from.slice(1).map((value, j) => { const a = slope(next - 1, j + 1) * span, b = slope(next, j + 1) * span, d = to[j + 1] - value; return value + k * (a + k * (3 * d - 2 * a - b + k * (a + b - 2 * d))); });
}

// [cycles per second, damping]: loose parts are slower and ring longer.
const SPRINGS = { root: [2.6, .82], body: [2.8, .7], chest: [2.8, .7], head: [2.9, .66], earL: [3.6, .34], earR: [3.6, .34], tuft: [2.6, .22], charm: [1.9, .2], arm: [3.4, .62], hand: [4.2, .5], leg: [2.2, .5], foot: [2.6, .5] };

/** The same clip acted towards the other side. */
export function mirror(clip) {
  const flipped = { ...clip };
  for (const [name, track] of Object.entries(clip)) {
    if (!Array.isArray(track) || name === 'faces') continue;
    const other = /^(arm|hand|leg|foot|ear)[LR]$/.test(name) ? name.slice(0, -1) + (name.endsWith('L') ? 'R' : 'L') : name;
    if (!clip[other]) delete flipped[name];
    // Paws are keyed relative to their own side; everything on the centre line swaps sign.
    flipped[other] = track.map(([time, a, b, c]) => /^(arm|hand)/.test(name) || name === 'ears' ? [time, a, b, c] : name === 'tail' ? [time, a, -b, c] : name === 'gaze' || name === 'hop' ? [time, -a, b, c] : [time, a, -b, -c]).map(key => key.filter(value => value !== undefined && !Number.isNaN(value)));
  }
  return flipped;
}

export function createPuppet(random = Math.random) {
  const joints = Object.fromEntries(JOINTS.map(name => [name, { value: [0, 0, 0], speed: [0, 0, 0] }]));
  const reach = { L: 0, R: 0 }, hop = { value: [0, 0, 0], speed: [0, 0, 0] }, face = { ...FACE }, gaze = [0, 0];
  let clock = random() * 10, chat = 0, home = 0, facedX = 0, facedY = 0, clip = null, clipTime = 0, blinkAt = clock + 2, blinkTime = -1, blinkAgain = false, glide = 0, turned = 0, rest = 0, lean = 0, previousVX = 0, shown = 'neutral', asked = null, askedFor = 0, flickAt = clock + 1, calm = false, falling = 0, fold = 0, give = 0, course = 0, courseSpeed = 0, turns = null, circling = 0, circlingSpeed = 0;

  function spring(state, target, dt, [rate, damping]) {
    const w = rate * Math.PI * 2;
    for (let i = 0; i < 3; i++) {
      state.speed[i] += (w * w * ((target[i] || 0) - state.value[i]) - 2 * damping * w * state.speed[i]) * dt;
      state.value[i] += state.speed[i] * dt;
    }
  }
  function blink(dt, sleepy) {
    if (blinkTime < 0 && clock >= blinkAt) { blinkTime = 0; }
    if (blinkTime < 0) return 1;
    blinkTime += dt;
    const length = sleepy ? .42 : .17, k = blinkTime / length;
    if (k >= 1) {
      blinkTime = -1;
      blinkAgain = !blinkAgain && random() < .22;
      blinkAt = clock + (blinkAgain ? .09 : 2.1 + random() * 3.6);
      return 1;
    }
    return k < .4 ? 1 - ease(k / .4) : ease((k - .4) / .6);
  }

  const weight = { ground: 0, sit: 0, lie: 0, walk: 0, hang: 0 }; // How far Shin is into each way of touching the page; the rest is free flight.
  const pull = { ground: 0, sit: 0, lie: 0, walk: 0, hang: 0 };

  function step(dt, input) {
    clock += dt;
    const { vx = 0, vy = 0, look = [0, 0], mood = 'neutral', resting = false, pose = 'fly', stride = 0, heading = 0, facing = null, talking = false } = input;
    const settle = 1 - Math.exp(-dt * 9), grounded = pose !== 'fly' && pose !== 'fall';
    // Weight shifts from one pose to the next with a start and an end, never at once.
    const shift = (value, speed, goal, w) => { speed += (w * w * (goal - value) - 2 * w * speed) * dt; return [value + speed * dt, speed]; };
    const lying = weight.lie;
    for (const key in weight) [weight[key], pull[key]] = shift(weight[key], pull[key], +(key === 'ground' ? grounded : pose === key), pose === 'lie' || lying > .05 ? (key === 'lie' || key === 'sit' ? 6 : 15) : 15);
    // Going round something in depth: the body turns to face along the path, all the way round, and back by the nearest way. Whole turns are dropped where they do not show.
    // It comes out of a turn the way it was already going.
    if (facing === null) { turns = null; home ??= Math.round(course / 360 + clamp(courseSpeed / 700, -.3, .3)) * 360; } else home = null, turns ??= Math.round((course - facing) / 360) * 360;
    const heads = facing === null ? home : facing + turns;
    if (course || heads) [course, courseSpeed] = shift(course, courseSpeed, heads, 6.5);
    if (facing === null && Math.abs(course - heads) < .5) { course = courseSpeed = home = 0; joints.root.value[2] -= heads; }
    [circling, circlingSpeed] = shift(circling, circlingSpeed, +(facing !== null), 9);
    if (!calm && clock > flickAt) { // Ears and tail tip never keep quite still.
      flickAt = clock + 1.4 + random() * 3.6; const way = random() < .5 ? 1 : -1;
      if (random() < .6) joints[way > 0 ? 'earL' : 'earR'].speed[1] += way * 340; else for (let i = 4; i < TAIL; i++) joints['tail' + i].speed[2] += way * (90 + i * 34);
    }
    falling += ((pose === 'fall') - falling) * settle;
    give *= Math.exp(-dt * 6.5); fold += (give - fold) * (1 - Math.exp(-dt * 34)); // Knees: they take the landing at once and straighten slowly.
    chat += (talking - chat) * settle;
    const { ground, sit, lie, walk, hang } = weight, air = 1 - ground, nap = resting ? lie : 0, sinking = clamp(vy / 300, -1, 1) * air * (1 - glide), low = pose === 'lie' ? lie * (1 - lie) * 3.4 : 0; // On the way down to lying the knees fold first.
    const speed = Math.hypot(vx, vy), follow = 1 - Math.exp(-dt * 7);
    const gliding = pose === 'fly' ? clamp((speed - 110) / 330, 0, 1) : 0; glide += (gliding - glide) * (gliding < glide && pose === 'fly' ? 1 - Math.exp(-dt * 4) : follow); // Straightens up out of a glide without a snap.
    rest += ((resting && !grounded ? 1 : 0) - rest) * (1 - Math.exp(-dt * 1.8));
    const push = clamp((vx - previousVX) / Math.max(dt, .001) / 2600, -1, 1); previousVX = vx;
    lean += (push - lean) * follow;
    const side = clamp(vx / 420, -1, 1), rise = clamp(vy / 600, -1, 1), t = clock, beatOf = Math.sin(t * 5.3), phrase = Math.sin(t * 2.1); facedX += (look[0] - facedX) * settle; facedY += (look[1] - facedY) * settle; turned += (look[0] - turned) * (1 - Math.exp(-dt * 2.6)); // Eyes go first, then the head, and the body last.
    const awake = (1 - rest) * (resting ? .25 : 1);
    const track = name => clip?.[name] ? sample(clip[name], clipTime) : [0, 0, 0];
    const target = Object.fromEntries(JOINTS.map(name => [name, [0, 0, 0]]));
    const add = (name, x = 0, y = 0, z = 0) => { const v = target[name]; v[0] += x; v[1] += y; v[2] += z; };

    const pitch = glide * (30 * Math.abs(side) + 12 * rise), yaw = glide * side * 48 + (1 - glide) * awake * turned * 22 * (1 - lie * .6) * (1 - walk) + walk * heading * 48, bend = (ground * (1 + sit * .5) + air * (1 - glide) * .8) * (1 - lie) * awake;
    add('root', pitch + rest * 5 + lie * 80 - sit * 4 + hang * 6 + fold * 9 + circling * 15, bend * (Math.sin(t * .43) * 2.6 + Math.sin(t * .71 + 2) * 1.9) + turned * 5 * air * (1 - glide) * awake + lean * 13 * air + Math.sin(t * 1.1) * awake * (3.4 * air * (1 - glide * .6) + .6 * ground) + walk * Math.sin(stride * Math.PI * 2) * 5 + sit * awake * Math.sin(t * .62) * 2.6, yaw * (1 - circling) + course);
    add('body', Math.sin(t * 1.9) * (1.4 + bend * .9), -bend * Math.sin(t * .43 - .5) * 2.4, bend * Math.sin(t * .53) * 3);
    add('chest', Math.sin(t * 1.9 + .5) * (1.6 + bend * 1.2) + glide * 6 + lie * 22, 0, 0);
    add('body', chat * (1 + beatOf) * 1.6, chat * phrase * 3.4, 0); add('head', chat * beatOf * 3.4, -chat * phrase * 6.5, 0); // Talks with the whole body.
    add('head', -lie * (resting ? 82 : 94) + sit * 4 - pitch * .92 - facedY * 25 * awake + rest * (11 + Math.sin(t * 1.25) * 2), -lean * 9 + Math.sin(t * .9) * 1.8 + rest * 9, awake * facedX * (27 - glide * 33 * clamp(facedX * side * 6, -1, 1)) * (1 - circling) - yaw * .35 * glide * (1 - circling) - walk * heading * 12 - circling * Math.sin(course * Math.PI / 180) * 34);
    const flutter = Math.sin(t * 9) * glide;
    for (const [name, s] of [['L', 1], ['R', -1]]) {
      const lead = s * side > 0 ? 1 : 0, wave = Math.sin(t * 2.1 + s * .9), tell = chat * (1 - lie) * Math.max(0, .35 + s * phrase);
      arm(name, s, (1 - glide) * awake * (13 + wave * (7 + bend * 3)) + tell * (30 + beatOf * 12) + Math.max(0, sinking) * 22 + low * 10 + glide * (lead ? 34 : 6) + rest * 12 - (sit * 16 + walk * 10) * awake + lie * 96 + falling * 40 + hang * 52 + fold * 30, (1 - glide) * 6 + tell * 44 + glide * (lead ? 66 : -46) + rest * 78 + sit * 34 + lie * 14 + hang * 40 + walk * Math.sin(stride * Math.PI * 2) * s * 34, 0);
      add('hand' + name, 0, -s * (wave * 5 + glide * (lead ? 10 : -14)), 0);
      const kick = Math.max(0, Math.sin(t * .37 + 1)) * Math.sin(t * 5.2 + (s > 0 ? 0 : Math.PI)) * 20 * awake;
      add('leg' + name, -low * 40 - sinking * 16 + air * ((1 - glide) * (s > 0 ? 20 : -3) + Math.sin(t * 1.7 + s * 1.3) * (6 + 9 * (1 - glide)) * awake + glide * (34 + s * 6) + flutter * 4 * s - rest * 26) - falling * 24 - sit * (66 + kick) + lie * 26 - fold * (1 - sit) * 46, 0, s * sit * 10);
      add('foot' + name, low * 40 + air * (10 + glide * 28 - rest * 16) - sit * 8 + lie * 30 + falling * 16 + fold * (1 - sit) * 46, 0, 0);
      const ears = track('ears');
      add('ear' + name, glide * 10 + ears[1] || 0, s * (glide * 11 + rest * 15 + ears[0] + Math.sin(t * .7 + s) * 1.2 - chat * beatOf * 3.5), 0);
      const extra = track('arm' + name); arm(name, s, extra[0], extra[1], extra[2]);
      reach[name] += (clamp(extra[0] / 50, 0, 1) * .42 + glide * lead * .3 - reach[name]) * follow * 1.6;
      const wrist = track('hand' + name); add('hand' + name, wrist[1], -s * wrist[0], 0);
    }
    function arm(name, s, lift, forward, twist) { add('arm' + name, twist, -s * lift, -s * forward); }
    add('tuft', glide * 16 + Math.sin(t * 2.3) * 3, -side * glide * 14, 0);
    add('charm', -pitch * .8 - lie * 16 + Math.sin(t * 1.6) * 3, -lean * 26 - side * glide * 10, 0);

    const [tailLift, tailWag, tailCurl] = track('tail');
    for (let i = 0; i < TAIL; i++) {
      const k = i / (TAIL - 1), grow = .35 + k * .9, wave = Math.sin(t * (1.55 + glide * 3.4) - i * .62);
      // At speed the S-curve opens and streams behind the body; at rest it wraps round the front.
      add('tail' + i,
        tailLift * .22 + wave * 1.5 * grow * awake + (i < 2 ? -glide * 8 - rise * glide * 10 : 0) - rest * (i < 3 ? 4 : 0) + falling * 9 * grow + (walk + lie * .8) * (i < 3 ? 8 : 2),
        tailCurl * grow + glide * [0, 4, 16, 24, 18, 4, -8, -10][i] + rest * [0, 0, 8, 22, 22, 10, 4, 4][i],
        wave * (4.6 + glide * 3) * grow * (awake * .8 + .2) + tailWag * .34 * grow + glide * [30 + side * 18, 22 + side * 12, 14 + side * 8, 4, 0, 0, 0, 0][i] + walk * Math.max(0, heading) * [50, 36, 24, 6, 0, 0, 0, 0][i] - lean * 6 - rest * [30, 18, 12, 6, 4, 2, 0, 0][i]);
    }
    for (const name of ['root', 'body', 'chest', 'head', 'earL', 'earR', 'legL', 'legR', 'footL', 'footR']) if (clip?.[name]) add(name, ...track(name));

    for (const name of JOINTS) {
      const state = joints[name], tail = name.startsWith('tail') ? +name[4] : -1;
      if (walk > .02 && /^(leg|foot)/.test(name)) { // Feet that carry weight follow the ground exactly: a spring would make them skate.
        const [thigh, lift] = pace(stride + (name.endsWith('R') ? .5 : 0));
        target[name][0] += ((name.startsWith('leg') ? thigh : -thigh + lift) - target[name][0]) * walk;
        if (walk > .9) { state.speed.fill(0); for (let i = 0; i < 3; i++) state.value[i] += (target[name][i] - state.value[i]) * (1 - Math.exp(-dt * 60)); continue; }
      }
      spring(state, target[name], dt, tail >= 0 ? [2.7 - tail * .17, .42] : SPRINGS[name] || SPRINGS[name.slice(0, -1)]);
    }
    const jump = track('hop');
    spring(hop, [jump[0], jump[1] + air * ((Math.sin(t * 1.9) * .062 + Math.sin(t * 1.17) * .03) * awake * (1 - glide * .7) - rest * .05), jump[2] + Math.sin(t * (rest + nap > .5 ? 1.25 : 2.05) + .8) * (.012 + ground * .006 + nap * .024)], dt, [4.6, .5]);

    const acted = clip?.faces ? clip.faces.findLast(key => key[0] <= clipTime)[1] : clip?.face === 'neutral' ? null : clip?.face;
    // An act changes the face at once; the mood underneath has to last, or the face would flicker between two acts with the same one.
    const acting = acted && clipTime < clip.time - .25 ? acted : null;
    if (acting || mood !== asked) { asked = acting ? null : mood; askedFor = 0; }
    askedFor += dt; if (acting) shown = acting; else if (askedFor > .3) shown = mood;
    const wanted = { ...FACE, ...EXPRESSIONS[shown] }; if (chat > .1) wanted.mouth = Math.max(wanted.mouth, chat * (.3 + .3 * Math.sin(t * 13) + .2 * Math.sin(t * 7.3)));
    for (const key in FACE) face[key] += (wanted[key] - face[key]) * (1 - Math.exp(-dt * (key === 'arc' ? 30 : 13)));
    const eyes = clip?.gaze ? track('gaze') : look, quick = 1 - Math.exp(-dt * 11);
    gaze[0] += (clamp(eyes[0], -1, 1) * .17 - gaze[0]) * quick; gaze[1] += (clamp(eyes[1], -1, 1) * .13 - gaze[1]) * quick;
    face.lid = blink(dt, mood === 'sleepy');

    if (clip) {
      clipTime += dt;
      if (clipTime >= clip.time) {
        // A full turn ends where it began: unwind it without moving the body.
        if (clip.turn) { joints.root.value[2] -= clip.turn; }
        clip = null;
      }
    }
  }

  /** A turn cut short goes on the short way round instead of spinning back. */
  const unwind = () => { if (clip?.turn && joints.root.value[2] > clip.turn / 2) joints.root.value[2] -= clip.turn; };

  return {
    joints, face, gaze, hop, reach, weight,
    get clip() { return clip?.name || null; },
    get glide() { return glide; },
    /** Plays a clip now. Returns false for an unknown name. */
    play(name, mirrored = false) {
      if (!CLIPS[name]) return false;
      unwind();
      clip = { ...(mirrored && !CLIPS[name].turn ? mirror(CLIPS[name]) : CLIPS[name]), name }; clipTime = 0;
      return true;
    },
    stop() { unwind(); clip = null; },
    /** Eyes that move on to something else blink on the way. */
    blink() { if (blinkTime < 0) blinkAt = clock; },
    /** Ears up: something caught Shin's attention. */
    perk() { joints.earL.speed[1] -= 260; joints.earR.speed[1] += 260; joints.head.speed[0] -= 60; joints.tuft.speed[0] -= 200; },
    /** Weight arriving on (or leaving) a ledge, px/s: the body gives, then ears, tail, charm and head catch up. */
    impact(speed) {
      const hit = clamp(speed / 520, -1, 1.2); give = Math.max(give, hit);
      hop.speed[2] -= hit * 9; joints.head.speed[0] += hit * 210; joints.body.speed[0] += hit * 60; joints.tuft.speed[0] += hit * 420; joints.charm.speed[0] -= hit * 420;
      for (const [name, s] of [['earL', 1], ['earR', -1]]) joints[name].speed[1] += s * hit * 330;
      for (let i = 0; i < TAIL; i++) joints['tail' + i].speed[0] += hit * (70 + i * 26);
    },
    update(dt, input = {}) {
      const total = clamp(dt, 0, .25), { vx = 0 } = input, before = previousVX, now = { ...input };
      // The speed builds up over the slices: all of it in the first one would read as a knock.
      for (let left = total; left > 1e-5;) { const slice = Math.min(left, 1 / 120); left -= slice; now.vx = vx + (before - vx) * Math.max(0, left) / total; step(slice, now); }
    },
    /** Jumps straight to the settled pose: used when motion is reduced. */
    settle(input = {}) { calm = true; for (let i = 0; i < 240; i++) step(1 / 60, input); calm = false; face.lid = 1; blinkTime = -1; },
  };
}
