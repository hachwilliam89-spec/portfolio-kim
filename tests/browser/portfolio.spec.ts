import { test, expect, type Page, type Request } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
        localStorage.setItem('ambiance-son', 'off');
        // Sous Linux, scrollbar-gutter réserve 15 px même quand Playwright masque la barre. Sur Mac et sur téléphone, elle flotte.
        const sheet = new CSSStyleSheet();
        sheet.replaceSync('html { scrollbar-gutter: auto !important; }');
        document.adoptedStyleSheets = [sheet];
    });
    page.on('pageerror', error => { throw error; });
});

/**
 * Ouvre une page et laisse finir le préchargement de l'accueil avant d'en partir ou de la recharger : s'il est coupé par la
 * navigation, WebKit le refuse et le signale comme une erreur. `networkidle` ne suffit pas : sur une machine lente,
 * il arrive avant que la requête ne parte.
 */
async function openCalm(page: Page, path: string) {
    let started = 0, settled = 0, last = 0;
    const prefetch = (request: Request) => request.url().includes('_rsc=');
    const settle = (request: Request) => { if (prefetch(request)) { settled++; last = Date.now(); } };
    page.on('request', request => { if (prefetch(request)) started++; });
    page.on('requestfinished', settle);
    page.on('requestfailed', settle);
    await page.goto(path);
    // Une réponse peut en appeler une autre : on attend une demi-seconde de calme après la dernière.
    await expect.poll(() => started > 0 && started === settled && Date.now() - last > 500).toBe(true);
}

test('la fiche se prépare au survol, se partage et rend le focus', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', request => {
        if (request.url().includes('/api/projects/')) requests.push(request.url());
    });
    const settled: string[] = [];
    const settle = (request: Request) => {
        if (request.url().includes('/api/projects/')) settled.push(request.url());
    };
    page.on('requestfinished', settle);
    page.on('requestfailed', settle);
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
            value: { writeText: async (value: string) => sessionStorage.setItem('copie', value) },
        });
    });
    await openCalm(page, '/');
    await page.getByRole('button', { name: 'Switch to English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    // Pip n'apparaît qu'une fois React actif : avant, le survol de la carte serait perdu.
    await page.locator('[data-pip-pose]').waitFor();
    const card = page.locator('[data-project-card]').filter({ has: page.locator('a[href="/en/projets/trame"]') });
    const link = card.locator('.paper-project-link');
    await card.locator('.project-cover').hover();
    await expect.poll(() => requests.length).toBe(1);
    await link.focus();
    await page.keyboard.press('Enter');
    const dialog = page.locator('dialog[open]').first();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Copy link' }).click();
    await expect(dialog.getByRole('status')).toContainText('Link copied');
    expect(await page.evaluate(() => sessionStorage.getItem('copie'))).toBe('https://www.wkhach.dev/en/projets/trame');
    expect(requests).toHaveLength(1);
    await page.keyboard.press('Escape');
    await expect(link).toBeFocused();
    // Selon le navigateur, le focus rendu au lien prépare de nouveau la fiche. Quitter la carte annule ce qui n'a pas
    // commencé. Une requête déjà partie doit finir avant la navigation : WebKit signalerait sa coupure comme une erreur.
    await page.mouse.move(0, 0);
    await link.blur();
    await expect.poll(() => requests.length - settled.length).toBe(0);
    await page.goto('/en/projets/trame');
    await expect(page.locator('h1')).toContainText('Trame');
});

test('un chargement lent est annulable et une panne conserve la fiche publique', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-pip-pose]').waitFor();
    let release!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/api/projects/trame', async route => {
        await pending;
        await route.fulfill({ status: 503 });
    });
    const link = page.locator('.paper-project-link[href="/projets/trame"]');
    await link.click();
    await expect(link).toHaveAttribute('aria-busy', 'true');
    await page.keyboard.press('Escape');
    await expect(link).not.toHaveAttribute('aria-busy');
    release();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await link.click();
    await expect(page).toHaveURL(/\/projets\/trame$/);
});

