/**
 * Ambiance sonore du site : allumée par défaut (choix de Kim), le visiteur la coupe avec le sceau 音 de la barre.
 * Les navigateurs interdisent le son avant un geste : la musique démarre au premier clic, toucher ou touche.
 * « lofi » : la piste lo-fi de Kim (Stable Audio, licence commerciale de l'offre gratuite), en boucle après
 * son intro, avec la nature très bas dessous (oiseaux et ruisseau le jour, grillons la nuit).
 * Rien n'est chargé tant que le son reste coupé ; tout se tait quand l'onglet passe en arrière-plan.
 * Les jeux et le décor appellent sfx(...) : sans effet quand le son est coupé.
 */
import { bambooKnock, bell, clink, gardenReverb, gong, koto, noiseBuffer, rustle, shakuhachi, taiko, whoosh } from './synth';

export type SoundMode = 'off' | 'lofi';
const MODES: SoundMode[] = ['off', 'lofi'];
const STORAGE_KEY = 'ambiance-son';

const NATURE = {
    day: [['vent-bambou', 0.55], ['ruisseau', 0.32], ['oiseaux', 0.4]],
    night: [['grillons', 0.45], ['vent-nuit', 0.35]],
} as const;
/** La piste lo-fi : l'intro ne joue qu'une fois, puis 96 s calées sur la mesure tournent en boucle. */
const LOFI = { file: 'lofi', loopStart: 10.71, loopEnd: 106.71 };

// Gamme hirajoshi sur ré : les notes de koto des perles du dragon.
const KOTO_DAY = [50, 55, 57, 58, 62, 63, 67, 69, 70, 74];

type Layer = { source: AudioBufferSourceNode; gain: GainNode };

let mode: SoundMode = 'lofi';
let loaded = false;
const listeners = new Set<() => void>();

let ctx: AudioContext | null = null;
let master: GainNode, natureBus: GainNode, sfxBus: GainNode, reverb: ConvolverNode;
const buffers = new Map<string, Promise<AudioBuffer | null>>();
let natureLayers: Layer[] = [];
let natureVersion = 0;
let natureKind: 'day' | 'night' | null = null;
let lofiLayer: Layer | null = null;
let armed = false;

const isNight = () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

function readStored(): SoundMode {
    try {
        const value = localStorage.getItem(STORAGE_KEY);
        // Musique par défaut ; seul un « off » choisi par le visiteur la coupe (l'ancien « zen » vaut lo-fi).
        return value === 'off' ? 'off' : 'lofi';
    } catch { return 'lofi'; }
}

function emit() { listeners.forEach(listener => listener()); }

export function subscribeSound(listener: () => void) {
    if (!loaded && typeof window !== 'undefined') {
        loaded = true;
        mode = readStored();
        // Choix retenu d'une visite à l'autre. On tente la musique dès l'arrivée ; si le navigateur la bloque
        // (pas de geste), elle part au premier clic, toucher ou touche.
        if (mode !== 'off') {
            armFirstGesture();
            tryAutoplay();
        }
    }
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}
export const getSoundMode = () => mode;
export const getServerSoundMode = (): SoundMode => 'lofi';

/** Allume ou coupe la musique. À appeler depuis un clic (geste requis). */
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

const GESTURES = ['pointerdown', 'mousedown', 'touchend', 'click', 'keydown'] as const;
/**
 * Attend un geste qui autorise le son. Tous les gestes ne comptent pas partout (Safari ignore pointerdown) :
 * on réessaie à chaque geste jusqu'à ce que le contexte audio tourne vraiment, puis on se retire.
 */
function armFirstGesture() {
    if (armed) return;
    armed = true;
    const go = (event: Event) => {
        if (event.target instanceof Element && event.target.closest('.ink-sound-toggle')) return;
        if (mode === 'off') { disarm(); return; }
        start();
        if (ctx?.state === 'running') disarm();
        else ctx?.resume().then(() => { if (ctx?.state === 'running') disarm(); }).catch(() => {});
    };
    const disarm = () => {
        GESTURES.forEach(name => window.removeEventListener(name, go, true));
        armed = false;
    };
    GESTURES.forEach(name => window.addEventListener(name, go, true));
}

/**
 * Lecture dès l'arrivée, quand le navigateur l'autorise (Chrome pour un habitué du site, Safari ou Firefox réglés
 * pour). Rien n'est téléchargé tant que le contexte audio n'a pas réellement démarré.
 */
function tryAutoplay() {
    const audio = ensureContext();
    if (!audio) return;
    audio.resume().catch(() => {});
    window.setTimeout(() => {
        if (mode !== 'off' && audio.state === 'running') start();
    }, 250);
}

function ensureContext() {
    if (ctx) return ctx;
    const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return null;
    ctx = new Context();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    natureBus = ctx.createGain();
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.9;
    reverb = gardenReverb(ctx);
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    reverb.connect(wet);
    wet.connect(master);
    for (const bus of [natureBus, sfxBus]) bus.connect(master);
    sfxBus.connect(reverb);
    noiseBuffer(ctx);
    document.addEventListener('visibilitychange', () => {
        if (!ctx) return;
        if (document.hidden) ctx.suspend().catch(() => {});
        else if (mode !== 'off') ctx.resume().catch(() => {});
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
    fade(master.gain, 0.16, 1.5); // -50 % à la demande de Kim (0.32 avant)
    updateNature();
    startLofi();
}

function silence() {
    natureVersion++;
    natureKind = null;
    fade(master.gain, 0, 0.12);
    window.setTimeout(() => {
        if (mode !== 'off' || !ctx) return;
        stopLofi();
        stopNature();
        ctx.suspend().catch(() => {});
    }, 160);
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

function updateNature() {
    const kind = isNight() ? 'night' : 'day';
    // En lo-fi, la nature reste un souffle lointain sous la musique.
    fade(natureBus.gain, 0.35, 2);
    if (kind === natureKind) return;
    natureKind = kind;
    stopNature();
    // Un changement de thème pendant le décodage ne doit pas empiler deux paysages sonores.
    const version = ++natureVersion;
    for (const [name, level] of NATURE[kind]) {
        load(name).then(buffer => {
            if (!buffer || version !== natureVersion || mode === 'off') return;
            natureLayers.push(playLoop(buffer, natureBus, level, 4));
        });
    }
}

function stopNature() {
    natureLayers.forEach(layer => stopLayer(layer, mode === 'off' ? 0 : 2.5));
    natureLayers = [];
    if (mode === 'off') natureKind = null;
}

async function startLofi() {
    if (lofiLayer) return;
    const buffer = await load(LOFI.file);
    if (!buffer || mode !== 'lofi' || lofiLayer) return;
    // Pas de réverbération de jardin sur la piste : elle est déjà mixée.
    lofiLayer = playLoop(buffer, master, 0.9, 2.5, { start: LOFI.loopStart, end: LOFI.loopEnd });
}

function stopLofi() {
    if (!lofiLayer) return;
    stopLayer(lofiLayer, 0);
    lofiLayer = null;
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
