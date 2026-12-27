import * as THREE from '../lib/three.module.js';
import { CHARACTERS, WEAPONS, MAX_WEAPONS, MAX_BONUSES, RARITIES, TOTEM_BUFFS } from './config.js';
import { createWorld, LIMIT } from './world.js';
import { createHero } from './hero.js';
import { createInput } from './input.js';
import { Enemies } from './enemies.js';
import { Arsenal } from './weapons.js';
import { Loot, TOTEM_TIME } from './loot.js';
import { createStats, applyMods, maxHp } from './stats.js';
import { createMenu } from './menu.js';
import { save, persist } from './save.js';

const $ = s => document.querySelector(s);
const canvas = $('#game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 300);
const resize = () => {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
};
addEventListener('resize', resize);
resize();

const moveHorizon = createWorld(scene);
let def = CHARACTERS.goku, heroId = 'goku';
const hero = createHero(def.image);
scene.add(hero);
const input = createInput(canvas);
const enemies = new Enemies(scene);
const arsenal = new Arsenal(scene, enemies);
const loot = new Loot(scene);
const map = $('#map').getContext('2d');

const gemGeo = new THREE.OctahedronGeometry(0.28);
const gemMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
let gems = [];
let player, time, kills, level, xp, gold, items, stats, toastTime = 0, state = 'menu';

const need = () => 5 + (level - 1) * 4;

function start(id = heroId) {
  heroId = id;
  def = CHARACTERS[id];
  stats = createStats(id);
  enemies.stats = stats;
  loot.reset();
  items = [];
  gold = 0;
  camera.far = save.options.farView ? 300 : 110;
  scene.fog.near = save.options.farView ? 60 : 40;
  scene.fog.far = save.options.farView ? 160 : 100;
  camera.updateProjectionMatrix();
  gems.forEach(g => scene.remove(g));
  gems = [];
  enemies.reset();
  arsenal.reset();
  arsenal.add(def.startWeapon);
  player = { x: 0, y: 0, z: 0, vy: 0, hp: maxHp(stats), invul: 0, dash: 0, dashCd: 0, fx: 0, fz: -1 };
  time = kills = xp = 0;
  level = 1;
  $('#hud').hidden = false;
  renderSlots();
  renderItems();
  resume();
}

function resume() {
  state = 'play';
  $('#screen').hidden = true;
  input.keys.clear();
  input.interact = false;
  canvas.requestPointerLock?.()?.catch?.(() => {});
}

function showScreen(next, message, button) {
  state = next;
  document.exitPointerLock?.();
  $('#screen').hidden = false;
  $('#quit').hidden = next === 'choice';
  $('#quit').textContent = next === 'pause' ? 'Abandonner' : 'Menu principal';
  $('#msg').textContent = message;
  $('#choices').replaceChildren();
  $('#play').hidden = !button;
  if (button) $('#play').textContent = button;
}

function choose(message, choices) {
  showScreen('choice', message);
  for (const c of choices) {
    const btn = document.createElement('button');
    btn.innerHTML = c.html;
    if (c.color) { btn.style.borderColor = c.color; btn.style.boxShadow = `0 0 16px ${c.color}`; }
    btn.onclick = () => { c.pick(); resume(); };
    $('#choices').append(btn);
  }
}

const sample = list => [...list].sort(() => Math.random() - 0.5).slice(0, 3);

function levelUp() {
  xp -= need();
  level++;
  const pool = Object.keys(WEAPONS).filter(id => arsenal.has(id) || arsenal.owned.length < MAX_WEAPONS);
  choose(`Niveau ${level} ! Choisis une amélioration.`, sample(pool).map(id => {
    const w = WEAPONS[id], owned = arsenal.has(id);
    const up = owned && arsenal.roll(id);
    const rarity = up && RARITIES[up.rarity];
    return {
      html: `<b>${w.icon}</b>${w.name}<small>${owned ? `<span style="color:${rarity.color}">${rarity.name}</span><br>Niveau ${owned.level + 1} : ${up.label}` : `Nouveau : ${w.desc}`}</small>`,
      color: rarity?.color,
      pick: () => { arsenal.add(id, up); renderSlots(); },
    };
  }));
}

function addMods(mods) {
  const before = maxHp(stats);
  applyMods(stats, mods);
  player.hp += Math.max(0, maxHp(stats) - before);
}

function totemChoice() {
  $('#charge').hidden = true;
  choose('Totem activé ! Choisis un buff.', sample(TOTEM_BUFFS).map(b => ({
    html: `<b>🗿</b>${b.name}<small>${b.desc}</small>`,
    pick: () => addMods(b.mods),
  })));
}

function toast(html, color = '#fff') {
  $('#toast').innerHTML = html;
  $('#toast').style.borderColor = color;
  toastTime = 3;
}

function renderItems() {
  const counts = new Map();
  for (const i of items) counts.set(i, (counts.get(i) || 0) + 1);
  $('#items').innerHTML = [...counts].map(([i, n]) =>
    `<div style="border-color:${RARITIES[i.rarity].color}">${i.icon} ${i.name}${n > 1 ? ` x${n}` : ''}</div>`).join('');
}

function interact(dt) {
  const chest = loot.nearChest(player);
  const price = loot.price();
  $('#prompt').textContent = chest ? `E : ouvrir le coffre (${price} or)` : '';
  if (input.interact && chest) {
    if (gold < price) toast(`Il te faut ${price} or.`);
    else {
      gold -= price;
      const item = loot.open(chest);
      items.push(item);
      addMods(item.mods);
      renderItems();
      const r = RARITIES[item.rarity];
      toast(`<small style="color:${r.color}">${r.name}</small>${item.icon} ${item.name}<small>${item.desc}</small>`, r.color);
    }
  }
  input.interact = false;
  toastTime -= dt;
  $('#toast').hidden = toastTime <= 0;

  const charging = loot.totems.find(t => !t.used && t.charge > 0);
  $('#charge').hidden = !charging;
  if (charging) $('#charge i').style.width = `${charging.charge / TOTEM_TIME * 100}%`;
}

function gameOver(title) {
  const gems = Math.floor(time / 6) + Math.floor(kills / 8) + (level - 1) * 3;
  save.gems += gems;
  persist();
  showScreen('over', `${title} Niveau ${level}, ${clock()}, ${kills} aliens. Tu gagnes 💎 ${gems}.`, 'Rejouer');
}

function renderSlots() {
  const slot = html => `<div class="slot">${html}</div>`;
  $('#weapons').innerHTML = Array.from({ length: MAX_WEAPONS }, (_, i) => {
    const w = arsenal.owned[i];
    return slot(w ? `<b>${WEAPONS[w.id].icon}</b>Niv. ${w.level}` : '');
  }).join('');
  $('#bonuses').innerHTML = Array.from({ length: MAX_BONUSES }, () => slot('bonus')).join('');
}

function updatePlayer(dt) {
  const { yaw } = input.camera;
  const m = input.move();
  let dx = -Math.sin(yaw) * m.y + Math.cos(yaw) * m.x;
  let dz = -Math.cos(yaw) * m.y - Math.sin(yaw) * m.x;
  const len = Math.hypot(dx, dz);
  if (len) { dx /= len; dz /= len; player.fx = dx; player.fz = dz; }

  player.dashCd -= dt;
  player.dash -= dt;
  if (input.dash() && player.dashCd <= 0) { player.dash = 0.18; player.dashCd = 1.2; }
  const speed = def.speed * stats.speed * (player.dash > 0 ? 3 : 1);
  if (player.dash > 0) { dx = player.fx; dz = player.fz; }
  player.x = THREE.MathUtils.clamp(player.x + dx * speed * dt, -LIMIT, LIMIT);
  player.z = THREE.MathUtils.clamp(player.z + dz * speed * dt, -LIMIT, LIMIT);

  if (input.jump() && player.y === 0) player.vy = 11;
  player.vy -= 30 * dt;
  player.y = Math.max(0, player.y + player.vy * dt);
  if (player.y === 0) player.vy = 0;

  const side = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  const toward = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  hero.animate(dt, { moving: len > 0, airborne: player.y > 0, dashing: player.dash > 0, side, toward });
}

function update(dt) {
  time += dt;
  updatePlayer(dt);
  arsenal.update(dt, player);

  const hurt = enemies.update(dt, time, player, input.camera.yaw, e => {
    kills++;
    gold += (e.size > 1 ? 6 : 1) * stats.gold;
    player.hp = Math.min(maxHp(stats), player.hp + stats.lifeOnKill);
    const g = new THREE.Mesh(gemGeo, gemMat);
    g.position.set(e.x, 0.4, e.z);
    g.userData.value = e.size > 1 ? 5 : 1;
    scene.add(g);
    gems.push(g);
  });

  player.invul -= dt;
  if (hurt && player.invul <= 0) { player.hp -= hurt; player.invul = 0.6; }

  gems = gems.filter(g => {
    const dx = player.x - g.position.x, dz = player.z - g.position.z, d = Math.hypot(dx, dz);
    g.rotation.y += dt * 3;
    if (d < 4 * stats.magnet) g.userData.pulled = true;
    if (g.userData.pulled) {
      const step = Math.min(1, 16 * dt / (d || 1));
      g.position.x += dx * step;
      g.position.z += dz * step;
    }
    if (d > 0.8) return true;
    xp += g.userData.value;
    scene.remove(g);
    return false;
  });

  player.hp = Math.min(maxHp(stats), player.hp + stats.regen * dt);
  interact(dt);

  if (player.hp <= 0) {
    player.hp = 0;
    gameOver('K.O. !');
  } else if (xp >= need()) levelUp();
  else if (loot.update(dt, player)) totemChoice();
}

const clock = () => [time / 60, time % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');

function draw() {
  const p = player ?? { x: 0, y: 0, z: 0, invul: 0 };
  const { yaw, pitch } = input.camera;
  hero.position.set(p.x, p.y, p.z);
  moveHorizon(p.x, p.z);
  hero.material.opacity = p.invul > 0 && Math.floor(p.invul * 20) % 2 ? 0.6 : 1;
  camera.position.set(
    p.x + Math.sin(yaw) * Math.cos(pitch) * 14,
    p.y + Math.sin(pitch) * 14 + 1,
    p.z + Math.cos(yaw) * Math.cos(pitch) * 14,
  );
  camera.lookAt(p.x, p.y + 1.5, p.z);
  renderer.render(scene, camera);
  if (!player) return;
  $('#hp i').style.width = `${player.hp / maxHp(stats) * 100}%`;
  $('#hp span').textContent = `${Math.ceil(player.hp)} / ${maxHp(stats)}`;
  $('#xpbar i').style.width = `${Math.min(1, xp / need()) * 100}%`;
  $('#xpbar span').textContent = `Niveau ${level}`;
  $('#timer').textContent = clock();
  $('#kills').textContent = `${kills} éliminés · 🪙 ${Math.floor(gold)}`;
  loot.drawMap(map, player, yaw);
}

function pause() {
  if (state === 'play') showScreen('pause', 'Pause', 'Reprendre');
}

const menu = createMenu({ onPlay: start });
function toMenu() {
  state = 'menu';
  $('#screen').hidden = true;
  $('#hud').hidden = true;
  menu.main();
}
$('#play').onclick = () => (state === 'pause' ? resume() : start());
$('#quit').onclick = () => {
  if (state === 'pause') gameOver('Partie abandonnée.');
  else toMenu();
};
menu.main();
addEventListener('keydown', e => {
  if (e.code !== 'Escape' && e.code !== 'KeyP') return;
  if (state === 'pause' && e.code === 'KeyP') resume(); else pause();
});
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state === 'play') update(dt);
  draw();
});

// Pour les tests depuis la console.
window.bonk = { start, arsenal, loot, get player() { return player; }, give: n => { gold += n; }, get state() { return { state, level, kills, time, hp: player?.hp, gold, items: items?.length, enemies: enemies.list.length, shots: enemies.shots.length }; } };
