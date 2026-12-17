import Image from 'next/image';
import { batmanPoses, batmanSprite, type BatmanPose } from './batman-sprites';

type Props = {
    pose: BatmanPose;
    frame: number;
    phone: boolean;
    className: string;
    priority?: boolean;
};

export default function BatmanSprite({ pose, frame, phone, className, priority }: Props) {
    // Iris et cernes partagent le même calque, même quand les yeux sont fermés.
    // Les lignes suivent batmanPoses, les six colonnes reprennent les numéros des dessins.
    const row = batmanPoses.indexOf(pose);
    return (
        <span className={`batman-sprite ${className}`} data-batman-pose={pose} data-batman-frame={frame}>
            <Image src={batmanSprite(pose, frame, phone)} unoptimized alt="" title="Batman"
                width={384} height={384} priority={priority} className="block h-auto w-full" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{
                backgroundImage: 'url(/pip-ink/iris-olive.webp)',
                backgroundSize: `600% ${batmanPoses.length * 100}%`,
                backgroundPosition: `${frame * 20}% ${row * 100 / (batmanPoses.length - 1)}%`,
                backgroundRepeat: 'no-repeat',
            }} />
        </span>
    );
}
