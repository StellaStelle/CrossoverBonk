import * as THREE from '../lib/three.module.js';

const MAX = 350;

// Slimes provisoires, dessinés en une seule passe (InstancedMesh).
export class Enemies {
  constructor(scene) {
    this.list = [];
    this.spawnTimer = 0;
    const body = new THREE.SphereGeometry(0.7, 14, 10).scale(1, 0.75, 1).translate(0, 0.5, 0);
    this.mesh = new THREE.InstancedMesh(body, new THREE.MeshLambertMaterial(), MAX);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.dummy = new THREE.Object3D();
    this.color = new THREE.Color();
  }

  reset() { this.list.length = 0; this.mesh.count = 0; this.spawnTimer = 0; }

  spawn(player, time) {
    const a = Math.random() * Math.PI * 2;
    const d = 24 + Math.random() * 10;
    const big = time > 45 && Math.random() < 0.08;
    const hp = (big ? 70 : 16) * (1 + time / 120);
    this.list.push({
      x: player.x + Math.cos(a) * d, z: player.z + Math.sin(a) * d,
      hp, size: big ? 1.8 : 1, speed: (big ? 2.6 : 3.6) + Math.random() + Math.min(time / 120, 2),
      hit: 0, orbCd: 0, phase: Math.random() * 6,
    });
  }

  nearest(x, z, range = 30) {
    let best = null, bd = range * range;
    for (const e of this.list) {
      const d = (e.x - x) ** 2 + (e.z - z) ** 2;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  damage(e, amount) {
    const s = this.stats;
    e.hp -= amount * s.damage * (Math.random() < s.crit ? 2 : 1);
    e.hit = 0.12;
  }

  // Renvoie les dégâts infligés au joueur et appelle onDeath pour chaque slime tué.
  update(dt, time, player, onDeath) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Math.max(0.35, 1.5 - time / 180);
      const n = 1 + Math.floor(time / 30);
      for (let i = 0; i < n && this.list.length < MAX; i++) this.spawn(player, time);
    }

    let hurt = 0, count = 0;
    const alive = [];
    for (const e of this.list) {
      if (e.hp <= 0) { onDeath(e); continue; }
      alive.push(e);
      const dx = player.x - e.x, dz = player.z - e.z;
      const d = Math.hypot(dx, dz) || 1;
      if (d > 70) { alive.pop(); continue; }
      const reach = 0.6 * e.size + 0.4;
      if (d > reach) { e.x += dx / d * e.speed * dt; e.z += dz / d * e.speed * dt; }
      if (d <= reach + 0.1 && player.y < e.size) {
        hurt = Math.max(hurt, 7 * e.size);
        if (this.stats.thorns) e.hp -= this.stats.thorns * dt;
      }
      e.hit = Math.max(0, e.hit - dt);
      e.orbCd -= dt;
      e.phase += dt * 8;

      const squash = 1 + Math.sin(e.phase) * 0.15;
      this.dummy.position.set(e.x, 0, e.z);
      this.dummy.scale.set(e.size / squash, e.size * squash, e.size / squash);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(count, this.dummy.matrix);
      this.mesh.setColorAt(count, this.color.set(e.hit ? 0xffffff : e.size > 1 ? 0xdc2626 : 0x3b82f6));
      count++;
    }

    // Séparation légère pour éviter les tas.
    for (let i = 0; i < alive.length; i++) {
      for (let j = i + 1; j < alive.length; j++) {
        const a = alive[i], b = alive[j];
        const dx = b.x - a.x, dz = b.z - a.z, min = 0.55 * (a.size + b.size), d2 = dx * dx + dz * dz;
        if (d2 < min * min && d2 > 0) {
          const d = Math.sqrt(d2), p = (min - d) / d * 0.25;
          a.x -= dx * p; a.z -= dz * p; b.x += dx * p; b.z += dz * p;
        }
      }
    }

    this.list = alive;
    this.mesh.count = count;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    return hurt;
  }
}
