// shots.js — deterministic screenshot poses. ?shot=<name>&seed=<n> freezes the
// simulation in a posed moment so the screenshots are the same every run:
// title over the farmyard, a mid-chase action shot, the kitchen ovens firing,
// and the escape ending in the woods.

import { updateCamera } from './world.js';
import { STAGES } from './config.js';

function placeTurkey(game, x, y) {
  game.turkey.x = x;
  game.turkey.y = y;
  game.turkey.z = 0;
  game.turkey.vz = 0;
  game.turkey.facing = 1;
  game.turkey.runPhase = 0.6;
  game.turkey.moving = true;
}

function placeFarmer(game, x, y) {
  game.farmer.x = x;
  game.farmer.y = y;
  game.farmer.state = 'chase';
  game.farmer.facing = 1;
  game.farmer.walkPhase = 0.4;
}

export function applyShot(game, name) {
  const w = game.world;
  game.frozen = true;

  if (name === 'title') {
    game.state = 'title';
    placeTurkey(game, 520, 470);
    placeFarmer(game, 220, 500);
    updateCamera(w, game.turkey.x);
    return;
  }

  if (name === 'play') {
    game.state = 'playing';
    placeTurkey(game, 1500, 480);
    placeFarmer(game, 1230, 500);
    // A knife mid-flight just ahead of the turkey, corn in reach.
    w.hazards.knives.push({
      x: 1620, y: 430, vx: -430, vy: 40,
      angle: 0.4, spin: 0.8, life: 4,
    });
    w.hazards.pickups.push({ x: 1700, y: 430, kind: 'corn', taken: false, bob: 0 });
    w.hazards.pickups.push({ x: 1780, y: 520, kind: 'corn', taken: false, bob: 1 });
    updateCamera(w, game.turkey.x);
    return;
  }

  if (name === 'kitchen') {
    game.state = 'playing';
    w.stageIndex = 2;
    placeTurkey(game, 5600, 560);
    placeFarmer(game, 5300, 520);
    // The middle oven is blasting right now; another is about to.
    const ovens = w.hazards.ovens;
    if (ovens[1]) { ovens[1].phase = 'blast'; ovens[1].timer = 1.0; }
    if (ovens[0]) { ovens[0].phase = 'warn'; ovens[0].timer = 0.5; }
    w.hazards.knives.push({
      x: 5750, y: 480, vx: -430, vy: 30,
      angle: 0.3, spin: 1.2, life: 4,
    });
    w.stageBanner = STAGES[2].banner;
    w.bannerTime = 99;
    updateCamera(w, game.turkey.x);
    return;
  }

  if (name === 'end') {
    game.state = 'escaped';
    game.bestDistance = 821;
    w.stageIndex = 3;
    w.score = 1250;
    w.corn = 9;
    placeTurkey(game, 8210, 480);
    game.turkey.facing = 1;
    placeFarmer(game, 7800, 560);
    game.farmer.state = 'search';
    w.spawnFeathers(8210, 460, 10);
    updateCamera(w, game.turkey.x);
    return;
  }

  // Unknown shot name: fall back to the title pose.
  game.state = 'title';
  updateCamera(w, game.turkey.x);
}
