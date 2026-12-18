'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import type { IconType } from 'react-icons';
import { SiAngular, SiReact, SiExpo, SiNextdotjs, SiTypescript, SiTailwindcss, SiNestjs, SiSpring, SiPython, SiPostgresql, SiMongodb, SiSqlite, SiRabbitmq, SiRedis, SiKeycloak, SiVitest, SiPytest, SiDocker, SiGithubactions, SiGit, SiNx } from 'react-icons/si';
import SectionTitle from './SectionTitle';
import { dryStroke, polygon, seeded, type Point } from './ink-brush';
import { useLanguage, fr, en } from '@/lib/i18n';

const techIcons: Record<string, IconType | null> = {
    'Angular': SiAngular,
    'React': SiReact,
    'React Native / Expo': SiExpo,
    'Next.js': SiNextdotjs,
    'TypeScript': SiTypescript,
    'Tailwind CSS': SiTailwindcss,
    'NestJS / Node.js': SiNestjs,
    'Spring Boot / Java': SiSpring,
    'Python': SiPython,
    'API REST': null,
    'PostgreSQL': SiPostgresql,
    'MongoDB': SiMongodb,
    'SQLite': SiSqlite,
    'RabbitMQ': SiRabbitmq,
    'Redis': SiRedis,
    'Keycloak / OIDC': SiKeycloak,
    'Jest / Vitest': SiVitest,
    'pytest': SiPytest,
    'Playwright': null,
    'Docker': SiDocker,
    'GitHub Actions / GitLab CI': SiGithubactions,
    'Git': SiGit,
    'Architecture hexagonale': null,
    'Nx': SiNx,
    'Scrum': null,
};

const skillKeys = [
    { key: 'frontend' as const, items: ['Angular', 'React', 'Next.js', 'React Native / Expo', 'TypeScript', 'Tailwind CSS'] },
    { key: 'backend' as const, items: ['NestJS / Node.js', 'Spring Boot / Java', 'Python', 'API REST'] },
    { key: 'database' as const, items: ['PostgreSQL', 'MongoDB', 'SQLite'] },
    { key: 'messaging' as const, items: ['RabbitMQ', 'Redis', 'Keycloak / OIDC'] },
    { key: 'testing' as const, items: ['Jest / Vitest', 'pytest', 'Playwright'] },
    { key: 'devops' as const, items: ['Docker', 'GitHub Actions / GitLab CI', 'Git'] },
    { key: 'practices' as const, items: ['Architecture hexagonale', 'Nx', 'Scrum'] },
];

/** Frise : un trait vertical au pinceau à demi sec, une goutte d'encre par repère (la dernière, à venir, au vermillon). */
const timelineStroke = dryStroke(seeded(20261223), [6, 2], [6.4, 238], 3.4, 0.7);
const blotRandom = seeded(20261224);
const blots = Array.from({ length: 4 }, () => polygon(Array.from({ length: 14 }, (_, index): Point => {
    const angle = index / 14 * Math.PI * 2;
    const radius = 5.2 * (0.86 + blotRandom() * 0.24);
    return [7 + Math.cos(angle) * radius * 1.08, 7 + Math.sin(angle) * radius * 0.94];
})));

function Timeline({ label, steps }: { label: string; steps: readonly { date: string; title: string; place: string }[] }) {
    return (
        <div className="relative mt-7">
            <svg aria-hidden="true" viewBox="0 0 12 240" preserveAspectRatio="none"
                className="pointer-events-none absolute left-[0.1875rem] top-2 bottom-3 w-3 text-ink">
                <g fill="currentColor" opacity=".5">
                    <path d={timelineStroke.dense} />
                    <path d={timelineStroke.light} />
                </g>
            </svg>
            <ol aria-label={label} className="relative space-y-4">
                {steps.map((step, index) => (
                    <li key={step.date} className="paper-step relative pl-8">
                        <svg aria-hidden="true" viewBox="0 0 14 14"
                            className={`absolute left-0 top-[0.1875rem] w-[1.125rem] h-[1.125rem] ${index === steps.length - 1 ? 'text-vermillon dark:text-[#e98c70]' : 'text-ink'}`}>
                            <path d={blots[index % blots.length]} fill="currentColor" opacity={index === steps.length - 1 ? .95 : .85} />
                        </svg>
                        <p className="text-meta font-bold uppercase tracking-wider text-vermillon dark:text-[#e98c70]">{step.date}</p>
                        <p className="text-[0.9375rem] font-semibold leading-6 text-ink">{step.title}</p>
                        <p className="text-[0.8125rem] leading-5 text-ink/75">{step.place}</p>
                    </li>
                ))}
            </ol>
        </div>
    );
}

