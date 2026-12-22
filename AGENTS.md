# AGENTS.md — Portfolio de William Kim HACH

Le visiteur doit pouvoir découvrir les projets, ouvrir le CV et prendre contact facilement. Le paysage, Pip, Sumi et les jeux font partie de l’identité du site. Préserver les parcours principaux au clavier, sur téléphone et avec les animations réduites.

## Repères

- Next.js App Router, React, TypeScript strict, Tailwind et CSS. Utiliser npm avec le fichier `package-lock.json` versionné.
- `app/SiteDocument.tsx` installe les éléments communs aux routes. Tout import ajouté ici peut peser sur chaque page.
- `app/Home.tsx` compose l’accueil. Les fiches ont leur propre URL sous `/projets/[slug]` et `/en/projets/[slug]`. Les données sont dans `features/projects/data/catalog.ts`. Conserver les liens directs et les métadonnées.
- `app/global-not-found.tsx` accueille le passage du tanuki. `features/sumi/storage.ts` conserve les sceaux, les fragments et les records. Le passage doit rester une vraie 404.
- `lib/ink/ink-brush.ts` contient les primitives de dessin. `lib/decor-motion.ts` et `lib/sprite-root.ts` portent les préférences du décor et des sprites.
- `lib/i18n/` contient les textes français et anglais. `lib/sound/` gère les ambiances. `app/api/contact/route.ts` envoie les messages côté serveur.

## Où ranger un fichier

- Placer les éléments communs à toutes les pages dans `components/layout/` et les composants visuels réutilisables dans `components/ui/`.
- Garder chaque fonctionnalité dans `features/<domaine>/`, avec ses composants, ses hooks, ses styles et ses données. Par exemple, le panda roux et ses trajectoires vivent ensemble dans `features/landscape/red-panda/`.
- Réserver `lib/` aux utilitaires partagés entre domaines. Pour les imports, utiliser un chemin relatif dans le même dossier ou vers un sous-dossier et `@/` entre domaines. Les tests Node et leurs dépendances TypeScript utilisent des chemins relatifs explicites.
- Lors d’un déplacement, vérifier les imports différés, le CSS, les tests et les chemins indiqués dans les scripts de génération.

## Façon de travailler

1. Lire le code voisin et vérifier l’état Git. Préserver les modifications locales qui ne concernent pas la tâche.
2. Pour un changement de comportement, décrire le résultat observable et un cas limite. Pour un refactoring, relever le comportement actuel avant de déplacer le code.
3. Travailler par petites étapes vérifiables. Séparer correction, déplacement de code et changement visuel lorsque cela facilite la revue.
4. Avant toute optimisation, noter la mesure de départ. Refaire la mesure sur le même scénario, avec le même navigateur et le même type de build.
5. Signaler les tests exécutés et les limites. Respecter la branche et les consignes de publication demandées. Rédiger les commits en français avec un périmètre explicite, par exemple `refactor(pip): isoler les séquences de réveil`.

## Next.js 16 et React 19

- Les deux layouts racines dans `app/(fr)` et `app/en` fixent la langue du document à la génération. Conserver les URL françaises, les variantes anglaises, les liens réciproques, les métadonnées et le sitemap. Utiliser `lib/i18n/routes.ts`. Sur la 404, vérifier que le changement de langue conserve la partie.
- Garder côté serveur le contenu des fiches et les données complètes. Limiter `'use client'` aux frontières interactives. Transmettre des propriétés sérialisables et vérifier aussi le coût du HTML. Une importation différée de la modale ne protège pas son catalogue si un autre composant client l’importe.
- Les cartes utilisent la projection dans `features/projects/data/presentation.ts`. Le dialogue charge la fiche et sa version liée à la demande via `/api/projects/[slug]`. Préserver le lien natif, le retour de focus, la touche Échap et la navigation de secours.
- Calculer les valeurs dérivées pendant le rendu. Réserver les effets aux minuteries et aux systèmes externes. Placer l’état au plus près de ses lecteurs. Pour une source hors React, utiliser un abonnement nettoyé et un instantané stable avec `useSyncExternalStore`. Ne pas partager un état mutable de personnage entre les requêtes.
- Mesurer avant de généraliser la mémoïsation ou React Compiler. Comparer les scripts, le HTML compressé et les temps de rendu sur le même trajet. Vérifier la 404 avec un slug inconnu et pendant un changement de largeur autour de 1024 px.

## Architecture et lisibilité

