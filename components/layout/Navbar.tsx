'use client';

import { useState, useEffect, useRef, type MouseEvent } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { HiX } from 'react-icons/hi';
import BrushFill from '@/components/ui/BrushFill';
import { RIDGE_ART } from '@/lib/ink/ink-ridges';
import { useLanguage } from '@/lib/i18n';
import { useTheme } from './ThemeProvider';
import CvFlag from './CvFlag';
import SoundToggle from '@/components/ui/SoundToggle';
import BrushRule from '@/components/ui/BrushRule';
import { LogoSeal } from '@/components/ui/InkSeal';
import Link from 'next/link';
import { polygon, seeded, type Point } from '@/lib/ink/ink-brush';

const MotionLink = motion.create(Link);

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
const sealRandom = seeded(20261233);
/** Le cachet de la section active : un petit carré vermillon plein, aux bords mangés, comme le sceau WKH. */
const stampSeal = { body: roughRect(sealRandom, 1, 1, 19, 19, 1.6), gaps: inkGaps(sealRandom, 16, 20, 20, 0.55) };

/**
 * Le cachet de la section active : il se pose d'un coup, un peu de travers, à chaque changement de section.
 * Il occupe la marge déjà réservée devant chaque lien : les mots ne bougent pas.
 */
function ActiveStamp({ group }: { group: string }) {
    const maskId = `nav-stamp-${group}`;
    return (
        <motion.span
            initial={{ opacity: 0, scale: 1.45, rotate: -7 }}
            animate={{ opacity: 0.88, scale: 1, rotate: -3 }}
            transition={{ duration: 0.22, ease: [0.2, 0.9, 0.3, 1.25] }}
            className={`absolute ${group === 'mobile' ? '-left-5 h-3 w-3 -mt-1.5' : '-left-3.5 h-2 w-2 -mt-1'} top-1/2 text-vermillon dark:text-[#e98c70]`}
            aria-hidden="true">
            <svg viewBox="0 0 20 20" className="block h-full w-full">
                <defs><mask id={maskId}><path d={stampSeal.body} fill="white" /><path d={stampSeal.gaps} fill="black" /></mask></defs>
                <rect width="20" height="20" fill="currentColor" mask={`url(#${maskId})`} />
            </svg>
        </motion.span>
    );
}

/** Même geste sous les deux liens, au clavier comme à la souris. */
function SectionLabel({ label, active, mobile = false }: { label: string; active: boolean; mobile?: boolean }) {
    return (
        <span className="relative inline-block">
            {label}
            <BrushRule className="ink-nav-line" />
            {active && <ActiveStamp group={mobile ? 'mobile' : 'desktop'} />}
        </span>
    );
}

/** Les deux astres du paysage, réduits à quelques traits à la taille du bouton. */
function SkyIcon({ dark }: { dark: boolean }) {
    return (
        <svg viewBox="0 0 32 32" width="23" height="23" fill="currentColor" aria-hidden="true">
            {dark ? (
                <>
                    <path d="M25 15.4C26 20 21 25.6 15.7 25C10 25 6.4 20.8 7 15.7C7.2 10.1 11 7.3 16 7C21.7 6.7 25.1 11 25 15.4Z" />
                    <path d="M6 17C4.8 9 13 3.6 19 5.2C10 5 7 12 6 17M8 15Q12 6 20 9Q13 8 8 15" opacity=".55" />
                    {Array.from({ length: 8 }, (_, i) => <path key={i} transform={`rotate(${i * 45} 16 16)`} d="M15.2 4.1L16.3.4L16.9 4.6Z" />)}
                </>
            ) : (
                <>
                    <path d="M17 2C7 3 1 13 5 22C9 31 23 33 29 20Q23 24 18 20L20 21Q10 16 17 2M14 5Q8 10 11 17Q7 11 14 5" fillRule="evenodd" />
                    <path d="M9 22Q14 29 25 24Q17 30 9 22M24 5L25 9L29 10L25 11L24 15L23 11L19 10L23 9Z" />
                </>
            )}
        </svg>
    );
}

