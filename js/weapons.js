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

  remove(obj) {
    this.scene.remove(obj);
    obj.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); });
  }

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

  // Kamehameha (identifiant interne : rayon).
  rayon(def, dmg, p, ux, uz, _target, level) {
    const len = 22, width = 0.7 + level * 0.1;
    const root = new THREE.Group();
    root.position.set(p.x + ux * 1.6, 1.5, p.z + uz * 1.6);   // devant le héros
    root.rotation.y = Math.atan2(ux, uz);
    this.scene.add(root);

    const part = (geo, color, opacity, parent = root) => {
      const m = new THREE.Mesh(geo, glow(color, opacity));
      m.userData.opacity = opacity;
      if (color === 0xffffff) m.renderOrder = 2;   // le cœur blanc reste visible à travers le halo
      parent.add(m);
      return m;
    };
    const tube = r => new THREE.CylinderGeometry(r, r, len, 16, 1, true).rotateX(Math.PI / 2).translate(0, 0, len / 2);
    const ball = r => new THREE.IcosahedronGeometry(r, 2);

    // Trois couches : cœur blanc, corps bleu clair, halo bleu.
    const beam = new THREE.Group();
    root.add(beam);
    part(tube(width * 0.36), 0xffffff, 1, beam);
    part(tube(width * 0.55), def.color, 0.7, beam);
    part(tube(width * 0.85), 0x2563eb, 0.3, beam);

    // Boule au départ (dans les mains) et tête de la vague.
    const orb = scale => {
      const g = new THREE.Group();
      part(ball(width * 0.55 * scale), 0xffffff, 1, g);
      part(ball(width * 0.85 * scale), def.color, 0.6, g);
      part(ball(width * 1.2 * scale), 0x2563eb, 0.3, g);
      root.add(g);
      return g;
    };
    const muzzle = orb(1.15), head = orb(1.35);

    // Deux spirales d'énergie et des anneaux qui filent vers l'avant.
    const spirals = [0, Math.PI].map(phase => {
      const points = Array.from({ length: 121 }, (_, i) => {
        const a = phase + i * 0.4;
        return new THREE.Vector3(Math.cos(a) * width * 0.78, Math.sin(a) * width * 0.78, i / 120 * len);
      });
      return part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 200, 0.04, 5), 0xbae6fd, 0.8, beam);
    });
    const rings = [0, 1, 2, 3].map(() => part(new THREE.TorusGeometry(width, 0.07, 6, 24), 0xe0f2fe, 0.8));

    for (const e of this.enemies.list) {
      const ex = e.x - p.x, ez = e.z - p.z, along = ex * ux + ez * uz;
      if (along > 0 && along < len + 1.6 && Math.abs(ex * uz - ez * ux) < width / 2 + 0.7 * e.size) this.enemies.damage(e, dmg);
    }

    this.effects.push({ mesh: root, t: 0, life: 0.55, step: f => {
      const grow = Math.min(1, f.t / 0.1);                  // la vague jaillit
      const fade = Math.min(1, (f.life - f.t) / 0.2);       // puis s'affine
      const pulse = 1 + 0.12 * Math.sin(f.t * 60);
      beam.scale.set(fade * pulse, fade * pulse, grow);
      head.position.z = len * grow;
      head.scale.setScalar(fade * pulse);
      muzzle.scale.setScalar(fade * (2 - pulse));
      spirals.forEach(m => { m.rotation.z = f.t * 18; });
      rings.forEach((m, i) => {
        const k = (f.t * 2.5 + i / rings.length) % 1;
        m.position.z = k * len * grow;
        m.scale.setScalar(fade * (1 + 0.5 * Math.sin(k * Math.PI)));
      });
      root.traverse(m => { if (m.isMesh) m.material.opacity = m.userData.opacity * Math.max(0, fade); });
    } });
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
