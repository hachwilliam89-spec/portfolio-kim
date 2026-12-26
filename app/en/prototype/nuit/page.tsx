import NightGame from '@/features/night/NightGame';
import { previewOnly, prototypeMetadata } from '@/features/night/prototype';

export const metadata = prototypeMetadata;

export default function Page() {
    previewOnly();
    return <NightGame lang="en" home="/en" />;
}
