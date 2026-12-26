import NightGame from '@/features/night/NightGame';
import { NIGHT_EXIT, nightMetadata } from '@/features/night/route';

export const metadata = nightMetadata('fr');

export default function Page() {
    return <NightGame lang="fr" home={NIGHT_EXIT} />;
}
