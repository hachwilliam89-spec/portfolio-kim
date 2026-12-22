import { useEffect, useState } from 'react';
import { useLanguage } from '@/lib/i18n';
import BatmanSpeechBubble from '@/features/batman/BatmanSpeechBubble';
import BatmanSprite from '@/features/batman/BatmanSprite';
import { cardLines, cardPose, tellPip, type CardTopic } from '@/features/batman/batman-lines';
import { batmanFrameDelay, batmanFrames } from '@/features/batman/batman-sprites';
import { phoneSprites } from '@/lib/sprite-root';

export default function BatmanCameo({ topic, line }: { topic: CardTopic; line: number }) {
    const { lang } = useLanguage();
    const [frame, setFrame] = useState(0);
    const pose = cardPose[topic];
    const sequence = batmanFrames[pose];
    const speech = cardLines[topic][line];

    useEffect(() => {
        const tone = speech.tone;
        if (!tone) return;
        const timer = setTimeout(() => tellPip(tone), 900);
        return () => clearTimeout(timer);
    }, [speech]);

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const interval = setInterval(() => setFrame(index => (index + 1) % sequence.length), batmanFrameDelay[pose]);
        return () => clearInterval(interval);
    }, [pose, sequence]);

    return (
        <span data-batman-project className="batman-project-cameo pointer-events-none absolute inset-0 z-10 block" aria-hidden="true">
            <BatmanSpeechBubble text={speech[lang]} className="absolute bottom-[5.4rem] right-2 z-10" />
            <BatmanSprite pose={pose} phone={phoneSprites()} frame={sequence[frame]}
                className="absolute bottom-[-0.25rem] right-3 h-24 w-24 drop-shadow-md" />
        </span>
    );
}
