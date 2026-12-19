/**
 * Instruments synthétisés en direct (Web Audio) : koto, shamisen, shakuhachi, shishi-odoshi et petits bruits
 * des jeux. Rien n'est téléchargé : chaque note est une poignée d'oscillateurs qui s'éteignent d'eux-mêmes.
 */

export const midi = (note: number) => 440 * 2 ** ((note - 69) / 12);

let noiseCache: AudioBuffer | null = null;
/** Deux secondes de bruit blanc, partagées par tous les sons soufflés ou frappés. */
export function noiseBuffer(ctx: BaseAudioContext) {
    if (noiseCache && noiseCache.sampleRate === ctx.sampleRate) return noiseCache;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseCache = buffer;
    return buffer;
}

/** Réverbération de jardin : un bruit qui décroît, assez court pour rester net. */
export function gardenReverb(ctx: BaseAudioContext, seconds = 2.6, decay = 2.4) {
    const length = Math.floor(ctx.sampleRate * seconds);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
        const data = impulse.getChannelData(channel);
        for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-(i / ctx.sampleRate) * decay);
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
}

/** Une enveloppe : montée rapide puis extinction exponentielle. */
function envelope(ctx: BaseAudioContext, dest: AudioNode, time: number, peak: number, attack: number, decay: number) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + attack + decay);
    gain.connect(dest);
    return gain;
}

function partial(ctx: BaseAudioContext, dest: AudioNode, freq: number, time: number, peak: number, attack: number, decay: number, type: OscillatorType = 'sine') {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    osc.connect(envelope(ctx, dest, time, peak, attack, decay));
    osc.start(time);
    osc.stop(time + attack + decay + 0.05);
    return osc;
}

function noiseBurst(ctx: BaseAudioContext, dest: AudioNode, time: number, peak: number, decay: number, filter: BiquadFilterType, freq: number, q = 1) {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx);
    const biquad = ctx.createBiquadFilter();
    biquad.type = filter;
    biquad.frequency.value = freq;
    biquad.Q.value = q;
    source.connect(biquad);
    biquad.connect(envelope(ctx, dest, time, peak, 0.002, decay));
    source.start(time, Math.random() * 1.5);
    source.stop(time + decay + 0.1);
}

/** Koto : corde pincée, harmoniques qui s'éteignent d'autant plus vite qu'elles sont aiguës ; « oshide » = petite montée. */
export function koto(ctx: BaseAudioContext, dest: AudioNode, note: number, time: number, gain = 0.2, bend = false) {
    const f = midi(note);
    for (let k = 1; k <= 6; k++) {
        const osc = partial(ctx, dest, f * k * Math.sqrt(1 + 0.0004 * k * k), time, gain * 0.7 ** (k - 1) / k ** 0.6, 0.004, 3.2 / (1 + 0.5 * k * f / 300));
        if (bend) osc.frequency.setTargetAtTime(f * k * 1.06, time + 0.25, 0.08);
    }
}

/** Shamisen : frappe du plectre sur la peau, corde brillante et bourdonnement « sawari ». */
export function shamisen(ctx: BaseAudioContext, dest: AudioNode, note: number, time: number, gain = 0.18) {
    const f = midi(note);
    for (let k = 1; k <= 9; k++) partial(ctx, dest, f * k, time, gain * 0.8 / k ** 0.9, 0.002, 1.1 / (1 + 0.12 * k));
    partial(ctx, dest, f * 2, time, gain * 0.25, 0.002, 0.9, 'sawtooth');
    noiseBurst(ctx, dest, time, gain * 0.9, 0.03, 'highpass', 1800);
    const thump = partial(ctx, dest, 200, time, gain * 0.9, 0.002, 0.08);
    thump.frequency.exponentialRampToValueAtTime(130, time + 0.08);
}

/** Shakuhachi : flûte soufflée, attaque par en dessous (meri), vibrato en fin de note (yuri) et souffle. */
export function shakuhachi(ctx: BaseAudioContext, dest: AudioNode, note: number, time: number, duration: number, gain = 0.12) {
    const f = midi(note);
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, time);
    out.gain.exponentialRampToValueAtTime(gain, time + 0.3);
    out.gain.setValueAtTime(gain, time + duration - 0.6);
    out.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    out.connect(dest);
    const vibrato = ctx.createOscillator();
    const depth = ctx.createGain();
    vibrato.frequency.value = 5.2;
    depth.gain.setValueAtTime(0, time);
    depth.gain.linearRampToValueAtTime(0, time + duration * 0.45);
    depth.gain.linearRampToValueAtTime(f * 0.012, time + duration * 0.8);
    vibrato.connect(depth);
    [1, 2, 3].forEach((k, index) => {
        const osc = ctx.createOscillator();
        osc.frequency.setValueAtTime(f * k * 0.945, time);
        osc.frequency.setTargetAtTime(f * k, time + 0.05, 0.12);
        depth.connect(osc.frequency);
        const g = ctx.createGain();
        g.gain.value = [0.8, 0.28, 0.16][index];
        osc.connect(g);
        g.connect(out);
        osc.start(time);
        osc.stop(time + duration + 0.05);
    });
    const breath = ctx.createBufferSource();
    breath.buffer = noiseBuffer(ctx);
    breath.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = f * 2;
    band.Q.value = 1.2;
    const breathGain = ctx.createGain();
    breathGain.gain.value = 0.35;
    breath.connect(band);
    band.connect(breathGain);
    breathGain.connect(out);
    breath.start(time, Math.random());
    breath.stop(time + duration + 0.05);
    vibrato.start(time);
    vibrato.stop(time + duration + 0.05);
}

