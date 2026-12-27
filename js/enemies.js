import * as THREE from '../lib/three.module.js';

const MAX = 350, MAX_SHOTS = 150;
// Tireur : garde ses distances et lance de petits projectiles.
const SHOT_EVERY = 2.6, SHOT_SPEED = 11, SHOT_DAMAGE = 6, STOP_AT = 10, SHOT_RANGE = 20;

// Images détourées : fichier et hauteur dans le monde (avant e.size).
const SPRITES = {
  runner:  { image: 'assets/enemy-soldat.png', height: 2.2 },
  shooter: { image: 'assets/enemy-tireur.png', height: 2.1 },
  brute:   { image: 'assets/enemy-brute.png',  height: 2.4 },
};

// Panneau debout (pieds au sol), à la largeur de l'image une fois chargée.
function billboard({ image, height }) {
  const geometry = new THREE.PlaneGeometry(height, height).translate(0, height / 2, 0);
  const map = new THREE.TextureLoader().load(image, t => geometry.scale(t.image.width / t.image.height, 1, 1));
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide });
  return new THREE.InstancedMesh(geometry, material, MAX);
}

// Un InstancedMesh par type d'ennemi, pour tout dessiner en peu de passes.
export class Enemies {
  constructor(scene) {
    this.list = [];
    this.spawnTimer = 0;
    this.meshes = {};
    for (const [type, sprite] of Object.entries(SPRITES)) {
      const mesh = billboard(sprite);
      mesh.frustumCulled = false;
      mesh.count = 0;
      scene.add(mesh);
      this.meshes[type] = mesh;
    }
    this.shots = [];
    this.shotMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.25, 1), new THREE.MeshBasicMaterial({ color: 0xffe14d }), MAX_SHOTS);
    this.shotMesh.frustumCulled = false;
    this.shotMesh.count = 0;
    scene.add(this.shotMesh);
    this.dummy = new THREE.Object3D();
    this.color = new THREE.Color();
  }

  reset() {
    this.list.length = this.shots.length = 0;
    for (const m of [...Object.values(this.meshes), this.shotMesh]) m.count = 0;
    this.spawnTimer = 0;
  }

  spawn(player, time) {
    const a = Math.random() * Math.PI * 2;
    const d = 24 + Math.random() * 10;
    const big = time > 45 && Math.random() < 0.08;
    const shooter = !big && time > 10 && Math.random() < 0.18;
    const hp = (big ? 70 : shooter ? 30 : 16) * (1 + time / 120);
    this.list.push({
      x: player.x + Math.cos(a) * d, z: player.z + Math.sin(a) * d,
      type: big ? 'brute' : shooter ? 'shooter' : 'runner', cool: 1 + Math.random() * 2,
      hp, size: big ? 1.8 : shooter ? 1.2 : 1, speed: (big || shooter ? 2.6 : 3.6) + Math.random() + Math.min(time / 120, 2),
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

  // Renvoie les dégâts infligés au joueur et appelle onDeath pour chaque ennemi tué.
  update(dt, time, player, yaw, onDeath) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Math.max(0.35, 1.5 - time / 180);
      const n = 1 + Math.floor(time / 30);
      for (let i = 0; i < n && this.list.length < MAX; i++) this.spawn(player, time);
    }

    let hurt = 0;
    const count = { shooter: 0, runner: 0, brute: 0 };
    const alive = [];
    for (const e of this.list) {
      if (e.hp <= 0) { onDeath(e); continue; }
      alive.push(e);
      const dx = player.x - e.x, dz = player.z - e.z;
      const d = Math.hypot(dx, dz) || 1;
      if (d > 70) { alive.pop(); continue; }
      const reach = 0.6 * e.size + 0.4;
      const shooter = e.type === 'shooter';
      if (shooter) {
        e.cool -= dt;
        if (e.cool <= 0 && d < SHOT_RANGE && this.shots.length < MAX_SHOTS) {
          e.cool = SHOT_EVERY;
          this.shots.push({ x: e.x + dx / d, z: e.z + dz / d, vx: dx / d * SHOT_SPEED, vz: dz / d * SHOT_SPEED, t: 0 });
        }
      }
      if (d > (shooter ? STOP_AT : reach)) { e.x += dx / d * e.speed * dt; e.z += dz / d * e.speed * dt; }
      if (d <= reach + 0.1 && player.y < e.size) {
        hurt = Math.max(hurt, 7 * e.size);
        if (this.stats.thorns) e.hp -= this.stats.thorns * dt;
      }
      e.hit = Math.max(0, e.hit - dt);
      e.orbCd -= dt;
      e.phase += dt * 8;

      const squash = 1 + Math.sin(e.phase) * 0.08;
      const mesh = this.meshes[e.type], n = count[e.type]++;
      this.dummy.position.set(e.x, 0, e.z);
      this.dummy.rotation.y = yaw;   // toujours face à la caméra
      this.dummy.scale.set(e.size / squash, e.size * squash, e.size / squash);
      this.dummy.updateMatrix();
      mesh.setMatrixAt(n, this.dummy.matrix);
      mesh.setColorAt(n, this.color.setScalar(e.hit ? 4 : 1));   // flash quand touché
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
    for (const [type, mesh] of Object.entries(this.meshes)) {
      mesh.count = count[type];
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }

    // Projectiles : on peut les esquiver en se déplaçant ou en sautant.
    this.dummy.rotation.y = 0;
    this.dummy.scale.setScalar(1);
    this.shots = this.shots.filter(shot => {
      shot.t += dt;
      shot.x += shot.vx * dt;
      shot.z += shot.vz * dt;
      if (Math.hypot(player.x - shot.x, player.z - shot.z) < 0.7 && player.y < 1.2) {
        hurt = Math.max(hurt, SHOT_DAMAGE);
        return false;
      }
      return shot.t < 3;
    });
    this.shots.forEach((shot, i) => {
      this.dummy.position.set(shot.x, 1, shot.z);
      this.dummy.updateMatrix();
      this.shotMesh.setMatrixAt(i, this.dummy.matrix);
    });
    this.shotMesh.count = this.shots.length;
    this.shotMesh.instanceMatrix.needsUpdate = true;
    return hurt;
  }
}
