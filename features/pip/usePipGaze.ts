import { FLIGHT_EVENT, type FlightDetail } from '@/lib/scene-events';
import { useEffect, useState, type RefObject, type Dispatch, type SetStateAction } from 'react';

export function usePipGaze(buttonRef: RefObject<HTMLButtonElement | null>, reducedMotion: boolean, setStartle: Dispatch<SetStateAction<number>>) {
    const [gaze, setGaze] = useState<number | null>(null);
    const [cardGaze, setCardGaze] = useState(false);
    useEffect(() => {
        // His eyes follow a cursor moving nearby while he rests.
        if (reducedMotion) return;
        let frameId = 0;
        let current: number | null = null;
        let calm: ReturnType<typeof setTimeout> | undefined;
        let attention: ReturnType<typeof setTimeout> | undefined;
        let release: ReturnType<typeof setTimeout> | undefined;
        let watchedCard: Element | null = null;
        let watchingCard = false;
        const look = (next: number | null) => {
            if (next === current) return;
            current = next;
            setGaze(next);
        };
        const watchCard = (watching: boolean) => {
            if (watching === watchingCard) return;
            watchingCard = watching;
            setCardGaze(watching);
        };
        const direction = (dx: number, dy: number) => (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8;
        const reset = () => {
            cancelAnimationFrame(frameId);
            clearTimeout(attention);
            clearTimeout(release);
            clearTimeout(calm);
            watchedCard = null;
            release = undefined;
            look(null);
            watchCard(false);
        };
        const attendTo = (card: Element) => {
            clearTimeout(release);
            release = undefined;
            if (card === watchedCard) return;
            clearTimeout(attention);
            watchedCard = card;
            // A brief dwell prevents his head flicking when the pointer merely
            // crosses a card; measure the target when the glance starts.
            attention = setTimeout(() => {
                const rect = buttonRef.current?.getBoundingClientRect();
                if (!rect || !card.isConnected) return;
                const box = card.getBoundingClientRect();
                look(direction(box.left + box.width / 2 - rect.left - rect.width / 2,
                    box.top + box.height / 2 - rect.top - rect.height * .38));
                watchCard(true);
                clearTimeout(calm);
                calm = setTimeout(reset, 4500);
            }, 140);
        };
        const releaseCard = () => {
            clearTimeout(attention);
            watchedCard = null;
            if (!release && watchingCard) release = setTimeout(() => {
                release = undefined;
                look(null);
                watchCard(false);
            }, 220);
        };
        // Ses yeux suivent une feuille qui tombe près de lui, ou une luciole qui passe la nuit.
        let following = 0;
        const follow = (target: Element, duration: number) => {
            if (watchingCard || following) return;
            const until = performance.now() + duration;
            const step = (time: number) => {
                const rect = buttonRef.current?.getBoundingClientRect();
                if (time > until || !target.isConnected || !rect) {
                    following = 0;
                    look(null);
                    return;
                }
                const box = target.getBoundingClientRect();
                look(direction(box.left + box.width / 2 - rect.left - rect.width / 2, box.top + box.height / 2 - rect.top - rect.height * .38));
                following = requestAnimationFrame(step);
            };
            following = requestAnimationFrame(step);
        };
        const near = (target: Element, reach: number) => {
            const rect = buttonRef.current?.getBoundingClientRect();
            const box = target.getBoundingClientRect();
            return !!rect && box.width > 0 && Math.hypot(box.left - rect.left, box.top - rect.top) < reach;
        };
        const onLeafFalling = (event: WindowEventMap['ink:leaf']) => {
            const leaf = event.detail.leaf;
            // Mesurée une fois la chute commencée, quand la feuille a pris sa place à l'écran.
            window.setTimeout(() => { if (near(leaf, 560)) follow(leaf, 3200); }, 250);
        };
        const fireflyWatch = window.setInterval(() => {
            if (!document.documentElement.classList.contains('dark') || document.hidden || Math.random() < .5) return;
            const candidates = [...document.querySelectorAll('.ink-firefly')].filter(fly => near(fly, 640));
            if (candidates.length) follow(candidates[Math.floor(Math.random() * candidates.length)], 4200);
        }, 9000);
        window.addEventListener('ink:leaf', onLeafFalling);
        // Batman arrive : Pip le regarde venir.
        const onBatman = (event: WindowEventMap['batman:say']) => {
            if (event.detail !== 'arrive') return;
            window.setTimeout(() => {
                const batman = document.querySelector('[data-batman-phase]');
                if (batman && near(batman, 420)) follow(batman, 2600);
            }, 200);
        };
        window.addEventListener('batman:say', onBatman);
        // Un bond ou un envol attire son regard. Le papillon ne le fait pas sursauter.
        let surprise: number | undefined;
        let pursuit: number | undefined;
        const onBirdFlight = (event: CustomEvent<FlightDetail>) => {
            const { bird, duration, quiet } = event.detail;
            const rect = buttonRef.current?.getBoundingClientRect();
            if (!rect || rect.width === 0 || rect.bottom < 0 || rect.top > window.innerHeight) return;
            clearTimeout(surprise);
            clearTimeout(pursuit);
            if (!quiet) surprise = window.setTimeout(() => setStartle(count => count + 1), 140);
            clearTimeout(attention);
            watchedCard = null;
            watchCard(false);
            cancelAnimationFrame(following);
            following = 0;
            pursuit = window.setTimeout(() => follow(bird, duration), 200);
        };
        window.addEventListener(FLIGHT_EVENT, onBirdFlight);
        // Le tigre gronde : la fuite de Pip (grimper le long du bord, la page remonte avec lui) se joue plus haut.
        const onTigerRoar = () => {
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setStartle(count => count + 1);
        };
        window.addEventListener('ink:tiger-roar', onTigerRoar);

        const onMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch' || following) return;
            cancelAnimationFrame(frameId);
            frameId = requestAnimationFrame(() => {
                const rect = buttonRef.current?.getBoundingClientRect();
                if (!rect) return;
                const eyes = { x: rect.left + rect.width / 2, y: rect.top + rect.height * .38 };
                // A hovered project card catches his eye from anywhere on the page.
                const card = event.target instanceof Element ? event.target.closest('[data-pip-project]') : null;
                if (card) {
                    attendTo(card);
                    return;
                }
                releaseCard();
                if (watchingCard) return;
                const dx = event.clientX - eyes.x;
                const dy = event.clientY - eyes.y;
                const distance = Math.hypot(dx, dy);
                look(distance > 380 || distance < rect.width * .25 ? null : direction(dx, dy));
                clearTimeout(calm);
                calm = setTimeout(() => look(null), 2500);
            });
        };
        const onFocus = (event: FocusEvent) => {
            const card = event.target instanceof Element ? event.target.closest('[data-pip-project]') : null;
            if (card) attendTo(card);
            else releaseCard();
        };
        const onPointerOut = (event: PointerEvent) => { if (event.relatedTarget === null) reset(); };
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('focusin', onFocus);
        window.addEventListener('pointerout', onPointerOut);
        window.addEventListener('scroll', reset, { passive: true });
        window.addEventListener('blur', reset);
        return () => {
            reset();
            cancelAnimationFrame(following);
            clearTimeout(surprise);
            clearTimeout(pursuit);
            clearInterval(fireflyWatch);
            window.removeEventListener('ink:leaf', onLeafFalling);
            window.removeEventListener('batman:say', onBatman);
            window.removeEventListener(FLIGHT_EVENT, onBirdFlight);
            window.removeEventListener('ink:tiger-roar', onTigerRoar);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('focusin', onFocus);
            window.removeEventListener('pointerout', onPointerOut);
            window.removeEventListener('scroll', reset);
            window.removeEventListener('blur', reset);
        };
    }, [buttonRef, reducedMotion, setStartle]);
    return { gaze, cardGaze };
}
