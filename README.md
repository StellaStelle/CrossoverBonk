# CrossoverBonk

Jeu de survie 3D dans le navigateur (auto-attaques, XP, niveaux).

## Lancer
En local : `python3 -m http.server` puis ouvrir http://localhost:8000.
En ligne : GitHub → Settings → Pages → Deploy from a branch → `main` / root.

## Contrôles
ZQSD / WASD / flèches, souris (caméra), Espace (saut), Maj (dash), Échap ou P (pause).

## Modifier
- `js/config.js` : personnages, armes, bonus (à définir)
- `js/enemies.js` : slimes et vagues
- `js/world.js` : la carte

Utilise three.js (MIT, voir `lib/three.LICENSE`).
