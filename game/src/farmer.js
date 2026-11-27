// farmer.js — Old Man Harlow, the farmer. He chases the turkey across the
// whole farm, throws carving knives, and lunges when he gets close. When the
// turkey hides in a haystack he loses the trail and searches the last place
// he saw it, wandering and looking around, before picking the chase back up.

import { FARMER, LANE_TOP, LANE_BOTTOM } from './config.js';
import { clamp, dist } from './random.js';
import { sfx } from './audio.js';

export function createFarmer() {
  return {
    x: -140,
    y: 440,
    state: 'chase', // chase | search | stunned
    stateTime: 0,
    searchX: 0,
    searchY: 0,
    lookDir: 1,
    lungeTime: 0,
    lungeCooldown: 0,
    throwTimer: 1.6,
    walkPhase: 0,
    facing: 1,
  };
}

export function updateFarmer(f, turkey, dt, stageIndex, world) {
  const speed = FARMER.baseSpeed + stageIndex * FARMER.speedPerStage;
  f.stateTime += dt;
  if (f.lungeCooldown > 0) f.lungeCooldown -= dt;

  if (f.state === 'stunned') {
    if (f.stateTime > 1.5) {
      f.state = 'chase';
      f.stateTime = 0;
    }
    return;
  }

  // The turkey is hidden: search where it was last seen, then give up and
  // walk back toward the farmhouse end of the field.
  if (turkey.hidden && f.state === 'chase') {
    f.state = 'search';
    f.stateTime = 0;
    f.searchX = turkey.x;
    f.searchY = turkey.y;
  }
  if (f.state === 'search') {
    const d = dist(f.x, f.y, f.searchX, f.searchY);
    if (d > 12) {
      const vx = ((f.searchX - f.x) / d) * speed * 0.7;
      const vy = ((f.searchY - f.y) / d) * speed * 0.7;
      f.x += vx * dt;
      f.y += vy * dt;
      f.walkPhase += dt * 9;
    } else {
      // Arrived: look around, scratch his head, then resume the chase.
      f.lookDir = Math.sin(f.stateTime * 2.2) > 0 ? 1 : -1;
      if (f.stateTime > 3.2) {
        f.state = 'chase';
        f.stateTime = 0;
      }
    }
    return;
  }

  // Chase: aim at the turkey, with a little lead toward the escape so he can
  // cut the turkey off instead of trailing forever.
  const lead = 60 + stageIndex * 15;
  const tx = turkey.x + lead;
  const ty = turkey.y;
  const d = dist(f.x, f.y, tx, ty) || 1;
  let vx = ((tx - f.x) / d) * speed;
  let vy = ((ty - f.y) / d) * speed;

  // Lunge: a short burst when close enough to almost grab the bird.
  if (f.lungeTime > 0) {
    f.lungeTime -= dt;
    vx *= 1.75;
    vy *= 1.75;
  } else if (d < 170 && f.lungeCooldown <= 0) {
    f.lungeTime = FARMER.lungeTime;
    f.lungeCooldown = FARMER.lungeCooldown;
    sfx.gobble();
  }

  f.x += vx * dt;
  f.y = clamp(f.y + vy * dt, LANE_TOP, LANE_BOTTOM);
  f.facing = vx >= 0 ? 1 : -1;
  f.walkPhase += dt * 10;

  // Throw a carving knife at the turkey on a timer that quickens per stage.
  f.throwTimer -= dt;
  if (f.throwTimer <= 0 && !turkey.hidden) {
    f.throwTimer = Math.max(
      FARMER.minThrowInterval,
      FARMER.throwInterval - stageIndex * FARMER.throwIntervalPerStage,
    );
    world.throwKnife(f.x + 20, f.y - 10, turkey.x, turkey.y - turkey.z);
    sfx.knife();
  }
}

// Knocked back and stunned after the turkey slips away from a catch.
export function stunFarmer(f) {
  f.state = 'stunned';
  f.stateTime = 0;
  f.x -= 320;
  f.lungeTime = 0;
}

// Draw the farmer: straw hat, red shirt, blue overalls, boots, and the
// pitchfork he shakes at the turkey. He runs with a heavy stomp.
export function drawFarmer(ctx, f, time) {
  const stomp = Math.sin(f.walkPhase) * 4;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.state === 'search' ? f.lookDir : f.facing, 1);

  // Legs and boots.
  ctx.strokeStyle = '#3e5f8a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-6, 8);
  ctx.lineTo(-8 + stomp, 30);
  ctx.moveTo(6, 8);
  ctx.lineTo(8 - stomp, 30);
  ctx.stroke();
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(-14 + stomp, 28, 14, 7);
  ctx.fillRect(2 - stomp, 28, 14, 7);

  // Overalls and shirt.
  ctx.fillStyle = '#3e5f8a';
  ctx.fillRect(-13, -6, 26, 18);
  ctx.fillStyle = '#c94f32';
  ctx.fillRect(-15, -26, 30, 22);
  ctx.fillStyle = '#3e5f8a';
  ctx.fillRect(-13, -26, 5, 20);
  ctx.fillRect(8, -26, 5, 20);

  // Arms: one pumps while running, one holds the pitchfork.
  ctx.strokeStyle = '#c94f32';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-13, -20);
  ctx.lineTo(-22, -2 + stomp);
  ctx.stroke();
  ctx.strokeStyle = '#7a5a33';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(14, -22);
  ctx.lineTo(30, -52);
  ctx.stroke();
  ctx.strokeStyle = '#dfe6ea';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(30, -52);
  ctx.lineTo(26, -64);
  ctx.moveTo(30, -52);
  ctx.lineTo(30, -66);
  ctx.moveTo(30, -52);
  ctx.lineTo(34, -64);
  ctx.stroke();

  // Head: skin, moustache, angry brows, straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -36, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(-8, -34, 16, 3);
  ctx.fillStyle = '#1c1c1c';
  ctx.fillRect(-7, -41, 5, 2);
  ctx.fillRect(3, -41, 5, 2);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(0, -44, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-10, -56, 20, 13);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-10, -46, 20, 3);

  // "!" when he is about to lunge.
  if (f.lungeCooldown <= 0.4 && f.state === 'chase') {
    ctx.fillStyle = '#ffdf3d';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -68);
  }
  ctx.restore();
}
