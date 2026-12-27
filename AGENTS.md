# AGENTS.md — Portfolio de William Kim HACH

Règles communes aux agents et aux humains qui modifient [wkhach.dev](https://www.wkhach.dev). Le [README](README.md) présente le projet ; ce fichier dit comment y travailler.

## Le projet en bref

Le visiteur doit pouvoir découvrir les projets, ouvrir le CV et prendre contact facilement. Le paysage à l’encre, Pip, Sumi et les jeux font partie de l’identité du site : ils accompagnent ces parcours sans jamais les gêner, au clavier, sur téléphone et avec les animations réduites.

Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4 et CSS. Hébergement sur Vercel.

À lire selon la tâche :

- `cv/README.md` : modifier et régénérer les CV ;
- `docs/referencement.md` : Search Console et contrôles après déploiement. En cas d’écart avec le code, le code fait foi.

## Commandes

Prérequis : Node 24 ou supérieur et npm, avec le `package-lock.json` versionné.

```bash
npm ci               # installe les dépendances
npm run dev          # http://localhost:3002
npm run check        # TypeScript, ESLint et tests Node
npm test             # tests Node seuls
npm run build        # build de production (télécharge les polices Google)
npm run budget       # plafonds gzip du HTML et du JS, après un build
npm run test:e2e     # Playwright sur Chromium, Firefox et WebKit, après un build
```

La première fois, installer les navigateurs avec `npx playwright install chromium firefox webkit`.

La CI (`.github/workflows/ci.yml`) lance `check`, `build`, `budget` et `test:e2e` sur chaque PR et chaque envoi vers `main`. Les quatre doivent passer avant de livrer un changement de code. Si le réseau bloque les polices ou les navigateurs, le signaler et distinguer cette erreur d’environnement d’une régression.

## Structure

```
app/                  routes FR et EN, métadonnées, API, styles globaux
components/layout/    éléments communs à toutes les pages
components/ui/        composants visuels réutilisables
features/<domaine>/   une fonctionnalité : composants, hooks, styles et données
lib/                  utilitaires partagés entre domaines
tests/*.test.mjs      règles testées sans navigateur (node:test)
tests/browser/        parcours Playwright et images de référence
scripts/              génération des sprites et mesure des bundles
cv/                   sources des CV
public/               images, sprites, sons et PDF
```

Points d’entrée :

- **Pages** : `app/SiteDocument.tsx` installe les éléments communs, et tout import ajouté ici peut peser sur chaque page. `app/Home.tsx` compose l’accueil, `app/ProjectPage.tsx` les fiches.
- **Projets** : `features/projects/data/catalog.ts` est la source des cartes, des fiches et du sitemap.
- **Pip** : priorités des gestes dans `features/pip/animation/transitions.ts`.
- **Sumi** : règles et récompenses dans `features/sumi/progress.ts`, sauvegarde dans `features/sumi/storage.ts`.
- **Dragon** : vol dans `features/dragon/game/simulation.ts` et `flight.ts`, vent et foudre dans `hazards.ts`, ciels dans `skies.ts`, difficultés et déblocages dans `rules.ts`. Les montagnes viennent de `scripts/dragon-paysages.py`.
- **Dessin et décor** : primitives dans `lib/ink/ink-brush.ts`, règles de mouvement dans `lib/decor-motion.ts`, choix des sprites dans `lib/sprite-root.ts`.
- **Partagé** : textes et routes dans `lib/i18n/`, son dans `lib/sound/`, événements dans `lib/scene-events.ts`, domaine et identité dans `lib/seo.ts`.
- **Contact** : validation et échappement dans `lib/contact.ts`, envoi dans `app/api/contact/route.ts`.

Imports : chemin relatif dans le même dossier ou un sous-dossier, `@/` entre domaines. Les fichiers TypeScript chargés par les tests Node utilisent des chemins relatifs avec extension. Lors d’un déplacement, vérifier aussi les imports différés, le CSS, les tests et les chemins cités dans les scripts.

## Règles d’architecture

1. Les pages assemblent les fonctionnalités. Un composant présente l’état et recueille les interactions. Un hook coordonne le cycle de vie, les abonnements et les minuteries.
2. Une règle calculable est une fonction TypeScript pure, testable sans navigateur. Elle reçoit ses entrées, le temps écoulé et, si besoin, une source aléatoire. Modèles : `makeRound` dans `features/sumi/games/tanuki-game.ts` et `features/landscape/red-panda/red-panda-jump.ts`.
3. Une règle a un seul propriétaire, quel que soit l’écran qui affiche son résultat. La lecture et l’écriture du stockage restent séparées du calcul.
4. Dans un jeu, la simulation est séparée du dessin.
5. Un événement partagé déclare son nom et le type de ses données dans `lib/scene-events.ts`. Un récepteur ne dépend jamais d’une classe CSS pour en connaître l’origine. Entre composants directement liés, préférer une fonction passée en propriété.
6. Le moteur du dragon, le passage de Sumi et la modale des projets restent chargés à la demande. Ne pas importer une page de jeu pour une constante ou un type.
7. Une abstraction ou une dépendance répond à un problème observé.

## Next.js et React

- **Serveur d’abord** : garder côté serveur le contenu des fiches et le catalogue complet. Limiter `'use client'` aux frontières interactives et leur transmettre des propriétés sérialisables, en surveillant aussi le poids du HTML.
- **Cartes et modale** : les cartes utilisent la projection de `features/projects/data/presentation.ts`, et la modale charge la fiche via `/api/projects/[slug]`. Différer la modale ne sert à rien si un autre composant client importe le catalogue. Préserver le lien natif, la touche Échap et le retour du focus.
- **Langues** : les layouts racines de `app/(fr)` et `app/en` fixent la langue du document. Passer par `lib/i18n/routes.ts` pour conserver les URL françaises, les variantes `/en`, les liens réciproques et le sitemap.
- **404** : `app/global-not-found.tsx` accueille le passage de Sumi et doit répondre avec un vrai statut 404. Changer de langue ne doit pas interrompre une partie.
- **État** : le placer au plus près de ses lecteurs et calculer les valeurs dérivées pendant le rendu. Réserver les effets aux minuteries et aux systèmes externes. Pour une source hors React, utiliser `useSyncExternalStore` avec un instantané stable.
- **Rendu** : une animation Canvas ne déclenche pas un rendu React à chaque image. Ne pas partager un état mutable entre les requêtes. Mesurer avant de généraliser la mémoïsation ou React Compiler.

## Animations, accessibilité et données

- **Dessin** : utiliser les primitives et les couleurs existantes, avec une graine stable pour un résultat reproductible. Animer les formes elles-mêmes, jamais un filtre, la racine SVG ou un groupe qui contient un filtre.
- **Sprites** : conserver les images, les points d’appui, la direction et les durées lors d’une extraction de code.
- **Cycle de vie** : une action interrompue annule ses rappels différés. Nettoyer écouteurs, minuteries, boucles et effets temporaires. Suspendre les boucles décoratives hors champ et vérifier la reprise après un changement d’onglet.
- **Préférences** : respecter le mouvement réduit, le décor immobile sur téléphone et le choix de son enregistré.
- **Accessibilité** : chaque commande fonctionne au clavier et au toucher, avec un focus visible. Le focus revient à son point de départ à la fermeture d’un menu ou d’une modale.
- **Textes** : mettre à jour le français et l’anglais ensemble, libellés accessibles compris.
- **Données** : valider ce qui vient du formulaire et du stockage local, et échapper les valeurs insérées dans les e-mails HTML. Les clés Mailjet restent côté serveur.

## Lisibilité

- Noms explicites en anglais. `x` et `y` sont naturels pour le dessin.
- Commentaires en français, pour les raisons et les pièges, pas pour répéter le code.
- Une fonction fait une chose. Préférer les retours anticipés et éviter les ternaires imbriqués.
- Dans du code nouveau, réexaminer une fonction de plus de 60 lignes ou un fichier de plus de 300. Ce sont des repères, pas des limites : une table de poses ou un tracé cohérent reste d’un seul tenant.

## Déroulé d’une tâche

1. Vérifier l’état Git et lire le code voisin. Préserver les modifications locales étrangères à la tâche.
2. Décrire le résultat observable attendu et un cas limite.
3. Pour un bug, le reproduire par un test qui échoue, puis corriger. Pour une extraction, tester le comportement actuel avant de déplacer la règle. Pour une optimisation, noter la mesure de départ.
4. Avancer par petites étapes. Séparer correction, déplacement de code et changement visuel lorsque cela facilite la revue.
5. Lancer les vérifications ci-dessous, puis relire le diff et les nouveaux fichiers.
6. Livrer en indiquant les changements observables, les tests exécutés et les contrôles non réalisés.

Commits en français, au format Conventional Commits avec un périmètre : `refactor(pip): isoler les séquences de réveil`.

## Vérification

Placer chaque test au niveau le plus simple : une règle dans `tests/*.test.mjs`, un parcours dans `tests/browser/portfolio.spec.ts`. Les tests n’envoient jamais de vrai message : l’API de contact y est remplacée par une réponse simulée.

Après un changement graphique voulu, examiner les écarts dans `test-results/`, puis actualiser les références concernées et les relire avant de les commiter :

```bash
npm run test:e2e -- --project=chromium --update-snapshots=changed
```

Compléter à la main selon ce qui change :

| Domaine | À contrôler |
|---|---|
| Interface | 390, 768, 1024 et 1440 px selon les seuils touchés ; jour, nuit, FR, EN, clavier et mouvement réduit ; bas de page et absence de débordement horizontal |
| Pip | Un défilement interrompt un réveil sans bâillement tardif ; arrivée du paifang et retour |
| Sumi | Première victoire, score moins bon, record et rechargement ; quatre défis suffisent pour l’amitié, le dragon garde son sceau à part |
| 404 | Adresse inconnue ; changement de largeur autour de 1024 px |
| Chargement | `npm run budget` avant et après ; premier lancement du jeu et première ouverture de la modale |
| Fluidité | Même trajet, même navigateur et même type de build avant et après ; préciser les navigateurs testés, dont Safari sur Mac si possible |

Une baisse de poids ne prouve pas un gain de fluidité : mesurer les deux.

## Ne jamais

- Désactiver, sauter ou affaiblir un test ou une règle de lint pour faire passer la CI.
- Relever un plafond de `scripts/measure-bundles.mjs` ou actualiser une image de référence sans expliquer pourquoi l’écart est voulu.
- Commiter un secret, un fichier `.env`, une capture temporaire ou un rapport local.
- Envoyer un vrai message par le formulaire de contact pendant un test.
- Pousser ou fusionner sur `main` sans demande explicite.
- Casser une URL publique ou supprimer le fichier `public/google364da593c153ae52.html`, qui valide le site auprès de Google.
- Ajouter ou mettre à jour une dépendance hors du périmètre de la tâche sans le signaler.

## Consignes ajoutées par Next.js

`npm run dev` écrit et met à jour les blocs ci-dessous. Ne pas les modifier à la main. Les commiter quand ils changent.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
