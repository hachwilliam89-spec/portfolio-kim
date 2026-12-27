import Pagoda from '@/features/landscape/Pagoda';
import { memo, type CSSProperties } from 'react';
import { STEPS, TORII } from '@/features/torii/ink-torii';

/** Formes découpées sur le même bois pour les différents plans de montagne. */
export const Valley = memo(function Valley({ id }: { id: string }) {
    return <g className="sumi-valley" aria-hidden="true">
        <defs>
            <linearGradient id={id + '-fade'} x2="0" y2="1">
                <stop stopColor="currentColor" />
                <stop offset=".38" stopColor="currentColor" stopOpacity=".78" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
            <g id={id + '-peak'}>
                <path fill={`url(#${id}-fade)`} d="M-253 179 -212 150 -193 149 -150 111 -123 106 -108 87 -89 82 -72 53 -58 51 -43 34 -35 36 -8 3 6 0 16 15 28 17 61 54 74 53 89 73 107 77 163 131 180 128 235 166 271 202V267H-253Z"/>
                <path fill="currentColor" opacity=".54" d="M-6 7 -39 92 -31 62 -73 111 -54 74 -103 110 -62 62 -48 60 -34 39ZM6 3 47 79 31 64 66 138 43 114 28 83 11 67 19 70ZM-109 91 -139 144 -129 122 -172 151 -139 118ZM81 67 124 120 102 109 126 145 74 92Z"/>
                <path fill="var(--ridge-light)" opacity=".68" d="M-58 52 -43 34 -35 36 -8 3 6 0 16 15 28 17 61 54 24 28 30 39 5 17 8 39 -5 16 -18 50 -15 25 -45 66 -38 46ZM-93 84 -73 54 -63 53 -80 78 -71 73 -107 103ZM66 56 74 53 89 73 107 77 140 110 101 85 105 93Z"/>
                <path fill="var(--ridge-light)" opacity=".38" d="M-27 53 -49 126 -33 97ZM-82 88 -126 160 -106 138ZM13 40 36 96 24 80ZM65 64 79 102 73 80ZM-157 123 -193 165 -164 145Z"/>
                <path fill="none" stroke="currentColor" strokeWidth="1.25" opacity=".8" d="M-145 139l38-29 5-11 20-7 11-16M-113 116l8-5 5-9 13-6M-65 115l38-53 4-13M-51 108l26-40M-40 100l13-16M-22 119l17-72M-21 124l13-44M18 45l16 42 13 9 21 51M22 49l16 34 8 7M59 83l14 26M73 80l11 22 17 10 5 10 41 24M129 129l-16-15-6-2M-210 168l47-18 17-17M-226 167l30-13"/>
                <path fill="var(--ridge-light)" opacity=".34" d="M-158 134l-29 21 29-17-2 4 43-34ZM-33 42l-19 22 10-7-22 35 25-32ZM-6 55l-21 81 13-35ZM20 36l25 23-5 2 32 19-25-24-2-7ZM136 133l48 16-21-10 8 1-28-8Z"/>
            </g>
            <path id={id + '-pine'} fill="currentColor" d="M-1 0V-10L-12-9 -6-14 -10-14 -3-19 -9-18 -3-24 -6-24 -2-29 -4-29 0-40 5-28 2-29 8-21 4-22 10-16 5-16 13-9 1-11 2 0Z"/>
            <g id={id + '-grove'}>
                {[12,24,16,33,45,24,31,17,28,21,12].map((h, i) =>
                    <use key={i} href={'#' + id + '-pine'} transform={`translate(${i * 11} ${4 * Math.sin(i)}) scale(${h / 40})`} />)}
            </g>
        </defs>
        <g className="sumi-stars" fill="#ffdd96">
            {Array.from({ length: 60 }, (_, i) =>
                <circle key={i} cx={505 + (i*521 % 920)} cy={103 + (i*i*73 % 229)} r={i%4 === 1 ? 1.65 : .85} opacity={.3 + i%6*.12} />)}
            <path d="M913 157l2 9 6 2-6 2-2 10-2-10-6-2 6-2ZM1302 189l1 7 6 1-6 2-1 8-2-8-6-2 6-1ZM694 250l1 6 5 1-5 2-1 7-1-7-5-2 5-1Z"/>
        </g>
        <g className="sumi-peaks">
            <g className="ink-404-depth" style={{ '--depth': .32 } as CSSProperties} opacity=".51">
                <use href={'#' + id + '-peak'} transform="translate(744 287) scale(-1.32 1.05)" />
                <use href={'#' + id + '-peak'} transform="translate(1232 224) scale(1.47 1.32)" />
                <use href={'#' + id + '-peak'} transform="translate(1418 286) scale(.93 .9)" />
                <use href={'#' + id + '-peak'} transform="translate(548 354) scale(1.36 .9)" />
            </g>
            <g className="ink-404-depth" style={{ '--depth': .65 } as CSSProperties} opacity=".64">
                <use href={'#' + id + '-peak'} transform="translate(852 395) scale(.9 .82)" />
                <use href={'#' + id + '-peak'} transform="translate(659 422) scale(-1.15 .97)" />
                <use href={'#' + id + '-peak'} transform="translate(1127 418) scale(.77 .67)" />
                <use href={'#' + id + '-peak'} transform="translate(1344 332) scale(-1.32 1.2)" />
            </g>
            <path fill={`url(#${id}-fade)`} d="M315 542Q532 431 705 517T1002 556Q1092 525 1132 497L1161 480 1185 452 1257 452 1288 470 1360 416 1530 366V689H315Z"/>
            <use href={'#' + id + '-grove'} transform="translate(1128 487) rotate(-17) scale(.7)" />
            <use href={'#' + id + '-grove'} transform="translate(1260 458) rotate(-12) scale(.92)" />
            <use href={'#' + id + '-grove'} transform="translate(634 490) rotate(12) scale(.93)" />
            <Pagoda transform="translate(1218 454)" />
        </g>
        <g className="sumi-cranes" fill="currentColor">
            <Flock x={810} y={219} birds={[[0, 0, 1], [-47, -15, .76], [-78, 4, .53], [31, -35, .62]]} />
            <Flock x={1192} y={192} birds={[[0, 0, .65], [-34, 23, .54]]} />
        </g>
    </g>;
});

