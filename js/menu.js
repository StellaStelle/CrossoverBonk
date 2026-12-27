import { CHARACTERS, UPGRADES, BANNER, WEAPONS } from './config.js';
import { save, persist, wipe } from './save.js';

const $ = s => document.querySelector(s);
const el = (tag, html, cls) => {
  const e = document.createElement(tag);
  if (html) e.innerHTML = html;
  if (cls) e.className = cls;
  return e;
};

export function createMenu({ onPlay }) {
  const screen = $('#menu');

  function page(title, ...content) {
    screen.hidden = false;
    const head = el('h1');
    head.textContent = title;
    screen.replaceChildren(el('div', `💎 ${save.gems}`, 'wallet'), head, ...content);
  }
  const button = (html, onclick, cls) => {
    const b = el('button', html, cls);
    b.onclick = onclick;
    return b;
  };
  const back = () => button('← Retour', main, 'ghost');
  const row = (...items) => { const d = el('div', '', 'cards'); d.append(...items); return d; };
  const stars = id => '★'.repeat(save.stars[id] || 0) + '☆'.repeat(BANNER.maxStars - (save.stars[id] || 0));

  function main() {
    const nav = el('div', '', 'nav');
    nav.append(
      button('Jouer', characters),
      button('Améliorations', upgrades),
      button('Invocation', () => summon()),
      button('Options', options),
    );
    page('CrossoverBonk', nav);
  }

  function characters() {
    const cards = Object.entries(CHARACTERS).map(([id, c]) => button(
      `<img src="${c.portrait}" alt=""><b>${c.name}</b><span class="stars">${stars(id)}</span>
       <small>${c.hp} PV · Arme : ${WEAPONS[c.startWeapon].name}</small>`,
      () => { screen.hidden = true; onPlay(id); }, 'card'));
    page('Personnages', row(...cards), back());
  }

  function upgrades() {
    const cards = Object.entries(UPGRADES).map(([id, u]) => {
      const level = save.upgrades[id] || 0, cost = u.cost * (level + 1), full = level >= u.max;
      const b = button(`<b>${u.name}</b><small>${u.desc}</small><span>${level} / ${u.max}</span><em>${full ? 'MAX' : `💎 ${cost}`}</em>`, () => {
        save.gems -= cost;
        save.upgrades[id] = level + 1;
        persist();
        upgrades();
      }, 'card');
      b.disabled = full || save.gems < cost;
      return b;
    });
    page('Améliorations', row(...cards), back());
  }

  function summon(result = '') {
    const { hero, cost, maxStars, ends, perStar } = BANNER;
    const left = ends - Date.now();
    const owned = save.stars[hero] || 0;
    const banner = el('div', `<img src="${CHARACTERS[hero].portrait}" alt=""><h2>${CHARACTERS[hero].name} à l'honneur</h2>
      <span class="stars">${stars(hero)}</span>
      <small>Chaque invocation ajoute une étoile : +${perStar * 100} % de dégâts.</small>
      <small>${left > 0 ? `Bannière temporaire : encore ${Math.ceil(left / 864e5)} jour(s)` : 'Bannière terminée'}</small>`, 'banner');
    const pull = button(owned >= maxStars ? 'Étoiles au maximum' : `Invoquer · 💎 ${cost}`, () => {
      save.gems -= cost;
      save.stars[hero] = owned + 1;
      persist();
      summon(`✨ ${CHARACTERS[hero].name} passe à ${owned + 1} étoile(s) !`);
    });
    pull.disabled = left <= 0 || owned >= maxStars || save.gems < cost;
    page('Invocation', banner, el('p', result), pull, back());
  }

  function options() {
    const o = save.options;
    const box = el('div', `
      <label>Sensibilité de la souris <input id="sens" type="range" min="0.3" max="2.5" step="0.1" value="${o.sensitivity}"></label>
      <label>Inverser l'axe vertical <input id="inv" type="checkbox" ${o.invertY ? 'checked' : ''}></label>
      <label>Vue lointaine <input id="far" type="checkbox" ${o.farView ? 'checked' : ''}></label>`, 'options');
    box.oninput = () => {
      o.sensitivity = +$('#sens').value;
      o.invertY = $('#inv').checked;
      o.farView = $('#far').checked;
      persist();
    };
    const reset = button('Effacer la sauvegarde', () => {
      if (confirm('Effacer gemmes, améliorations et étoiles ?')) { wipe(); options(); }
    }, 'ghost');
    page('Options', box, reset, back());
  }

  return { main };
}
