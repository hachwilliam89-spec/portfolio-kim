import DRAGON from './dragon-spine';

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

/** Le déploiement (en ms depuis le clic) : il reste un instant roulé en S, puis se déroule du cou vers la queue. */
const HOLD = 450;
const DEPLOY_TIME = 3000;
/** Du dernier temps du déploiement à la première pose du vol, puis une onde complète du corps par PERIOD. */
const BRIDGE = 300;
const PERIOD = 1900;
/** La tête (jusqu'à ce point du corps) ne se plie pas : elle tourne d'un bloc avec le cou. */
const HEAD = 0.08;
/** Segments ajoutés au-delà du museau et du bout de la colonne (la touffe de la queue dépasse le squelette). */
const BEFORE = 1;
const AFTER = 9;
/** Le maillage : de part et d'autre de la colonne, assez pour la crinière, les pattes et la touffe. */
const REACH = 92;
const ROWS = 10;
const COLUMNS = BEFORE + SEGMENTS + 1 + AFTER;

/** La durée du déploiement, pour la trajectoire. */
export const UNFOLD = DEPLOY_TIME;

/** Les clés du mouvement : quelle pose à quel instant. */
function keys(duration: number) {
    const out: { time: number; pose: number }[] = [{ time: 0, pose: 0 }];
    DEPLOY.forEach((_, pose) => {
        const t = pose / (DEPLOY.length - 1);
        out.push({ time: HOLD + (DEPLOY_TIME - HOLD) * (0.6 * t * t * (3 - 2 * t) + 0.4 * t), pose });
    });
    const loop = ANGLES.length - DEPLOY.length;
    for (let index = 0, time = DEPLOY_TIME + BRIDGE; time < duration + PERIOD; index++, time += PERIOD / loop) {
        out.push({ time, pose: DEPLOY.length + (index % loop) });
    }
    return out;
}

/** La colonne, en points (x, y) : un segment avant le museau, le corps, puis le prolongement de la queue. */
function trace(angles: ArrayLike<number>, points: Float32Array) {
    const at = (i: number) => angles[Math.min(SEGMENTS - 1, Math.max(0, i))];
    let x = AX - Math.cos(at(0)) * STEP * BEFORE;
    let y = AY - Math.sin(at(0)) * STEP * BEFORE;
    for (let c = 0; c < COLUMNS; c++) {
        points[c * 2] = x;
        points[c * 2 + 1] = y;
        const angle = at(c - BEFORE);
        x += Math.cos(angle) * STEP;
        y += Math.sin(angle) * STEP;
    }
}

/** Les sommets du maillage : chaque point de la colonne, étiré le long de la normale du corps à cet endroit. */
function stretch(angles: ArrayLike<number>, points: Float32Array, out: Float32Array) {
    trace(angles, points);
    const at = (i: number) => angles[Math.min(SEGMENTS - 1, Math.max(0, i))];
    for (let c = 0; c < COLUMNS; c++) {
        const angle = (at(c - BEFORE - 1) + at(c - BEFORE)) / 2;
        const nx = -Math.sin(angle);
        const ny = Math.cos(angle);
        for (let r = 0; r <= ROWS; r++) {
            const d = (r / ROWS * 2 - 1) * REACH;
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
const FRAGMENT = `
precision mediump float;
uniform sampler2D u_art;
uniform vec3 u_ink;
varying vec2 v_uv;
void main() {
    float alpha = texture2D(u_art, v_uv).a;
    gl_FragColor = vec4(u_ink * alpha, alpha);
}`;

export type DragonBody = {
    /** Dessine le corps à cet instant (ms depuis le clic), à l'encre donnée (r, g, b de 0 à 1). */
    draw: (elapsed: number, ink: [number, number, number]) => void;
    /** Le cadre du maillage, à donner à la taille du canvas. */
    frame: ReturnType<typeof extents>;
};

/** Prépare le maillage et le dessin dans le canvas WebGL ; null si le navigateur ne sait pas le faire. */
export function body(gl: WebGLRenderingContext, art: HTMLImageElement, duration: number): DragonBody | null {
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
    gl.uniform4f(gl.getUniformLocation(program, 'u_frame'), frame.left, frame.top, frame.width, frame.height);
    const inkLocation = gl.getUniformLocation(program, 'u_ink');

    // Là où le corps se replie sur lui-même, on garde l'encre la plus dense au lieu de l'additionner.
    gl.enable(gl.BLEND);
    const minmax = gl.getExtension('EXT_blend_minmax');
    if (minmax) {
        gl.blendEquation(minmax.MAX_EXT);
        gl.blendFunc(gl.ONE, gl.ONE);
    } else {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }

    const timeline = keys(duration);
    // Pente de chaque angle à chaque clé (Catmull-Rom selon le temps) : le corps ne s'arrête jamais net.
    const slopes = timeline.map((key, index) => {
        if (index === 0 || index === timeline.length - 1) return ANGLES[key.pose].map(() => 0);
        const before = ANGLES[timeline[index - 1].pose];
        const after = ANGLES[timeline[index + 1].pose];
        const span = timeline[index + 1].time - timeline[index - 1].time;
        return ANGLES[key.pose].map((_, i) => (after[i] - before[i]) / span);
    });
    const angles = new Float32Array(SEGMENTS);
    const head = Math.round(HEAD * SEGMENTS);

    const draw = (elapsed: number, ink: [number, number, number]) => {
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
        const a = ANGLES[from.pose];
        const b = ANGLES[to.pose];
        const ma = slopes[index];
        const mb = slopes[index + 1];
        for (let i = 0; i < SEGMENTS; i++) angles[i] = h00 * a[i] + h10 * span * ma[i] + h01 * b[i] + h11 * span * mb[i];
        // La tête tourne d'un bloc avec le cou : elle garde la forme de la pose dessinée.
        const turn = angles[head] - SOURCE[head];
        for (let i = 0; i < head; i++) angles[i] = SOURCE[i] + turn;

        stretch(angles, points, vertices);
        gl.bindBuffer(gl.ARRAY_BUFFER, positions);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices);
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform3f(inkLocation, ink[0], ink[1], ink[2]);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    };
    return { draw, frame };
}
