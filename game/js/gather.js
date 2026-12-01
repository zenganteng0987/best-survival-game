// gather.js — finding and harvesting resources: wood, stone, berry, fiber.

import { RESOURCE_KINDS } from './world.js';

export const GATHER_RANGE = 70;
export const GATHER_TIME = 0.55;

export function nearestResource(game) {
  const p = game.player;
  let best = null, bestD = GATHER_RANGE + 60;
  for (const res of game.world.resources) {
    if (res.amount <= 0) continue;
    const d = Math.hypot(res.x - p.x, res.y - p.y);
    if (d < bestD) { best = res; bestD = d; }
  }
  return best;
}

export function gatherTick(game, dt) {
  const res = nearestResource(game);
  if (!res) { game.gatherProgress = 0; return; }
  game.gatherTarget = res;
  game.gatherProgress += dt / GATHER_TIME * (game.player.hasAxe ? 1.8 : 1);
  if (game.gatherProgress >= 1) {
    game.gatherProgress = 0;
    harvestResource(game, res);
  }
}

function harvestResource(game, res) {
  const kind = RESOURCE_KINDS[res.kind];
  const yieldAmount = game.player.hasAxe && (res.kind === 'tree' || res.kind === 'rock') ? 2 : 1;
  res.amount -= 1;
  if (res.amount <= 0) res.respawn = 25;
  game.inventory[kind.yields] += yieldAmount;
  game.audio.play('pickup');
  const names = { wood: 'Kayu', stone: 'Batu', berry: 'Berry', fiber: 'Serat' };
  game.showMessage('+' + yieldAmount + ' ' + names[kind.yields] + ' dari ' + kind.label + '.');
  game.onHarvest(kind.yields, yieldAmount);
}

export function drawGatherPrompt(ctx, game, camera) {
  const res = nearestResource(game);
  if (!res) return;
  const x = res.x - camera.x, y = res.y - camera.y;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 62, y - 66, 124, 22);
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('Tekan E: kumpulkan', x, y - 50);
  if (game.gatherProgress > 0) {
    ctx.fillStyle = '#000'; ctx.fillRect(x - 30, y - 44, 60, 7);
    ctx.fillStyle = '#8fd18f'; ctx.fillRect(x - 30, y - 44, 60 * game.gatherProgress, 7);
  }
}
