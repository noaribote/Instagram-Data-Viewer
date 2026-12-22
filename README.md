<div align="center">

# 📸 Instagram Data Viewer

**Application locale pour importer, parcourir et analyser des archives de données Instagram, avec une application de bureau et une interface web.**

![Statut](https://img.shields.io/badge/statut-fonctionnel-green)
![Plateformes](https://img.shields.io/badge/plateformes-Windows%20%7C%20macOS%20%7C%20Linux-blue)

[Instagram du développeur](https://www.instagram.com/noaribote) · [FAQ de démarrage](FAQ.md)

![Capture version bureau](public/desktop.png)

### Aperçu de la version bureau

![Capture version web](public/web.png)

### Aperçu de la version web

</div>

---

## Sommaire

- [Pourquoi ce projet ?](#pourquoi-ce-projet-)
- [Fonctionnalités](#fonctionnalités)
- [Stack technique](#stack-technique)
- [Démarrage rapide](#démarrage-rapide)
- [Application web locale](#application-web-locale)
- [Structure du projet](#structure-du-projet)
- [Stockage et confidentialité](#stockage-et-confidentialité)
- [Tester l’application de bureau](#tester-lapplication-de-bureau)
- [Compilation](#compilation)
- [État du projet](#état-du-projet)
- [Usage de l’intelligence artificielle](#usage-de-lintelligence-artificielle)
- [Auteur et licence](#auteur-et-licence)
- [Mention](#avertissement-relatif-à-lusage-de-lia)

## Pourquoi ce projet ?

Ce projet a été conçu pour répondre aux besoins des utilisateurs de pouvoir retrouver facilement des messages datant de plusieurs années, et de figer certains profils dans le temps. Après son annonce, il a créé un réel engouement ; ce qui a fortement encouragé son développement. 

## Fonctionnalités

### Archives personnelles

- Importer les dossiers de données Instagram décompressés dans l’application de bureau, ou importer une archive ZIP ou un dossier dans l’application web.
- Parcourir les fichiers JSON de l’archive, les épingler, les filtrer et les rechercher par mots ou expressions.
- Consulter des statistiques calculées à partir de l’archive, notamment les abonnés et abonnements, les relations réciproques, les conversations, les messages envoyés, les stories et diverses interactions lorsque les fichiers correspondants sont présents.
- Comparer les abonnés et abonnements et consulter les contacts, les conversations et les médias importés.
- Copier des fichiers et dossiers vers le répertoire de données dans l’application de bureau; supprimer les fichiers non JSON pour libérer de l’espace.

### Profils publics

- Rechercher des informations accessibles sur les profils Instagram publics et conserver les résultats en cache local.
- Dans l’application de bureau, consulter le profil et télécharger les stories, contenus À la une, publications et reels accessibles via le service StoriesIG piloté avec Playwright.

La disponibilité des données dépend d’Instagram et des services tiers utilisés. Le téléchargement de stories, contenus À la une, publications et reels est une fonction de l’application de bureau; l’interface web ne propose pas ce téléchargement automatisé.

## Stack technique

| Partie | Technologies et rôle |
| --- | --- |
| Application de bureau | Electron, HTML, CSS et JavaScript; interface locale et accès aux fichiers via IPC sécurisé avec `contextIsolation`. |
| Interface web | HTML, CSS et JavaScript vanilla; application responsive servie par un petit serveur HTTP Node.js. |
| Stockage web | IndexedDB dans le navigateur pour les archives importées, leur index et les préférences de navigation. |
| Services de profils | Node.js et Python avec Instaloader pour récupérer les informations de profil accessibles; cache JSON dans `model/users/`. |
| Téléchargement de médias de profils (bureau) | Playwright et Chromium pour piloter StoriesIG; `ffmpeg` est utilisé pour convertir certains médias HEIC. |
| Packaging bureau | `electron-builder`, avec des cibles Windows (NSIS), macOS (DMG et ZIP) et Linux (AppImage et DEB). |

## Démarrage rapide

### Prérequis

- Node.js **22.12.0 ou plus récent** avec npm.
- Python **3.10 ou plus récent** pour les profils et les téléchargements. Le lanceur Windows en a également besoin.
- Une connexion Internet pour télécharger les dépendances npm et Python ainsi que Chromium pour Playwright. Installez Node.js et npm avant de lancer les scripts.

### Lancer l’application de bureau

1. Extrayez le projet téléchargé.
2. Sous Windows 10 ou 11, lancez `start.bat`.
3. Sous macOS ou Linux, ouvrez un terminal à la racine du projet et lancez :

   ```sh
   ./start.sh
   ```

   Si nécessaire, utilisez `chmod +x start.sh`, puis relancez la commande, ou lancez directement `bash start.sh`.

Les scripts préparent les dépendances npm, l’environnement Python `.venv`, Instaloader, Playwright et Chromium, puis démarrent Electron. Sous macOS et Linux, si la préparation de Python ou de Chromium échoue, `start.sh` affiche un avertissement et lance quand même la consultation des archives locales.

Pour démarrer directement, lancez `npm ci` dans une copie fraîche du projet, puis `npm start`. Installez les dépendances sur chaque système. Les exécutables de `node_modules/` et de `.venv/` dépendent du système et de l’architecture. L’application cherche Python dans `PYTHON`, puis dans `.venv`, puis sur le système.

Consultez [FAQ.md](FAQ.md) pour les problèmes d’installation. La conversion et l’aperçu HEIC nécessitent également `ffmpeg`, qui n’est pas installé par les scripts de démarrage.

### Vérifier Instaloader sur macOS

Si `instaloader.version` provoque l’erreur `AttributeError: module 'instaloader' has no attribute 'version'`, Python a bien importé Instaloader. Seule la lecture de cet attribut a échoué. Depuis la racine du projet, vérifiez l’import et affichez la version installée avec les métadonnées du paquet.

```sh
./.venv/bin/python -c "import instaloader; from importlib.metadata import version; print(version('instaloader'))"
```

Si un numéro de version s’affiche, lancez `./start.sh`. Si vous obtenez `ModuleNotFoundError: No module named 'instaloader'`, installez les dépendances dans le même environnement, puis relancez l’application.

```sh
./.venv/bin/python -m pip install instaloader playwright
./start.sh
```

Ces commandes concernent le lancement depuis les sources. La version installée `.app` utilise son propre dossier de données et ne charge pas automatiquement la `.venv` du projet.

## Application web locale

L’interface web est une application distincte de la fenêtre Electron, située dans `.web/`. Elle est servie par un serveur Node.js sans framework externe et s’utilise dans un navigateur sur le même ordinateur.

### Lancer le site

Depuis la racine du dépôt :

```sh
node .web/server.js
```

Le serveur écoute par défaut sur `127.0.0.1:8000`. Ouvrez <http://127.0.0.1:8000>. Vous pouvez modifier le port en définissant la variable d’environnement `PORT` avant le lancement.

### Importer et consulter une archive

Depuis l’accueil, choisissez un fichier ZIP ou un dossier Instagram décompressé; sur ordinateur, vous pouvez aussi déposer les fichiers dans la zone d’import. Le contenu de l’archive est traité dans le navigateur : les fichiers JSON sont indexés pour la consultation et la recherche, tandis que les autres fichiers sont conservés pour l’affichage et le téléchargement des médias importés. Les archives ne sont pas téléversées au serveur local.

Après l’import, l’interface permet de rechercher dans les données, consulter des vues de statistiques, parcourir les conversations et contacts, afficher les médias, filtrer et épingler des fichiers, supprimer des fichiers et libérer l’espace occupé. L’index et les données importées sont conservés dans IndexedDB pour l’origine du site; l’interface affiche une progression de la préparation de cet index au démarrage.

### Profils publics dans la version web

La section **Autres utilisateurs** appelle l’API fournie par `.web/server.js`. Le serveur utilise les scripts et modules Python du projet principal pour récupérer des informations accessibles sur un profil, puis conserve le cache dans `model/users/`. Le cache des profils est partagé avec l’application de bureau lorsque les deux versions utilisent le même dossier de projet. Pour récupérer ou actualiser un profil, installez `instaloader` dans l’environnement Python utilisé par le serveur. Celui-ci cherche d’abord l’interpréteur indiqué par `PYTHON`, puis celui de `.venv`, puis `python` sous Windows ou `python3` sous macOS et Linux.

Le serveur écoute uniquement sur l’interface locale `127.0.0.1`. Cette API concerne les profils publics; elle ne reçoit pas les archives importées dans IndexedDB.

### Limites et données du navigateur

Le téléchargement automatisé des stories, contenus À la une, reels et publications repose sur les services Python/Playwright de l’application de bureau et n’est pas proposé dans l’interface web. La consultation des archives déjà importées, les statistiques, la recherche dans les JSON, les contacts, les conversations et les médias importés fonctionnent dans le navigateur.

Les archives web sont associées au navigateur et à l’adresse du site. Elles ne sont synchronisées ni avec Electron ni avec d’autres appareils. Effacer les données du site dans les paramètres du navigateur supprime également ces archives et leur index.

## Structure du projet

Le dépôt contient deux interfaces distinctes : l’application de bureau Electron, dont les fichiers sont principalement à la racine, et l’application web locale dans `.web/`. Elles partagent certains services et le cache de profils, mais le stockage des archives diffère : fichiers locaux pour Electron et IndexedDB pour le navigateur.

```text
.
├── assets/                           # Ressources visuelles et styles de l’application de bureau
│   ├── css/                          # Feuilles de style principales et styles par section
│   └── images/                       # Logos, icônes et images par défaut
├── controllers/                      # Logique applicative et coordination entre interface et modèles
│   ├── AppController.js              # Initialisation de la fenêtre Electron, IPC et services
│   ├── ModelController.js            # Opérations sur les données locales
│   ├── ModelViewController.js        # Événements et affichage de la vue des données
│   ├── DashboardViewController.js    # Chargement des statistiques du tableau de bord
│   ├── ImportViewController.js       # Import des archives et progression de copie
│   └── CleanupViewController.js      # Nettoyage des fichiers non JSON
├── models/                           # Accès aux fichiers, copie, conversion et dépendances externes
│   ├── ModelRepository.js            # Lecture, indexation et opérations sur les données locales
│   ├── CopyService.js                # Copie des fichiers importés avec progression/annulation
│   ├── ImageConversion.js            # Conversion et aperçu de certains formats d’image
│   ├── PythonRuntime.js              # Sélection de l’interpréteur Python
│   └── listNoUsername.json           # Comptes ayant demandé à préserver leur anonymat
├── model/                            # Données locales créées à l’exécution (ignorées par Git)
│   └── users/                        # Cache des profils publics récupérés
├── services/                         # Scripts Python appelés par l’application
│   ├── scraper.py                    # Récupération d’informations accessibles sur les profils
│   └── save--storiesig.py            # Automatisation du téléchargement via StoriesIG
├── views/                            # Documents et interface de l’application de bureau
│   ├── js/                           # Vues JavaScript (modèle, import, tableau de bord, nettoyage)
│   ├── pages/                        # Pages statistiques, contacts, messages et profils
│   ├── home.html                     # Document principal de l’application
│   └── DataView.html                 # Structure de la vue de navigation des fichiers
├── .web/                             # Application navigateur et serveur HTTP/API local
│   ├── assets/                       # Ressources CSS et images de la version web
│   ├── controllers/                  # Coordination de l’interface web
│   ├── models/                       # Import, indexation et stockage IndexedDB
│   ├── views/                        # Rendu et composants des écrans web
│   ├── index.html                    # Point d’entrée de l’interface web
│   └── server.js                     # Serveur local, fichiers statiques et API de profils
├── public/                           # Captures d’écran présentées dans ce README
│   ├── desktop.png                   # Aperçu de la version bureau
│   └── web.png                       # Aperçu de la version web
├── main.js                           # Point d’entrée du processus principal Electron
├── preload.js                        # Pont IPC limité exposé à l’interface via contextBridge
├── renderer.js                       # Création et démarrage des contrôleurs de vues
├── package.json                      # Métadonnées, scripts npm et configuration de compilation
├── package-lock.json                 # Versions verrouillées des dépendances npm
├── start.bat                         # Préparation des dépendances et démarrage sous Windows
├── start.sh                          # Préparation des dépendances et démarrage sous macOS/Linux
├── FAQ.md                            # Aide au dépannage
├── tests/                            # Tests de bureau et scénarios dans Electron
├── .github/workflows/desktop.yml     # Tests manuels sur les trois systèmes via GitHub Actions
├── license.md                        # Texte de licence
└── icon.ico                          # Icône utilisée pour l’application/son installateur
```

### Parcours de démarrage de l’application de bureau

1. `main.js` instancie `AppController`.
2. `AppController` prépare la fenêtre Electron, charge `views/home.html` et enregistre les gestionnaires IPC qui délèguent les opérations au dépôt et aux services.
3. `preload.js` expose une API restreinte sous `window.electronAPI`. La page n’appelle donc pas directement les modules Node.js du processus principal.
4. `renderer.js` instancie les contrôleurs et leurs vues, puis les démarre. Les contrôleurs réagissent aux actions de l’utilisateur et demandent les données via l’API du preload.
5. `ModelRepository.js` et les services effectuent les opérations sur le système de fichiers ou lancent les outils Python nécessaires.

### Rôle des couches

- **Contrôleurs (`controllers/`)** : reçoivent les événements de l’interface, appellent les opérations nécessaires et transmettent les résultats aux vues.
- **Modèles et services (`models/`, `services/`)** : encapsulent la lecture et l’écriture des fichiers, la copie, les conversions et les tâches externes Python/Playwright.
- **Vues (`views/`, `assets/`)** : décrivent les écrans et leur présentation. Les scripts de `views/js/` construisent et mettent à jour l’interface.
- **Interface web (`.web/`)** : application autonome pour navigateur. Les archives y sont traitées et conservées dans IndexedDB; `.web/server.js` sert l’interface et fournit l’API locale utilisée pour les profils.

### Détail des modules de bureau

#### Processus Electron et communication

- `main.js` est le point d’entrée déclaré par `package.json`; il démarre `AppController`.
- `controllers/AppController.js` crée la fenêtre principale (dimensions minimales, icône, thème sombre), charge `views/home.html`, désactive le menu natif et prépare les gestionnaires IPC. Il ouvre les liens HTTP(S) externes dans le navigateur système.
- `preload.js` expose `window.electronAPI` au rendu avec `contextBridge`. Son API couvre les demandes de lecture, recherche, import, suppression, téléchargement, sélection de dossiers et les événements de progression. L’interface ne reçoit pas directement `ipcRenderer`.
- `controllers/ModelController.js` associe les noms de méthodes IPC à `ModelRepository`, `CopyService` et aux boîtes de dialogue Electron. C’est la frontière entre les demandes de l’interface et les opérations privilégiées du processus principal.
- `renderer.js` instancie les contrôleurs d’interface (`ModelViewController`, `DashboardViewController`, `ImportViewController`, `CleanupViewController`) avec leurs classes de vue respectives, puis appelle leur méthode `start()`.

Les demandes ponctuelles utilisent généralement `invoke/handle` et renvoient une réponse. Les traitements longs, tels que la copie, le nettoyage et les téléchargements de médias, envoient également des événements de progression; le preload fournit des fonctions d’abonnement qui retournent une fonction de désabonnement.

#### Contrôleurs et vues de bureau

- `ModelViewController` actualise périodiquement la liste des fichiers JSON et la taille des fichiers non JSON, évite les chargements concurrents, ouvre un JSON choisi et recompose les messages d’une conversation lorsque plusieurs fichiers correspondent à la même discussion.
- `DashboardViewController` gère la recherche avec temporisation (pour éviter une requête à chaque frappe), affiche les résultats et actualise les statistiques quand la liste des fichiers change.
- `ImportViewController` relie la zone de glisser-déposer et le sélecteur de dossiers à `CopyService`, puis présente l’avancement, les collisions de noms et l’annulation.
- `CleanupViewController` demande confirmation avant de supprimer les fichiers non JSON, suit la progression, puis rafraîchit les vues concernées.
- `views/js/ModelView.js`, `DashboardView.js`, `ImportView.js` et `CleanupView.js` gèrent respectivement l’affichage du navigateur de fichiers, du tableau de bord, de la fenêtre d’import et du nettoyage. `dom.js` regroupe des aides de manipulation du DOM.
- `views/js/DataView.js` prend en charge la présentation et les interactions autour du contenu JSON sélectionné. `views/DataView.html` fournit son conteneur.
- `views/pages/` contient les écrans secondaires : `stats.html` pour les statistiques, `contacts.html` pour les contacts, `messages.html` pour les conversations et `crawler.html` pour la consultation des profils et médias. `page.js` porte leur logique partagée; `page.css` leurs styles.

Les ressources sont séparées par usage : `assets/images/` contient le logo et les images d’interface; `assets/css/style.css` et `cmds.css` portent les styles généraux, tandis que `modal.css`, `media.css` et `data-view.css` ciblent les fenêtres, médias et données. `assets/css/source/` contient les styles détaillés de navigation, tableau de bord, sections et ajustements des dialogues.

#### Données, import et analyses

`models/ModelRepository.js` reçoit le chemin racine des données à l’instanciation et centralise les opérations sur ce répertoire. Il parcourt les fichiers récursivement et retourne des chemins relatifs, tailles et dates de modification. Il gère notamment :

- l’indexation des JSON, le regroupement des fichiers `message_*.json` par conversation et la lecture/suppression d’un fichier;
- les paramètres locaux et l’état des fichiers épinglés;
- les statistiques du tableau de bord : relations mutuelles, conversations, messages envoyés et activités représentées dans les fichiers de l’archive;
- la comparaison abonnés/abonnements et la recherche textuelle dans les JSON;
- le cache des profils publics, les médias récupérés, leurs aperçus et leur téléchargement;
- l’inventaire et la suppression des fichiers non JSON.

Le dépôt ignore `config.json` et les JSON situés sous `users/` dans la liste des données d’archive. Il met certains résultats en cache en mémoire afin de ne pas refaire les mêmes calculs tant que les fichiers n’ont pas changé.

`models/CopyService.js` parcourt récursivement les sources choisies, conserve leur structure de dossiers sous le répertoire cible, vérifie les collisions et attend le choix de remplacement de l’utilisateur. Il émet les états de scan, copie, fin, erreur ou annulation. En cas d’annulation, il retire les fichiers copiés par l’opération et les dossiers créés qui sont devenus vides. Les fichiers HEIC sont convertis en PNG avec `models/ImageConversion.js`, qui invoque `ffmpeg`. `models/PythonRuntime.js` choisit l’interpréteur et transmet aux scripts le dossier de données de l’application.

#### Services externes

- `services/scraper.py` est appelé pour récupérer les informations disponibles sur un profil; les résultats sont conservés par le dépôt dans le cache local.
- `services/save--storiesig.py` automatise avec Playwright le parcours du service StoriesIG et le téléchargement des médias de profil. Playwright utilise Chromium, installé par les scripts de démarrage.
- `models/listNoUsername.json` recense les comptes ayant demandé à préserver leur anonymat. L’API web bloque les recherches sur ces comptes.

### Détail de l’application web

`.web/server.js` démarre un serveur HTTP Node.js sans framework. Il sert les fichiers statiques de `.web/` et fournit l’API locale utilisée pour les profils publics. Lorsqu’il détecte le dépôt de la racine, il le réutilise pour stocker le cache sous `model/users/`; la variable `PYTHON` peut être définie vers le Python de `.venv`.

Dans le navigateur, `.web/index.html` charge l’application, `.web/controllers/AppController.js` orchestre les interactions, `.web/views/AppView.js` construit les éléments d’interface et `.web/models/LocalDataModel.js` gère les données locales. Ce modèle ouvre la base IndexedDB `instagram-data-viewer-web`, sépare les métadonnées des contenus, et gère la migration de la version précédente de la base avec un état de progression. Les archives web ne sont donc pas écrites dans le dossier `model/`.

Dans la version web, `AppView.js` affiche les statistiques, les contacts, les messages et les profils directement dans `.web/index.html`. Les fichiers `.web/assets/css/web.css` et `.web/assets/css/source/media.css` définissent la présentation.

### Fichiers générés et configuration du dépôt

- `node_modules/` est créé par l’installation npm; `dist/` reçoit les paquets produits par `electron-builder`.
- `.venv/` est l’environnement Python local préparé par les scripts de démarrage. Il n’est pas requis pour les opérations de consultation JSON, mais les services Python en dépendent.
- `model/` contient les données de bureau et le cache. Gardez ce dossier privé.
- `package.json` décrit les scripts et dépendances Node/Electron, le point d’entrée, ainsi que les cibles d’installation Windows, macOS et Linux. `package-lock.json` fixe les versions résolues.
- `start.bat` et `start.sh` préparent Python, Instaloader, Playwright et Chromium, installent les dépendances npm si nécessaire, puis démarrent Electron. `FAQ.md` décrit les problèmes de lancement courants.
- `public/desktop.png` et `public/web.png` sont les captures du README. Consultez `license.md` pour les conditions de licence.

En mode développement, `model/` est à la racine du projet. Dans l’application installée, il est dans le dossier `userData` d’Electron, propre à chaque utilisateur. Le bouton dossier de la fenêtre ouvre l’emplacement actif. Les deux emplacements sont indépendants. Le cache des profils se trouve dans `model/users/`.

La compilation inclut le code de `models/` et place les scripts Python dans `resources/services/`, à l’extérieur de l’archive `app.asar`. Elle exclut les données de `model/` et l’environnement `.venv/`. Pour utiliser les profils dans la version installée, rendez Python et ses dépendances accessibles via `PYTHON`, une `.venv` dans `userData` ou le système.

## Stockage et confidentialité

Les archives importées dans l’application de bureau sont copiées dans le dossier local `model/`. Elles ne sont pas téléversées par l’application. Vous pouvez ouvrir ce dossier depuis l’application et supprimer les données de votre appareil.

Dans l’application web, les archives et leur index restent dans IndexedDB du navigateur pour l’adresse utilisée. Le serveur local ne reçoit pas ces archives. Les recherches et statistiques sur les archives importées se font dans le navigateur.

La recherche de profils publics et le service StoriesIG contactent Instagram ou le service tiers concerné via Internet. Les informations récupérées et les médias téléchargés sont conservés dans le dossier de données actif.

## Tester l’application de bureau

Sur Windows, macOS ou Linux avec une session graphique, lancez `npm test` après l’installation des dépendances npm. Sous Linux sans écran, utilisez `xvfb-run -a npm test` avec Xvfb installé.

Le test natif ouvre une fenêtre Electron sur le système courant, importe un JSON et une image, effectue une recherche et vérifie l’affichage du média. Il vérifie aussi que les en-têtes du tableau ne masquent aucun des deux messages de la conversation de test lorsque la zone d’affichage mesure 1 090 × 748 ou 750 × 660 pixels. Il utilise un profil temporaire et des données fictives. Des tests séparés simulent les trois plateformes pour vérifier les chemins, l’icône et la fermeture. Le test du cache Python utilise une réponse fictive et signale son omission si Python 3.10+ est indisponible.

Le fichier `.github/workflows/desktop.yml` prépare ces mêmes tests sur Windows, Linux et macOS. Son déclenchement est manuel.

## Compilation

Depuis la racine du projet, installez les dépendances si nécessaire, puis lancez la commande voulue :

```sh
npm ci
npm run build
```

Commandes ciblées par système :

```sh
npm run build:win
npm run build:mac
npm run build:linux
```

Pour demander une compilation pour les trois systèmes :

```sh
npx electron-builder --mac --win --linux
```

Le temps de compilation dépend de la machine et du système. Consultez la documentation d’[electron-builder](https://www.electron.build/).

## État du projet

Le logiciel est en phase de test. Une version stable est disponible, mais des imprévus peuvent survenir notamment sur les systèmes autres que Windows.

Suivez les nouveautés sur Instagram : [@noaribote](https://www.instagram.com/noaribote).

## Usage de l’intelligence artificielle

Ce logiciel a été conçu et pensé par un humain. Chacun de ses programmes a été créé de manière indépendante par l’auteur.

L’intelligence artificielle a toutefois constitué un atout majeur dans le développement de cette application. Elle a réutilisé l’ensemble des codes indépendants produits par l’auteur, ainsi que ses instructions, afin de concevoir le logiciel « Instagram Data Viewer » avec les technologies choisies par ce dernier.

## Auteur et licence

**RIBOTE--MORAL Noa** : [Portfolio](https://noaribote.fr) · [LinkedIn](https://www.linkedin.com/in/ribote-noa)

Le projet déclare la licence de **license.md** dans `package.json`. Consultez [license.md](license.md) pour les conditions de licence détaillées.

## Avertissement relatif à l'usage de l'IA

L’auteur a utilisé des outils d’intelligence artificielle générative comme aide au développement, notamment pour certaines tâches complexes ou répétitives. Il a examiné et vérifié les contenus générés avant leur intégration au projet et demeure responsable du code et des choix de conception.
