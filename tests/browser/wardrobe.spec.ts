import { test, expect } from '@playwright/test';

test('les soies de minuit respectent le secret et les choix de chaque compagnon', async ({ page }) => {
    await page.goto('/nuit-du-pinceau');
    await page.getByRole('button', { name: /^Tenues/ }).click();
    const clothes = page.locator('.night-silks fieldset');
    await expect(clothes).toHaveCount(1);
    await expect(page.getByText(/Maître du C#/)).toHaveCount(0);
    await clothes.first().getByRole('checkbox').uncheck();
    await page.evaluate(() => {
        localStorage.setItem('night-pearls',JSON.stringify({tiger:[0,1,2],sumi:[0,1,2],dragon:[0,1,2]}));
        localStorage.setItem('night-records',JSON.stringify(Object.fromEntries(Array.from({ length: 7 },(_,i) =>
            [i+'-story-normal',{seconds:42,wounds:0,ghost:[]}] ))));
    });
    await page.reload();
    await page.getByRole('button', { name: /Tenues débloquées/ }).click();
    await expect(clothes).toHaveCount(2);
    await expect(clothes.first().getByRole('checkbox')).not.toBeChecked();
    await clothes.first().getByRole('button',{name:'Porter',exact:true}).click();
    await clothes.last().getByRole('button',{name:'Broche'}).click();
    await page.goto('/');
    await expect(page.locator('[data-pip-pose] [data-silk=pip][data-display=wear]').first()).toBeVisible();
    await page.goto('/en/nuit-du-pinceau');
    await page.getByRole('button', { name: /Outfits unlocked/ }).click();
    await expect(clothes.last().getByRole('button',{name:'Pin'})).toHaveAttribute('aria-pressed','true');
    await clothes.first().getByRole('button',{name:'Store'}).click();
    await page.goto('/');
    await expect(page.locator('[data-pip-pose]')).toBeVisible();
    await expect(page.locator('[data-silk=pip]')).toHaveCount(0);
});

test('les masques restent indépendants et suivent les tenues sur le portfolio', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.addInitScript(() => {
        if (!localStorage.getItem('night-wardrobe')) {
            localStorage.setItem('night-wardrobe',JSON.stringify({earned:true,wins:[0,1,2,3,4,5,6]}));
        }
    });
    await page.goto('/nuit-du-pinceau');
    await page.getByRole('button', { name: /Tenues débloquées/ }).click();
    const pip = page.locator('.night-silks fieldset').first();
    const cat = page.locator('.night-silks fieldset').last();
    for (const field of [pip,cat]) {
        await expect(field.locator('[data-mask]')).toHaveAttribute('data-position','side');
        await expect(field.getByRole('button',{name:'De côté'})).toHaveAttribute('aria-pressed','true');
    }
    await expect(pip.locator('[data-mask] image')).toHaveAttribute('href','/pip-ink/odori-fox.svg');
    await expect(cat.locator('[data-mask] image')).toHaveAttribute('href','/pip-ink/odori-cat.svg');
    await pip.getByRole('button',{name:'Visage'}).click();
    await expect(pip.locator('[data-mask] image')).toHaveAttribute('href','/pip-ink/fox-moon.svg');
    await expect(pip.locator('[data-mask]')).toHaveAttribute('data-position','face');
    await pip.getByRole('button',{name:'De côté'}).click();
    await pip.getByRole('button',{name:'Porter',exact:true}).click();
    await cat.getByRole('button',{name:'Sans masque'}).click();
    await expect(cat.locator('[data-mask]')).toHaveCount(0);
    await page.goto('/en/nuit-du-pinceau');
    await page.getByRole('button', { name: /Outfits unlocked/ }).click();
    await expect(pip.getByRole('button',{name:'Tilted'})).toHaveAttribute('aria-pressed','true');
    await expect(cat.getByRole('button',{name:'No mask'})).toHaveAttribute('aria-pressed','true');
    await page.goto('/');
    await expect(page.locator('[data-pip-pose] [data-mask=pip][data-position=side]')).toBeVisible();
});

for (const viewport of [{ width: 1440, height: 1100 }, { width: 390, height: 844 }]) {
    test(`le menu conserve sa taille pendant le chargement à ${viewport.width}px`, async ({ page }) => {
        await page.setViewportSize(viewport);
        let release!: () => void;
        const loading = new Promise<void>(resolve => { release = resolve; });
        await page.route('**/pip-ink/kim-foulee/00.webp', async route => {
            await loading;
            await route.continue();
        });
        await page.goto('/nuit-du-pinceau', { waitUntil: 'domcontentloaded' });
        const panel = page.locator('.game-menu');
        await page.locator('[data-stage="loading"]').waitFor();
        await page.evaluate(async () => { await document.fonts.ready; });
        const size = await panel.boundingBox();
        const title = await panel.locator('h1').boundingBox();
        await page.getByRole('button', { name: 'Carte et défis' }).click();
        await expect(panel.locator('.night-routes button:disabled')).toHaveCount(7);
        await page.keyboard.press('Escape');
        release();
        await expect(page.getByRole('button', { name: 'Jouer' })).toBeEnabled();
        expect(await panel.boundingBox()).toEqual(size);
        expect(await panel.locator('h1').boundingBox()).toEqual(title);
        await page.getByRole('button', { name: 'Carte et défis' }).click();
        await expect(panel.locator('.night-routes button')).toHaveCount(7);
        await expect(panel.locator('.night-routes button:disabled')).toHaveCount(0);
    });
}

test('le carnet garde les récits gagnés et réserve la dernière page aux sept victoires et aux neuf perles', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/nuit-du-pinceau');
    await page.evaluate(() => {
        localStorage.setItem('night-wardrobe', JSON.stringify({ wins: [0] }));
        localStorage.setItem('night-pearls', JSON.stringify({ sumi: [1] }));
    });
    await page.reload();
    const atlas = page.locator('.game-menu-screen');
    const notebook = page.getByRole('button', { name: /Carnet de Pip|Pip’s notebook/ });
    await notebook.click();
    await atlas.getByText('Forêt des murmures · 0/3').click();
    await expect(atlas.getByText('La troisième oreille')).toBeVisible();
    await atlas.getByText('Village des lanternes · 1/3').click();
    await expect(atlas.getByText(/Une rangée de copains/)).toBeVisible();
    await expect(atlas.getByText('Une place au bout du banc')).toHaveCount(0);
    await expect(atlas.getByText(/Défense de réveiller|Au dos du portrait/)).toHaveCount(0);
    await page.evaluate(() => {
        localStorage.setItem('night-wardrobe', JSON.stringify({ wins: [0,1,2,3,4,5,6] }));
        localStorage.setItem('night-pearls', JSON.stringify({ tiger: [0,1,2], sumi: [0,1,2], dragon: [0,1] }));
    });
    await page.reload();
    await notebook.click();
    await expect(atlas.getByText(/Défense de réveiller|Au dos du portrait/)).toHaveCount(0);
    await page.evaluate(() => localStorage.setItem('night-pearls', JSON.stringify({
        tiger: [0,1,2], sumi: [0,1,2], dragon: [0,1,2],
    })));
    await page.goto('/en/nuit-du-pinceau');
    await notebook.click();
    await atlas.getByText('On the back of the portrait').click();
    await expect(atlas.getByText(/I’ll delete your save/)).toBeVisible();
    await atlas.getByText('Grandpa’s Box · 0/3').click();
    await expect(atlas.getByText(/grumbles himself to sleep/)).toBeVisible();
    const panel = page.locator('.game-menu');
    expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});
