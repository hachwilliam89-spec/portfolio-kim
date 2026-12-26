import DRAGON from './dragon-spine.ts';

/**
 * Le corps du dragon du ciel (SkyDragon), plié en continu le long de sa colonne vertébrale.
 *
 * De chaque pose des planches de Kim (scripts/dragon-vol.py) on ne garde que la colonne : des angles sur des
 * segments égaux, du museau au bout de la queue. À chaque instant, la colonne passe d'une pose clé à la suivante
 * par une courbe de Hermite dans le temps (aucun arrêt net, aucun fondu). Un seul dessin, la pose allongée, est
 * posé sur un maillage qui suit cette colonne (WebGL) : les tranches du corps restent jointives, la matière du
 * pinceau suit le pli, et là où le corps se replie sur lui-même l'encre ne double pas (mélange « max »).
 */

const [FW, FH] = DRAGON.frame;
const [AX, AY] = DRAGON.anchor;
/** Les poses clés : le déploiement (8 poses), puis le vol en boucle (12 poses). */
const DEPLOY = DRAGON.deploy as readonly (readonly number[])[];
const ANGLES = [...DEPLOY, ...(DRAGON.loop as readonly (readonly number[])[])];
const SEGMENTS = ANGLES[0].length;
const STEP = DRAGON.spine / SEGMENTS;
/** La colonne de la pose dessinée. */
const SOURCE: readonly number[] = DRAGON.source;

/** Le déploiement (en ms depuis le clic) : il prend corps roulé en S dans sa brume, puis se déroule du cou vers la queue. */
const HOLD = 1300;
const DEPLOY_TIME = 3900;
/** Du dernier temps du déploiement à la première pose du vol, puis une onde complète du corps par PERIOD. */
const BRIDGE = 300;
const PERIOD = 2300;
/** La tête (jusqu'à ce point du corps) ne se plie pas : elle tourne d'un bloc avec le cou. */
const HEAD = 0.08;
/** Segments ajoutés au-delà du museau et du bout de la colonne (la touffe de la queue dépasse le squelette). */
const BEFORE = 1;
const AFTER = 9;
/** Le maillage : de part et d'autre de la colonne, assez pour la crinière, les pattes et la touffe. */
const REACH = 92;
const ROWS = 10;
const COLUMNS = BEFORE + SEGMENTS + 1 + AFTER;

/** La colonne pour le défi du Dragon céleste (features/dragon/game/celestial-dragon.ts) : il la plie lui-même le long de sa trajectoire. */
export const SPINE = { segments: SEGMENTS, step: STEP, before: BEFORE, columns: COLUMNS, anchor: [AX, AY] as const, head: HEAD, source: SOURCE, reach: REACH };

/** La durée du déploiement, pour la trajectoire. */
export const UNFOLD = DEPLOY_TIME;

/**
 * Le vol en boucle, lissé : pour chaque segment du corps, les 12 poses de vol sont résumées par leurs deux
 * premières harmoniques sur une période. Les petits écarts d'un dessin à l'autre disparaissent, il reste une onde
 * qui court sans à-coup de la tête vers la queue, et qui boucle parfaitement.
 */
const HARMONICS = 2;
const WAVE = (() => {
    const loop = ANGLES.slice(DEPLOY.length);
    const count = loop.length;
    return Array.from({ length: SEGMENTS }, (_, i) => {
        const terms = [loop.reduce((sum, pose) => sum + pose[i], 0) / count];
        for (let h = 1; h <= HARMONICS; h++) {
            let cos = 0, sin = 0;
            loop.forEach((pose, k) => {
                cos += pose[i] * Math.cos(2 * Math.PI * h * k / count);
                sin += pose[i] * Math.sin(2 * Math.PI * h * k / count);
            });
            terms.push(cos * 2 / count, sin * 2 / count);
        }
        return terms;
    });
})();
/** Angles du vol à la phase donnée (en périodes), et leur vitesse (radians par ms). */
function wave(phase: number, out: Float32Array | number[], slope?: Float32Array | number[]) {
    for (let i = 0; i < SEGMENTS; i++) {
        const terms = WAVE[i];
        let value = terms[0], speed = 0;
        for (let h = 1; h <= HARMONICS; h++) {
            const w = 2 * Math.PI * h;
            value += terms[2 * h - 1] * Math.cos(w * phase) + terms[2 * h] * Math.sin(w * phase);
            speed += (-terms[2 * h - 1] * Math.sin(w * phase) + terms[2 * h] * Math.cos(w * phase)) * w / PERIOD;
        }
        out[i] = value;
        if (slope) slope[i] = speed;
    }
}

