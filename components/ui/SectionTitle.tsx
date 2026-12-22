'use client';

import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { dryStroke, seeded } from '@/lib/ink/ink-brush';

/**
 * Trait de pinceau sous le titre, comme une signature : un seul geste au pinceau à demi sec,
 * légèrement montant, qui se trace de gauche à droite quand le titre entre à l'écran.
 */
const underline = dryStroke(seeded(20261215), [6, 9], [214, 5], 7, 1.3);

interface SectionTitleProps {
    children: React.ReactNode;
    className?: string;
}

export default function SectionTitle({ children, className = '' }: SectionTitleProps) {
    const reduceMotion = useReducedMotion();
    const maskId = useId();
    return (
        <div className={`relative w-full pb-4 text-center ${className || 'mb-12'}`}>
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: reduceMotion ? 0 : 0.5 }}
                className="relative inline-block px-8 py-3"
            >
                {/* Encadré coins chinois avec pulsation */}
                <motion.svg
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    viewBox="0 0 200 60"
                    preserveAspectRatio="none"
                    xmlns="http://www.w3.org/2000/svg"
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: reduceMotion ? 0 : 0.5, delay: reduceMotion ? 0 : 0.3 }}
                >
                    <motion.g
                        stroke="#c73e1d"
                        strokeWidth="2"
                        fill="none"
                        strokeLinecap="square"
                        initial={{ opacity: 0.5 }}
                        animate={{ opacity: reduceMotion ? 0.7 : [0.5, 0.9, 0.5] }}
                        transition={{
                            duration: reduceMotion ? 0 : 3,
                            repeat: reduceMotion ? 0 : Infinity,
                            ease: "easeInOut"
                        }}
                    >
                        {/* Coin haut gauche */}
                        <path d="M 2 18 L 2 2 L 18 2" />
                        <path d="M 6 12 L 6 6 L 12 6" />

                        {/* Coin haut droit */}
                        <path d="M 182 2 L 198 2 L 198 18" />
                        <path d="M 188 6 L 194 6 L 194 12" />

                        {/* Coin bas gauche */}
                        <path d="M 2 42 L 2 58 L 18 58" />
                        <path d="M 6 48 L 6 54 L 12 54" />

                        {/* Coin bas droit */}
                        <path d="M 182 58 L 198 58 L 198 42" />
                        <path d="M 188 54 L 194 54 L 194 48" />
                    </motion.g>
                </motion.svg>

                <h2 className="font-display text-4xl md:text-5xl font-bold text-ink relative z-10">
                    {children}
                </h2>
                <svg aria-hidden="true" viewBox="0 0 220 14" className="pointer-events-none absolute left-1/2 top-full mt-2 h-3.5 w-[min(13.75rem,70%)] -translate-x-1/2 overflow-visible text-ink">
                    <defs>
                        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="-6" width="220" height="26">
                            <motion.path d="M0 9L220 5" stroke="white" strokeWidth="18" fill="none"
                                initial={{ pathLength: 0 }}
                                whileInView={{ pathLength: 1 }}
                                viewport={{ once: true }}
                                transition={{ duration: reduceMotion ? 0 : 0.75, delay: reduceMotion ? 0 : 0.55, ease: [0.45, 0, 0.2, 1] }} />
                        </mask>
                    </defs>
                    <g fill="currentColor" mask={`url(#${maskId})`} opacity=".8">
                        <path d={underline.dense} />
                        <path d={underline.light} fillOpacity=".55" />
                    </g>
                </svg>
            </motion.div>
        </div>
    );
}