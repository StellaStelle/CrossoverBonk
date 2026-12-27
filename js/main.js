import * as THREE from '../lib/three.module.js';
import { CHARACTERS, WEAPONS, MAX_WEAPONS, MAX_BONUSES } from './config.js';
import { createWorld, LIMIT } from './world.js';
import { createHero } from './hero.js';
import { createInput } from './input.js';
import { Enemies } from './enemies.js';
import { Arsenal } from './weapons.js';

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

createWorld(scene);
const def = CHARACTERS.nova;
const hero = createHero(def);
scene.add(hero);
const input = createInput(canvas);
const enemies = new Enemies(scene);
const arsenal = new Arsenal(scene, enemies);

const gemGeo = new THREE.OctahedronGeometry(0.28);
const gemMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
let gems = [];
let player, time, kills, level, xp, state = 'menu';

const need = () => 5 + (level - 1) * 4;

function start() {
  gems.forEach(g => scene.remove(g));
  gems = [];
  enemies.reset();
  arsenal.reset();
  arsenal.add(def.startWeapon);
  player = { x: 0, y: 0, z: 0, vy: 0, hp: def.hp, invul: 0, dash: 0, dashCd: 0, fx: 0, fz: -1 };
  time = kills = xp = 0;
  level = 1;
  $('#hud').hidden = false;
  renderSlots();
  resume();
}

function resume() {
  state = 'play';
  $('#screen').hidden = true;
  input.keys.clear();
  canvas.requestPointerLock?.()?.catch?.(() => {});
}

function showScreen(next, message, button) {
  state = next;
  document.exitPointerLock?.();
  $('#screen').hidden = false;
  $('#msg').textContent = message;
  $('#choices').replaceChildren();
  $('#play').hidden = !button;
  if (button) $('#play').textContent = button;
}

function levelUp() {
  xp -= need();
  level++;
  const pool = Object.keys(WEAPONS).filter(id => arsenal.has(id) || arsenal.owned.length < MAX_WEAPONS);
  const picks = pool.sort(() => Math.random() - 0.5).slice(0, 3);
  showScreen('levelup', `Niveau ${level} ! Choisis une amélioration.`);
  for (const id of picks) {
    const w = WEAPONS[id], owned = arsenal.has(id);
    const b = document.createElement('button');
    b.innerHTML = `<b>${w.icon}</b>${w.name}<small>${owned ? `Niveau ${owned.level + 1} : plus de dégâts` : `Nouveau : ${w.desc}`}</small>`;
    b.onclick = () => { arsenal.add(id); renderSlots(); resume(); };
    $('#choices').append(b);
  }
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
  const speed = player.dash > 0 ? def.speed * 3 : def.speed;
  if (player.dash > 0) { dx = player.fx; dz = player.fz; }
  player.x = THREE.MathUtils.clamp(player.x + dx * speed * dt, -LIMIT, LIMIT);
  player.z = THREE.MathUtils.clamp(player.z + dz * speed * dt, -LIMIT, LIMIT);

  if (input.jump() && player.y === 0) player.vy = 11;
  player.vy -= 30 * dt;
  player.y = Math.max(0, player.y + player.vy * dt);
  if (player.y === 0) player.vy = 0;
}

function update(dt) {
  time += dt;
  updatePlayer(dt);
  arsenal.update(dt, player);

  const hurt = enemies.update(dt, time, player, e => {
    kills++;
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
    if (d < 4) g.userData.pulled = true;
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

  if (player.hp <= 0) {
    player.hp = 0;
    showScreen('over', `K.O. au niveau ${level}, après ${clock()} et ${kills} slimes.`, 'Rejouer');
  } else if (xp >= need()) levelUp();
}

const clock = () => [time / 60, time % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');

function draw() {
  const p = player ?? { x: 0, y: 0, z: 0, hp: def.hp, invul: 0 };
  const { yaw, pitch } = input.camera;
  hero.position.set(p.x, p.y, p.z);
  hero.material.opacity = p.invul > 0 && Math.floor(p.invul * 20) % 2 ? 0.6 : 1;
  camera.position.set(
    p.x + Math.sin(yaw) * Math.cos(pitch) * 14,
    p.y + Math.sin(pitch) * 14 + 1,
    p.z + Math.cos(yaw) * Math.cos(pitch) * 14,
  );
  camera.lookAt(p.x, p.y + 1.5, p.z);
  renderer.render(scene, camera);
  if (!player) return;
  $('#hp i').style.width = `${player.hp / def.hp * 100}%`;
  $('#hp span').textContent = `${Math.ceil(player.hp)} / ${def.hp}`;
  $('#xpbar i').style.width = `${Math.min(1, xp / need()) * 100}%`;
  $('#xpbar span').textContent = `Niveau ${level}`;
  $('#timer').textContent = clock();
  $('#kills').textContent = `${kills} éliminés`;
}

function pause() {
  if (state === 'play') showScreen('pause', 'Pause', 'Reprendre');
}

$('#play').onclick = () => (state === 'pause' ? resume() : start());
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
window.bonk = { start, arsenal, get state() { return { state, level, kills, time, hp: player?.hp, slimes: enemies.list.length }; } };
