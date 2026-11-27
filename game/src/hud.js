// hud.js — the HUD (score, distance, lives, stage, dash) and the screens:
// title, pause, caught and escaped. All of it is drawn on the same canvas,
// in the same autumn palette as the game.

import { VIEW_W, VIEW_H, PALETTE, STAGES, ESCAPE_X } from './config.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudBg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
}

function heart(ctx, x, y, filled, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = filled ? '#e0483e' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-12, -2, -8, -12, 0, -5);
  ctx.bezierCurveTo(8, -12, 12, -2, 0, 8);
  ctx.fill();
  ctx.restore();
}

export function drawHUD(ctx, game) {
  const { world, turkey, lives } = game;
  const distance = Math.max(0, Math.floor(turkey.x / 10));
  const score = world.score + distance;

  // Top bar.
  panel(ctx, 16, 14, 560, 64);
  ctx.fillStyle = PALETTE.hudText;
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('SCORE', 32, 34);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(String(score), 32, 62);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('DISTANCE', 190, 34);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`${distance} m`, 190, 62);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('CORN × ' + world.corn, 380, 34);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(STAGES[world.stageIndex].name, 380, 62);

  // Lives (hearts) top-right.
  panel(ctx, VIEW_W - 236, 14, 220, 64);
  for (let i = 0; i < 3; i++) {
    heart(ctx, VIEW_W - 196 + i * 52, 48, i < lives);
  }
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('LIVES', VIEW_W - 28, 34);
  ctx.textAlign = 'left';

  // Dash cooldown, bottom-left.
  const dashReady = turkey.dashCooldown <= 0;
  panel(ctx, 16, VIEW_H - 52, 220, 36);
  ctx.fillStyle = dashReady ? '#ffe27a' : 'rgba(255,255,255,0.35)';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(dashReady ? 'DASH READY  [SHIFT]' : 'DASH …', 30, VIEW_H - 29);

  // Distance progress: farmyard to freedom.
  const prog = Math.min(1, turkey.x / ESCAPE_X);
  panel(ctx, VIEW_W - 420, VIEW_H - 58, 404, 42);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('→ FREEDOM', VIEW_W - 404, VIEW_H - 44);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.roundRect(VIEW_W - 404, VIEW_H - 32, 372, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#ffe27a';
  ctx.beginPath();
  ctx.roundRect(VIEW_W - 404, VIEW_H - 32, 372 * prog, 10, 5);
  ctx.fill();

  // Warnings and status.
  ctx.textAlign = 'center';
  if (turkey.hidden) {
    ctx.fillStyle = '#bfe8a0';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('HIDDEN IN THE HAY — the farmer lost you!', VIEW_W / 2, 120);
  }
  if (turkey.invulnerable > 0 && game.state === 'playing') {
    ctx.fillStyle = '#ffdf3d';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('OUCH! Run!', VIEW_W / 2, 150);
  }
  if (world.bannerTime > 0) {
    ctx.globalAlpha = Math.min(1, world.bannerTime);
    panel(ctx, VIEW_W / 2 - 330, 170, 660, 54);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(world.stageBanner, VIEW_W / 2, 205);
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'left';
}

function titleCard(ctx, lines) {
  panel(ctx, VIEW_W / 2 - 360, 150, 720, 500);
  ctx.textAlign = 'center';
  let y = 210;
  for (const line of lines) {
    ctx.fillStyle = line.color || PALETTE.hudText;
    ctx.font = line.font || '20px sans-serif';
    ctx.fillText(line.text, VIEW_W / 2, y);
    y += line.gap || 34;
  }
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, game) {
  titleCard(ctx, [
    { text: 'GOBBLE’S GREAT ESCAPE', font: 'bold 40px sans-serif', color: '#ffe27a', gap: 52 },
    { text: 'Thanksgiving is coming — and YOU are the main course.', font: '20px sans-serif', gap: 40 },
    { text: 'Outrun Farmer Harlow, dodge his carving knives,', font: '20px sans-serif' },
    { text: 'mind the ovens, and reach the woods to freedom.', font: '20px sans-serif', gap: 44 },
    { text: 'WASD / ARROWS — run      SPACE — hop      SHIFT — dash', font: 'bold 18px sans-serif', gap: 30 },
    { text: 'Hide in a haystack to lose the farmer.  P — pause   M — mute', font: '18px sans-serif', gap: 56 },
    { text: 'PRESS ENTER TO RUN', font: 'bold 26px sans-serif', color: '#ffdf3d' },
  ]);
  void game;
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 12, 4, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.font = '20px sans-serif';
  ctx.fillText('P — resume      R — restart', VIEW_W / 2, VIEW_H / 2 + 40);
  ctx.textAlign = 'left';
}

export function drawEnd(ctx, game) {
  const escaped = game.state === 'escaped';
  const distance = Math.max(0, Math.floor(game.turkey.x / 10));
  const score = game.world.score + distance + (escaped ? 1000 : 0);
  ctx.fillStyle = escaped ? 'rgba(30, 60, 20, 0.55)' : 'rgba(60, 16, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  titleCard(ctx, [
    { text: escaped ? 'ESCAPED!' : 'CAUGHT!', font: 'bold 56px sans-serif', color: escaped ? '#bfe8a0' : '#ff9a8a', gap: 70 },
    { text: escaped
      ? 'Gobble made it to the woods — no Thanksgiving dinner today!'
      : 'Farmer Harlow got his turkey after all…', font: '20px sans-serif', gap: 44 },
    { text: `SCORE  ${score}`, font: 'bold 30px sans-serif', color: '#ffe27a', gap: 42 },
    { text: `DISTANCE  ${distance} m      CORN  × ${game.world.corn}`, font: '20px sans-serif', gap: 40 },
    { text: `BEST DISTANCE  ${game.bestDistance} m`, font: '18px sans-serif', gap: 56 },
    { text: 'PRESS ENTER TO RUN AGAIN', font: 'bold 26px sans-serif', color: '#ffdf3d' },
  ]);
}
