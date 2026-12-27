// Progression conservée entre les parties (localStorage).
const KEY = 'crossoverbonk';
const defaults = () => ({
  gems: 100,
  upgrades: {},
  stars: {},
  options: { sensitivity: 1, invertY: false, farView: true },
});

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY)) || {};
    const d = defaults();
    return { ...d, ...data, options: { ...d.options, ...data.options } };
  } catch { return defaults(); }
}

export const save = load();
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} }
export function wipe() { Object.assign(save, defaults()); persist(); }
