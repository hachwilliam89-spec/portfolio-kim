import { Check, Link2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/lib/i18n';
import { localizedPath } from '@/lib/i18n/routes';
import { SITE_URL } from '@/lib/seo';

export default function CopyProjectLink({ slug }: { slug: string }) {
    const { lang, t } = useLanguage();
    const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
    const field = useRef<HTMLInputElement>(null);
    const url = SITE_URL + localizedPath('/projets/' + slug, lang);

    useEffect(() => {
        if (status === 'manual') {
            field.current?.focus();
            field.current?.select();
        }
        if (status !== 'copied') return;
        const timer = setTimeout(() => setStatus('idle'), 2000);
        return () => clearTimeout(timer);
    }, [status]);

    async function copy() {
        try {
            await navigator.clipboard.writeText(url);
            setStatus('copied');
        } catch {
            // Le navigateur peut refuser le presse-papiers, notamment en navigation privée.
            setStatus('manual');
        }
    }

    const copied = status === 'copied';
    const label = copied ? t.projects.linkCopied : t.projects.copyLink;
    return (
        <div className="relative ml-auto shrink-0">
            <button type="button" onClick={copy} aria-label={label} title={label}
                className="flex items-center justify-center gap-2 min-h-11 min-w-11 rounded-full sm:px-3 text-sm text-ink/80 hover:bg-gold/10 hover:text-vermillon">
                {copied ? <Check aria-hidden size={18} /> : <Link2 aria-hidden size={18} />}
                <span className="hidden sm:inline">{label}</span>
            </button>
            <span className="sr-only" role="status">{copied && label}</span>
            {status === 'manual' && (
                <label className="absolute right-0 top-full z-10 grid w-56 gap-1 p-3 text-sm rounded-lg border border-gold/40 bg-washi shadow-md">
                    {t.projects.manualCopy}
                    <input ref={field} readOnly value={url} onFocus={event => event.currentTarget.select()}
                        onBlur={() => setStatus('idle')} className="min-w-0 bg-transparent underline" />
                </label>
            )}
        </div>
    );
}
