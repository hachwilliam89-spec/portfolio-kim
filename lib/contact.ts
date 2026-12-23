export interface ContactMessage {
    name: string;
    email: string;
    message: string;
}

/** Longueurs maximales, partagées par les champs du formulaire et le contrôle côté serveur. */
export const CONTACT_LIMITS = { name: 100, email: 254, message: 5000 } as const;

/**
 * Champ piège, caché aux visiteurs : seuls les robots qui remplissent tout le formulaire y écrivent.
 * Son nom n'évoque aucune donnée connue des navigateurs, pour que le remplissage automatique le laisse vide.
 */
export const CONTACT_TRAP = 'pip_bambou';

const EMAIL_PATTERN = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/;

function text(value: unknown) {
    return typeof value === 'string' ? value.trim() : '';
}

/** Rend un message nettoyé, ou `null` si un champ manque, dépasse sa limite ou si l'adresse est invalide. */
export function parseContactMessage(data: unknown): ContactMessage | null {
    if (typeof data !== 'object' || data === null) return null;
    const fields = data as Record<string, unknown>;
    // Le nom part dans l'objet du mail : il tient sur une seule ligne.
    const name = text(fields.name).replace(/\s+/g, ' ');
    const email = text(fields.email);
    const message = text(fields.message);
    if (!name || !email || !message) return null;
    if (name.length > CONTACT_LIMITS.name || email.length > CONTACT_LIMITS.email || message.length > CONTACT_LIMITS.message) return null;
    if (!EMAIL_PATTERN.test(email)) return null;
    return { name, email, message };
}

export function isTrapped(data: unknown) {
    return typeof data === 'object' && data !== null && Boolean(text((data as Record<string, unknown>)[CONTACT_TRAP]));
}

const HTML_ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value: string) {
    return value.replace(/[&<>"']/g, character => HTML_ENTITIES[character]);
}
