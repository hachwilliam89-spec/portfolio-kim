'use client';

import Link from 'next/link';

import { useEffect, useRef } from 'react';
import { useTheme } from './ThemeProvider';
import { SiAngular, SiReact, SiNextdotjs, SiNodedotjs, SiTypescript, SiSpring, SiDocker, SiNestjs, SiOpenjdk } from 'react-icons/si';
import { HiArrowDown } from 'react-icons/hi';
import { useLanguage, fr, en } from '@/lib/i18n';
import InkSeal from './InkSeal';
import InkLandscape from './InkLandscape';
import BatmanVisit from './BatmanVisit';
import './ink-landscape.css';
import { decorStill } from '@/lib/decor-motion';

const technologies = [
    { name: 'Angular', icon: SiAngular },
    { name: 'React', icon: SiReact }, { name: 'Next.js', icon: SiNextdotjs },
    { name: 'TypeScript', icon: SiTypescript }, { name: 'NestJS', icon: SiNestjs },
    { name: 'Node.js', icon: SiNodedotjs }, { name: 'Java', icon: SiOpenjdk },
    { name: 'Spring Boot', icon: SiSpring }, { name: 'Docker', icon: SiDocker },
];

export default function Hero() {
    const { lang } = useLanguage();
    const { theme } = useTheme();
    const t = lang === 'fr' ? fr : en;
    const sectionRef = useRef<HTMLElement>(null);

    useEffect(() => {
        const section = sectionRef.current;
        if (!section) return;
        let visible = false;
        const reduced = decorStill(); // mouvement réduit, ou téléphone (lib/decor-motion.ts)
        const update = () => {
            const running = visible && !document.hidden && !reduced.matches;
            section.dataset.running = String(running);
        };
        reduced.addEventListener('change', update);
        const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
        observer.observe(section);
        document.addEventListener('visibilitychange', update);
        return () => { observer.disconnect(); document.removeEventListener('visibilitychange', update); reduced.removeEventListener('change', update); };
    }, []);

    // Lever / coucher animé : uniquement sur un clic du bouton de thème, jamais au chargement
    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        const onSwitch = (event: Event) => {
            const section = sectionRef.current;
            if (!section) return;
            clearTimeout(timer);
            delete section.dataset.switch;
            void section.offsetWidth; // relance l'animation si on reclique pendant qu'elle tourne
            section.dataset.switch = (event as CustomEvent<string>).detail;
            timer = setTimeout(() => { delete section.dataset.switch; }, 3000);
        };
        window.addEventListener('theme-switch', onSwitch);
        return () => { window.removeEventListener('theme-switch', onSwitch); clearTimeout(timer); };
    }, []);

    return (
        <section id="home" ref={sectionRef} className="ink-hero relative isolate" data-running="false">
            <InkLandscape />
            {/* Le cachet du peintre, au coin de l'estampe. */}
            <InkSeal maskId="ink-hero-seal" className="ink-seal pointer-events-none absolute z-[5] text-vermillon" />
            <div className="hero-content relative z-10 mx-auto max-w-3xl px-6 text-center">
                <p className="mb-5 inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full border border-vermillon/30 bg-vermillon/10 text-[0.625rem] sm:text-xs font-medium tracking-[.08em] sm:tracking-[.25em] uppercase text-balance text-vermillon dark:text-[#e98c70]">
                    <span className="relative flex h-2 w-2" aria-hidden="true">
                        <span className="absolute inline-flex h-full w-full rounded-full bg-vermillon opacity-75 motion-safe:animate-ping" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-vermillon" />
                    </span>
                    {t.hero.badge}
                </p>
                <h1 className="font-display text-ink tracking-tight leading-[1.02]">
                    <span className="block font-script text-[clamp(2rem,3.6vw,3.1rem)] font-medium italic leading-none tracking-[.01em] text-ink/85 dark:text-ink/75">William Kim</span>
                    <span className="mt-1 block text-[clamp(4rem,7.5vw,6.5rem)] font-bold"><span className="relative inline-block">HACH
                        <span data-pip-home aria-hidden="true" style={{ width: 'clamp(3.25rem, 5.5vw, 4.75rem)', aspectRatio: '192 / 208' }} className={`absolute top-1/2 -translate-y-1/2 ${theme === 'dark' ? 'left-full ml-1 sm:ml-4' : 'right-full mr-1 sm:mr-4'}`} />
                        <BatmanVisit theme={theme} lang={lang} />
                    </span></span>
                </h1>
                <div className="mx-auto my-5 h-px w-20 bg-vermillon/65" />
                <p className="mx-auto max-w-xl reading-copy text-ink/75 text-balance">
                    {t.hero.projectIntro}{' '}
                    <Link href="/projets/trame" prefetch={false} className="font-semibold text-vermillon dark:text-[#e98c70] underline decoration-vermillon/50 underline-offset-4">Trame</Link>
                    {' '}{t.hero.projectOutcome}
                </p>
                <div data-pip-project className="internship-frame mx-auto mt-6 w-fit max-w-xl rounded-xl px-5 py-3">
                    <p className="reading-copy text-ink/80 text-balance">
                        <span className="relative mr-2 inline-flex h-1.5 w-1.5 align-middle" aria-hidden="true">
                            <span className="absolute inline-flex h-full w-full rounded-full bg-vermillon opacity-60 motion-safe:animate-[ping_2.4s_cubic-bezier(0,0,.2,1)_infinite] dark:bg-[#e98c70]" />
                            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-vermillon dark:bg-[#e98c70]" />
                        </span>
                        <span dangerouslySetInnerHTML={{ __html: t.hero.internship.replace(/<highlight>(.*?)<\/highlight>/g, '<strong class="font-semibold text-vermillon dark:text-[#e98c70]">$1</strong>') }} />
                    </p>
                    <p className="mt-1 font-reading text-[max(14px,0.875rem)] leading-relaxed text-ink/75 text-balance">{t.hero.internshipMission}</p>
                </div>
                <a href="#projects" className="mt-4 inline-flex min-h-11 items-center gap-2 px-3 text-sm font-medium text-ink/70 transition-colors hover:text-vermillon dark:hover:text-[#e98c70]">{t.hero.discover}<HiArrowDown className="h-4 w-4" aria-hidden="true" /></a>
                <ul role="list" className="mx-auto mt-4 grid max-w-sm grid-cols-3 gap-x-2 gap-y-3 md:flex md:max-w-none md:justify-center md:gap-x-3 lg:gap-x-4">
                    {technologies.map(({ name, icon: Icon }) => (
                        <li key={name} className="flex items-center justify-center gap-1.5 whitespace-nowrap text-xs text-ink/70"><Icon className="shrink-0 text-gold" aria-hidden="true" />{name}</li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
