'use client';

import dynamic from 'next/dynamic';

// Next référence aussi la frontière 404 sur les routes valides. Garder son rendu serveur.
const Passage = dynamic(() => import('@/features/sumi/Passage'));

export default Passage;
