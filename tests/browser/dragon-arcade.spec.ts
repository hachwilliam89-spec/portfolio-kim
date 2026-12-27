import { test, expect } from '@playwright/test';

test('le vol infini garde son record par difficulté et permet de revenir au défi', async ({ page }) => {
    await page.addInitScript(() => {
        localStorage.setItem('ambiance-son', 'off');
        localStorage.setItem('dragon-flights', JSON.stringify({ mode: 'normal', scores: { moon: { normal: 850, hard: 600 } } }));
    });
    await page.goto('/passage-du-tanuki?jeu=1');
    await page.locator('[data-defi="dragon"]').click();
    const game = page.locator('.dragon-game');
    await expect(game).toHaveAttribute('data-stage', 'title', { timeout: 13000 });
    await game.getByRole('button', { name: /^Arcade/ }).click();
    const moon = game.getByRole('button', { name: /^Crêtes de lune/ });
    await expect(moon).toContainText('850 pts');
    await expect(game.getByRole('button', { name: /^Vallée des vents/ })).toBeDisabled();
    await moon.click();
    await expect(game.locator('.dragon-score')).toContainText('0 pts');
    await page.keyboard.press('Escape');
    await expect(game.getByText('Record · 850 pts')).toBeVisible();
    await game.getByRole('button', { name: 'Recommencer' }).click();
    await expect(game.locator('.dragon-score')).toBeVisible();
    await page.keyboard.press('Escape');
    await game.getByRole('button', { name: /^Ciels/ }).click();
    await moon.click();
    await expect(game.locator('.dragon-pearls')).toBeVisible();
    await expect(game.locator('.dragon-score')).toHaveCount(0);
});
