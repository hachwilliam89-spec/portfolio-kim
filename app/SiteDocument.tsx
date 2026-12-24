import { Cormorant_Garamond, Inter, Playfair_Display } from 'next/font/google'
import localFont from 'next/font/local'
import type { Metadata } from 'next'
import { Analytics } from '@vercel/analytics/next'
import { SITE_NAME, SITE_URL, SITE_TITLE, SITE_DESCRIPTION, SOCIAL_IMAGE } from '@/lib/seo';
import './globals.css';
import { LanguageProvider } from '@/lib/i18n';
import { dictionary } from '@/lib/i18n/dictionary';
import type { Lang } from '@/lib/i18n/routes';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import PipCompanion from '@/features/pip/PipCompanion';
import { Providers } from '@/components/layout/Providers';
import './motion-preferences.css';

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-inter',
    display: 'swap',
})

const sourceSans = localFont({
    src: './fonts/source-sans-3-latin.woff2',
    weight: '200 900',
    variable: '--font-source-sans',
    display: 'swap',
})

const playfair = Playfair_Display({
    subsets: ['latin'],
    variable: '--font-playfair',
    weight: ['400', '700'],
    display: 'swap',
})

// Le prénom du hero : une italique au dessin calligraphique, déliés fins.
const cormorant = Cormorant_Garamond({
    subsets: ['latin'],
    variable: '--font-cormorant',
    weight: 'variable',
    style: ['italic'],
    display: 'swap',
})

export const siteMetadata: Metadata = {
    title: { default: SITE_TITLE, template: '%s | William Kim HACH' },
    description: SITE_DESCRIPTION,
    authors: [{ name: 'William Kim HACH' }],
    creator: 'William Kim HACH',
    metadataBase: new URL(SITE_URL),
    openGraph: {
        type: 'website',
        locale: 'fr_FR',
        url: SITE_URL,
        siteName: SITE_NAME,
        title: SITE_TITLE,
        description: SITE_DESCRIPTION,
        images: [
            {
                url: SOCIAL_IMAGE,
                width: 1200,
                height: 630,
                alt: SITE_TITLE,
            },
        ],
    },
    twitter: {
        card: 'summary_large_image',
        title: SITE_TITLE,
        description: SITE_DESCRIPTION,
        images: [SOCIAL_IMAGE],
    },
    icons: {
        icon: [
            { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
            { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
            { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
        apple: [
            { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
        ],
    },
    manifest: '/site.webmanifest',
    robots: {
        index: true,
        follow: true,
    },
};

export default function SiteDocument({ children, lang, passage: Passage }: {
    children: React.ReactNode;
    lang: Lang;
    passage?: React.ComponentType<{ children: React.ReactNode }>;
}) {
    const content = <>
        <Navbar />
        <main>{children}</main>
        <PipCompanion />
        <Footer />
    </>;
    return (
        // Le script anti-flash ajuste uniquement la classe du thème avant l'hydratation.
        // Cette différence attendue reste limitée à la balise racine.
        <html lang={lang} suppressHydrationWarning className={`scroll-smooth ${inter.variable} ${sourceSans.variable} ${playfair.variable} ${cormorant.variable}`}>
        <head>
            {/* Anti-flash : applique .dark avant le premier rendu */}
            <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('theme');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;if(t==='dark'||(t===null&&d))document.documentElement.classList.add('dark')}catch(e){}` }} />
            {/* Safari et Firefox (moteurs autres que Chromium) : version allégée du décor animé, voir ink-landscape.css [data-ink-lite]. */}
            <script dangerouslySetInnerHTML={{ __html: `try{if(!/Chrome\\/|Chromium\\//.test(navigator.userAgent))document.documentElement.setAttribute('data-ink-lite','')}catch(e){}` }} />
            {/* Le survol des cartes utilise une composition plus simple dans Safari sur Mac. */}
            <script dangerouslySetInnerHTML={{ __html: `try{var u=navigator.userAgent;if(navigator.vendor==='Apple Computer, Inc.'&&u.includes('Macintosh')&&u.includes('Version/')&&u.includes('Safari/')&&!u.includes('Mobile/'))document.documentElement.setAttribute('data-safari-mac','')}catch(e){}` }} />
            {/* Mise au point du paysage : les plans partent écartés dès le premier rendu (voir InkLandscape). */}
            <script dangerouslySetInnerHTML={{ __html: `try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&scrollY<40)document.documentElement.setAttribute('data-ink-intro','')}catch(e){}` }} />
        </head>
        <body className="bg-washi text-ink antialiased font-sans transition-colors duration-300">
        <Providers>
            {Passage ? <Passage>{content}</Passage> : (
                <LanguageProvider lang={lang} t={dictionary(lang)}>{content}</LanguageProvider>
            )}
        </Providers>
        {/* Statistiques de visite sans cookie. Les données n'arrivent qu'une fois Web Analytics activé dans Vercel. */}
        <Analytics />
        </body>
        </html>
    );
}
