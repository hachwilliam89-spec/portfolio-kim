/** Signes gravés à la pointe du pinceau. Les libellés restent de vrais textes. */
const marks: Record<string, string> = {
    brush: 'M10 15 21 3q2-1 1 1L12 17M9 14l4 4M7 15c-5 1-2 5-6 7 6 1 11-2 9-5M4 21l3-2',
    fly: 'M2 14Q6 10 11 11 14 4 22 2L19 7l2-1q-2 6-7 8-2 5-8 7l3-5-7-2ZM9 16l6-6',
    map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v6m0 7v3m6-14v2m0 9v5M5 15l4-4 3 3 4-5 3 4',
    charms: 'M8 6q-5-6 4-3 9-3 4 3M12 4v3M5 9l4-3h6l4 3v12H5zM12 9l3 4-3 4-3-4zM5 19h14',
    silks: 'M8 3h8l6 4-2 7-4-2 1 9H7l1-9-4 2-2-7zM8 3l5 8M16 3 9 14M8 13h8m-8 3h8',
    notebook: 'M5 3h14v18H5zM8 3v18M3 7h3m-3 5h3m-3 5h3M11 7h5m-5 3h4m-4 6 2-2 2 2-2 2z',
    controls: 'M7 6h10c5 0 8 19 1 12l-3-3H9l-3 3C-1 25 2 6 7 6ZM6 11h4m-2-2v4m7-1h.5m2-2h.5',
    options: 'M2 6h4m4 0h12M2 12h12m4 0h4M2 18h6m4 0h10M6 6l2-2 2 2-2 2zm8 6 2-2 2 2-2 2zm-6 6 2-2 2 2-2 2z',
    skies: 'M4 14a4 4 0 0 1 1-8 6 6 0 0 1 11 2q6-2 6 3a3 3 0 0 1-3 3H9q-4 0-3-3t4-1M2 17h13q5 0 3 3-1 1-3 0m-9 0h4',
    mode: 'M2 19 9 8l3 5 5-10 6 16H2ZM6 13l3 1 2-2m4-4 2 1 2-1m-7 5-2 4',
    arcade: 'M12 1q1 10 10 11-9 1-10 11-1-10-10-11Q11 11 12 1Zm0 8-2 3 2 3 2-3zM4 3v4M2 5h4m13 11v4m-2-2h4',
    feats: 'M6 3h12v5c0 11-12 11-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 5v4m-5 0h10M12 6l2 3-2 3-2-3z',
    sound: 'M9 17V5l11-2v12M9 9l11-2M9 17a3.5 2.5 0 1 1-1-1Zm11-2a3.5 2.5 0 1 1-1-1Z',
    home: 'M2 4q10 3 20 0M3 9h18M7 6l-1 15M17 6l1 15m-6-15v3M13 13H2m4-3-4 3 4 3',
    again: 'M5 5v6h6M5 11a8 8 0 1 1 2 8',
};

export function MenuMark({ name }: { name: string }) {
    return <svg className="game-mark" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"><path d={marks[name]} /></svg>;
}

export type World = 'night' | 'dragon';

/** Deux demi-masques se rejoignent sur la perle du front. */
function DragonCrest() {
    return <g transform="translate(220 52)" strokeLinejoin="round">
        {[-1, 1].map(side => <g key={side} transform={`scale(${side} 1)`}>
            <path fill="#f3bd72" d="M12-15Q18-38 39-48L26-33Q33-33 45-41Q41-32 28-29L36-28Q20-23 19-9Z"/>
            <path fill="#218a85" stroke="#fddfac" d="M1-17Q23-28 32-16L48-22 39-9 47-11 38 3Q44 8 55-2 51 9 35 13L41 17 20 22 7 37 0 27"/>
            <path fill="#082830" stroke="#ffe0a2" d="M0-15 17-11Q28-19 41-17L26-6 33-4 23 6 30 9 15 19 12 29 0 34"/>
            <path fill="#79d8bc" d="M1-12 12-18 20-16 9-10 12 2 7 10 2 5 M13 6 22 4 17 9 23 9 12 17Z"/>
            <path fill="#ffdfa1" d="M6-4Q12-16 34-13L26-10 28-9Q13-8 6-4M9 1 22-5Q19 5 9 1M9 27l9-8-4 11-8 8Z"/>
            <path fill="#f9edcb" stroke="#143330" d="M0 10Q12 6 12 14L10 21 0 24"/>
            <path fill="#0c2532" d="M3 15q8-6 6 0l-4 2z"/>
            <path fill="none" stroke="#ffdda2" strokeWidth="1.6" d="M10 18C23 5 53 33 65 9S98 5 85 10Q79 10 82 6"/>
            <path fill="#80cbb8" d="M2 29 11 30 4 41 0 46 0 29Z"/>
        </g>)}
        <path fill="#fff6cd" stroke="#bb8738" d="M0-31 6-19 0-9-6-19Z"/>
    </g>;
}

