import NightGame from '@/features/night/NightGame';
import { NIGHT_EXIT, nightMetadata } from '@/features/night/route';

export const metadata = nightMetadata('en');

export default function Page() {
    return <NightGame lang="en" home={NIGHT_EXIT} />;
}