/** Bambou creux qui frappe la pierre (shishi-odoshi) ; sert aussi de bloc de bois (mokugyo) plus aigu. */
export function bambooKnock(ctx: BaseAudioContext, dest: AudioNode, time: number, gain = 0.3, pitch = 590) {
    [[1, 1, 0.9], [2.76, 0.55, 0.6], [3.02, 0.35, 0.5], [5.1, 0.22, 0.3], [6.9, 0.12, 0.25]].forEach(([ratio, amp, decay]) =>
        partial(ctx, dest, pitch * ratio, time, gain * amp, 0.001, decay * 0.4));
    noiseBurst(ctx, dest, time, gain * 0.8, 0.012, 'highpass', 2500);
}

/** Taiko : peau grave qui chute, avec un peu de frappe. */
export function taiko(ctx: BaseAudioContext, dest: AudioNode, time: number, gain = 0.4, pitch = 110) {
    const osc = partial(ctx, dest, pitch * 1.6, time, gain, 0.003, 0.5);
    osc.frequency.exponentialRampToValueAtTime(pitch, time + 0.12);
    noiseBurst(ctx, dest, time, gain * 0.35, 0.08, 'lowpass', 900);
}

/** Gong ou bol : partiels inharmoniques qui sonnent longtemps. */
export function gong(ctx: BaseAudioContext, dest: AudioNode, time: number, gain = 0.2, pitch = 180) {
    [[1, 1, 4], [1.47, 0.5, 3], [2.09, 0.35, 2.5], [2.56, 0.25, 2], [3.39, 0.15, 1.5]].forEach(([ratio, amp, decay]) =>
        partial(ctx, dest, pitch * ratio, time, gain * amp, 0.01, decay));
}

/** Clochette (torii, perle dorée) : petits partiels de cloche, aigus et clairs. */
export function bell(ctx: BaseAudioContext, dest: AudioNode, time: number, gain = 0.12, pitch = 1320) {
    [[1, 1, 1.6], [2.76, 0.4, 0.8], [5.4, 0.2, 0.4]].forEach(([ratio, amp, decay]) =>
        partial(ctx, dest, pitch * ratio, time, gain * amp, 0.002, decay));
}

/** Bouilloire en fonte qui glisse ou qu'on soulève : un tintement métallique bref. */
export function clink(ctx: BaseAudioContext, dest: AudioNode, time: number, gain = 0.1) {
    [[1, 1], [2.31, 0.6], [3.87, 0.4], [5.12, 0.25]].forEach(([ratio, amp]) =>
        partial(ctx, dest, 780 * ratio, time, gain * amp, 0.001, 0.25));
}

/** Feuillage froissé, battement d'ailes, souffle : du bruit filtré. */
export function rustle(ctx: BaseAudioContext, dest: AudioNode, time: number, gain = 0.12, duration = 0.5, freq = 3200) {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = freq;
    band.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    // Plusieurs petites bouffées : des feuilles plutôt qu'un souffle continu.
    const steps = 6;
    for (let i = 0; i < steps; i++) {
        const at = time + (duration * i) / steps;
        g.gain.exponentialRampToValueAtTime(gain * (0.5 + Math.random() * 0.5), at + 0.02);
        g.gain.exponentialRampToValueAtTime(gain * 0.15, at + duration / steps);
    }
    g.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.1);
    source.connect(band);
    band.connect(g);
    g.connect(dest);
    source.start(time, Math.random());
    source.stop(time + duration + 0.15);
}

/** Souffle grave (perte d'une vie au dragon). */
export function whoosh(ctx: BaseAudioContext, dest: AudioNode, time: number, gain = 0.25) {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx);
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.setValueAtTime(1600, time);
    low.frequency.exponentialRampToValueAtTime(180, time + 0.9);
    source.connect(low);
    low.connect(envelope(ctx, dest, time, gain, 0.08, 0.9));
    source.start(time, Math.random());
    source.stop(time + 1.1);
}
