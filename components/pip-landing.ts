// Le torii et Pip sont dans deux repères différents. On ne mesure le décor qu'à
// l'arrivée, une fois que Pip a pris sa place à côté du titre ou au pied de la 404.
export const TOUCHDOWN_MS = 990;
const release = 180;
const settled = TOUCHDOWN_MS + 660;

// Un seul départ pour les changements de dessin et la trajectoire, sans cumuler
// le retard des images quand le navigateur finit de charger la page.
export type Landing = { home: boolean; left: boolean; sprite: number };
const poses = [
    [0, 2], [270, 1], [360, 0], [630, 1], [810, 2],
    [TOUCHDOWN_MS, 3], [1530, 4], [1980, 5], [2520, 4],
] as const;

export function landPip(button: HTMLButtonElement, show: (pose: Landing | null) => void, impact: () => void) {
    const home = !!document.querySelector('[data-pip-home]');
    const gate = Array.from(document.querySelectorAll(home ? '[data-secret-origin]' : '[data-tanuki-exit]'))
        .map(node => node.getBoundingClientRect())
        .find(box => box.width && box.right > 0 && box.left < innerWidth && box.bottom > 0 && box.top < innerHeight);
    const box = button.getBoundingClientRect();
    const foot = box.top + box.height * .95;
    const center = box.left + box.width / 2;
    // Si la crête est hors champ, une chute courte du côté libre de la page.
    const dx = gate ? gate.left + gate.width / 2 - center : (center < innerWidth / 2 ? 1 : -1) * box.width * 1.6;
    const dy = gate ? gate.top + gate.height / 2 - foot : -box.height * 1.7;
    const side = Math.sign(dx) || 1;
    const w = box.width;
    // Sommet de la parabole sous la barre de navigation. La gravité reste continue
    // même en revenant d'un petit torii situé bien en dessous du nom.
    const clearance = Math.max(0, Math.min(1.5 * w, foot + Math.min(dy, 0) - box.height - 84));
    const rise = clearance + Math.max(0, dy);
    const fall = clearance + Math.max(0, -dy);
    const gravity = (Math.sqrt(rise) + Math.sqrt(fall)) ** 2;
    const flight: Keyframe[] = [];
    function at(ms: number, x: number, y: number, turn: number, sx: number, sy: number, opacity = 1) {
        flight.push({ offset: ms / settled, translate: `${x}px ${y}px`, rotate: `${side * turn}deg`, scale: `${sx} ${sy}`, opacity });
    }
    at(0, dx, dy, 38, .14, .14, 0);
    for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const x = dx * (1 - t) * (1 - .68 * t) + side * w * .12 * t;
        const y = (dy - gravity * t) * (1 - t);
        const size = 1 - .86 * (1 - t) ** 3;
        at(release + (TOUCHDOWN_MS - release) * t, x, y, 38 * (1 - t) ** 2 - 9 * t,
            size, size * (1 + .055 * t ** 4), Math.min(1, t * 5));
    }
    // Les pattes prennent le poids du portable. Un rebond, puis les oreilles se stabilisent.
    at(TOUCHDOWN_MS + 65, side * w * .06, 0, -6, 1.13, .78);
    at(TOUCHDOWN_MS + 130, 0, -.12 * w, -1, .95, 1.06);
    at(TOUCHDOWN_MS + 195, -side * w * .035, -.21 * w, 4, .99, 1.02);
    at(TOUCHDOWN_MS + 245, -side * w * .04, -.17 * w, 5, 1, 1);
    at(TOUCHDOWN_MS + 315, -side * w * .03, 0, 3, 1, 1);
    at(TOUCHDOWN_MS + 365, 0, 0, 2, 1.05, .91);
    at(TOUCHDOWN_MS + 470, 0, 0, -2, .99, 1.025);
    at(settled, 0, 0, 0, 1, 1);

    // L'ombre reste au sol. Le bouton garde sa position pour le suivi du défilement.
    const body = button.querySelector<HTMLElement>('[data-pip-flight]')!;
    const shadow = button.querySelector<HTMLElement>('[data-pip-ground]')!;
    const movement = body.animate(flight, { duration: settled });
    const contact = shadow.animate([
        { opacity: 0, scale: '.2' },
        { opacity: 0, scale: '.2', offset: (TOUCHDOWN_MS - 240) / settled },
        { opacity: 1, scale: '1.12', offset: TOUCHDOWN_MS / settled },
        { opacity: .44, scale: '.72', offset: (TOUCHDOWN_MS + 195) / settled },
        { opacity: 1, scale: '1.03', offset: (TOUCHDOWN_MS + 315) / settled },
        { opacity: 1, scale: '1' },
    ], { duration: settled });
    const page = document.documentElement;
    page.setAttribute('data-pip-returned', '');
    const timers: number[] = [];
    for (const [ms, sprite] of poses) {
        const pose = () => {
            show({ home, left: dx > 0, sprite });
            if (ms === TOUCHDOWN_MS) impact();
        };
        if (ms === 0) pose();
        else timers.push(window.setTimeout(pose, ms));
    }
    const finish = () => {
        timers.forEach(id => window.clearTimeout(id));
        movement.cancel();
        contact.cancel();
        page.removeAttribute('data-pip-returned');
        show(null);
    };
    timers.push(window.setTimeout(finish, 2840));
    return finish;
}