test('sur mobile le refus du presse-papiers laisse un lien sélectionnable', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
    await page.goto('/');
    await page.locator('.paper-project-link[href="/projets/trame"]').click();
    await page.getByRole('button', { name: 'Copier le lien' }).click();
    await expect(page.getByLabel('Lien à copier')).toHaveValue('https://www.wkhach.dev/projets/trame');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('Pip réagit au défilement et le torii ouvre les cinq défis sur une vraie 404', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    const pip = page.locator('[data-pip-pose]');
    await expect(pip).toBeVisible();
    const before = await pip.getAttribute('data-pip-pose');
    await page.mouse.wheel(0, 900);
    await expect(pip).not.toHaveAttribute('data-pip-pose', before!);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => window.scrollTo(0, 0));
    const passage = page.waitForResponse(response => response.request().isNavigationRequest() &&
        response.url().includes('/passage-du-tanuki?jeu=1'));
    await page.getByRole('link', { name: 'Un passage secret' }).press('Enter');
    expect((await passage).status()).toBe(404);
    await expect(page.locator('[data-defi]')).toHaveCount(5);
    for (const name of ['cache', 'bonneteau', 'grimaces', 'pas']) {
        await page.locator(`[data-defi="${name}"]`).click();
        await expect(page.locator('.sumi-panel[data-playing] h2')).toBeVisible();
        await page.getByRole('button', { name: /Changer de défi/ }).click();
    }
    await page.locator('[data-defi="dragon"]').click();
    const flight = page.locator('.dragon-game');
    await expect(flight).toHaveAttribute('data-stage', 'title', { timeout: 13000 });
    await flight.getByRole('button', { name: 'Retour chez Sumi' }).click();
    await expect(page.locator('[data-defi]')).toHaveCount(5);
    await expect(page.locator('[data-defi="dragon"]')).toBeFocused();
});

