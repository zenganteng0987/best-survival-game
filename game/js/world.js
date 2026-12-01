// world.js — creates the forest clearing, its resources, and the day/night cycle.

export const WORLD_W = 2400;
export const WORLD_H = 1800;
export const DAY_LENGTH = 120; // seconds per full day

export const RESOURCE_KINDS = {
  tree: { label: 'Pohon', yields: 'wood', amount: 3, color: '#2f6b2a', radius: 26 },
  rock: { label: 'Batu', yields: 'stone', amount: 3, color: '#8a8d90', radius: 22 },
  berry: { label: 'Berry', yields: 'berry', amount: 3, color: '#7a2e6d', radius: 18 },
  fiber: { label: 'Serat', yields: 'fiber', amount: 2, color: '#b7a642', radius: 16 },
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld(seed) {
  const random = mulberry32(seed);
  const resources = [];
  const decor = [];
  const counts = { tree: 46, rock: 26, berry: 22, fiber: 26 };
  for (const kind of Object.keys(counts)) {
    for (let i = 0; i < counts[kind]; i++) {
      resources.push({
        kind,
        x: 90 + random() * (WORLD_W - 180),
        y: 90 + random() * (WORLD_H - 180),
        amount: RESOURCE_KINDS[kind].amount,
        maxAmount: RESOURCE_KINDS[kind].amount,
        respawn: 0,
      });
    }
  }
  for (let i = 0; i < 260; i++) {
    decor.push({
      x: random() * WORLD_W, y: random() * WORLD_H,
      r: 2 + random() * 5, shade: random(),
    });
  }
  return { seed, resources, decor, structures: [], campfireLit: false };
}

// timeOfDay: 0 = dawn, 0.25 = noon, 0.5 = dusk, 0.75 = midnight.
export function daylight(timeOfDay) {
  const sun = Math.sin(timeOfDay * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5;
  return Math.max(0, Math.min(1, sun));
}

export function timeLabel(timeOfDay) {
  if (timeOfDay < 0.12) return 'Fajar';
  if (timeOfDay < 0.38) return 'Siang';
  if (timeOfDay < 0.5) return 'Sore';
  if (timeOfDay < 0.62) return 'Senja';
  if (timeOfDay < 0.88) return 'Malam';
  return 'Dini hari';
}

export function isNight(timeOfDay) {
  return daylight(timeOfDay) < 0.35;
}

export function updateWorld(game, dt) {
  game.timeOfDay += dt / DAY_LENGTH;
  if (game.timeOfDay >= 1) {
    game.timeOfDay -= 1;
    game.day += 1;
    game.onNewDay(game.day);
  }
  for (const res of game.world.resources) {
    if (res.amount <= 0) {
      res.respawn -= dt;
      if (res.respawn <= 0) res.amount = res.maxAmount;
    }
  }
}

export function drawWorld(ctx, game, camera) {
  const light = daylight(game.timeOfDay);
  const sky = light > 0.6 ? '#4a7a33' : light > 0.25 ? '#5d6b34' : '#1d2b1a';
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 800);
  // Grass patches.
  for (const d of game.world.decor) {
    const sx = d.x - camera.x, sy = d.y - camera.y;
    if (sx < -10 || sx > 1290 || sy < -10 || sy > 810) continue;
    ctx.fillStyle = d.shade > 0.5 ? 'rgba(20,60,20,0.35)' : 'rgba(120,160,60,0.25)';
    ctx.beginPath(); ctx.arc(sx, sy, d.r, 0, Math.PI * 2); ctx.fill();
  }
  // Camp clearing ring at spawn.
  ctx.strokeStyle = 'rgba(220,190,120,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(1200 - camera.x, 900 - camera.y, 130, 0, Math.PI * 2); ctx.stroke();
  for (const res of game.world.resources) drawResource(ctx, res, camera);
  for (const s of game.world.structures) drawStructure(ctx, s, camera);
}

function drawResource(ctx, res, camera) {
  if (res.amount <= 0) return;
  const x = res.x - camera.x, y = res.y - camera.y;
  if (x < -60 || x > 1340 || y < -60 || y > 860) return;
  const kind = RESOURCE_KINDS[res.kind];
  if (res.kind === 'tree') {
    ctx.fillStyle = '#5a3d22';
    ctx.fillRect(x - 5, y - 6, 10, 22);
    ctx.fillStyle = kind.color;
    ctx.beginPath(); ctx.arc(x, y - 22, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f8a37';
    ctx.beginPath(); ctx.arc(x - 10, y - 30, 14, 0, Math.PI * 2); ctx.fill();
  } else if (res.kind === 'rock') {
    ctx.fillStyle = kind.color;
    ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6d7073';
    ctx.beginPath(); ctx.arc(x - 6, y - 5, 9, 0, Math.PI * 2); ctx.fill();
  } else if (res.kind === 'berry') {
    ctx.fillStyle = '#3d6b2f';
    ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d23b6e';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * 10, y + Math.sin(a) * 8, 4, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.strokeStyle = kind.color; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 6, y + 8); ctx.lineTo(x + i * 7, y - 12 - Math.abs(i)); ctx.stroke();
    }
  }
  if (res.amount < res.maxAmount) {
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(String(res.amount), x, y - 34);
  }
}

export function drawStructure(ctx, s, camera) {
  const x = s.x - camera.x, y = s.y - camera.y;
  if (x < -120 || x > 1400 || y < -120 || y > 920) return;
  if (s.kind === 'campfire') {
    ctx.fillStyle = '#6b6b6b';
    ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x - 14, y - 4, 28, 7);
    ctx.fillRect(x - 14, y + 2, 28, 7);
    ctx.fillStyle = s.lit ? '#ff9a2e' : '#555';
    ctx.beginPath(); ctx.arc(x, y - 8, s.lit ? 13 : 7, 0, Math.PI * 2); ctx.fill();
    if (s.lit) {
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath(); ctx.arc(x, y - 12, 6, 0, Math.PI * 2); ctx.fill();
    }
  } else if (s.kind === 'wall') {
    ctx.fillStyle = '#7a5a30';
    ctx.fillRect(x - 30, y - 10, 60, 20);
    ctx.fillStyle = '#8f6d3c';
    for (let i = 0; i < 4; i++) ctx.fillRect(x - 26 + i * 15, y - 16, 6, 26);
  } else if (s.kind === 'pyre') {
    ctx.fillStyle = '#6b6b6b';
    ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x - 22, y - 10, 44, 12);
    ctx.fillStyle = s.lit ? '#ff9a2e' : '#777';
    ctx.beginPath(); ctx.arc(x, y - 18, s.lit ? 22 : 10, 0, Math.PI * 2); ctx.fill();
    if (s.lit) {
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath(); ctx.arc(x, y - 26, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('SIGNAL PYRE — MENYALA', x, y - 52);
    }
  }
}

// Warm light spots drawn after the darkness overlay.
export function drawLights(ctx, game, camera) {
  const spots = [];
  for (const s of game.world.structures) {
    if (s.kind === 'campfire' && s.lit) spots.push({ x: s.x, y: s.y, r: 220 });
    if (s.kind === 'pyre' && s.lit) spots.push({ x: s.x, y: s.y, r: 320 });
  }
  if (game.player.hasTorch) spots.push({ x: game.player.x, y: game.player.y, r: 170 });
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const spot of spots) {
    const x = spot.x - camera.x, y = spot.y - camera.y;
    const g = ctx.createRadialGradient(x, y, 10, x, y, spot.r);
    g.addColorStop(0, 'rgba(255,170,60,0.30)');
    g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, spot.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
