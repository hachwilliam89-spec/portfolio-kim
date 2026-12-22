/** Poses du cou dans le repère 360 × 320 de la grue posée. Le crâne conserve
 * le trait de la planche, le cou se déplie entre la nuque et le poitrail. */
function drawPose(reach: number, tilt: number) {
    const x = 139 - 35 * reach;
    const y = 95 + 18 * reach ** 2;
    const rad = tilt * Math.PI / 180;
    // Coupe oblique commune à la tête et au cou, au milieu de la zone de recouvrement.
    const dx = 7 * Math.cos(rad) - 3.5 * Math.sin(rad);
    const dy = 7 * Math.sin(rad) + 3.5 * Math.cos(rad);
    const l = x - dx * .55, t = y - dy * .55, r = x + dx, b = y + dy;
    // Tangente commune au trait de la nuque et à celui du poitrail.
    const tx = -dy * 1.7, ty = dx * 1.7;
    const left = `M118 138 C117 122 ${l + tx} ${t + ty} ${l} ${t}`;
    const right = `C${r + tx} ${b + ty} 135 122 142 127`;
    const inner = `L${l + dx * .67} ${t + dy * .67}`;
    return {
        head: `translate(${x} ${y}) rotate(${tilt}) translate(-139 -95)`,
        paper: `${left} L${r} ${b} ${right} L149 142 L124 144Z`,
        ink: `${left} ${inner} C${l + tx + 6} ${t + ty} 125 124 127 138Z `
            + `M${r} ${b} ${right} L141 129 C132 124 ${r + tx - 2} ${b + ty} ${r - 2} ${b}Z`,
    };
}

// La tête précède le cou à la descente. Au retour, le bec tarde un peu à se relever.
const poses = Array.from({ length: 33 }, (_, i) => {
    const t = i / 32;
    return drawPose(t, -44 * Math.sin(t * Math.PI / 2));
});

export function inspectBranch(crane: SVGSVGElement, onFinish: () => void) {
    const head = crane.querySelector<SVGGElement>('[data-crane-skull]')!;
    const ink = crane.querySelector<SVGPathElement>('[data-neck-ink]')!;
    const paper = crane.querySelector<SVGPathElement>('[data-neck-paper]')!;
    const body = crane.querySelector<SVGUseElement>('[data-crane-body]')!;
    const start = performance.now();
    let frame = 0, last = -1;
    const stop = () => {
        cancelAnimationFrame(frame);
        body.setAttribute('clip-path', 'url(#pine-crane-body)');
        head.removeAttribute('transform');
        ink.removeAttribute('d');
        paper.removeAttribute('d');
        onFinish();
    };
    let launch: { at: number; from: number; fly: () => void } | undefined;
    const tick = (now: number) => {
        const elapsed = now - start;
        // Si on clique pendant le geste, elle remonte le bec avant de prendre appui.
        const lift = launch ? Math.max(0, (now - launch.at) / 170) : 0;
        if (launch ? lift >= 1 : elapsed >= 2210) {
            stop();
            launch?.fly();
            return;
        }
        const t = Math.max(0, Math.min(1, elapsed / 730, (2210 - elapsed) / 860));
        const glance = elapsed > 810 && elapsed < 1250 ? 3 * Math.sin(Math.PI * (elapsed - 810) / 440) : 0;
        const index = Math.round(launch ? launch.from * (1 - lift) ** 2 : 32 * t * t * (3 - 2 * t) - glance);
        if (index !== last) {
            last = index;
            const pose = poses[index];
            head.setAttribute('transform', pose.head);
            ink.setAttribute('d', pose.ink);
            paper.setAttribute('d', pose.paper);
        }
        frame = requestAnimationFrame(tick);
    };
    body.setAttribute('clip-path', 'url(#pine-crane-chest)');
    tick(start);
    return {
        stop,
        rise(fly: () => void) {
            launch ??= { at: performance.now(), from: last, fly };
        },
    };
}