test('le menu du Dragon céleste se parcourt au clavier, puis la pause reprend après un décompte', async ({ page }) => {
    await page.goto('/passage-du-tanuki?jeu=1');
    await page.locator('[data-defi="dragon"]').click();
    const flight = page.locator('.dragon-game');
    await expect(flight).toHaveAttribute('data-stage', 'title', { timeout: 13000 });
    await expect(flight.getByRole('button', { name: /^Jouer/ })).toBeFocused();
    for (const name of [/^Ciels/, /^Difficulté/, 'Commandes']) {
        await page.keyboard.press('ArrowDown');
        await expect(flight.getByRole('button', { name })).toBeFocused();
    }
    await page.keyboard.press('Enter');
    await expect(flight.getByRole('heading', { name: 'Commandes' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(flight.getByRole('button', { name: 'Commandes' })).toBeFocused();
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await expect(flight).toHaveAttribute('data-stage', 'play');
    await page.keyboard.press('Escape');
    await expect(flight).toHaveAttribute('data-stage', 'paused');
    await expect(flight.getByRole('button', { name: 'Reprendre le vol' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(flight).toHaveAttribute('data-stage', 'count');
    await expect(flight).toHaveAttribute('data-stage', 'play');
});

test('un ciel fermé attend sa victoire, et le ciel choisi lance le vol', async ({ page }) => {
    await page.addInitScript(() => {
        if (!localStorage.getItem('dragon-flights')) localStorage.setItem('dragon-flights', JSON.stringify({ sky: 'moon', mode: 'normal', best: { moon: { normal: 41000 } } }));
    });
    await page.goto('/passage-du-tanuki?jeu=1');
    await page.locator('[data-defi="dragon"]').click();
    const flight = page.locator('.dragon-game');
    await expect(flight).toHaveAttribute('data-stage', 'title', { timeout: 13000 });
    await flight.getByRole('button', { name: /^Difficulté/ }).click();
    await flight.getByRole('radio', { name: 'Facile' }).check();
    await page.keyboard.press('Escape');
    await expect(flight.getByRole('button', { name: /^Difficulté/ })).toContainText('Facile');
    await flight.getByRole('button', { name: /^Ciels/ }).click();
    await expect(flight.getByRole('button', { name: /^Orage d’encre/ })).toBeDisabled();
    await flight.getByRole('button', { name: /^Vallée des vents/ }).click();
    await expect(flight).toHaveAttribute('data-stage', 'play');
    await expect(flight.getByRole('img', { name: 'Souffles 5/5' })).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('dragon-flights')!))).toMatchObject({ sky: 'wind', mode: 'easy' });
});

test('le menu du Dragon céleste tient sur un petit téléphone', async ({ page }) => {
    for (const size of [{ width: 360, height: 640 }, { width: 740, height: 360 }]) {
        await page.setViewportSize(size);
        await page.goto('/en/passage-du-tanuki?jeu=1');
        await page.locator('[data-defi="dragon"]').click();
        const flight = page.locator('.dragon-game');
        await expect(flight).toHaveAttribute('data-stage', 'title', { timeout: 13000 });
        for (const button of await flight.locator('.game-menu-list > *').all()) {
            await button.scrollIntoViewIfNeeded();
            const box = (await button.boundingBox())!;
            expect(box.x).toBeGreaterThanOrEqual(0);
            expect(box.x + box.width).toBeLessThanOrEqual(size.width);
            expect(box.height).toBeGreaterThanOrEqual(40);
        }
    }
});

for (const width of [390, 1440]) {
    for (const theme of ['light', 'dark'] as const) {
        test(`Trame et pied de page à ${width} px, ${theme}`, async ({ page, browserName }) => {
            await page.setViewportSize({ width, height: 1000 });
            await page.emulateMedia({ colorScheme: theme });
            await page.goto('/');
            await page.locator('[data-pip-pose]').waitFor();
            const card = page.locator('[data-project-card]').filter({ has: page.locator('a[href="/projets/trame"]') });
            await card.scrollIntoViewIfNeeded();
            await page.evaluate(() => document.fonts.ready);
            await card.locator('.project-cover img').first().evaluate(img => (img as HTMLImageElement).decode());
            await page.addStyleTag({ content: 'nav, [data-pip-pose], .batman-project-cameo { visibility: hidden !important; }' });
            if (browserName === 'chromium') await expect(card).toHaveScreenshot(`trame-${width}-${theme}.png`, {
                animations: 'disabled', maxDiffPixelRatio: .015,
            });
            await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
            // Firefox arrondit séparément la hauteur du document et la position du décor (écart observé de 1,18 px).
            await expect.poll(() => page.evaluate(() => Math.abs(document.querySelector('footer')!.getBoundingClientRect().bottom - innerHeight))).toBeLessThanOrEqual(2);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        });
    }
}

test('le partage de la première version pointe vers la fiche publiée', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
    await page.goto('/');
    await page.locator('.paper-project-link[href="/projets/kcd-formes"]').click();
    await page.getByRole('button', { name: /V2 · Phaser/ }).click();
    await expect(page.getByRole('button', { name: /V3 · Godot/ })).toBeVisible();
    await page.getByRole('button', { name: 'Découvrir la première version' }).click();
    await expect(page.getByRole('button', { name: 'Revenir à la version actuelle' })).toBeVisible();
    await page.getByRole('button', { name: 'Copier le lien' }).click();
    await expect(page.getByLabel('Lien à copier')).toHaveValue('https://www.wkhach.dev/projets/kcd-formes');
});

test('la recherche d’alternance mène au formulaire, sans envoi réel', async ({ page }) => {
    await page.route('**/api/contact', route => route.fulfill({ json: { success: true } }));
    await page.goto('/');
    const contact = page.locator('#contact');
    await expect(contact).toContainText('alternance en développement pour la rentrée 2027');
    await contact.locator('#name').fill('Test');
    await contact.locator('#email').fill('test@example.invalid');
    await contact.locator('#message').fill('Test de prise de contact');
    await contact.getByRole('button', { name: 'Envoyer', exact: true }).click();
    await expect(page.getByText('Message envoyé !', { exact: true })).toBeVisible();
    await expect(contact.locator('#message')).toHaveValue('');
});

test('un message saisi avant l’hydratation est envoyé en entier, sans passer par l’adresse', async ({ page }) => {
    let release = () => {};
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/_next/static/**/*.js', async route => { await gate; await route.continue(); });
    let sent: unknown;
    await page.route('**/api/contact', route => {
        sent = route.request().postDataJSON();
        return route.fulfill({ json: { success: true } });
    });
    await page.goto('/', { waitUntil: 'commit' });
    const contact = page.locator('#contact');
    const send = contact.getByRole('button', { name: 'Envoyer', exact: true });
    await contact.locator('#name').fill('Test');
    await contact.locator('#email').fill('test@example.invalid');
    await contact.locator('#message').fill('Saisi très tôt');
    await expect(send).toBeDisabled();
    release();
    await send.click();
    await expect(page.getByText('Message envoyé !', { exact: true })).toBeVisible();
    expect(sent).toEqual({ name: 'Test', email: 'test@example.invalid', message: 'Saisi très tôt', pip_bambou: '' });
    expect(new URL(page.url()).search).toBe('');
});

test('une erreur du serveur s’affiche dans la langue de la page', async ({ page }) => {
    await page.route('**/api/contact', route => route.fulfill({ status: 400, json: { error: 'Message invalide' } }));
    await page.goto('/en');
    const contact = page.locator('#contact');
    await contact.locator('#name').fill('Test');
    await contact.locator('#email').fill('test@example.invalid');
    await contact.locator('#message').fill('Hello');
    await contact.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(page.getByText('Please check the fields and your email address', { exact: true })).toBeVisible();
    await expect(contact.locator('#message')).toHaveValue('Hello');
});

test('le champ piège du formulaire reste hors d’atteinte des visiteurs', async ({ page }) => {
    await page.goto('/');
    const contact = page.locator('#contact');
    await expect(contact.getByRole('textbox')).toHaveCount(3);
    await contact.locator('#message').focus();
    await page.keyboard.press('Tab');
    await expect(contact.locator('[name="pip_bambou"]')).not.toBeFocused();
});

test('les visites de Batman et les grimaces de Pip se préparent à la demande', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
    const sprites = new Set<string>();
    page.on('request', request => {
        const path = new URL(request.url()).pathname;
        if (path.startsWith('/pip-ink/')) sprites.add(path);
    });
    const has = (folder: string) => [...sprites].some(path => path.includes('/' + folder + '/'));
    await page.goto('/');
    await expect(page.locator('[data-pip-pose]')).toBeVisible();
    await expect.poll(() => has('kim-escalade-miroir')).toBe(true);
    expect(has('batman-encre/beer')).toBe(false);
    expect(has('batman-encre/nap')).toBe(false);
    expect(has('kim-grimace-libre')).toBe(false);
    expect(has('kim-ventre')).toBe(false);
    await page.keyboard.type('dumbledore');
    await expect(page.locator('[data-batman-phase="visiting"] [data-batman-pose="laugh"] img')).toBeVisible();
    await expect.poll(() => has('batman-encre/laugh')).toBe(true);
    await page.goto('/passage-du-tanuki?jeu=1');
    await page.locator('[data-defi="grimaces"]').click();
    await expect.poll(() => [...sprites].filter(path => path.includes('/kim-grimace-libre/')).length).toBe(6);
});

test('Pip attend la réactivation des animations avant de préparer la course', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    const steps = new Set<string>();
    page.on('request', request => {
        if (request.url().includes('/kim-foulee/')) steps.add(request.url());
    });
    await page.goto('/');
    await expect(page.locator('[data-pip-pose]')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(steps.size).toBe(0);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect.poll(() => steps.size).toBe(12);
});

test('La nuit du pinceau se lance, se joue au clavier et se met en pause', async ({ page }) => {
    await page.goto('/nuit-du-pinceau');
    await page.getByRole('button', { name: /^Jouer/ }).press('Enter');
    await expect(page.getByLabel('Taches restantes 3')).toBeVisible();
    // Une pousse de bambou attend entre Sumi et le premier rocher.
    await page.keyboard.down('ArrowRight');
    await expect(page.getByLabel('Bambous 1/3')).toBeVisible();
    await page.keyboard.up('ArrowRight');
    await page.keyboard.press('p');
    await expect(page.getByRole('heading', { name: 'Pause' })).toBeVisible();
    await page.keyboard.press('p');
    await expect(page.getByRole('heading', { name: 'Pause' })).toBeHidden();
});

test('le chapitre de Sumi s’ouvre depuis l’accueil du jeu, au clavier', async ({ page }) => {
    await page.goto('/nuit-du-pinceau');
    await page.getByRole('button', { name: 'Carte et défis' }).press('Enter');
    const sumi = page.getByRole('button', { name: /Village des lanternes/ });
    await expect(sumi).toBeEnabled();
    await sumi.press('Enter');
    await expect(page.getByLabel('Taches restantes 3')).toBeVisible();
    await page.keyboard.down('ArrowRight');
    await expect(page.getByLabel('Bambous 1/3')).toBeVisible();
    await page.keyboard.up('ArrowRight');
});

test('la difficulté du jeu se choisit au clavier et reste choisie après un rechargement', async ({ page }) => {
    await openCalm(page, '/nuit-du-pinceau');
    await page.getByRole('button', { name: 'Options' }).press('Enter');
    await expect(page.getByRole('radio', { name: 'Normal' })).toBeChecked();
    await page.getByRole('radio', { name: 'Normal' }).press('ArrowLeft');
    await expect(page.getByRole('radio', { name: 'Facile' })).toBeChecked();
    await page.reload();
    await page.getByRole('button', { name: 'Options' }).press('Enter');
    await expect(page.getByRole('radio', { name: 'Facile' })).toBeChecked();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /^Jouer/ }).press('Enter');
    await expect(page.getByLabel('Souffles 5/5')).toBeVisible();
    await page.keyboard.press('p');
    await page.getByRole('button', { name: 'Options' }).click();
    await page.getByRole('radio', { name: 'Difficile' }).check();
    await expect(page.getByLabel('Souffles 3/3')).toBeVisible();
});

