import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

// Même compression pour chaque fichier, sans cache ni chargements après interaction.
const root = process.argv[2] ?? '.next';
// Plafonds gzip en Kio, avec une marge de 5 à 10 % sur le build de référence.
// Séparer JS et HTML pour détecter aussi un catalogue sérialisé par inadvertance.
const limits = {
    index: { js: 390, html: 76 },
    'projets/trame': { js: 280, html: 28 },
    '_not-found': { js: 284, html: 192 },
};
for (const [name, budget] of Object.entries(limits)) {
    const html = readFileSync(join(root, 'server/app', name + '.html'), 'utf8');
    const scripts = new Set();
    for (const match of html.matchAll(/<script\b[^>]*\bsrc="\/_next\/(static\/chunks\/[^"?]+\.js)/g)) {
        scripts.add(decodeURIComponent(match[1]));
    }
    if (!scripts.size) throw new Error('Aucun script trouvé pour ' + name);
    let bytes = 0;
    for (const path of scripts) bytes += gzipSync(readFileSync(join(root, path))).length;
    const page = gzipSync(html).length;
    console.log(name, scripts.size, 'scripts,', bytes, 'octets JS gzip,', page, 'HTML gzip,', bytes + page, 'au total');
    for (const [kind, size] of [['js', bytes], ['html', page]]) {
        const limit = budget[kind] * 1024;
        if (size <= limit) continue;
        console.error(`Budget dépassé pour ${name} (${kind}) : ${size} octets gzip, maximum ${limit}.`);
        process.exitCode = 1;
    }
}
