# PartyGames

Huit jeux de soirée en français, dans une application web à installer sur l’écran d’accueil d’un iPhone ou d’un Android. Sans App Store, sans compte, sans serveur à gérer.

**Jouer : <https://s1moxi11.github.io/Partygames/>** (en ligne dès le premier déploiement, voir plus bas)

- **1 téléphone** : l’appareil passe de main en main. Un écran « Passe le téléphone à… » protège chaque secret. Fonctionne sans Internet.
- **Multi-téléphones** : une personne ouvre un salon, les autres entrent avec un code à 4 lettres ou un QR code. Un pseudo suffit.

## Les jeux

| Jeu | Modes | Joueurs | Durée | Contenu |
| --- | --- | --- | --- | --- |
| **Undercover** | 1 tel, multi-tel | 3 à 16 | 15 min | 312 paires de mots, 10 thèmes |
| **La Bombe** | 1 tel, multi-tel | 2 à 16 | 10 min | 136 catégories, 75 syllabes, 88 gages |
| **Le Faux Artiste** | 1 tel, multi-tel | 3 à 16 | 10 min | 168 sujets à dessiner |
| **Time’s Up Express** | 1 tel, 2 à 4 équipes | 4 à 16 | 25 min | 375 cartes |
| **Qui pourrait…** | 1 tel, multi-tel | 3 à 16 | 15 min | 217 questions, de Soft à Trash |
| **Téléphone Dessiné** | 1 tel, multi-tel | 3 à 12 | 15 min | 132 phrases absurdes |
| **Le Petit Bac** | 1 tel, multi-tel | 2 à 12 | 15 min | 94 catégories |
| **Loup-Garou Express** | 1 tel, multi-tel | 3 à 12 | 10 min | 6 rôles, une seule nuit |

Les cartes déjà vues sont mises de côté d’une soirée à l’autre, jusqu’à ce que le paquet soit épuisé.

## Lancer en local

Il faut [Node.js](https://nodejs.org) 22 ou plus récent.

```bash
npm install && npm run dev
```

Ouvre ensuite <http://localhost:5173>. Vite affiche aussi une adresse « Network » pour essayer depuis un téléphone relié au même Wi-Fi. Sur cette adresse sans HTTPS, les navigateurs désactivent la caméra : entre dans le salon avec le code.

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Vérification des types, puis build de production dans `dist/` |
| `npm run preview` | Sert le build sur <http://localhost:4173/Partygames/> |
| `npm test` | Tests des moteurs de jeu, du salon et des bases de données |
| `npm run lint` | Analyse statique |

## Mettre en ligne avec GitHub Pages

1. Dans le dépôt, ouvre **Settings > Pages**. Sous « Build and deployment », choisis **Source : GitHub Actions**.
2. Pousse sur la branche `main`. Le workflow [`deploy.yml`](.github/workflows/deploy.yml) lance le lint, les tests et le build, puis met le site en ligne.
3. L’adresse apparaît dans **Settings > Pages** et dans l’onglet **Actions**.

Chaque `git push` sur `main` met ensuite le site à jour. Pour redéployer sans rien changer : **Actions > Déploiement GitHub Pages > Run workflow**.

Le chemin du site (`/Partygames/`) est lu dans la configuration de Pages : un dépôt renommé ou un domaine personnalisé fonctionnent sans modifier le code. Les adresses utilisent un `#` (`HashRouter`), donc aucune page ne tombe en 404.

Quand une nouvelle version est en ligne, l’application déjà installée propose de se mettre à jour depuis l’accueil, jamais pendant une partie.

## Installer sur le téléphone

**iPhone et iPad** : ouvre le lien dans **Safari**, touche **Partager**, puis **Sur l’écran d’accueil**.

**Android** : ouvre le lien dans **Chrome**, puis touche **Installer** sur l’accueil de PartyGames, ou le menu **⋮ > Ajouter à l’écran d’accueil**.

Ouvre l’application une première fois avec Internet. Le mode 1 téléphone marche ensuite partout, même en avion.

## Comment ça marche

### Arborescence

```text
src/
├── core/      Contrat des moteurs, déroulé d'une partie, tirages, votes, texte
├── games/     Un dossier par jeu : engine.ts (règles pures), Settings.tsx, Screen.tsx
├── data/      Bases de données JSON
├── net/       Salon, hôte, invité, protocole : la couche PeerJS
├── store/     État de l'application et sauvegarde dans localStorage
├── canvas/    Dessin au doigt, traits partagés en direct, relecture animée
├── ui/        Boutons, cartes secrètes, votes, minuteurs, confettis
├── pages/     Accueil, joueurs, réglages, salon, partie
└── lib/       Sons synthétisés, vibrations, partage, installation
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
- **Peu de données.** Après un premier état complet, seules les différences circulent. Les traits de dessin en cours passent par un canal éphémère.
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

## Ajouter du contenu

Les mots, questions et cartes sont dans `src/data/*.json`. Complète les listes, puis lance `npm test` : les tests signalent les doublons et les entrées mal formées.

Les textes français utilisent des espaces insécables avant `:`, `;`, `?` et `!`, pour qu’un signe ne se retrouve jamais seul en début de ligne.

## Technologies

React 19, TypeScript, Vite, Tailwind CSS 4, PeerJS, Framer Motion et Zustand. Les sons sont synthétisés avec Web Audio, et les polices sont embarquées : l’application ne charge rien depuis un autre site.