/** Les clés du déploiement (instant, colonne, pente), jusqu'à la première pose du vol lissé. */
function keys() {
    const out: { time: number; angles: readonly number[]; slope: number[] }[] = [{ time: 0, angles: DEPLOY[0], slope: [] }];
    DEPLOY.forEach((angles, pose) => {
        const t = pose / (DEPLOY.length - 1);
        out.push({ time: HOLD + (DEPLOY_TIME - HOLD) * (0.6 * t * t * (3 - 2 * t) + 0.4 * t), angles, slope: [] });
    });
    const start: number[] = [];
    const speed: number[] = [];
    wave(0, start, speed);
    out.push({ time: DEPLOY_TIME + BRIDGE, angles: start, slope: speed });
    // Pente de chaque angle à chaque clé (Catmull-Rom selon le temps) : le corps ne s'arrête jamais net.
    out.forEach((key, index) => {
        if (index === out.length - 1) return;
        if (index === 0) {
            key.slope = key.angles.map(() => 0);
            return;
        }
        const before = out[index - 1];
        const after = out[index + 1];
        key.slope = key.angles.map((_, i) => (after.angles[i] - before.angles[i]) / (after.time - before.time));
    });
    return out;
}

/**
 * La colonne, en points (x, y) : un segment avant le museau, le corps, puis le prolongement de la queue.
 * steps (une longueur par colonne) allonge certaines tranches : le dragon du jeu grandit sans déformer la tête ni les pattes.
 */
function trace(angles: ArrayLike<number>, points: Float32Array, steps?: ArrayLike<number>) {
    const at = (i: number) => angles[Math.min(SEGMENTS - 1, Math.max(0, i))];
    let x = AX - Math.cos(at(0)) * STEP * BEFORE;
    let y = AY - Math.sin(at(0)) * STEP * BEFORE;
    for (let c = 0; c < COLUMNS; c++) {
        points[c * 2] = x;
        points[c * 2 + 1] = y;
        const angle = at(c - BEFORE);
        const step = steps ? steps[c] : STEP;
        x += Math.cos(angle) * step;
        y += Math.sin(angle) * step;
    }
}

/** Les sommets du maillage : chaque point de la colonne, étiré le long de la normale du corps à cet endroit. */
function stretch(angles: ArrayLike<number>, points: Float32Array, out: Float32Array, steps?: ArrayLike<number>, roll = 1) {
    trace(angles, points, steps);
    const at = (i: number) => angles[Math.min(SEGMENTS - 1, Math.max(0, i))];
    for (let c = 0; c < COLUMNS; c++) {
        const angle = (at(c - BEFORE - 1) + at(c - BEFORE)) / 2;
        const nx = -Math.sin(angle);
        const ny = Math.cos(angle);
        for (let r = 0; r <= ROWS; r++) {
            const d = (r / ROWS * 2 - 1) * REACH * roll;
            const v = (c * (ROWS + 1) + r) * 2;
            out[v] = points[c * 2] + nx * d;
            out[v + 1] = points[c * 2 + 1] + ny * d;
        }
    }
}

/** Le cadre qui contient le maillage de toutes les poses, en pixels de la case. */
export function extents() {
    const points = new Float32Array(COLUMNS * 2);
    const vertices = new Float32Array(COLUMNS * (ROWS + 1) * 2);
    let left = 0, right: number = FW, top = 0, bottom: number = FH;
    for (const angles of [SOURCE, ...ANGLES]) {
        stretch(angles, points, vertices);
        for (let v = 0; v < vertices.length; v += 2) {
            left = Math.min(left, vertices[v]);
            right = Math.max(right, vertices[v]);
            top = Math.min(top, vertices[v + 1]);
            bottom = Math.max(bottom, vertices[v + 1]);
        }
    }
    return {
        left: Math.floor(left), top: Math.floor(top), width: Math.ceil(right - left), height: Math.ceil(bottom - top),
        /** Le museau, dans ce cadre. */
        snout: [AX - Math.floor(left), AY - Math.floor(top)] as [number, number],
    };
}

const VERTEX = `
attribute vec2 a_position;
attribute vec2 a_uv;
uniform vec4 u_frame;
varying vec2 v_uv;
void main() {
    vec2 p = (a_position - u_frame.xy) / u_frame.zw;
    gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
    v_uv = a_uv;
}`;
/**
 * L'encre du dragon. Il naît d'une brume : un lavis diffus (le dessin flouté, pâle, qui déborde comme de l'encre
 * dans l'eau) se condense en trait net, du museau vers la queue, le long d'un front irrégulier (bruit). Il se
 * dissout de la même façon en partant, la tête la première, quand il entre dans les nuages.
 */
