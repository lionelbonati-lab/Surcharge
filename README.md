# Surcharge : le site

Ce dépôt est le site du jeu, en ligne sur GitHub Pages. Le jeu lui-même est fait avec Godot, dans un autre dépôt.

- `index.html`, `vitrine.css`, `vitrine.js`, `img/`, `fonts/` : la vitrine.
- `admin.html`, `admin.js`, `admin-cartes.js` : la console des codes promo. Elle ne s'ouvre qu'avec le compte administrateur ; ce sont les règles de la base qui la protègent.
- `firebase-config.js` : l'adresse de la base. Ces valeurs ne sont pas secrètes.

`admin-cartes.js` est écrit par `tools/admin_cartes.gd` du dépôt du jeu : à refaire quand une carte est ajoutée ou change de nom.

L'ancienne version du jeu pour navigateur est conservée sous l'étiquette `web-v328`.
