// hud.js — the heads-up display: day/time, health, hunger, inventory, gear.

import { daylight, timeLabel } from './world.js';

const INV_NAMES = {
  wood: 'Kayu', stone: 'Batu', berry: 'Berry', fiber: 'Serat',
};
const INV_COLORS = {
  wood: '#b07a3a', stone: '#9a9da0', berry: '#d23b6e', fiber: '#cbbf4e',
};

export function renderInventory(game) {
  const box = document.getElementById('inventory');
  box.innerHTML = '';
  for (const key of ['wood', 'stone', 'berry', 'fiber']) {
    const slot = document.createElement('div');
    slot.className = 'inv-slot';
    const count = document.createElement('span');
    count.className = 'inv-count';
    count.style.color = INV_COLORS[key];
    count.textContent = String(game.inventory[key]);
    const name = document.createElement('span');
    name.className = 'inv-name';
    name.textContent = INV_NAMES[key];
    slot.append(count, name);
    box.appendChild(slot);
  }
  const gear = [];
  if (game.player.hasAxe) gear.push('Kapak');
  if (game.player.hasTorch) gear.push('Obor');
  const fires = game.world.structures.filter((s) => s.kind === 'campfire').length;
  if (fires > 0) gear.push('Campfire x' + fires);
  if (game.pyreBuilt) gear.push('Signal Pyre');
  document.getElementById('gear-line').textContent = gear.length > 0 ? gear.join(' · ') : 'Belum ada peralatan';
}

export function updateHud(game) {
  document.getElementById('day-label').textContent = 'HARI ' + game.day + ' / 5';
  const light = daylight(game.timeOfDay);
  const icon = document.getElementById('time-icon');
  icon.textContent = light > 0.5 ? '☀' : light > 0.25 ? '🌤' : '☾';
  document.getElementById('time-label').textContent = timeLabel(game.timeOfDay);
  const hp = Math.max(0, Math.round(game.player.hp));
  const hunger = Math.max(0, Math.round(game.player.hunger));
  document.getElementById('hp-fill').style.width = hp + '%';
  document.getElementById('hp-num').textContent = String(hp);
  document.getElementById('hunger-fill').style.width = hunger + '%';
  document.getElementById('hunger-num').textContent = String(hunger);
  renderInventory(game);
}
