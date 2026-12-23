'use client';

import { emitScene } from '@/lib/scene-events';
import InkSeal from '@/components/ui/InkSeal';
import BrushFill from '@/components/ui/BrushFill';

import { motion, AnimatePresence } from 'framer-motion';
import { useState, useSyncExternalStore } from 'react';
import SectionTitle from '@/components/ui/SectionTitle';
import { useLanguage } from '@/lib/i18n';
import { CONTACT_LIMITS, CONTACT_TRAP } from '@/lib/contact';

const subscribeNever = () => () => {};

// Composant Toast compact avec style asiatique
function Toast({ message, type = 'success' }: { message: string; type?: 'success' | 'error' }) {
    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="fixed top-24 left-4 z-50"
        >
            <div className="relative bg-washi text-ink pl-3 pr-4 py-1.5 rounded shadow-lg text-sm flex items-center gap-2">
                {/* Coins chinois ajustés */}
                <svg
                    className="absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] pointer-events-none"
                    viewBox="0 0 100 30"
                    preserveAspectRatio="none"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    <g stroke={type === 'success' ? '#c73e1d' : '#dc2626'} strokeWidth="2" fill="none" strokeLinecap="square">
                        <path d="M 1 8 L 1 1 L 8 1" />
                        <path d="M 92 1 L 99 1 L 99 8" />
                        <path d="M 1 22 L 1 29 L 8 29" />
                        <path d="M 92 29 L 99 29 L 99 22" />
                    </g>
                </svg>

                {type === 'success' ? (
                    <svg className="w-3.5 h-3.5 text-vermillon dark:text-[#e98c70] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                ) : (
                    <svg className="w-3.5 h-3.5 text-red-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                )}
                <span className="font-medium">{message}</span>
            </div>
        </motion.div>
    );
}

// Composant Spinner
function Spinner() {
    return (
        <svg className="animate-spin h-5 w-5 text-washi" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
    );
}

export default function Contact() {
    const { t } = useLanguage();
    // Avant l'hydratation, un envoi rechargerait la page et mettrait le message dans l'adresse.
    const ready = useSyncExternalStore(subscribeNever, () => true, () => false);
    const [sent, setSent] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
        show: false,
        message: '',
        type: 'success'
    });

    const showToast = (message: string, type: 'success' | 'error') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
    };

    const EMAIL = 'hach.william89@outlook.fr';
    const [copied, setCopied] = useState(false);
    const copyEmail = async () => {
        try {
            await navigator.clipboard.writeText(EMAIL);
            setCopied(true);
            emitScene('pip:celebrate', null);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            showToast(t.contact.copyError, 'error');
        }
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        // Lu dans la page : garde aussi ce qui a été saisi avant l'hydratation. À lire avant de désactiver les champs.
        const fields = Object.fromEntries(new FormData(form));
        setSent(false);
        setIsSubmitting(true);

        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(fields),
            });

            if (response.ok) {
                setSent(true);
                showToast(t.contact.successMsg, 'success');
                emitScene('pip:celebrate', 'message-sent');
                form.reset();
            } else {
                const errors: Record<number, string> = { 400: t.contact.invalidMsg, 429: t.contact.tooManyMsg };
                showToast(errors[response.status] ?? t.contact.errorMsg, 'error');
            }
        } catch {
            showToast(t.contact.connectionError, 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Pip types along on his laptop.
    const handleChange = () => window.dispatchEvent(new Event('pip:typing'));

    return (
        <section id="contact" className="relative max-w-4xl mx-auto px-4 pt-10 pb-16">

            <SectionTitle className="mb-5">{t.contact.title}</SectionTitle>
            <p className="mx-auto mb-10 max-w-xl text-center reading-copy text-ink/80">{t.contact.intro}</p>

            <div className="grid md:grid-cols-2 gap-8">
                {/* Formulaire */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="min-w-0 paper-panel p-6"
                >
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label htmlFor="name" className="block text-sm font-medium mb-2 text-ink">{t.contact.name}</label>
                            <input
                                type="text"
                                id="name"
                                name="name"
                                maxLength={CONTACT_LIMITS.name}
                                onChange={handleChange}
                                required
                                disabled={isSubmitting}
                                className="w-full px-4 py-2.5 contact-field border border-gold/35 rounded focus:outline-none focus:border-vermillon focus:ring-2 focus:ring-vermillon/20 transition disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                        </div>

                        <div>
                            <label htmlFor="email" className="block text-sm font-medium mb-2 text-ink">Email</label>
                            <input
                                type="email"
                                id="email"
                                name="email"
                                maxLength={CONTACT_LIMITS.email}
                                onChange={handleChange}
                                required
                                disabled={isSubmitting}
                                className="w-full px-4 py-2.5 contact-field border border-gold/35 rounded focus:outline-none focus:border-vermillon focus:ring-2 focus:ring-vermillon/20 transition disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                        </div>

                        <div>
                            <label htmlFor="message" className="block text-sm font-medium mb-2 text-ink">{t.contact.message}</label>
                            <textarea
                                id="message"
                                name="message"
                                maxLength={CONTACT_LIMITS.message}
                                onChange={handleChange}
                                required
                                disabled={isSubmitting}
                                rows={4}
                                className="w-full px-4 py-2.5 contact-field border border-gold/35 rounded focus:outline-none focus:border-vermillon focus:ring-2 focus:ring-vermillon/20 transition disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                            {/* Champ piège : hors de la vue, du clavier et des lecteurs d'écran. */}
                            <div className="sr-only" aria-hidden="true">
                                <input type="text" name={CONTACT_TRAP} tabIndex={-1} autoComplete="off" />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={!ready || isSubmitting}
                            className="brush-action w-full py-3 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            <BrushFill />
                            {isSubmitting ? (
                                <>
                                    <Spinner />
                                    {t.contact.sending}
                                </>
                            ) : (
                                <>
                                    {t.contact.send}
                                    <svg className={sent ? 'h-5 w-5 letter-takeoff' : 'h-5 w-5'} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                        <path d="M1 11L23 2L16 22L10 16L6 20L7 14ZM4 11L9 13L19 5ZM11 14L15.5 18.5L20 6ZM8 15L7.6 17L9 15.6Z" fillRule="evenodd" />
                                    </svg>
                                </>
                            )}
                            {sent && (
                                <span className="letter-seal" aria-hidden="true" onAnimationEnd={() => setSent(false)}>
                                    <InkSeal className="h-full" />
                                </span>
                            )}
                        </button>
                    </form>
                </motion.div>

                {/* Liens sociaux */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="min-w-0 paper-panel p-6 flex flex-col justify-center"
                >
                    {/* Titre avec encadré style chinois */}
                    <div className="relative flex justify-center mb-8">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: 0.4 }}
                            className="relative px-6 py-2"
                        >
                            {/* Cadre SVG style chinois */}
                            <svg
                                className="absolute inset-0 w-full h-full"
                                viewBox="0 0 200 50"
                                preserveAspectRatio="none"
                                xmlns="http://www.w3.org/2000/svg"
                                aria-hidden="true"
                            >
                                {/* Coins stylisés */}
                                <g stroke="#c73e1d" strokeWidth="2" fill="none" strokeLinecap="square">
                                    {/* Coin haut gauche */}
                                    <path d="M 2 15 L 2 2 L 15 2" />
                                    <path d="M 6 10 L 6 6 L 10 6" />

                                    {/* Coin haut droit */}
                                    <path d="M 185 2 L 198 2 L 198 15" />
                                    <path d="M 190 6 L 194 6 L 194 10" />

                                    {/* Coin bas gauche */}
                                    <path d="M 2 35 L 2 48 L 15 48" />
                                    <path d="M 6 40 L 6 44 L 10 44" />

                                    {/* Coin bas droit */}
                                    <path d="M 185 48 L 198 48 L 198 35" />
                                    <path d="M 190 44 L 194 44 L 194 40" />
                                </g>
                            </svg>

                            <h3 className="font-display text-xl md:text-2xl font-bold text-vermillon dark:text-[#e98c70] relative z-10">
                                {t.contact.findMe}
                            </h3>
                        </motion.div>
                    </div>

                    <div className="space-y-4">
                        <a
                            href="https://github.com/hachwilliam89-spec"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={t.contact.githubProfile}
                            className="flex items-center gap-3 min-[360px]:gap-4 p-4 contact-channel group"
                        >
                            <svg className="w-8 h-8 text-ink group-hover:text-vermillon dark:group-hover:text-[#e98c70] transition-colors" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
                            </svg>
                            <div className="flex-1">
                                <p className="font-semibold text-ink group-hover:text-vermillon dark:group-hover:text-[#e98c70] transition-colors">GitHub</p>
                                <p className="text-[0.6875rem] min-[360px]:text-xs text-ink/80 whitespace-nowrap">hachwilliam89-spec</p>
                            </div>
                            <svg className="w-5 h-5 text-ink/60 group-hover:text-vermillon dark:group-hover:text-[#e98c70] group-hover:translate-x-1 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                        </a>

                        <a
                            href="https://www.linkedin.com/in/william-hach-31117b407/"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={t.contact.linkedinProfile}
                            className="flex items-center gap-3 min-[360px]:gap-4 p-4 contact-channel group"
                        >
                            <svg className="w-8 h-8 text-ink group-hover:text-vermillon dark:group-hover:text-[#e98c70] transition-colors" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                            </svg>
                            <div className="flex-1">
                                <p className="font-semibold text-ink group-hover:text-vermillon dark:group-hover:text-[#e98c70] transition-colors">LinkedIn</p>
                                <p className="text-[0.6875rem] min-[360px]:text-xs text-ink/80 whitespace-nowrap">william-hach-31117b407</p>
                            </div>
                            <svg className="w-5 h-5 text-ink/60 group-hover:text-vermillon dark:group-hover:text-[#e98c70] group-hover:translate-x-1 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                        </a>

                        {/* L'adresse a toute la largeur de la carte ; « Copier » reste sur la ligne du libellé. */}
                        <div className="relative contact-channel group">
                            <a
                                href={`mailto:${EMAIL}`}
                                aria-label={t.contact.sendEmail}
                                className="block p-4 rounded-lg"
                            >
                                <span className="flex items-center gap-4 min-h-8">
                                    <svg className="w-8 h-8 shrink-0 text-ink group-hover:text-vermillon dark:group-hover:text-[#e98c70] transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                    </svg>
                                    <span className="font-semibold text-ink group-hover:text-vermillon dark:group-hover:text-[#e98c70] transition-colors">Email</span>
                                </span>
                                <span className="mt-2 flex items-center justify-between gap-2 min-[450px]:max-md:pl-12 lg:pl-12">
                                    <span className="text-[clamp(.6875rem,3.3vw,.8125rem)] text-ink/85 whitespace-nowrap">{EMAIL}</span>
                                    <svg className="w-5 h-5 shrink-0 text-ink/60 group-hover:text-vermillon dark:group-hover:text-[#e98c70] group-hover:translate-x-1 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                </span>
                            </a>
                            <button
                                type="button"
                                onClick={copyEmail}
                                aria-label={t.contact.copyEmail}
                                className={`absolute top-4 right-4 inline-flex items-center gap-1.5 h-8 px-3 rounded-md border transition-all duration-300 text-xs font-semibold ${
                                    copied
                                        ? 'bg-vermillon/10 border-vermillon/40 text-vermillon dark:text-[#e98c70]'
                                        : 'bg-washi/70 border-ink/10 text-ink/70 hover:bg-gold/10 hover:border-gold/40 hover:text-vermillon dark:hover:text-[#e98c70]'
                                }`}
                            >
                                {copied ? (
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                ) : (
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <rect x="9" y="9" width="11" height="11" rx="2" strokeWidth={2} />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1" />
                                    </svg>
                                )}
                                <span aria-live="polite">{copied ? t.contact.copied : t.contact.copy}</span>
                            </button>
                        </div>
                    </div>
                </motion.div>
            </div>

            {/* Toast de confirmation */}
            <AnimatePresence>
                {toast.show && (
                    <Toast message={toast.message} type={toast.type} />
                )}
            </AnimatePresence>
        </section>
    );
}