// main.js — game state, the main loop, input, demo states, and win/lose.

import { createWorld, updateWorld, drawWorld, drawLights, daylight, isNight } from './world.js';
import { createPlayer, updatePlayer, eatBerry, drawPlayer } from './player.js';
import { gatherTick, drawGatherPrompt, nearestResource } from './gather.js';
import { RECIPES, craft, renderRecipes } from './crafting.js';
import { spawnWolvesForNight, updateWolves, attackWolves, drawWolves } from './enemies.js';
import { updateHud, renderInventory } from './hud.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export function createGame() {
  const game = {
    day: 1,
    timeOfDay: 0.06,
    world: createWorld(20261130),
    player: createPlayer(),
    inventory: { wood: 0, stone: 0, berry: 0, fiber: 0 },
    wolves: [],
    gatherProgress: 0,
    gatherTarget: null,
    pyreBuilt: false,
    started: false,
    over: false,
    won: false,
    nightSpawned: false,
    messageTimer: 0,
    audio: createAudio(),
    hud: { renderRecipes },
    camera: { x: 560, y: 500 },
    onHarvest() { /* hook for future scoring */ },
    onNewDay(day) {
      game.wolves = [];
      game.nightSpawned = false;
      if (day <= 5) {
        game.showMessage('Hari ' + day + ' — ' + (day === 5 ? 'hari terakhir! Bangun Signal Pyre.' : 'bertahanlah sampai malam.'));
        game.audio.play('howl');
      }
    },
    showMessage(text) {
      const el = document.getElementById('message');
      el.textContent = text;
      clearTimeout(game.messageTimer);
      game.messageTimer = setTimeout(() => { el.textContent = ''; }, 3200);
    },
    endGame(won) {
      game.over = true;
      game.won = won;
      const screen = document.getElementById('end-screen');
      const title = document.getElementById('end-title');
      const text = document.getElementById('end-text');
      if (won) {
        title.textContent = 'DISELAMATKAN!';
        text.textContent = 'Signal Pyre menyala di Hari 5. Tim penyelamat menemukanmu di Ashen Hollow. Kamu bertahan ' + game.day + ' hari.';
      } else {
        title.textContent = 'KAMU TIDAK BERTAHAN';
        text.textContent = 'Hutan Ashen Hollow menelanmu di Hari ' + game.day + '. Coba lagi — kumpulkan lebih banyak, buat campfire sebelum malam.';
      }
      screen.classList.remove('hidden');
    },
  };
  return game;
}

const game = createGame();
window.__game = game;

const keys = {};
let mouseDown = false;

function applyDemo(mode) {
  game.started = true;
  document.getElementById('title-screen').classList.add('hidden');
  game.audio.init();
  if (mode === 'day') {
    game.day = 2; game.timeOfDay = 0.3;
    game.inventory = { wood: 6, stone: 4, berry: 5, fiber: 3 };
    game.player.hasAxe = true;
    game.world.structures.push({ kind: 'campfire', x: 1290, y: 960, lit: true });
    game.wolves.push({ x: 1560, y: 860, hp: 40, speed: 150, attackCooldown: 0, state: 'hunt', howled: true });
    game.showMessage('Siang Hari 2 — kumpulkan kayu dan batu, siapkan malam.');
  } else if (mode === 'night') {
    game.day = 3; game.timeOfDay = 0.78;
    game.inventory = { wood: 8, stone: 5, berry: 4, fiber: 4 };
    game.player.hasAxe = true;
    game.player.hasTorch = true;
    game.world.structures.push({ kind: 'campfire', x: 1290, y: 960, lit: true });
    game.world.structures.push({ kind: 'wall', x: 1380, y: 900, lit: false });
    game.wolves.push({ x: 1450, y: 820, hp: 40, speed: 150, attackCooldown: 0, state: 'hunt', howled: true });
    game.wolves.push({ x: 1060, y: 1020, hp: 40, speed: 150, attackCooldown: 0, state: 'hunt', howled: true });
    game.nightSpawned = true;
    game.showMessage('Malam Hari 3 — serigala datang! Tetap dekat api.');
  } else if (mode === 'craft') {
    game.day = 2; game.timeOfDay = 0.3;
    game.inventory = { wood: 9, stone: 7, berry: 6, fiber: 5 };
    game.player.hasAxe = true;
    game.world.structures.push({ kind: 'campfire', x: 1290, y: 960, lit: true });
    game.world.structures.push({ kind: 'wall', x: 1380, y: 900, lit: false });
    document.getElementById('craft-panel').classList.remove('hidden');
    renderRecipes(game);
    game.showMessage('Crafting terbuka — buat obor, campfire, dan dinding.');
  } else if (mode === 'victory') {
    game.day = 5; game.timeOfDay = 0.3;
    game.inventory = { wood: 2, stone: 1, berry: 3, fiber: 1 };
    game.player.hasAxe = true;
    game.player.hasTorch = true;
    game.pyreBuilt = true;
    game.world.structures.push({ kind: 'pyre', x: 1330, y: 920, lit: true });
    game.world.structures.push({ kind: 'campfire', x: 1290, y: 980, lit: true });
    game.endGame(true);
  }
  updateHud(game);
  renderRecipes(game);
}