/** Le trajet traverse le ciel de gauche à droite. Au repos, les deux vols
 * retrouvent leur place de part et d'autre du disque, même sans JavaScript. */
function Flock({ x, y, birds }: { x: number; y: number; birds: number[][] }) {
    return (
        <g transform={`translate(${x} ${y})`}>
            <g className="sumi-flock" style={{ '--from': (560 - x) + 'px', '--start': (560 - x) / 32 + 's' } as CSSProperties}>
                {birds.map(([dx, dy, size], i) => (
                    <g key={dx} transform={`translate(${dx} ${dy}) scale(${size})`}
                        style={{ '--beat': (3.4 + size * .96) + 's', '--lag': (-i * .56 - size * 2) + 's' } as CSSProperties}>
                        <g className="sumi-lift">
                            <g className="sumi-glide">
                                <path className="sumi-wing sumi-far-wing" opacity=".8" d="M-3 3Q1-9 10-10L22-18 17-11 20-12 12-5 15-6 4 4Z" />
                                <path d="M-22 8-7 3Q-3-1 6 3L15 3Q19-1 23 3L29 5 21 5Q17 4 16 6L5 7Q0 9-6 6L-14 8-12 6Z" />
                                <path className="sumi-wing" d="M5 4Q-4-10-15-10L-30-14-23-8-27-9-18-3-21-3-8 2-4 5Z" />
                                <path fill="#cb4a24" d="M16 3Q19-1 22 2L20 3Z" />
                            </g>
                        </g>
                    </g>
                ))}
            </g>
        </g>
    );
}

