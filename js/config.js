// Personnages, armes et bonus : tout se règle ici.

export const CHARACTERS = {
  goku: {
    name: 'Goku',
    hp: 100,
    speed: 9,
    startWeapon: 'rayon',
    image: 'assets/goku.png',            // planche d'animation (voir js/hero.js)
    portrait: 'assets/goku-portrait.png',
  },
};

// Chaque niveau d'arme améliore UNE de ses statistiques (upgrades), tirée au hasard.
export const WEAPON_STATS = {
  damage:   { label: 'Dégâts +35 %',            step: 0.35 },
  cooldown: { label: 'Recharge -12 %',          step: 0.12 },
  range:    { label: 'Portée +25 %',            step: 0.25 },
  width:    { label: 'Largeur +25 %',           step: 0.25 },
  area:     { label: 'Zone +20 %',              step: 0.20 },
  duration: { label: 'Durée de la zone +30 %',  step: 0.30 },
  count:    { label: '+1 bille',                step: 1, max: 4 },
  spin:     { label: 'Rotation +25 %',          step: 0.25 },
  orbit:    { label: 'Rayon de l’orbite +20 %', step: 0.20 },
  size:     { label: 'Taille +25 %',            step: 0.25 },
};
export const WEAPONS = {
  rayon:   { name: 'Kamehameha',       icon: '⟿', color: 0x38bdf8, cooldown: 2.2, damage: 22, desc: 'Une vague d’énergie bleue qui traverse les ennemis en ligne.', upgrades: ['damage', 'cooldown', 'range', 'width'] },
  astre:   { name: 'Genkidama',        icon: '☄', color: 0x38bdf8, cooldown: 8.0, damage: 70, desc: 'Longue à charger, puis laisse une grande zone d’énergie sur un groupe.', upgrades: ['damage', 'cooldown', 'area', 'duration'] },
  billes:  { name: 'Billes Orbitales', icon: '◉', color: 0xfacc15, cooldown: 0.4, damage: 9,  desc: 'Des billes tournent autour de toi.', upgrades: ['damage', 'cooldown', 'count', 'spin', 'orbit'] },
  lame:    { name: 'Lame de Vent',     icon: '☽', color: 0x4ade80, cooldown: 1.5, damage: 18, desc: 'Un croissant tranchant qui perce tout.', upgrades: ['damage', 'cooldown', 'range', 'size'] },
};

export const MAX_WEAPONS = 4;
export const MAX_BONUSES = 4;
export const BONUSES = {}; // à définir plus tard

// Améliorations permanentes, payées en gemmes.
export const UPGRADES = {
  hp:     { name: 'Vitalité', desc: '+10 PV max',        max: 10, cost: 40, stat: 'maxHp',  add: 10 },
  damage: { name: 'Force',    desc: '+5 % de dégâts',    max: 10, cost: 60, stat: 'damage', add: 0.05 },
  speed:  { name: 'Célérité', desc: '+3 % de vitesse',   max: 5,  cost: 50, stat: 'speed',  add: 0.03 },
  magnet: { name: 'Aimant',   desc: '+15 % de portée de ramassage', max: 5, cost: 40, stat: 'magnet', add: 0.15 },
  gold:   { name: 'Fortune',  desc: "+10 % d'or",        max: 5,  cost: 50, stat: 'gold',   add: 0.10 },
};

export const BANNER = { hero: 'goku', cost: 100, maxStars: 5, ends: new Date(2027, 0, 10, 23, 59), perStar: 0.05 };

export const RARITIES = {
  commun:     { name: 'Commun',     color: '#cbd5e1', weight: 60 },
  rare:       { name: 'Rare',       color: '#38bdf8', weight: 27 },
  epique:     { name: 'Épique',     color: '#c084fc', weight: 10 },
  legendaire: { name: 'Légendaire', color: '#fbbf24', weight: 3 },
};

// Objets des coffres. mods : valeurs ajoutées aux statistiques.
export const ITEMS = [
  { rarity: 'commun', icon: '🍎', name: 'Pomme robuste', desc: '+10 PV max', mods: { maxHp: 10 } },
  { rarity: 'commun', icon: '🧦', name: 'Chaussettes vives', desc: '+5 % de vitesse', mods: { speed: 0.05 } },
  { rarity: 'commun', icon: '🪨', name: 'Pierre à aiguiser', desc: '+6 % de dégâts', mods: { damage: 0.06 } },
  { rarity: 'rare', icon: '⏳', name: 'Sablier fêlé', desc: '-8 % de recharge', mods: { haste: 0.08 } },
  { rarity: 'rare', icon: '🧲', name: 'Gros aimant', desc: '+40 % de portée de ramassage', mods: { magnet: 0.4 } },
  { rarity: 'rare', icon: '🌿', name: 'Feuille de vie', desc: '+1 PV par seconde', mods: { regen: 1 } },
  { rarity: 'epique', icon: '🎯', name: 'Œil du faucon', desc: '15 % de chances de coup critique (x2)', mods: { crit: 0.15 } },
  { rarity: 'epique', icon: '🌵', name: 'Manteau d’épines', desc: 'Blesse les slimes qui te touchent', mods: { thorns: 30 } },
  { rarity: 'legendaire', icon: '🩸', name: 'Cœur vorace', desc: '+2 PV par slime éliminé', mods: { lifeOnKill: 2 } },
  { rarity: 'legendaire', icon: '👑', name: 'Couronne du Bonk', desc: '+40 % de dégâts et -15 % de recharge', mods: { damage: 0.4, haste: 0.15 } },
];

export const TOTEM_BUFFS = [
  { name: 'Fureur',   desc: '+15 % de dégâts',  mods: { damage: 0.15 } },
  { name: 'Élan',     desc: '+10 % de vitesse', mods: { speed: 0.10 } },
  { name: 'Cadence',  desc: '-10 % de recharge', mods: { haste: 0.10 } },
  { name: 'Colosse',  desc: '+20 % de PV max',  mods: { hpPercent: 0.20 } },
  { name: 'Cupidité', desc: "+25 % d'or",       mods: { gold: 0.25 } },
  { name: 'Précision', desc: '+10 % de critique', mods: { crit: 0.10 } },
];
