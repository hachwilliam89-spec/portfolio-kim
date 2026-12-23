/**
 * Images de partage des fiches projet (1200 × 630, aperçus LinkedIn, Slack…) : public/partage/<slug>.jpg.
 * Chaque image est composée dans la page de la fiche, pour reprendre les polices et le sceau du site.
 * À relancer après l'ajout d'un projet, un changement de titre ou de capture.
 *
 * Usage : npm run build && npx next start -p 3175, puis dans un autre terminal
 *         node scripts/partage-projets.mjs [slug…]
 */
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { currentProjects } from '../features/projects/data/catalog.ts';

const SITE = process.env.SITE ?? 'http://localhost:3175';
const OUTPUT = new URL('../public/partage/', import.meta.url);

/** Capture à montrer quand la couverture de la carte est un logo ou un écran peu parlant. */
const SHOTS = {
    trame: { url: '/images/trame-planning-semaine.webp' },
    equilibre: { url: '/images/equilibre-journal.jpg', position: '50% 0' },
    'cos-strasbourg': { url: '/images/cos-3.jpg' },
    'evaluation-rh': { url: '/images/evaluation-rh.jpg', zoom: 1.12 }, // la barre des tâches de Windows sort du cadre
    'xip-telecom': { url: '/images/xip-rapport.png' },
};

function compose({ title, tech, shot }) {
    const seal = document.querySelector('nav svg[viewBox="0 0 40 40"]').outerHTML;
    const [name, detail] = title.split(' — ');
    const style = document.createElement('style');
    style.textContent = `
        html { scrollbar-gutter: auto; overflow: hidden; }
        body { margin: 0; background: none; }
        .card { position: fixed; inset: 0; z-index: 99999; overflow: hidden; color: #1a1a1a;
            background: radial-gradient(circle at 35% 45%, #fbfaf7, #ece7df); }
        .sun { position: absolute; right: -70px; top: -90px; width: 330px; height: 330px; border-radius: 50%;
            background: radial-gradient(circle, #d9745d, #bf4630); }
        .text { position: absolute; left: 64px; top: 56px; bottom: 56px; width: 420px; display: flex; flex-direction: column; }
        .text > svg { width: 62px; height: 62px; color: #c73e1d; transform: rotate(-2deg); }
        .title { margin: auto 0 0; font: 700 62px/1.06 var(--font-playfair), serif; letter-spacing: -.01em; }
        .detail { margin: 12px 0 0; font: italic 500 34px/1.1 var(--font-cormorant), serif; }
        .rule { width: 120px; height: 3px; margin: 26px 0 22px; background: #c73e1d; border-radius: 3px; }
        .tech { margin: 0 0 auto; font: 500 25px/1.45 var(--font-source-sans), sans-serif; color: #45413b; text-wrap: balance; }
        .author { margin: 0; font: 600 24px/1.3 var(--font-source-sans), sans-serif; }
        .site { margin: 0; font: 600 22px/1.4 var(--font-source-sans), sans-serif; letter-spacing: .06em; color: #b03417; }
        .shot { position: absolute; left: 524px; top: 84px; width: 760px; height: 470px; border-radius: 14px; overflow: hidden;
            border: 1px solid #b8956a88; box-shadow: 0 22px 50px #2a1c1040; background: #fff; }
        .shot img { width: 100%; height: 100%; max-width: none; object-fit: cover; }
        .pip { position: absolute; left: 462px; bottom: 30px; width: 124px; }`;
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div class="sun"></div><div class="shot"><img alt=""></div><img class="pip" alt="" src="/pip-ink/kim-travail/00.webp">
        <div class="text">${seal}<p class="title"></p><p class="detail"></p><div class="rule"></div><p class="tech"></p>
        <p class="author">William Kim HACH</p><p class="site">wkhach.dev</p></div>`;
    card.querySelector('.title').textContent = name;
    if (detail) card.querySelector('.detail').textContent = detail;
    else card.querySelector('.detail').remove();
    card.querySelector('.tech').textContent = tech.slice(0, 4).map(item => item.replaceAll(' ', '\u00a0').replaceAll('-', '\u2011')).join('\u00a0· ');
    const image = card.querySelector('.shot img');
    image.src = shot.url;
    image.style.objectPosition = shot.position ?? '0 0';
    if (shot.zoom) Object.assign(image.style, { scale: String(shot.zoom), transformOrigin: '0 0' });
    document.head.append(style);
    document.body.append(card);
    // Un titre d'un seul mot long rétrécit jusqu'à tenir dans sa colonne.
    const heading = card.querySelector('.title');
    for (let size = 62; heading.scrollWidth > heading.clientWidth && size > 30; size -= 2) heading.style.fontSize = `${size}px`;
}

const wanted = process.argv.slice(2);
const projects = currentProjects.filter(project => !wanted.length || wanted.includes(project.slug));
await mkdir(OUTPUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light', reducedMotion: 'reduce' });
for (const { slug, title, tech, image } of projects) {
    await page.goto(`${SITE}/projets/${slug}`);
    await page.evaluate(compose, { title, tech, shot: SHOTS[slug] ?? { url: image } });
    await page.waitForFunction(() => [...document.querySelectorAll('.card img')].every(item => item.complete && item.naturalWidth));
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: new URL(`${slug}.jpg`, OUTPUT).pathname, type: 'jpeg', quality: 86 });
    console.log(`public/partage/${slug}.jpg`);
}
await browser.close();
