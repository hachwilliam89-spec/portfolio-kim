/**
 * Ambiance sonore du site : coupée par défaut, activée par le sceau 音 de la barre de navigation.
 * - « zen » : nature selon l'heure (vent dans les bambous, ruisseau, oiseaux le jour ; grillons et vent la nuit),
 *   koto génératif (jamais deux fois la même phrase), touches rares de shamisen et de shakuhachi, shishi-odoshi.
 * - « lofi » : la piste lo-fi de Kim (Stable Audio, licence commerciale de l'offre gratuite), en boucle après
 *   son intro, avec la nature très bas dessous.
 * Rien n'est chargé tant que le son reste coupé ; tout se tait quand l'onglet passe en arrière-plan.
 * Les jeux et le décor appellent sfx(...) : sans effet quand le son est coupé.
 */
import { bambooKnock, bell, clink, gardenReverb, gong, koto, noiseBuffer, rustle, shakuhachi, shamisen, taiko, whoosh } from './synth';

export type SoundMode = 'off' | 'zen' | 'lofi';
const MODES: SoundMode[] = ['off', 'zen', 'lofi'];
const STORAGE_KEY = 'ambiance-son';

const NATURE = {
    day: [['vent-bambou', 0.55], ['ruisseau', 0.32], ['oiseaux', 0.4]],
    night: [['grillons', 0.45], ['vent-nuit', 0.35]],
} as const;
/** La piste lo-fi : l'intro ne joue qu'une fois, puis 96 s calées sur la mesure tournent en boucle. */
const LOFI = { file: 'lofi', loopStart: 10.71, loopEnd: 106.71 };

// Gammes : hirajoshi sur ré pour le koto, miyako-bushi sur mi pour le shamisen, ro-tsu-re-chi-ri pour le shakuhachi.
const KOTO_DAY = [50, 55, 57, 58, 62, 63, 67, 69, 70, 74];
const KOTO_NIGHT = KOTO_DAY.slice(0, 7);
const SHAMISEN = [52, 53, 57, 59, 60, 64, 65, 69];
const SHAKUHACHI = [62, 65, 67, 69, 72, 74];

type Layer = { source: AudioBufferSourceNode; gain: GainNode };

let mode: SoundMode = 'off';
let loaded = false;
const listeners = new Set<() => void>();

let ctx: AudioContext | null = null;
let master: GainNode, musicBus: GainNode, natureBus: GainNode, sfxBus: GainNode, reverb: ConvolverNode;
const buffers = new Map<string, Promise<AudioBuffer | null>>();
let natureLayers: Layer[] = [];
let natureKind: 'day' | 'night' | null = null;
let lofiLayer: Layer | null = null;
let zenTimer = 0;
let trickle: { source: AudioBufferSourceNode; band: BiquadFilterNode; gain: GainNode } | null = null;
let armed = false;

const isNight = () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

function readStored(): SoundMode {
    try {
        const value = localStorage.getItem(STORAGE_KEY);
        return MODES.includes(value as SoundMode) ? value as SoundMode : 'off';
    } catch { return 'off'; }
}

function emit() { listeners.forEach(listener => listener()); }

export function subscribeSound(listener: () => void) {
    if (!loaded && typeof window !== 'undefined') {
        loaded = true;
        mode = readStored();
        // Choix retenu d'une visite à l'autre ; les navigateurs exigent un geste avant tout son.
        if (mode !== 'off') armFirstGesture();
    }
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}
export const getSoundMode = () => mode;
export const getServerSoundMode = (): SoundMode => 'off';

/** Passe au mode suivant : coupé → zen → lo-fi → coupé. À appeler depuis un clic (geste requis). */
export function cycleSoundMode() {
    setSoundMode(MODES[(MODES.indexOf(mode) + 1) % MODES.length]);
}

export function setSoundMode(next: SoundMode) {
    mode = next;
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* stockage indisponible : le choix vaut pour la visite */ }
    emit();
    if (next === 'off') { if (ctx) silence(); return; }
    start();
}

