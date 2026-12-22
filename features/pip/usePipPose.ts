import { useEffect, useState } from 'react';
import { playTime, type Pose } from './poses';
import { changePose, initialPose, isMealTime, requestedPose, settlePose } from './transitions';

type Routine = {
    now: number | null;
    idleSince: number;
    theme: 'dark' | 'light';
    visible: boolean;
    reducedMotion: boolean;
    movingPose: Pose | null;
    action: Pose | null;
    landing: boolean;
};

function restPose(night: boolean, eating: boolean, awake: boolean, working: boolean): Pose {
    if (night) return 'sleep';
    if (eating) return 'eat';
    if (!awake) return 'sleep';
    return working ? 'work' : 'idle';
}

export function usePipPose({ now, idleSince, theme, visible, reducedMotion, movingPose, action, landing }: Routine) {
    const [workPhase, setWorkPhase] = useState(false);
    const mealtime = now !== null && isMealTime(now);
    const awake = now !== null && now - idleSince < 60_000;
    const takingBite = mealtime && Math.floor(now / 1000) % 55 < 18;
    const dayWorkAllowed = now !== null && theme === 'light' && awake && !mealtime
        && visible && !reducedMotion && movingPose === null;
    const daytimeWorking = dayWorkAllowed && workPhase;
    const restingPose = restPose(theme === 'dark', takingBite || (mealtime && !awake), awake, daytimeWorking);
    const requested = requestedPose(restingPose, action, movingPose, landing);
    const animate = visible && !reducedMotion;
    const [state, setState] = useState(() => initialPose(requested));
    if (state.requested !== requested || (!animate && state.transition)) {
        setState(changePose(state, requested, animate));
    }

    // Une interruption invalide le minuteur de la pose précédente.
    useEffect(() => {
        if (!state.transition) return;
        const timer = setTimeout(() => setState(current => current === state ? settlePose(current) : current), playTime(state.transition));
        return () => clearTimeout(timer);
    }, [state]);

    useEffect(() => {
        // Après un trajet, un repas ou une pause en arrière-plan, Pip reprend tranquillement.
        const reset = requestAnimationFrame(() => setWorkPhase(false));
        if (!dayWorkAllowed) return () => cancelAnimationFrame(reset);
        let timer: ReturnType<typeof setTimeout>;
        const alternate = (working: boolean) => {
            timer = setTimeout(() => {
                setWorkPhase(working);
                alternate(!working);
            }, working ? 20_000 : 22_000);
        };
        alternate(true);
        return () => {
            cancelAnimationFrame(reset);
            clearTimeout(timer);
        };
    }, [dayWorkAllowed]);

    return { mealtime, awake, daytimeWorking, restingPose, pose: state.pose };
}
