'use client';

import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { ProjectTrailerData } from './data/types';

/**
 * Trailer à la place de la couverture. Les sources et les commandes n'arrivent qu'au clic : `preload="none"`
 * n'est qu'une indication, qu'un navigateur peut ignorer, et la vidéo pèse plusieurs dizaines de Mo.
 */
export default function ProjectTrailer({ trailer, english }: { trailer: ProjectTrailerData; english: boolean }) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [started, setStarted] = useState(false);
    const title = english ? trailer.titleEn : trailer.title;

    const play = () => {
        const video = videoRef.current;
        if (!video) return;
        // Rendu immédiat : la lecture doit partir pendant le clic, sinon le navigateur bloque le son.
        flushSync(() => setStarted(true));
        video.focus();
        // Un refus du navigateur laisse ses propres commandes et son message d'erreur à l'écran.
        video.play().catch(() => undefined);
    };

    return (
        <figure id="trailer" className="mb-12 scroll-mt-28">
            <div className="relative aspect-video overflow-hidden rounded-lg border border-gold/30 bg-black">
                <video ref={videoRef} controls={started} playsInline preload="none" poster={trailer.poster} tabIndex={started ? 0 : -1}
                    aria-label={title}
                    className="h-full w-full object-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-vermillon">
                    {started && trailer.sources.map(source => <source key={source.url} src={source.url} type={source.type} />)}
                </video>
                {!started && <button type="button" onClick={play}
                    className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-3 whitespace-nowrap rounded-full bg-vermillon px-5 py-3 text-sm font-semibold text-white shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-7 sm:py-4 sm:text-base">
                    <svg className="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 1.5v13l11-6.5z" /></svg>
                    {english ? 'Play the trailer' : 'Lire le trailer'}
                </button>}
            </div>
            <figcaption className="mt-3 text-sm leading-relaxed text-ink/80">
                {english ? trailer.captionEn : trailer.caption}
                <details className="mt-1">
                    <summary className="cursor-pointer underline underline-offset-4">{english ? 'Read the on-screen text' : 'Lire les textes du trailer'}</summary>
                    <ul className="mt-2 space-y-1">
                        {(english ? trailer.transcriptEn : trailer.transcript).map(line => <li key={line}>{line}</li>)}
                    </ul>
                </details>
            </figcaption>
        </figure>
    );
}