function ChineseSeal() {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
            whileInView={{ opacity: 1, scale: 1, rotate: -3 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.8, type: "spring", stiffness: 200, damping: 15 }}
            className="absolute -bottom-3 -right-3 md:bottom-4 md:right-4"
            title="金 - Kim"
            aria-hidden="true"
        >
            <svg className="w-14 h-14 md:w-16 md:h-16" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
                <path
                    d="M 4 3 L 55 4 Q 57 4, 57 6 L 56 54 Q 56 56, 54 56 L 5 55 Q 3 55, 3 53 L 4 5 Q 4 3, 6 3 Z"
                    fill="#c73e1d"
                    opacity="0.9"
                />
                <path
                    d="M 8 8 L 10 7 M 50 10 L 52 8 M 7 50 L 9 52 M 48 51 L 51 50"
                    stroke="#a33318"
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity="0.5"
                />
                <g fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M 18 16 L 42 16" />
                    <path d="M 22 20 L 15 30" />
                    <path d="M 38 20 L 45 30" />
                    <path d="M 30 16 L 30 32" />
                    <path d="M 16 36 L 44 36" />
                    <path d="M 30 36 L 30 48" />
                    <path d="M 20 42 L 24 46" />
                    <path d="M 40 42 L 36 46" />
                    <path d="M 18 52 L 42 52" />
                </g>
            </svg>
        </motion.div>
    );
}

export default function About() {
    const { lang } = useLanguage();
    const t = lang === 'fr' ? fr : en;

    return (
        <section id="about" className="max-w-6xl mx-auto px-4 pt-10 pb-16">
            <SectionTitle>{t.about.title}</SectionTitle>

            <div className="grid md:grid-cols-2 gap-8">
                {/* Parcours */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="relative paper-panel p-6 sm:p-8"
                >
                    <h3 className="font-display text-2xl font-bold text-vermillon dark:text-[#e98c70] mb-5">{t.about.background}</h3>
                    <div className="pb-14 text-[0.9375rem] text-ink leading-7">
                        <p className="reading-copy" dangerouslySetInnerHTML={{ __html: t.about.story.replace(/<strong>/g, '<strong class="text-ink font-bold">') }} />
                        <Timeline label={t.about.timelineLabel} steps={t.about.timeline} />
                        <section aria-labelledby="about-awards" className="mt-6 border-t border-gold/30 pt-5">
                            <h4 id="about-awards" className="mb-3 font-display text-xl font-bold text-ink">
                                {t.about.awards.title}
                            </h4>
                            <figure className="grid items-center gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                                <Image
                                    src="/images/velcorex-remise-prix.webp"
                                    alt={t.about.awards.alt}
                                    width={484}
                                    height={336}
                                    sizes="(max-width: 767px) calc(100vw - 5rem), (max-width: 1023px) 40vw, 200px"
                                    className="w-full rounded-md border border-gold/30"
                                />
                                <figcaption className="text-sm leading-6">
                                    <strong className="block text-vermillon dark:text-[#e98c70]">{t.about.awards.prize}</strong>
                                    <span className="mt-1 block">{t.about.awards.caption}</span>
                                </figcaption>
                            </figure>
                            <div className="mt-4 space-y-2 text-sm leading-6">
                                <a href="https://hackathon-mulhouse.com/hackathon-mulhouse-2026/"
                                    className="font-semibold text-vermillon underline decoration-vermillon/50 underline-offset-4 dark:text-[#e98c70]">
                                    {t.about.awards.challenge}
                                </a>
                                <p>{t.about.awards.approach}</p>
                                <p>{t.about.awards.goal}</p>
                            </div>
                        </section>
                    </div>
                    <ChineseSeal />
                </motion.div>

                {/* Compétences */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="paper-panel p-6 sm:p-8"
                >
                    <h3 className="font-display text-2xl font-bold text-vermillon dark:text-[#e98c70] mb-5">{t.about.skills}</h3>
                    <div className="space-y-5">
                        {skillKeys.map((skillGroup) => (
                            <div key={skillGroup.key}>
                                <p className="paper-category text-meta uppercase tracking-wider text-ink/80 mb-2 font-bold">
                                    {t.about.categories[skillGroup.key]}
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {skillGroup.items.map((skill: string) => {
                                        const Icon = techIcons[skill];
                                        return (
                                            <span
                                                key={skill}
                                                className="paper-tag text-meta font-medium flex items-center gap-1.5"
                                            >
                                                {Icon && <Icon className="text-sm" aria-hidden="true" />}
                                                {lang === 'en' ? ({ 'API REST': 'REST API', 'Architecture hexagonale': 'Hexagonal architecture' }[skill] ?? skill) : skill}
                                            </span>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                        <p className="border-t border-gold/30 pt-4 reading-copy text-ink">
                            <strong>PHP / Laravel</strong> — {t.about.laravelExercise}
                        </p>
                    </div>
                </motion.div>
            </div>
        </section>
    );
}