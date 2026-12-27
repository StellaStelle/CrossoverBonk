# CrossoverBonk

Jeu de survie 3D dans le navigateur (auto-attaques, XP, niveaux).

## Lancer
En local : `python3 -m http.server` puis ouvrir http://localhost:8000.
En ligne : GitHub → Settings → Pages → Deploy from a branch → `main` / root.

## Contrôles
ZQSD / WASD / flèches, souris (caméra), Espace (saut), Maj (dash), E (ouvrir un coffre), Échap ou P (pause).

## Modifier
- `js/config.js` : personnages, armes, objets, totems, améliorations, bannière
- `js/enemies.js` : ennemis, vagues et projectiles ; images dans `assets/enemy-*.png`
- `js/world.js` : la carte

## Crédits des sprites
Goku : planche « Ultimate LSW » assemblée par 2ruffles. Sprites : qsab101, omegasuper, xbae12, tougarashi635 ; bases : bite035, dyandisel, darkanimations.
Dragon Ball appartient à ses ayants droit ; projet de fan non officiel.

Utilise three.js (MIT, voir `lib/three.LICENSE`).
