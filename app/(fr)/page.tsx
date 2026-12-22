import Home from '../Home';
import { alternates } from '@/lib/i18n/routes';

export const metadata = { alternates: alternates('/', 'fr') };

export default function Page() {
    return <Home lang="fr" />;
}
