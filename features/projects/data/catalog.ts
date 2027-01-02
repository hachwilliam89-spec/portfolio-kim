import type { Project } from './types';

export const projects: Project[] = [
    {
        id: 11,
        slug: 'ctrl-c-nuit-de-l-info',
        title: 'CTRL+C — Nuit de l’Info 2026',
        searchPreview: {
            title: 'CTRL+C, musée 3D de la Nuit de l’Info 2026',
            description: 'Musée virtuel en Three.js, API NestJS et visites guidées via MCP. Le projet CTRL+C a obtenu la 3ᵉ place au défi Toyota TPS.',
        },
        award: {
            fr: '3ᵉ place · Défi Toyota TPS',
            en: '3rd place · Toyota TPS Challenge',
        },
        shortDescription: 'Musée virtuel réalisé en équipe. J’ai développé l’API NestJS, les outils MCP pour les visites guidées et l’intérieur 3D du musée du Palais avec Three.js.',
        shortDescriptionEn: 'A team-built virtual museum. I developed the NestJS API, the MCP tools for guided tours and the 3D interior of the Palace Museum with Three.js.',
        description: '**Stack du projet**\n' +
            '- **Front-end et 3D** · React 19, TypeScript, Vite, Tailwind CSS 4 et Three.js pour le globe interactif, les décors et les sculptures.\n' +
            '- **Back-end et données** · NestJS 11, API REST documentée avec Swagger, TypeORM et PostgreSQL. Serveur MCP sur HTTP avec le SDK Model Context Protocol et validation des entrées avec Zod.\n' +
            '- **Tests et livraison** · Vitest, GitHub Actions, analyse SonarCloud et déploiement avec Docker Compose et nginx.\n\n' +
            '**Défis relevés par l’équipe**\n' +
            '- **Sujet national** · Le musée des réussites de l’humanité, organisé en musées, salles thématiques et parcours guidés.\n' +
            '- **IA qu’à demander** · Serveur MCP et outils pour consulter les œuvres et composer des visites.\n' +
            '- **Développez façon TPS** · Qualité logicielle et amélioration continue. Notre équipe a terminé 3ᵉ au défi Toyota.\n' +
            '- **All in sur l’expérience utilisateur** · Des mini-jeux de casino intégrés à la visite.\n' +
            '- **Data Detective** · Des incohérences à repérer et à corriger dans les fiches du musée.\n' +
            '- **GreenSkill** · Une revue d’écoconception intégrée aux pull requests.',
        descriptionEn: '**Project stack**\n' +
            '- **Front end and 3D** · React 19, TypeScript, Vite, Tailwind CSS 4 and Three.js for the interactive globe, sets and sculptures.\n' +
            '- **Back end and data** · NestJS 11, Swagger-documented REST API, TypeORM and PostgreSQL. MCP server over HTTP using the Model Context Protocol SDK and Zod input validation.\n' +
            '- **Testing and delivery** · Vitest, GitHub Actions, SonarCloud analysis, and deployment with Docker Compose and nginx.\n\n' +
            '**Challenges entered by the team**\n' +
            '- **National challenge** · A museum of human achievements with themed rooms and guided tours.\n' +
            '- **IA qu’à demander** · An MCP server and tools for exploring exhibits and building tours.\n' +
            '- **Développez façon TPS** · Software quality and continuous improvement. Our team placed third in Toyota’s challenge.\n' +
            '- **All in sur l’expérience utilisateur** · Casino-inspired mini-games integrated into the visit.\n' +
            '- **Data Detective** · Spotting and correcting inconsistencies in museum records.\n' +
            '- **GreenSkill** · Eco-design reviews integrated into pull requests.',
        caseStudy: {
            need: 'Transformer le sujet national de la Nuit de l’Info en un musée virtuel explorable. Notre équipe de huit personnes a relié un globe en 3D, des musées et des visites guidées.',
            role: 'J’ai conçu les **entités PostgreSQL et l’API REST NestJS** des musées, salles, œuvres et parcours. Pour le défi **IA qu’à demander**, j’ai développé le **serveur MCP** et ses outils de recherche et de composition de visites. Côté front, j’ai créé **l’intérieur du musée du Palais dans Three.js**, dont le plan, les décors et les sculptures.',
            result: 'Le site permet de parcourir les musées et d’ouvrir les visites guidées publiées depuis un assistant IA. Notre équipe **CTRL+C** a terminé **3ᵉ au défi Toyota « Développez façon TPS »**.',
            challenge: 'J’ai fait réutiliser les mêmes services par l’API REST et les outils MCP. Un assistant peut par exemple demander une visite de 30 minutes sur l’espace. Il peut ensuite préparer sa publication, puis la confirmer pour obtenir une page partageable.',
        },
        caseStudyEn: {
            need: 'Turn the national Nuit de l’Info brief into an explorable virtual museum. Our eight-person team connected a 3D globe, museums and guided tours.',
            role: 'I designed the **PostgreSQL entities and NestJS REST API** for museums, rooms, exhibits and tours. For the **IA qu’à demander** challenge, I developed the **MCP server** and tools for searching exhibits and building tours. On the front end, I created the **Palace Museum interior in Three.js**, including its floor plan, sets and sculptures.',
            result: 'Visitors can explore the museums and open guided tours published from an AI assistant. Our team **CTRL+C** placed **3rd in Toyota’s Développez façon TPS challenge**.',
            challenge: 'I reused the same services for the REST API and MCP tools. An assistant can request a 30-minute tour about space, prepare it for publication, then confirm and receive a shareable page.',
        },
        tech: ['NestJS', 'MCP', 'Three.js', 'React', 'PostgreSQL', 'TypeORM', 'TypeScript', 'Vite', 'Tailwind CSS', 'Zod', 'Vitest', 'Docker', 'GitHub Actions'],
        image: '/images/ctrlc-globe.webp',
        imageKind: 'screenshot',
        video: '/videos/ctrlc-demo.webm',
        links: {
            demo: 'https://ctrlc-ndi-2026.julescorneille.fr/',
            event: 'https://nuitdelinfo.com/equipes/01a1f3db-6db9-7cfd-9bd7-9d89c5246925',
        },
        screenshots: [
            {
                url: '/images/ctrlc-globe.webp',
                title: 'Le globe des musées',
                titleEn: 'The museum globe',
                description: 'Un globe en 3D donne accès aux musées du projet.',
                descriptionEn: 'A 3D globe serves as the entry point to the museums.',
            },
            {
                url: '/images/ctrlc-palais.webp',
                title: 'Le musée du Palais',
                titleEn: 'The Palace Museum',
                description: 'L’intérieur que j’ai créé avec Three.js. Le visiteur circule entre les salles et découvre les œuvres du catalogue.',
                descriptionEn: 'The Three.js interior I created. Visitors can move through the rooms and discover exhibits from the catalogue.',
            },
            {
                url: '/images/ctrlc-louvre.webp',
                title: 'Une visite au Louvre',
                titleEn: 'A visit to the Louvre',
                description: 'Extrait de la démo d’équipe. Les visiteurs peuvent explorer les salles et interagir avec les œuvres.',
                descriptionEn: 'A frame from the team demo. Visitors can explore the rooms and interact with exhibits.',
            },
        ],
    },
    {
        id: 10,
        slug: 'trame',
        title: 'Trame',
        searchPreview: {
            title: 'Trame, planification d’entrepôt',
            description: 'Trame génère le planning d’un entrepôt avec OR-Tools CP-SAT, signale les créneaux en sous-effectif et recalcule après une absence. Démo sans compte.',
        },
        caseStudy: {
            need: 'Pendant **quatre ans et demi comme responsable logistique**, j’ai construit les plannings d’entrepôt à la main : couvrir chaque poste avec des personnes habilitées, tenir les contrats et le Code du travail, repérer les trous avant qu’ils ne coûtent une journée. Trame calcule la semaine, montre ce qui manque et l’ajuste après une absence.',
            role: 'Projet personnel mené seul : **besoin métier, architecture, revue du code, vérification des tests et déploiement** sur mon VPS. J’utilise Claude et Codex pour produire le code à partir des évolutions que je cadre ; je relis les changements et les vérifie avant chaque fusion. Le projet réunit ce que j’ai pratiqué en équipe sur XIP Telecom, RecycleDashboard et Evaluation RH, avec de nouvelles briques comme Angular et Keycloak.',
            result: '**Une démonstration à essayer tout de suite, sans compte.** Vous recevez un entrepôt fictif de **12 salariés** et son planning de la semaine. Déclarez par exemple un cariste absent, puis relancez le calcul : Trame montre ce qui change et où il manque du monde. Besoins, horaires et règles se modifient aussi.',
            challenge: '**Gérer une absence sans refaire tout le planning.** Quand un cariste manquait, la première version du moteur redistribuait la semaine : **38 créneaux sur 50** changeaient, sans remplir une place de plus. Le moteur (**OR-Tools CP-SAT**) part maintenant du planning en place : remplir le plus de places possible, puis déplacer le moins de monde possible. Pour la même absence, **un seul créneau change** et le reste de l’équipe garde ses horaires.',
        },
        caseStudyEn: {
            need: 'During **four and a half years as a logistics manager**, I built warehouse schedules by hand: staffing every position with qualified people, respecting contracts and labour law, and spotting gaps before they cost a day. Trame computes the week, shows what is missing and adjusts it after an absence.',
            role: 'Solo personal project: **business requirements, architecture, code review, test verification and deployment** to my VPS. I use Claude and Codex to produce code from the changes I define; I review and verify the changes before each merge. The project brings together what I practised in teams on XIP Telecom, RecycleDashboard and Evaluation RH, with new building blocks such as Angular and Keycloak.',
            result: '**A demo you can try right away, no account needed.** You get a fictional warehouse with **12 employees** and its schedule for the week. Mark a forklift driver absent, for example, then run it again: Trame shows what changes and where people are missing. Staffing needs, shift times and rules can be changed too.',
            challenge: '**Handling an absence without redoing the whole schedule.** When a forklift driver was missing, the first version of the engine reshuffled the week: **38 of 50 shifts** changed, without filling a single extra slot. The engine (**OR-Tools CP-SAT**) now starts from the current schedule: fill as many slots as possible, then move as few people as possible. For the same absence, **only one shift changes** and everyone else keeps their hours.',
        },
        highlight: {
            value: '50 / 51',
            label: 'places pourvues',
            note: 'La semaine de 12 salariés, calculée en moins d’une seconde. La place vide est signalée : il manque un cariste le samedi matin.',
        },
        highlightEn: {
            value: '50 / 51',
            label: 'slots filled',
            note: 'A week for 12 employees, computed in under a second. The empty slot is flagged: one forklift driver short on Saturday morning.',
        },
        annotatedShot: {
            url: '/images/trame-avant-apres.webp', width: 2020, height: 1630,
            alt: 'Planning recalculé par Trame après l’absence d’un cariste le lundi : 49 places pourvues sur 51 et une seule case modifiée.',
            caption: 'Le planning recalculé après une absence (capture de la démonstration, données fictives).',
            marks: [
                { x: 18, y: 4, label: 'Ici, le planning après l’absence d’un cariste. « Avant » affiche celui d’origine.' },
                { x: 31.4, y: 51.4, label: 'Lundi matin, il manque donc une personne : 6 places pourvues sur 7.' },
                { x: 32.9, y: 83.4, label: 'C’est le seul créneau qui change : les 49 autres restent en place.' },
            ],
        },
        annotatedShotEn: {
            url: '/images/trame-avant-apres.webp', width: 2020, height: 1630,
            alt: 'Schedule recomputed by Trame after a forklift driver’s absence on Monday: 49 of 51 slots filled and a single cell changed.',
            caption: 'The schedule recomputed after an absence (demo screenshot, fictional data).',
            marks: [
                { x: 18, y: 4, label: 'Here, the schedule after a forklift driver’s absence. “Avant” (Before) shows the original one.' },
                { x: 31.4, y: 51.4, label: 'Monday morning is therefore one person short: 6 of 7 slots filled.' },
                { x: 32.9, y: 83.4, label: 'This is the only shift that changes: the other 49 stay in place.' },
            ],
        },
        status: 'development',
        imageKind: 'brand',
        shortDescription: 'Mon projet personnel le plus ambitieux : générer le planning d’un entrepôt en respectant habilitations, contrats et repos, montrer où il manque du monde, puis l’ajuster après un imprévu sans tout refaire.',
        shortDescriptionEn: 'My most ambitious personal project: generating a warehouse schedule that respects qualifications, contracts and rest periods, showing where people are missing, then adjusting it after a surprise without starting over.',
        description: '**Mon projet personnel le plus ambitieux.** Il part de mes quatre ans et demi en logistique et réunit ce que mes projets précédents m’ont appris, avec de nouvelles technologies pour aller plus loin.\n\n' +
            '**Repris de mes projets précédents :**\n' +
            '- **RecycleDashboard** : un planning métier en vues jour et semaine, un moteur d’optimisation (VROOM) et la procédure d’évaluation (PE) qui juge un planning. Trame les reprend avec des vues Semaine, Jour et Par poste, le solveur CP-SAT et des règles capables de juger un planning.\n' +
            '- **XIP Telecom v2** : un monorepo en équipe, des schémas Zod et une API couverte par 104 tests Vitest. Trame partage ses schémas Zod jusqu’au moteur Python.\n' +
            '- **Evaluation RH** : un backend NestJS en couches pour plusieurs sociétés, relu en équipe. Trame découpe son API par contexte métier et cloisonne les données par organisation.\n' +
            '- **Équilibre et War Seasons** : images Docker, CI GitHub Actions et déploiement sur mon VPS OVH.\n\n' +
            '**Nouveau pour aller plus loin :** Angular et ses signals, Keycloak (OIDC) avec double authentification, RabbitMQ entre l’API et le moteur, OR-Tools CP-SAT, un monorepo Nx, des parcours Playwright sur trois navigateurs et des images signées avec cosign.\n\n' +
            '**Développement agentique encadré :** les agents suivent des règles versionnées dans le dépôt (AGENTS.md : règles d’architecture bloquantes, lisibilité, conventions, BDD puis TDD) et des skills. Chaque évolution part d’une user story et de scénarios BDD ; un second agent relit les plans avant le code. Les garde-fous sont automatiques : lint et typage stricts, hooks Git, commitlint, modèle de PR qui relie chaque scénario à son test, et CI GitHub Actions.\n\n' +
            '**Ce que montre la démonstration.** Un entrepôt fictif de 12 salariés (caristes, préparateurs de commandes, réceptionnaire), avec deux créneaux par jour du lundi au vendredi et un le samedi. Chaque visiteur a le sien, sans inscription : le planning de la semaine suivante est calculé à l’entrée, on peut revenir au scénario initial à tout moment et les données sont effacées après 24 heures. Les chiffres cités décrivent ce jeu de démonstration, pas une limite de capacité ni un banc de performance.\n\n' +
            '**Disponible aujourd’hui :**\n' +
            '- **Modifier le scénario** : absences, besoins par jour et par poste, horaires des créneaux, règles du site. Une règle peut devenir plus stricte que la loi, jamais plus souple.\n' +
            '- **Importer son équipe** : un modèle Excel à remplir, jusqu’à 40 salariés désignés par des repères au lieu de leurs noms. Le fichier est lu dans le navigateur, qui n’envoie que ses données à l’API ; chaque erreur est signalée avec sa feuille, sa ligne et sa colonne.\n' +
            '- **Optimiser** : un calcul asynchrone, avec suivi de la progression, au plus près du planning affiché.\n' +
            '- **Comparer** : bascule Avant / Après dans la grille, puis une page qui donne la modification, les salariés concernés, la couverture et la preuve de chaque calcul.\n' +
            '- Vues **Semaine, Jour et Par poste**, recherche d’un salarié et fiche individuelle : créneaux, habilitations et heures face aux bornes du contrat.\n' +
            '- Les sept règles vérifiées par le moteur, avec l’article du Code du travail quand il existe : habilitations valides le jour du créneau, aucun chevauchement, aucune affectation pendant une absence, repos quotidien de 11 h, durées maximales par jour et par semaine, volume du contrat. Les manques sont chiffrés.\n' +
            '- Pour les comptes : connexion **Keycloak (OIDC)** avec double authentification TOTP, accès limité par rôle et par organisation.\n\n' +
            '**Accès visiteur :** une organisation isolée par visiteur. Sa session tient dans un cookie opaque dont la base ne garde que l’empreinte, et n’ouvre qu’une liste fermée de routes. Des quotas par session, une limite d’entrées par adresse IP et une purge automatique protègent le serveur.\n\n' +
            '**Architecture :** monolithe modulaire dans un monorepo **Nx**. Front **Angular** dont l’état repose sur les **signals**, avec un modèle d’affichage en fonctions pures testé à part ; API **NestJS** découpée par contexte métier (organisation, personnel, règles, besoins, planification) ; données **PostgreSQL**. Les frontières entre modules sont contrôlées automatiquement, côté TypeScript comme côté Python.\n\n' +
            '**Moteur d’optimisation :** worker **Python** avec **OR-Tools CP-SAT**. Il ne lit jamais la base : l’API lui transmet par **RabbitMQ** un instantané complet de la semaine. Chaque règle est un seul objet qui pose sa contrainte dans le solveur et sait juger un planning existant ; un test vérifie que les deux concordent. L’objectif maximise la couverture, puis minimise les écarts avec le planning de référence.\n\n' +
            '**Contrats partagés :** les messages sont décrits une seule fois avec Zod, exportés en JSON Schema puis convertis en modèles Pydantic. Les mêmes exemples valides et invalides sont testés des deux côtés.\n\n' +
            '**Qualité et livraison :** comportements cadrés en BDD, correctifs couverts en TDD, tests d’intégration avec Keycloak, PostgreSQL, RabbitMQ et le vrai worker, parcours navigateur **Playwright** sur Chromium, Firefox et WebKit avec contrôles d’accessibilité axe. CI **GitHub Actions**, CodeQL et scans Trivy ; images publiées sur GHCR avec SBOM, **signées avec cosign**, puis déployées sur mon VPS OVH après une répétition et une approbation, avec un retour arrière prêt.\n\n' +
            '**La suite :** modifier le planning à la main avec une évaluation immédiate, le publier, puis expliquer pourquoi une place reste vide. Un assistant IA reste une piste pour plus tard.',
        descriptionEn: '**My most ambitious personal project.** It starts from my four and a half years in logistics and brings together what my previous projects taught me, with new technologies to go further.\n\n' +
            '**Carried over from previous projects:**\n' +
            '- **RecycleDashboard**: a business schedule with day and week views, an optimization engine (VROOM) and the evaluation procedure that judges a schedule. Trame builds on them with Week, Day and Position views, the CP-SAT solver and rules that can judge a schedule.\n' +
            '- **XIP Telecom v2**: a team monorepo, Zod schemas and an API covered by 104 Vitest tests. Trame shares its Zod schemas all the way to the Python engine.\n' +
            '- **Evaluation RH**: a layered NestJS backend for several companies, reviewed as a team. Trame splits its API by business context and isolates data by organization.\n' +
            '- **Équilibre and War Seasons**: Docker images, GitHub Actions CI and deployment to my OVH VPS.\n\n' +
            '**New, to go further:** Angular and its signals, Keycloak (OIDC) with two-factor authentication, RabbitMQ between the API and the engine, OR-Tools CP-SAT, an Nx monorepo, Playwright journeys on three browsers and images signed with cosign.\n\n' +
            '**Supervised agentic development:** the agents follow rules versioned in the repository (AGENTS.md: blocking architecture rules, readability, conventions, BDD then TDD) and skills. Every change starts from a user story and BDD scenarios; a second agent reviews the plans before any code. The guardrails are automated: strict linting and typing, Git hooks, commitlint, a PR template linking each scenario to its test, and GitHub Actions CI.\n\n' +
            '**What the demo shows.** A fictional warehouse with 12 employees (forklift drivers, order pickers, a receiver), two shifts a day from Monday to Friday and one on Saturday. Each visitor gets their own, with no sign-up: the following week’s schedule is computed on entry, the initial scenario can be restored at any time, and the data is erased after 24 hours. The figures quoted describe this demo dataset, not a capacity limit or a benchmark.\n\n' +
            '**Available today:**\n' +
            '- **Edit the scenario**: absences, staffing needs by day and position, shift times, site rules. A rule can be made stricter than the law, never looser.\n' +
            '- **Import your team**: an Excel template to fill in, for up to 40 employees identified by codes instead of names. The file is read in the browser, which sends only its data to the API; each error is reported with its sheet, row and column.\n' +
            '- **Optimize**: an asynchronous run, with progress tracking, that stays close to the displayed schedule.\n' +
            '- **Compare**: a Before / After switch in the grid, then a page with the change, the employees affected, the coverage and the proof of each run.\n' +
            '- **Week, Day and Position** views, employee search and individual details: shifts, qualifications and hours against the contract bounds.\n' +
            '- The seven rules checked by the engine, with the Labour Code article where there is one: qualifications valid on the day of the shift, no overlap, no assignment during an absence, 11-hour daily rest, daily and weekly maximum hours, contract volume. Gaps are quantified.\n' +
            '- For accounts: **Keycloak (OIDC)** sign-in with TOTP two-factor authentication, access scoped by role and organization.\n\n' +
            '**Visitor access:** one isolated organization per visitor. The session is an opaque cookie, stored only as a hash in the database, and it opens a closed list of routes. Per-session quotas, an entry limit per IP address and an automatic purge protect the server.\n\n' +
            '**Architecture:** a modular monolith in an **Nx** monorepo. **Angular** front end with state built on **signals** and a view model made of pure functions, tested separately; **NestJS** API split by business context (organization, staff, rules, demand, scheduling); **PostgreSQL** data. Module boundaries are enforced automatically, in TypeScript and in Python.\n\n' +
            '**Optimization engine:** a **Python** worker using **OR-Tools CP-SAT**. It never reads the database: the API sends it a complete snapshot of the week through **RabbitMQ**. Each rule is a single object that adds its constraint to the solver and can judge an existing schedule; a test checks that both agree. The objective maximizes coverage, then minimizes differences from the reference schedule.\n\n' +
            '**Shared contracts:** messages are described once with Zod, exported as JSON Schema, then converted into Pydantic models. The same valid and invalid examples are tested on both sides.\n\n' +
            '**Quality and delivery:** behaviours defined with BDD, fixes covered with TDD, integration tests with Keycloak, PostgreSQL, RabbitMQ and the real worker, **Playwright** browser journeys on Chromium, Firefox and WebKit with axe accessibility checks. **GitHub Actions** CI, CodeQL and Trivy scans; images published to GHCR with an SBOM, **signed with cosign**, then deployed to my OVH VPS after a rehearsal and an approval, with a rollback ready.\n\n' +
            '**Next:** editing the schedule by hand with instant evaluation, publishing it, then explaining why a slot stays empty. An AI assistant remains an idea for later.',
        tech: ['Angular', 'NestJS', 'Python', 'OR-Tools CP-SAT', 'PostgreSQL', 'RabbitMQ', 'TypeScript', 'Nx', 'Keycloak', 'Docker', 'Playwright', 'GitHub Actions'],
        image: '/images/trame-logo.svg',
        links: {
            demo: 'https://trame.wkhach.dev',
            github: 'https://github.com/hachwilliam89-spec/trame',
        },
        visitorDemo: true,
        accessNote: 'Sans inscription : un entrepôt fictif rien que pour vous, pendant 24 heures.',
        accessNoteEn: 'No sign-up: a fictional warehouse of your own for 24 hours.',
        screenshots: [
            { url: '/images/trame-planning-semaine.webp?v=20261224', title: 'Planning de la semaine', shortTitle: 'Semaine', description: 'Les 12 salariés par poste, leurs créneaux et leurs heures face au contrat. En tête, la couverture de chaque jour : 5 places sur 6 le samedi matin. Données fictives.', titleEn: 'Weekly schedule', shortTitleEn: 'Week', descriptionEn: 'The 12 employees by position, their shifts and their hours against their contract. At the top, each day’s coverage: 5 of 6 slots on Saturday morning. Fictional data.' },
            { url: '/images/trame-scenario.webp', title: 'Modifier le scénario', shortTitle: 'Scénario', description: 'Yanis Morel est déclaré absent le lundi. Trame prévient que le planning est à recalculer et liste les modifications, qu’on peut annuler une par une.', titleEn: 'Editing the scenario', shortTitleEn: 'Scenario', descriptionEn: 'Yanis Morel is marked absent on Monday. Trame warns that the schedule needs recalculating and lists the changes, which can be undone one by one.' },
            { url: '/images/trame-comparaison.webp', title: 'Ce qui a changé', shortTitle: 'Comparaison', description: 'Après le nouveau calcul : 49 places pourvues sur 51, un créneau retiré, 49 inchangés. Trame précise que c’est le meilleur résultat possible en respectant les sept règles.', titleEn: 'What changed', shortTitleEn: 'Comparison', descriptionEn: 'After the new run: 49 of 51 slots filled, one shift removed, 49 unchanged. Trame states that this is the best possible result under the seven rules.' },
            { url: '/images/trame-couverture-regles.webp?v=20261224', title: 'Couverture et règles vérifiées', shortTitle: 'Règles', description: 'Les chiffres de la semaine, puis les sept règles que le moteur a vérifiées, avec l’article du Code du travail quand il existe.', titleEn: 'Coverage and checked rules', shortTitleEn: 'Rules', descriptionEn: 'The week’s figures, then the seven rules the engine checked, with the French Labour Code article where there is one.' },
            { url: '/images/trame-vue-employe.webp?v=20261224', title: 'Fiche d’une salariée', shortTitle: 'Salariée', description: 'La semaine d’Inès Fabre, cariste : 21 h planifiées pour un contrat de 14 à 21 h. Dans ce jeu fictif, son CACES 3 (permis cariste) expire le mercredi : elle ne peut plus conduire le samedi, d’où la place vide.', titleEn: 'Employee details', shortTitleEn: 'Employee', descriptionEn: 'Inès Fabre’s week as a forklift driver: 21 hours planned for a 14–21 hour contract. In this fictional dataset, her CACES 3 (forklift licence) expires on Wednesday, so she can no longer drive on Saturday, hence the empty slot.' },
            { url: '/images/trame-mobile.webp?v=20261224', title: 'Sur mobile', shortTitle: 'Mobile', description: 'Deux écrans de la démonstration à 390 px de large, réunis dans un montage : le réglage d’une règle, que la loi borne, puis la vue Jour.', titleEn: 'On mobile', shortTitleEn: 'Mobile', descriptionEn: 'Two demo screens at 390 px wide, combined in one image: adjusting a rule within legal limits, then the Day view.' },
        ],
    },
    {
        id: 9,
        slug: 'equilibre',
        annotatedShot: {
            url: '/images/equilibre-coach.jpg?v=smartphone-20261009', width: 1000, height: 900,
            alt: 'Espace coach d’Équilibre : la liste des utilisateurs classés par priorité, puis la fiche d’un utilisateur.',
            caption: 'L’espace coach sur téléphone (données de démonstration).',
            marks: [
                { x: 7, y: 21, label: 'Les utilisateurs sont classés : à surveiller, en attente, sans alerte.' },
                { x: 7.5, y: 48, label: 'Chaque alerte donne sa raison et une suite proposée au coach.' },
                { x: 53.5, y: 63, label: 'Poids réel face à la trajectoire cible, sur 7, 30 ou 90 jours.' },
            ],
        },
        annotatedShotEn: {
            url: '/images/equilibre-coach.jpg?v=smartphone-20261009', width: 1000, height: 900,
            alt: 'Équilibre coach space: the user list ranked by priority, then one user’s profile.',
            caption: 'The coach space on a phone (demo data).',
            marks: [
                { x: 7, y: 21, label: 'Users are ranked: to watch, pending, no alert.' },
                { x: 7.5, y: 48, label: 'Each alert gives its reason and a suggested next step for the coach.' },
                { x: 53.5, y: 63, label: 'Actual weight against the target trajectory, over 7, 30 or 90 days.' },
            ],
        },
        title: 'Équilibre',
        searchPreview: {
            title: 'Équilibre, suivi nutritionnel mobile hors ligne',
            description: 'Équilibre relie un coach et son utilisateur autour du suivi du poids et d’un journal alimentaire hors ligne, avec React Native et SQLite.',
        },
        caseStudy: {
            need: 'Relier coach et utilisateur autour d’un plan alimentaire et d’un suivi du poids accessibles sur téléphone.',
            role: 'Projet de fin d’études réalisé seul : application mobile, API et déploiement.',
            result: 'Application Android en production : suivi du poids, journal hors ligne et vue coach avec priorités.',
            challenge: '**Synchroniser les données hors ligne** du téléphone avec l’API, sans perdre les modifications concurrentes.',
        },
        caseStudyEn: {
            need: 'Connect coaches and users through a nutrition plan and weight tracking on their phones.',
            role: 'Solo final-year project: mobile app, API and deployment.',
            result: 'Live Android app with weight tracking, an offline food diary and a priority-based coach view.',
            challenge: '**Sync offline data** from the phone with the API while protecting concurrent changes.',
        },
        status: 'development',
        imageKind: 'logo',
        shortDescription: 'Mon projet de fin d’études : une application mobile qui relie coach et utilisateur autour d’un plan personnalisé, du suivi du poids et d’un journal alimentaire hors ligne.',
        shortDescriptionEn: 'My final-year project: a mobile app connecting coaches and users through personalised plans, weight tracking and an offline food diary.',
        description: '**Projet de fin d’études** à l’UHA 4.0. Je développe seul une application mobile de rééquilibrage alimentaire avec accompagnement coach, de l’interface React Native à l’API NestJS, jusqu’au déploiement.\n\n' +
            '**Fonctionnalités :**\n' +
            '- **Espaces coach et utilisateur** : authentification, accès selon le rôle ; l’utilisateur s’inscrit avec le **code de son coach**.\n' +
            '- **Plans personnalisés** : le coach fixe le poids cible et la période ; l’application calcule l’IMC cible et le **budget calorique** à partir du profil.\n' +
            '- **Suivi du poids** : graphique poids réel / trajectoire cible sur 7, 30 ou 90 jours, historique et correction manuelle. Les pesées automatiques proviennent d’un **simulateur de balance connectée** qui tourne chaque jour sur le serveur.\n' +
            '- **Journal alimentaire** : bibliothèque filtrable (familles, favoris, récents), ajout en deux appuis et modification des entrées, budget du jour et macros face aux cibles. Il fonctionne **hors ligne** (SQLite) et se **synchronise** avec MongoDB au retour du réseau.\n' +
            '- **Suivi coach** : utilisateurs classés par priorité avec la raison et l’action proposée ; fiche en onglets (poids, alimentation sur 7 jours, plan), totaux journaliers uniquement pour préserver la vie privée.\n\n' +
            '**Conception et fiabilité :** API NestJS en architecture hexagonale, MongoDB, tests unitaires et d’intégration (dont des cas de modifications simultanées), documentation Swagger.\n\n' +
            '**Déploiement :** images Docker, **CI/CD** GitLab et GitHub Actions publiant sur GHCR puis déployant sur mon **VPS OVH** derrière Caddy (HTTPS) ; APK Android générée avec **EAS Build** et mises à jour à distance avec **EAS Update**.',
        descriptionEn: '**Final-year project** at UHA 4.0. I am building, solo, a mobile nutrition rebalancing app with coach support, from the React Native interface to the NestJS API, all the way to deployment.\n\n' +
            '**Features:**\n' +
            '- **Coach and user spaces**: authentication and role-based access; users sign up with their **coach’s code**.\n' +
            '- **Personalised plans**: the coach sets the target weight and period; the app computes the target BMI and the **calorie budget** from the profile.\n' +
            '- **Weight tracking**: actual weight vs. target trajectory over 7, 30 or 90 days, history and manual corrections. Automatic readings come from a **connected-scale simulator** running daily on the server.\n' +
            '- **Food diary**: filterable library (families, favourites, recents), two-tap logging and editable entries, daily budget and macros against targets. It works **offline** (SQLite) and **syncs** with MongoDB when the network is back.\n' +
            '- **Coach follow-up**: users ranked by priority with the reason and suggested action; a tabbed profile (weight, 7-day nutrition, plan) showing daily totals only, to protect privacy.\n\n' +
            '**Design and reliability:** a NestJS API using hexagonal architecture, MongoDB, unit and integration tests (including concurrent-update cases), Swagger documentation.\n\n' +
            '**Deployment:** Docker images, GitLab and GitHub Actions **CI/CD** publishing to GHCR then deploying to my **OVH VPS** behind Caddy (HTTPS); Android APK built with **EAS Build** and over-the-air updates with **EAS Update**.',
        tech: ['React Native', 'TypeScript', 'Expo', 'NestJS', 'MongoDB', 'SQLite', 'Docker', 'GitHub Actions', 'Jest'],
        image: '/images/equilibre-logo.png',
        links: {
            demo: 'https://equilibre.wkhach.dev',
            apk: 'https://equilibre.wkhach.dev/telechargements/equilibre.apk',
        },
        screenshots: [
            { url: '/images/equilibre-suivi-poids.jpg?v=smartphone-20261009', title: 'Suivi du poids', shortTitle: 'Poids', description: 'La dernière pesée, la cible et la trajectoire sont visibles côté utilisateur et côté coach.', titleEn: 'Weight tracking', shortTitleEn: 'Weight', descriptionEn: 'The latest weigh-in, target and planned trajectory are visible to both user and coach.' },
            { url: '/images/equilibre-coach.jpg?v=smartphone-20261009', title: 'Suivi coach', shortTitle: 'Coach', description: 'La liste classe les utilisateurs par priorité ; chaque signal indique une raison et une action proposée.', titleEn: 'Coach follow-up', shortTitleEn: 'Coach', descriptionEn: 'The client list is ranked by priority; each signal explains the reason and suggests an action.' },
            { url: '/images/equilibre-alimentation-coach.jpg?v=smartphone-20261009', title: 'Alimentation côté coach', shortTitle: 'Alimentation', description: 'Jours renseignés, calories et macros sur sept jours, sans exposer le détail des repas.', titleEn: 'Coach nutrition view', shortTitleEn: 'Nutrition', descriptionEn: 'Logged days, calories and macros over seven days, without exposing individual meals.' },
            { url: '/images/equilibre-journal.jpg?v=smartphone-20261009', title: 'Journal alimentaire', shortTitle: 'Journal', description: 'Budget et nutriments du jour, puis aliments classés par repas avec modification possible.', titleEn: 'Food diary', shortTitleEn: 'Diary', descriptionEn: 'Daily calorie and nutrient budgets, then foods by meal with editable entries.' },
            { url: '/images/equilibre-ajout.jpg?v=smartphone-20261009', title: 'Ajout d’un aliment', shortTitle: 'Ajouter', description: 'Recherche, favoris, quantité et choix du repas dans un parcours court.', titleEn: 'Adding a food', shortTitleEn: 'Add food', descriptionEn: 'Search, favourites, quantity and meal selection in a short flow.' },
            { url: '/images/equilibre-connexion.jpg?v=smartphone-20261009', title: 'Connexion et profil', shortTitle: 'Profil', description: 'Accès aux espaces par rôle et profil utilisateur relié à son coach.', titleEn: 'Login and profile', shortTitleEn: 'Profile', descriptionEn: 'Role-based access and a user profile linked to a coach.' },
        ],
    },
    {
        id: 12,
        slug: 'kcd-formes',
        imageKind: 'widescreen',
        previousVersionId: 8,
        title: 'War Seasons — V3 · Godot',
        shortDescription: 'Un même jeu, deux moteurs graphiques. Sur ordinateur, j’ai choisi Godot pour le rendu pixel art en 2.5D de War Seasons. Sur téléphone et tablette, j’ai conservé Phaser.',
        shortDescriptionEn: 'One game, two rendering engines. I used Godot to bring 2.5D pixel art to War Seasons on desktop browsers while keeping Phaser on phones and tablets.',
        caseStudy: {
            need: 'Je voulais donner du relief aux quatre duchés et rendre les combats plus lisibles sur grand écran, sans demander aux joueurs sur mobile d’attendre la fin du portage.',
            role: 'J’ai conçu le client Godot 4 en GDScript, de la sélection du duché en 3D aux animations de combat. Le site Next.js continue de servir le client Phaser. J’ai raccordé le solo, la coopération et le duel au serveur Java de la V2.',
            result: 'Sur ordinateur, le navigateur ouvre Godot par défaut. Sur téléphone, tablette ou sans WebGL 2, il garde Phaser. En coopération, une tour posée depuis un client apparaît chez l’autre et les deux joueurs voient le même solde d’or.',
            challenge: 'La V3 a mis à l’épreuve mon choix d’**architecture hexagonale** en V2. J’ai réécrit le rendu et les commandes, tout en conservant la simulation. Le serveur Java décide si la case est libre et si le joueur peut payer. Aucune de ces décisions ne dépend du moteur qui dessine la tour.',
        },
        caseStudyEn: {
            need: 'I wanted to give the four duchies depth and make battles easier to read on large screens while keeping the game playable on mobile throughout the migration.',
            role: 'I built the Godot 4 client in GDScript, from the 3D duchy selection screen to combat animations. The Next.js site still serves the Phaser client. I connected solo, co-op and versus play to the Java server from V2.',
            result: 'Desktop browsers default to Godot. Phones, tablets and browsers without WebGL 2 keep Phaser. In co-op, a tower placed in one client appears in the other, and both players see the same gold balance.',
            challenge: 'V3 put the **hexagonal architecture** I chose for V2 to the test. I rewrote rendering and controls while keeping the simulation. The Java server decides whether a tile is free and the player can afford the tower, independently of the engine drawing it.',
        },
        highlight: { value: '2', label: 'clients, une simulation', note: 'J’ai vérifié la coopération dans les deux sens en créant une partie avec Godot puis avec Phaser et en la rejoignant depuis l’autre client.' },
        highlightEn: { value: '2', label: 'clients, one simulation', note: 'I tested co-op in both directions by hosting a game in Godot and then in Phaser, joining each time from the other client.' },
        description: 'En V1, les propriétés des formes géométriques déterminaient la puissance des unités. En V2, j’ai isolé les règles de combat dans un domaine Java indépendant. En V3, cette séparation m’a permis de changer de moteur sur ordinateur pendant que la V2 restait jouable sur mobile.\n\n' +
            '**Du clic à la tour** Le client envoie une demande de construction. Le serveur valide la position et le coût, débite l’or puis renvoie l’état de la partie. Les adaptateurs REST et WebSocket relient les deux interfaces aux mêmes cas d’usage. Des tests ArchUnit vérifient que le domaine reste indépendant de Spring et de la base de données.\n\n' +
            '**Du serveur à l’image** En solo, le serveur calcule une vague et le client en rejoue les étapes. En coopération et en duel, il diffuse l’état toutes les 120 ms via STOMP. Godot anime les déplacements entre deux mises à jour. La fin d’une animation ne décide jamais des dégâts.\n\n' +
            '**Du pixel au relief** J’ai placé les personnages en pixel art sur des terrains en 3D. La lumière, les ombres et les effets de météo donnent de la profondeur aux duchés. Les chemins et les emplacements de tours restent alignés sur la grille du serveur.',
        descriptionEn: 'In V1, geometric properties determined unit strength. In V2, I isolated combat rules in an independent Java domain. In V3, this separation let me switch engines on desktop while V2 stayed playable on mobile.\n\n' +
            '**From click to tower** The client requests a tower. The server checks its position and cost, deducts the gold and returns the game state. REST and WebSocket adapters connect both interfaces to the same use cases. ArchUnit tests keep the domain independent of Spring and the database.\n\n' +
            '**From server to screen** In solo play, the server computes a wave and the client replays it. In co-op and versus, the server broadcasts state every 120 ms via STOMP. Godot animates movement between updates. Animation timing never determines damage.\n\n' +
            '**From pixels to depth** I placed pixel art characters on 3D terrain. Lighting, shadows and weather give each duchy depth while roads and tower positions stay aligned with the server grid.',
        tech: ['Godot 4', 'GDScript', 'Java', 'Spring Boot', 'Next.js', 'TypeScript', 'Phaser', 'WebSocket', 'PostgreSQL', 'Docker', 'GitHub Actions'],
        image: '/images/war-seasons-v3-accueil.webp',
        trailer: {
            poster: '/images/war-seasons-trailer-affiche.webp',
            sources: [
                { url: '/videos/war-seasons-trailer.webm', type: 'video/webm; codecs="av01.0.09M.08, opus"' },
                { url: '/videos/war-seasons-trailer.mp4', type: 'video/mp4' },
            ],
            title: 'Trailer de War Seasons',
            titleEn: 'War Seasons trailer',
            caption: 'Trailer de 46 secondes, filmé dans le jeu. Musique et bruitages, sans voix.',
            captionEn: 'A 46-second trailer filmed in the game, with music and sound effects, no voice-over. On-screen text is in French.',
            transcript: [
                'War Seasons. Tower defense en pixel art, en 2.5D.',
                'Quatre duchés. Quatre saisons.',
                'Pose tes tours. Améliore-les. Tiens la route.',
                'Valfleur, duché du Printemps béni. Solkar, duché de l’Été ardent. Akagane, duché de l’Automne écarlate. Nordheim, duché de l’Hiver éternel.',
                'Défendez à deux. Ou envoie tes monstres chez l’autre.',
                'Vague 10. Le Gardien arrive.',
                'Titan des Racines, Gardien de Valfleur. Dragon solaire, Gardien de Solkar. Seigneur écarlate, Gardien d’Akagane. Veilleuse des glaces, Gardienne de Nordheim.',
                'War Seasons. Gratuit, dans ton navigateur. Essaie le solo sans compte. kcd-formes.fr',
            ],
            transcriptEn: [
                'War Seasons. A 2.5D pixel art tower defense.',
                'Four duchies. Four seasons.',
                'Place your towers. Upgrade them. Hold the road.',
                'Valfleur, Duchy of Blessed Spring. Solkar, Duchy of Blazing Summer. Akagane, Duchy of Scarlet Autumn. Nordheim, Duchy of Endless Winter.',
                'Defend together. Or send your monsters to your opponent.',
                'Wave 10. The Guardian is coming.',
                'Root Titan, Guardian of Valfleur. Solar Dragon, Guardian of Solkar. Scarlet Lord, Guardian of Akagane. Ice Watcher, Guardian of Nordheim.',
                'War Seasons. Free, in your browser. Try solo without an account. kcd-formes.fr',
            ],
        },
        links: {
            demo: 'https://kcd-formes.fr/?version=godot',
            github: 'https://github.com/hachwilliam89-spec/kcd-formes-v2',
        },
        screenshots: [
            { url: '/images/war-seasons-v3-accueil.webp', title: 'Accueil', description: 'Le château flotte au-dessus des quatre saisons, chacune marquée par un portail.', titleEn: 'Title screen', descriptionEn: 'The castle floats above four seasons, each marked by a portal.' },
            { url: '/images/war-seasons-v3-duches.webp', title: 'Choix du duché', description: 'Akagane, duché de l’Automne écarlate. Le plateau en 3D présente le relief, le gardien et les particularités de chaque duché.', titleEn: 'Choose a duchy', descriptionEn: 'Akagane, Duchy of Scarlet Autumn. The 3D map shows the terrain, guardian and distinctive features of each duchy.' },
            { url: '/images/war-seasons-v3-solo.webp', title: 'Survie solo', description: 'À Solkar, duché de l’Été ardent, les gobelins sortent du vortex. Le bestiaire les présente sans interrompre la vague.', titleEn: 'Solo survival', descriptionEn: 'Goblins emerge from the vortex in Solkar, Duchy of Blazing Summer. The bestiary introduces them without pausing the wave.' },
            { url: '/images/war-seasons-v3-arsenal.webp', title: 'Arsenal', description: 'Les trois évolutions de la tour d’archers au printemps, avec leurs coûts, dégâts et portées.', titleEn: 'Armory', descriptionEn: 'Three archer tower levels in spring, with their costs, damage and range.' },
            { url: '/images/war-seasons-v3-coop.webp', title: 'Coopération', description: 'Deux joueurs se retrouvent avec un code pour défendre le même château et partager leur or.', titleEn: 'Co-op lobby', descriptionEn: 'Two players use a room code to defend one castle with a shared gold reserve.' },
            { url: '/images/war-seasons-v3-versus.webp', title: 'Duel à Nordheim', description: 'Avant le duel, Nordheim, duché de l’Hiver éternel, dévoile ses trois chemins et la Veilleuse des glaces.', titleEn: 'Duel in Nordheim', descriptionEn: 'Before the duel, Nordheim, Duchy of Endless Winter, reveals its three paths and ice guardian.' },
            { url: '/images/war-seasons-v3-classement.webp', title: 'Classement', description: 'Le classement de Nordheim compare la dernière vague atteinte par chaque joueur. Les pseudos sont masqués.', titleEn: 'Leaderboard', descriptionEn: 'The Nordheim leaderboard compares the last wave reached by each player. Usernames are hidden.' },
            { url: '/images/war-seasons-v3-printemps.webp', title: 'Valfleur au printemps', description: 'À Valfleur, duché du Printemps béni, les deux ponts du château ouvrent autant de fronts à défendre.', titleEn: 'Valfleur in spring', descriptionEn: 'In Valfleur, Duchy of Blessed Spring, the two bridges leading to the castle create two fronts to defend.' },
        ],
    },
    {
        id: 8,
        slug: 'kcd-formes-v2',
        highlight: { value: '100+', label: 'tests automatisés', note: 'Les règles de combat se testent seules, sans interface, sans Spring et sans base de données.' },
        highlightEn: { value: '100+', label: 'automated tests', note: 'Combat rules are tested on their own, with no interface, no Spring and no database.' },
        annotatedShot: {
            url: '/images/war-seasons-printemps.jpg', width: 1600, height: 1000,
            alt: 'Une partie de War Seasons à Valfleur, au printemps : tours, vagues d’ennemis et panneau d’évolution des tours.',
            caption: 'Une partie en solo à Valfleur, au printemps.',
            marks: [
                { x: 75, y: 10.4, label: 'Solo, coop et duel 1v1 en temps réel.' },
                { x: 83.4, y: 29, label: 'Cinq tours qui évoluent, avec leurs dégâts, leur portée et leur cadence.' },
                { x: 10.6, y: 19, label: 'Décor et météo de saison, propres à chaque duché.' },
            ],
        },
        annotatedShotEn: {
            url: '/images/war-seasons-printemps.jpg', width: 1600, height: 1000,
            alt: 'A War Seasons game in Valfleur, in spring: towers, enemy waves and the tower upgrade panel.',
            caption: 'A solo game in Valfleur, in spring.',
            marks: [
                { x: 75, y: 10.4, label: 'Solo, co-op and real-time 1v1.' },
                { x: 83.4, y: 29, label: 'Five towers that upgrade, each with its damage, range and rate of fire.' },
                { x: 10.6, y: 19, label: 'Seasonal scenery and weather, specific to each duchy.' },
            ],
        },
        previousVersionId: 1,
        title: 'War Seasons — V2 · Phaser',
        caseStudy: {
            need: 'Faire passer mon projet fil rouge d’un prototype d’école à un vrai jeu en ligne : robuste, maintenable et avec sa propre identité visuelle.',
            role: 'Seul sur tout le projet, de l’architecture au déploiement, jusqu’à la direction artistique.',
            result: 'Jeu en ligne sur **kcd-formes.fr** : solo, duel 1v1 et coop en temps réel dans quatre duchés, un par saison. Chaque mise à jour est déployée automatiquement une fois les tests passés.',
            challenge: 'Ma première **architecture hexagonale** : isoler les règles du jeu dans un domaine en Java pur, couvert par **100+ tests**, puis y raccorder le solo et le multijoueur. Ensuite, des **règles saisonnières** (crues, grêle, boue, brume) écrites une seule fois dans le domaine et partagées par le solo et le moteur temps réel.',
        },
        caseStudyEn: {
            need: 'Turn my capstone project from a school prototype into a real online game: robust, maintainable and with its own visual identity.',
            role: 'Solo on the whole project, from architecture to deployment, all the way to the art direction.',
            result: 'Live at **kcd-formes.fr**: solo, real-time 1v1 duel and co-op across four duchies, one per season. Every update is deployed automatically once the tests pass.',
            challenge: 'My first **hexagonal architecture**: isolating the game rules in a pure Java domain covered by **100+ tests**, then connecting solo and multiplayer to it. Then **seasonal rules** (floods, hail, mud, fog) written once in the domain and shared by solo play and the real-time engine.',
        },
        shortDescription: 'Mon fil rouge devenu un vrai jeu : tower defense en architecture hexagonale, quatre duchés saisonniers, multijoueur temps réel, en production sur mon VPS.',
        shortDescriptionEn: 'My capstone turned into a real game: a hexagonal-architecture tower defense with four seasonal duchies and real-time multiplayer, in production on my own VPS.',
        description: 'Reprise de mon **projet fil rouge de Licence Pro** (anciennement KCD Formes), entièrement réarchitecturée puis devenue **War Seasons** : un tower defense médiéval-fantasy en ligne.\n\n' +
            '- **Architecture hexagonale** (ports & adapters) : le domaine métier (tours, ennemis, vagues, économie, terrain saisonnier) est isolé des détails techniques (JPA/PostgreSQL, REST, WebSocket).\n' +
            '- **Quatre duchés, quatre saisons** : à Valfleur, au printemps, le château est au milieu d\'un lac et des **crues** neutralisent les tours d\'une berge ; la **grêle** rend les ennemis plus vulnérables. À Akagane, en automne, la **boue** ralentit les ennemis (sauf les géants) et la **brume** réduit la portée des tours ; toutes deux changent de place à chaque vague.\n' +
            '- **Simulation côté serveur** : les vagues sont résolues sur le serveur puis rejouées à l\'écran ; les règles saisonnières sont partagées par le solo et le moteur temps réel. **100+ tests** unitaires et un **harnais d\'équilibrage multi-graines**.\n' +
            '- **Multijoueur temps réel (WebSocket/STOMP)** : **Versus 1v1** (envoi d\'ennemis chez l\'adversaire, aperçu live de sa grille) et **Coop** ; chat de match et tutoriel contextuel.\n' +
            '- **Frontend Next.js / TypeScript + Phaser** : 5 tours avec évolution et modes de ciblage, boss à capacités, paliers de bonus, classement par duché ; météo animée (pluie, grêle, crues, brume) et décor de saison trié en profondeur.\n' +
            '- **Direction artistique** : accueil animé en Canvas (ennemis en marche, tirs des tours, catapultes, météo de chaque saison), connexion sur un étendard qui se déroule, blason et charte unifiée sur tout le jeu.\n' +
            '- **DevOps** : Docker multi-stage, reverse-proxy Traefik partagé entre mes projets, HTTPS Let\'s Encrypt auto-renouvelé, **CI/CD GitHub Actions** (déploiement automatique sur mon VPS OVH une fois les tests passés) et **banc de performance** de la scène de jeu.\n\n' +
            'Cette version Phaser reste jouable sur téléphone et tablette. Sur ordinateur, le lien ouvre la version classique. Les captures datent de décembre 2026 : les menus et les décors ont changé depuis, et chaque carte porte maintenant le nom de son duché.',
        descriptionEn: 'A full re-architecture of my **Licence Pro capstone game** (formerly KCD Formes), now **War Seasons**: an online medieval-fantasy tower defense.\n\n' +
            '- **Hexagonal architecture** (ports & adapters): the business domain (towers, enemies, waves, economy, seasonal terrain) is isolated from technical details (JPA/PostgreSQL, REST, WebSocket).\n' +
            '- **Four duchies, four seasons**: in Valfleur, in spring, the castle stands in the middle of a lake and **floods** disable the towers on one bank; **hail** makes enemies more vulnerable. In Akagane, in autumn, **mud** slows enemies (except giants) and **fog** cuts tower range; both move every wave.\n' +
            '- **Server-side simulation**: waves are resolved on the server then replayed on screen; seasonal rules are shared by solo play and the real-time engine. **100+ unit tests** and a **multi-seed balancing harness**.\n' +
            '- **Real-time multiplayer (WebSocket/STOMP)**: **Versus 1v1** (send enemies to your opponent, live view of their grid) and **Co-op**; in-match chat and contextual tutorial.\n' +
            '- **Next.js / TypeScript + Phaser frontend**: 5 towers with upgrades and targeting modes, boss abilities, bonus milestones, per-duchy leaderboard; animated weather (rain, hail, floods, fog) and depth-sorted seasonal scenery.\n' +
            '- **Art direction**: animated Canvas homepage (marching enemies, tower shots, catapults, weather for each season), login on a banner that unrolls, a crest and one visual system across the whole game.\n' +
            '- **DevOps**: multi-stage Docker, a Traefik reverse proxy shared by my projects, auto-renewed Let\'s Encrypt HTTPS, **GitHub Actions CI/CD** (automatic deployment to my OVH VPS once the tests pass) and a **performance bench** for the game scene.\n\n' +
            'This Phaser version remains playable on phones and tablets. On desktop, the link opens the classic version. The screenshots date from December 2026: menus and scenery have changed since, and each map now carries the name of its duchy.',
        tech: ['Next.js', 'TypeScript', 'Phaser', 'Spring Boot', 'Java', 'WebSocket', 'PostgreSQL', 'Docker', 'CI/CD', 'Architecture hexagonale', 'Canvas'],
        image: '/images/war-seasons-accueil.jpg',
        links: {
            demo: 'https://kcd-formes.fr/?version=phaser',
            github: 'https://github.com/hachwilliam89-spec/kcd-formes-v2',
        },
        screenshots: [
            { url: '/images/war-seasons-accueil.jpg', title: 'Accueil', description: 'Carte de guerre animée en Canvas : ennemis en marche sur les routes, tirs des tours, catapultes et météo de chaque saison. La connexion se déroule sur un étendard.', titleEn: 'Homepage', descriptionEn: 'Animated Canvas war map: enemies marching on the roads, tower shots, catapults and weather for each season. Login unrolls on a banner.' },
            { url: '/images/war-seasons-cartes.jpg', title: 'Choix du duché', description: 'Quatre duchés, un par saison, chacun avec un aperçu réel du champ de bataille, une phrase et un niveau de difficulté.', titleEn: 'Choose a duchy', descriptionEn: 'Four duchies, one per season, each with a real preview of the battlefield, one sentence and a difficulty level.' },
            { url: '/images/war-seasons-printemps.jpg', title: 'Valfleur, duché du Printemps béni', description: 'Château au milieu du lac, attaqué par quatre voies qui convergent sur deux ponts, ici sous la grêle qui rend les ennemis plus vulnérables. Toutes les trois vagues, une crue noie une berge et neutralise ses tours.', titleEn: 'Valfleur, Duchy of Blessed Spring', descriptionEn: 'A castle in the middle of a lake, attacked by four lanes converging on two bridges, here under hail that makes enemies more vulnerable. Every three waves, a flood submerges one bank and disables its towers.' },
            { url: '/images/war-seasons-automne.jpg', title: 'Akagane, duché de l’Automne écarlate', description: 'Serpentin coupé par un raccourci. La boue ralentit les ennemis (sauf les géants) et la brume réduit la portée des tours ; elles changent de place à chaque vague.', titleEn: 'Akagane, Duchy of Scarlet Autumn', descriptionEn: 'A serpentine path cut by a shortcut. Mud slows enemies (except giants) and fog cuts tower range; both move every wave.' },
            { url: '/images/war-seasons-hiver.jpg', title: 'Nordheim, duché de l’Hiver éternel', description: 'La route se divise en trois branches qui rejoignent le château par des angles différents : la défense doit couvrir chaque voie.', titleEn: 'Nordheim, Duchy of Endless Winter', descriptionEn: 'The road splits into three branches reaching the castle from different angles: the defense has to cover every lane.' },
            { url: '/images/war-seasons-coop.jpg', title: 'Salon coop', description: 'Créer une partie à deux et partager son code, ou rejoindre un ami, dans le duché de son choix.', titleEn: 'Co-op lobby', descriptionEn: 'Create a two-player game and share its code, or join a friend, in the duchy of your choice.' },
        ],
    },
    {
        id: 7,
        slug: 'xip-telecom',
        highlight: { value: '104', label: 'tests unitaires', note: 'En équipe de 4 : du lead entrant au rapport d’audit rattaché automatiquement à l’opportunité Odoo.' },
        highlightEn: { value: '104', label: 'unit tests', note: 'In a team of 4: from the incoming lead to the audit report attached automatically to the Odoo opportunity.' },
        annotatedShot: {
            url: '/images/xip-rapport.png', width: 2736, height: 1566,
            alt: 'Rapport d’audit télécom dans l’extranet XIP : informations de l’audit et sommaire des neuf étapes.',
            caption: 'Un rapport d’audit de démonstration.',
            marks: [
                { x: 80.4, y: 18.6, label: 'Statut de l’audit et nombre de questions posées.' },
                { x: 22.2, y: 71, label: 'Le questionnaire en neuf étapes, de l’identification à la synthèse.' },
                { x: 19, y: 43, label: 'Le rapport rejoint l’opportunité dans Odoo.' },
            ],
        },
        annotatedShotEn: {
            url: '/images/xip-rapport.png', width: 2736, height: 1566,
            alt: 'Telecom audit report in the XIP extranet: audit details and the nine-step outline.',
            caption: 'A demo audit report.',
            marks: [
                { x: 80.4, y: 18.6, label: 'Audit status and number of questions asked.' },
                { x: 22.2, y: 71, label: 'The nine-step questionnaire, from identification to summary.' },
                { x: 19, y: 43, label: 'The report is attached to the opportunity in Odoo.' },
            ],
        },
        title: 'XIP Telecom v2',
        caseStudy: {
            need: 'Une plateforme B2B de courtage télécom qui qualifie les prospects, prépare les rendez-vous et produit des rapports d’audit, synchronisés avec le CRM de l’entreprise.',
            role: 'En équipe de 4 : j’ai développé la couche d’agents IA, l’intégration Odoo, les rapports PDF et l’API documentée.',
            result: 'Un parcours complet, du lead entrant au rapport d’audit attaché automatiquement à l’opportunité Odoo, couvert par **104 tests** unitaires.',
            challenge: 'Faire **travailler ensemble plusieurs agents IA** et garder les données cohérentes entre plusieurs plateformes (application, Odoo, Nextcloud, n8n). Avec **n8n**, apprendre à agencer des briques plutôt qu’à coder.',
        },
        caseStudyEn: {
            need: 'A B2B telecom brokerage platform that qualifies prospects, prepares meetings and produces audit reports, all synced with the company CRM.',
            role: 'Team of 4: I developed the AI agent layer, the Odoo integration, the PDF reports and the documented API.',
            result: 'A complete flow, from inbound lead to an audit report automatically attached to the Odoo opportunity, covered by **104 unit tests**.',
            challenge: 'Getting **several AI agents to work together** and keeping data consistent across platforms (app, Odoo, Nextcloud, n8n). With **n8n**, learning to assemble building blocks rather than write code.',
        },
        shortDescription: 'Équipe de 4 : j’ai développé la couche d’agents IA, l’intégration Odoo, les rapports PDF et l’API documentée.',
        description: 'Projet réalisé **en équipe de 4** (Jira/Confluence, GitLab) sur une plateforme **B2B de courtage télécom** (monorepo pnpm). **Mes contributions :**\n\n' +
            '- **Couche d\'agents IA orchestrés** : Superviseur/Routeur (identification via LLM, extraction du payload, routage), SDR (scoring auto des prospects 1–5, accusé de réception), Business Developer (fiches de préparation avant RDV).\n' +
            '- **LLMProvider abstrait** (OpenAI, Anthropic, mock), table agent_runs pour la journalisation, convention transversale prompts/routes/schemas pour les 6 agents de l\'équipe.\n' +
            '- **Intégration Odoo CRM** via XML-RPC en fire-and-forget : prospects, contacts, opportunités et pièces jointes PDF.\n' +
            '- **Rapports d\'audit télécom** générés automatiquement (React PDF, stockage Nextcloud WebDAV).\n' +
            '- **API REST** documentée (OpenAPI + Swagger UI), documentation technique complète et **104 tests** unitaires (Vitest).',
        shortDescriptionEn: 'Team of 4: I developed the AI agent layer, Odoo integration, PDF reports and documented API.',
        descriptionEn: 'Team project (4 devs, Jira/Confluence, GitLab) on a **B2B telecom brokerage** platform (pnpm monorepo). **My contributions:**\n\n' +
            '- **Orchestrated AI agent layer**: Supervisor/Router (LLM-based target ID, payload extraction, routing), SDR (automated prospect scoring 1–5, acknowledgment), Business Developer (pre-meeting prep sheets).\n' +
            '- **Abstract LLMProvider** (OpenAI, Anthropic, mock), agent_runs audit-logging table, cross-cutting prompts/routes/schemas convention for the team\'s 6 agents.\n' +
            '- **Odoo CRM integration** via XML-RPC (fire-and-forget): prospects, contacts, opportunities and PDF attachments.\n' +
            '- **Telecom audit reports** auto-generated (React PDF, Nextcloud WebDAV storage).\n' +
            '- **REST API** documented (OpenAPI + Swagger UI), full technical docs and **104 unit tests** (Vitest).',
        tech: ['Next.js', 'TypeScript', 'Python', 'PostgreSQL', 'Docker', 'Drizzle ORM', 'OpenAI', 'Anthropic', 'Zod', 'n8n'],
        image: '/images/xip-home.png',
        screenshots: [
            { url: '/images/xip-home.png', title: 'Page d\'accueil', description: 'Site vitrine public de XIP Telecom, plateforme B2B de conseil et courtage télécom. Navigation vers les sections Solutions, Missions d\'audit, Recrutement BDI et l\'extranet via le bouton Login. Développé en Next.js avec design sobre et professionnel.', titleEn: 'Homepage', descriptionEn: 'Public landing page of XIP Telecom, a B2B telecom consulting and brokerage platform. Navigation to Solutions, Audit Missions, BDI Recruitment sections and the extranet via the Login button. Built with Next.js.' },
            { url: '/images/xip-prospect.png', title: 'Extranet BDI : Création de prospect', description: 'Interface de l\'extranet réservé aux Business Developers. Formulaire de qualification d\'un nouveau prospect : société, contact principal, email, téléphone, code postal, besoin télécom libre et statut (Qualifié/Non qualifié). À la soumission, le prospect est créé en base via Drizzle ORM et synchronisé en fire-and-forget vers Odoo CRM via XML-RPC.', titleEn: 'BDI Extranet: Prospect Creation', descriptionEn: 'Extranet interface for Business Developers. Prospect qualification form: company, main contact, email, phone, postal code, free-text telecom need and status (Qualified/Not qualified). On submit, the prospect is persisted via Drizzle ORM and synced to Odoo CRM via XML-RPC in a fire-and-forget pattern.' },
            { url: '/images/xip-audit.png', title: 'Questionnaire d\'audit télécom', description: 'Interface de saisie d\'un audit structuré en 9 étapes : Identification, Origine et objectifs, Infrastructure télécom, Téléphonie fixe, Téléphonie mobile, Internet et réseaux, WiFi/VPN/Sécurité, Messagerie et IT, Synthèse et actions. Barre de progression en temps réel (ici 100 %, 17/42 questions renseignées). Validation de l\'audit et génération du rapport PDF déclenchées depuis ce récapitulatif.', titleEn: 'Telecom Audit Questionnaire', descriptionEn: '9-step structured audit form: Identification, Origin & objectives, Telecom infrastructure, Fixed telephony, Mobile telephony, Internet & networks, WiFi/VPN/Security, Messaging & IT, Summary & actions. Real-time progress bar (here 100%, 17/42 questions filled). Audit validation and PDF report generation triggered from this summary.' },
            { url: '/images/xip-rapport.png', title: 'Rapport d\'audit : récapitulatif', description: 'Page de récapitulatif avant génération du PDF : informations client (société, contact, BDI affecté), statut de l\'audit, date et sommaire des 9 étapes. Le bouton "Générer / Télécharger le PDF" déclenche le moteur React PDF côté serveur et stocke le fichier sur Nextcloud via WebDAV, puis l\'attache automatiquement à l\'opportunité Odoo.', titleEn: 'Audit Report: Summary', descriptionEn: 'Pre-generation summary page: client info (company, contact, assigned BDI), audit status, date and 9-step outline. The "Generate / Download PDF" button triggers the React PDF engine server-side, stores the file on Nextcloud via WebDAV, and automatically attaches it to the Odoo opportunity.' },
            { url: '/images/xip-n8n.png', title: 'Orchestration n8n : Lead entrant', description: 'Workflow n8n publié "XIP – lead entrant – Orchestration" déclenché par webhook POST à chaque nouveau lead entrant. Pipeline en 4 nœuds : réception webhook → email interne de notification → email d\'accusé de réception au prospect → réponse webhook. Exécuté en 143ms en production, avec historique des exécutions (succès/erreurs) visible en temps réel.', titleEn: 'n8n Orchestration: Inbound Lead', descriptionEn: 'Published n8n workflow "XIP – inbound lead – Orchestration" triggered by a POST webhook on every new inbound lead. 4-node pipeline: webhook receiver → internal notification email → prospect acknowledgment email → webhook response. Executed in 143ms in production, with real-time execution history (success/errors).' },
            { url: '/images/xip-odoo.png', title: 'Synchronisation Odoo CRM', description: 'Opportunité synchronisée dans le pipeline Odoo CRM via XML-RPC en fire-and-forget. Champs personnalisés XIP injectés : Xip App Lead (UUID), Xip App Audit et Xip Audit Status ("Audit complete"). Deux rapports PDF d\'audit attachés automatiquement à l\'opportunité lors de la synchronisation, visibles dans la section Files.', titleEn: 'Odoo CRM Synchronization', descriptionEn: 'Opportunity synced into the Odoo CRM pipeline via XML-RPC in a fire-and-forget pattern. Custom XIP fields injected: Xip App Lead (UUID), Xip App Audit and Xip Audit Status ("Audit complete"). Two audit PDF reports automatically attached to the opportunity on sync, visible in the Files section.' },
        ],
    },
    {
        id: 1,
        slug: 'kcd-formes-v1',
        title: 'KCD Formes — V1',
        shortDescription: 'Jeu de tower defense médiéval en pixel art avec mode multijoueur asymétrique temps réel.',
        shortDescriptionEn: 'Medieval pixel art tower defense game with real-time asymmetric multiplayer, developed solo as the Licence Pro capstone project.',
        descriptionEn: '**Licence Pro capstone project**, designed and developed **entirely solo**. Geometric shapes govern every mechanic: area sets damage and HP, perimeter sets range and speed.\n\n' +
            '- **Java / Spring Boot backend** architected with the **Factory Method** pattern (enemy and shape creation).\n' +
            '- **Real-time asymmetric multiplayer** via **WebSocket/STOMP** (attacker vs. defender).\n' +
            '- **Next.js frontend**: animated pixel-art sprites, interactive grid, wave management.\n' +
            '- **Deployed** on university servers via a custom Docker Compose script.',
        description: '**Projet fil rouge de Licence Pro**, conçu et développé **en autonomie complète**. Les **formes géométriques** gouvernent toutes les mécaniques : l\'aire détermine les dégâts et les PV, le périmètre la portée et la vitesse.\n\n' +
            '- **Backend Java / Spring Boot** architecturé avec le pattern **Factory Method** (création des ennemis et des formes).\n' +
            '- **Multijoueur asymétrique temps réel** via **WebSocket/STOMP** (attaquant vs défenseur).\n' +
            '- **Frontend Next.js** : sprites pixel-art animés, grille interactive, gestion des vagues.\n' +
            '- **Déploiement** sur serveurs école via un script Docker Compose personnalisé.',
        tech: ['Next.js', 'Spring Boot', 'Java', 'WebSocket', 'Docker', 'MariaDB'],
        image: '/images/kcd-formes.jpg',
        screenshots: [
            { url: '/images/kcd-formes.jpg', title: 'Page d\'accueil', description: 'Menu principal avec modes Campagne Solo et Multijoueur, présentation des mécaniques de jeu', titleEn: 'Homepage', descriptionEn: 'Main menu with Solo Campaign and Multiplayer modes, and an introduction to the game mechanics' },
            { url: '/images/kcd-lobby.jpg', title: 'Lobby multijoueur', description: 'Écran de sélection du mode multijoueur asymétrique. Le joueur choisit son rôle : Défenseur (créer un lobby, protéger sa forteresse) ou Attaquant (rejoindre un lobby, assaillir la forteresse adverse). La communication entre les deux joueurs est gérée en temps réel via WebSocket/STOMP.', titleEn: 'Multiplayer lobby', descriptionEn: 'Asymmetric multiplayer selection screen. Players choose their role: Defender (create a lobby and protect the fortress) or Attacker (join a lobby and storm the opponent’s fortress). The two players communicate in real time through WebSocket/STOMP.' },
            { url: '/images/kcd-combat.jpg', title: 'Phase de combat', description: 'Grille de jeu avec ennemis animés, tourelles actives et barres de vie synchronisées en temps réel', titleEn: 'Combat phase', descriptionEn: 'Game grid with animated enemies, active turrets and health bars synchronised in real time' },
        ],
    },
    {
        id: 2,
        slug: 'recycle-dashboard',
        highlight: { value: '111', label: 'tests automatisés', note: 'Reprise personnelle de novembre 2026, vérifiée aussi par 7 scénarios d’intégration avec PostgreSQL, VROOM et OSRM.' },
        highlightEn: { value: '111', label: 'automated tests', note: 'Personal follow-up in November 2026, also checked with 7 integration scenarios using PostgreSQL, VROOM and OSRM.' },
        annotatedShot: {
            url: '/images/recycle-alerte-pe.png', width: 1440, height: 1000,
            alt: 'Réaffectation des clients d’une tournée annulée : trois tournées, une alerte de faisabilité et la carte des trajets.',
            caption: 'Réaffectation sur des clients fictifs.',
            marks: [
                { x: 18.6, y: 21.6, label: 'Avant validation, le planning est réévalué : capacité, horaires d’ouverture, fin de service.' },
                { x: 33, y: 25.4, label: 'La tournée en cause est signalée.' },
                { x: 25, y: 72.5, label: 'Les tournées sur la carte, avec les trajets calculés.' },
            ],
        },
        annotatedShotEn: {
            url: '/images/recycle-alerte-pe.png', width: 1440, height: 1000,
            alt: 'Reassigning the clients of a cancelled route: three routes, a feasibility alert and the route map.',
            caption: 'Reassignment on fictional clients.',
            marks: [
                { x: 18.6, y: 21.6, label: 'Before validation, the plan is re-checked: capacity, opening hours, end of service.' },
                { x: 33, y: 25.4, label: 'The route at fault is flagged.' },
                { x: 25, y: 72.5, label: 'Routes on the map, with the computed paths.' },
            ],
        },
        title: 'RecycleDashboard',
        caseStudy: {
            need: "Organiser les collectes de biodéchets et réaffecter les clients lorsqu’une tournée est annulée.",
            role: "Scrum Master et développeur au sein de l’équipe : création du nouveau planning de redistribution, interface Kanban, procédure d’évaluation (PE) et intégration de VROOM.",
            result: "Un planning de redistribution avec vues jour/semaine, suivi des tournées et gestion des clients sans tournée, relié à un parcours de réaffectation avec Kanban, carte et contrôles métier. Les captures présentent ces deux interfaces sur des clients fictifs.",
            challenge: "Respecter les horaires d’ouverture, le temps de collecte et la capacité des véhicules, puis réévaluer la faisabilité après chaque modification manuelle du planning.",
        },
        caseStudyEn: {
            need: "Organise bio-waste collections and reassign customers when a route is cancelled.",
            role: "Team Scrum Master and developer: created the new redistribution planning page, built the Kanban interface and evaluation procedure (PE), and contributed to VROOM integration.",
            result: "A redistribution planner with day/week views, route tracking and management of customers without a route, connected to a reassignment workflow with a Kanban board, map and business-rule checks. The screenshots show both interfaces with fictional customers.",
            challenge: "Respect opening hours, collection time and vehicle capacity, then reassess feasibility after each manual change to the schedule.",
        },
        shortDescription: 'Projet en équipe : Scrum Master et développeur du planning de redistribution, de l’optimisation des tournées et des API.',
        shortDescriptionEn: 'Team project: Scrum Master and developer of the redistribution planner, route optimisation integration and APIs.',
        descriptionEn: 'As **Scrum Master** I ran the ceremonies, managed the Jira backlog and coordinated sprints. Bio-waste collection management app; my dev contributions:\n\n' +
            '- **New redistribution planning page**: day/week views, expandable routes, week navigation and indicators for cancelled routes, completed redistributions and public holidays.\n' +
            '- **Planning interactions**: drag-and-drop between routes, vehicle assignment and a holding area for customers without a route. Kept the planning view consistent after redistribution was validated.\n' +
            '- **Evaluation Procedure (PE)** for routing with time windows (**VRPTW**): on time, definitively late or uncertain.\n' +
            '- Contributed to integrating **VROOM**, the route optimisation engine, and **OSRM** for road travel times.\n' +
            '- **Cancelled-tour redistribution** UI: **drag-and-drop** Kanban, 3 modes (client, full tour, full day).\n' +
            '- Full **database migration** Supabase → local Docker PostgreSQL (+ team guide).\n' +
            '- Developed **REST APIs** and their Swagger documentation.\n\n' +
            '**Personal local follow-up — November 2026.** I revisited an earlier draft with **Codex assistance** to strengthen schedule checks and preserve visits during reassignment. Verified with 111 automated tests and 7 integration scenarios using PostgreSQL, VROOM and OSRM.\n\n' +
            'The screenshots show this follow-up with **fictional data**. The final client delivery is a separate version whose source code is confidential.',
        description: '**Scrum Master** de l\'équipe : animation des cérémonies, gestion du backlog Jira, coordination des sprints. Application de **gestion de collecte de biodéchets** ; mes contributions côté développement :\n\n' +
            '- **Création du nouveau planning de redistribution** : vues jour/semaine, tournées dépliables, navigation entre les semaines et indicateurs de tournées annulées, redistribuées et de jours fériés.\n' +
            '- **Interactions du planning** : glisser-déposer entre tournées, affectation des véhicules et zone d’attente pour les clients sans tournée. Mise en cohérence du planning après validation d’une redistribution.\n' +
            '- **Procédure d’évaluation (PE)** pour les tournées à fenêtres horaires (**VRPTW**) : à l’heure, définitivement en retard ou incertain.\n' +
            '- Contribution à l’intégration de **VROOM**, moteur d’optimisation, et d’**OSRM** pour les temps de trajet routiers.\n' +
            '- **Interface de redistribution** des tournées annulées : Kanban **drag-and-drop**, 3 modes (client, tournée, journée).\n' +
            '- **Migration** complète Supabase → PostgreSQL Docker local (+ guide pour l\'équipe).\n' +
            '- Développement d’**API REST** et de leur documentation Swagger.\n\n' +
            '**Reprise personnelle locale — novembre 2026.** J’ai repris une ancienne ébauche avec **l’assistance de Codex** pour renforcer les contrôles du planning et préserver les visites lors des réaffectations. Vérification par 111 tests automatisés et 7 scénarios d’intégration avec PostgreSQL, VROOM et OSRM.\n\n' +
            'Les captures présentent cette reprise sur **données fictives**. La version finale livrée au client est distincte et son code reste confidentiel.',
        tech: ['Next.js', 'TypeScript', 'PostgreSQL', 'Docker', 'VROOM', 'OSRM', 'Leaflet', 'Jest'],
        image: '/images/recycle-proposition.png',
        imageKind: 'screenshot',
        screenshots: [
            {
                url: '/images/recycle-planning-semaine-v2.jpg',
                title: 'Planning de redistribution — vue semaine', titleEn: 'Redistribution planner — week view',
                description: 'Le nouveau planning que j’ai développé : navigation entre les semaines, véhicules disponibles et suivi des tournées par jour. La tournée annulée du lundi donne accès à la redistribution. Reprise locale sur données fictives.',
                descriptionEn: 'The new planner I developed: week navigation, available vehicles and daily route tracking. Monday’s cancelled route provides access to redistribution. Local follow-up with fictional data.',
            },
            {
                url: '/images/recycle-planning-jour.png',
                title: 'Planning de redistribution — vue jour', titleEn: 'Redistribution planner — day view',
                description: 'Le détail du mardi affiche les trois véhicules, les clients affectés et les distances et temps routiers calculés par OSRM. Ces temps de trajet excluent la durée des collectes. Démonstration locale sur données fictives.',
                descriptionEn: 'Tuesday’s detail shows the three vehicles, assigned customers and road distances and travel times calculated by OSRM. Travel times exclude collection service time. Local demonstration with fictional data.',
            },
            {
                url: '/images/recycle-proposition.png',
                title: '1. Proposer une redistribution', titleEn: '1. Propose a reassignment',
                description: 'Démonstration locale, données fictives. VROOM réaffecte les deux clients de la tournée annulée en tenant compte des quatre visites existantes. Le Kanban affiche les charges et la carte les itinéraires OSRM.',
                descriptionEn: 'Local demonstration with fictional data. VROOM reassigns the cancelled route’s two customers while accounting for four existing visits. The Kanban shows vehicle loads and the map displays OSRM routes.',
            },
            {
                url: '/images/recycle-alerte-pe.png',
                title: '2. Détecter un horaire incompatible', titleEn: '2. Detect a time-window conflict',
                description: 'Après un déplacement au clavier, l’Atelier du Canal passe en deuxième position. Le recalcul détecte que la collecte ne peut plus finir avant sa fermeture : alerte PE et validation bloquée. Données fictives.',
                descriptionEn: 'After a keyboard move, Atelier du Canal becomes the second stop. Recalculation detects that collection can no longer finish before closing: a PE warning appears and validation is blocked. Fictional data.',
            },
            {
                url: '/images/recycle-validation.png',
                title: '3. Confirmer le planning corrigé', titleEn: '3. Confirm the corrected schedule',
                description: 'Le client est remis en premier et le planning est réévalué. La confirmation devient disponible ; le serveur contrôle à nouveau les contraintes avant d’enregistrer les visites dans PostgreSQL. Démonstration locale.',
                descriptionEn: 'The customer is moved back to the first stop and the schedule is reassessed. Confirmation becomes available; the server checks the constraints again before saving visits in PostgreSQL. Local demonstration.',
            },
        ],
    },
    {
        id: 3,
        slug: 'miyazaki-garden',
        previousVersionId: 6,
        title: 'Miyazaki Garden V2',
        caseStudy: {
            need: "Faire évoluer mon premier site consacré à Miyazaki vers une application avec comptes membres, favoris et avis.",
            role: "Conception et développement de la refonte, du frontend Next.js à la base PostgreSQL et au déploiement.",
            result: "Une application en ligne avec authentification, favoris, notes et avatars, dans un univers visuel inspiré de Ghibli.",
            challenge: "Repenser mon projet PHP/MySQL avec Next.js et TypeScript, intégrer les données de l’API Ghibli et leur traduction, et valider les données saisies par les membres.",
        },
        caseStudyEn: {
            need: "Evolve my first Miyazaki website into an app with member accounts, favourites and reviews.",
            role: "Designed and developed the rewrite, from the Next.js frontend to the PostgreSQL database and deployment.",
            result: "A live app with authentication, favourites, ratings and avatars, with a Ghibli-inspired visual identity.",
            challenge: "Rebuild my PHP/MySQL project with Next.js and TypeScript, integrate and translate Ghibli API data, and validate member input.",
        },
        shortDescription: 'Refonte complète en Next.js : authentification, favoris, avis et design Ghibli immersif.',
        shortDescriptionEn: 'Full Next.js rewrite, secure authentication, favorites, ratings and immersive Studio Ghibli design.',
        descriptionEn: 'Full rewrite of my **PHP/MySQL** capstone into a modern **Next.js / TypeScript / PostgreSQL** stack. Entirely designed and implemented:\n\n' +
            '- **Secure authentication** with NextAuth.\n' +
            '- **Favorites and ratings** (out of 10), avatar upload via Vercel Blob.\n' +
            '- **Automatic translation** of Ghibli API data.\n' +
            '- **Hardened security**: Zod validation, XSS sanitization, strict HTTP headers.\n' +
            '- **Immersive poetic design**, deployed on Vercel with Neon PostgreSQL.',
        description: 'Refonte complète de mon fil rouge **PHP/MySQL** vers une stack moderne **Next.js / TypeScript / PostgreSQL**. Application conçue et implémentée intégralement :\n\n' +
            '- **Authentification sécurisée** avec NextAuth.\n' +
            '- **Favoris et avis** (notation sur 10), upload d\'avatar via Vercel Blob.\n' +
            '- **Traduction automatique** des données de l\'API Ghibli.\n' +
            '- **Sécurité renforcée** : validation Zod, sanitisation XSS, headers HTTP stricts.\n' +
            '- **Design poétique immersif**, déployé sur Vercel avec Neon PostgreSQL.',
        tech: ['Next.js', 'React', 'Tailwind CSS', 'Prisma', 'PostgreSQL', 'JavaScript', 'TypeScript'],
        image: '/images/miyazaki-garden-v2.jpg',
        links: {
            demo: 'https://miyazaki-garden-nextjs.vercel.app',
            github: 'https://github.com/hachwilliam89-spec/miyazaki-garden-nextjs',
        },
        screenshots: [
            { url: '/images/miyazaki-v2-1.jpg', title: 'Page d\'accueil', description: 'Carrousel des meilleurs films, bandeau défilant avec reflet et design Ghibli', titleEn: 'Homepage', descriptionEn: 'Carousel of the top films, scrolling banner with a reflection effect and Ghibli-inspired design' },
            { url: '/images/miyazaki-v2-2.jpg', title: 'À propos', description: 'Page sur l\'histoire du studio', titleEn: 'About', descriptionEn: 'Page about the history of the studio' },
            { url: '/images/miyazaki-v2-3.jpg', title: 'Profil membre', description: 'Page de membre avec liste des films favoris', titleEn: 'Member profile', descriptionEn: 'Member page with a list of favourite films' },
        ],
    },
    {
        id: 4,
        slug: 'cos-strasbourg',
        title: 'COS Strasbourg',
        caseStudy: {
            need: "Permettre aux étudiants de déposer leurs documents et aux encadrants de les annoter et de suivre leur progression.",
            role: "Développement en équipe pour COS Strasbourg : annotations dans le navigateur, notifications email et interface conforme à la charte du client.",
            result: "Des documents annotables dans le navigateur et des notifications liées aux étapes du suivi : dépôt, validation et annotation.",
            challenge: "Rendre les mémoires DOCX annotables sans plugin externe : conversion en HTML avec Mammoth et ajout d’un menu de surlignage et d’annotation.",
        },
        caseStudyEn: {
            need: "Let students submit documents and supervisors annotate them and track their progress.",
            role: "Team development for COS Strasbourg: in-browser annotation, email notifications and an interface following the client’s brand guidelines.",
            result: "Documents that can be annotated in the browser, with notifications for submission, validation and annotation.",
            challenge: "Make DOCX dissertations annotatable without an external plugin: convert them to HTML with Mammoth and add a highlighting and annotation menu.",
        },
        shortDescription: 'Projet client en équipe : j’ai développé les annotations de documents, les notifications email et le design de l’interface.',
        shortDescriptionEn: 'Client team project: I built document annotation, automated email notifications and the interface design.',
        descriptionEn: 'Team project for a **real client** (COS Strasbourg). I owned three main areas:\n\n' +
            '- **In-browser document annotation**: DOCX→HTML conversion (Mammoth) + context menu to highlight/annotate dissertations, no external plugin.\n' +
            '- **Automated email notifications** (Brevo API) triggered on each key workflow action (upload, validation, annotation).\n' +
            '- **Interface design**: strict adherence to the client\'s brand guidelines, visual consistency and responsive design.',
        description: 'Projet **en équipe pour un client réel** (COS Strasbourg). J\'ai pris en charge trois axes :\n\n' +
            '- **Annotation de documents** dans le navigateur : conversion DOCX→HTML (Mammoth) + menu contextuel de surlignage/annotation des mémoires, sans plugin externe.\n' +
            '- **Notifications email automatiques** (API Brevo) déclenchées à chaque action clé du workflow (dépôt, validation, annotation).\n' +
            '- **Design de l\'interface** : respect strict de la charte client, cohérence visuelle et responsive.',
        tech: ['Next.js', 'Prisma', 'Docker', 'Tailwind CSS'],
        image: '/images/cos-strasbourg.jpg',
        screenshots: [
            { url: '/images/cos-1.jpg', title: 'Système d\'annotations', description: 'Interface annotations côté Encadrant', titleEn: 'Annotation system', descriptionEn: 'Annotation interface for supervisors' },
            { url: '/images/cos-2.jpg', title: 'Création d\'utilisateur', description: 'Interface de création des utilisateurs', titleEn: 'User creation', descriptionEn: 'Interface for creating users' },
            { url: '/images/cos-3.jpg', title: 'Dépôt des documents', description: 'Interface de dépôt des documents côté Etudiant', titleEn: 'Document submission', descriptionEn: 'Document submission interface for students' },
            { url: '/images/cos-4.jpg', title: 'Profil Etudiant', description: 'Espace des données personnelles des étudiants', titleEn: 'Student profile', descriptionEn: 'Student personal details page' },
        ],
    },
    {
        id: 5,
        slug: 'evaluation-rh',
        title: 'Evaluation RH',
        caseStudy: {
            need: "Permettre la création et la gestion de questionnaires d’évaluation RH pour plusieurs sociétés.",
            role: "Développeur backend NestJS au sein d’une équipe, avec conventions de code et revues de contributions.",
            result: "Des endpoints REST pour le système d’évaluation, avec validation des données, gestion des erreurs et documentation Swagger.",
            challenge: "Intégrer mes contributions dans l’architecture de l’équipe : séparer contrôleurs, services et accès aux données, et appliquer les retours des revues de code.",
        },
        caseStudyEn: {
            need: "Support creating and managing HR evaluation surveys for multiple companies.",
            role: "NestJS backend developer in a team using shared coding conventions and code reviews.",
            result: "REST endpoints for the evaluation system, with input validation, error handling and Swagger documentation.",
            challenge: "Fit my contributions into the team’s architecture: separate controllers, services and data access, and apply code review feedback.",
        },
        shortDescription: 'Projet en équipe : développement du backend NestJS, des endpoints API et de leur documentation Swagger.',
        shortDescriptionEn: 'Team project: I developed NestJS backend endpoints and Swagger API documentation for an HR evaluation system.',
        descriptionEn: 'Company project built **in a team** in a demanding professional environment (strict quality standards, regular **code reviews**). My contribution focused on the **NestJS backend**:\n\n' +
            '- **OOP REST API endpoints**: typed DTOs + class-validator, NestJS decorators, dependency injection.\n' +
            '- Clear **separation of concerns** (controllers / services / repositories).\n' +
            '- **Swagger documentation** and robust error handling (appropriate HTTP exceptions).\n\n' +
            'Taught me to work with **strict code conventions**, **reviewed PRs** and a real backend architecture.',
        description: 'Projet **d\'entreprise en équipe**, environnement pro exigeant (standards de qualité, **revues de code** régulières). Contribution centrée sur le **backend NestJS** :\n\n' +
            '- **Endpoints API REST en POO** : DTOs typés + class-validator, décorateurs NestJS, injection de dépendances.\n' +
            '- **Séparation des responsabilités** claire (controllers / services / repositories).\n' +
            '- **Documentation Swagger** et gestion robuste des erreurs (exceptions HTTP appropriées).\n\n' +
            'M\'a appris à travailler avec des **conventions strictes**, des **PR reviewées** et une vraie architecture backend.',
        tech: ['React', 'Node.js', 'NestJS', 'PostgreSQL', 'Prisma ORM', 'Docker', 'API REST', 'Swagger', 'shadcn/ui'],
        image: '/images/evaluation-rh.jpg',
        screenshots: [
            { url: '/images/rh-1.jpg', title: 'Gestion des sociétés', description: 'Dashboard de gestion des sociétés par l\'Administrateur Général', titleEn: 'Company management', descriptionEn: 'Company management dashboard for the General Administrator' },
            { url: '/images/rh-2.jpg', title: 'Gestion des sondages', description: 'Interface de création et gestion des sondages', titleEn: 'Survey management', descriptionEn: 'Interface for creating and managing surveys' },
            { url: '/images/rh-3.jpg', title: 'Gestion des questions', description: 'Interface de création et gestion des questions', titleEn: 'Question management', descriptionEn: 'Interface for creating and managing questions' },
            { url: '/images/rh-4.jpg', title: 'Gestion des répondants', description: 'Interface de création et gestion des répondants', titleEn: 'Respondent management', descriptionEn: 'Interface for creating and managing respondents' },
            { url: '/images/rh-5.jpg', title: 'Sondage', description: 'Exemple de Sondage', titleEn: 'Survey', descriptionEn: 'Example of a survey' },
        ],
    },
    {
        id: 6,
        slug: 'miyazaki-garden-v1',
        title: 'Miyazaki-Garden',
        shortDescription: 'Site exposant les oeuvres du réalisateur avec un design rappelant le studio Ghibli.',
        shortDescriptionEn: 'Site showcasing Miyazaki\'s films with an immersive Studio Ghibli-inspired design, sound atmosphere and member area.',
        descriptionEn: '**First capstone project** in **native PHP/MySQL**: a showcase site dedicated to Hayao Miyazaki\'s universe.\n\n' +
            '- **MVC architecture** in PHP, SQL queries, session management.\n' +
            '- **CSS animations**, immersive sound atmosphere and **member area**.\n' +
            '- Starting point of my **career transition** — the foundations for the Next.js V2.',
        description: '**Premier projet fil rouge** en **PHP/MySQL natif** : site vitrine dédié à l\'univers de Hayao Miyazaki.\n\n' +
            '- **Architecture MVC** en PHP, requêtes SQL, gestion des sessions.\n' +
            '- **Animations CSS**, ambiance sonore immersive et **espace membre**.\n' +
            '- Point de départ de ma **reconversion** — les bases sur lesquelles j\'ai construit la V2 en Next.js.',
        tech: ['Javascript', 'PHP', 'HTML', 'CSS'],
        image: '/images/miyazaki-garden.jpg',
        screenshots: [
            { url: '/images/miyazaki-1.jpg', title: 'Page d\'accueil', description: 'Interface immersive', titleEn: 'Homepage', descriptionEn: 'Immersive interface' },
            { url: '/images/miyazaki-2.jpg', title: 'Page de connexion', description: 'Page de connexion pour accéder à son espace membre', titleEn: 'Login page', descriptionEn: 'Login page for the member area' },
        ],
    },
];

const previousIds = new Set(projects.map(project => project.previousVersionId));
export const currentProjects = projects.filter(project => !previousIds.has(project.id));

/** La grille affiche une carte par projet. Les trois étapes du jeu ont chacune une URL. */
export const publicProjects = projects.filter(project =>
    currentProjects.includes(project) || project.slug.startsWith('kcd-formes-v'));

export function projectVersions(project: Project) {
    const versions = [project];
    while (true) {
        const previous = projects.find(item => item.id === versions.at(-1)?.previousVersionId);
        if (!previous || versions.includes(previous)) return versions;
        versions.push(previous);
    }
}

export function projectPath(project: Project) {
    const page = publicProjects.includes(project) ? project : currentProjects.find(item => projectVersions(item).includes(project));
    return `/projets/${page?.slug ?? project.slug}`;
}

/** Aperçu de la fiche sur les réseaux, généré par scripts/partage-projets.mjs. */
export function projectShareImage(project: Project) {
    return `/partage/${project.slug}.jpg`;
}
