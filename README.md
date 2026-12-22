# wkhach.dev — Portfolio de William Kim HACH

Portfolio de développeur full-stack web et mobile, en ligne sur **[wkhach.dev](https://wkhach.dev)**.
Mon **stage de fin d’études est prévu à l’ENSISA**, à Mulhouse, à partir du 4 janvier 2027.

![Aperçu du portfolio](public/og-image-encre.png)

## Ce que présente le site

- **Projets** : trois projets mis en avant (Trame, Équilibre, War Seasons), puis les autres réalisations.
  Chaque fiche suit le même fil : besoin, mon rôle, résultat, difficulté résolue, puis les détails techniques.
- **À propos** : mon parcours (reconversion après 4 ans et demi en logistique) et mes compétences.
- **Contact** : formulaire relié à Mailjet, adresse email copiable en un clic.
- **CV** français et anglais téléchargeables, générés à partir de sources versionnées dans [`cv/`](cv/README.md).

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styles | Tailwind CSS 4, design tokens (encre, papier washi, vermillon, or) |
| Animations | Framer Motion, CSS, SVG, sprites, Canvas 2D et WebGL |
| Typographie | Playfair Display, Cormorant Garamond, Inter et Source Sans 3 via `next/font` |
| Email | Mailjet (route API `app/api/contact`) |
| Hébergement | Vercel |

## Choix de conception

- **Paysage à l'encre en SVG** (`components/InkLandscape.tsx`) : le dessin est statique, seules des couches entières
  sont animées en CSS (bambous, nuages, brume, oiseaux, étoiles, feuilles qui tombent). Les animations se mettent
  en pause quand le hero sort de l'écran ou que l'onglet est masqué.
- **Thème clair / sombre** sans flash : un script pose la classe `.dark` avant l'hydratation, et l'état React s'y abonne
  (`useSyncExternalStore`). Changer de thème déclenche un lever / coucher animé du soleil et de la lune.
- **Bilingue FR / EN** : dictionnaires typés dans `lib/i18n`, préférence mémorisée.
- **Accessibilité** : le réglage « réduire les animations » du système est respecté partout (Framer Motion, CSS,
  défilement), contrastes vérifiés en mode sombre, libellés ARIA traduits.
- **SEO** : métadonnées Open Graph, sitemap et robots générés par Next.js.

## Lancer le projet

Utiliser Node 24 ou supérieur et npm. Le build télécharge les polices Google utilisées par `next/font`.

```bash
npm ci
npm run dev      # http://localhost:3002
npm run check    # TypeScript strict, ESLint et tests Node
npm run build
```

Le formulaire de contact a besoin de deux variables d'environnement (dans `.env.local`) :

```bash
MAILJET_API_KEY=...
MAILJET_SECRET_KEY=...
```

## Structure

```
app/            pages, layout, métadonnées, route API contact, sitemap, robots
components/     sections (Hero, Projects, About, Contact), paysage SVG, lanternes, fiches projet
features/pip/       poses, transitions, regard, déplacements et séquences de Pip
features/sumi/      passage de la 404, défis et règles de progression
features/dragon/    simulation, paysage et effets du Dragon céleste
features/projects/  icônes des technologies et animations de la modale
lib/                textes FR/EN, son, stockage de Sumi et événements de scène
tests/              scénarios node:test sur les transitions, la progression et le vol
cv/             sources HTML/CSS des CV (voir cv/README.md)
public/         images des projets, CV en PDF, sprites et pistes audio, icônes
```

## Repères pour modifier le site

- **Pip** assemble les gestes dans [PipCompanion](components/PipCompanion.tsx). Les [transitions](features/pip/transitions.ts) donnent la priorité à l’arrivée du torii, au déplacement, puis au geste temporaire. [Les séquences](features/pip/usePipSequence.ts) annulent les gestes différés quand Pip repart.
- **Sumi** reste sur la [page 404](app/not-found.tsx). [Le registre des défis](features/sumi/progress.ts) définit les sceaux, le type de score, les fragments et les quatre défis nécessaires à l’amitié. [Le stockage](lib/sumi.ts) garde la progression en mémoire si l’écriture échoue et réessaie à la victoire suivante.
- **Dragon** charge son moteur à l’ouverture du jeu. [La simulation](features/dragon/simulation.ts) calcule la trajectoire, les crêtes et les collisions sans Canvas. [Le moteur](components/celestial-dragon.ts) coordonne les commandes, les images et le rendu.
- **Projets** conserve les URL directes des fiches. La grille charge [la modale](components/ProjectModal.tsx) à la première ouverture. La carte et la modale partagent les mêmes icônes.

## Vérifications

`npm test` exécute les scénarios sans navigateur. La [CI](.github/workflows/ci.yml) lance les contrôles et le build sur les demandes de fusion et les envois vers `main`.

Après un build, `node scripts/measure-bundles.mjs` additionne la taille gzip des scripts référencés dans le HTML de l’accueil, de Trame et de la 404. Pour comparer deux révisions, conserver la même version de Node, les mêmes dépendances et le même moteur de build. Les chargements différés et le cache du navigateur peuvent modifier le volume réellement transféré.

Voir [AGENTS.md](AGENTS.md) pour les conventions et les parcours à vérifier manuellement.

## Contact

William Kim HACH · [wkhach.dev](https://wkhach.dev) · [LinkedIn](https://www.linkedin.com/in/william-hach-31117b407/) · hach.william89@outlook.fr
