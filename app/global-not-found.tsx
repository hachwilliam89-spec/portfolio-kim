import SiteDocument, { siteMetadata } from './SiteDocument';
import PassageLanguage from '@/features/sumi/PassageLanguage';
import Passage from '@/features/sumi/LoadPassage';

export const metadata = { ...siteMetadata, robots: { index: false, follow: true } };

export default function NotFound() {
    return <SiteDocument lang="fr" passage={PassageLanguage}><Passage /></SiteDocument>;
}
