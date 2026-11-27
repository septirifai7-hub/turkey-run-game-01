// render.js — draws one frame: the world (translated by the camera), the
// farmer and the turkey, then the HUD and the screens on top. The canvas is
// translated once per frame so every world draw works in world coordinates.

import { VIEW_W, VIEW_H } from './config.js';
import { drawWorld } from './world.js';
import { drawTurkey } from './turkey.js';
import { drawFarmer } from './farmer.js';
import { drawHUD, drawTitle, drawPaused, drawEnd } from './hud.js';

export function render(ctx, game, time) {
  const { world, turkey, farmer } = game;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);

  ctx.save();
  ctx.translate(-world.camX, 0);
  drawWorld(ctx, world, time);
  // The farmer runs behind the turkey; the turkey is drawn on top.
  drawFarmer(ctx, farmer, time);
  drawTurkey(ctx, turkey, time);
  ctx.restore();

  // Vignette: a soft dark edge so the HUD reads over any ground.
  const grad = ctx.createRadialGradient(
    VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45,
    VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95,
  );
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(20,10,0,0.28)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (game.state === 'title') drawTitle(ctx, game);
  else if (game.state === 'paused') { drawHUD(ctx, game); drawPaused(ctx); }
  else if (game.state === 'caught' || game.state === 'escaped') drawEnd(ctx, game);
  else drawHUD(ctx, game);
}
