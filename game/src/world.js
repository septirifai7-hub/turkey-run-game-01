// world.js — the farm itself: stages, ground, decorations, the camera, and
// the little particles (dust, feathers, sparkles) that make a run feel alive.
// The world is built once from a seed; the same seed builds the same farm.

import { STAGES, VIEW_W, WORLD_W, OVEN, ESCAPE_X } from './config.js';
import { mulberry32, range, clamp } from './random.js';
import { createHazards, throwKnife as hazardsThrowKnife, haystackAt as hazardsHaystackAt } from './hazards.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    hazards: createHazards(rng),
    camX: 0,
    score: 0,
    corn: 0,
    stageIndex: 0,
    stageBanner: '',
    bannerTime: 0,
    hotTime: 0,
    particles: [],
    // Seeded decorations so the farm looks the same for the same seed.
    tufts: [],
    pumpkins: [],
    flowers: [],
    tiles: [],
    trees: [],
  };
  for (let i = 0; i < 260; i++) {
    world.tufts.push({ x: range(rng, 0, WORLD_W), y: range(rng, 130, 760), s: range(rng, 0.6, 1.4) });
  }
  for (let i = 0; i < 24; i++) {
    world.pumpkins.push({ x: range(rng, 200, 4600), y: range(rng, 180, 720), s: range(rng, 0.8, 1.3) });
  }
  for (let i = 0; i < 60; i++) {
    world.flowers.push({ x: range(rng, 0, WORLD_W), y: range(rng, 150, 740), c: ['#e8a13c', '#c94f32', '#e3b94e'][i % 3] });
  }
  for (let i = 0; i < 40; i++) {
    world.tiles.push({ x: range(rng, 4800, 7200), y: range(rng, 150, 740) });
  }
  for (let i = 0; i < 30; i++) {
    world.trees.push({ x: range(rng, 7250, 8380), y: range(rng, 160, 720), s: range(rng, 0.8, 1.5) });
  }
  // Helpers the turkey, the farmer and the game loop call on the world.
  world.throwKnife = (fromX, fromY, toX, toY) => hazardsThrowKnife(world.hazards, fromX, fromY, toX, toY);
  world.haystackAt = (x, y) => hazardsHaystackAt(world.hazards, x, y);
  world.spawnDust = (x, y, n) => spawnDust(world, x, y, n);
  world.spawnFeathers = (x, y, n) => spawnFeathers(world, x, y, n);
  world.spawnSparkle = (x, y, kind) => spawnSparkle(world, x, y, kind);
  return world;
}

export function stageAt(x) {
  for (let i = 0; i < STAGES.length; i++) {
    if (x >= STAGES[i].from && x < STAGES[i].to) return i;
  }
  return STAGES.length - 1;
}

export function throwKnife(world, fromX, fromY, toX, toY) {
  hazardsThrowKnife(world.hazards, fromX, fromY, toX, toY);
}

export function haystackAtWorld(world, x, y) {
  return hazardsHaystackAt(world.hazards, x, y);
}

export function spawnDust(world, x, y, n) {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      kind: 'dust',
      x: x + (Math.random() - 0.5) * 20,
      y: y + (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * 40,
      vy: -20 - Math.random() * 30,
      life: 0.5 + Math.random() * 0.3,
      max: 0.8,
      size: 3 + Math.random() * 4,
    });
  }
}

export function spawnFeathers(world, x, y, n) {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      kind: 'feather',
      x,
      y,
      vx: (Math.random() - 0.5) * 160,
      vy: -40 - Math.random() * 120,
      life: 0.9 + Math.random() * 0.5,
      max: 1.4,
      size: 5 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 8,
    });
  }
}

export function spawnSparkle(world, x, y, kind) {
  const color = kind === 'pie' ? '#ff8fb0' : kind === 'feather' ? '#ffffff' : '#ffe27a';
  for (let i = 0; i < 10; i++) {
    world.particles.push({
      kind: 'spark',
      x,
      y,
      vx: (Math.random() - 0.5) * 120,
      vy: (Math.random() - 0.5) * 120,
      life: 0.4 + Math.random() * 0.3,
      max: 0.7,
      size: 2 + Math.random() * 3,
      color,
    });
  }
}

