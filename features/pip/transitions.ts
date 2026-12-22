import type { Pose } from './poses';

// Passer d’une famille de poses à l’autre demande de poser ou de reprendre le portable.
export const lapPoses = new Set<Pose>(['idle', 'yawn', 'wave', 'work', 'work-tired', 'think', 'laugh', 'hide', 'scared', 'suspicious', 'dizzy', 'grimace']);
export const asidePoses = new Set<Pose>(['eat', 'digest', 'stretch', 'look', 'groom', 'moon-look', 'mirror']);

// Minutes depuis minuit, dans le fuseau du visiteur.
const meals = [
    [7 * 60, 9 * 60],
    [12 * 60, 13 * 60],
    [16 * 60, 17 * 60],
    [19 * 60, 20 * 60],
];
export function isMealTime(now: number) {
    const date = new Date(now);
    const minutes = date.getHours() * 60 + date.getMinutes();
    return meals.some(([start, end]) => minutes >= start && minutes < end);
}

type Transition = 'doze' | 'wake' | 'digest' | 'stow' | 'unstow';
type PoseState = {
    requested: Pose;
    settled: Pose;
    pose: Pose;
    transition: Transition | null;
};

export function requestedPose(rest: Pose, action: Pose | null, movement: Pose | null, landing: boolean): Pose {
    if (landing) return 'portal-look';
    return movement ?? action ?? rest;
}

export function initialPose(pose: Pose): PoseState {
    return { requested: pose, settled: pose, pose, transition: null };
}

function isTravel(pose: Pose) {
    return pose === 'winded' || pose === 'hurry' || pose === 'travel-roll' || pose === 'edge'
        || pose.startsWith('run-') || pose.startsWith('dash-') || pose.startsWith('start-') || pose.startsWith('stop-');
}

function laptopGesture(from: Pose, to: Pose) {
    if (lapPoses.has(from) && asidePoses.has(to)) return 'stow';
    if (asidePoses.has(from) && lapPoses.has(to)) return 'unstow';
    return null;
}

/** Pendant un trajet Pip conserve le souvenir du repos, sans rejouer un endormissement après chaque prise. */
export function changePose(before: PoseState, requested: Pose, animate: boolean): PoseState {
    if (isTravel(requested)) return { ...initialPose(requested), settled: before.settled };
    if (!animate) return initialPose(requested);
    const rest = requested === 'idle' || requested === 'work';
    let transition: Transition | null = null;
    if (requested === 'sleep' && before.settled !== 'sleep') transition = 'doze';
    else if (rest && before.transition === 'doze') transition = 'wake';
    else if (rest && before.settled === 'eat') transition = 'digest';
    else transition = laptopGesture(before.pose, requested);
    return { requested, settled: requested, transition, pose: transition ?? requested };
}

export function settlePose(state: PoseState): PoseState {
    if (!state.transition) return state;
    const transition = laptopGesture(state.pose, state.requested);
    return { ...state, transition, pose: transition ?? state.requested };
}
