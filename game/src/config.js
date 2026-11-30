// Monsoon Fists — tuning and fighter definitions.
// One file, one job: every number the fight runs on lives here so the
// other files only read it. Two original fighters, no borrowed characters.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 604;
export const GRAVITY = 0.85;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;

// A move: how long it takes to come out, how long it can hit, how long it
// leaves you open, how far it reaches, how hard it hits. Height is what it
// beats: 'high' is blocked standing, 'low' must be blocked crouching,
// 'mid' is blocked either way. chip is the damage a block still takes.
export const MOVES = {
  jab:    { name: 'Jab',        damage: 5,  chip: 1, range: 64,  height: 'high', startup: 5,  active: 3, recovery: 9,  push: 3,  hitstun: 11, blockstun: 7,  meter: 7,  lunge: 26 },
  heavy:  { name: 'Heavy Blow', damage: 11, chip: 2, range: 82,  height: 'mid',  startup: 11, active: 4, recovery: 16, push: 7,  hitstun: 17, blockstun: 11, meter: 12, lunge: 34 },
  sweep:  { name: 'Sweep',      damage: 8,  chip: 1, range: 96,  height: 'low',  startup: 13, active: 4, recovery: 20, push: 5,  hitstun: 20, blockstun: 12, meter: 10, lunge: 30 },
  upper:  { name: 'Rising Cut', damage: 13, chip: 2, range: 58,  height: 'mid',  startup: 9,  active: 6, recovery: 22, push: 9,  hitstun: 22, blockstun: 13, meter: 14, lunge: 6, launch: 11 },
  special:{ name: 'Storm Bolt', damage: 14, chip: 3, range: 0,   height: 'mid',  startup: 14, active: 2, recovery: 24, push: 8,  hitstun: 18, blockstun: 12, meter: -50, lunge: 0, projectile: true },
};

export const FIGHTERS = [
  {
    id: 'bayu',
    name: 'BAYU',
    title: 'Storm Dancer',
    blurb: 'A temple courier who fights in the monsoon. Fast feet, long reach, a gale at his call.',
    body: '#1fb6a6', dark: '#0d6e63', light: '#8ff5e6', accent: '#ffd166',
    skin: '#c98d5f', cloth: '#0f766e', sash: '#ffd166',
    walk: 4.6, jump: -15.5, weight: 1.0,
    reach: 1.08, power: 0.95, speed: 1.12,
    specialName: 'Gale Bolt', specialColor: '#7fe7d8',
  },
  {
    id: 'kirana',
    name: 'KIRANA',
    title: 'Ember Keeper',
    blurb: 'Keeper of the shrine lanterns. Slow, heavy hands — every blow falls like a brazier.',
    body: '#e4572e', dark: '#8f2d12', light: '#ffb199', accent: '#ffe066',
    skin: '#e8b48c', cloth: '#7c2d12', sash: '#ffe066',
    walk: 3.9, jump: -14.5, weight: 1.15,
    reach: 0.96, power: 1.18, speed: 0.94,
    specialName: 'Ember Bolt', specialColor: '#ffb347',
  },
];

export const STAGE = {
  name: 'Rain-Slick Shrine Roof',
  skyTop: '#1b2a4a',
  skyMid: '#3a4a6b',
  skyLow: '#7a6a72',
  roof: '#2b1d33',
  roofEdge: '#4a2f45',
  lantern: '#ffb347',
};