function armFirstGesture() {
    if (armed) return;
    armed = true;
    const go = () => {
        window.removeEventListener('pointerdown', go, true);
        window.removeEventListener('keydown', go, true);
        armed = false;
        if (mode !== 'off') start();
    };
    window.addEventListener('pointerdown', go, true);
    window.addEventListener('keydown', go, true);
}

function ensureContext() {
    if (ctx) return ctx;
    const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return null;
    ctx = new Context();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    musicBus = ctx.createGain();
    natureBus = ctx.createGain();
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.9;
    reverb = gardenReverb(ctx);
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    reverb.connect(wet);
    wet.connect(master);
    for (const bus of [musicBus, natureBus, sfxBus]) bus.connect(master);
    musicBus.connect(reverb);
    sfxBus.connect(reverb);
    noiseBuffer(ctx);
    document.addEventListener('visibilitychange', () => {
        if (!ctx) return;
        if (document.hidden) ctx.suspend();
        else if (mode !== 'off') ctx.resume();
    });
    // Le jour et la nuit changent la nature qu'on entend.
    new MutationObserver(() => { if (mode !== 'off') updateNature(); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return ctx;
}

function load(name: string) {
    let pending = buffers.get(name);
    if (!pending) {
        pending = fetch(`/sound/${name}.mp3`)
            .then(response => response.ok ? response.arrayBuffer() : Promise.reject(new Error(String(response.status))))
            .then(data => new Promise<AudioBuffer>((resolve, reject) => ctx!.decodeAudioData(data, resolve, reject)))
            .catch(() => { buffers.delete(name); return null; });
        buffers.set(name, pending);
    }
    return pending;
}

function fade(param: AudioParam, to: number, seconds: number) {
    const now = ctx!.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(to, now + seconds);
}

function start() {
    const audio = ensureContext();
    if (!audio) return;
    if (audio.state !== 'running') audio.resume().catch(() => {});
    fade(master.gain, 0.32, 1.5);
    updateNature();
    if (mode === 'zen') {
        stopLofi();
        fade(musicBus.gain, 1, 2);
        startZen();
    } else if (mode === 'lofi') {
        stopZen();
        startLofi();
    }
}

function silence() {
    fade(master.gain, 0, 1.2);
    window.setTimeout(() => {
        if (mode !== 'off' || !ctx) return;
        stopZen();
        stopLofi();
        stopNature();
        ctx.suspend();
    }, 1300);
}

function playLoop(buffer: AudioBuffer, bus: AudioNode, level: number, fadeIn: number, loop?: { start: number; end: number }) {
    const audio = ctx!;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    // Sans points de boucle, on rogne quelques millisecondes à chaque bout : certains décodeurs MP3 (Safari)
    // y laissent un blanc qui claquerait à chaque tour ; sur du vent ou de l'eau, le saut ne s'entend pas.
    source.loopStart = loop ? loop.start : 0.06;
    source.loopEnd = loop ? loop.end : buffer.duration - 0.06;
    const gain = audio.createGain();
    gain.gain.value = 0;
    source.connect(gain);
    gain.connect(bus);
    // Les boucles de nature démarrent à un endroit au hasard : jamais deux fois le même départ.
    source.start(audio.currentTime + 0.05, loop ? 0 : Math.random() * buffer.duration);
    fade(gain.gain, level, fadeIn);
    return { source, gain };
}

function stopLayer(layer: Layer, seconds = 2) {
    fade(layer.gain.gain, 0, seconds);
    layer.source.stop(ctx!.currentTime + seconds + 0.1);
}

async function updateNature() {
    const kind = isNight() ? 'night' : 'day';
    // En lo-fi, la nature reste un souffle lointain sous la musique.
    fade(natureBus.gain, mode === 'lofi' ? 0.35 : 1, 2);
    if (kind === natureKind) return;
    natureKind = kind;
    stopNature();
    const layers = await Promise.all(NATURE[kind].map(async ([name, level]) => {
        const buffer = await load(name);
        return buffer && natureKind === kind && mode !== 'off' ? playLoop(buffer, natureBus, level, 4) : null;
    }));
    natureLayers.push(...layers.filter((layer): layer is Layer => layer !== null));
}

function stopNature() {
    natureLayers.forEach(layer => stopLayer(layer, 2.5));
    natureLayers = [];
    if (mode === 'off') natureKind = null;
}

async function startLofi() {
    fade(musicBus.gain, 1, 0.5);
    if (lofiLayer) return;
    const buffer = await load(LOFI.file);
    if (!buffer || mode !== 'lofi' || lofiLayer) return;
    // Pas de réverbération de jardin sur la piste : elle est déjà mixée.
    lofiLayer = playLoop(buffer, master, 0.9, 2.5, { start: LOFI.loopStart, end: LOFI.loopEnd });
}

function stopLofi() {
    if (!lofiLayer) return;
    stopLayer(lofiLayer, 2);
    lofiLayer = null;
}

/* ---------- Musique zen générative ---------- */

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

let nextKoto = 0, nextShamisen = 0, nextShakuhachi = 0, nextKnock = 0, lastKnock = 0;

function startZen() {
    if (zenTimer) return;
    const now = ctx!.currentTime;
    nextKoto = now + 1.5;
    nextShamisen = now + 35 + Math.random() * 30;
    nextShakuhachi = now + 20 + Math.random() * 25;
    nextKnock = now + 8 + Math.random() * 8;
    lastKnock = now;
    startTrickle();
    zenTimer = window.setInterval(scheduleZen, 250);
}

function stopZen() {
    if (!zenTimer) return;
    window.clearInterval(zenTimer);
    zenTimer = 0;
    if (trickle) {
        fade(trickle.gain.gain, 0, 1.5);
        trickle.source.stop(ctx!.currentTime + 1.6);
        trickle = null;
    }
}

/** Filet d'eau qui remplit le bambou : sa résonance monte à mesure que le tube se remplit. */
function startTrickle() {
    const audio = ctx!;
    const source = audio.createBufferSource();
    source.buffer = noiseBuffer(audio);
    source.loop = true;
    const band = audio.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 8;
    band.frequency.value = 380;
    const gain = audio.createGain();
    gain.gain.value = 0;
    source.connect(band);
    band.connect(gain);
    gain.connect(natureBus);
    source.start();
    fade(gain.gain, 0.05, 3);
    trickle = { source, band, gain };
}

function scheduleZen() {
    const audio = ctx;
    if (!audio || mode !== 'zen' || audio.state !== 'running') return;
    const horizon = audio.currentTime + 0.6;
    const night = isNight();
    const scale = night ? KOTO_NIGHT : KOTO_DAY;
    while (nextKoto < horizon) {
        const index = Math.floor(Math.random() * scale.length);
        koto(audio, musicBus, scale[index], nextKoto, night ? 0.13 : 0.16, Math.random() < 0.2);
        // Une note qui répond, parfois ; et de temps en temps la corde grave à vide.
        if (Math.random() < 0.35) {
            const answer = scale[Math.max(0, Math.min(scale.length - 1, index + pick([-2, -1, 1, 2])))];
            koto(audio, musicBus, answer, nextKoto + 0.25 + Math.random() * 0.35, 0.1);
        }
        if (Math.random() < 0.12) koto(audio, musicBus, 38, nextKoto, 0.1);
        nextKoto += night ? 2.8 + Math.random() * 4 : 1.8 + Math.random() * 3.2;
        // De longs silences (ma) entre les phrases.
        if (Math.random() < 0.15) nextKoto += 5 + Math.random() * 6;
    }
    if (nextShamisen < horizon) {
        let at = nextShamisen;
        const start = 2 + Math.floor(Math.random() * 4);
        [0, -1, -2, -1, 0].slice(0, 3 + Math.floor(Math.random() * 3)).forEach(step => {
            shamisen(audio, musicBus, SHAMISEN[start + step] ?? SHAMISEN[start], at, 0.11);
            at += 0.42 * pick([1, 1, 0.5, 1.5]);
        });
        nextShamisen += 50 + Math.random() * 40;
        nextKoto = Math.max(nextKoto, at + 1.5);
    }
    if (nextShakuhachi < horizon) {
        let at = nextShakuhachi;
        const start = 1 + Math.floor(Math.random() * 4);
        [[0, 3], [1, 1.4], [0, 1.2], [-1, 3.8]].slice(0, 2 + Math.floor(Math.random() * 3)).forEach(([step, length]) => {
            shakuhachi(audio, musicBus, SHAKUHACHI[Math.max(0, start + step)], at, length + 0.4, 0.09);
            at += length;
        });
        // Plus présent à la tombée de la nuit.
        nextShakuhachi += (night ? 40 : 65) + Math.random() * 35;
        nextKoto = Math.max(nextKoto, at + 1);
    }
    if (trickle) {
        const fill = Math.min(1, (audio.currentTime - lastKnock) / Math.max(1, nextKnock - lastKnock));
        trickle.band.frequency.setTargetAtTime(380 + 570 * fill ** 0.7, audio.currentTime, 0.2);
    }
    if (nextKnock < horizon) {
        rustle(audio, natureBus, nextKnock - 0.3, 0.05, 0.3, 1400);
        bambooKnock(audio, natureBus, nextKnock, 0.22);
        bambooKnock(audio, natureBus, nextKnock + 0.25, 0.06);
        lastKnock = nextKnock + 0.4;
        nextKnock += 18 + Math.random() * 10;
    }
}

/* ---------- Petits bruits du décor et des jeux ---------- */

export type Sfx =
    | 'leaves' | 'wings' | 'crane' | 'bell' | 'found' | 'miss' | 'clink' | 'gong' | 'wood'
    | 'step' | 'turn' | 'pearl' | 'golden' | 'hit' | 'victory' | 'lose';

/** Un petit bruit ; silencieux si le son est coupé. `level` 0 à 1 module certains sons (ex. hauteur d'une perle). */
export function sfx(name: Sfx, level = 0) {
    if (mode === 'off' || !ctx || ctx.state !== 'running') return;
    const audio = ctx, at = audio.currentTime + 0.01, out = sfxBus;
    switch (name) {
        case 'leaves': rustle(audio, out, at, 0.14, 0.45); break;
        case 'wings': rustle(audio, out, at, 0.1, 0.7, 900); break;
        case 'crane': shakuhachi(audio, out, 74, at, 1.4, 0.1); shakuhachi(audio, out, 77, at + 1.1, 1.8, 0.08); break;
        case 'bell': bell(audio, out, at); break;
        case 'found': taiko(audio, out, at, 0.45, 140); break;
        case 'miss': bambooKnock(audio, out, at, 0.12, 420); break;
        case 'clink': clink(audio, out, at); break;
        case 'gong': gong(audio, out, at); break;
        case 'wood': bambooKnock(audio, out, at, 0.16, 980); break;
        case 'step': taiko(audio, out, at, 0.22 + level * 0.2, 95 + level * 40); break;
        case 'turn': taiko(audio, out, at, 0.5, 80); bambooKnock(audio, out, at + 0.02, 0.2, 760); break;
        case 'pearl': koto(audio, out, KOTO_DAY[Math.min(KOTO_DAY.length - 1, Math.round(level * (KOTO_DAY.length - 1)))] + 12, at, 0.14); break;
        case 'golden': [74, 79, 81, 86].forEach((note, i) => koto(audio, out, note, at + i * 0.07, 0.12)); bell(audio, out, at + 0.3, 0.08, 1760); break;
        case 'hit': whoosh(audio, out, at); break;
        case 'victory': gong(audio, out, at, 0.16, 220); shakuhachi(audio, out, 69, at + 0.4, 1.2, 0.09); shakuhachi(audio, out, 74, at + 1.5, 2.2, 0.09); break;
        case 'lose': gong(audio, out, at, 0.14, 120); break;
    }
}