const FRAGMENT = `
precision mediump float;
uniform sampler2D u_art;
uniform vec3 u_ink;
uniform vec2 u_size;
uniform float u_reveal;
uniform float u_vanish;
varying vec2 v_uv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
void main() {
    // En plein vol, le trait est sec partout : une seule lecture de la texture.
    if (u_reveal == 1.0 && u_vanish == 0.0) {
        float a = texture2D(u_art, v_uv).a;
        gl_FragColor = vec4(u_ink * a, a);
        return;
    }
    vec2 px = v_uv * u_size;
    float grain = noise(px / 38.0) * 0.6 + noise(px / 13.0) * 0.3 + noise(px / 5.0) * 0.1;
    // Le front : du museau (à gauche) vers la queue, déchiré par le bruit.
    float along = v_uv.x * 0.75 + grain * 0.35;
    float g = min(u_reveal * 1.45 - along, (1.0 - u_vanish) * 1.45 - (1.1 - along));
    float wash = clamp((g + 0.3) / 0.3, 0.0, 1.0);
    float solid = smoothstep(0.0, 0.28, g);
    // Le lavis : le dessin flouté, d'autant plus large que le trait n'est pas encore pris.
    float radius = 4.0 + 28.0 * (1.0 - solid);
    float blur = 0.0;
    for (int i = 0; i < 12; i++) {
        float a = float(i) * 2.39996;
        float r = sqrt((float(i) + 0.5) / 12.0) * radius;
        blur += texture2D(u_art, v_uv + vec2(cos(a), sin(a)) * r / u_size).a;
    }
    blur /= 12.0;
    float sharp = texture2D(u_art, v_uv).a;
    float mist = blur * wash * (0.45 + 0.3 * grain);
    float alpha = mix(mist, sharp, solid);
    gl_FragColor = vec4(u_ink * alpha, alpha);
}`;

export type DragonBody = {
    /**
     * Dessine le corps à cet instant (ms depuis le clic), à l'encre donnée (r, g, b de 0 à 1) ; reveal va de 0
     * (rien) à 1 (trait net), vanish de 0 (là) à 1 (dissous).
     */
    draw: (elapsed: number, ink: [number, number, number], reveal: number, vanish: number, stir?: number, grip?: number) => void;
    /**
     * Le défi du Dragon céleste : le corps plié selon des angles libres (un par segment, du museau vers la queue),
     * des longueurs par colonne, et un cadre (gauche, haut, largeur, hauteur) en pixels du dessin.
     */
    bend: (angles: ArrayLike<number>, steps: ArrayLike<number>, ink: [number, number, number], frame: [number, number, number, number], reveal: number, vanish: number, roll?: number) => void;
    /** Repères de la dernière pose, dans le dessin avant cadrage, du museau au bout de la queue. */
    spine: Float32Array;
    /** Le cadre du maillage, à donner à la taille du canvas. */
    frame: ReturnType<typeof extents>;
};