test('avec cinq souffles, la pause reste à l’écran sur un petit téléphone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('/nuit-du-pinceau');
    await page.getByRole('button', { name: 'Options' }).click();
    await page.getByRole('radio', { name: 'Facile' }).check();
    await page.getByRole('button', { name: 'Retour', exact: true }).click();
    await page.getByRole('button', { name: /^Jouer/ }).press('Enter');
    await expect(page.getByLabel('Souffles 5/5')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeInViewport({ ratio: 1 });
});

test('le menu du jeu se parcourt aux flèches, et Échap revient sur le choix ouvert', async ({ page }) => {
    await page.goto('/nuit-du-pinceau');
    const play = page.getByRole('button', { name: /^Jouer/ });
    const map = page.getByRole('button', { name: 'Carte et défis' });
    const charms = page.getByRole('button', { name: 'Talismans' });
    await expect(play).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(map).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(charms).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Talismans' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Aile/ })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: /Griffe/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: /Aile/ })).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Escape');
    await expect(charms).toBeFocused();
    await expect(charms).toContainText('Lune, Griffe');
    // La liste boucle : au-dessus du premier choix se trouve le dernier.
    await play.focus();
    await page.keyboard.press('ArrowUp');
    await expect(page.getByRole('link', { name: 'Retour chez Sumi' })).toBeFocused();
    await play.press('Enter');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Reprendre' }).last()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: 'Pause' })).toBeHidden();
});

