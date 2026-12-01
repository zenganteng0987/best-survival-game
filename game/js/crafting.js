// crafting.js — recipes: tools to make and things to build, and the craft panel.

export const RECIPES = [
  {
    id: 'axe', name: 'Kapak', cost: { wood: 2, stone: 1 },
    desc: 'Kumpul 2x lebih cepat, serang lebih kuat.',
    once: true, built: (g) => g.player.hasAxe,
    apply: (g) => { g.player.hasAxe = true; },
  },
  {
    id: 'torch', name: 'Obor', cost: { wood: 1, fiber: 1 },
    desc: 'Cahaya di malam hari, serigala menjauh.',
    once: true, built: (g) => g.player.hasTorch,
    apply: (g) => { g.player.hasTorch = true; },
  },
  {
    id: 'campfire', name: 'Campfire', cost: { wood: 3, stone: 2 },
    desc: 'Api unggun: pulihkan HP, usir serigala.',
    once: false, built: () => false,
    apply: (g) => {
      g.world.structures.push({
        kind: 'campfire', x: g.player.x + 70 * g.player.facing, y: g.player.y + 30,
        lit: true,
      });
    },
  },
  {
    id: 'wall', name: 'Dinding Kayu', cost: { wood: 4 },
    desc: 'Penghalang yang menghentikan serigala.',
    once: false, built: () => false,
    apply: (g) => {
      g.world.structures.push({
        kind: 'wall', x: g.player.x + 80 * g.player.facing, y: g.player.y,
        lit: false,
      });
    },
  },
  {
    id: 'pyre', name: 'Signal Pyre', cost: { wood: 5, stone: 3, fiber: 2 },
    desc: 'Tumpukan sinyal. Hanya bisa dibangun mulai Hari 5 — lalu datang penyelamat.',
    once: true, built: (g) => g.pyreBuilt,
    apply: (g) => {
      g.pyreBuilt = true;
      g.world.structures.push({ kind: 'pyre', x: g.player.x + 90, y: g.player.y, lit: true });
      g.audio.play('win');
      g.showMessage('Signal Pyre menyala! Penyelamat sedang menuju kemari...');
      setTimeout(() => { if (!g.over) g.endGame(true); }, 3500);
    },
  },
];

const COST_NAMES = { wood: 'Kayu', stone: 'Batu', berry: 'Berry', fiber: 'Serat' };

export function costText(cost) {
  return Object.entries(cost).map(([k, v]) => v + ' ' + COST_NAMES[k]).join(' + ');
}

export function canCraft(game, recipe) {
  if (recipe.once && recipe.built(game)) return false;
  if (recipe.id === 'pyre' && game.day < 5) return false;
  return Object.entries(recipe.cost).every(([k, v]) => game.inventory[k] >= v);
}

export function craft(game, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  if (!canCraft(game, recipe)) {
    if (recipe.id === 'pyre' && game.day < 5) {
      game.showMessage('Signal Pyre hanya bisa dibangun mulai Hari 5. Bertahanlah dulu!');
    } else {
      game.showMessage('Bahan kurang: butuh ' + costText(recipe.cost) + '.');
    }
    return false;
  }
  for (const [k, v] of Object.entries(recipe.cost)) game.inventory[k] -= v;
  recipe.apply(game);
  game.audio.play('craft');
  game.showMessage(recipe.name + ' dibuat!');
  game.hud.renderRecipes(game);
  return true;
}

export function renderRecipes(game) {
  const list = document.getElementById('recipe-list');
  list.innerHTML = '';
  for (const recipe of RECIPES) {
    const row = document.createElement('div');
    row.className = 'recipe';
    const info = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'r-name';
    name.textContent = recipe.name;
    const cost = document.createElement('div');
    cost.className = 'r-cost';
    cost.textContent = costText(recipe.cost);
    const desc = document.createElement('div');
    desc.className = 'r-desc';
    desc.textContent = recipe.desc;
    info.append(name, cost, desc);
    row.appendChild(info);
    if (recipe.once && recipe.built(game)) {
      const done = document.createElement('span');
      done.className = 'built';
      done.textContent = 'Sudah dibuat';
      row.appendChild(done);
    } else {
      const btn = document.createElement('button');
      btn.textContent = 'Buat';
      btn.disabled = !canCraft(game, recipe);
      btn.addEventListener('click', () => craft(game, recipe.id));
      row.appendChild(btn);
    }
    list.appendChild(row);
  }
}
