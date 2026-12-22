import { strideProgress, type Pose, type Step } from './red-panda-life';
import { plumTrunk } from '@/features/landscape/branches/ink-plum';

const trunk = plumTrunk();
const fork = trunk.s[trunk.pts.findIndex(([, y]) => y <= 488)];
const top = trunk.s[trunk.pts.findIndex(([, y]) => y <= 249)];
const length = top - fork;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));

/** Interpolation en distance sur l'écorce. Les pattes avant et arrière encadrent le centre du corps. */
function point(s: number) {
    const i = trunk.s.findIndex(at => at >= s);
    const [x, y] = trunk.pts[i - 1];
    const k = (s - trunk.s[i - 1]) / (trunk.s[i] - trunk.s[i - 1]);
    return [x + (trunk.pts[i][0] - x) * k, y + (trunk.pts[i][1] - y) * k];
}

const ascent = 4050;
const descent = 4770;
const turnAt = ascent + 1790;
const returnAt = turnAt + 650;
export const climbEnd = returnAt + descent;

// La tête se retourne, les pattes changent de prise, puis la queue passe par-dessus le dos.
const pivot: Pose[] = Array.from({ length: 6 }, (_, i) => ['prises', i + 12]);

function gripPose(steps: number, down: boolean, ms: number): Pose {
    if (ms >= turnAt && !down) {
        const phase = (ms - turnAt) / (returnAt - turnAt);
        return pivot[Math.floor(phase * pivot.length)];
    }
    if (ms >= ascent && !down) {
        const pause = ms - ascent;
        return ['grimpe', pause < 430 ? 6 : pause < 1190 ? 7 : pause < 1480 ? 6 : 8];
    }
    if (down && steps > 8.45) return ['grimpe', Math.min(17, 15 + Math.floor((steps - 8.45) * 6))];
    const frame = Math.floor(steps * 12) % 12;
    const pair = Math.floor(frame / 2);
    return frame % 2 ? ['prises', pair + (down ? 6 : 0)] : ['grimpe', pair + (down ? 9 : 0)];
}

/** Au clic, finir seulement la partie du pivot qui reste avant de prendre appui. */
export function prepareLeap({ down, pose }: ReturnType<typeof climbAt>): Step[] {
    const start = pose[0] === 'prises' && pose[1] >= 12 ? pose[1] - 11 : 0;
    const ready: Step[] = down ? [[['grimpe', 16], 95]] : [];
    if (!down) {
        if (!start) ready.push([['grimpe', 8], 75]);
        for (const step of pivot.slice(start)) ready.push([step, 48]);
    }
    ready.push([['foulees', 12], 110]);
    return ready;
}

/** Deux prises par foulée. Le corps avance à la traction, marque un temps à chaque reprise d'appui. */
export function climbAt(ms: number) {
    const down = ms >= returnAt;
    const t = clamp(down ? (ms - returnAt) / descent : ms / ascent);
    // Amortir le départ et l'arrêt sur les derniers centimètres, sans figer les pattes en plein élan.
    const steps = 9 * strideProgress(t, .08);
    const stride = steps - Math.sin(steps * 4 * Math.PI) * .042;
    const s = fork + length * (down ? 1 - stride / 9 : stride / 9);
    const [ax, ay] = point(s - 18);
    const [bx, by] = point(s + 18);
    const tilt = Math.atan2(bx - ax, ay - by);
    const height = (s - fork) / length;
    const grip = smooth(height * 6);
    const reach = 16 * grip + Math.sin(steps * Math.PI * 4) * 1.1;
    const x = (ax + bx) / 2 - reach * Math.cos(tilt) + (1 - grip) * 12;
    const y = (ay + by) / 2 - reach * Math.sin(tilt);
    const pose = gripPose(steps, down, ms);
    const turn = smooth((ms - turnAt) / (returnAt - turnAt));
    const angle = tilt * 180 / Math.PI - 17 + 27 * turn;
    return { x, y, angle, pose, down };
}
