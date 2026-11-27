// turkey.js — Gobble, the player. Runs, hops, dashes and hides. Movement is
// free in the lane band; the world scrolls as the turkey moves right. A hop
// clears ground hazards (puddles, hot floor, low knives); a dash bursts
// forward; standing still inside a haystack hides the turkey from the farmer.

import { TURKEY, LANE_TOP, LANE_BOTTOM, WORLD_W } from './config.js';
import { clamp } from './random.js';
import { axis, wasPressed } from './input.js';
import { sfx } from './audio.js';

export function createTurkey() {
  return {
    x: 320,
    y: 440,
    z: 0, // height above the ground while hopping
    vz: 0,
    facing: 1,
    dashTime: 0,
    dashCooldown: 0,
    hidden: false,
    hideTime: 0,
    invulnerable: 0,
    hurtFlash: 0,
    runPhase: 0,
    moving: false,
    slow: 1, // gravy puddles set this below 1
  };
}

export function updateTurkey(t, dt, world) {
  const move = axis();
  const len = Math.hypot(move.x, move.y) || 1;
  const nx = move.x / len;
  const ny = move.y / len;
  t.moving = move.x !== 0 || move.y !== 0;
  if (move.x !== 0) t.facing = move.x > 0 ? 1 : -1;

  // Dash: a short burst, on Shift, with a cooldown shown in the HUD.
  if (wasPressed('ShiftLeft') || wasPressed('ShiftRight')) {
    if (t.dashCooldown <= 0 && t.dashTime <= 0) {
      t.dashTime = TURKEY.dashTime;
      t.dashCooldown = TURKEY.dashCooldown;
      sfx.dash();
      world.spawnDust(t.x, t.y + 14, 6);
    }
  }
  if (t.dashCooldown > 0) t.dashCooldown -= dt;

  const speed = (t.dashTime > 0 ? TURKEY.dashSpeed : TURKEY.walkSpeed) * t.slow;
  if (t.dashTime > 0) t.dashTime -= dt;

  // Hop: Space lifts the turkey off the ground; gravity brings it back.
  if (wasPressed('Space') && t.z === 0) {
    t.vz = TURKEY.jumpVelocity;
    sfx.flap();
    world.spawnDust(t.x, t.y + 14, 4);
  }
  if (t.z > 0 || t.vz !== 0) {
    t.vz += TURKEY.gravity * dt;
    t.z += t.vz * dt;
    if (t.z >= 0) {
      t.z = 0;
      t.vz = 0;
      world.spawnDust(t.x, t.y + 14, 3);
    }
  }

  t.x = clamp(t.x + nx * speed * dt, 60, WORLD_W - 60);
  t.y = clamp(t.y + ny * speed * dt, LANE_TOP, LANE_BOTTOM);
  if (t.moving) t.runPhase += dt * (t.dashTime > 0 ? 18 : 11);

  if (t.invulnerable > 0) t.invulnerable -= dt;
  if (t.hurtFlash > 0) t.hurtFlash -= dt;
  t.slow = 1;

  // Hiding: still, inside a haystack, for a breath — the farmer loses the trail.
  const stack = world.haystackAt(t.x, t.y);
  if (stack && !t.moving && t.z === 0) {
    t.hideTime += dt;
    if (t.hideTime > 0.8) t.hidden = true;
  } else {
    t.hideTime = 0;
    t.hidden = false;
  }
}

export function hurtTurkey(t) {
  t.invulnerable = 2.0;
  t.hurtFlash = 0.6;
  t.hidden = false;
  t.hideTime = 0;
}

// Draw the turkey: a round brown body, a fanned tail with eye spots, a red
// wattle, a beak and two quick feet. It faces its direction of travel.
export function drawTurkey(ctx, t, time) {
  const bob = t.moving ? Math.sin(t.runPhase) * 3 : Math.sin(time * 2) * 1.5;
  const blink = t.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(t.x, t.y - t.z + bob * 0.4);
  if (blink) ctx.globalAlpha = 0.35;
  if (t.hidden) ctx.globalAlpha = 0.55;
  ctx.scale(t.facing, 1);

  // Fanned tail, drawn first so it sits behind the body.
  ctx.fillStyle = '#6b4420';
  for (let i = -2; i <= 2; i++) {
    const a = -Math.PI / 2 + i * 0.42;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, -26, 7, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e3b94e';
    ctx.beginPath();
    ctx.ellipse(0, -40, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4420';
    ctx.restore();
  }

  // Body.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a06a35';
  ctx.beginPath();
  ctx.ellipse(-3, -4, 15, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing.
  ctx.fillStyle = '#6b4420';
  ctx.beginPath();
  ctx.ellipse(-4, 2, 12, 8, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Head, beak, wattle, eye.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.arc(16, -16, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath();
  ctx.moveTo(23, -18);
  ctx.lineTo(33, -14);
  ctx.lineTo(23, -11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c94f32';
  ctx.beginPath();
  ctx.ellipse(20, -8, 3.5, 6, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(18, -18, 2, 0, Math.PI * 2);
  ctx.fill();

  // Feet, alternating while running.
  const step = t.moving ? Math.sin(t.runPhase) * 5 : 0;
  ctx.strokeStyle = '#e8a13c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-6, 17);
  ctx.lineTo(-6 + step, 26);
  ctx.moveTo(6, 17);
  ctx.lineTo(6 - step, 26);
  ctx.stroke();

  ctx.restore();
}
