import { memo } from 'react';
import { seeded } from '@/lib/ink/ink-brush';

const sides = [-1, 1];

// Deux passages du pinceau suffisent pour suggérer les tuiles dans le grand format.
const tiles = Array.from({ length: 29 }, (_, i) => {
    const t = (i - 14) / 14;
    const h = t * t;
    return 'M' + Math.round(t * 58) + ' -36Q' + Math.round(t * 71) + ' ' + Math.round(-12 - h * 8)
        + ' ' + Math.round(t * 99) + ' ' + Math.round(-5 - 10 * h) + 'l-3 0Z';
});

function Roof({ transform, small }: { transform: string; small: boolean }) {
    return <g transform={transform}>
        <path fill="var(--pf-shade)" d="M-102-13Q0 3 102-13L92 6 50 9H-49L-89 6Z" />
        <path fill="var(--pf-ink)" d="M-124-26Q-82-16-62-42Q0-39 62-42Q82-16 124-26L112-12Q91 5 0 6T-112-12Z" />
        <path fill="var(--pf-tile)" d="M-124-26Q-82-12-63-42Q0-39 63-42Q83-11 124-26C99 3-99 4-124-26Z" />
        <path fill="var(--pf-wash)" opacity=".57" d="M-121-25Q-81-11-62-41L64-41Q79-16 116-25Q78-14 59-37L-61-36Q-82-13-121-25" />
        <path fill="var(--pf-wash)" opacity=".32" d="M-63-38Q-83-16-114-21L-93-14Q-79-11-58-20L-35-23L-46-22L-39-34H19L-5-36L32-37Z" />
        {!small && <g opacity=".23">
            <path fill="var(--pf-ink)" d={tiles.filter((_, i) => i % 4).join('')} />
            <path fill="var(--pf-wash)" d={tiles.filter((_, i) => !(i % 4)).join('')} />
        </g>}
        <path d="M-119-20C-82 10 92 6 119-21Q88 5 0 2T-119-20" fill="var(--pf-gold)" opacity=".85" />
        <path fill="var(--pf-ink)" d="M-68-46Q0-42 68-46L64-39Q0-36-64-39Z" />
        <path fill="var(--pf-gold)" d="M-63-44Q0-41 64-44Q6-39-63-44" />
        {sides.map(side => <g key={side} transform={`scale(${side} 1)`}>
            <path fill="var(--pf-ink)" d="M49-43Q69-44 66-55L72-49 70-43Q90-17 119-29L129-36Q123-22 110-18L100-18Q86-21 62-41Z" />
            <path fill="var(--pf-gold)" d="M67-44Q90-15 120-28Q93-14 67-44Z" />
            <path d="M112-13v13l-2 5h4l-2-5" stroke="var(--pf-ink)" strokeWidth="1" fill="var(--pf-gold)" />
        </g>)}
    </g>;
}

function woodGrain(height: number) {
    const random = seeded(505 + height);
    return Array.from({ length: 13 }, () =>
        `M${Math.round(random() * 15 - 8)} ${Math.round(-26 - random() * (height - 62))}l1 .5 -.7 -${Math.round(random() * 36)}Z`
    ).join('');
}

function Post({ outer, small }: { outer?: boolean; small: boolean }) {
    const h = outer ? 171 : 225;
    return <g transform={outer ? 'translate(147 0) scale(.65 1)' : 'translate(78 0) scale(.95 1)'}>
        <path d="M-35 1L-14-4H16L43 1 11 4H-18Z" fill="var(--pf-ink)" opacity=".3" />
        <path fill="var(--pf-shade)" d={`M-10 0L-10.5 -${h}H10L10.5 0Z`} />
        <path fill="var(--pf-red)" d={`M-8 -${h}H8L7-14H-9Z`} />
        <path fill="var(--pf-scarlet)" d={`M-7 -${h}H-3L-2-92 -4-54 -3-29 -7-18Z`} />
        <path fill="var(--pf-shade)" d={`M-10 -${h}H10V-${h-56}L-6 -${h-53} -5 -${h-49} -10 -${h-51}Z`} opacity=".8" />
        {!small && <path d={woodGrain(h)} fill="var(--pf-ink)" opacity=".15" />}
        <path fill="var(--pf-ink)" d="M-19 0L-15-6H-12L-11-18H11L12-6H15L19 0Z" />
        <path fill="var(--pf-wash)" d="M-19 0L-15-6H-12L-11-18H-5L-6-7H8L-11-5L-10 0Z" />
        <path fill="var(--pf-gold)" d="M-11-23L11-24V-21H-11ZM-11-19H11V-18H-11Z" />
    </g>;
}

function Brace({ transform }: { transform: string }) {
    return <g transform={transform}>
        <path fill="var(--pf-shade)" d="M-21-3H21V2H15V8H9V15H-9V8H-15V2H-21Z" />
        <path fill="var(--pf-red)" d="M-18 1H18V3H11V8H-11V3H-18Z" />
        <path fill="var(--pf-gold)" d="M-12 3H12V4H-12ZM-3 0H3V7H-3Z" />
    </g>;
}

