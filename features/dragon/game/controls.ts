/** Commandes du vol : souris (le dragon suit le pointeur), doigt (manette virtuelle), clavier et manette. */
const KEYS: Record<string, readonly [number, number]> = {
    // La place des touches compte, pas leur lettre : KeyW est Z sur un clavier français.
    ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0],
};
/** Croix directionnelle et bouton Start d'une manette standard. */
const CROSS: readonly [number, number, number][] = [[12, 0, -1], [13, 0, 1], [14, -1, 0], [15, 1, 0]];
const START = 9;
const STICK_REACH = 70;

function readPad() {
    try { return Array.from(navigator.getGamepads?.() ?? []).find(p => p?.mapping === 'standard') ?? null; } catch { return null; }
}

export function flightControls(surface: HTMLElement, onPause: () => void) {
    const keys = new Set<string>();
    let pointer: { x: number; y: number } | null = null;
    let stick: { id: number; x: number; y: number; dx: number; dy: number } | null = null;
    let armed = false;
    // Le Start qui vient de reprendre la partie doit être relâché avant de compter de nouveau.
    let startHeld = true;

    const onKeyDown = (event: KeyboardEvent) => {
        if (!armed) return;
        if (event.metaKey || event.ctrlKey || event.altKey) {
            // macOS ne signale pas le relâchement des touches tenues pendant Cmd.
            keys.clear();
            return;
        }
        if (!KEYS[event.code]) return;
        keys.add(event.code);
        pointer = null;
        event.preventDefault();
    };
    const onKeyUp = (event: KeyboardEvent) => { keys.delete(event.code); };
    const onDown = (event: PointerEvent) => {
        if (!armed || !event.isPrimary || event.pointerType === 'mouse') return;
        pointer = null;
        surface.setPointerCapture(event.pointerId);
        stick = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0 };
    };
    const onMove = (event: PointerEvent) => {
        if (!armed) return;
        if (event.pointerType === 'mouse') {
            pointer = { x: event.clientX, y: event.clientY };
            return;
        }
        if (!stick || event.pointerId !== stick.id) return;
        stick.dx = event.clientX - stick.x;
        stick.dy = event.clientY - stick.y;
        // La manette suit le doigt quand il s'éloigne trop : on peut tourner en rond sans lever le pouce.
        const excess = 1 - STICK_REACH / Math.max(STICK_REACH, Math.hypot(stick.dx, stick.dy));
        stick.x += stick.dx * excess;
        stick.y += stick.dy * excess;
    };
    const onUp = (event: PointerEvent) => { if (event.pointerId === stick?.id) stick = null; };
    const onLeave = () => { pointer = null; };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    surface.addEventListener('pointerdown', onDown);
    surface.addEventListener('pointermove', onMove);
    surface.addEventListener('pointerup', onUp);
    surface.addEventListener('pointercancel', onUp);
    surface.addEventListener('pointerleave', onLeave);

    const angle = (x: number, y: number, dead = 0) => Math.hypot(x, y) > dead ? Math.atan2(y, x) : null;

    return {
        /** Écoute le joueur, ou l'oublie (menu ouvert). */
        arm(on: boolean) {
            armed = on;
            startHeld = true;
            keys.clear();
            pointer = null;
            stick = null;
        },
        /** Le pouce posé sur l'écran, pour dessiner sa manette. */
        stick: () => stick,
        /** Le cap voulu, vu depuis la tête du dragon à l'écran ; null : tout droit. */
        heading(head: { x: number; y: number }): number | null {
            const pad = readPad();
            const start = pad?.buttons[START]?.pressed ?? false;
            if (start && !startHeld) onPause();
            startHeld = start;
            if (!armed) return null;
            let x = 0, y = 0;
            for (const code of keys) {
                x += KEYS[code][0];
                y += KEYS[code][1];
            }
            if (x || y) return Math.atan2(y, x);
            if (stick) return angle(stick.dx, stick.dy, 10);
            if (pad) {
                for (const [button, dx, dy] of CROSS) {
                    if (!pad.buttons[button]?.pressed) continue;
                    x += dx;
                    y += dy;
                }
                const wanted = angle(x, y) ?? angle(pad.axes[0] ?? 0, pad.axes[1] ?? 0, 0.35);
                if (wanted !== null) {
                    pointer = null;
                    return wanted;
                }
            }
            return pointer && angle(pointer.x - head.x, pointer.y - head.y, 26);
        },
        destroy() {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
            surface.removeEventListener('pointerdown', onDown);
            surface.removeEventListener('pointermove', onMove);
            surface.removeEventListener('pointerup', onUp);
            surface.removeEventListener('pointercancel', onUp);
            surface.removeEventListener('pointerleave', onLeave);
        },
    };
}
