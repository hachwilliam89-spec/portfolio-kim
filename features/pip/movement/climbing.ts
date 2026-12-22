import { climbDown, climbGrab, climbUp } from '../animation/poses.ts';

/** Une prise avance après un cinquième du corps et une durée minimale.
 * Si le visiteur inverse le défilement, Pip enchaîne avec le cycle opposé sans lâcher sa prise.
 */
export function gripCycle(size: number, descending = false, grab = false) {
    let step = grab ? -1 : 0;
    let distance = 0;
    let lastGripTime: number | undefined;
    const first = grab ? climbGrab : (descending ? climbDown : climbUp)[0];
    const advance = (travelled: number, time: number, goingDown = descending) => {
        lastGripTime ??= time;
        distance += travelled;
        if (distance < size * .2 || time - lastGripTime < (step < 0 ? 170 : 85)) return null;
        const cycle = goingDown ? climbDown : climbUp;
        distance = 0;
        lastGripTime = time;
        step = (step + 1) % cycle.length;
        return cycle[step];
    };
    return { first, advance };
}
