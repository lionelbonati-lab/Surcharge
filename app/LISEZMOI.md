# Surcharge en application Android (APK et AAB)

Le workflow `.github/workflows/android.yml` emballe le jeu dans une application Android avec Capacitor. Il construit deux fichiers :

- un **APK**, à installer directement sur un téléphone ;
- un **AAB**, le format que demande Google Play.

Le jeu lui-même ne change pas : le workflow copie les fichiers du dépôt dans l'application. Pour une nouvelle version de l'application, relance simplement le workflow après tes changements.

## 1. Lancer la construction

1. Sur github.com, ouvre le dépôt, puis l'onglet **Actions**.
2. À gauche, choisis **Application Android (APK + AAB)**.
3. Clique **Run workflow**.
4. Choisis la machine :
   - `ubuntu-latest` : les serveurs de GitHub font le travail. Rien à installer, c'est le plus simple.
   - `self-hosted` : ton PC fait le travail (voir la partie 4).
5. Laisse **Numéro de version** vide, puis clique le bouton vert **Run workflow**.
6. Attends 5 à 10 minutes, puis ouvre l'exécution terminée. Les fichiers sont dans **Artifacts**, en bas de la page : un fichier zip qui contient l'APK et l'AAB.

## 2. Installer l'APK sur ton téléphone

1. Copie l'APK sur le téléphone, ou télécharge le zip directement depuis le téléphone.
2. Ouvre l'APK. Android demande d'autoriser l'installation d'applications de cette source : accepte pour cette fois.

Sans clé de signature (partie 3), l'APK est un **APK de test**. Il s'installe et se joue normalement, mais Google Play ne l'accepte pas.

## 3. Pour Google Play : la clé d'envoi

Google Play n'accepte qu'un AAB signé avec ta **clé d'envoi**. Tu la crées une seule fois sur ton PC, puis tu la donnes à GitHub sous forme de secrets.

**Garde le fichier de la clé et ses mots de passe en lieu sûr**, avec une copie de sauvegarde. Ne les mets jamais dans le dépôt.

1. Installe Java, qui contient l'outil `keytool`. Ferme puis rouvre PowerShell après l'installation.

   ```powershell
   winget install EclipseAdoptium.Temurin.21.JDK
   ```

2. Crée la clé. `keytool` te demande un mot de passe et quelques informations (nom, pays) :

   ```powershell
   keytool -genkeypair -v -keystore surcharge-upload.jks -alias surcharge -keyalg RSA -keysize 2048 -validity 10000
   ```

