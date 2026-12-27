import * as THREE from '../lib/three.module.js';

// Héros provisoire original en pixels. Images : 0 = repos, 1 à 4 = course, 5 = saut.
const W = 18, H = 24, FRAMES = 6;

function drawFrame(g, f) {
  const ox = f * W + 1;
  const run = f >= 1 && f <= 4;
  const bob = run && f % 2 === 0 ? 1 : 0;
  const r = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(ox + x, y, w, h); };
  // jambes : [x gauche, x droite, hauteur gauche, hauteur droite]
  const [lx, rx, lh, rh] = [[4, 9, 4, 4], [2, 11, 4, 3], [5, 8, 4, 2], [9, 4, 4, 3], [8, 5, 2, 4], [3, 10, 2, 3]][f];
  const y = -bob;
  r('#e2e8f0', 4, 1 + y, 8, 4); r('#e2e8f0', 3, 3 + y, 2, 5);
  if (run || f === 5) r('#e2e8f0', 1, 4 + y, 3, 2);            // mèche au vent
  r('#c98b62', 5, 5 + y, 7, 5); r('#111827', 10, 6 + y, 1, 2);
  r('#0f766e', 3, 10 + y, 10, 8); r('#facc15', 3, 10 + y, 10, 2);
  r('#facc15', run || f === 5 ? 0 : 1, 11 + y, 3, run ? 2 : 5); // écharpe
  const arm = [0, 2, 0, -2, 0, 1][f];
  r('#c98b62', 12 + arm, f === 5 ? 9 : 13 + y, 2, 3);
  r('#334155', lx, 18 + y, 3, lh + bob); r('#334155', rx, 18 + y, 3, rh + bob);
  r('#f8fafc', lx, 18 + lh, 4, 2); r('#f8fafc', rx, 18 + rh, 4, 2);
}

export function createHero() {
  const c = document.createElement('canvas');
  c.width = W * FRAMES; c.height = H;
  const g = c.getContext('2d');
  for (let f = 0; f < FRAMES; f++) drawFrame(g, f);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = map.minFilter = THREE.NearestFilter;
  map.generateMipmaps = false;
  map.repeat.set(1 / FRAMES, 1);

  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, alphaTest: 0.5 }));
  sprite.center.set(0.5, 0);
  let clock = 0, facing = 1;

  sprite.animate = (dt, moving, airborne, side) => {
    clock += dt;
    if (Math.abs(side) > 0.2) facing = Math.sign(side);
    const frame = airborne ? 5 : moving ? 1 + Math.floor(clock * 10) % 4 : 0;
    // Retourne l'image quand le héros va vers la gauche de l'écran.
    map.repeat.x = facing / FRAMES;
    map.offset.x = (frame + (facing < 0 ? 1 : 0)) / FRAMES;
  };
  sprite.scale.set(1.9, 2.55, 1);
  sprite.portrait = (() => {
    const p = document.createElement('canvas');
    p.width = W; p.height = H;
    p.getContext('2d').drawImage(c, 0, 0, W, H, 0, 0, W, H);
    return p.toDataURL();
  })();
  return sprite;
}
