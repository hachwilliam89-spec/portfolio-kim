import { dryStroke, leaf, polygon, seeded, type Point } from '@/lib/ink/ink-brush';
import { bakeWash, maskSource } from '@/lib/ink/ink-bake';

// Roches du dernier bosquet. Le seuil est l'origine commune au dessin et au tigre.
// Seule la sous-couche diffuse est cuite. Les arêtes restent nettes à toute échelle.
const ridge = 'M-122 5L-103 -31L-99 -59L-77 -76L-63 -104L-31 -113L-13 -98L9 -93L22 -81L52 -76L69 -52L80 -44L96 -9L114 3Z';
const cave = 'M-57 2L-50 -25L-44 -52L-36 -56L-25 -69L-6 -73L16 -66L33 -54L42 -38L45 -23L56 -8L57 1Z';
const { href, ...box } = bakeWash([{ d: ridge, opacity: .46 }, { d: cave, opacity: .68 }]);

const random = seeded(174018);
const edges = ([
    [-101, -54, -77, -78, 3], [-80, -71, -63, -104, 5], [-64, -103, -33, -113, 2],
    [-30, -111, -14, -98, 3], [-18, -99, 11, -92, 3], [24, -81, 52, -75, 4],
    [50, -76, 78, -41, 5], [75, -45, 93, -12, 3], [40, -36, 23, -61, 6],
    [-54, -6, -45, -49, 4], [-45, -52, -25, -68, 3], [-34, -64, -8, -75, 3],
    [-25, -104, -44, -80, 2], [-45, -82, -71, -59, 2], [-75, -51, -90, -13, 3],
    [15, -84, 31, -70, 2], [47, -58, 60, -26, 3], [63, -27, 86, -7, 2],
] as const).map(([x, y, u, v, w]) => dryStroke(random, [x, y], [u, v], w, 1.7));

const grass = [[-95, -2], [-72, -14], [-56, -87], [58, -7], [84, -2]].flatMap(([x, y]) =>
    Array.from({ length: 5 }, (_, i) => leaf(random, [x + i, y], -154 + i * 27 + random() * 14,
        (y < -60 ? 8 : 13) + random() * 13, 1 + random() * 2, random() * .28 - .14)));
const pebbles = Array.from({ length: 38 }, (_, i) => {
    const x = (i % 2 ? -1 : 1) * (37 + random() * 78);
    const y = random() * 12 - 5;
    const r = 1 + random() ** 3 * 9;
    return polygon([[x - r, y], [x - r * .4, y - r * .5], [x + r * .5, y - r * .45], [x + r, y]]);
}).join('');
const moss = ([
    [-67, -99], [-39, -112], [41, -78], [66, -53], [-86, -60],
] as Point[]).flatMap(([x, y]) => Array.from({ length: 11 }, () => {
    const u = x + random() * 17 - 8, v = y + random() * 6 - 3;
    const r = .5 + random() * 2;
    return polygon([[u - r, v], [u, v - r], [u + r, v - .5], [u + .5, v + .45]]);
})).join('');

export default function DenRocks({ base }: { base: Point }) {
    return (
        <g className="ink-den" transform={`translate(${base.join(' ')})`}>
            <defs>
                <mask id="ink-trail-den-wash" maskUnits="userSpaceOnUse" style={{ maskType: 'alpha' }} {...box}>
                    <image href={maskSource('ink-trail-den-wash', href)} {...box} preserveAspectRatio="none" />
                </mask>
                <linearGradient id="ink-den-depth" x2="0" y2="1">
                    <stop stopColor="#171814" stopOpacity=".84" />
                    <stop offset=".58" stopColor="#23231d" stopOpacity=".93" />
                    <stop offset="1" stopColor="#333028" stopOpacity=".18" />
                </linearGradient>
            </defs>
            <rect {...box} mask="url(#ink-trail-den-wash)" opacity=".8" />
            <path d={ridge} opacity=".14" />
            <path d="M-104 -5L-77 -73L-62 -85L-34 -107L-42 -84L-65 -61L-70 -29ZM-14 -96L48 -72L69 -36L26 -63Z" opacity=".21" />
            <path d={cave} fill="url(#ink-den-depth)" />
            <path d={edges.map(e => e.dense).join('')} opacity=".8" />
            <path d={edges.map(e => e.light).join('')} opacity=".38" />
            <path d={moss} className="ink-den-moss" />
            <path d={grass.map(blade => blade.shape).join('')} opacity=".82" />
            <path d={pebbles} opacity=".58" />
            <path d="M-131 5Q-94 1 -33 4L-87 7ZM-73 10L32 7L6 10ZM32 3L118 6L68 8ZM-33 14L64 11L17 14Z" opacity=".26" />
        </g>
    );
}
