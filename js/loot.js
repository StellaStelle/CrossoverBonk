import * as THREE from '../lib/three.module.js';
import { ITEMS, RARITIES } from './config.js';
import { LIMIT } from './world.js';

const CHESTS = 70, TOTEMS = 14;
export const TOTEM_RADIUS = 5, TOTEM_TIME = 5;

// Position au hasard, assez loin du départ.
function spot(min = 14) {
  let x, z;
  do { x = (Math.random() * 2 - 1) * (LIMIT - 15); z = (Math.random() * 2 - 1) * (LIMIT - 15); }
  while (Math.hypot(x, z) < min);
  return { x, z };
}

export class Loot {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.chestGeo = new THREE.BoxGeometry(1.4, 0.8, 1);
    this.lidGeo = new THREE.BoxGeometry(1.5, 0.3, 1.1);
    this.wood = new THREE.MeshLambertMaterial({ color: 0x92400e });
    this.gold = new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0x553d00 });
    this.pillarGeo = new THREE.CylinderGeometry(0.5, 0.8, 4, 6).translate(0, 2, 0);
    this.ringGeo = new THREE.RingGeometry(TOTEM_RADIUS - 0.3, TOTEM_RADIUS, 48).rotateX(-Math.PI / 2);
  }

  reset() {
    this.group.traverse(o => { if (o.userData.own) o.material.dispose(); });
    this.group.clear();
    this.opened = 0;
    this.chests = [];
    this.totems = [];
    for (let i = 0; i < CHESTS; i++) {
      // Quelques coffres près du départ pour les découvrir vite.
      const p = i < 4 ? { x: Math.cos(i * 1.6) * 16, z: Math.sin(i * 1.6) * 16 } : spot();
      const mesh = new THREE.Group();
      const body = new THREE.Mesh(this.chestGeo, this.wood); body.position.y = 0.4;
      const lid = new THREE.Mesh(this.lidGeo, this.gold); lid.position.y = 0.95;
      mesh.add(body, lid);
      mesh.position.set(p.x, 0, p.z);
      this.group.add(mesh);
      this.chests.push({ ...p, mesh });
    }
    for (let i = 0; i < TOTEMS; i++) {
      const p = i === 0 ? { x: 0, z: -30 } : spot(40);
      const own = color => {
        const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
        return m;
      };
      const pillar = new THREE.Mesh(this.pillarGeo, own(0x2dd4bf));
      const ring = new THREE.Mesh(this.ringGeo, own(0x2dd4bf));
      pillar.userData.own = ring.userData.own = true;
      pillar.position.set(p.x, 0, p.z);
      ring.position.set(p.x, 0.05, p.z);
      this.group.add(pillar, ring);
      this.totems.push({ ...p, pillar, ring, charge: 0, used: false });
    }
  }

  price() { return 15 + this.opened * 10; }

  nearChest(p) { return this.chests.find(c => Math.hypot(c.x - p.x, c.z - p.z) < 2.6); }

  open(chest) {
    this.opened++;
    this.group.remove(chest.mesh);
    this.chests.splice(this.chests.indexOf(chest), 1);
    let roll = Math.random() * Object.values(RARITIES).reduce((a, r) => a + r.weight, 0);
    const rarity = Object.keys(RARITIES).find(k => (roll -= RARITIES[k].weight) < 0);
    const pool = ITEMS.filter(i => i.rarity === rarity);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // Charge le totem sous le joueur ; le renvoie quand il est activé.
  update(dt, p) {
    for (const t of this.totems) {
      if (t.used) continue;
      const inside = Math.hypot(t.x - p.x, t.z - p.z) < TOTEM_RADIUS;
      t.charge = Math.max(0, t.charge + (inside ? dt : -dt * 2));
      t.ring.material.color.set(inside ? 0xfef08a : 0x2dd4bf);
      if (t.charge >= TOTEM_TIME) {
        t.used = true;
        t.charge = 0;
        t.pillar.material.color.set(0x475569);
        t.ring.visible = false;
        return t;
      }
    }
    return null;
  }

  // Minicarte : haut de la carte = direction de la caméra.
  drawMap(g, p, yaw) {
    const size = g.canvas.width, half = size / 2, scale = half / 110;
    g.clearRect(0, 0, size, size);
    g.save();
    g.beginPath(); g.arc(half, half, half, 0, 7); g.clip();
    g.fillStyle = '#14532dcc'; g.fillRect(0, 0, size, size);
    g.translate(half, half);
    g.rotate(yaw);
    const dot = (o, color, r) => {
      let dx = (o.x - p.x) * scale, dz = (o.z - p.z) * scale;
      const d = Math.hypot(dx, dz);
      if (d > half - r) { dx *= (half - r) / d; dz *= (half - r) / d; }
      g.fillStyle = color; g.fillRect(dx - r, dz - r, r * 2, r * 2);
    };
    for (const c of this.chests) if (Math.hypot(c.x - p.x, c.z - p.z) < 110) dot(c, '#facc15', 2.5);
    for (const t of this.totems) if (!t.used) dot(t, '#5eead4', 4);
    g.restore();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(half, half, 4, 0, 7); g.fill();
  }
}
