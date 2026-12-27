import * as THREE from '../lib/three.module.js';

// Aliens originaux, construits avec des formes simples. Chaque modèle regarde vers +z.
function build(parts) {
  const position = [], normal = [], color = [];
  const c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (const [geo, hex, p, r = [0, 0, 0], s = [1, 1, 1]] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    q.setFromEuler(new THREE.Euler(...r));
    g.applyMatrix4(m.compose(new THREE.Vector3(...p), q, new THREE.Vector3(...s)));
    position.push(...g.attributes.position.array);
    normal.push(...g.attributes.normal.array);
    c.set(hex);
    for (let i = 0; i < g.attributes.position.count; i++) color.push(c.r, c.g, c.b);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  return out;
}

const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const rod = (top, bottom, h) => new THREE.CylinderGeometry(top, bottom, h, 8);
const spike = (r, h) => new THREE.ConeGeometry(r, h, 6);
const both = fn => [fn(-1), fn(1)];

// Le tireur : colosse de roche rouge à un œil, cristaux sur le dos, canon de cristal au bras.
export const shooterModel = () => build([
  [ball(0.55), 0x9f2d20, [0, 1.05, 0], [0, 0, 0], [1.15, 1, 0.9]],
  [ball(0.34), 0xb83a26, [0, 1.65, 0.12]],
  [ball(0.17), 0xfde047, [0, 1.68, 0.4]],
  [ball(0.07), 0x1c1917, [0, 1.68, 0.56]],
  ...both(x => [rod(0.2, 0.26, 0.6), 0x6b1d16, [x * 0.3, 0.3, 0]]),
  ...both(x => [ball(0.27), 0x7c2418, [x * 0.68, 1.25, 0]]),
  [rod(0.14, 0.2, 0.6), 0x9f2d20, [-0.78, 0.8, 0.05]],
  [ball(0.22), 0x6b1d16, [-0.8, 0.45, 0.08]],
  [rod(0.2, 0.24, 0.7), 0x22d3ee, [0.74, 0.95, 0.35], [Math.PI / 2, 0, 0]],
  [ball(0.14), 0xfef08a, [0.74, 0.95, 0.74]],
  [spike(0.16, 0.6), 0x22d3ee, [0, 1.65, -0.45], [-0.7, 0, 0]],
  ...both(x => [spike(0.12, 0.45), 0x67e8f9, [x * 0.38, 1.45, -0.4], [-0.7, 0, -x * 0.5]]),
]);

// Le fonceur : petite bête rose à trois yeux et antenne.
export const runnerModel = () => build([
  [ball(0.48), 0xdb2777, [0, 0.75, 0], [0, 0, 0], [1, 1.1, 0.9]],
  ...[[-0.2, 0.84], [0, 1.02], [0.2, 0.84]].flatMap(([x, y]) => [
    [ball(0.11), 0xffffff, [x, y, 0.4]], [ball(0.05), 0x111827, [x, y, 0.5]],
  ]),
  [rod(0.03, 0.03, 0.45), 0x831843, [0, 1.45, 0]],
  [ball(0.11), 0xfacc15, [0, 1.7, 0]],
  ...both(x => [spike(0.11, 0.55), 0x831843, [x * 0.55, 0.75, 0], [0, 0, x * 2.2]]),
  ...both(x => [rod(0.09, 0.14, 0.4), 0x831843, [x * 0.2, 0.2, 0]]),
]);
