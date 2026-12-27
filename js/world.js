import * as THREE from '../lib/three.module.js';

export const LIMIT = 90; // demi-taille de la plaine

export function createWorld(scene) {
  scene.background = new THREE.Color(0x87c5ff);
  scene.fog = new THREE.Fog(0x87c5ff, 45, 110);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x4d7c0f, 2.2));
  const sun = new THREE.DirectionalLight(0xfff4d6, 1.2);
  sun.position.set(20, 40, 10);
  scene.add(sun);

  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#5fa23a'; g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = ['#558f33', '#6bb043', '#4f8a2f'][i % 3];
    g.fillRect(Math.random() * 64 | 0, Math.random() * 64 | 0, 2, 2);
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(60, 60);
  map.colorSpace = THREE.SRGBColorSpace;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(LIMIT * 4, LIMIT * 4), new THREE.MeshLambertMaterial({ map }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Quelques rochers en bordure pour marquer la limite.
  const rock = new THREE.DodecahedronGeometry(2);
  const mat = new THREE.MeshLambertMaterial({ color: 0x8b8f98, flatShading: true });
  for (let i = -LIMIT; i <= LIMIT; i += 6) {
    for (const [x, z] of [[i, -LIMIT - 2], [i, LIMIT + 2], [-LIMIT - 2, i], [LIMIT + 2, i]]) {
      const r = new THREE.Mesh(rock, mat);
      r.position.set(x, 0.5, z);
      r.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      r.scale.setScalar(0.7 + Math.random());
      scene.add(r);
    }
  }
}