/** Pointe et socle effilés, comme les traits sous les titres. */
function DownloadInk() {
    return (
        <svg viewBox="0 0 24 24" className="ink-nav-download h-[1.05em] w-[1.05em] shrink-0" fill="currentColor" aria-hidden="true">
            <path d="M10.4 2.2L13.5 1L12.9 12.8L18.6 8.5L19.6 10L12.1 17.3L4.9 10.1L6.6 9.2L11 12.8Z" />
            <path d="M2 19.8L8 19L22 18.5L20 19.4L22 20L21 21L3 21.6ZM4 22L17 21.7L10 22.4Z" />
        </svg>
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
    const { lang, toggle, home, t } = useLanguage();
    const { theme, toggleTheme } = useTheme();
    const [scrolled, setScrolled] = useState(false);
    const [activeSection, setActiveSection] = useState('');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [cvDropdownOpen, setCvDropdownOpen] = useState(false);

    const cvButton = useRef<HTMLButtonElement>(null);
    const menuButton = useRef<HTMLButtonElement>(null);
    const drawer = useRef<HTMLDivElement>(null);

    const closeMenu = () => {
        setMobileMenuOpen(false);
        menuButton.current?.focus({ preventScroll: true });
    };

    useEffect(() => {
        if (!mobileMenuOpen && !cvDropdownOpen) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                if (mobileMenuOpen) closeMenu();
                else {
                    setCvDropdownOpen(false);
                    cvButton.current?.focus({ preventScroll: true });
                }
            }
            if (!mobileMenuOpen || event.key !== 'Tab') return;
            const links = drawer.current?.querySelectorAll<HTMLElement>('button, a[href]');
            if (!links?.length) return;
            const first = links[0], last = links[links.length - 1];
            if (document.activeElement === (event.shiftKey ? first : last)) {
                event.preventDefault();
                (event.shiftKey ? last : first).focus();
            }
        };
        if (mobileMenuOpen) drawer.current?.querySelector('button')?.focus({ preventScroll: true });
        const layout = window.matchMedia('(min-width: 48rem)');
        const close = () => { setCvDropdownOpen(false); setMobileMenuOpen(false); };
        const outsideCv = (event: PointerEvent) => {
            if (event.target instanceof Node && !cvButton.current?.parentElement?.contains(event.target)) setCvDropdownOpen(false);
        };
        if (cvDropdownOpen) window.addEventListener('pointerdown', outsideCv);
        layout.addEventListener('change', close);
        window.addEventListener('keydown', onKey);
        return () => {
            window.removeEventListener('pointerdown', outsideCv);
            layout.removeEventListener('change', close);
            window.removeEventListener('keydown', onKey);
        };
    }, [cvDropdownOpen, mobileMenuOpen]);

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
        if (window.location.pathname !== home || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
        if (id === 'home') {
            window.scrollTo({ top: 0, behavior });
        } else {
            document.getElementById(id)?.scrollIntoView({ behavior, block: 'start' });
        }
    };

    const cvs = [
        { country: 'fr', href: '/CV_William_Kim_HACH_Developpeur_Fullstack.pdf', label: t.nav.cvFr, detail: t.nav.cvFrSub },
        { country: 'gb', href: '/CV_William_Kim_HACH_EN.pdf', label: t.nav.cvUs, detail: t.nav.cvUsSub },
    ] as const;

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
                    <div className="flex items-center h-20">
                        {/* Logo : les initiales en sceau vermillon ; au survol, il se presse comme un tampon. */}
                        <Link
                            href={home + '#home'}
                            onClick={event => scrollToSection(event, 'home')}
                            className="group relative mr-auto block shrink-0 rounded-sm focus-visible:outline-offset-4"
                            aria-label={t.nav.home}
                        >
                            {/* W en haut, K et H dessous : le même sceau partout, un peu plus grand sur ordinateur. */}
                            <LogoSeal className="block h-10 w-10 md:h-11 md:w-11 -rotate-2 text-vermillon transition-transform duration-200 ease-out group-hover:rotate-0 group-hover:scale-[.94] group-active:scale-90 motion-reduce:transition-none dark:text-[#d8573a]" />
                        </Link>

                        {/* Navigation Desktop */}
                        <div className="ink-nav-links hidden md:flex items-center gap-3">
                            {navItems.map(({ id, label }) => (
                                <Link
                                    key={id}
                                    href={`${home}#${id}`}
                                    onClick={event => scrollToSection(event, id)}
                                    aria-current={activeSection === id ? 'location' : undefined}
                                    className="ink-nav-label ink-nav-section relative px-4 py-2.5 text-ink"
                                >
                                    <SectionLabel label={label} active={activeSection === id} />
                                </Link>
                            ))}

                            {/* Choix de la langue du CV */}
                            <div className="relative" onBlur={event => {
                                if (!event.currentTarget.contains(event.relatedTarget)) setCvDropdownOpen(false);
                            }}>
                                <button
                                    ref={cvButton}
                                    onClick={() => setCvDropdownOpen(!cvDropdownOpen)}
                                    aria-label={t.nav.downloadCv}
                                    aria-expanded={cvDropdownOpen}
                                    aria-controls={cvDropdownOpen ? 'nav-cv-options' : undefined}
                                    className="ink-nav-label ink-nav-cv flex items-center gap-1.5 px-4 py-2.5 text-ink"
                                >
                                    <BrushFill />
                                    <DownloadInk />
                                    {t.nav.cvLabel}
                                    <svg className={`w-3 h-3 motion-safe:transition-transform duration-200 ${cvDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>
                                <AnimatePresence>
                                    {cvDropdownOpen && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -8 }}
                                            transition={{ duration: 0.15 }}
                                            id="nav-cv-options"
                                            className="paper-panel ink-nav-cv-menu absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden"
                                        >
                                            {cvs.map(cv => (
                                                <a key={cv.country} href={cv.href} download
                                                    onClick={() => { setCvDropdownOpen(false); cvButton.current?.focus({ preventScroll: true }); }}
                                                    className="ink-nav-option relative flex items-center gap-3 px-4 py-3 text-ink"
                                                >
                                                    <CvFlag country={cv.country} />
                                                    <span className="flex-1">
                                                        <span className="block font-display font-bold">{cv.label}</span>
                                                        <span className="block text-[.8125rem] text-ink/75">{cv.detail}</span>
                                                    </span>
                                                    <DownloadInk />
                                                </a>
                                            ))}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            <Link
                                href={home + '#contact'}
                                onClick={event => scrollToSection(event, 'contact')}
                                aria-current={activeSection === 'contact' ? 'location' : undefined}
                                className="ink-nav-contact ink-nav-label brush-action ml-1 px-5 py-2.5"
                            >
                                <BrushFill />
                                {t.nav.contact}
                            </Link>
                            <span className="ink-nav-divider" aria-hidden="true" />
                        </div>

                        {/* Les mêmes commandes sur ordinateur et téléphone. */}
                        <div className="flex items-center gap-1 md:gap-2">
                            <SoundToggle />

                            <button
                                onClick={toggleTheme}
                                className="ink-nav-control ink-nav-theme grid h-11 w-11 place-items-center"
                                aria-label={theme === 'dark' ? t.nav.lightTheme : t.nav.darkTheme}
                            >
                                <SkyIcon dark={theme === 'dark'} />
                            </button>
                            <button
                                onClick={toggle}
                                className="ink-nav-control ink-nav-lang grid h-11 w-11 place-items-center"
                                aria-label={t.nav.switchLanguage}
                            >
                                {lang === 'fr' ? 'EN' : 'FR'}
                            </button>
                            <button
                                ref={menuButton}
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                className="ink-nav-control grid h-11 w-11 place-items-center md:hidden"
                                aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
                                aria-expanded={mobileMenuOpen}
                                aria-controls="mobile-menu"
                            >
                                {mobileMenuOpen ? (
                                    <HiX className="w-7 h-7 text-ink" aria-hidden="true" />
                                ) : (
                                    <svg viewBox="0 0 28 24" className="w-6" fill="currentColor" aria-hidden="true">
                                        <path d="M1 4L27 2L22 3L26 4L2 6ZM6 11L26 10L23 11L27 12L5 14ZM2 19L27 18L24 20L1 22Z" />
                                    </svg>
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
                            onClick={closeMenu}
                            className="fixed inset-0 z-50 touch-none bg-[#15110e]/55 md:hidden"
                            aria-hidden="true"
                        />

                        {/* Menu Panel */}
                        <motion.div
                            ref={drawer}
                            id="mobile-menu"
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'tween', duration: .28, ease: [.22, .76, .28, 1] }}
                            className="washi-grain ink-nav-drawer fixed inset-y-0 right-0 z-50 w-80 max-w-full overflow-y-auto overscroll-contain bg-washi md:hidden"
                            role="dialog"
                            aria-modal="true"
                            aria-label={t.nav.navigationMenu}
                        >
                            <div className="flex min-h-full flex-col">
                                {/* Header */}
                                <div className="flex justify-between items-center p-6">
                                    <span className="font-display text-2xl font-bold text-ink">
                                        Menu
                                        <BrushRule className="ink-nav-title-line" />
                                    </span>
                                    <button
                                        onClick={closeMenu}
                                        className="ink-nav-control grid h-11 w-11 place-items-center"
                                        aria-label={t.nav.closeMenu}
                                    >
                                        <HiX className="w-6 h-6 text-ink" aria-hidden="true" />
                                    </button>
                                </div>

                                {/* Navigation Items */}
                                <div className="px-6 py-4 space-y-2">
                                    {navItems.map(({ id, label }, index) => (
                                        <MotionLink
                                            key={id}
                                            href={`${home}#${id}`}
                                            onClick={event => scrollToSection(event, id)}
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: .04 + index * .04, duration: .22 }}
                                            aria-current={activeSection === id ? 'location' : undefined}
                                            className="ink-nav-section block w-full px-5 py-3 text-left font-display text-2xl font-bold text-ink"
                                        >
                                            <SectionLabel label={label} active={activeSection === id} mobile />
                                        </MotionLink>
                                    ))}

                                    {cvs.map((cv, index) => (
                                        <motion.a key={cv.country} href={cv.href} download
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: .12 + index * .04, duration: .22 }}
                                            onClick={closeMenu}
                                            className="ink-nav-label ink-nav-cv flex w-full items-center gap-3 px-5 py-4 text-ink"
                                        >
                                            <BrushFill />
                                            <CvFlag country={cv.country} />
                                            <span className="flex-1">{cv.label}</span>
                                            <DownloadInk />
                                        </motion.a>
                                    ))}
                                </div>

                                {/* Les crêtes de l’accueil occupent seulement la place libre du tiroir. */}
                                <div className="pointer-events-none relative flex-1" aria-hidden="true">
                                    <svg className="absolute inset-0 h-full w-full text-ink" viewBox="560 370 880 530" preserveAspectRatio="xMaxYMax meet">
                                        <defs>
                                            <linearGradient id="nav-ridge" x2="0" y2="1">
                                                <stop stopColor="currentColor" stopOpacity=".44" />
                                                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                                            </linearGradient>
                                        </defs>
                                        {theme === 'dark'
                                            ? <path fill="#edddb5" fillRule="evenodd" d="M985 403C874 426 926 582 1020 490C967 505 939 444 985 403ZM932 466Q946 506 990 502Q942 511 932 466ZM951 426Q933 443 937 462Q929 446 951 426Z" />
                                            : <g fill="#c73e1d">
                                                <path opacity=".8" d="M908 462C907 387 1020 390 1022 458C1026 537 910 539 908 462Z" />
                                                <path opacity=".6" d="M899 462Q898 401 965 396Q903 406 899 462M901 441Q922 386 986 399Q923 391 901 441" />
                                                <path fill="#ffefdb" opacity=".24" d="M914 456Q930 398 990 419Q945 410 914 456M921 454Q933 426 963 426Q934 432 921 454" />
                                            </g>}
                                        {RIDGE_ART.map((ridge, index) => (
                                            <g key={index} opacity={.32 + index * .21}>
                                                <path fill="url(#nav-ridge)" d={ridge.outline} />
                                                <path fill="currentColor" opacity=".65" d={ridge.crest + ridge.touches} />
                                            </g>
                                        ))}
                                    </svg>
                                </div>

                                {/* Contact */}
                                <div className="px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                                    <MotionLink
                                        href={home + '#contact'}
                                        onClick={event => scrollToSection(event, 'contact')}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: .18, duration: .22 }}
                                        aria-current={activeSection === 'contact' ? 'location' : undefined}
                                        className="ink-nav-contact brush-action w-full py-3 font-display text-xl"
                                    >
                                        <BrushFill />
                                        {t.nav.contact}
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
