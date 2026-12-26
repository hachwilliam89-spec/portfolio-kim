import { victoryArt } from './landscape';
import { smooth } from './simulation';
import type { Flight } from './flight';

/** Durée de la spirale : le dragon s'enroule autour de l'astre, puis s'y dissout. */
export const FINALE_MS = 3480;

/** L'astre de la victoire et l'anneau d'or que le dragon trace autour. */
export function paintFinale(g: CanvasRenderingContext2D, { orbit }: Flight, victory: ReturnType<typeof victoryArt>, age: number, night: number) {
    g.save();
    g.translate(orbit.x, orbit.y);
    g.globalAlpha = smooth(age / 470);
    const glow = g.createRadialGradient(0, 0, 16, 0, 0, 186);
    glow.addColorStop(0, '#ffdc87cc');
    glow.addColorStop(1, '#ffc24a00');
    g.fillStyle = glow;
    g.fillRect(-186, -186, 372, 372);
    const extent = 72 + 24 * smooth(age / 900);
    g.drawImage(victory.sky, -extent, -extent, extent * 2, extent * 2);
    // Le premier trait part de la tête. Une ouverture de papier demeure à la fin.
    g.rotate(orbit.angle);
    g.scale(1, orbit.side);
    g.save();
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 90, 0, Math.min(2 * Math.PI, age * .00248));
    g.clip();
    g.drawImage(victory.ring, -96, -96, 192, 192);
    g.restore();
    // À la dissolution, les derniers grains d’or s’éloignent puis s’éteignent sans revenir.
    const release = smooth((age - 2320) / 1150);
    g.fillStyle = night > .5 ? '#ffda8e' : '#ae602d';
    for (let k = 0; k < 26; k++) {
        const angle = k * 2.4 + age * .00058 + .28 * release;
        const r = 63 + (k * 17) % 70 + release * (30 + (k * 11) % 90);
        g.globalAlpha = (1 - release) * smooth(age / 650) * (.65 + .3 * Math.sin(k + age / 220));
        g.beginPath();
        g.ellipse(r * Math.cos(angle), r * Math.sin(angle), .65 + k % 2, 1 + k % 4, angle, 0, 2 * Math.PI);
        g.fill();
    }
    g.restore();
}