test('la manette parcourt le menu, lance la partie et la met en pause', async ({ page }) => {
    await page.addInitScript(() => {
        const buttons = Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 }));
        Object.assign(window, { padButtons: buttons });
        navigator.getGamepads = () => [{ mapping: 'standard', axes: [0, 0, 0, 0], buttons } as unknown as Gamepad];
    });
    // Le menu lit la manette toutes les 50 ms et le jeu à chaque image : on leur laisse voir chaque état, même sur une machine lente.
    const hold = (button: number, pressed: boolean) => page.evaluate(async ([i, on]) => {
        (window as unknown as { padButtons: { pressed: boolean }[] }).padButtons[i as number].pressed = on as boolean;
        await new Promise(done => setTimeout(done, 120));
        for (let frame = 0; frame < 3; frame++) await new Promise(done => requestAnimationFrame(done));
    }, [button, pressed]);
    const tap = async (button: number) => { await hold(button, true); await hold(button, false); };
    await page.goto('/nuit-du-pinceau');
    const play = page.getByRole('button', { name: /^Jouer/ });
    await expect(play).toBeFocused();
    await page.waitForTimeout(120);
    await tap(13);
    await expect(page.getByRole('button', { name: 'Carte et défis' })).toBeFocused();
    await tap(0);
    await expect(page.getByRole('heading', { name: 'Carte et défis' })).toBeVisible();
    await tap(1);
    await tap(12);
    await expect(play).toBeFocused();
    await hold(0, true);
    await expect(page.getByLabel('Taches restantes 3')).toBeVisible();
    await hold(0, false);
    await tap(9);
    await expect(page.getByRole('heading', { name: 'Pause' })).toBeVisible();
    await tap(9);
    await expect(page.getByRole('heading', { name: 'Pause' })).toBeHidden();
});

