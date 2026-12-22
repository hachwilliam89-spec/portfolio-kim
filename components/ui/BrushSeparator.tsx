'use client';

import { motion, useReducedMotion, type Variants } from 'framer-motion';

/** Un coup de pinceau qui se trace de gauche à droite (découpe animée, la forme reste celle du dessin). */
const stroke = (delay: number, duration = 0.6): Variants => ({
    still: { clipPath: 'inset(-20% 0% -20% 0%)', transition: { duration: 0 } },
    hidden: { clipPath: 'inset(-20% 100% -20% 0%)' },
    shown: { clipPath: 'inset(-20% 0% -20% 0%)', transition: { delay, duration, ease: [0.6, 0, 0.2, 1] } },
});

/** Le sceau se tamponne une fois les traits posés. */
const seal: Variants = {
    still: { opacity: 1, scale: 1, rotate: 0, transition: { duration: 0 } },
    hidden: { opacity: 0, scale: 1.8, rotate: -14 },
    shown: { opacity: 1, scale: 1, rotate: 0, transition: { delay: 0.85, type: 'spring', stiffness: 420, damping: 18 } },
};

/**
 * Traits de pinceau entre les sections. À leur entrée dans l'écran, ils se tracent comme à l'encre
 * (gauche, puis droite), puis le sceau vermillon se tamponne. Mouvement réduit : dessin immédiat.
 */
export default function BrushSeparator() {
    const reduceMotion = useReducedMotion();
    return (
        <div className="flex h-20 w-full items-center justify-center px-6 md:h-24" aria-hidden="true">
            <motion.svg
                className="h-auto w-full max-w-[25rem] text-ink opacity-55"
                viewBox="0 0 400 76"
                fill="none"
                focusable="false"
                initial="hidden"
                animate={reduceMotion ? 'still' : undefined}
                whileInView={reduceMotion ? undefined : 'shown'}
                viewport={{ once: true, amount: 0.9 }}
            >
                <motion.path variants={stroke(0)} d="M22 40Q62 34 172 38L173 40Q71 38 22 40Z" fill="currentColor" opacity=".75" />
                <motion.path variants={stroke(0.38)} d="M225 38Q308 35 379 40Q283 38 225 41Z" fill="currentColor" opacity=".75" />
                <motion.path variants={stroke(0.15, 0.9)} d="M45 43Q93 40 149 42M244 43Q303 40 351 42" stroke="currentColor" strokeWidth=".5" opacity=".35" />
                <motion.g variants={seal} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
                    <path d="M194 31L207 32L206 45L193 44Z" className="fill-vermillon dark:fill-[#e98c70]" />
                    <path d="M197 35L203 35L203 41L197 41Z" className="stroke-washi" strokeWidth=".8" />
                </motion.g>
            </motion.svg>
        </div>
    );
}
