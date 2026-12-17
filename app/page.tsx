import type { Metadata } from 'next';
import StructuredData from '@/components/StructuredData';
import { SITE_URL, SITE_NAME, SITE_TITLE, person } from '@/lib/seo';

import Hero from '@/components/Hero';
import Projects from '@/components/Projects';
import About from '@/components/About';
import Contact from '@/components/Contact';
import BrushSeparator from '@/components/BrushSeparator';
import BambooTrail from '@/components/BambooTrail';
import { PineBranch, PlumBranch, SakuraBranch } from '@/components/InkBranch';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default function Home() {
    return (
        <div className="min-h-svh">
            <StructuredData data={{
                '@context': 'https://schema.org',
                '@graph': [person, {
                    '@type': 'WebSite', '@id': `${SITE_URL}/#website`,
                    url: `${SITE_URL}/`, name: SITE_NAME, inLanguage: 'fr',
                    author: { '@id': person['@id'] },
                }, {
                    '@type': 'ProfilePage', '@id': `${SITE_URL}/#profile`,
                    url: `${SITE_URL}/`, name: SITE_TITLE, inLanguage: 'fr',
                    mainEntity: { '@id': person['@id'] },
                }],
            }} />
            <Hero />

            {/* Le bosquet de l'accueil continue le long du bord gauche, jusqu'en bas de la page. */}
            <div className="relative">
                <BambooTrail />

                <BrushSeparator />

                <div className="ink-branch-room relative overflow-x-clip">
                    {/* Une branche de pin entre par la droite au-dessus des projets et descend vers la première carte. */}
                    <PineBranch className="ink-branch ink-pine" />
                    <Projects />
                </div>

                <BrushSeparator />

                <div className="ink-branch-room relative overflow-x-clip">
                    {/* Une branche de cerisier entre par la droite, au-dessus du titre ; la gauche reste au pied des bambous. */}
                    <SakuraBranch className="ink-branch ink-sakura ink-mirror" />
                    <About />
                </div>

                <BrushSeparator />

                <div className="relative overflow-x-clip">
                    {/* Un rameau de prunier en fleurs, dans le coin, comme un dernier détail en bas de page. */}
                    <PlumBranch className="ink-branch ink-plum" />
                    <Contact />
                </div>
            </div>
        </div>
    );
}