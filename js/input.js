import { save } from './save.js';

// e.code désigne la position physique : ZQSD en AZERTY = WASD en QWERTY.
export function createInput(canvas) {
  const keys = new Set();
  const camera = { yaw: 0, pitch: 0.55 };
  addEventListener('keydown', e => {
    keys.add(e.code);
    if (e.code === 'KeyE' && !e.repeat) api.interact = true;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  addEventListener('mousemove', e => {
    if (document.pointerLockElement !== canvas && !(e.buttons & 1)) return;
    const { sensitivity, invertY } = save.options;
    camera.yaw -= e.movementX * 0.003 * sensitivity;
    camera.pitch = Math.min(1.2, Math.max(0.15, camera.pitch + e.movementY * 0.002 * sensitivity * (invertY ? -1 : 1)));
  });
  const down = (...codes) => codes.some(c => keys.has(c));
  const api = {
    interact: false,
    camera,
    keys,
    move: () => ({
      x: down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
      y: down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'),
    }),
    jump: () => down('Space'),
    dash: () => down('ShiftLeft', 'ShiftRight'),
  };
  return api;
}