/** Fronton du menu, branches fleuries ou nuages enroulés. */
export function Frontispiece({ world }: { world: World }) {
    const night = world === 'night';
    return <svg aria-hidden="true" viewBox="0 0 440 104" className="game-crest" fill="currentColor">
        {[-1, 1].map(side => <g key={side} transform={`translate(220 50) scale(${side} 1)`}>
            <path d="M47 6Q93 2 210 8Q137 8 47 10M107 13l74-1-26 2Z" />
            <path d="M205 8l6-3 6 3-6 3zM167 0l3-9 2 9 6 2-6 1-2 6-2-6-6-1z" />
            {night ? <>
                <path d="M16 23C63 33 70-18 154-17 108-14 92-4 72 12L96 6Q81 14 65 16L52 22 83 21Q56 28 16 23M98-7Q129-25 133-34 132-24 115-10M74 7Q94-7 84-26 96-9 84 1"/>
                <path fill="#f18365" d="M50 11Q46-7 65-19Q68-3 50 11M69 4Q68-11 82-16Q79-1 69 4M92 16Q116 12 123 26Q103 27 92 16M125-12Q145-16 153-5Z"/>
                {[[78,-4,1],[121,-19,.72],[102,9,.56],[151,-18,.41]].map(([x,y,k]) =>
                    <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
                        <path fill="#ffcab3" d="M0-10Q-9-16-5-3Q-19-7-10 1Q-14 7-4 5Q-5 15 0 9Q6 15 5 4Q18 7 10 0Q15-9 4-4Q7-16 0-10"/>
                        <circle r="3.3" fill="#ad2c20" />
                    </g>)}
            </> : <>
                <path fill="none" stroke="currentColor" strokeWidth="1.5" d="M48-2H125Q140-2 136-12T121-12Q114-37 93-26T92-4Q104-4 102-15T93-12M111-9Q108-24 99-21M105 16H151Q161 16 156 23T147 20M140-4Q146-17 163-15L157-19"/>
                <path fill="#7edcc9" d="M33 1Q65-3 110 3ZM71-12Q97-32 64-33 76-28 71-12M118 22Q146 19 142 30Q135 23 118 22"/>
            </>}
        </g>)}
        {night ? <image href="/pip-ink/odori-fox.svg" width="104" height="104" x="168" /> : <DragonCrest />}
    </svg>;
}

/** Le cercle ouvert est tracé avec trois traits, de plus en plus secs. */
export function GameTitle({ name, subtitle, seal }: { name: string; subtitle: string; seal: string }) {
    const parts = name.split(' ');
    return <div className="game-logotype">
        <svg viewBox="0 0 600 360" aria-hidden="true" className="game-orbit" fill="currentColor">
            <path d="M451 200C476 21 238-20 177 113C105 285 355 357 425 236C347 372 104 284 175 108C227-20 464-6 458 179L456 156Z"/>
            <path d="M230 302C42 201 219-33 368 64C209-22 72 216 230 302M427 270C522 135 374 23 286 43C378 11 538 132 427 270M347 321Q421 286 437 237Q430 292 347 321Z"/>
            {seal === '龍' ? <g stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinecap="round">
                <path d="M51 130H169Q194 130 188 118T170 117Q151 84 127 101T137 125Q148 125 146 117T135 116M33 138H118M87 124H57M96 124H111Q119 123 113 115T98 119" />
                <path d="M410 222H528Q552 222 546 212T531 210Q524 184 499 189T494 216Q510 216 506 205T495 205M447 228H506M522 228H572" />
            </g> : <g fill="#ffc5a4">
                <path d="M104 117Q92 90 72 92L76 99 68 100Q75 114 104 117M115 113Q103 98 116 84L118 90 122 87Q126 94 115 113"/>
                <path d="M449 94Q454 72 473 71L469 77 477 79Q474 90 449 94M488 146Q497 128 511 137L509 140 514 141Q510 150 488 146"/>
                <path d="M78 202Q56 185 50 202L55 206 51 208Q59 216 78 202M485 189Q493 209 513 206L509 202 515 201Q508 191 485 189"/>
            </g>}
            <g stroke="currentColor" fill="none">
                <circle cx="305" cy="177" r="152" strokeDasharray="10 3 3 3 37 9 1 5" opacity=".52"/>
                <path d="M67 157Q196 44 534 201M94 221Q384 68 533 161" opacity=".35"/>
            </g>
            {[[145,104,1],[239,41,.65],[394,56,1],[461,140,.62],[482,222,1.1],[129,252,.77],[299,26,.84],[395,294,.7]].map(([x,y,k]) =>
                <path key={x} className="game-star" transform={`translate(${x} ${y}) scale(${k})`} d="M0-14Q1-1 10 0Q1 1 0 14Q-1 1-10 0Q-1-1 0-14"/>)}
        </svg>
        <h1 aria-label={name}><span>{parts.slice(0, 2).join(' ')}</span>{' '}<span>{parts.slice(2).join(' ')}<i aria-hidden="true">{seal}</i></span></h1>
        <p className="game-menu-kicker">{subtitle}</p>
    </div>;
}