test('Sumi ouvre La nuit du pinceau, et Batman reste caché sans les neuf perles', async ({ page }) => {
    await openCalm(page, '/passage-du-tanuki?jeu=1');
    await page.getByRole('link', { name: /La nuit du pinceau/ }).press('Enter');
    await expect(page).toHaveURL(/\/nuit-du-pinceau$/);
    await page.getByRole('button', { name: 'Carte et défis' }).click();
    const secret = page.getByRole('button', { name: 'Encore fermé' });
    for (let i = 0; i < 6; i++) await secret.click();
    await expect(page.getByText('Il s’ouvrira avec les neuf perles de lune.')).toBeVisible();
    await expect(page.getByText('Batman')).toHaveCount(0);
    await page.getByRole('button', { name: 'Retour', exact: true }).click();
    await expect(page.getByRole('button', { name: /^Jouer/ })).toBeVisible();
    await page.getByRole('link', { name: 'Retour chez Sumi' }).click();
    await expect(page.locator('[data-defi="cache"]')).toBeVisible();
});

test('l’entrée anglaise du passage ouvre le jeu en anglais', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lang', 'en'));
    await openCalm(page, '/passage-du-tanuki?jeu=1');
    await page.getByRole('link', { name: /The Night of the Brush/ }).click();
    await expect(page).toHaveURL(/\/en\/nuit-du-pinceau$/);
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
});

test('le carnet du pinceau affiche les parades et les perles déjà trouvées', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('night-pearls', JSON.stringify({ tiger: [0, 2], sumi: [1] })));
    await page.goto('/nuit-du-pinceau');
    await page.getByRole('button', { name: 'Carte et défis' }).click();
    await expect(page.getByRole('button', { name: /Le tigre/ }).locator('.night-ranks [data-lit]')).toHaveCount(2);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Commandes' }).press('Enter');
    await expect(page.getByText("parer la pluie du dragon et charger le trait d’or", { exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /^Jouer/ }).press('Enter');
    await expect(page.getByRole('meter', { name: 'Trait d’or' })).toHaveAttribute('aria-valuenow', '0');
    await page.keyboard.press('Escape');
    await expect(page.getByText("parer la pluie du dragon et charger le trait d’or", { exact: true })).toBeHidden();
});

test('les neuf perles ouvrent le duel de Batman et sa bande-son', async ({ page }) => {
    await page.addInitScript(() => {
        localStorage.setItem('night-pearls', JSON.stringify({ tiger: [0,1,2], sumi: [0,1,2], dragon: [0,1,2] }));
        localStorage.setItem('ambiance-son', 'lofi');
    });
    const tracks = new Set<string>();
    page.on('response', r => { if (r.ok()) tracks.add(new URL(r.url()).pathname); });
    await page.goto('/nuit-du-pinceau');
    await page.getByRole('button', { name: 'Carte et défis' }).click();
    await page.getByRole('button', { name: 'Ruée des boss' }).click();
    await page.getByRole('button', { name: /Batman/ }).click();
    await expect.poll(() => tracks.has('/sound/night-forest.mp3')).toBeTruthy();
    await page.keyboard.down('ArrowRight');
    await expect(page.getByText(/Qui a mis du Java/)).toBeVisible();
    await page.keyboard.up('ArrowRight');
    await expect.poll(() => tracks.has('/sound/night-duel.mp3')).toBeTruthy();
});