/** Prépare le maillage et le dessin dans le canvas WebGL ; null si le navigateur ne sait pas le faire. */
export function body(gl: WebGLRenderingContext, art: HTMLImageElement): DragonBody | null {
    const compile = (type: number, source: string) => {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
    };
    const vertex = compile(gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vertex || !fragment) return null;
    const program = gl.createProgram()!;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);

    const frame = extents();
    const points = new Float32Array(COLUMNS * 2);
    const vertices = new Float32Array(COLUMNS * (ROWS + 1) * 2);
    // Coordonnées de texture : le maillage posé sur la pose dessinée.
    stretch(SOURCE, points, vertices);
    const uv = new Float32Array(vertices.length);
    for (let v = 0; v < vertices.length; v += 2) {
        uv[v] = vertices[v] / FW;
        uv[v + 1] = vertices[v + 1] / FH;
    }
    // Repères dans le dessin à plat. Les doigts se replient vers le ventre,
    // les épaules restent solidaires de la colonne, même dans une boucle.
    const claws: { v: number; joint: number; weight: number }[] = [];
    for (let v = 0; v < vertices.length; v += 2) {
        const x = vertices[v];
        if (!((x > 190 && x < 272) || (x > 508 && x < 596))) continue;
        const joint = Math.floor(v / 2 / (ROWS + 1));
        const distance = vertices[v + 1] - points[2 * joint + 1];
        if (distance > 14) claws.push({ v, joint, weight: Math.min(1, (distance - 14) / 30) });
    }
    const indices = new Uint16Array((COLUMNS - 1) * ROWS * 6);
    let n = 0;
    for (let c = 0; c < COLUMNS - 1; c++) {
        for (let r = 0; r < ROWS; r++) {
            const a = c * (ROWS + 1) + r;
            const b = a + ROWS + 1;
            indices.set([a, b, a + 1, a + 1, b, b + 1], n);
            n += 6;
        }
    }
    const attribute = (name: string, data: Float32Array, usage: number) => {
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, usage);
        const location = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 0, 0);
        return buffer;
    };
    attribute('a_uv', uv, gl.STATIC_DRAW);
    const positions = attribute('a_position', vertices, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const frameLocation = gl.getUniformLocation(program, 'u_frame');
    gl.uniform4f(frameLocation, frame.left, frame.top, frame.width, frame.height);
    const inkLocation = gl.getUniformLocation(program, 'u_ink');
    const revealLocation = gl.getUniformLocation(program, 'u_reveal');
    const vanishLocation = gl.getUniformLocation(program, 'u_vanish');
    gl.uniform2f(gl.getUniformLocation(program, 'u_size'), FW, FH);

    // Là où le corps se replie sur lui-même, on garde l'encre la plus dense au lieu de l'additionner.
    gl.enable(gl.BLEND);
    const minmax = gl.getExtension('EXT_blend_minmax');
    if (minmax) {
        gl.blendEquation(minmax.MAX_EXT);
        gl.blendFunc(gl.ONE, gl.ONE);
    } else {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }

    const timeline = keys();
    const flight = timeline[timeline.length - 1].time;
    const angles = new Float32Array(SEGMENTS);
    const head = Math.round(HEAD * SEGMENTS);

    const draw = (elapsed: number, ink: [number, number, number], reveal: number, vanish: number, stir = 0, grip = 0) => {
        if (elapsed >= flight) {
            wave((elapsed - flight) / PERIOD, angles);
        } else {
            let index = 0;
            while (index < timeline.length - 2 && timeline[index + 1].time <= elapsed) index++;
            const from = timeline[index];
            const to = timeline[index + 1];
            const span = to.time - from.time;
            const t = Math.min(1, Math.max(0, (elapsed - from.time) / span));
            const h00 = 2 * t * t * t - 3 * t * t + 1;
            const h10 = t * t * t - 2 * t * t + t;
            const h01 = -2 * t * t * t + 3 * t * t;
            const h11 = t * t * t - t * t;
            for (let i = 0; i < SEGMENTS; i++) {
                angles[i] = h00 * from.angles[i] + h10 * span * from.slope[i] + h01 * to.angles[i] + h11 * span * to.slope[i];
            }
        }
        // Au réveil du gardien, le museau se relève, puis le reste du cou suit le geste.
        if (stir !== 0) {
            for (let i = head; i < SEGMENTS * .22; i++) {
                const t = (i - head) / (SEGMENTS * .22 - head);
                angles[i] += .28 * stir * (1 - t) ** 2;
            }
        }
        // La tête tourne d'un bloc avec le cou : elle garde la forme de la pose dessinée.
        const turn = angles[head] - SOURCE[head];
        for (let i = 0; i < head; i++) angles[i] = SOURCE[i] + turn;

        stretch(angles, points, vertices);
        if (grip) {
            for (const { v, joint, weight } of claws) {
                const angle = angles[joint - BEFORE];
                const curl = grip * weight;
                vertices[v] += curl * (5 * Math.cos(angle) + 7 * Math.sin(angle));
                vertices[v + 1] += curl * (5 * Math.sin(angle) - 7 * Math.cos(angle));
            }
        }
        paint(ink, reveal, vanish);
    };
    const paint = (ink: [number, number, number], reveal: number, vanish: number) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, positions);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices);
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform3f(inkLocation, ink[0], ink[1], ink[2]);
        gl.uniform1f(revealLocation, reveal);
        gl.uniform1f(vanishLocation, vanish);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    };
    const bend = (free: ArrayLike<number>, steps: ArrayLike<number>, ink: [number, number, number], box: [number, number, number, number], reveal: number, vanish: number, roll = 1) => {
        for (let i = 0; i < SEGMENTS; i++) angles[i] = free[i];
        const turn = angles[head] - SOURCE[head];
        for (let i = 0; i < head; i++) angles[i] = SOURCE[i] + turn;
        stretch(angles, points, vertices, steps, roll);
        gl.uniform4f(frameLocation, box[0], box[1], box[2], box[3]);
        paint(ink, reveal, vanish);
    };
    return { draw, bend, frame, spine: points.subarray(2 * BEFORE, 2 * (BEFORE + SEGMENTS + 1)) };
}
