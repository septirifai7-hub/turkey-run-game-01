// hazards.js — everything that can hurt, block or feed the turkey: thrown
// carving knives, kitchen ovens with heat blasts, fences and hay bales to
// dodge around, gravy puddles that slow, haystacks to hide in, and corn and
// pie to collect. All of it is placed from the seeded RNG at world build.

import { KNIFE, OVEN, LANE_TOP, LANE_BOTTOM, SCORE } from './config.js';
import { range, dist } from './random.js';
import { sfx } from './audio.js';

export function createHazards(rng) {
  const h = {
    knives: [],
    ovens: [],
    pickups: [],
    obstacles: [], // {x, y, w, h} fences, bales, tables, trees
    haystacks: [], // {x, y, r}
    puddles: [], // {x, y, r}
    knifeRacks: [], // swinging blades in the kitchen
    cornTimer: 0,
  };

  // Ovens: three big ones along the kitchen's top wall.
  for (let i = 0; i < 3; i++) {
    h.ovens.push({
      x: 5050 + i * 620,
      y: 170,
      phase: 'idle',
      timer: range(rng, 1, 3.4),
    });
  }

  // Swinging knife racks in the kitchen: blades on a pivot, sweeping the lane.
  for (let i = 0; i < 4; i++) {
    h.knifeRacks.push({
      x: 5300 + i * 480,
      y: 200,
      angle: range(rng, 0, Math.PI * 2),
      speed: range(rng, 0.9, 1.4) * (i % 2 === 0 ? 1 : -1),
      arm: 120,
    });
  }

  // Corn scattered across the whole run, pie rare, feathers in between.
  for (let x = 500; x < 8200; x += 260) {
    const y = range(rng, LANE_TOP + 40, LANE_BOTTOM - 40);
    const roll = rng();
    h.pickups.push({
      x: x + range(rng, -70, 70),
      y,
      kind: roll < 0.08 ? 'pie' : roll < 0.22 ? 'feather' : 'corn',
      taken: false,
      bob: range(rng, 0, Math.PI * 2),
    });
  }

  // Fences: short horizontal runs with gaps to slip through, farmyard + barn.
  for (let i = 0; i < 14; i++) {
    const x = 700 + i * 300 + range(rng, -60, 60);
    const y = range(rng, LANE_TOP + 60, LANE_BOTTOM - 60);
    h.obstacles.push({ x, y, w: 150, h: 16, kind: 'fence' });
  }
  // Hay bales (round blockers) and haystacks (hide spots) in farmyard + barn.
  for (let i = 0; i < 10; i++) {
    const x = 900 + i * 380 + range(rng, -80, 80);
    const y = range(rng, LANE_TOP + 80, LANE_BOTTOM - 80);
    h.obstacles.push({ x, y, w: 64, h: 64, kind: 'bale', r: 32 });
  }
  for (let i = 0; i < 5; i++) {
    const x = 1100 + i * 900 + range(rng, -100, 100);
    const y = range(rng, LANE_TOP + 100, LANE_BOTTOM - 100);
    h.haystacks.push({ x, y, r: 62 });
  }
  // Kitchen tables to run around.
  for (let i = 0; i < 4; i++) {
    h.obstacles.push({ x: 5150 + i * 520, y: range(rng, 420, 620), w: 190, h: 70, kind: 'table' });
  }
  // Trees in the woods.
  for (let i = 0; i < 6; i++) {
    h.obstacles.push({ x: 7300 + i * 170, y: range(rng, LANE_TOP + 60, LANE_BOTTOM - 60), w: 50, h: 50, kind: 'tree', r: 26 });
  }
  // Gravy puddles: brown, glossy, slow.
  for (let i = 0; i < 9; i++) {
    const x = 600 + i * 800 + range(rng, -150, 150);
    h.puddles.push({ x, y: range(rng, LANE_TOP + 60, LANE_BOTTOM - 60), r: range(rng, 42, 60) });
  }
  return h;
}

export function throwKnife(h, fromX, fromY, toX, toY) {
  const d = dist(fromX, fromY, toX, toY) || 1;
  const speed = 430;
  h.knives.push({
    x: fromX,
    y: fromY,
    vx: ((toX - fromX) / d) * speed,
    vy: ((toY - fromY) / d) * speed,
    angle: Math.atan2(toY - fromY, toX - fromX),
    spin: 0,
    life: 4,
  });
}

