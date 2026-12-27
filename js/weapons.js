import * as THREE from '../lib/three.module.js';
import { WEAPONS, WEAPON_STATS, WEAPON_RARITIES } from './config.js';

const glow = (color, opacity = 0.85) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });

// Multiplicateur d'une statistique selon les améliorations cumulées.
const bonus = (w, stat) => 1 + (w.mods[stat] || 0) * WEAPON_STATS[stat].step;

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

  // Tire au hasard la statistique et la rareté du prochain niveau.
  roll(id) {
    const w = this.has(id);
    const pool = WEAPONS[id].upgrades.filter(s => (w?.mods[s] || 0) < (WEAPON_STATS[s].max ?? Infinity));
    const stat = pool[Math.floor(Math.random() * pool.length)];
    let r = Math.random() * 100;
    const rarity = Object.keys(WEAPON_RARITIES).find(k => (r -= WEAPON_RARITIES[k].weight) < 0) ?? 'commun';
    const def = WEAPON_STATS[stat], { mult } = WEAPON_RARITIES[rarity];
    const amount = def.byRarity ? Math.min(def.byRarity[rarity], def.max - (w?.mods[stat] || 0)) : mult;
    const shown = def.byRarity ? amount
      : Math.round(100 * (stat === 'cooldown' ? 1 - (1 - def.step) ** amount : def.step * amount));
    return { stat, rarity, amount, label: def.label.replace('{}', shown) };
  }

  add(id, upgrade) {
    const w = this.has(id);
    if (!w) { this.owned.push({ id, level: 1, mods: {}, timer: 0.5, angle: 0, orbs: [] }); return; }
    const { stat, amount } = upgrade ?? this.roll(id);
    w.level++;
    w.mods[stat] = (w.mods[stat] || 0) + amount;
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
      const dmg = def.damage * bonus(w, 'damage');
      w.timer -= dt;
      if (w.id === 'billes') { this.orbit(w, def, dmg, dt, player); continue; }
      if (w.timer > 0) continue;
      const target = this.enemies.nearest(player.x, player.z);
      if (!target) continue;
      w.timer = def.cooldown * (1 - WEAPON_STATS.cooldown.step) ** (w.mods.cooldown || 0) / (1 + this.enemies.stats.haste);
      const dx = target.x - player.x, dz = target.z - player.z, d = Math.hypot(dx, dz) || 1;
      this[w.id](def, dmg, player, dx / d, dz / d, target, w);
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
  rayon(def, dmg, p, ux, uz, _target, w) {
    const len = 22 * bonus(w, 'range'), width = 0.8 * bonus(w, 'width');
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

  // Genkidama (identifiant interne : astre) : charge, vol, puis zone persistante.
  astre(def, dmg, p, _ux, _uz, target, w) {
    const CHARGE = 3.75, FLY = 0.8, STAY = 2.5 * bonus(w, 'duration'), TICK = 0.4;
    const size = 1.05, radius = 3.75 * bonus(w, 'area');
    const root = new THREE.Group();
    this.scene.add(root);
    const part = (geo, color, opacity, parent = root) => {
      const m = new THREE.Mesh(geo, glow(color, opacity));
      m.userData.opacity = opacity;
      if (color === 0xffffff) m.renderOrder = 2;
      parent.add(m);
      return m;
    };
    const sphere = r => new THREE.IcosahedronGeometry(r, 3);

    // La boule : cœur blanc, deux halos bleus, anneaux d'énergie.
    const ball = new THREE.Group();
    root.add(ball);
    part(sphere(size * 0.55), 0xffffff, 0.95, ball);
    part(sphere(size * 0.8), def.color, 0.55, ball);
    part(sphere(size), 0x2563eb, 0.3, ball);
    const rings = [0, 1, 2].map(i => {
      const r = part(new THREE.TorusGeometry(size * 1.12, 0.035, 6, 48), 0xbae6fd, 0.8, ball);
      r.rotation.set(i * 1.1, i * 0.7, 0);
      return r;
    });
    // Éclats d'énergie aspirés pendant la charge.
    const sparks = Array.from({ length: 24 }, (_, i) => {
      const m = part(new THREE.SphereGeometry(0.09, 6, 4), 0xe0f2fe, 0.9);
      const y = 1 - (i + 0.5) / 12, a = i * 2.4, h = Math.sqrt(1 - y * y);
      m.userData.dir = new THREE.Vector3(Math.cos(a) * h, y, Math.sin(a) * h);
      return m;
    });
    // Zone au sol après l'impact (rayon 1, agrandie ensuite).
    const zone = new THREE.Group();
    zone.visible = false;
    root.add(zone);
    part(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0x2563eb, 0.22, zone).scale.y = 0.45;
    part(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), def.color, 0.45, zone).position.y = 0.08;
    const waves = [0, 1, 2].map(() => part(new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), 0xe0f2fe, 0.9, zone));

    const from = new THREE.Vector3(), to = new THREE.Vector3();
    let launched = false, landed = false, next = 0;
    this.effects.push({ mesh: root, t: 0, life: CHARGE + FLY + STAY, step: f => {
      rings.forEach((r, i) => { r.rotation.x += 0.05 + i * 0.02; r.rotation.y += 0.07; });
      if (f.t < CHARGE) {                      // charge au-dessus du héros
        const k = f.t / CHARGE;
        ball.position.set(p.x, p.y + 5, p.z);
        ball.scale.setScalar(0.15 + 0.85 * k + 0.03 * Math.sin(f.t * 40));
        sparks.forEach((m, i) => {
          const q = (f.t * 1.6 + i * 0.137) % 1;
          m.position.copy(ball.position).addScaledVector(m.userData.dir, (1 - q) * 3);
        });
        return;
      }
      if (!launched) {                         // le tir vise l'ennemi le plus proche à ce moment-là
        launched = true;
        sparks.forEach(m => { m.visible = false; });
        const aim = this.enemies.nearest(p.x, p.z) ?? target;
        from.copy(ball.position);
        to.set(aim.x, 0.5, aim.z);
      }
      if (f.t < CHARGE + FLY) {
        ball.position.lerpVectors(from, to, ((f.t - CHARGE) / FLY) ** 2);
        ball.scale.setScalar(1);
        return;
      }
      const t = f.t - CHARGE - FLY;            // zone persistante
      if (!landed) { landed = true; zone.visible = true; zone.position.set(to.x, 0, to.z); this.hitRadius(to.x, to.z, radius, dmg); next = TICK; }
      else if (t >= next) { next += TICK; this.hitRadius(to.x, to.z, radius, dmg * 0.25); }
      const fade = Math.max(0, Math.min(1, (STAY - t) / 0.5));
      zone.scale.setScalar(radius * Math.min(1, t / 0.25));
      waves.forEach((w, i) => w.scale.setScalar(0.15 + 0.85 * ((t * 1.2 + i / waves.length) % 1)));
      ball.position.y = 0.5 + Math.sin(t * 20) * 0.15;
      ball.scale.setScalar(1.25 * fade);
      zone.traverse(m => { if (m.isMesh) m.material.opacity = m.userData.opacity * fade; });
    } });
  }

  lame(def, dmg, p, ux, uz, _target, w) {
    const size = 1.45 * bonus(w, 'size');
    const geo = new THREE.RingGeometry(size * 0.55, size, 20, 1, 0, Math.PI).rotateX(-Math.PI / 2);
    const mesh = this.mesh(geo, def.color);
    mesh.position.set(p.x, 0.9, p.z);
    mesh.rotation.y = Math.atan2(-ux, -uz);
    const done = new Set();
    this.effects.push({ mesh, t: 0, life: 1.2 * bonus(w, 'range'), step: (_f, dt) => {
      mesh.position.x += ux * 20 * dt;
      mesh.position.z += uz * 20 * dt;
      this.hitRadius(mesh.position.x, mesh.position.z, size * 0.8, dmg, done);
    } });
  }

  orbit(w, def, dmg, dt, p) {
    const count = 3 + (w.mods.count || 0);
    const orbit = 2.6 * bonus(w, 'orbit');
    while (w.orbs.length < count) w.orbs.push(this.mesh(new THREE.SphereGeometry(0.35, 10, 8), def.color, 1));
    w.angle += dt * 3.2 * bonus(w, 'spin');
    w.orbs.forEach((o, i) => {
      const a = w.angle + i * Math.PI * 2 / count;
      o.position.set(p.x + Math.cos(a) * orbit, p.y + 1, p.z + Math.sin(a) * orbit);
      for (const e of this.enemies.list) {
        const r = 0.6 + 0.7 * e.size;
        if (e.orbCd <= 0 && (e.x - o.position.x) ** 2 + (e.z - o.position.z) ** 2 < r * r) {
          this.enemies.damage(e, dmg);
          e.orbCd = def.cooldown * (1 - WEAPON_STATS.cooldown.step) ** (w.mods.cooldown || 0) / (1 + this.enemies.stats.haste);
        }
      }
    });
  }
}
