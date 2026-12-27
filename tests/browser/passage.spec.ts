import { test, expect } from '@playwright/test';

test('La vraie 404 reste visible et les flèches suivent les défis après redimensionnement', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ambiance-son', 'off'));
    const response = await page.goto('/feuille-egaree');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/404.*Page introuvable/);
    const first = page.locator('[data-defi="cache"]');
    const second = page.locator('[data-defi="bonneteau"]');
    // Le menu est visible avant que React écoute le clavier : réessayer jusqu'à ce qu'il réponde.
    await expect(async () => {
        await first.focus();
        await page.keyboard.press('ArrowDown');
        await expect(second).toBeFocused({ timeout: 500 });
    }).toPass({ timeout: 15_000 });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.keyboard.press('ArrowLeft');
    await expect(first).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('.ink-404-back')).toBeFocused();
    await page.getByRole('button', { name: /Légende/ }).click();
    await expect(page.locator('.sumi-scroll')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.sumi-scroll')).toBeHidden();
});

test('Les filtres affichent les projets sur mobile avec leurs technos et un compteur exact', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const group = page.getByRole('group', { name: 'Filtrer les projets' });
    const cards = page.locator('[data-project-card]:visible');
    await group.getByRole('button', { name: 'Optimisation' }).click();
    await expect(cards).toHaveCount(2);
    await expect(page.getByRole('heading', { name: 'Optimisation · 2 projets' })).toBeVisible();
    await expect(cards.first()).toContainText('OR-Tools CP-SAT');
    await group.getByRole('button', { name: 'React', exact: true }).click();
    await expect(cards).toHaveCount(7);
    await group.getByRole('button', { name: 'IA', exact: true }).click();
    await expect(cards).toHaveCount(2);
    await expect(cards.last()).toContainText('Anthropic');
    await group.getByRole('button', { name: 'Tous' }).click();
    await expect(cards).toHaveCount(3);
});

test('Sur téléphone, le paifang de l’accueil apparaît et ouvre le passage', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    // Le défaut dépendait de l'ordre entre React et l'image suivante : plusieurs chargements le révèlent.
    for (let visit = 0; visit < 4; visit++) {
        await page.goto('/');
        const gate = page.locator('.ink-secret-link');
        await expect(gate).toBeVisible();
        await expect(gate.locator('.ink-paifang')).toBeVisible();
    }
    await page.locator('.ink-secret-link').click();
    await expect(page).toHaveURL(/\/passage-du-tanuki/);
});
