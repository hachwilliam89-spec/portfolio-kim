/**
 * Les trois oiseaux du ciel de l'accueil (soleil / lune en 1180, 230 dans le viewBox du calque du ciel), peints
 * au pinceau mouillé comme celui qui s'envole du pin (ink-wet-bird.ts) : le proche, ailes à plat, dense ;
 * le moyen, ailes relevées en V ; le lointain, tout près de l'astre, plonge ailes rejetées en arrière. Déterministe.
 */
import { paintWetBird, WET_DIVE, WET_FLAP, type WetStroke, type WingPose } from './ink-wet-bird';

export type Bird = { strokes: WetStroke[]; transform: string; opacity: number };

type Spec = { body: [number, number]; span: number; tilt: number; pose: WingPose; opacity: number; seed: number };

const SPECS: Spec[] = [
    { body: [1070, 356], span: 40, tilt: -7, pose: WET_FLAP[2], opacity: 0.86, seed: 70211 },
    { body: [1090, 296], span: 24, tilt: 9, pose: WET_FLAP[0], opacity: 0.55, seed: 70212 },
    { body: [1098, 244], span: 15, tilt: -14, pose: WET_DIVE, opacity: 0.4, seed: 70213 },
];

export const BIRDS: Bird[] = SPECS.map(spec => ({
    strokes: paintWetBird(spec.seed, spec.pose),
    // Les poses ont une envergure d'environ 2 × 44 : on ramène chaque oiseau à la sienne.
    transform: `translate(${spec.body[0]} ${spec.body[1]}) rotate(${spec.tilt + spec.pose.tilt}) scale(${(spec.span / 44).toFixed(3)})`,
    opacity: spec.opacity,
}));
