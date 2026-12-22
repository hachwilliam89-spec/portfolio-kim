import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

// Même compression pour chaque fichier, sans cache ni chargements après interaction.
const root = process.argv[2] ?? '.next';
for (const name of ['index', 'projets/trame', '_not-found']) {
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
}