/** Le terre-plein raccorde les piliers au dernier degré, dans la brume. */
export const Summit = memo(function Summit({ id }: { id: string }) {
    return <g aria-hidden="true">
        <defs>
            <linearGradient id={id + '-landing'} x2="0" y2="1">
                <stop className="sumi-sill" />
                <stop offset=".39" className="sumi-sill" stopOpacity=".92" />
                <stop offset="1" className="sumi-sill" stopOpacity="0" />
            </linearGradient>
        </defs>
        <path fill={`url(#${id}-landing)`} d="M892 533H1105L1130 547 1162 554 1198 581 1284 619 1324 678H699L791 594 853 562 863 547Z" />
        <path fill="currentColor" opacity=".23" d="M891 535H1103L1114 542 888 543ZM900 551 952 549 1116 550 1121 552H889ZM899 559H1132L1133 561 917 560Z" />
        <path fill="currentColor" opacity=".32" d="M884 537 865 548 859 561 872 555 880 559 889 549 908 549 900 542 886 546ZM1103 535 1118 547 1126 546 1147 554 1127 552 1106 556 1117 550ZM1105 569 1133 566 1140 558 1153 563 1165 579 1149 581 1152 574 1130 579Z" />
    </g>;
});

/** La traverse porte deux chōchin et une petite plaque laquée. */
export const VotiveLights = memo(function VotiveLights({ id }: { id: string }) {
    return <g transform={`translate(${TORII.foot[0]} ${TORII.foot[1]})`} aria-hidden="true">
        <defs>
            <radialGradient id={id + '-fire'}><stop stopColor="#fff6bb"/><stop offset=".44" stopColor="#ffba50" stopOpacity=".68"/><stop offset="1" stopColor="#ff7c15" stopOpacity="0"/></radialGradient>
            <linearGradient id={id + '-silk'}><stop stopColor="#9b2619"/><stop offset=".43" stopColor="#ffb448"/><stop offset=".63" stopColor="#ffcb64"/><stop offset="1" stopColor="#b72715"/></linearGradient>
        </defs>
        <path fill="#362521" stroke="#f1b458" strokeWidth="1.5" d="M-11-206H11V-170H-11Z"/>
        <path fill="#ffd788" d="M-6-199H6V-188H-6ZM-8-186H8V-184H-8ZM-1-184H1V-176H-1ZM-6-182H6V-180H-6ZM-8-178H8V-176H-8Z"/>
        <path fill="none" stroke="#44231c" strokeWidth="1.3" d="M-4-196H4M-4-192H4M0-198V-189"/>
        {[-1, 1].map(side => <g key={side} transform={`scale(${side} 1)`}>
            <path d="M1-239Q99-240 146-267M5-226Q112-227 147-246M88-207L90-16M3-164H120" stroke="#ffce83" strokeWidth="1.5" opacity=".86" />
            <path fill="#5c2418" d="M67-209H88L87-192 84-191 84-163H81L81-200H67ZM67-156H88V-150H66ZM68-27H88V-24H68Z"/>
            <path fill="#ffc16a" d="M69-203H71L69-18H67ZM64-188H92V-186H64ZM65-23H90V-20H65Z"/>
            <path fill="#272322" d="M58-3H99L103 3H54ZM116-168H124V-157H116Z"/>
            <g transform="translate(110 -158)">
                <g className="sumi-lantern">
                    <path d="M0 0V23M-8 24H8M0 52V69" stroke="#39261e" strokeWidth="2"/>
                    <circle cy="39" r="48" fill={`url(#${id}-fire)`} className="sumi-light"/>
                    <path d="M-7 23Q-16 27-12 48L-7 54H7L12 48Q16 27 7 23Z" fill={`url(#${id}-silk)`} stroke="#872a16"/>
                    <path d="M-10 27Q0 30 10 27M-12 31Q0 34 12 31M-13 36Q0 39 13 36M-13 41Q0 44 13 41M-12 46Q0 49 12 46M-9 50Q0 52 9 50" stroke="#9e2d17" strokeWidth=".8" opacity=".75"/>
                    <path fill="#30201d" d="M-8 20H8V24H-8ZM-7 53H7V56H-7Z"/>
                    <path fill="#c6411a" d="M0 61 5 79-2 77-5 80Z"/><circle cy="61" r="3" fill="#ffca64"/>
                </g>
            </g>
        </g>)}
    </g>;
});

