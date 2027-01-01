<div align="center">

# 🎉 PartyGames

**Douze jeux de soirée en français : un seul téléphone pour tous, ou chacun le sien.**

<img alt="React 19" src="https://img.shields.io/badge/React-19-20232a?style=for-the-badge&logo=react&logoColor=61dafb">
<img alt="TypeScript 7" src="https://img.shields.io/badge/TypeScript-7-3178c6?style=for-the-badge&logo=typescript&logoColor=white">
<img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-646cff?style=for-the-badge&logo=vite&logoColor=white">
<img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-0ea5e9?style=for-the-badge&logo=tailwindcss&logoColor=white">
<img alt="PeerJS WebRTC" src="https://img.shields.io/badge/PeerJS-WebRTC-f59e0b?style=for-the-badge&logo=webrtc&logoColor=white">
<img alt="PWA installable" src="https://img.shields.io/badge/PWA-installable-5a0fc8?style=for-the-badge&logo=pwa&logoColor=white">

<a href="https://s1moxi11.github.io/Partygames/"><img alt="▶ Jouer en ligne" src="https://img.shields.io/badge/▶_Jouer_en_ligne-ff5d9e?style=for-the-badge&logo=githubpages&logoColor=white" height="44"></a>

[s1moxi11.github.io/Partygames/](https://s1moxi11.github.io/Partygames/)

<a href="https://s1moxi11.github.io/Partygames/"><img src="assets/hero.webp" alt="Accueil de PartyGames sur ordinateur et sur téléphone" width="100%"></a>

[Présentation](#présentation) · [Fonctionnalités](#fonctionnalités-principales) · [Stack](#stack-technique) · [Installation](#installation--lancement)

</div>

## Présentation

PartyGames réunit douze jeux de soirée dans une application web qui s’installe sur l’écran d’accueil d’un iPhone ou d’un Android. Pas d’App Store, pas de compte, pas de serveur à gérer.

- 📱 **1 téléphone** : l’appareil passe de main en main, un écran « Passe le téléphone à… » protège chaque secret. Fonctionne sans Internet.
- 📡 **Multi-téléphones** : une personne ouvre un salon, les autres entrent avec un code à 4 lettres ou un QR code.

<p align="center"><img src="assets/parties.webp" alt="Bataille Navale, Undercover et La Bombe en pleine partie" width="100%"></p>

## Fonctionnalités principales

| Jeu | Modes | Joueurs | Durée | Contenu |
| --- | --- | --- | --- | --- |
| **Undercover** | 1 tel, multi-tel | 3 à 16 | 15 min | 312 paires de mots, 10 thèmes |
| **La Bombe** | 1 tel, multi-tel | 2 à 16 | 10 min | 136 catégories, 75 syllabes, 88 gages |
| **Le Faux Artiste** | 1 tel, multi-tel | 3 à 16 | 10 min | 236 sujets à dessiner, dont 68 « Hot 18+ » |
| **Time’s Up Express** | 1 tel, 2 à 4 équipes | 4 à 16 | 25 min | 375 cartes |
| **Qui pourrait…** | 1 tel, multi-tel | 3 à 16 | 15 min | 217 questions, de Soft à Trash |
| **Téléphone Dessiné** | 1 tel, multi-tel | 3 à 12 | 15 min | 132 phrases absurdes, 308 « Hot 18+ » |
| **Le Petit Bac** | 1 tel, multi-tel | 2 à 12 | 15 min | 94 catégories |
| **Loup-Garou Express** | 1 tel, multi-tel | 3 à 12 | 10 min | 6 rôles, une seule nuit |
| **Bataille Navale** | 1 tel, multi-tel | 2 à 8 | 10 min | Une mer commune, salves, radar, tempête |
| **Insight** | 1 tel, multi-tel | 2 à 12 | 15 min | 185 questions : Chill, Fun, Profond, Soirée |
| **Make It Meme** | 1 tel, multi-tel | 3 à 12 | 15 min | 300 vrais mèmes en photo, 94 thèmes |
| **Blanc-Manger Coco** | 1 tel, multi-tel | 3 à 12 | 25 min | 174 cartes bleues, 448 blanches |

- 🤳 **Un selfie par joueur**, qui reste dans le téléphone et ne part que vers ceux du salon.
- 🖼️ **Des souvenirs à partager** : Téléphone Dessiné, Bataille Navale, Insight et Make It Meme finissent par une image à garder.
- 🔄 **Reconnexion automatique** : même joueur, même rôle, mêmes points après une coupure.
- 🃏 **Pas de redite** : les cartes déjà vues sont mises de côté d’une soirée à l’autre.
- 🔞 **Ambiance « Hot 18+ »** facultative dans trois jeux, éteinte au départ.

## Stack technique

| Domaine | Outils |
| --- | --- |
| Interface | React 19, TypeScript, Tailwind CSS 4, Framer Motion |
| État | Zustand, `localStorage` |
| Multijoueur | PeerJS (WebRTC) : l’hôte fait autorité, chacun ne reçoit que sa propre vue |
| Hors ligne | `vite-plugin-pwa`, Workbox |
| Son | Web Audio, entièrement synthétisé |
| Qualité et mise en ligne | Vitest, Oxlint, GitHub Actions, GitHub Pages |

## Installation & Lancement

### Sur ton téléphone

**iPhone et iPad** : ouvre le lien dans **Safari**, touche **Partager**, puis **Sur l’écran d’accueil**.

**Android** : ouvre le lien dans **Chrome**, puis touche **Installer** sur l’accueil de PartyGames, ou le menu **⋮ > Ajouter à l’écran d’accueil**.

Ouvre l’application une première fois avec Internet. Le mode 1 téléphone marche ensuite partout, même en avion.

### En local

Il faut [Node.js](https://nodejs.org) 22.22 ou plus récent.

```bash
git clone https://github.com/S1moxi11/Partygames.git
cd Partygames
npm install
npm run dev
```

Le site s’ouvre sur <http://localhost:5173>. Vite affiche aussi une adresse « Network » pour essayer depuis un téléphone du même Wi-Fi ; sans HTTPS, la caméra y est désactivée.

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Vérification des types, puis build de production dans `dist/` |
| `npm run preview` | Sert le build sur <http://localhost:4173/Partygames/> |
| `npm test` | Tests des moteurs de jeu, du salon et des bases de données |
| `npm run lint` | Analyse statique |

## Pour aller plus loin

<details>
<summary><b>Règles des quatre derniers jeux arrivés</b></summary>

- **Bataille Navale.** Toutes les flottes se cachent sur la même grille, de 8 × 8 à 14 × 14. On tire chacun son tour ou en salve, tous ensemble. Coulé, tu passes spectateur et tu vois toute la mer. Sur un seul téléphone : duel, tournoi ou arène.
- **Insight.** Quatre épreuves pour vérifier que vous vous connaissez : retrouver qui a écrit quoi, deviner la réponse de quelqu’un, faire son portrait, désigner « qui d’entre nous ».
- **Make It Meme.** Tout le monde légende la même photo, un vrai mème connu, puis les mèmes défilent sans nom. Chacun note Génial, Bof ou Nul, sauf le sien. À la fin, podium et souvenir en image.
- **Blanc-Manger Coco.** Le Maître lit une phrase à trou, les autres la complètent avec une carte de leur main, et il couronne la plus drôle sans savoir de qui elle vient.

</details>

<details>
<summary><b>Selfies, souvenirs, écrans et ambiance 18+</b></summary>

**Un selfie par joueur**

À la création du profil, l’application ouvre la caméra avant pour tirer le portrait de chacun. Sans caméra, ou si quelqu’un préfère s’en passer, une photo importée ou un avatar font l’affaire.

Le portrait est réduit à 192 pixels de côté, 6 à 8 Ko. Il reste dans le téléphone et ne part que vers ceux du salon, une seule fois chacun. Les autres téléphones l’oublient en fermant l’application.

**Les souvenirs de fin de partie**

Quatre jeux se terminent par une image à garder ou à envoyer aux copains, en 1080 × 1080 ou 1080 × 1350 :

- **Téléphone Dessiné** : une chaîne entière, de la phrase de départ à la dernière description, ou les plus beaux dessins de la partie.
- **Bataille Navale** : la mer finale avec les flottes, les épaves et les impacts, puis le classement. En tournoi, c’est la mer de la finale.
- **Insight** : les révélations marquantes, qui a deviné qui, et les scores.
- **Make It Meme** : le mème encadré et signé, avec le podium de la soirée, ou le mème seul.

Le bouton ouvre la feuille de partage du téléphone. Là où elle n’existe pas, l’image se télécharge. Un appui long sur l’aperçu marche aussi, pratique dans les navigateurs intégrés aux messageries.

L’image se fabrique sur le téléphone qui la demande, à partir de ce que son écran a déjà le droit de montrer. Rien ne circule dans le salon, et la carte ne contient ni code, ni lien, ni date.

**Tous les écrans**

Tout se mesure dans une unité qui suit la taille de l’écran : les proportions restent les mêmes, du téléphone de 320 pixels de large à la tablette posée au milieu de la table. Un dessin, une grille ou un mème prend la place que lui laissent les boutons, jamais l’inverse. Écran couché, il passe à gauche et le reste s’empile à droite.

Sur iPhone, la page descend derrière la barre de Safari ou jusqu’au bord de l’écran, et les boutons restent au-dessus. Pour que ça tienne, rien n’est en `position: fixed` : Safari découpe ces éléments avant le bas de l’écran. En cas de doute, l’accueil affiche dans **Réglages** la version installée et les hauteurs annoncées par le téléphone.

**Ambiance « Hot 18+ »**

Téléphone Dessiné, Le Faux Artiste et Blanc-Manger Coco ont un paquet pour adultes, coquin ou d’humour noir, à activer dans les réglages de la partie. Il est éteint au départ. Dans Blanc-Manger Coco, les cartes qui parlent de famille, d’enfance ou d’animaux quittent le jeu dès qu’il est allumé.

</details>

<details>
<summary><b>Architecture, réseau et reconnexion</b></summary>

### Arborescence

```text
src/
├── core/      Contrat des moteurs, déroulé d'une partie, tirages, votes, texte
├── games/     Un dossier par jeu : engine.ts (règles pures), Settings.tsx, Screen.tsx,
│              et parfois souvenir.ts (récap pur) avec card.ts (son dessin)
├── data/      Bases de données JSON
├── net/       Salon, hôte, invité, protocole : la couche PeerJS
├── store/     État de l'application et sauvegarde dans localStorage
├── canvas/    Dessin au doigt, traits partagés en direct, relecture animée
├── ui/        Boutons, cartes secrètes, votes, minuteurs, confettis
├── pages/     Accueil, joueurs, réglages, salon, partie
└── lib/       Sons synthétisés, vibrations, portraits, cartes souvenirs, partage, installation
```

Un moteur de jeu est une suite de fonctions pures : `create`, `reduce`, `tick`, `view`. Il ignore tout de React et du réseau, et le même code tourne sur un seul téléphone ou chez l’hôte d’un salon. L’écran ne reçoit que la `view` de son joueur, où les secrets des autres ont déjà été retirés.

### Le multi-téléphones avec PeerJS

```mermaid
sequenceDiagram
    participant I as Invité
    participant S as Serveur PeerJS
    participant H as Hôte (moteur du jeu)
    H->>S: ouvre le salon « ABCD »
    I->>S: cherche le salon « ABCD »
    S-->>I: mise en relation
    I->>H: connexion directe (WebRTC)
    I->>H: action numérotée
    H-->>I: accusé de réception
    H-->>I: ce qui a changé dans sa vue
```

- **L’hôte fait autorité.** Le téléphone qui ouvre le salon fait tourner la partie, valide les actions et envoie à chacun sa propre vue. Un invité qui fouille dans son navigateur n’y trouve aucun secret des autres.
- **Aucun serveur à configurer.** Le serveur public de PeerJS présente les téléphones l’un à l’autre. Les données de jeu passent ensuite directement entre eux, ou par un relais si le réseau bloque le direct.
- **Peu de données.** Après un premier état complet, seules les différences circulent. Les traits de dessin en cours passent par un canal éphémère. Un mème voyage sous forme de texte : la photo est déjà dans chaque téléphone.
- **Des photos à part.** Le salon ne transporte que l’empreinte de chaque portrait. Un téléphone réclame ceux qui lui manquent, une seule fois.
- **Même chrono pour tous.** Chaque invité mesure son décalage avec l’horloge de l’hôte.

### Coupures et reconnexion

Chaque téléphone garde un identifiant de session dans `localStorage`, et chaque invité envoie un battement de cœur toutes les 2,5 secondes.

| Situation | Ce qui se passe |
| --- | --- |
| iPhone verrouillé quelques secondes | Reconnexion dès le réveil : même joueur, même rôle, mêmes points |
| Page rechargée ou application fermée | L’accueil propose de revenir dans le salon pendant 6 heures |
| Action envoyée pendant une coupure | Gardée, renvoyée au retour, comptée une seule fois |
| Joueur absent plus de 20 secondes | La partie avance sans l’attendre, il reprend sa place en revenant |
| Hôte rechargé ou verrouillé | La partie est restaurée avec le même code, les invités se rebranchent seuls |
| Serveur PeerJS en panne | La partie en cours continue, seules les nouvelles entrées attendent |
| Arrivée en pleine partie | La personne regarde, puis joue à la manche suivante |

La partie vit sur le téléphone de l’hôte : s’il quitte l’application, tout le monde l’attend. L’écran reste allumé tant que le salon est ouvert.

### Si deux téléphones ne se trouvent pas

Certains Wi-Fi d’hôtel, d’école ou d’entreprise empêchent les appareils de se parler. Passe en données mobiles, ou partage la connexion d’un téléphone.

Pour utiliser ton propre serveur de mise en relation, copie `.env.example` en `.env.local` et renseigne son adresse.

</details>

<details>
<summary><b>Ajouter du contenu</b></summary>

Les mots, questions et cartes sont dans `src/data/*.json`. Complète les listes, puis lance `npm test` : les tests signalent les doublons et les entrées mal formées.

Trois bases rangent leurs textes dans un champ `ambiance` :

| Fichier | Valeurs |
| --- | --- |
| `telephone-dessine.json` | `fun`, `hot` |
| `blanc-manger.json` | `fun`, `hot`, `sage` (écarté dès que le 18+ est actif) |
| `insight.json` | `chill`, `fun`, `profond`, `soiree` |

Dans `blanc-manger.json`, un trou s’écrit `___` et une carte blanche commence par son article, en minuscules. L’application fait les accords : « de » suivi de « le silence » devient « du silence ».

Les images de Make It Meme sont de vrais mèmes, dans `src/games/meme/photos/`. Pour en ajouter un :

1. Dépose la photo dans ce dossier, sous un nom court (`mon-meme.webp`, `.jpg` ou `.png`).
2. Ajoute sa fiche dans `src/games/meme/templates.ts` : son format, et les zones où l’on écrit.
3. Note d’où elle vient dans `photos/SOURCES.md`.

Ces photos appartiennent à leurs auteurs : `SOURCES.md` dit d’où vient chacune, et comment en retirer une.

Les textes français utilisent des espaces insécables avant `:`, `;`, `?` et `!`, pour qu’un signe ne se retrouve jamais seul en début de ligne.

### Ajouter un souvenir à un autre jeu

1. Écris dans `souvenir.ts` une fonction pure qui transforme la `view` finale en récap, et qui renvoie `null` avant la fin. C’est elle que les tests vérifient.
2. Empile dans `card.ts` les blocs de `src/lib/cardBlocks.ts` (titre, vainqueurs, classement, phrase) ou les tiens. `src/lib/exportCard.ts` s’occupe du fond, des portraits, de la mise à l’échelle et du fichier.
3. Dans l’écran de fin, ouvre `SaveSheet` avec `cardVersion(maCarte)`.

</details>

<details>
<summary><b>Mettre en ligne avec GitHub Pages</b></summary>

1. Dans le dépôt, ouvre **Settings > Pages**. Sous « Build and deployment », choisis **Source : GitHub Actions**.
2. Pousse sur la branche `main`. Le workflow [`deploy.yml`](.github/workflows/deploy.yml) lance le lint, les tests et le build, puis met le site en ligne.
3. L’adresse apparaît dans **Settings > Pages** et dans l’onglet **Actions**.

Chaque `git push` sur `main` met ensuite le site à jour. Pour redéployer sans rien changer : **Actions > Déploiement GitHub Pages > Run workflow**.

Le chemin du site (`/Partygames/`) est lu dans la configuration de Pages : un dépôt renommé ou un domaine personnalisé fonctionnent sans modifier le code. Les adresses utilisent un `#` (`HashRouter`), donc aucune page ne tombe en 404.

Quand une nouvelle version est en ligne, l’application déjà installée propose de se mettre à jour depuis l’accueil, jamais pendant une partie.

</details>
