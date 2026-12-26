import { FestivalMask, Silk, useWardrobe } from '../Outfit';
import { transformLeaf } from '@/features/sumi/ink-hideouts';
import { useId, useSyncExternalStore } from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/lib/i18n';
import type { FrameTrack } from './frame-track';
import type { Landing } from './pip-landing';
import { pipFraming } from './pip-framing';
import { frames, stride, delayFor, hurryDuration, spriteDirectories, type Pose } from './poses';
import { eyeAnchors, screenLitSprites, glassesTransform, gazeFile, spriteSource } from './sprites';

const SUMI_LEAF = transformLeaf(0, [0, 0]);

type Playback = {
    pose: Pose;
    track: FrameTrack;
    still: boolean;
    landing: Landing | null;
    facingLeftEdge: boolean;
};

function useDrawing(track: FrameTrack, pose: Pose, still: boolean) {
    const frame = useSyncExternalStore(track.subscribe, track.read, track.read);
    const sequence = frames[pose];
    return sequence[still || frame.pose !== pose ? 0 : frame.index % sequence.length];
}

const reactionSounds = {
    laugh: { fr: 'Hi hi !', en: 'Hee hee!' },
    scared: { fr: 'Aah !', en: 'Eek!' },
    snore: { fr: 'Rrr…', en: 'Zzz…' },
} as const;

export function PipReaction({ pose, track, still, landing, facingLeftEdge }: Playback) {
    const { lang } = useLanguage();
    const currentFrame = useDrawing(track, pose, still);
    const reactionPose = pose === 'sleep' && (currentFrame === 26 || currentFrame === 28) ? 'snore' : pose;
    const reaction = !still && pose === 'portal-look'
        ? landing?.home ? (lang === 'fr' ? 'Ouf !' : 'Phew!') : (lang === 'fr' ? 'Hein ?' : 'Huh?')
        : !still && (reactionPose === 'laugh' || reactionPose === 'scared' || reactionPose === 'snore')
        ? reactionSounds[reactionPose][lang] : null;
    if (!reaction) return null;
    return (
        <motion.span key={pose} aria-hidden="true" data-pip-reaction
            className={`pointer-events-none absolute -top-3 z-40 whitespace-nowrap font-script text-sm font-semibold italic leading-none text-vermillon dark:text-[#e8b096] ${facingLeftEdge ? 'left-1/2' : 'right-1/2'}`}
            style={{ textShadow: '0 1px 5px var(--color-washi)' }}
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: [0, 1, 1, 0], y: [3, -1, -3, -7] }}
            transition={{ duration: pose === 'portal-look' ? 1.18 : pose === 'laugh' ? .95 : .42,
                delay: pose === 'portal-look' ? 1.46 : 0, times: [0, .18, .64, 1], ease: 'easeOut' }}>
            {reaction}
        </motion.span>
    );
}

type BodyProps = Playback & {
    sumiLeaf: boolean;
    size: number;
    mirrorFace: number;
    gaze: number | null;
    cardGaze: boolean;
    hurryLook: number | null;
};

