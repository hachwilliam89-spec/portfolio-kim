'use client';

import { useState, useEffect, type MouseEvent } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { HiMenu, HiX, HiDownload } from 'react-icons/hi';
import { HiSun, HiMoon } from 'react-icons/hi2';
import { useLanguage, fr, en } from '@/lib/i18n';
import { useTheme } from './ThemeProvider';
import CvFlag from './CvFlag';
import Link from 'next/link';
import { dryStroke, polygon, seeded, type Point } from './ink-brush';

const MotionLink = motion.create(Link);

/** Le trait des titres, sous le lien de la section où l'on se trouve ; il glisse d'un lien à l'autre. */
const activeStroke = dryStroke(seeded(20261215), [6, 9], [214, 5], 7, 1.3);
/** Trait plus sec, plus nerveux, qui se pose sous le logo au survol. */
const logoStroke = dryStroke(seeded(20261231), [4, 8], [216, 6], 6, 2.1);

function Stroke({ stroke, className = '' }: { stroke: { dense: string; light: string }; className?: string }) {
    return (
        <svg aria-hidden="true" focusable="false" viewBox="0 0 220 14" preserveAspectRatio="none"
            className={`pointer-events-none block overflow-visible ${className}`}>
            <g fill="currentColor">
                <path d={stroke.dense} />
                <path d={stroke.light} fillOpacity=".55" />
            </g>
        </svg>
    );
}

