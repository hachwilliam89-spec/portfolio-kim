import { localizedPath, type Lang } from '@/lib/i18n/routes';
import StructuredData from '@/components/ui/StructuredData';
import { SITE_URL, SITE_NAME, SITE_TITLE, EN_TITLE, person } from '@/lib/seo';

import Hero from '@/features/home/Hero';
import Projects from '@/features/projects/Projects';
import About from '@/features/home/About';
import Contact from '@/features/home/Contact';
import BrushSeparator from '@/components/ui/BrushSeparator';
import BambooTrail from '@/features/landscape/bamboo/BambooTrail';
import { PineBranch, PlumBranch, SakuraBranch } from '@/features/landscape/branches/InkBranch';

export default function Home({ lang }: { lang: Lang }) {
    const url = SITE_URL + localizedPath('/', lang);
    return (
        <div className="min-h-svh">
            <StructuredData data={{
                '@context': 'https://schema.org',
                '@graph': [person, {
                    '@type': 'WebSite', '@id': `${SITE_URL}/#website`,
                    url, name: SITE_NAME, inLanguage: lang,
                    author: { '@id': person['@id'] },
                }, {
                    '@type': 'ProfilePage', '@id': `${url}#profile`,
                    url, name: lang === 'fr' ? SITE_TITLE : EN_TITLE, inLanguage: lang,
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
                    <Projects lang={lang} />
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
