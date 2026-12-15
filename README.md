# Surcharge : mettre le jeu en ligne (GitHub Pages + Firebase)

Le jeu est un site statique : aucune installation ni compilation.
- **GitHub Pages** héberge les fichiers gratuitement, à une adresse du type `https://ton-pseudo.github.io/surcharge/`.
- **Firebase Realtime Database** relaie les coups pendant les duels en ligne. Le plan gratuit « Spark » suffit largement.

Sans Firebase, tout fonctionne quand même : l'histoire, les quêtes et le duel contre l'IA. Seul le duel en ligne a besoin de Firebase.

## Fichiers à mettre dans le dépôt

`index.html`, `style.css`, `art.js`, `data.js`, `core.js`, `content.js`, `content2.js`, `content3.js`, `ui.js`, `battle.js`, `trials.js`, `firebase-config.js`, `net-firebase.js`, `sw.js`, `manifest.webmanifest`, `icon.svg`, `README.md`.

N'y mets pas `_sim.html` : c'est un outil de test.

## 1. GitHub : héberger le jeu

1. Crée un compte sur github.com si tu n'en as pas.
2. Crée un dépôt public nommé `surcharge` : bouton **New repository**.
3. Ajoute les fichiers :
   1. Clique **Add file › Upload files**.
   2. Glisse tous les fichiers listés plus haut.
   3. Clique **Commit changes**.
4. Active Pages :
   1. Va dans **Settings › Pages**.
   2. Dans **Source**, choisis **Deploy from a branch**.
   3. Choisis la branche `main` et le dossier `/ (root)`, puis clique **Save**.
5. Attends une minute ou deux. Le jeu est alors en ligne à `https://ton-pseudo.github.io/surcharge/`.

Sur téléphone, ouvre l'adresse puis **Ajouter à l'écran d'accueil**. Le jeu s'installe comme une application et se lance aussi sans réseau.

## 2. Firebase : activer le duel en ligne

1. Sur console.firebase.google.com, clique **Créer un projet**. Google Analytics n'est pas utile.
2. Crée la base :
   1. Ouvre **Créer › Realtime Database › Créer une base de données**.
   2. Choisis la région, par exemple Europe (belgique).
   3. Choisis **mode verrouillé**.
3. Ouvre l'onglet **Règles** de la base, remplace tout par le bloc ci-dessous, puis clique **Publier**. La partie `rooms` sert aux duels en ligne, la partie `saves` à la sauvegarde en ligne (chaque partie est rangée sous un code de 10 caractères que seul le joueur connaît) :

```json
{
  "rules": {
    ".read": false,
    ".write": false,
    "rooms": {
      "$room": {
        ".read": true,
        ".write": true,
        ".validate": "$room.matches(/^sc-[a-z0-9]{4}$/)",
        "msgs": {
          "$msg": {
            ".validate": "newData.hasChildren(['t', 'j']) && newData.child('t').val() === 'duel' && newData.child('j').isString() && newData.child('j').val().length < 60000"
          }
        }
      }
    },
    "saves": {
      "$code": {
        ".read": true,
        ".write": true,
        ".validate": "$code.matches(/^[a-z0-9]{10}$/) && newData.hasChildren(['j', 't']) && newData.child('j').isString() && newData.child('j').val().length < 400000 && newData.child('t').isNumber()"
      }
    },
    "users": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid",
        ".validate": "newData.hasChildren(['j', 't']) && newData.child('j').isString() && newData.child('j').val().length < 400000 && newData.child('t').isNumber()"
      }
    },
    "daily": {
      "$day": {
        ".read": true,
        ".indexOn": ["s"],
        "$id": {
          ".write": "!data.exists()",
          ".validate": "$day.matches(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/) && $id.matches(/^[a-z0-9]{10}$/) && newData.hasChildren(['n', 's', 'f', 't']) && newData.child('n').isString() && newData.child('n').val().length <= 20 && newData.child('s').isNumber() && newData.child('s').val() >= 0 && newData.child('s').val() <= 99999 && newData.child('f').isString() && newData.child('f').val().length <= 10 && newData.child('t').isNumber()"
        }
      }
    },
    "ranks": {
      "$saison": {
        ".read": true,
        ".indexOn": ["p"],
        "$uid": {
          ".write": "auth != null && auth.uid === $uid",
          ".validate": "$saison.matches(/^[0-9]{4}-[0-9]{2}$/) && newData.hasChildren(['n', 'p', 'r', 'f', 't'])",
          "n": { ".validate": "newData.isString() && newData.val().length <= 20" },
          "p": { ".validate": "newData.isNumber() && newData.val() >= 0 && newData.val() <= 100000" },
          "r": { ".validate": "newData.isNumber() && newData.val() >= 0 && newData.val() <= 6" },
          "f": { ".validate": "newData.isString() && newData.val().length <= 12" },
          "t": { ".validate": "newData.isNumber() && newData.val() <= now" },
          "$autre": { ".validate": false }
        }
      }
    }
  }
}
```

4. Enregistre une application Web :
   1. Va dans **Paramètres du projet** (roue dentée) › **Général** › **Tes applications**.
   2. Clique l'icône **</>** (Web) et donne un nom, par exemple `surcharge`. L'hébergement Firebase n'est pas nécessaire.
5. Firebase affiche alors un objet `firebaseConfig`. Ouvre `firebase-config.js` sur GitHub (icône crayon) et remplace `window.SC_FIREBASE = null;` par tes valeurs :

```js
window.SC_FIREBASE = {
  apiKey: '…',
  authDomain: 'ton-projet.firebaseapp.com',
  databaseURL: 'https://ton-projet-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'ton-projet',
  appId: '…',
};
```

   `databaseURL` est indispensable : c'est l'adresse affichée en haut de la page Realtime Database.
6. Clique **Commit changes**, puis attends une minute que Pages se mette à jour.

Ces valeurs de configuration ne sont pas secrètes : Firebase les prévoit pour être visibles dans une page web. Ce sont les règles de l'étape 3 qui protègent la base. Elles n'autorisent que les salons de duel, avec des messages de taille limitée.

## 3. Jouer à distance

1. Dans **Duel › En ligne**, un joueur clique **Créer une partie**. Un code à 4 caractères s'affiche.
2. Il envoie ce code à son adversaire, par SMS par exemple.
3. L'adversaire ouvre la même adresse sur son appareil et saisit le code.

La partie se nettoie toute seule dans la base quand un joueur quitte.

## Mettre à jour le jeu

Remplace les fichiers modifiés sur GitHub, puis augmente le numéro de version partout : `?v=8` devient `?v=9` dans `index.html` et dans `sw.js`, et `surcharge-v8` devient `surcharge-v9` dans `sw.js`. Les appareils chargeront alors la nouvelle version au lieu de celle gardée en mémoire.
