import * as THREE from '../lib/three.module.js';

// Héros provisoire original, dessiné en pixels.
function placeholderTexture() {
  const c = document.createElement('canvas');
  c.width = 16; c.height = 24;
  const g = c.getContext('2d');
  const r = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  r('#e2e8f0', 4, 1, 8, 4); r('#e2e8f0', 3, 3, 2, 5);        // cheveux
  r('#c98b62', 5, 5, 7, 5); r('#111827', 10, 6, 1, 2);        // visage
  r('#0f766e', 3, 10, 10, 8); r('#facc15', 3, 10, 10, 2);     // sweat, écharpe
  r('#facc15', 1, 11, 2, 5);
  r('#c98b62', 13, 13, 2, 3);
  r('#334155', 4, 18, 3, 4); r('#334155', 9, 18, 3, 4);       // jambes
  r('#f8fafc', 4, 22, 4, 2); r('#f8fafc', 9, 22, 4, 2);       // chaussures
  return new THREE.CanvasTexture(c);
}

export function createHero(def) {
  const map = def.image ? new THREE.TextureLoader().load(def.image) : placeholderTexture();
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.NearestFilter;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, alphaTest: 0.5 }));
  sprite.center.set(0.5, 0);
  sprite.scale.set(1.7, 2.55, 1);
  return sprite;
}
