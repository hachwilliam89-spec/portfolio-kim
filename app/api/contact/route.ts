import { NextResponse } from 'next/server';
import Mailjet from 'node-mailjet';
import { escapeHtml, isTrapped, parseContactMessage } from '@/lib/contact';
import { createRateLimiter } from '@/lib/rate-limit';

const allowMessage = createRateLimiter({ max: 5, windowMs: 10 * 60 * 1000 });

/** Adresse du visiteur, posée par Vercel. En local, tous les envois partagent la même clé. */
function visitorKey(request: Request) {
    return request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
}

// Created on demand so the build (and a local run without keys) doesn't crash.
function getMailjet() {
    const apiKey = process.env.MAILJET_API_KEY;
    const apiSecret = process.env.MAILJET_SECRET_KEY;
    if (!apiKey || !apiSecret) return null;
    return new Mailjet({ apiKey, apiSecret });
}

export async function POST(request: Request) {
    try {
        // Un corps illisible est traité comme un message invalide.
        const data = await request.json().catch(() => null);
        // Une vraie erreur, et non un faux succès : si une extension remplit le piège, le visiteur sait que rien n'est parti.
        if (isTrapped(data)) {
            return NextResponse.json({ error: 'Envoi refusé' }, { status: 403 });
        }
        const contact = parseContactMessage(data);
        if (!contact) {
            return NextResponse.json(
                { error: 'Message invalide' },
                { status: 400 }
            );
        }
        if (!allowMessage(visitorKey(request))) {
            return NextResponse.json({ error: 'Trop de messages' }, { status: 429 });
        }
        const { name, email, message } = contact;
        const html = { name: escapeHtml(name), email: escapeHtml(email), message: escapeHtml(message) };

        const mailjet = getMailjet();
        if (!mailjet) {
            console.error('Mailjet error: MAILJET_API_KEY / MAILJET_SECRET_KEY manquantes');
            return NextResponse.json(
                { error: 'Service d\'envoi indisponible' },
                { status: 503 }
            );
        }

        // Envoyer l'email via Mailjet
        await mailjet.post('send', { version: 'v3.1' }).request({
            Messages: [
                {
                    From: {
                        Email: 'hach.william89@outlook.fr',
                        Name: 'Portfolio Contact',
                    },
                    To: [
                        {
                            Email: 'hach.william89@outlook.fr',
                            Name: 'Kim HACH',
                        },
                    ],
                    ReplyTo: {
                        Email: email,
                        Name: name,
                    },
                    Subject: `[Portfolio] Message de ${name}`,
                    HTMLPart: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                            <div style="background: linear-gradient(135deg, #c73e1d 0%, #b8956a 100%); padding: 20px; border-radius: 8px 8px 0 0;">
                                <h1 style="color: #faf9f6; margin: 0; font-size: 24px;">Nouveau message</h1>
                            </div>
                            <div style="background: #faf9f6; padding: 30px; border: 1px solid #b8956a; border-top: none; border-radius: 0 0 8px 8px;">
                                <p style="margin: 0 0 15px 0;"><strong style="color: #c73e1d;">Nom :</strong> ${html.name}</p>
                                <p style="margin: 0 0 15px 0;"><strong style="color: #c73e1d;">Email :</strong> <a href="mailto:${html.email}" style="color: #b8956a;">${html.email}</a></p>
                                <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #b8956a;">
                                    <p style="margin: 0 0 10px 0;"><strong style="color: #c73e1d;">Message :</strong></p>
                                    <p style="margin: 0; white-space: pre-wrap; color: #1a1a1a;">${html.message}</p>
                                </div>
                            </div>
                            <p style="text-align: center; color: #888; font-size: 12px; margin-top: 20px;">
                                Envoyé depuis ton portfolio
                            </p>
                        </div>
                    `,
                    TextPart: `Nouveau message de ${name} (${email}):\n\n${message}`,
                },
            ],
        });

        return NextResponse.json({ success: true });

    } catch (error) {
        console.error('Mailjet error:', error);
        return NextResponse.json(
            { error: 'Erreur lors de l\'envoi' },
            { status: 500 }
        );
    }
}