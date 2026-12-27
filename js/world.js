import * as THREE from '../lib/three.module.js';

export const LIMIT = 300; // demi-taille de la plaine

export function createWorld(scene) {
  scene.background = new THREE.Color(0x87c5ff);
  scene.fog = new THREE.Fog(0x87c5ff, 60, 160);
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
  map.repeat.set(180, 180);
  map.colorSpace = THREE.SRGBColorSpace;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(LIMIT * 3, LIMIT * 3), new THREE.MeshLambertMaterial({ map }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const dummy = new THREE.Object3D();
  const scatter = (geometry, color, count, place) => {
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshLambertMaterial({ color, flatShading: true }), count);
    for (let i = 0; i < count; i++) {
      place(dummy, i);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.computeBoundingSphere();
    scene.add(mesh);
  };
  const anywhere = () => (Math.random() * 2 - 1) * LIMIT;

  // Rochers en bordure.
  const perSide = 100;
  scatter(new THREE.DodecahedronGeometry(3), 0x8b8f98, perSide * 4, (d, i) => {
    const t = -LIMIT + (i % perSide) * (LIMIT * 2 / perSide), edge = LIMIT + 3;
    const [x, z] = [[t, -edge], [edge, t], [-t, edge], [-edge, -t]][Math.floor(i / perSide)];
    d.position.set(x, 0.5, z);
    d.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    d.scale.setScalar(0.8 + Math.random());
  });
  // Touffes d'herbe et petits cailloux pour donner des repères.
  scatter(new THREE.ConeGeometry(0.25, 0.7, 4).translate(0, 0.3, 0), 0x3f7d28, 3500, d => {
    d.position.set(anywhere(), 0, anywhere());
    d.rotation.set(0, Math.random() * 3, 0);
    d.scale.setScalar(0.6 + Math.random());
  });
  scatter(new THREE.DodecahedronGeometry(0.5), 0xa1a1aa, 500, d => {
    d.position.set(anywhere(), 0.15, anywhere());
    d.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    d.scale.setScalar(0.5 + Math.random() * 1.5);
  });
}
