import { test, expect } from '@playwright/test';

test('Le vent du passage laisse le décor immobile sur téléphone et en mouvement réduit', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/col-des-grues');
    const wing = page.locator('.sumi-wing').first();
    const crown = page.locator('.sumi-crown').first();
    const fog = page.locator('.sumi-fog').first();
    await expect(wing).toHaveCSS('animation-name', 'sumi-wing');
    await expect(crown).toHaveCSS('animation-name', 'sumi-sway');
    await expect(fog).toHaveCSS('animation-name', 'sumi-drift');
    const first = await wing.evaluate(el => getComputedStyle(el).transform);
    await expect.poll(() => wing.evaluate(el => getComputedStyle(el).transform)).not.toBe(first);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const part of [wing, crown, fog]) await expect(part).toHaveCSS('animation-name', 'none');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(page.locator('.ink-404-narrow').first()).toBeVisible();
    for (const part of [wing, crown, fog]) await expect(part).toHaveCSS('animation-name', 'none');
});

test('Le souffle laisse aux feuilles le temps de quitter les érables', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/col-des-grues');
    const scene = page.locator('.ink-404-passage');
    await scene.waitFor();
    const webgl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl'));
    test.skip(!webgl, 'WebGL indisponible sur ce navigateur.');
    await expect(scene).toHaveAttribute('data-dragon-wake', '', { timeout: 14000 });
    const leaf = page.locator('.sumi-loose-leaf').first();
    await expect.poll(() => leaf.evaluate(el => Number(getComputedStyle(el).opacity))).toBeGreaterThan(.1);
    await expect.poll(() => leaf.evaluate(el => Number(el.getAnimations()[0]?.currentTime ?? 0))).toBeGreaterThan(2000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(scene).not.toHaveAttribute('data-dragon-wake', '');
    await expect(leaf).toHaveCSS('opacity', '0');
});
