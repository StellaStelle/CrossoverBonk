import * as THREE from '../lib/three.module.js';

// Planche : une seule ligne d'images de 48 x 60 (agrandies 4 fois), personnage tourné vers la droite.
const FRAMES = 16;
const ANIMS = {
  idle:  { first: 0,  count: 1, fps: 1 },
  walk:  { first: 1,  count: 4, fps: 9 },   // marche de profil
  front: { first: 5,  count: 6, fps: 10 },  // marche vers la caméra
  dash:  { first: 11, count: 4, fps: 16 },  // course
  jump:  { first: 15, count: 1, fps: 1 },
};

export function createHero(image) {
  const map = new THREE.TextureLoader().load(image);
  map.colorSpace = THREE.SRGBColorSpace;
  // Net de près ; lissé quand il est réduit, pour ne perdre aucun pixel.
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.repeat.set(1 / FRAMES, 1);

  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, alphaTest: 0.5 }));
  sprite.center.set(0.5, 0);
  sprite.scale.set(2.88, 3.6, 1);
  let clock = 0, facing = 1, current = 'idle';

  // side : déplacement vers la droite de l'écran ; toward : déplacement vers la caméra.
  sprite.animate = (dt, { moving, airborne, dashing, side, toward }) => {
    if (Math.abs(side) > 0.2) facing = Math.sign(side);
    const name = airborne ? 'jump' : dashing ? 'dash' : !moving ? 'idle' : toward > 0.8 ? 'front' : 'walk';
    clock = name === current ? clock + dt : 0;
    current = name;
    const { first, count, fps } = ANIMS[name];
    const frame = first + Math.floor(clock * fps) % count;
    // Retourne l'image quand le héros va vers la gauche (pas la vue de face).
    const flip = name !== 'front' && facing < 0;
    map.repeat.x = (flip ? -1 : 1) / FRAMES;
    map.offset.x = (frame + (flip ? 1 : 0)) / FRAMES;
  };
  return sprite;
}
