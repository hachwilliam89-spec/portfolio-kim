import { dryStroke, polygon, seeded, type Point } from '@/lib/ink/ink-brush';
import { paintMomiji } from './ink-momiji';

// Le sommet est l'origine. Marches et arbres se resserrent dans la même perspective.
const steps = Array.from({ length: 18 }, (_, i) => {
    const t = i / 17;
    const depth = .48 * t + .52 * t * t;
    return {
        x: -57 * depth + Math.sin(t * Math.PI * 2) * 4,
        y: 1 + 94 * depth,
        half: 5.2 + 19 * depth,
        depth,
    };
});
const edge = (side: number): Point[] => steps.map(({ x, y, half }) => [x + side * half, y]);
const stone = polygon([...edge(-1), ...edge(1).reverse()]);
const random = seeded(1351746);
const lips = steps.map(({ x, y, half, depth }) => {
    const { dense, light } = dryStroke(random, [x - half, y], [x + half, y - .6], .8 + depth, 1.15);
    return dense + light;
}).join('');

// À cette échelle, trois silhouettes suffisent. Regrouper les touches par couleur
// et réutiliser les arbres évite de repeindre chaque feuille au survol du torii.
const maples = [126, 471, 662].map((seed, index) => {
    const tree = paintMomiji(seed, [0, 0], 64, 6, 1);
    return (
        <g id={`ink-stair-maple-${index}`} key={seed}>
            <ellipse rx="16" ry="3" opacity=".35" fill="currentColor" />
            <path fill="#d04a22" opacity=".56" d={tree.clouds.flatMap(c => c.wash).join('')} />
            <path fill="currentColor" d={tree.dense + tree.twigs + tree.light} />
            <path fill="#cd391c" d={tree.clouds.map(c => c.mid + c.light).join('')} />
            <path fill="#87261b" d={tree.clouds.map(c => c.dark).join('')} />
        </g>
    );
});

const avenue = [4, 8, 12, 16].map((index, row) => [-1, 1].map(side => {
    const { x, y, half, depth } = steps[index];
    const base = x + side * (half + 3 + depth * 4);
    const scale = (8 + 18 * depth) / 64;
    return <use key={side} href={`#ink-stair-maple-${(row + side + 1) % 3}`}
        transform={`translate(${base} ${y}) scale(${side * scale} ${scale})`} />;
}));

export default function ToriiStairs({ foot }: { foot: Point }) {
    return (
        <g transform={`translate(${foot.join(' ')})`}>
            <defs>{maples}</defs>
            <path d={stone} fill="var(--ridge-light)" opacity=".72" />
            <path className="ink-secret-steps" d={lips} fill="currentColor" />
            <g className="ink-hill-maple">{avenue}</g>
        </g>
    );
}