/** Bord de tampon tiré à la main : un rectangle aux côtés un peu décalés. */
function roughRect(random: () => number, x0: number, y0: number, x1: number, y1: number, jitter: number) {
    const points: Point[] = [];
    const corners: Point[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    corners.forEach((corner, index) => {
        const next = corners[(index + 1) % 4];
        for (let step = 0; step < 10; step++) {
            const t = step / 10;
            points.push([corner[0] + (next[0] - corner[0]) * t + (random() - 0.5) * jitter, corner[1] + (next[1] - corner[1]) * t + (random() - 0.5) * jitter]);
        }
    });
    return polygon(points);
}
/** Manques d'encre là où le tampon n'a pas bien touché. */
function inkGaps(random: () => number, count: number, width: number, height: number, size: number) {
    return Array.from({ length: count }, () => {
        const x = random() * width, y = random() * height, r = size * (0.4 + random());
        return polygon(Array.from({ length: 5 }, (_, step): Point => {
            const angle = step * Math.PI * 2 / 5;
            return [x + Math.cos(angle) * r * 1.5 * (0.6 + random() * 0.7), y + Math.sin(angle) * r * (0.6 + random() * 0.7)];
        }));
    }).join('');
}
const frameRandom = seeded(20261232);
/** Version A : un cadre de sceau vermillon autour du mot, comme un cachet à bordure (zhuwen). */
const stampFrame = { ring: roughRect(frameRandom, 1.5, 1.5, 98.5, 34.5, 1.2) + roughRect(frameRandom, 4.2, 4.2, 95.8, 31.8, 1), gaps: inkGaps(frameRandom, 34, 100, 36, 0.9) };
const sealRandom = seeded(20261233);
/** Version B : un petit cachet plein, pressé devant le lien. */
const stampSeal = { body: roughRect(sealRandom, 1, 1, 19, 19, 1.1), gaps: inkGaps(sealRandom, 14, 20, 20, 0.55) };

export const STAMP: 'frame' | 'seal' = 'seal' as 'frame' | 'seal';

/** Le tampon de la section active : il se pose d'un coup, un peu de travers, à chaque changement de section. */
function ActiveStroke({ group }: { group: string }) {
    const maskId = `nav-stamp-${group}`;
    const press = {
        initial: { opacity: 0, scale: 1.45, rotate: -7 },
        animate: { opacity: 1, scale: 1, rotate: -2 },
        transition: { duration: 0.22, ease: [0.2, 0.9, 0.3, 1.25] as const },
    };
    if (STAMP === 'seal') {
        return (
            <motion.span {...press} className={`absolute ${group === 'mobile' ? '-left-3 h-3 w-3 -mt-1.5' : '-left-0.5 h-2.5 w-2.5 -mt-[.3125rem]'} top-1/2 text-vermillon dark:text-[#e98c70]`} aria-hidden="true">
                <svg viewBox="0 0 20 20" className="block h-full w-full">
                    <defs><mask id={maskId}><path d={stampSeal.body} fill="white" /><path d={stampSeal.gaps} fill="black" /></mask></defs>
                    <rect width="20" height="20" fill="currentColor" mask={`url(#${maskId})`} />
                </svg>
            </motion.span>
        );
    }
    return (
        <motion.span {...press} className={`absolute ${group === 'mobile' ? '-inset-x-0.5 -inset-y-1.5' : 'inset-x-0.5 inset-y-0.5'} text-vermillon/85 dark:text-[#e98c70]/85`} aria-hidden="true">
            <svg viewBox="0 0 100 36" preserveAspectRatio="none" className="block h-full w-full overflow-visible">
                <defs><mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="36">
                    <rect width="100" height="36" fill="white" /><path d={stampFrame.gaps} fill="black" />
                </mask></defs>
                <path d={stampFrame.ring} fillRule="evenodd" fill="currentColor" mask={`url(#${maskId})`} />
            </svg>
        </motion.span>
    );
}

const SECTIONS = ['projects', 'about', 'contact'] as const;

/**
 * Section où l'on se trouve : la dernière dont le haut a passé le premier tiers de l'écran, et le contact
 * dès qu'on touche le bas de la page (la section est trop courte pour atteindre ce tiers sur grand écran).
 */
function currentSection() {
    const bottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8;
    if (bottom && document.getElementById('contact')) return 'contact';
    const line = window.innerHeight * 0.35;
    let current = '';
    for (const id of SECTIONS) {
        const element = document.getElementById(id);
        if (!element) continue;
        const rect = element.getBoundingClientRect();
        if (rect.top <= line && rect.bottom > 80) current = id;
    }
    return current;
}

export default function Navbar() {
    const { lang, toggle } = useLanguage();
    const { theme, toggleTheme } = useTheme();
    const t = lang === 'fr' ? fr : en;
    const [scrolled, setScrolled] = useState(false);
    const [activeSection, setActiveSection] = useState('');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [cvDropdownOpen, setCvDropdownOpen] = useState(false);

    useEffect(() => {
        let frame = 0;
        const update = () => {
            frame = 0;
            setScrolled(window.scrollY > 20);
            setActiveSection(currentSection());
        };
        const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
        update();
        // Ouverture directe sur #contact (ou retour arrière) : le navigateur fait défiler après le premier rendu.
        const late = [150, 600, 1500].map(delay => window.setTimeout(schedule, delay));
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule, { passive: true });
        window.addEventListener('hashchange', schedule);
        return () => {
            window.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', schedule);
            window.removeEventListener('hashchange', schedule);
            late.forEach(timer => window.clearTimeout(timer));
            cancelAnimationFrame(frame);
        };
    }, []);

    const scrollToSection = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
        setMobileMenuOpen(false);
        if (window.location.pathname !== '/' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
        if (id === 'home') {
            window.scrollTo({ top: 0, behavior });
        } else {
            document.getElementById(id)?.scrollIntoView({ behavior, block: 'start' });
        }
    };

    const navItems = [
        { id: 'projects', label: t.nav.projects },
        { id: 'about', label: t.nav.about },
    ];

    return (
        <MotionConfig reducedMotion="user">
            <motion.nav
                initial={{ y: -100 }}
                animate={{ y: 0 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className={`ink-navbar fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
                    scrolled ? 'bg-washi/[.93] backdrop-blur-md' : 'bg-washi/80 backdrop-blur-sm'
                }`}
                data-scrolled={scrolled || undefined}
                role="navigation"
                aria-label={t.nav.mainNavigation}
            >
                {/* Lavis sous la barre : le papier se fond dans la page, sans filet ni ombre. */}
                <span aria-hidden="true" className="ink-navbar-wash" />
                <div className="max-w-7xl mx-auto px-6 lg:px-8">
                    <div className="flex justify-between items-center h-20">
                        {/* Logo */}
                        <Link
                            href="/#home"
                            onClick={event => scrollToSection(event, 'home')}
                            className="relative group"
                            aria-label={t.nav.home}
                        >
                            <span className="font-display text-3xl font-bold text-ink transition-colors duration-200 group-hover:text-vermillon dark:group-hover:text-[#e98c70]">
                                WKH
                            </span>
                            <span className="absolute -bottom-1.5 -left-0.5 -right-1 h-2 text-ink/80 origin-left scale-x-0 transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none" aria-hidden="true">
                                <Stroke stroke={logoStroke} className="h-full w-full" />
                            </span>
                        </Link>

                        {/* Navigation Desktop */}
                        <div className="hidden md:flex items-center gap-2">
                            {navItems.map(({ id, label }) => (
                                <Link
                                    key={id}
                                    href={`/#${id}`}
                                    onClick={event => scrollToSection(event, id)}
                                    aria-current={activeSection === id ? 'location' : undefined}
                                    className="relative px-4 py-2.5 text-sm font-medium text-ink transition-colors duration-200 hover:text-vermillon dark:hover:text-[#e98c70]"
                                >
                                    {label}
                                    {activeSection === id && <ActiveStroke group="desktop" />}
                                </Link>
                            ))}

                            {/* Bouton CV avec dropdown */}
                            <div className="relative ml-2">
                                <button
                                    onClick={() => setCvDropdownOpen(!cvDropdownOpen)}
                                    aria-label={t.nav.downloadCv}
                                    aria-expanded={cvDropdownOpen}
                                    className="px-4 py-2.5 text-sm font-medium text-ink border border-gold rounded-lg hover:bg-gold/10 hover:border-gold transition-all duration-200 flex items-center gap-1.5"
                                >
                                    <HiDownload className="w-4 h-4" aria-hidden="true" />
                                    {t.nav.cvLabel}
                                    <svg className={`w-3 h-3 transition-transform duration-200 ${cvDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>
                                <AnimatePresence>
                                    {cvDropdownOpen && (
                                        <>
                                            <motion.div
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                exit={{ opacity: 0 }}
                                                className="fixed inset-0 z-40"
                                                onClick={() => setCvDropdownOpen(false)}
                                            />
                                            <motion.div
                                                initial={{ opacity: 0, y: -8 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -8 }}
                                                transition={{ duration: 0.15 }}
                                                className="absolute right-0 top-full mt-2 w-52 bg-washi border border-gold/30 rounded-xl shadow-xl z-50 overflow-hidden"
                                            >
                                                <a
                                                    href="/CV_William_Kim_HACH_Developpeur_Fullstack.pdf"
                                                    download
                                                    onClick={() => setCvDropdownOpen(false)}
                                                    className="flex items-center gap-3 px-4 py-3 text-sm text-ink hover:bg-gold/10 transition-colors duration-150"
                                                >
                                                    <CvFlag country="fr" />
                                                    <div>
                                                        <div className="font-semibold">{t.nav.cvFr}</div>
                                                        <div className="text-xs text-ink/50">{t.nav.cvFrSub}</div>
                                                    </div>
                                                </a>
                                                <div className="border-t border-gold/20" />
                                                <a
                                                    href="/CV_William_Kim_HACH_EN.pdf"
                                                    download
                                                    onClick={() => setCvDropdownOpen(false)}
                                                    className="flex items-center gap-3 px-4 py-3 text-sm text-ink hover:bg-gold/10 transition-colors duration-150"
                                                >
                                                    <CvFlag country="gb" />
                                                    <div>
                                                        <div className="font-semibold">{t.nav.cvUs}</div>
                                                        <div className="text-xs text-ink/50">{t.nav.cvUsSub}</div>
                                                    </div>
                                                </a>
                                            </motion.div>
                                        </>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* CTA Button */}
                            <Link
                                href="/#contact"
                                onClick={event => scrollToSection(event, 'contact')}
                                aria-current={activeSection === 'contact' ? 'location' : undefined}
                                className="relative ml-1 px-4 py-2.5 text-sm font-semibold text-vermillon transition-colors duration-200 hover:text-vermillon-dark dark:text-[#e98c70] dark:hover:text-[#f2a58e]"
                            >
                                {t.nav.contact}
                                {activeSection === 'contact' && <ActiveStroke group="desktop" />}
                            </Link>

                            {/* Séparateur */}
                            <div className="w-px h-6 bg-gold/30 mx-1" aria-hidden="true" />

                            {/* Toggle Dark/Light */}
                            <button
                                onClick={toggleTheme}
                                className="p-2 text-ink/60 hover:text-ink rounded-lg hover:bg-gold/10 transition-all duration-200"
                                aria-label={theme === 'dark' ? t.nav.lightTheme : t.nav.darkTheme}
                            >
                                {theme === 'dark' ? <HiSun className="w-4 h-4" /> : <HiMoon className="w-4 h-4" />}
                            </button>

                            {/* Toggle FR/EN */}
                            <button
                                onClick={toggle}
                                className="text-xs font-bold text-ink/60 hover:text-ink rounded-lg hover:bg-gold/10 px-2 py-2 transition-all duration-200"
                                aria-label={t.nav.switchLanguage}
                            >
                                {lang === 'fr' ? 'EN' : 'FR'}
                            </button>
                        </div>

                        {/* Contrôles mobile : thème + langue + burger */}
                        <div className="md:hidden flex items-center gap-1">
                            <button
                                onClick={toggleTheme}
                                className="p-2 text-ink/60 hover:text-ink rounded-lg hover:bg-gold/10 transition-all duration-200"
                                aria-label={theme === 'dark' ? t.nav.lightTheme : t.nav.darkTheme}
                            >
                                {theme === 'dark' ? <HiSun className="w-4 h-4" /> : <HiMoon className="w-4 h-4" />}
                            </button>
                            <button
                                onClick={toggle}
                                className="text-xs font-bold text-ink/60 hover:text-ink rounded-lg hover:bg-gold/10 px-2 py-2 transition-all duration-200"
                                aria-label={t.nav.switchLanguage}
                            >
                                {lang === 'fr' ? 'EN' : 'FR'}
                            </button>
                            <button
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                className="p-2 rounded-lg hover:bg-gold/10 transition-colors duration-200"
                                aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
                                aria-expanded={mobileMenuOpen}
                                aria-controls="mobile-menu"
                            >
                                {mobileMenuOpen ? (
                                    <HiX className="w-7 h-7 text-ink" aria-hidden="true" />
                                ) : (
                                    <HiMenu className="w-7 h-7 text-ink" aria-hidden="true" />
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </motion.nav>

            {/* Menu Mobile */}
            <AnimatePresence>
                {mobileMenuOpen && (
                    <>
                        {/* Overlay */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            onClick={() => setMobileMenuOpen(false)}
                            className="fixed inset-0 bg-ink/60 backdrop-blur-sm z-40 md:hidden"
                            aria-hidden="true"
                        />

                        {/* Menu Panel */}
                        <motion.div
                            id="mobile-menu"
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'tween', duration: 0.3, ease: 'easeInOut' }}
                            className="washi-grain fixed top-0 right-0 bottom-0 w-80 bg-washi shadow-2xl z-50 md:hidden"
                            role="dialog"
                            aria-modal="true"
                            aria-label={t.nav.navigationMenu}
                        >
                            <div className="flex flex-col h-full">
                                {/* Header */}
                                <div className="flex justify-between items-center p-6">
                                    <span className="font-display text-2xl font-bold text-ink">
                                        Menu
                                    </span>
                                    <button
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="p-2 rounded-lg hover:bg-gold/10 transition-colors duration-200"
                                        aria-label={t.nav.closeMenu}
                                    >
                                        <HiX className="w-6 h-6 text-ink" aria-hidden="true" />
                                    </button>
                                </div>

                                {/* Navigation Items */}
                                <div className="flex-1 px-6 py-4 space-y-2">
                                    {navItems.map(({ id, label }, index) => (
                                        <MotionLink
                                            key={id}
                                            href={`/#${id}`}
                                            onClick={event => scrollToSection(event, id)}
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: index * 0.08, duration: 0.3 }}
                                            aria-current={activeSection === id ? 'location' : undefined}
                                            className="block w-full text-left px-2 py-3 font-display text-2xl font-semibold text-ink transition-colors duration-200 hover:text-vermillon dark:hover:text-[#e98c70]"
                                        >
                                            <span className="relative inline-block px-3">
                                                {label}
                                                {activeSection === id && <ActiveStroke group="mobile" />}
                                            </span>
                                        </MotionLink>
                                    ))}

                                    {/* Boutons CV Mobile */}
                                    <motion.a
                                        href="/CV_William_Kim_HACH_Developpeur_Fullstack.pdf"
                                        download
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.24, duration: 0.3 }}
                                        style={{ marginTop: '1.5rem' }}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="w-full flex items-center gap-3 px-5 py-4 rounded-lg font-medium text-ink border border-gold hover:bg-gold/10 transition-all duration-200"
                                    >
                                        <HiDownload className="w-5 h-5" aria-hidden="true" />
                                        <CvFlag country="fr" />
                                        <span>{t.nav.cvFr}</span>
                                    </motion.a>
                                    <motion.a
                                        href="/CV_William_Kim_HACH_EN.pdf"
                                        download
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.28, duration: 0.3 }}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="w-full flex items-center gap-3 px-5 py-4 rounded-lg font-medium text-ink border border-gold hover:bg-gold/10 transition-all duration-200"
                                    >
                                        <HiDownload className="w-5 h-5" aria-hidden="true" />
                                        <CvFlag country="gb" />
                                        <span>{t.nav.cvUs}</span>
                                    </motion.a>
                                </div>

                                {/* Footer CTA */}
                                <div className="p-6">
                                    <MotionLink
                                        href="/#contact"
                                        onClick={event => scrollToSection(event, 'contact')}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.3, duration: 0.3 }}
                                        aria-current={activeSection === 'contact' ? 'location' : undefined}
                                        className="block w-full px-2 py-3 text-left font-display text-2xl font-semibold text-vermillon transition-colors duration-200 hover:text-vermillon-dark dark:text-[#e98c70]"
                                    >
                                        <span className="relative inline-block px-3">
                                            {t.nav.contact}
                                            {activeSection === 'contact' && <ActiveStroke group="mobile" />}
                                        </span>
                                    </MotionLink>
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </MotionConfig>
    );
}