function startGame() {
  game.started = true;
  game.audio.init();
  document.getElementById('title-screen').classList.add('hidden');
  game.showMessage('Hari 1 — kumpulkan kayu, batu, berry, dan serat sebelum malam.');
}

document.getElementById('start-btn').addEventListener('click', startGame);
document.getElementById('restart-btn').addEventListener('click', () => window.location.reload());

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  keys[key] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
  if (!game.started) {
    if (key === 'enter') startGame();
    return;
  }
  if (game.over) {
    if (key === 'r') window.location.reload();
    return;
  }
  if (key === 'c') {
    const panel = document.getElementById('craft-panel');
    panel.classList.toggle('hidden');
    if (!panel.classList.contains('hidden')) renderRecipes(game);
  }
  if (key === 'q') { eatBerry(game); game.audio.play('eat'); }
  if (key === ' ') attackWolves(game, 0, 0);
  if (['1', '2', '3', '4', '5'].includes(key)) {
    const recipe = RECIPES[Number(key) - 1];
    if (recipe) craft(game, recipe.id);
  }
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

canvas.addEventListener('mousedown', (e) => {
  mouseDown = true;
  game.audio.init();
  if (!game.started || game.over) return;
  attackWolves(game, e.offsetX, e.offsetY);
});
window.addEventListener('mouseup', () => { mouseDown = false; });

function updateCamera() {
  const p = game.player;
  game.camera.x = Math.max(0, Math.min(2400 - 1280, p.x - 640));
  game.camera.y = Math.max(0, Math.min(1800 - 800, p.y - 400));
}

function draw() {
  drawWorld(ctx, game, game.camera);
  drawPlayer(ctx, game, game.camera);
  drawWolves(ctx, game, game.camera);
  drawGatherPrompt(ctx, game, game.camera);
  const light = daylight(game.timeOfDay);
  if (light < 0.98) {
    ctx.fillStyle = 'rgba(8,10,38,' + ((1 - light) * 0.72).toFixed(3) + ')';
    ctx.fillRect(0, 0, 1280, 800);
    drawLights(ctx, game, game.camera);
  }
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.started && !game.over) {
    updateWorld(game, dt);
    updatePlayer(game, keys, dt);
    if (keys['e']) gatherTick(game, dt);
    else game.gatherProgress = 0;
    if (isNight(game.timeOfDay) && !game.nightSpawned) {
      game.nightSpawned = true;
      spawnWolvesForNight(game);
    }
    updateWolves(game, dt);
    updateCamera();
    updateHud(game);
  }
  draw();
  requestAnimationFrame(loop);
}

const params = new URLSearchParams(window.location.search);
const demo = params.get('demo');
if (demo) applyDemo(demo);
updateHud(game);
renderRecipes(game);
requestAnimationFrame(loop);
