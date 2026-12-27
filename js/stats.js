import { CHARACTERS, UPGRADES, BANNER } from './config.js';
import { save } from './save.js';

// Statistiques d'une partie : personnage + améliorations + étoiles + objets et totems.
export function createStats(heroId) {
  const def = CHARACTERS[heroId];
  const s = { maxHp: def.hp, hpPercent: 0, damage: 1, speed: 1, haste: 0, magnet: 1, gold: 1, crit: 0, regen: 0, lifeOnKill: 0, thorns: 0 };
  for (const [id, u] of Object.entries(UPGRADES)) s[u.stat] += u.add * (save.upgrades[id] || 0);
  s.damage += BANNER.perStar * (save.stars[heroId] || 0);
  return s;
}

export function applyMods(stats, mods) {
  for (const [k, v] of Object.entries(mods)) stats[k] += v;
}

export const maxHp = s => Math.round(s.maxHp * (1 + s.hpPercent));
