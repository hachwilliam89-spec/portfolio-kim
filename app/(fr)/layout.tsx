import SiteDocument, { siteMetadata } from '../SiteDocument';

export const metadata = siteMetadata;

export default function Layout({ children }: { children: React.ReactNode }) {
    return <SiteDocument lang="fr">{children}</SiteDocument>;
}
