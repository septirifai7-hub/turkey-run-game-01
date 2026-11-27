// config.js — Gobble's Great Escape: every tunable number in one place.
// The turkey runs from the farmyard, through the barn and the kitchen, to the
// woods. One file holds the world size, the stages, the speeds and the palette
// so tuning never means hunting through the simulation.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// The world is one long strip, 8400 px wide. The camera follows the turkey.
export const WORLD_W = 8400;
export const WORLD_H = 800;

// Playable band: the turkey and the farmer move between these y values.
export const LANE_TOP = 150;
export const LANE_BOTTOM = 730;

// Stages, by world x. The kitchen is where the ovens live.
export const STAGES = [
  { name: 'FARMYARD', from: 0, to: 2400, banner: 'THE FARMYARD — run, Gobble, run!' },
  { name: 'BARN', from: 2400, to: 4800, banner: 'THE BARN — the farmer is faster now!' },
  { name: 'KITCHEN', from: 4800, to: 7200, banner: 'THE KITCHEN — mind the ovens!' },
  { name: 'WOODS', from: 7200, to: 8400, banner: 'THE WOODS — freedom is close!' },
];
export const ESCAPE_X = 8200;

export const TURKEY = {
  radius: 20,
  walkSpeed: 265,
  dashSpeed: 540,
  dashTime: 0.28,
  dashCooldown: 1.2,
  jumpVelocity: -520,
  gravity: 1500,
  maxFall: 700,
};

export const FARMER = {
  radius: 24,
  baseSpeed: 228,
  speedPerStage: 14,
  lungeSpeed: 400,
  lungeTime: 0.5,
  lungeCooldown: 2.2,
  catchDistance: 38,
  throwInterval: 2.4,
  throwIntervalPerStage: 0.3,
  minThrowInterval: 1.35,
  knifeSpeed: 430,
};

export const KNIFE = { radius: 13, spin: 14 };
export const OVEN = { blastReach: 300, blastWidth: 170, warnTime: 0.7, blastTime: 1.3, idleTime: 3.4 };
export const LIVES_START = 3;
export const SCORE = { corn: 50, pie: 100, feather: 10, escapeBonus: 1000 };

// Autumn palette: warm browns, golds and deep greens, no neon anywhere.
export const PALETTE = {
  grass: '#7a9b4e',
  grassDark: '#5f7f3c',
  dirt: '#b98a52',
  dirtDark: '#9c7442',
  barnWood: '#8a5a33',
  barnWoodDark: '#6e4525',
  kitchenFloor: '#d8c9a3',
  kitchenTile: '#c9b586',
  woodsFloor: '#4d6b35',
  hay: '#e3b94e',
  hayDark: '#c99a2e',
  ovenBody: '#3a3a40',
  ovenGlow: '#ff7a1a',
  knifeBlade: '#dfe6ea',
  knifeHandle: '#5a3a22',
  turkeyBrown: '#8a5a2b',
  turkeyDark: '#6b4420',
  turkeyCream: '#f2e3c2',
  farmerShirt: '#c94f32',
  farmerOveralls: '#3e5f8a',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9a441',
  hudBg: 'rgba(40, 26, 12, 0.72)',
  hudText: '#ffe9b0',
};