export function PipBody({ sumiLeaf, pose, track, still, landing, facingLeftEdge, size, mirrorFace, gaze, cardGaze, hurryLook }: BodyProps) {
    const { pip } = useWardrobe();
    const screenGlowId = useId();
    const drawing = useDrawing(track, pose, still);
    const currentFrame = pose === 'mirror' ? mirrorFace : landing?.sprite ?? drawing;
    const walking = pose.startsWith('run-') || pose.startsWith('dash-');
    const bodyMotion = still ? { y: 0, rotate: 0, scaleX: 1, scaleY: 1 }
        : pose === 'hurry' ? { y: [0, -size * .055, 0],
            rotate: [0, facingLeftEdge ? 2 : -2, 0], scaleX: 1, scaleY: 1 }
        : pose === 'winded' ? { y: [0, -1, 0, -1, 0], rotate: 0, scaleX: 1, scaleY: [1, 1.035, .98, 1.022, 1] }
        : walking ? { y: [0, -1.2, 0], rotate: [0, .7, 0], scaleX: 1, scaleY: 1 }
        : pose === 'edge' ? { y: currentFrame === 12 || currentFrame === 10 ? -size * .025 : 0,
            rotate: 0, scaleX: 1, scaleY: 1 }
                : { y: 0, rotate: 0, scaleX: 1, scaleY: pose === 'idle' ? [1, 1.014, 1] : 1 };
    const gazing = !still && gaze !== null
        && ((pose === 'idle' && (currentFrame === 0 || cardGaze)) || (pose === 'work' && cardGaze));
    const sheet = pose === 'hurry' || gazing ? null : spriteDirectories[pose] ?? pose;
    const shownSprite = sheet && `${sheet}/${currentFrame}`;
    const glassesAnchor = shownSprite && (pose === 'work' || pose === 'work-tired' || pose === 'think' || pose === 'stow' || pose === 'unstow')
        ? eyeAnchors[shownSprite] : undefined;
    const bundled = ['roll','travel-roll','doze','wake'].includes(pose);
    const wardrobe = {
        name: 'pip' as const, folded: pose === 'sleep', display: bundled && pip.display === 'wear' ? 'pin' as const : pip.display,
        x: glassesAnchor ? (glassesAnchor[0]+glassesAnchor[2])/2 : 96,
        y: walking ? 97 : glassesAnchor ? glassesAnchor[1]+35 : 124,
        flip: pose.endsWith('-right'), scale: walking ? .77 : .9,
    };
    const mirrored = ((walking || sheet === 'kim-elan') && (pose.endsWith('-right') || (pose === 'winded' && facingLeftEdge)))
                    || (pose === 'portal-look' && landing?.left && currentFrame < 3);
    const screenLit = shownSprite !== null && screenLitSprites.has(shownSprite);
    return (
        <motion.div
            className="pip-body relative z-10 h-full w-full"
            style={{ transformOrigin: '50% 92%' }}
            animate={bodyMotion}
            transition={{ duration: still ? 0 : pose === 'winded' ? .46 : pose === 'hurry' ? hurryDuration / 1000 : walking ? delayFor(pose) * stride.length / 1000 : pose === 'edge' ? .09 : 4.8,
                repeat: still || pose === 'winded' || pose === 'hurry' || pose === 'edge' ? 0 : Infinity, ease: 'easeInOut' }}
        >
            {/* Le reflet et les lunettes restent solidaires du dessin. */}
            <div className="pointer-events-none relative h-full w-full" style={sheet && !(pose === 'wake' && currentFrame >= 30) ? pipFraming(sheet, currentFrame) : undefined}>
            <Silk {...wardrobe} back />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pose === 'hurry' ? gazeFile(hurryLook ?? (facingLeftEdge ? 4 : 0))
                : gazing ? gazeFile(gaze) : spriteSource(pose, currentFrame)} alt=""
                style={mirrored ? { transform: 'scaleX(-1)' } : undefined}
                draggable={false} className="relative block h-full w-full object-contain" />
            <Silk {...wardrobe} />
            {pip.display === 'wear' && <FestivalMask name="pip" mode={pip.mask} sheet={sheet ?? 'kim'}
                frame={currentFrame} flip={mirrored} eyes={glassesAnchor || undefined} />}
            {(screenLit || glassesAnchor) && (
                <svg data-pip-screen aria-hidden="true" viewBox="0 0 192 208" className="pointer-events-none absolute inset-0 h-full w-full">
                    <defs>
                        <radialGradient id={screenGlowId} cx="50%" cy="72%" r="66%">
                            <stop offset="0" stopColor="#a5dfff" stopOpacity=".65" />
                            <stop offset=".45" stopColor="#81caff" stopOpacity=".23" />
                            <stop offset="1" stopColor="#81caff" stopOpacity="0" />
                        </radialGradient>
                    </defs>
                    {screenLit && (
                        <g className="pip-screen-light">
                            <ellipse cx="91" cy="117" rx="58" ry="46" fill={`url(#${screenGlowId})`} />
                            {pose !== 'hide' && pose !== 'stow' && pose !== 'unstow' && (
                                <path d="M43 136Q93 132 131 138" stroke="#bceaff" strokeWidth="2.4" strokeOpacity=".75" strokeLinecap="round" fill="none" />
                            )}
                        </g>
                    )}
                    {glassesAnchor && (
                        <g data-pip-glasses transform={glassesTransform(glassesAnchor)}>
                            {/* Souvenir du cache-cache gagné à la 404 : la feuille de Sumi, posée sur sa tête quand il code. */}
                            {sumiLeaf && (
                                <g data-pip-sumi-leaf transform="translate(104 18) rotate(-16) scale(2.7)">
                                    <path d={SUMI_LEAF.shape} fill="#85ae40" stroke="#34491c" strokeWidth=".8" strokeLinejoin="round" />
                                    <path d={SUMI_LEAF.vein} fill="#294117" />
                                    <path d={SUMI_LEAF.light} fill="#fffdfa" fillOpacity=".45" />
                                </g>
                            )}
                            <g fill="#dae9ed" fillOpacity=".12" stroke="#756354" strokeWidth="3.2" strokeLinejoin="round">
                                <rect x="46" y="75" width="39" height="25" rx="4" />
                                <rect x="106" y="75" width="39" height="25" rx="4" />
                                <path d="M85 84Q95 79 106 84M39 80L46 82M145 82L152 80" fill="none" />
                            </g>
                            {/* The screen reflected in the lenses, only while it faces him. */}
                            {screenLit && <motion.g initial={false} animate={{ opacity: still ? .64 : [.56, .76, .64, .56] }}
                                transition={{ duration: 3.6, repeat: still ? 0 : Infinity, ease: 'easeInOut' }}>
                                <g fill="#8edcff">
                                    <rect x="49" y="78" width="33" height="19" rx="2" fillOpacity=".25" />
                                    <rect x="109" y="78" width="33" height="19" rx="2" fillOpacity=".25" />
                                    <path d="M50 94L65 79H72L54 97H50ZM110 94L125 79H132L114 97H110Z" fillOpacity=".65" />
                                </g>
                                <path d="M62 90H77M62 94H72M122 90H137M122 94H132" stroke="#cbf3ff" strokeWidth="1.5" strokeLinecap="round" />
                            </motion.g>}
                            <path d="M51 79H65M111 79H124" stroke="#fff" strokeOpacity=".5" strokeWidth="1.5" />
                        </g>
                    )}
                </svg>
            )}
            </div>
        </motion.div>
    );
}
