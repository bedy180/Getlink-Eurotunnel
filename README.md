# Traversée sous la Manche · Channel Crossing

Défi Getlink / Eurotunnel — Nuit de l'Info 2026.

- **Site en ligne :** https://getlink-eurotunnel-eight.vercel.app
- **Dépôt GitHub :** https://github.com/bedy180/Getlink-Eurotunnel

Un compagnon de voyage pour les 35 minutes de traversée en LeShuttle, de Coquelles à Folkestone. La traversée se vit en 3D au fil du défilement (ou en lecture auto, ou calée sur le vrai trajet), avec des jeux pour toute la famille. Tout fonctionne sans réseau, puisque c'est justement là que le réseau disparaît.

## Lien avec le sujet principal

Notre équipe a traité le **Sujet 1 « Musée 2026 »** avec **[Musée 2046](https://musee-2046.vercel.app)** ([dépôt](https://github.com/kabermedhasni/musee-2046)), un musée des réussites de l'Humanité.

- **Le musée expose le tunnel.** Dans la frise « Vingt ans de réussites », la carte **2022** raconte une vraie réussite du tunnel : depuis mai 2022, l'interconnexion ElecLink, un câble de 1 000 MW posé dans le tunnel, relie les réseaux électriques britannique et français. Son lien « Traverser le tunnel » ouvre ce compagnon, dans la langue de la visite (`?lang=fr|en`).
- **Le compagnon renvoie au musée.** À l'arrivée à Folkestone, un encart « Au Musée 2046 » ramène au musée (et dit « disponible au retour du réseau » hors ligne).
- **Le même mode dégradé des deux côtés.** Ce défi a aussi été appliqué au projet principal : le musée se visite hors ligne (service worker), détecte les mêmes trois états réseau, Lune, sa guide, répond avec les archives du musée sans réseau, et un souhait écrit hors ligne est gardé puis allumé au retour du réseau. Détails dans le README du musée.

Les deux sites restent deux applications indépendantes (versions de Next.js et moteurs 3D différents), reliées par leur contenu et par la même façon de tenir quand le réseau tombe.

## Ergonomie

- **Une seule action pour commencer.** Faire défiler, appuyer sur « Lecture auto », ou « Suivre ma traversée » pour caler l'app sur le temps réel du trajet (minuteur de 35 min, conservé même si on recharge la page).
- **La traversée réagit à ses propres événements**, chacun annoncé par un message court :
  - entrée dans le tunnel → passage en thème sombre ;
  - sortie du tunnel → retour en clair ;
  - passage de la frontière → l'interface bascule en anglais (contrôle UK), et en français dans l'autre sens ;
  - vibrations / remous → la scène tremble (sauf en mouvements réduits) ;
  - pause famille → les jeux sont proposés.
  Un panneau « Événements » permet de déclencher chaque événement et de simuler l'état du réseau pour la démo.
- **Pause en famille, 4 activités hors ligne :** quiz sur le tunnel, memory, défi de mots FR ↔ EN, et chasse aux repères cachés dans la scène 3D. Les scores restent sur l'appareil.
- **Bilingue FR / EN** partout (interface, jeux, récits historiques), avec un bouton de langue toujours visible.
- Installable comme application (PWA, manifeste et icônes).

## Accessibilité

- Option **mouvements réduits**, activée d'office si le système le demande (`prefers-reduced-motion`) : défilement natif, pas de secousses.
- Messages d'état et notifications annoncés aux lecteurs d'écran (`role="status"`, `aria-live`).
- Boutons à l'état explicite (`aria-pressed`), cibles tactiles d'au moins 44 px, focus clavier visible.
- Attribut `lang` du document mis à jour à chaque changement de langue.
- Sans WebGL, la scène 3D est remplacée par un fond simple et tout le contenu reste lisible.

## Mode dégradé et hors connexion

- **Service worker** (`public/sw.js`) : à la première visite en ligne, il met en cache la page, tous les scripts, les icônes et les images. Les visites suivantes s'ouvrent depuis le cache, puis se mettent à jour en arrière-plan.
- **Trois états réseau, détectés pour de vrai :** `navigator.onLine` ne suffit pas (un téléphone sans signal dans le tunnel se croit souvent « en ligne »). L'app interroge donc le serveur toutes les 10 s : pas de réponse → **Hors ligne**, réponse lente (> 2,5 s) → **Réseau faible**.
- **Messages clairs pour chaque état**, par exemple : *« Hors ligne. Tout continue : le trajet, les jeux et vos scores sont enregistrés sur cet appareil. »* Un voyant permanent dans la barre du haut affiche l'état (En ligne, Réseau faible, Hors ligne), et l'écran d'arrivée indique si l'app est « Prête hors ligne » ou s'il faut l'ouvrir une fois en ligne.
- **Rien ne dépend du réseau :** contenus, quiz et récits sont livrés avec l'app ; minuteur, langue, préférences et scores sont dans `localStorage` (et l'app continue en mémoire si le stockage est bloqué). Les liens externes sont signalés « disponible au retour du réseau » quand on est hors ligne.

## Lancer en local

```bash
npm install
npm run dev        # développement (service worker désactivé)
npm run build && npm start   # production, pour tester le hors ligne
```

Après un test en production, le service worker reste installé sur cette adresse : avant de revenir à `npm run dev` sur le même port, videz les données du site (DevTools → Application → Clear site data), sinon le navigateur sert l'ancienne version en cache.

Stack : Next.js 14, React 18, Three.js (react-three-fiber), GSAP + Lenis, Tailwind CSS.
