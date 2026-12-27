import { memo } from 'react';
import { RIDGE_ART } from '@/lib/ink/ink-ridges';
import Pagoda from './Pagoda';

const HEIGHTS = [9, 20, 13, 16, 27, 17, 8, 11, 26, 30, 17, 10, 14, 9, 15];

function Pines({ ridge, start, scale }: { ridge: number; start: number; scale: number }) {
    return (
        <g opacity=".77">
            {HEIGHTS.map((height, i) => {
                const x = start + i * 5.2;
                const y = RIDGE_ART[ridge].altitude(x) + 2;
                return <use key={i} href="#ink-alpine-pine" transform={`translate(${x} ${y}) scale(${height * scale / 38})`} />;
            })}
        </g>
    );
}

export const MountainDetails = memo(function MountainDetails({ ridge }: { ridge: number }) {
    if (ridge === 0) return (
        <g>
            <path fill="var(--ridge-light)" opacity=".84" d="M1155 595l65-131 45 59 27-20 52 58-54-43-4 18-21-2-23-24 16 32-27-28-4 24-7-41-20 55-5-14-18 33 2-14Z"/>
            <path opacity=".6" d="M1219 482l-50 150 8-63-41 88ZM1272 552l70 82-33-52 40 25-53-66 3 19-30-21ZM1227 509l16 31-4 39Z"/>
            <path fill="none" stroke="currentColor" opacity=".66" d="M1232 518l20 33 19 53m-28-82 26 44 14 7m-108 1-25 43m44-67-11 49m10-29-4 21m103-64 71 74m-39-29 42 46"/>
            <path opacity=".45" d="M928 556l-65 132 28-74Zm4 7 14 59 11-27Zm-79 14-50 91 47-56Z"/>
        </g>
    );
    if (ridge === 1) return (
        <g>
            <defs>
                <path id="ink-alpine-pine" d="M-1 4v-12l-11 1 5-6-4-1 6-4-3-1 4-5-2-2 5-12 5 13-2 1 5 6-4-1 6 6-4 1 7 6-11-2v12Z"/>
            </defs>
            <path fill="var(--ridge-light)" opacity=".7" d="M1140 644l69-85 51 91-25-27 4 15-24-36-3 15-8-35-15 33 2-16-30 47 5-21Z"/>
            <path opacity=".45" d="M1202 581l-66 118 18-49-33 35 48-73-9 24Zm12 26 17 58-4-38Zm96 10-53 79 15-37-22 15Z"/>
            <Pines ridge={ridge} start={1329} scale={.77} />
            <Pines ridge={ridge} start={1031} scale={.68} />
            <g className="ink-hill-temple">
                <path d="M1071 677 1088 634 1094 626H1126L1144 649 1124 642 1112 639 1098 647Z" opacity=".74" />
                <Pagoda transform="translate(1110 625) scale(.66)" />
            </g>
        </g>
    );
    return (
        <g>
            <path d="M1308 712l-25 81-3-33-47 60 17-44ZM1398 711l-60 92 25-57Z" opacity=".46"/>
            <Pines ridge={ridge} start={1214} scale={1.1} />
            <Pines ridge={ridge} start={1370} scale={.94} />
        </g>
    );
});
