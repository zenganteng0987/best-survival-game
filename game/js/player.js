// player.js — the survivor: movement, hunger, health, eating, and drawing.

export function createPlayer() {
  return {
    x: 1200, y: 900,
    hp: 100, hunger: 100,
    speed: 210,
    facing: 1,
    hasAxe: false,
    hasTorch: false,
    swingTimer: 0,
    swingAngle: 0,
    walkPhase: 0,
    moving: false,
  };
}

export function updatePlayer(game, keys, dt) {
  const p = game.player;
  let dx = 0, dy = 0;
  if (keys['arrowleft'] || keys['a']) dx -= 1;
  if (keys['arrowright'] || keys['d']) dx += 1;
  if (keys['arrowup'] || keys['w']) dy -= 1;
  if (keys['arrowdown'] || keys['s']) dy += 1;
  const len = Math.hypot(dx, dy);
  p.moving = len > 0;
  if (len > 0) {
    dx /= len; dy /= len;
    p.x = Math.max(40, Math.min(2360, p.x + dx * p.speed * dt));
    p.y = Math.max(40, Math.min(1760, p.y + dy * p.speed * dt));
    if (dx !== 0) p.facing = dx > 0 ? 1 : -1;
    p.walkPhase += dt * 10;
  }
  if (p.swingTimer > 0) p.swingTimer -= dt;

  // Hunger drains; starving drains health.
  p.hunger = Math.max(0, p.hunger - dt * 0.55);
  if (p.hunger <= 0) p.hp = Math.max(0, p.hp - dt * 2);

  // Campfire heals.
  for (const s of game.world.structures) {
    if (s.kind === 'campfire' && s.lit) {
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < 160) p.hp = Math.min(100, p.hp + dt * 3);
    }
  }
  if (p.hp <= 0 && !game.over) game.endGame(false);
}

export function eatBerry(game) {
  const p = game.player;
  if (game.inventory.berry <= 0) {
    game.showMessage('Tidak ada berry. Kumpulkan dari semak ungu.');
    return false;
  }
  if (p.hunger >= 99 && p.hp >= 99) {
    game.showMessage('Sudah kenyang dan sehat.');
    return false;
  }
  game.inventory.berry -= 1;
  p.hunger = Math.min(100, p.hunger + 28);
  p.hp = Math.min(100, p.hp + 6);
  game.showMessage('Makan berry. +28 lapar, +6 HP.');
  return true;
}

export function drawPlayer(ctx, game, camera) {
  const p = game.player;
  const x = p.x - camera.x, y = p.y - camera.y;
  const bob = p.moving ? Math.sin(p.walkPhase) * 3 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 16, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(x - 9, y + 2 + bob, 7, 14);
  ctx.fillRect(x + 2, y + 2 - bob, 7, 14);
  // Cloak body.
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath(); ctx.arc(x, y - 6, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x - 15, y - 8, 30, 14);
  // Head + hood.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(x, y - 24, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.beginPath(); ctx.arc(x, y - 26, 11, Math.PI, 0); ctx.fill();
  // Axe in hand when owned, swinging on attack.
  if (p.hasAxe) {
    const ang = p.swingTimer > 0 ? -1.2 + (0.25 - p.swingTimer) * 8 : -0.5;
    ctx.save();
    ctx.translate(x + 14 * p.facing, y - 6);
    ctx.rotate(ang * p.facing);
    ctx.fillStyle = '#6b4a22'; ctx.fillRect(0, -2, 22, 4);
    ctx.fillStyle = '#c8ccd0'; ctx.fillRect(18, -8, 8, 16);
    ctx.restore();
  }
  // Torch glow dot.
  if (p.hasTorch) {
    ctx.fillStyle = '#ff9a2e';
    ctx.beginPath(); ctx.arc(x - 16 * p.facing, y - 10, 5, 0, Math.PI * 2); ctx.fill();
  }
  // Name tag.
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('Kamu', x, y - 44);
}
