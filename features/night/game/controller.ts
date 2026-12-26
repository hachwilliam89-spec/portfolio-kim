import type { Input } from './simulation';
const actions = ['jump','strike','roll','paint','eat'] as const;
/** La première manette reconnue par le navigateur, avec ses boutons enfoncés. */
function read() {
    const pad = Array.from(navigator.getGamepads?.() ?? []).find(p => p?.mapping === 'standard') ?? undefined;
    return { pad, down: new Set(pad?.buttons.flatMap((b, i) => b.pressed ? [i] : [])) };
}
export function controller(toggle: () => void) {
    let last = new Set<number>([9]);
    let active: Gamepad | undefined;
    return {
        /** Le bouton qui vient de valider un choix du menu ne doit pas aussi faire sauter Pip. */
        resume() { try { last = read().down; } catch { last = new Set([0, 1, 9]); } },
        poll(input: Input, paused: boolean) {
            let down: Set<number>;
            try { ({ pad: active, down } = read()); } catch { return; }
            const pad = active;
            if (!pad) { last.clear(); return; }
            if (down.has(9) && !last.has(9)) toggle();
            if (!paused) {
                const axis = (i: number, a: number, b: number) => Number(down.has(b)) - Number(down.has(a)) ||
                    (Math.abs(pad.axes[i]) > 0.4 ? Math.sign(pad.axes[i]) : 0);
                input.x ||= axis(0,14,15);
                input.y ||= axis(1,12,13);
                input.jumpHeld ||= down.has(0);
                input.strikeHeld ||= down.has(1);
                actions.forEach((action, i) => { if (down.has(i) && !last.has(i)) input[action] = true; });
            }
            last = down;
        },
        pulse(hurt: boolean) {
            active?.vibrationActuator?.playEffect?.('dual-rumble', {
                duration: hurt ? 140 : 50, strongMagnitude: hurt ? 0.48 : 0.12, weakMagnitude: 0.25,
            }).catch(() => {});
        },
    };
}
