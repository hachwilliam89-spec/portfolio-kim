/**
 * Ambiance sonore du site : allumée par défaut (choix de Kim), le visiteur la coupe avec le sceau 音 de la barre.
 * Les navigateurs interdisent le son avant un geste : la musique démarre au premier clic, toucher ou touche.
 * Un seul sceau pour le jardin, le sanctuaire de Sumi et le vol du dragon. Chaque lieu garde son thème,
 * avec la nature très bas dessous (oiseaux et ruisseau le jour, grillons la nuit).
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
// Repères en secondes. Tanuki San tourne sur 32 mesures à 105 BPM, Dragon Snake sur 72 à 110 BPM.
const MUSIC = {
    forest: { file: 'night-forest', offset: 0, start: 0, end: 88.25, level: .64 },
    duel: { file: 'night-duel', offset: 0, start: 0, end: 58.35, level: .64 },
    garden: { file: 'lofi', offset: 0, start: 10.71, end: 106.71, level: .9 },
    sumi: { file: 'tanuki-san', offset: 0, start: 4 * 240 / 105, end: 36 * 240 / 105, level: .56 },
    dragon: { file: 'dragon-snake', offset: 15.3, start: 8 * 240 / 110, end: 80 * 240 / 110, level: .6 },
};
type Scene = keyof typeof MUSIC;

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
let scene: Scene = 'garden';
let music: (Layer & { scene: Scene; origin: number }) | null = null;
let dragonPaused = false;
let musicEnabled = false;
let sumiPosition = 0;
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

// On replie la réverbération finale sur le début une seule fois au décodage.
// Les fichiers du portfolio restent intacts.
function joinTail(buffer: AudioBuffer, end: number) {
    const cut = Math.round(end * buffer.sampleRate);
    const length = buffer.length - cut;
    if (length <= 0 || length >= cut) return;
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
        const samples = buffer.getChannelData(channel);
        for (let i = 0; i < length; i++) {
            samples[i] = samples[i] * Math.min(1, i / 128) + samples[cut+i] * (1-i/length);
        }
    }
}

function load(name: string) {
    let pending = buffers.get(name);
    if (!pending) {
        pending = fetch(`/sound/${name}.mp3`)
            .then(response => response.ok ? response.arrayBuffer() : Promise.reject(new Error(String(response.status))))
            .then(data => new Promise<AudioBuffer>((resolve, reject) => ctx!.decodeAudioData(data, resolve, reject)))
            .then(buffer => {
                if (name === MUSIC.forest.file) joinTail(buffer, MUSIC.forest.end);
                if (name === MUSIC.duel.file) joinTail(buffer, MUSIC.duel.end);
                return buffer;
            })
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
    musicEnabled = true;
    syncMusic();
}

function silence() {
    musicEnabled = false;
    natureVersion++;
    natureKind = null;
    fade(master.gain, 0, 0.12);
    window.setTimeout(() => {
        if (mode !== 'off' || !ctx) return;
        stopMusic(0);
        stopNature();
        ctx.suspend().catch(() => {});
    }, 160);
}

function playLoop(buffer: AudioBuffer, bus: AudioNode, level: number, fadeIn: number, loop?: { start: number; end: number; offset: number }) {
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
    source.start(audio.currentTime + 0.05, loop ? loop.offset : Math.random() * buffer.duration);
    fade(gain.gain, level, fadeIn);
    return { source, gain };
}

function stopLayer(layer: Layer, seconds = 2) {
    fade(layer.gain.gain, 0, seconds);
    layer.source.stop(ctx!.currentTime + seconds + 0.1);
}

function updateNature() {
    const kind = isNight() || scene === 'forest' || scene === 'duel' ? 'night' : 'day';
    // En lo-fi, la nature reste un souffle lointain sous la musique.
    fade(natureBus.gain, scene === 'dragon' ? .06 : .35, 1.2);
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

/** Le choix du défi ne coupe pas la musique du sanctuaire. Seul le vol change de piste. */
export function setMusicScene(next: Scene) {
    if (scene === next) return;
    scene = next;
    if (next === 'garden') sumiPosition = 0;
    if (next !== 'dragon') dragonPaused = false;
    if (!musicEnabled) return;
    updateNature();
    syncMusic();
}

function stopMusic(seconds: number) {
    if (!music || !ctx) return;
    if (music.scene === 'sumi' && scene !== 'garden') {
        const { start, end } = MUSIC.sumi;
        const t = Math.max(0, ctx.currentTime - music.origin + seconds);
        sumiPosition = t < end ? t : start + (t - start) % (end - start);
    }
    // Libérer les longues pistes décodées après le fondu. Le navigateur garde le MP3 en cache.
    const previous = music.scene;
    window.setTimeout(() => {
        if (scene !== previous || !musicEnabled) buffers.delete(MUSIC[previous].file);
    }, 15_000);
    stopLayer(music, seconds);
    music = null;
}

async function syncMusic() {
    const target = scene;
    if (!musicEnabled || music?.scene === target) return;
    const track = MUSIC[target];
    const pending = load(track.file);
    const buffer = await pending;
    if ((target !== scene || !musicEnabled) && buffers.get(track.file) === pending) buffers.delete(track.file);
    // Le visiteur a pu quitter le jeu ou couper le son pendant le téléchargement.
    if (!ctx || !musicEnabled || scene !== target || music?.scene === target) return;
    if (!buffer) return;
    stopMusic(1);
    const offset = target === 'sumi' ? sumiPosition : track.offset;
    const level = target === 'dragon' && dragonPaused ? .12 : track.level;
    const layer = playLoop(buffer, master, level, target === 'garden' ? 2 : .85, { ...track, offset });
    music = { ...layer, scene: target, origin: ctx.currentTime + .05 - offset };
}

export function pauseDragonMusic(paused: boolean) {
    dragonPaused = paused;
    if (music?.scene === 'dragon') fade(music.gain.gain, paused ? .12 : MUSIC.dragon.level, .32);
}

/** À la victoire, laisser résonner la dernière note, hors de la boucle du vol. */
export function finishDragonMusic() {
    if (!ctx || !musicEnabled || music?.scene !== 'dragon' || !music.source.buffer) return;
    const source = ctx.createBufferSource();
    source.buffer = music.source.buffer;
    const gain = ctx.createGain();
    gain.gain.value = MUSIC.dragon.level;
    source.connect(gain).connect(master);
    stopMusic(.22);
    source.start(ctx.currentTime, MUSIC.dragon.end);
    music = { source, gain, scene: 'dragon', origin: ctx.currentTime };
}

/** Une nouvelle partie sans quitter le jeu : la note finale laisse la place à la boucle du vol. */
export function restartDragonMusic() {
    dragonPaused = false;
    if (scene !== 'dragon' || !musicEnabled) return;
    if (music?.scene === 'dragon' && !music.source.loop) stopMusic(.4);
    if (music) pauseDragonMusic(false);
    else syncMusic();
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
        case 'hit':
            whoosh(audio, out, at);
            if (music?.scene === 'dragon' && !dragonPaused) {
                fade(music.gain.gain, .15, .12);
                music.gain.gain.linearRampToValueAtTime(MUSIC.dragon.level, at + 1.45);
            }
            break;
        case 'victory': gong(audio, out, at, 0.16, 220); shakuhachi(audio, out, 69, at + 0.4, 1.2, 0.09); shakuhachi(audio, out, 74, at + 1.5, 2.2, 0.09); break;
        case 'lose': gong(audio, out, at, 0.14, 120); break;
    }
}