- Voir les transitions de Pip dans `features/pip/animation/transitions.ts`, les règles de Sumi dans `features/sumi/progress.ts` et celles du dragon dans `features/dragon/game/simulation.ts`. Un jeu doit pouvoir être testé sans navigateur pour sa logique de score ou de collision.
- Les événements de scène sont typés dans `lib/scene-events.ts`. Garder les imports du moteur du dragon, du passage et de la modale différés. Ne pas importer une page de jeu entière pour une constante ou un type.
- Les pages assemblent les fonctionnalités. Un composant présente l’état et recueille les interactions. Un hook coordonne le cycle de vie, les abonnements et les minuteries. Extraire les règles calculables en TypeScript pur dès que cela permet de les tester indépendamment.
- Pour les jeux, séparer la simulation du dessin. Une fonction de calcul reçoit les entrées utiles, le temps écoulé et, si nécessaire, une source aléatoire contrôlable. S’inspirer de `makeRound` dans `features/sumi/games/tanuki-game.ts` et des trajectoires dans `features/landscape/red-panda/red-panda-jump.ts`.
- Une règle a un seul propriétaire. Le meilleur score et les récompenses se calculent au même endroit quel que soit l’écran qui les affiche. Isoler la lecture et l’écriture du stockage du calcul.
- Pour un événement partagé, déclarer ensemble son nom et le type de ses données. Éviter qu’un récepteur dépende d’une classe CSS pour connaître l’origine d’une action. Préférer une fonction passée en propriété quand les composants sont directement liés.
- Garder les données stables et les calculs purs hors des effets React. Ne pas déclencher un rendu de toute la page à chaque image d’une animation Canvas.
- Noms explicites en anglais, commentaires en français pour les raisons et les pièges. Les coordonnées x et y sont naturelles pour le dessin. Préférer les retours anticipés et les fonctions qui font une chose. Éviter les ternaires imbriqués.
- Sur du code nouveau, réexaminer une fonction au-delà de 60 lignes ou un module au-delà de 300. Ces repères aident à identifier des responsabilités mélangées. Garder ensemble une table de poses ou un tracé cohérent.
- Introduire une abstraction ou une dépendance quand elle résout un problème observé. Préserver les conventions utiles du dépôt.

## Garde-fous propres au portfolio

- Conserver les sprites, les points d’appui, la direction et les durées lors d’une extraction de code. Une action interrompue doit annuler ses callbacks différés. Nettoyer écouteurs, minuteries et boucles au démontage.
- Utiliser les primitives et les couleurs existantes. Garder les dessins reproductibles avec une graine stable. Animer les formes sans filtre ou la racine SVG. Ne jamais animer un groupe SVG contenant des filtres. Retirer les effets temporaires à la fin.
- Respecter le mouvement réduit, les règles du décor mobile et la préférence de son enregistrée. Suspendre les boucles décoratives hors champ quand le scénario le permet. Vérifier la reprise après un changement d’onglet.
- Garder les commandes utilisables au clavier et au toucher. Préserver un focus visible et le retour du focus à la fermeture des menus. Mettre à jour les deux langues, libellés accessibles compris.
- Valider les données aux frontières, notamment le formulaire de contact et les sauvegardes locales. Échapper les valeurs insérées dans les e-mails HTML. Garder les clés Mailjet côté serveur. Tester l’envoi avec un substitut local.

## Vérification

Commandes à la racine, selon les fichiers concernés. Avec Node 24 ou supérieur, après installation des dépendances avec `npm ci`, le serveur local écoute sur le port 3002 avec `npm run dev`.

```bash
git diff --check
npm run check
npm run build
```

Le build utilise des polices Google. Si le réseau bloque leur chargement, le signaler et distinguer l’erreur d’environnement d’une régression. Ne pas publier de contournement de test.

Pour un bug, reproduire d’abord le défaut, automatiser le scénario au niveau le plus simple disponible, corriger puis vérifier. Pour une extraction, écrire un test de comportement avant de déplacer la règle. Écrire les scénarios dans `tests/*.test.mjs` avec `node:test`. Les fichiers TypeScript chargés par Node utilisent des imports relatifs avec extension. Lancer `npm test` pour ces scénarios ou `npm run check` pour inclure TypeScript et ESLint.

Choisir les vérifications en fonction du risque.

- **Interface** — 390, 768, 1024 et 1440 px selon les seuils touchés. Vérifier jour, nuit, FR, EN, clavier et mouvement réduit. Contrôler le bas de page et l’absence de débordement horizontal.
- **Pip** — interrompre un réveil par un défilement. Aucun bâillement différé ne doit remplacer l’escalade. Vérifier aussi l’arrivée du torii et le retour.
- **Sumi** — tester une première victoire, un score moins bon, un record et un rechargement. Les quatre défis d’origine suffisent pour l’amitié. Le dragon garde son sceau indépendant.
- **Chargement** — comparer avec `node scripts/measure-bundles.mjs` les scripts initiaux de l’accueil, d’une fiche projet et de la 404. Vérifier le premier lancement du jeu et la première ouverture de la modale après chargement différé.
- **Fluidité** — comparer le même trajet de défilement avant et après. Préciser les navigateurs réellement testés, notamment Safari sur Mac quand il est disponible.

## Avant de livrer

- Relire le diff et vérifier les nouveaux fichiers. Exclure les secrets, captures temporaires, rapports locaux et modifications étrangères à la tâche.
- Confirmer que le scénario demandé et son cas limite sont couverts. Signaler les contrôles non réalisés et tout changement observable. Une mesure de poids ne suffit pas pour conclure à un gain de fluidité.