export function updateHazards(h, dt, turkey, world, onHurt) {
  // Knives fly straight and spin; a hit costs a life.
  for (const k of h.knives) {
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    k.spin += KNIFE.spin * dt;
    k.life -= dt;
    if (turkey.invulnerable <= 0 && turkey.z < 26) {
      if (dist(k.x, k.y, turkey.x, turkey.y - turkey.z) < KNIFE.radius + 18) {
        k.life = 0;
        onHurt('knife');
      }
    }
  }
  h.knives = h.knives.filter((k) => k.life > 0 && k.x > world.camX - 200 && k.x < world.camX + 1500);

  // Swinging racks: the blade tip is the danger.
  for (const rack of h.knifeRacks) {
    rack.angle += rack.speed * dt;
    const tipX = rack.x + Math.cos(rack.angle) * rack.arm;
    const tipY = rack.y + Math.sin(rack.angle) * rack.arm;
    if (turkey.invulnerable <= 0 && turkey.z < 26) {
      if (dist(tipX, tipY, turkey.x, turkey.y - turkey.z) < 34) onHurt('rack');
    }
  }

  // Ovens cycle idle -> warning -> blast. The blast is a hot column below the
  // door; the floor strip in front of it burns after a short stand.
  for (const oven of h.ovens) {
    oven.timer -= dt;
    if (oven.phase === 'idle' && oven.timer <= 0) {
      oven.phase = 'warn';
      oven.timer = OVEN.warnTime;
      sfx.sizzle();
    } else if (oven.phase === 'warn' && oven.timer <= 0) {
      oven.phase = 'blast';
      oven.timer = OVEN.blastTime;
    } else if (oven.phase === 'blast' && oven.timer <= 0) {
      oven.phase = 'idle';
      oven.timer = OVEN.idleTime + Math.random() * 1.2;
    }
    if (oven.phase === 'blast' && turkey.invulnerable <= 0) {
      const inBlast =
        turkey.x > oven.x - OVEN.blastWidth / 2 &&
        turkey.x < oven.x + OVEN.blastWidth / 2 &&
        turkey.y > oven.y &&
        turkey.y < oven.y + OVEN.blastReach;
      if (inBlast) onHurt('oven');
    }
  }

  // Hot floor strips in front of the ovens: standing burns after 0.6 s.
  for (const oven of h.ovens) {
    const onStrip =
      turkey.x > oven.x - 110 && turkey.x < oven.x + 110 &&
      turkey.y > oven.y + 40 && turkey.y < oven.y + 150 && turkey.z === 0;
    if (onStrip) {
      world.hotTime += dt;
      if (world.hotTime > 0.6 && turkey.invulnerable <= 0) {
        world.hotTime = 0;
        onHurt('oven');
      }
    } else {
      world.hotTime = 0;
    }
  }

  // Gravy slows the turkey while it wades through.
  for (const p of h.puddles) {
    if (dist(p.x, p.y, turkey.x, turkey.y) < p.r && turkey.z === 0) {
      turkey.slow = 0.55;
    }
  }

  // Pickups: bob, sparkle, and pay out on touch.
  for (const p of h.pickups) {
    if (p.taken) continue;
    p.bob += dt * 4;
    if (dist(p.x, p.y, turkey.x, turkey.y - turkey.z) < 34) {
      p.taken = true;
      if (p.kind === 'corn') { world.score += SCORE.corn; world.corn += 1; sfx.pickup(); }
      if (p.kind === 'pie') { world.score += SCORE.pie; sfx.pie(); }
      if (p.kind === 'feather') { world.score += SCORE.feather; sfx.pickup(); }
      world.spawnSparkle(p.x, p.y, p.kind);
    }
  }

  // Corn keeps appearing ahead so the run never runs dry.
  h.cornTimer -= dt;
  if (h.cornTimer <= 0) {
    h.cornTimer = 2.5;
    const ahead = turkey.x + 900;
    if (ahead < 8150) {
      h.pickups.push({
        x: ahead,
        y: range(Math.random, LANE_TOP + 60, LANE_BOTTOM - 60),
        kind: 'corn',
        taken: false,
        bob: 0,
      });
    }
  }
}

// Push a circle (the turkey or the farmer) out of every solid obstacle.
export function resolveObstacles(h, body) {
  for (const o of h.obstacles) {
    if (o.kind === 'bale' || o.kind === 'tree') {
      const d = dist(o.x, o.y, body.x, body.y);
      const min = o.r + (body.radius || 20);
      if (d < min && d > 0.01) {
        const push = (min - d) / d;
        body.x += (body.x - o.x) * push;
        body.y += (body.y - o.y) * push;
      }
    } else {
      const cx = Math.max(o.x - o.w / 2, Math.min(body.x, o.x + o.w / 2));
      const cy = Math.max(o.y - o.h / 2, Math.min(body.y, o.y + o.h / 2));
      const d = dist(cx, cy, body.x, body.y);
      const min = body.radius || 20;
      if (d < min && d > 0.01) {
        const push = (min - d) / d;
        body.x += (body.x - cx) * push;
        body.y += (body.y - cy) * push;
      } else if (d === 0) {
        body.y -= min;
      }
    }
  }
}

export function haystackAt(h, x, y) {
  for (const s of h.haystacks) {
    if (dist(s.x, s.y, x, y) < s.r - 8) return s;
  }
  return null;
}
