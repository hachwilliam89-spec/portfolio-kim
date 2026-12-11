/**
 * Bulle de Batman, à l'encre : un papier washi au contour de pinceau, avec une petite queue.
 * La bulle prend la taille de son texte : rien ne déborde, quel que soit l'écran.
 */
export default function BatmanSpeechBubble({ text, className = '', loud = false }: { text: string; className?: string; loud?: boolean }) {
    return (
        <span data-batman-speech className={`batman-bubble pointer-events-none block ${className}`}>
            <span className={`batman-bubble-paper ${loud ? 'batman-bubble-loud' : ''}`}>
                {text.split('\n').map(line => <span key={line} className="block">{line}</span>)}
            </span>
            <svg viewBox="0 0 24 16" className="batman-bubble-tail" aria-hidden="true">
                <path d="M3 0Q8 7 6 15Q13 8 17 0Z" className="batman-bubble-tail-fill" />
                <path d="M3.4 .8Q8.2 7.4 6.2 14.6Q12.6 8 16.6 .8" className="batman-bubble-tail-ink" />
            </svg>
        </span>
    );
}
