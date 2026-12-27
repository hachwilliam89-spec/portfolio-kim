/** Même silhouette de la vallée au passage. L'origine est le pied de la pagode. */
export default function Pagoda({ transform }: { transform: string }) {
    return (
        <g transform={transform} fill="currentColor">
            <path d="M-31 2H31L23-4H-23ZM-18-3V-19H18V-3ZM-14-19V-37H14V-19ZM-11-37V-51H11V-37ZM-1-52V-79H1V-52Z"/>
            {[0, 1, 2].map(n => <g key={n} transform={`translate(0 ${-17 - n * 17}) scale(${1 - n * .16})`}>
                <path d="M-35-6Q-20-2 0-17 20-2 35-6L29-1 18 2H-18L-29-1Z"/>
                <path fill="var(--ridge-light)" opacity=".78" d="M-35-6Q-20-2 0-17 19-2 35-6Q23-1 0-15-23-1-35-6"/>
                <path fill="#ffce76" d="M-11 5h4v5h-4zm8 0h4v5h-4zm9 0h4v5H6z"/>
            </g>)}
            <circle cy="-72" r="2.6"/><path d="M-4-66H4V-64H-4Z"/>
        </g>
    );
}
