import type { World } from './MenuArt';

/** La lune se remplit et la ligne de crête monte à mesure que le défi se corse. */
export function DifficultyArt({ world, rank }: { world: World; rank: number }) {
    const night = world === 'night';
    const peak = 66 - rank * 16;
    return <svg className="game-difficulty" viewBox="0 0 180 120" aria-hidden="true">
        <circle cx="90" cy="61" r="52" stroke="currentColor" fill="none" strokeDasharray="136 7 11 4 2 4" opacity=".58"/>
        <circle cx="90" cy="61" r="48" stroke="currentColor" fill="none" opacity=".25"/>
        {night ? <>
            <path fill={rank === 2 ? '#ff9066' : '#ffe3a2'} d={[
                'M108 28A34 34 0 1 0 122 80A32 32 0 0 1 108 28',
                'M94 26A34 34 0 1 0 94 94Q63 60 94 26',
                'M90 26a34 34 0 1 0 .1 0',
            ][rank]} />
            <path fill="#321929" d="M7 95Q43 93 86 69L102 49 95 64Q121 60 148 28L131 52 166 48Q137 55 116 64L151 65 93 72 61 87 90 91 47 91Z"/>
            <path stroke="#e8b071" fill="none" d="M15 92Q64 85 121 58L138 40M110 64Q141 49 159 50M58 84L83 89"/>
            {[[45,84,1],[134,52,.84],[95,68,.59],[128,65,.48],[142,36,.58],[70,92,.53]].map(([x,y,r]) =>
                <g key={x} transform={`translate(${x} ${y}) scale(${r})`}>
                    <path fill="#ffb193" d="M0-9Q-9-17-5-3Q-18-8-10 1Q-14 8-4 5Q-4 16 0 9Q6 16 5 4Q18 7 10 0Q15-9 4-4Q8-16 0-9"/>
                    <circle r="3" fill="#b03024"/>
                </g>)}
        </> : <>
            <circle cx="107" cy="49" r="22" fill={rank === 2 ? '#fc9566' : '#ffde8a'} />
            <path fill="#479a9c" d="M17 81 62 47 77 57 103 36 123 61 135 54 161 82Z"/>
            <path fill="#133543" stroke="#aadaca" strokeWidth="1.4" d={`M18 88 58 61 66 64 89 ${peak} 104 ${peak + 6} 119 72 128 67 161 89`}/>
            <path fill="#83daca" d={`M57 62 66 65 89 ${peak} 104 ${peak + 6} 107 ${peak + 17} 93 ${peak + 9} 99 ${peak + 23} 87 ${peak + 13} 65 80 74 64Z`}/>
            <path fill="#0b2333" d="M23 91 44 81 71 75 84 80 114 66 151 87 136 89 152 95H17Z" />
            <path fill="none" stroke="#fddc94" strokeWidth="1.6" d="M4 86H67Q84 86 76 77T62 82H27M99 96h62M86 89h59q15-1 6-7t-11 1h-23" />
        </>}
        <path fill="currentColor" d="M38 31l2 7 5 1-5 2-2 7-2-7-5-2 5-1zM147 57l1 5 4 1-4 1-1 5-1-5-4-1 4-1Z"/>
        {Array.from({ length: rank + 1 }, (_, i) =>
            <path key={i} transform={`translate(${90 + (i - rank / 2) * 14} 111)`} fill="currentColor" d="M0-6 4 0 0 6-4 0Z"/>)}
    </svg>;
}
