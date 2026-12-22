import Home from '../Home';
import { alternates } from '@/lib/i18n/routes';
import { EN_TITLE as title, EN_DESCRIPTION as description, SITE_NAME, SOCIAL_IMAGE } from '@/lib/seo';

export const metadata = {
    title: { absolute: title }, description, alternates: alternates('/', 'en'),
    openGraph: {
        type: 'website', locale: 'en_US', url: '/en', title, description, siteName: SITE_NAME,
        images: [{ url: SOCIAL_IMAGE, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [SOCIAL_IMAGE] },
};

export default function Page() {
    return <Home lang="en" />;
}
