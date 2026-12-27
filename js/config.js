// Personnages, armes et bonus : tout se règle ici.

export const CHARACTERS = {
  nova: {
    name: 'Nova',
    hp: 100,
    speed: 9,
    startWeapon: 'rayon',
    // Mets une image (ex : 'assets/nova.png', fond transparent) pour remplacer le héros provisoire.
    image: null,
  },
};

// Chaque niveau d'arme : dégâts +25 %, recharge -8 %.
export const WEAPONS = {
  rayon:   { name: 'Rayon Prisme',     icon: '⟿', color: 0xff4fd8, cooldown: 2.2, damage: 22, desc: 'Un rayon qui traverse les ennemis en ligne.' },
  astre:   { name: 'Astre Tombant',    icon: '☄', color: 0xa855f7, cooldown: 6.0, damage: 70, desc: 'Une grosse boule tombe et explose sur un groupe.' },
  billes:  { name: 'Billes Orbitales', icon: '◉', color: 0xfacc15, cooldown: 0.4, damage: 9,  desc: 'Des billes tournent autour de toi.' },
  lame:    { name: 'Lame de Vent',     icon: '☽', color: 0x4ade80, cooldown: 1.5, damage: 18, desc: 'Un croissant tranchant qui perce tout.' },
};

export const MAX_WEAPONS = 4;
export const MAX_BONUSES = 4;
export const BONUSES = {}; // à définir plus tard
