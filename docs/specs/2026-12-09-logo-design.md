# Logo de Coloc (issue #38) : design

## Intention

Remplacer le carré « CO » provisoire par un vrai logo, utilisé surtout comme **favicon** et comme **icône de l'appli sur téléphone** (PWA, #43). Aujourd'hui, `__root.tsx` déclare `/favicon.ico` mais le fichier n'existe pas (pas de dossier `public/`) : l'onglet affiche l'icône par défaut.

## Choix retenus

- **Forme : monogramme « co »** en minuscules, Bricolage Grotesque ExtraBold (la police d'affichage du site), suivi d'un point rond, dans un carré.
- **Variante n° 1, par défaut** : fond encre `--ink` `oklch(0.223 0.021 261)`, lettres blanches, point bleu `--joya` `oklch(0.516 0.221 264)`.
- **Variante n° 2, pour le mode sombre** : fond blanc, lettres encre, point bleu `--joya`.
- Pistes écartées : maison aux 4 fenêtres, maison en 4 quartiers, « C » sous un toit, et les autres jeux de couleurs (bleu, dégradé, ambre, vert d'eau, quatre points).

## Approches envisagées

1. **SVG source + script de génération, fichiers committés** : _retenue_. Un SVG par variante, avec les lettres converties en tracés. Un script npm produit les PNG et le `.ico`, et le résultat est committé dans `public/`. Ce script n'est relancé que si le logo change.
2. Génération à chaque build (plugin Vite PWA) : _écartée_. Elle ajoute une dépendance et du temps de build (CI, image Docker) pour des fichiers qui ne changent presque jamais.

## Périmètre

**Dans #38 :**

- Les sources `logo.svg` (n° 1) et `logo-dark.svg` (n° 2), avec les lettres en tracés : aucune police n'est nécessaire pour les afficher.
- `public/favicon.svg` : la variante n° 1, qui passe à la n° 2 via `@media (prefers-color-scheme: dark)` dans le SVG. Le n° 2 sert donc dès maintenant dans les onglets sombres.
- `public/favicon.ico` (16, 32 et 48 px, variante n° 1) pour les navigateurs qui ne gèrent pas le favicon SVG.
- Les deux favicons ont des coins légèrement arrondis (rayon de 20 % du côté, coins transparents), puisque rien ne les arrondit dans un onglet. Les icônes d'appli gardent des coins carrés : l'OS les arrondit.
- `public/apple-touch-icon.png` (180 px, carré plein, sans transparence : iOS arrondit lui-même les coins).
- `public/icon-192.png`, `public/icon-512.png` et `public/icon-maskable-512.png` (logo réduit dans la zone de sécurité centrale de 80 %, fond encre jusqu'aux bords).
- Un script npm (par ex. `npm run icons`) qui génère ces fichiers à partir des SVG.
- `__root.tsx` : liens `icon` (SVG), `icon` (ICO, repli) et `apple-touch-icon`.
- En-tête : le carré « CO » est remplacé par un composant `Logo` (une `<img>` qui pointe vers le SVG source, prop de variante `default` | `dark`, pour ne garder qu'une seule copie du tracé).

**Hors périmètre :**

- Manifeste, service worker, `theme-color` et `lang="fr"` : c'est #43, qui référencera les icônes produites ici.
- Le mode sombre du site lui-même. Le composant `Logo` est prêt à basculer sur la variante n° 2 le moment venu.
- L'image de partage `og:image`.

## Contraintes

- Rester lisible en 16 px.
- Aucune police chargée dans les icônes : les lettres sont des tracés.
- `server.mjs` sert déjà `.svg`, `.png` et `.ico` depuis `dist/client`. Il faut vérifier que `public/` y est bien copié au build.

## Laissé au builder (mes choix, à corriger si besoin)

- **Conversion des lettres en tracés** : faite une seule fois pendant l'implémentation (à partir du fichier de police Bricolage Grotesque). Seul le tracé obtenu est committé.
- **Outil de génération** : `sharp` en devDependency pour produire les PNG. Le `.ico` est assemblé par le script lui-même (un conteneur ICO qui embarque des PNG), sans dépendance de plus.
- **Emplacement des sources** : `assets/logo/` à la racine du dépôt, hors de `public/`, pour ne pas servir les sources.
- **Réglages fins** : l'espacement, la position et la taille du point sont ajustés à l'œil, en 16 px et en 512 px, en partant de l'esquisse validée.
