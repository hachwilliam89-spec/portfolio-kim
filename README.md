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
| Statistiques | Vercel Web Analytics, sans cookie, à activer dans le tableau de bord Vercel |

## Choix de conception

- **Paysage à l'encre en SVG** (`features/landscape/InkLandscape.tsx`) : le dessin est statique, seules des couches entières
  sont animées en CSS (bambous, nuages, brume, oiseaux, étoiles, feuilles qui tombent). Les animations se mettent
  en pause quand le hero sort de l'écran ou que l'onglet est masqué.
- **Thème clair / sombre** sans flash : un script pose la classe `.dark` avant l'hydratation, et l'état React s'y abonne
  (`useSyncExternalStore`). Changer de thème déclenche un lever / coucher animé du soleil et de la lune.
- **Bilingue FR / EN** : adresses françaises historiques et variantes sous `/en`. Les fiches sont générées dans les deux langues. Le passage de Sumi reprend la langue mémorisée et permet de la changer sans quitter une partie.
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
npm run budget   # Seuils gzip du HTML et du JS sur le build
npx playwright install chromium firefox webkit
npm run test:e2e # Démarre le build sur 127.0.0.1:3167
```

Le formulaire de contact a besoin de deux variables d'environnement (dans `.env.local`) :

```bash
MAILJET_API_KEY=...
MAILJET_SECRET_KEY=...
```

## Structure

```
app/                        routes FR et EN, métadonnées, API contact et projets, styles globaux
components/layout/          navigation, pied de page et fournisseurs de contexte
components/ui/              composants partagés, titres, sceaux et traits de pinceau
features/home/              Hero, À propos et Contact
features/projects/          grille, galerie, fiche, modal/ et data/
features/landscape/         bambous, branches, oiseaux, tigre et panda roux
features/pip/               compagnon, trésors, animation/ et movement/
features/batman/            visites du chat, dialogues et sprites
features/torii/             passage secret et transitions aller-retour
features/sumi/              scène 404, progression et jeux du tanuki dans games/
features/dragon/            dragon du ciel, gardien de la 404 et jeu dans game/
lib/ink/                    pinceau, lavis et fonctions de dessin partagées
lib/                        langues, son, préférences, événements et SEO
tests/                      scénarios node:test
scripts/                    génération des sprites et mesure du JavaScript
cv/                         sources HTML/CSS des CV
public/                     images, sprites, PDF et pistes audio
```

Les deux layouts racines utilisent [SiteDocument](app/SiteDocument.tsx). Les composants serveur [Home](app/Home.tsx) et [ProjectPage](app/ProjectPage.tsx) partagent le contenu des deux langues. Next utilise l’option expérimentale `globalNotFound` pour servir la même 404 avec ces deux layouts.

## Repères pour modifier le site

- **Pip** assemble les gestes dans [PipCompanion](features/pip/PipCompanion.tsx). Les [transitions](features/pip/animation/transitions.ts) donnent la priorité à l’arrivée du paifang, au déplacement, puis au geste temporaire. [Les séquences](features/pip/animation/usePipSequence.ts) annulent les gestes différés quand Pip repart.
- **Sumi** reste sur la [page 404](app/global-not-found.tsx). [Le registre des défis](features/sumi/progress.ts) définit les sceaux, le type de score, les fragments et les quatre défis nécessaires à l’amitié. [Le stockage](features/sumi/storage.ts) garde la progression en mémoire si l’écriture échoue et réessaie à la victoire suivante.
- **Dragon** charge son moteur à l’ouverture du jeu. [La simulation](features/dragon/game/simulation.ts) calcule la trajectoire, les crêtes et les collisions sans Canvas. [Le moteur](features/dragon/game/celestial-dragon.ts) coordonne les commandes, les images et le rendu.
- **Projets** conserve les URL directes des fiches. Le [catalogue](features/projects/data/catalog.ts) alimente les cartes, les fiches et le sitemap. La grille charge [la modale](features/projects/modal/ProjectModal.tsx) à la première ouverture. La carte et la modale partagent les mêmes icônes. Les images d’aperçu des réseaux sociaux (`public/partage/`) sont générées par [partage-projets](scripts/partage-projets.mjs), à relancer après l’ajout d’un projet.

## Vérifications

`npm test` exécute les scénarios sans navigateur. La [CI](.github/workflows/ci.yml) lance les contrôles et le build sur les demandes de fusion et les envois vers `main`.

Après un build, `node scripts/measure-bundles.mjs` mesure séparément le HTML et la taille gzip des scripts référencés dans le HTML de l’accueil, de Trame et de la 404. Pour comparer deux révisions, conserver la même version de Node, les mêmes dépendances et le même moteur de build. Les chargements différés et le cache du navigateur peuvent modifier le volume réellement transféré.

Voir [AGENTS.md](AGENTS.md) pour les conventions et les parcours à vérifier manuellement.

### Vérifier les parcours et les images

Les tests Playwright couvrent la navigation au clavier, le partage, le chargement des fiches, Pip et les cinq défis du passage. Ils coupent le son dans chaque contexte de test. Les trois moteurs contrôlent le défilement et le pied de page. Chromium compare aussi les captures de la carte Trame en clair et sombre, à 390 et 1440 px. Après un changement graphique intentionnel, examiner les écarts dans `test-results/`, puis actualiser les références concernées avec `npm run test:e2e -- --project=chromium --update-snapshots=changed`. Relire les images avant de les versionner.

## Contact

William Kim HACH · [wkhach.dev](https://wkhach.dev) · [LinkedIn](https://www.linkedin.com/in/william-hach-31117b407/) · hach.william89@outlook.fr
