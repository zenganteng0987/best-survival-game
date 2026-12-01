// enemies.js — night wolves: they spawn after dark, chase, attack, and fear fire.

export function createWolf(x, y) {
  return {
    x, y, hp: 40, speed: 150,
    attackCooldown: 0, state: 'hunt', howled: false,
  };
}

export function spawnWolvesForNight(game) {
  const count = 1 + Math.min(3, game.day);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + game.day;
    const dist = 620;
    game.wolves.push(createWolf(
      game.player.x + Math.cos(angle) * dist,
      game.player.y + Math.sin(angle) * dist,
    ));
  }
  game.audio.play('howl');
  game.showMessage('Serigala datang! Dekat api agar mereka menjauh.');
}

export function updateWolves(game, dt) {
  const p = game.player;
  for (const wolf of game.wolves) {
    if (wolf.attackCooldown > 0) wolf.attackCooldown -= dt;
    const d = Math.hypot(p.x - wolf.x, p.y - wolf.y);
    // Fire repels: campfire, pyre, or a lit torch.
    let nearestFire = Infinity;
    for (const s of game.world.structures) {
      if ((s.kind === 'campfire' || s.kind === 'pyre') && s.lit) {
        nearestFire = Math.min(nearestFire, Math.hypot(wolf.x - s.x, wolf.y - s.y));
      }
    }
    const torchDist = p.hasTorch ? d : Infinity;
    if (nearestFire < 200 || torchDist < 130) {
      wolf.state = 'flee';
    } else if (d < 520) {
      wolf.state = 'hunt';
    }
    if (wolf.state === 'flee') {
      const away = Math.max(1, Math.hypot(wolf.x - p.x, wolf.y - p.y));
      wolf.x += ((wolf.x - p.x) / away) * wolf.speed * dt;
      wolf.y += ((wolf.y - p.y) / away) * wolf.speed * dt;
    } else if (d > 34) {
      wolf.x += ((p.x - wolf.x) / d) * wolf.speed * dt;
      wolf.y += ((p.y - wolf.y) / d) * wolf.speed * dt;
    } else if (wolf.attackCooldown <= 0) {
      wolf.attackCooldown = 1.1;
      p.hp = Math.max(0, p.hp - 9);
      game.audio.play('hurt');
      game.showMessage('Serigala menggigit! -9 HP.');
      if (p.hp <= 0 && !game.over) game.endGame(false);
    }
    // Walls block wolves.
    for (const s of game.world.structures) {
      if (s.kind !== 'wall') continue;
      const wd = Math.hypot(wolf.x - s.x, wolf.y - s.y);
      if (wd < 44) {
        wolf.x = s.x + ((wolf.x - s.x) / Math.max(1, wd)) * 44;
        wolf.y = s.y + ((wolf.y - s.y) / Math.max(1, wd)) * 44;
      }
    }
  }
  // Remove wolves that fled far away at dawn.
  game.wolves = game.wolves.filter((w) => Math.hypot(w.x - p.x, w.y - p.y) < 1400);
}

export function attackWolves(game, mouseX, mouseY) {
  const p = game.player;
  p.swingTimer = 0.25;
  const damage = p.hasAxe ? 26 : 10;
  let hit = false;
  for (const wolf of game.wolves) {
    const d = Math.hypot(wolf.x - p.x, wolf.y - p.y);
    if (d < 95) {
      wolf.hp -= damage;
      hit = true;
      wolf.x += ((wolf.x - p.x) / Math.max(1, d)) * 26;
      wolf.y += ((wolf.y - p.y) / Math.max(1, d)) * 26;
    }
  }
  if (hit) {
    game.audio.play('hit');
    game.wolves = game.wolves.filter((w) => {
      if (w.hp <= 0) {
        game.inventory.fiber += 2;
        game.showMessage('Serigala kalah! +2 Serat dari bulunya.');
        return false;
      }
      return true;
    });
  } else {
    game.audio.play('swing');
  }
}

export function drawWolves(ctx, game, camera) {
  for (const wolf of game.wolves) {
    const x = wolf.x - camera.x, y = wolf.y - camera.y;
    if (x < -80 || x > 1360 || y < -80 || y > 880) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(x, y + 12, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5d6066';
    ctx.beginPath(); ctx.ellipse(x, y, 24, 13, 0, 0, Math.PI * 2); ctx.fill();
    const dir = wolf.x < game.player.x ? 1 : -1;
    ctx.beginPath(); ctx.arc(x + 20 * dir, y - 4, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 14 * dir, y - 12); ctx.lineTo(x + 18 * dir, y - 22); ctx.lineTo(x + 23 * dir, y - 11); ctx.fill();
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath(); ctx.arc(x + 23 * dir, y - 6, 2.5, 0, Math.PI * 2); ctx.fill();
    // Health bar.
    ctx.fillStyle = '#000'; ctx.fillRect(x - 20, y - 30, 40, 5);
    ctx.fillStyle = '#c0392b'; ctx.fillRect(x - 20, y - 30, 40 * (wolf.hp / 40), 5);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('SERIGALA', x, y - 36);
  }
}
