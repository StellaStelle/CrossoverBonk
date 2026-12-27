import * as THREE from '../lib/three.module.js';
import { WEAPONS } from './config.js';

const glow = (color, opacity = 0.85) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });

export class Arsenal {
  constructor(scene, enemies) {
    this.scene = scene;
    this.enemies = enemies;
    this.owned = [];
    this.effects = [];
  }

  reset() {
    for (const w of this.owned) w.orbs?.forEach(o => this.remove(o));
    for (const f of this.effects) this.remove(f.mesh);
    this.owned = []; this.effects = [];
  }

  has(id) { return this.owned.find(w => w.id === id); }

  add(id) {
    const w = this.has(id);
    if (w) w.level++;
    else this.owned.push({ id, level: 1, timer: 0.5, angle: 0, orbs: [] });
  }

  mesh(geometry, color, opacity) {
    const m = new THREE.Mesh(geometry, glow(color, opacity));
    this.scene.add(m);
    return m;
  }

  remove(m) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); }

  hitRadius(x, z, r, dmg, done) {
    for (const e of this.enemies.list) {
      if (done?.has(e)) continue;
      const rr = r + 0.7 * e.size;
      if ((e.x - x) ** 2 + (e.z - z) ** 2 < rr * rr) { this.enemies.damage(e, dmg); done?.add(e); }
    }
  }

  update(dt, player) {
    for (const w of this.owned) {
      const def = WEAPONS[w.id];
      const dmg = def.damage * (1 + 0.25 * (w.level - 1));
      w.timer -= dt;
      if (w.id === 'billes') { this.orbit(w, def, dmg, dt, player); continue; }
      if (w.timer > 0) continue;
      const target = this.enemies.nearest(player.x, player.z);
      if (!target) continue;
      w.timer = def.cooldown * 0.92 ** (w.level - 1) / (1 + this.enemies.stats.haste);
      const dx = target.x - player.x, dz = target.z - player.z, d = Math.hypot(dx, dz) || 1;
      this[w.id](def, dmg, player, dx / d, dz / d, target, w.level);
    }

    this.effects = this.effects.filter(f => {
      f.t += dt;
      f.step(f, dt);
      if (f.t < f.life) return true;
      this.remove(f.mesh);
      return false;
    });
  }

  rayon(def, dmg, p, ux, uz, _target, level) {
    const len = 22, width = 0.7 + level * 0.1;
    const geo = new THREE.CylinderGeometry(width / 2, width / 2, len, 10).rotateX(Math.PI / 2).translate(0, 0, len / 2);
    const mesh = this.mesh(geo, def.color);
    mesh.position.set(p.x, 1, p.z);
    mesh.rotation.y = Math.atan2(ux, uz);
    for (const e of this.enemies.list) {
      const ex = e.x - p.x, ez = e.z - p.z, along = ex * ux + ez * uz;
      if (along > 0 && along < len && Math.abs(ex * uz - ez * ux) < width / 2 + 0.7 * e.size) this.enemies.damage(e, dmg);
    }
    this.effects.push({ mesh, t: 0, life: 0.3, step: f => { f.mesh.material.opacity = 0.85 * (1 - f.t / f.life); } });
  }

  astre(def, dmg, _p, _ux, _uz, target, level) {
    const radius = 4 + level * 0.4;
    const mesh = this.mesh(new THREE.IcosahedronGeometry(1.6, 1), def.color);
    const { x, z } = target;
    mesh.position.set(x, 16, z);
    let boom = false;
    this.effects.push({ mesh, t: 0, life: 1.1, step: f => {
      if (f.t < 0.8) { mesh.position.y = 16 * (1 - (f.t / 0.8) ** 2); mesh.rotation.y += 0.1; return; }
      if (!boom) { boom = true; this.hitRadius(x, z, radius, dmg); }
      const k = (f.t - 0.8) / 0.3;
      mesh.scale.setScalar(1 + k * (radius / 1.6 - 1));
      mesh.material.opacity = 0.8 * Math.max(0, 1 - k);
    } });
  }

  lame(def, dmg, p, ux, uz, _target, level) {
    const size = 1.3 + level * 0.15;
    const geo = new THREE.RingGeometry(size * 0.55, size, 20, 1, 0, Math.PI).rotateX(-Math.PI / 2);
    const mesh = this.mesh(geo, def.color);
    mesh.position.set(p.x, 0.9, p.z);
    mesh.rotation.y = Math.atan2(-ux, -uz);
    const done = new Set();
    this.effects.push({ mesh, t: 0, life: 1.2, step: (_f, dt) => {
      mesh.position.x += ux * 20 * dt;
      mesh.position.z += uz * 20 * dt;
      this.hitRadius(mesh.position.x, mesh.position.z, size * 0.8, dmg, done);
    } });
  }

  orbit(w, def, dmg, dt, p) {
    const count = Math.min(2 + w.level, 7);
    while (w.orbs.length < count) w.orbs.push(this.mesh(new THREE.SphereGeometry(0.35, 10, 8), def.color, 1));
    w.angle += dt * 3.2;
    w.orbs.forEach((o, i) => {
      const a = w.angle + i * Math.PI * 2 / count;
      o.position.set(p.x + Math.cos(a) * 2.6, p.y + 1, p.z + Math.sin(a) * 2.6);
      for (const e of this.enemies.list) {
        const r = 0.6 + 0.7 * e.size;
        if (e.orbCd <= 0 && (e.x - o.position.x) ** 2 + (e.z - o.position.z) ** 2 < r * r) {
          this.enemies.damage(e, dmg);
          e.orbCd = def.cooldown / (1 + this.enemies.stats.haste);
        }
      }
    });
  }
}