/** Le socle de chaque lanterne suit la largeur et la profondeur de sa marche. */
export const StairGarden = memo(function StairGarden({ id }: { id: string }) {
    return <g aria-hidden="true">
        <defs>
            <g id={id + '-stone'}>
                <ellipse rx="39" ry="5" fill="#191a1d" opacity=".38" />
                <path fill="#41454a" d="M-28 1V-7H-22V-14L-9-18-6-56H-17L-23-68H23L17-56H6L10-18 22-14V-7H28V1Z"/>
                <path fill="#bcb19b" d="M-24-6H24L19-10H-20ZM-9-17-6-55H0L-1-20ZM-20-64H0V-59H-17Z"/>
                <path fill="#292b30" d="M-20-69V-103H20V-69ZM-30-68H30V-63H-30Z"/>
                <circle r="66" cy="-86" className="sumi-light" fill={`url(#${id}-fire)`}/>
                <path fill="#ffda82" d="M-15-99H15V-73H-15Z"/>
                <path d="M0-99V-73M-15-86H15" stroke="#6b422d" strokeWidth="2.8"/>
                <path fill="#32343b" d="M-40-112Q-17-108-7-128L0-133 7-128Q17-108 40-112L32-101H-32Z"/>
                <path fill="#999680" d="M-38-111Q-12-108-6-128L-3-127-10-113 0-125 9-112Q-6-110-38-111M-33-104H34L29-100H-30Z"/>
                <path fill="#32343b" d="M0-148Q13-135 4-129H-4Q-13-135 0-148"/>
                <path fill="#d0a56c" d="M-7-130H7V-127H-7ZM-1-143Q-8-136-3-133Z"/>
            </g>
            <path id={id + '-reed'} fill="currentColor" d="M0 1Q-9-31-32-33-20-44-2-9-5-49-23-61-4-55 2-13 5-46 17-58L6-16Q27-44 42-35 22-34 7-8L28-17 7 0Z"/>
        </defs>
        <g className="sumi-bank">
            <path fill="currentColor" d="M80 940Q564 816 642 748L681 721 729 716 806 648 881 618 918 615 648 940ZM1362 940 1101 630 1140 612 1241 654 1321 641 1610 686V940Z" opacity=".21"/>
            <path fill="currentColor" d="M388 940 533 873 615 832 708 728 772 707 818 647 875 644 676 940ZM1398 940 1206 706 1267 685 1300 662 1380 708 1554 691V940Z" opacity=".23"/>
            {STEPS.slice(0, 10).map(({ x, y, half, depth }, i) => [-1, 1].map(side =>
                <g key={i + ':' + side} transform={`translate(${x + side * (half + 24 * depth)} ${y}) scale(${side * depth} ${depth})`}>
                    <path fill="currentColor" d="M-14 0-5-13 20-16 31-31 45-30 55-17 81-24 96-12 104-2 89-3 72 3 39 5 34 2Z"/>
                    <path fill="var(--ridge-light)" opacity=".55" d="M-11-3-4-12 18-14 9-10ZM17-9 32-29 44-28 33-24 31-17ZM58-15 81-22 91-14 77-18ZM36 0 55-6 62-4Z"/>
                    <path fill="#181919" opacity=".44" d="M34-3 44-20 49-18 56-6ZM68 2 81-17 82-6 93-4ZM13 9 53 5 80 7Z"/>
                    <use href={'#' + id + '-reed'} transform={`translate(${32 + i % 3 * 13} -6) rotate(${i * 11 * side % 56 - 15}) scale(${.55 + (i + side + 1) % 3 * .23})`} />
                </g>))}
        </g>
        <g className="sumi-stone">{[3, 8, 12].map(i => {
            const step = STEPS[i];
            return [-1, 1].map(side => <use key={i + ':' + side} href={'#' + id + '-stone'}
                transform={`translate(${step.x + side * (step.half + 19 + (side > 0 ? 32 : 57) * step.depth)} ${step.y}) scale(${.13 + step.depth})`} />);
        })}</g>
    </g>;
});