test('la porte du sanctuaire ramène Pip à la forêt sans révéler le chapitre secret', async ({ page }) => {
    await page.goto('/nuit-du-pinceau');
    await page.getByRole('button', { name: 'Carte et défis' }).click();
    await page.getByRole('button', { name: /Sanctuaire oublié/ }).click();
    await page.keyboard.down('ArrowRight');
    // En pleine course, la porte reste 0,67 s à portée. `expect` peut attendre une seconde entre deux regards, `waitFor` 0,5 s au plus.
    const door = page.getByRole('button', { name: /Forêt des murmures/ });
    await door.waitFor();
    await page.keyboard.up('ArrowRight');
    await expect(door).toBeVisible();
    await page.keyboard.press('Enter');
    await page.keyboard.press('p');
    await expect(page.locator('.game-menu-kicker')).toHaveText('Forêt des murmures');
});

test('le paysage du titre vit sans avancer la partie et se fige avec la préférence de mouvement réduit', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openCalm(page, '/nuit-du-pinceau');
    const play = page.getByRole('button', { name: /^Jouer/ });
    await play.waitFor();
    const sky = () => page.screenshot({clip:{ x: 25, y: 120, width: 280, height: 245 }});
    const first = await sky();
    await expect.poll(async () => !(await sky()).equals(first)).toBe(true);
    await play.click();
    await expect(page.locator('.night-hud time')).toHaveText('0:00');
    await page.keyboard.press('p');
    await expect(page.getByRole('heading', { name: 'Pause' })).toBeVisible();
    const paused = await sky();
    await page.waitForTimeout(300);
    expect((await sky()).equals(paused)).toBe(true);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await play.waitFor();
    const reduced = await sky();
    await page.waitForTimeout(300);
    expect((await sky()).equals(reduced)).toBe(true);
});


test('les trois fiches de War Seasons restent liées dans les deux langues', async ({ page }) => {
    for (const prefix of ['', '/en']) {
        await page.goto(prefix + '/projets/kcd-formes');
        for (const [name, slug] of [['V1', 'kcd-formes-v1'], ['V2 · Phaser', 'kcd-formes-v2'], ['V3 · Godot', 'kcd-formes']]) {
            await page.locator('article header nav').getByRole('link', { name: new RegExp(name) }).click();
            await expect(page).toHaveURL(prefix + '/projets/' + slug);
            await expect(page.locator('h1')).toContainText(name);
        }
    }
});

test('le trailer de War Seasons ne se charge qu’à la lecture, au clavier comme à la souris', async ({ context }) => {
    for (const [prefix, label, trigger] of [['', 'Lire le trailer', 'keyboard'], ['/en', 'Play the trailer', 'mouse']]) {
        // Une page neuve par langue : la lecture précédente ne doit pas compter dans les requêtes de la suivante.
        const page = await context.newPage();
        const videos: string[] = [];
        page.on('request', request => { if (request.url().includes('/videos/')) videos.push(request.url()); });
        await page.goto(prefix + '/projets/kcd-formes', { waitUntil: 'load' });
        const play = page.getByRole('button', { name: label });
        await play.scrollIntoViewIfNeeded();
        expect(videos).toEqual([]);

        if (trigger === 'keyboard') {
            await play.focus();
            await page.keyboard.press('Enter');
        } else {
            await play.click();
        }
        await expect(play).toHaveCount(0);
        await expect(page.locator('#trailer video')).toBeFocused();
        await expect.poll(() => videos.length).toBeGreaterThan(0);
        await page.close();
    }
});
