/**
 * Limite le nombre de passages par clé sur une fenêtre glissante. Le compte vit en mémoire : chaque instance du
 * serveur a le sien et il repart de zéro au redémarrage. Il freine un robot insistant, pas une attaque répartie.
 */
export function createRateLimiter({ max, windowMs, now = Date.now }: { max: number; windowMs: number; now?: () => number }) {
    const passages = new Map<string, number[]>();

    /** Enregistre un passage et rend `true`, ou rend `false` si la clé a atteint sa limite. */
    return function allow(key: string) {
        const time = now();
        // Oublier les clés expirées évite que la mémoire grossisse avec les visiteurs.
        for (const [other, times] of passages) {
            const recent = times.filter(value => time - value < windowMs);
            if (recent.length) passages.set(other, recent);
            else passages.delete(other);
        }
        const times = passages.get(key) ?? [];
        if (times.length >= max) return false;
        passages.set(key, [...times, time]);
        return true;
    };
}