export function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'feather') {
      p.vy += 60 * dt;
      p.rot += p.vr * dt;
    }
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
}

export function updateCamera(world, turkeyX) {
  world.camX = clamp(turkeyX - 420, 0, WORLD_W - VIEW_W);
}

// --- drawing ---------------------------------------------------------------

function drawGround(ctx, world) {
  const x0 = world.camX;
  const x1 = world.camX + VIEW_W;
  // Stage bands.
  for (const s of STAGES) {
    const sx = Math.max(s.from, x0);
    const ex = Math.min(s.to, x1);
    if (ex <= sx) continue;
    if (s.name === 'FARMYARD') ctx.fillStyle = '#7a9b4e';
    else if (s.name === 'BARN') ctx.fillStyle = '#a08050';
    else if (s.name === 'KITCHEN') ctx.fillStyle = '#d8c9a3';
    else ctx.fillStyle = '#4d6b35';
    ctx.fillRect(sx, 0, ex - sx, 800);
  }
  // Dirt path down the middle of the farmyard and barn.
  ctx.fillStyle = '#b98a52';
  ctx.fillRect(Math.max(0, x0), 380, Math.min(4800, x1) - Math.max(0, x0), 90);
  // Kitchen checker floor.
  if (x1 > 4800) {
    for (let gx = 4800; gx < 7200; gx += 80) {
      for (let gy = 120; gy < 760; gy += 80) {
        if (((gx / 80 + gy / 80) | 0) % 2 === 0) {
          ctx.fillStyle = '#c9b586';
          ctx.fillRect(gx, gy, 80, 80);
        }
      }
    }
  }
  // Grass tufts, flowers, pumpkins (farmyard + barn only).
  ctx.strokeStyle = '#5f7f3c';
  ctx.lineWidth = 2;
  for (const t of world.tufts) {
    if (t.x < x0 - 20 || t.x > x1 + 20 || t.x > 4800) continue;
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(t.x - 3 * t.s, t.y - 9 * t.s);
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(t.x + 3 * t.s, t.y - 9 * t.s);
    ctx.stroke();
  }
  for (const f of world.flowers) {
    if (f.x < x0 - 20 || f.x > x1 + 20 || f.x > 4800) continue;
    ctx.fillStyle = f.c;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of world.pumpkins) {
    if (p.x < x0 - 40 || p.x > x1 + 40) continue;
    ctx.fillStyle = '#d97b2b';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 16 * p.s, 12 * p.s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a9b4e';
    ctx.fillRect(p.x - 2, p.y - 16 * p.s, 4, 8);
  }
  // Woods trees (background, behind the obstacles).
  for (const t of world.trees) {
    if (t.x < x0 - 80 || t.x > x1 + 80) continue;
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(t.x - 6 * t.s, t.y - 30 * t.s, 12 * t.s, 30 * t.s);
    ctx.fillStyle = '#3d5c2a';
    ctx.beginPath();
    ctx.arc(t.x, t.y - 48 * t.s, 30 * t.s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4d6b35';
    ctx.beginPath();
    ctx.arc(t.x - 14 * t.s, t.y - 34 * t.s, 20 * t.s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Barn wall planks at the top of the barn stage.
  if (x1 > 2400 && x0 < 4800) {
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(Math.max(2400, x0), 0, Math.min(4800, x1) - Math.max(2400, x0), 120);
    ctx.fillStyle = '#6e4525';
    for (let px = 2400; px < 4800; px += 60) {
      if (px < x0 - 60 || px > x1) continue;
      ctx.fillRect(px, 0, 3, 120);
    }
  }
  // Kitchen wall at the top of the kitchen stage.
  if (x1 > 4800 && x0 < 7200) {
    ctx.fillStyle = '#b8a67e';
    ctx.fillRect(Math.max(4800, x0), 0, Math.min(7200, x1) - Math.max(4800, x0), 120);
  }
  // Escape banner: a wooden "FREEDOM" sign at the woods' edge.
  if (x1 > 8000) {
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(8140, 300, 10, 120);
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(8060, 250, 170, 60);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FREEDOM →', 8145, 288);
  }
}

function drawObstacles(ctx, world) {
  const x0 = world.camX;
  for (const o of world.hazards.obstacles) {
    if (o.x < x0 - 120 || o.x > x0 + VIEW_W + 120) continue;
    if (o.kind === 'fence') {
      ctx.fillStyle = '#8a5a33';
      ctx.fillRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h);
      ctx.fillStyle = '#6e4525';
      ctx.fillRect(o.x - o.w / 2, o.y - o.h / 2 - 8, 8, o.h + 16);
      ctx.fillRect(o.x + o.w / 2 - 8, o.y - o.h / 2 - 8, 8, o.h + 16);
    } else if (o.kind === 'bale') {
      ctx.fillStyle = '#e3b94e';
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c99a2e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r - 7, 0, Math.PI * 2);
      ctx.stroke();
      // Straw strokes so a bale never reads as a coin.
      ctx.strokeStyle = '#b98a2e';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(o.x - 18, o.y + i * 12);
        ctx.lineTo(o.x + 18, o.y + i * 12 - 6);
        ctx.stroke();
      }
    } else if (o.kind === 'table') {
      ctx.fillStyle = '#7a4a26';
      ctx.fillRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h);
      ctx.fillStyle = '#f2e3c2';
      ctx.fillRect(o.x - o.w / 2, o.y - o.h / 2, o.w, 12);
      ctx.fillStyle = '#c94f32';
      ctx.fillRect(o.x - 30, o.y - o.h / 2 - 16, 60, 16);
    } else if (o.kind === 'tree') {
      ctx.fillStyle = '#5d3a1a';
      ctx.fillRect(o.x - 6, o.y - 6, 12, 30);
      ctx.fillStyle = '#3d5c2a';
      ctx.beginPath();
      ctx.arc(o.x, o.y - 16, 26, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Haystacks: big golden cones; the turkey hides behind the front of one.
  for (const s of world.hazards.haystacks) {
    if (s.x < x0 - 120 || s.x > x0 + VIEW_W + 120) continue;
    ctx.fillStyle = '#e3b94e';
    ctx.beginPath();
    ctx.moveTo(s.x - s.r, s.y + s.r * 0.6);
    ctx.quadraticCurveTo(s.x, s.y - s.r * 1.3, s.x + s.r, s.y + s.r * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c99a2e';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(s.x + i * 14, s.y - s.r * 0.9);
      ctx.lineTo(s.x + i * 20, s.y + s.r * 0.4);
      ctx.stroke();
    }
  }
  // Gravy puddles: glossy brown ovals.
  for (const p of world.hazards.puddles) {
    if (p.x < x0 - 120 || p.x > x0 + VIEW_W + 120) continue;
    ctx.fillStyle = 'rgba(122, 74, 30, 0.85)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 150, 0.35)';
    ctx.beginPath();
    ctx.ellipse(p.x - 10, p.y - 6, p.r * 0.4, p.r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOvens(ctx, world, time) {
  const x0 = world.camX;
  for (const oven of world.hazards.ovens) {
    if (oven.x < x0 - 200 || oven.x > x0 + VIEW_W + 200) continue;
    const ox = oven.x;
    // Hot floor strip in front of the oven.
    ctx.fillStyle = oven.phase === 'blast' ? 'rgba(255, 90, 20, 0.5)' : 'rgba(255, 140, 40, 0.22)';
    ctx.fillRect(ox - 110, oven.y + 40, 220, 110);
    // Oven body with a glowing door.
    ctx.fillStyle = '#3a3a40';
    ctx.fillRect(ox - 100, oven.y - 60, 200, 110);
    ctx.fillStyle = '#2a2a2e';
    ctx.fillRect(ox - 100, oven.y - 60, 200, 14);
    const glow = oven.phase === 'blast' ? 1 : oven.phase === 'warn' ? 0.45 + 0.3 * Math.sin(time * 14) : 0.25;
    ctx.fillStyle = `rgba(255, ${Math.floor(90 + 60 * glow)}, 20, ${0.55 + 0.45 * glow})`;
    ctx.fillRect(ox - 70, oven.y - 30, 140, 60);
    ctx.strokeStyle = '#dfe6ea';
    ctx.lineWidth = 3;
    ctx.strokeRect(ox - 70, oven.y - 30, 140, 60);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OVEN', ox, oven.y - 66);
    // Blast column.
    if (oven.phase === 'warn') {
      ctx.fillStyle = 'rgba(255, 140, 40, 0.25)';
      ctx.fillRect(ox - OVEN.blastWidth / 2, oven.y, OVEN.blastWidth, OVEN.blastReach);
      ctx.fillStyle = '#ffdf3d';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('!', ox, oven.y + OVEN.blastReach + 24);
    } else if (oven.phase === 'blast') {
      const flick = 0.5 + 0.25 * Math.sin(time * 30) + 0.15 * Math.sin(time * 47);
      ctx.fillStyle = `rgba(255, 110, 20, ${flick})`;
      ctx.fillRect(ox - OVEN.blastWidth / 2, oven.y, OVEN.blastWidth, OVEN.blastReach);
      ctx.fillStyle = 'rgba(255, 220, 120, 0.7)';
      ctx.fillRect(ox - OVEN.blastWidth / 4, oven.y, OVEN.blastWidth / 2, OVEN.blastReach);
    }
  }
  // Swinging knife racks.
  for (const rack of world.hazards.knifeRacks) {
    if (rack.x < x0 - 200 || rack.x > x0 + VIEW_W + 200) continue;
    const rx = rack.x;
    ctx.fillStyle = '#5a3a22';
    ctx.beginPath();
    ctx.arc(rx, rack.y, 10, 0, Math.PI * 2);
    ctx.fill();
    const tipX = rx + Math.cos(rack.angle) * rack.arm;
    const tipY = rack.y + Math.sin(rack.angle) * rack.arm;
    ctx.strokeStyle = '#7a5a33';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(rx, rack.y);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(rack.angle);
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(34, 0);
    ctx.lineTo(0, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawPickups(ctx, world, time) {
  const x0 = world.camX;
  for (const p of world.hazards.pickups) {
    if (p.taken || p.x < x0 - 40 || p.x > x0 + VIEW_W + 40) continue;
    const bob = Math.sin(p.bob) * 4;
    const px = p.x;
    const py = p.y + bob;
    if (p.kind === 'corn') {
      ctx.fillStyle = '#ffe27a';
      ctx.beginPath();
      ctx.ellipse(px, py, 9, 15, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a9b4e';
      ctx.fillRect(px - 2, py + 12, 4, 8);
    } else if (p.kind === 'pie') {
      ctx.fillStyle = '#e88ca0';
      ctx.beginPath();
      ctx.moveTo(px - 14, py + 8);
      ctx.lineTo(px + 14, py + 8);
      ctx.lineTo(px, py - 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(px - 14, py + 8, 28, 5);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(px, py, 5, 11, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawKnives(ctx, world) {
  const x0 = world.camX;
  for (const k of world.hazards.knives) {
    if (k.x < x0 - 80 || k.x > x0 + VIEW_W + 80) continue;
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(k.angle + k.spin);
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(26, 0);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(-14, -4, 14, 8);
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  const x0 = world.camX;
  for (const p of world.particles) {
    const a = Math.max(0, p.life / p.max);
    if (p.kind === 'dust') {
      ctx.fillStyle = `rgba(200, 170, 120, ${a * 0.6})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'feather') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = `rgba(242, 227, 194, ${a})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

export function drawWorld(ctx, world, time) {
  drawGround(ctx, world);
  drawObstacles(ctx, world);
  drawPickups(ctx, world, time);
  drawOvens(ctx, world, time);
  drawKnives(ctx, world);
  drawParticles(ctx, world);
}