3. Copie la clé en texte (base64) dans le presse-papiers :

   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\surcharge-upload.jks")) | Set-Clipboard
   ```

4. Sur github.com, ouvre **Settings › Secrets and variables › Actions › New repository secret**. Crée ces quatre secrets :

   | Nom du secret | Valeur |
   |---|---|
   | `ANDROID_KEYSTORE_BASE64` | le texte copié à l'étape 3 (colle-le) |
   | `ANDROID_KEYSTORE_PASSWORD` | le mot de passe choisi à l'étape 2 |
   | `ANDROID_KEY_ALIAS` | `surcharge` |
   | `ANDROID_KEY_PASSWORD` | le même mot de passe qu'à l'étape 2 |

5. Relance le workflow. L'APK et l'AAB sont alors **signés**, et l'AAB peut partir sur Google Play.

Dans la Play Console, laisse Google gérer la clé de signature de l'application (**Play App Signing**, proposé par défaut). Si tu perds un jour ta clé d'envoi, Google peut la remplacer. Pour la connexion Google, cette clé de Google a aussi besoin de son empreinte dans Firebase (partie 6).

**Numéro de version.** Chaque AAB envoyé sur Google Play doit avoir un numéro de version plus grand que le précédent. Par défaut, le workflow utilise le numéro du lancement, qui augmente tout seul. Le nom de version affiché suit celui du jeu, par exemple `1.218`.

**Identifiant de l'application.** Il vaut `fr.surcharge.jeu`, dans `app/capacitor.config.json`. Tu peux le changer avant le **premier** envoi sur Google Play. Après, il est définitif.

## 4. Construire sur ton PC (facultatif)

Pour que ton PC fasse la construction à la place des serveurs de GitHub :

1. Installe **Git for Windows**, si ce n'est pas déjà fait. Le workflow utilise son terminal bash.
2. Sur github.com, ouvre **Settings › Actions › Runners › New self-hosted runner**.
3. Choisis **Windows**, puis suis les commandes PowerShell affichées. Elles téléchargent le runner, le relient au dépôt, puis le lancent.
4. Laisse le runner ouvert. Lance le workflow en choisissant `self-hosted`.

Au premier lancement, le workflow installe lui-même Node, Java et le SDK Android sur ton PC. C'est plus long les fois suivantes aussi, car il recrée le projet Android à chaque fois.

Le dépôt est public. Ce workflow ne se lance qu'à la main, mais GitHub déconseille de laisser un runner sur ton PC relié à un dépôt public. Lance-le seulement quand tu construis, puis arrête-le avec Ctrl+C.

## 5. Ce qui change dans l'application

- **La progression ne passe pas toute seule du navigateur à l'application.** Pour la retrouver, connecte-toi avec ton **compte Google** (après la partie 6) ou utilise ton **code de sauvegarde** : Réglages (la roue dentée) › Sauvegarde.
- **La connexion Google passe par Android.** Google refuse sa page de connexion à l'intérieur d'une application. L'application affiche donc la liste des comptes Google du téléphone, puis connecte le compte choisi à Firebase, comme sur le site.
- Le duel en ligne et la sauvegarde en ligne ont besoin d'Internet, comme sur le site.

## 6. Activer la connexion Google dans l'application

À faire une seule fois. Il faut deux choses : l'**identifiant client Web** de ton projet Firebase, et l'**empreinte SHA-1** de chaque clé qui signe l'application.

1. **L'identifiant client Web.** Dans la console Firebase, ouvre **Authentication › Sign-in method › Google**, puis déplie **Configuration du SDK Web**. Copie l'**ID client Web** : il finit par `.apps.googleusercontent.com`.
2. **Donne-le au workflow.** Sur github.com, ouvre **Settings › Secrets and variables › Actions**, onglet **Variables**, puis **New repository variable** :

   | Nom de la variable | Valeur |
   |---|---|
   | `GOOGLE_WEB_CLIENT_ID` | l'ID client Web copié à l'étape 1 |

   C'est une variable et non un secret : cet identifiant n'est pas secret, il apparaît dans toute page de connexion Google.
3. **Relance le workflow.** En bas de son résumé, la partie « Connexion Google dans l'application » affiche l'**empreinte SHA-1** de l'APK construit, au format `AA:BB:CC:…`.
4. **Déclare l'application Android dans Firebase.** Ouvre **Paramètres du projet** (la roue dentée) › **Général** › **Vos applications** › **Ajouter une application** › **Android** :
   - nom du package : `fr.surcharge.jeu` ;
   - certificat de signature SHA-1 : l'empreinte de l'étape 3.

   Enregistre. Le fichier `google-services.json` proposé ensuite n'est pas nécessaire : passe les étapes suivantes.
5. **Installe le nouvel APK**, puis Réglages › Sauvegarde › **Se connecter avec Google**. Firebase peut mettre quelques minutes, parfois quelques heures, à prendre en compte une nouvelle empreinte.

**Une empreinte par clé.** Pour en ajouter une : Paramètres du projet › ton application Android › **Ajouter une empreinte**.

- APK signé avec ta clé d'envoi (les 4 secrets de la partie 3) : l'empreinte reste la même à chaque construction.
- APK de test construit sur ton PC (`self-hosted`) : il utilise la clé de test de ton PC, qui ne change pas non plus.
- APK de test construit sur les serveurs de GitHub (`ubuntu-latest`, sans les secrets) : sa clé change à chaque lancement. La connexion Google n'y marche pas.
- Version installée depuis **Google Play** : Google la signe avec sa propre clé. Dans la Play Console, ouvre ton application › **Intégrité de l'application** › **Signature de l'application**, puis ajoute dans Firebase l'empreinte SHA-1 de la **clé de signature de l'application**.

**En cas d'échec**, l'application affiche une ligne technique sous le message d'erreur. `28444` ou « Developer console is not set up correctly » veut dire qu'il manque l'empreinte de la clé qui a signé l'APK installé, ou que l'ID client Web n'est pas le bon.

## 7. Classement des rangs en ligne (facultatif)

Les rangs en ligne marchent sans rien changer dans Firebase : les points de rang et les récompenses sont gardés sur l'appareil. Les règles ci-dessous ajoutent seulement le **classement de la saison** sur l'écran Rangs. Seuls les joueurs connectés avec Google y apparaissent, et chacun ne peut écrire que sa propre ligne.

1. Dans la console Firebase, ouvre **Realtime Database › Règles**.
2. Ajoute le bloc `ranks` ci-dessous à l'intérieur de `"rules"`, **à côté** de `rooms`, `saves`, `users` et `daily`. Ne remplace pas le reste, et ajoute une virgule après l'accolade qui ferme `daily`.

```json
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
```

3. Clique **Publier**.

- Garde `".read": false` et `".write": false` en haut des règles : un `".write": true` placé à la racine passerait par-dessus ces protections.
- Sans ce bloc, l'écran Rangs affiche « Classement indisponible pour l'instant. » à la place du classement. Tout le reste marche.
- Si tu recopies un jour le bloc complet de la partie 2 du `README.md`, rajoute ensuite ce bloc `ranks`.
- Chaque saison a sa liste : `ranks/2026-12`, `ranks/2027-01`… Tu peux supprimer les anciennes depuis la console.
- Le jeu envoie lui-même les points : un joueur qui modifie son jeu peut gonfler les siens. Ce classement est pour le plaisir, pas pour une compétition avec des lots.