function Lanterns({ id }: { id: string }) {
    return <>
        <defs>
            <radialGradient id={id + '-fire'}><stop stopColor="#fff5aa" /><stop offset=".45" stopColor="#ffad3d" stopOpacity=".6"/><stop offset="1" stopColor="#f5862b" stopOpacity="0"/></radialGradient>
            <radialGradient id={id + '-lamp'}><stop stopColor="#fff3ac" /><stop offset=".55" stopColor="#ffaf46"/><stop offset="1" stopColor="#b53a20"/></radialGradient>
        </defs>
        {sides.map(side => <g key={side} transform={`translate(${114 * side} -141) scale(.89)`}>
            <g className="sumi-lantern">
                <circle cy="25" r="52" fill={`url(#${id}-fire)`} className="sumi-light" />
                <path d="M0 0V57M-7 12H7M-7 40H7" stroke="var(--pf-ink)" strokeWidth="2.6" />
                <path fill={`url(#${id}-lamp)`} d="M-7 13C-17 17-17 35-7 39H7C17 35 17 17 7 13Z" />
                <path d="M-6 14Q-15 26-6 38M-2 14Q-6 26-2 38M2 14Q6 26 2 38M6 14Q15 26 6 38" stroke="#923c26" strokeWidth=".85" opacity=".53" />
                <circle cy="47" r="3" fill="#ffcc72" /><path d="M0 52 3 69 -1 67 -4 70Z" fill="var(--pf-red)"/>
            </g>
        </g>)}
    </>;
}

type GateProps = { id: string; small: boolean };

function Wing({ id, small }: GateProps) {
    return <>
        <Post outer small={small} />
        <path fill="var(--pf-shade)" d="M76-176H155V-155H76ZM76-148H155V-140H76Z" />
        <path fill="var(--pf-red)" d="M76-169H156V-157H76ZM76-147H156V-142H76Z" />
        <path fill="var(--pf-gold)" d="M78-158L146-159 156-158H78ZM78-144L129-145 149-144Z" />
        <path fill="var(--pf-shade)" d="M86-141L112-140Q94-138 86-124ZM141-141H125Q136-139 141-125Z" />
        <Brace transform="translate(147 -178) scale(.72)" />
        <Brace transform="translate(111 -178) scale(.63)" />
        <g clipPath={`url(#${id}-cut)`}>
            <Roof transform="translate(116 -180) scale(.53)" small={small} />
        </g>
        <Post small={small} />
        <path d="M69-139L70-133 70-43 69-26Z" fill="#ffce73" opacity=".8" />
        <path d="M42-165Q63-164 69-136L70-165Z" fill="var(--pf-shade)" />
        <path d="M48-164Q64-163 68-144L69-165Z" fill="var(--pf-red)" />
        <path d="M50-162Q64-160 67-146Q63-158 50-162" fill="var(--pf-gold)" />
        <path fill="var(--pf-shade)" d="M69-203H87V-198H69ZM68-185H87V-180H68Z" />
        <path fill="var(--pf-gold)" d="M67-201H88V-199H67ZM67-183H88V-181H67Z" />
    </>;
}

// Origine au sol, dans l'axe du passage. Les lanternes restent hors du lavis mis en cache.
export default memo(function Paifang({ id, small }: GateProps) {
    return <g className="ink-paifang" fill="none" pointerEvents="none" aria-hidden="true">
        <g data-bake-ink={small ? undefined : ''} filter={small ? undefined : `url(#ink-404-wash-${id})`}>
            <defs><clipPath id={id + '-cut'}><rect x="77" y="-225" width="130" height="100" /></clipPath></defs>
            {!small && <path d="M-181 6 -159-4 -117-4 -97-2H97L146-5 162-4 184 7 164 11 152 19 119 23 98 21 99 5H-100L-108 19-164 18Z" fill="var(--pf-stone)" opacity=".68" />}
            {sides.map(side => <g key={side} transform={`scale(${side} 1)`}>
                <Wing id={id} small={small} />
            </g>)}
            <path fill="var(--pf-shade)" d="M-98-219H98L96-205H-98ZM-96-174H96V-163H-96Z" />
            <path fill="var(--pf-red)" d="M-99-216L99-217V-208L77-207H-99ZM-96-173H96V-166H-96Z" />
            <path fill="var(--pf-scarlet)" d="M-99-214H45L-62-211 -93-212ZM-93-171H35L-91-169Z" />
            <path fill="var(--pf-gold)" d="M-99-209H97V-208H-99ZM-94-167L94-168V-166H-94Z" />
            {[-78, -42, 0, 42, 78].map(x => <Brace key={x} transform={`translate(${x} -229)`} />)}
            <Roof transform="translate(0 -232)" small={small} />
            <path fill="var(--pf-ink)" d="M-28-211H29V-170H-29Z" />
            <path stroke="var(--pf-gold)" strokeWidth="1.5" d="M-26-209H26V-172H-26Z" />
        </g>
        {!small && <>
            <text x="0" y="-183" textAnchor="middle" fill="#f3ce88" fontSize="21" fontFamily="Kaiti SC, STKaiti, serif" fontWeight="600" letterSpacing="1">墨境</text>
            <Lanterns id={id} />
        </>}
    </g>;
});
