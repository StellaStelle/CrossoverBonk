import * as THREE from '../lib/three.module.js';

export const LIMIT = 300; // demi-taille de la plaine

export function createWorld(scene) {
  // Ciel vert qui pâlit vers l'horizon.
  const sky = document.createElement('canvas');
  sky.width = 4; sky.height = 128;
  const s = sky.getContext('2d');
  const gradient = s.createLinearGradient(0, 0, 0, 128);
  gradient.addColorStop(0, '#2fae7e'); gradient.addColorStop(0.28, '#e6f2ae');
  s.fillStyle = gradient; s.fillRect(0, 0, 4, 128);
  scene.background = new THREE.CanvasTexture(sky);
  scene.background.colorSpace = THREE.SRGBColorSpace;
  scene.fog = new THREE.Fog(0xd5eba8, 60, 160);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x0f766e, 2.2));
  const sun = new THREE.DirectionalLight(0xfff4d6, 1.2);
  sun.position.set(20, 40, 10);
  scene.add(sun);

  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#2f9c6e'; g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = ['#278a60', '#3aae7a', '#23805c'][i % 3];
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
  scatter(new THREE.DodecahedronGeometry(3), 0xb8925a, perSide * 4, (d, i) => {
    const t = -LIMIT + (i % perSide) * (LIMIT * 2 / perSide), edge = LIMIT + 3;
    const [x, z] = [[t, -edge], [edge, t], [-t, edge], [-edge, -t]][Math.floor(i / perSide)];
    d.position.set(x, 0.5, z);
    d.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    d.scale.setScalar(0.8 + Math.random());
  });
  // Touffes d'herbe et petits cailloux pour donner des repères.
  scatter(new THREE.ConeGeometry(0.25, 0.7, 4).translate(0, 0.3, 0), 0x1f7a55, 3500, d => {
    d.position.set(anywhere(), 0, anywhere());
    d.rotation.set(0, Math.random() * 3, 0);
    d.scale.setScalar(0.6 + Math.random());
  });
  scatter(new THREE.DodecahedronGeometry(0.5), 0xc2a06a, 500, d => {
    d.position.set(anywhere(), 0.15, anywhere());
    d.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    d.scale.setScalar(0.5 + Math.random() * 1.5);
  });

  // Lacs peu profonds (on marche dedans), avec une berge rocheuse.
  const flat = (geometry) => geometry.rotateX(-Math.PI / 2);
  const lakes = Array.from({ length: 90 }, () => ({ x: anywhere(), z: anywhere(), r: 5 + Math.random() * 11, a: Math.random() * 3 }));
  const lake = (geometry, color, y) => scatter(geometry, color, lakes.length, (d, i) => {
    const l = lakes[i];
    d.position.set(l.x, y + i * 0.0001, l.z);
    d.rotation.set(0, l.a, 0);
    d.scale.set(l.r, 1, l.r * 0.65);
  });
  lake(flat(new THREE.CircleGeometry(1.12, 11)), 0xb8925a, 0.01);
  lake(flat(new THREE.CircleGeometry(1, 11)), 0x45d6a0, 0.025);

  // Arbres à boule sur un tronc fin.
  const trees = Array.from({ length: 260 }, () => ({ x: anywhere(), z: anywhere(), h: 4 + Math.random() * 6 }))
    .filter(t => Math.hypot(t.x, t.z) > 12);
  scatter(new THREE.CylinderGeometry(0.12, 0.22, 1, 6).translate(0, 0.5, 0), 0x8a6a44, trees.length, (d, i) => {
    d.position.set(trees[i].x, 0, trees[i].z);
    d.rotation.set(0, 0, 0);
    d.scale.set(1, trees[i].h, 1);
  });
  scatter(new THREE.IcosahedronGeometry(1.2, 1), 0x167a72, trees.length, (d, i) => {
    d.position.set(trees[i].x, trees[i].h + 0.6, trees[i].z);
    d.scale.setScalar(0.8 + trees[i].h / 20);
  });

  // Grands pitons rocheux à l'horizon : ils suivent le joueur, on ne les atteint jamais.
  const horizon = new THREE.Group();
  const stone = [0xa9a377, 0xbab488].map(color => new THREE.MeshBasicMaterial({ color, fog: false }));
  const grass = new THREE.MeshBasicMaterial({ color: 0x6fb98a, fog: false });
  for (let i = 0; i < 14; i++) {
    const a = i * 0.449 + Math.random() * 0.2, h = 18 + Math.random() * 45, r = 4 + Math.random() * 9;
    const rock = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.65, r, h, 9), stone[i % 2]);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.68, 2, 9), grass);
    rock.position.set(Math.cos(a) * 210, h / 2 - 3, Math.sin(a) * 210);
    top.position.set(rock.position.x, h - 3, rock.position.z);
    horizon.add(rock, top);
  }
  scene.add(horizon);
  return (x, z) => horizon.position.set(x, 0, z);
}
