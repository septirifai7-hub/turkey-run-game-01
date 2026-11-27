// main.js — Gobble's Great Escape: the state machine and the game loop.
// States: title -> playing -> paused, and playing -> caught | escaped.
// The loop clamps dt so a slow frame never teleports anything, and a
// try/catch around the update records window.__gameError without freezing
// the game, so one simulation bug can never lock the screen.

import { VIEW_W, VIEW_H, ESCAPE_X, LIVES_START, SCORE, STAGES } from './config.js';
import { createWorld, stageAt, updateCamera, updateParticles } from './world.js';
import { createTurkey, updateTurkey, hurtTurkey } from './turkey.js';
import { createFarmer, updateFarmer, stunFarmer } from './farmer.js';
import { updateHazards, resolveObstacles } from './hazards.js';
import { installInput, wasPressed, endFrameInput } from './input.js';
import { initAudio, toggleMute, sfx } from './audio.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { dist } from './random.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shotName = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

installInput();
window.__gameError = null;
window.__shotReady = false;

const game = {
  state: 'title',
  world: createWorld(seed),
  turkey: createTurkey(),
  farmer: createFarmer(),
  lives: LIVES_START,
  bestDistance: 0,
  time: 0,
  frozen: false,
  seed,
};

try {
  game.bestDistance = Number(window.localStorage.getItem('gobble-best') || 0) || 0;
} catch {
  game.bestDistance = 0;
}

function saveBest() {
  try {
    window.localStorage.setItem('gobble-best', String(game.bestDistance));
  } catch { /* best score is a nicety, never fatal */ }
}

function startRun() {
  game.world = createWorld(seed + Math.floor(Math.random() * 100000));
  game.turkey = createTurkey();
  game.farmer = createFarmer();
  game.lives = LIVES_START;
  game.state = 'playing';
  game.frozen = false;
  game.world.stageBanner = STAGES[0].banner;
  game.world.bannerTime = 2.5;
  sfx.gobble();
}

function onHurt(kind) {
  const t = game.turkey;
  if (t.invulnerable > 0 || game.state !== 'playing') return;
  game.lives -= 1;
  hurtTurkey(t);
  game.world.spawnFeathers(t.x, t.y, 12);
  sfx.hurt();
  if (kind === 'farmer') stunFarmer(game.farmer);
  if (game.lives <= 0) {
    game.state = 'caught';
    sfx.caught();
    noteDistance();
  }
}

function noteDistance() {
  const d = Math.floor(game.turkey.x / 10);
  if (d > game.bestDistance) {
    game.bestDistance = d;
    saveBest();
  }
}

function update(dt) {
  game.time += dt;
  const w = game.world;

  if (game.state === 'title') {
    updateParticles(w, dt);
    updateCamera(w, game.turkey.x);
    return;
  }
  if (game.state !== 'playing') {
    updateParticles(w, dt);
    return;
  }

  if (w.bannerTime > 0) w.bannerTime -= dt;

  updateTurkey(game.turkey, dt, w);
  resolveObstacles(w.hazards, game.turkey);
  updateFarmer(game.farmer, game.turkey, dt, w.stageIndex, w);
  updateHazards(w.hazards, dt, game.turkey, w, onHurt);

  // The farmer grabs the turkey.
  if (
    game.turkey.invulnerable <= 0 &&
    dist(game.farmer.x, game.farmer.y, game.turkey.x, game.turkey.y) < 38
  ) {
    onHurt('farmer');
  }

  // Stage changes: banner and a little fanfare.
  const idx = stageAt(game.turkey.x);
  if (idx !== w.stageIndex) {
    w.stageIndex = idx;
    w.stageBanner = STAGES[idx].banner;
    w.bannerTime = 2.5;
    sfx.stage();
  }

  // Freedom: reach the far side of the woods.
  if (game.turkey.x >= ESCAPE_X) {
    game.state = 'escaped';
    w.score += SCORE.escapeBonus;
    sfx.win();
    noteDistance();
  }

  updateCamera(w, game.turkey.x);
  updateParticles(w, dt);
}

function handleKeys() {
  if (wasPressed('Enter')) {
    initAudio();
    if (game.state === 'title' || game.state === 'caught' || game.state === 'escaped') {
      startRun();
    }
  }
  if (wasPressed('KeyR') && game.state !== 'title') startRun();
  if (wasPressed('KeyP') && (game.state === 'playing' || game.state === 'paused')) {
    game.state = game.state === 'playing' ? 'paused' : 'playing';
  }
  if (wasPressed('KeyM')) toggleMute();
  if (wasPressed('Space') || wasPressed('ArrowUp')) initAudio();
}

let last = performance.now();
let frames = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  try {
    handleKeys();
    if (!game.frozen) update(dt);
    render(ctx, game, game.time);
  } catch (err) {
    window.__gameError = String(err && err.message ? err.message : err);
  } finally {
    endFrameInput();
  }
  frames += 1;
  if (shotName && frames === 3) window.__shotReady = true;
  if (!shotName && frames === 3) window.__shotReady = true;
}

// A plain summary for play-testing from the console or CDP.
window.__game = game;
window.__summary = () => ({
  state: game.state,
  score: game.world.score + Math.floor(game.turkey.x / 10),
  distance: Math.floor(game.turkey.x / 10),
  lives: game.lives,
  turkey: { x: Math.round(game.turkey.x), y: Math.round(game.turkey.y), hidden: game.turkey.hidden },
  farmer: { x: Math.round(game.farmer.x), y: Math.round(game.farmer.y), state: game.farmer.state },
  stage: STAGES[game.world.stageIndex].name,
  knives: game.world.hazards.knives.length,
  corn: game.world.corn,
  error: window.__gameError,
});

if (shotName) applyShot(game, shotName);
requestAnimationFrame(frame);
