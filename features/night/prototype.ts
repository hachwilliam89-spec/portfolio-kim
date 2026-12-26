import { notFound } from 'next/navigation';

/** Le prototype se joue en local et sur les aperçus, jamais sur le site en ligne ni dans les moteurs de recherche. */
export const prototypeMetadata = { title: 'Prototype', robots: { index: false, follow: false } };

export function previewOnly() {
    if (process.env.VERCEL_ENV === 'production') notFound();
}
