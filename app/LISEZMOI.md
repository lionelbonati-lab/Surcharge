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

Dans la Play Console, laisse Google gérer la clé de signature de l'application (**Play App Signing**, proposé par défaut). Si tu perds un jour ta clé d'envoi, Google peut la remplacer.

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

- **La progression est séparée de celle du navigateur.** Pour la retrouver dans l'application, utilise ton **code de sauvegarde** : Réglages (la roue dentée) › Sauvegarde › « Ou avec un code ».
- **La connexion avec Google ne fonctionne pas dans l'application.** Google bloque sa fenêtre de connexion dans ce type d'application. Le code de sauvegarde, lui, fonctionne.
- Le duel en ligne et la sauvegarde en ligne ont besoin d'Internet, comme sur le site.
