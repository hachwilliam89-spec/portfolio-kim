// The apex domain redirects to www in the production Vercel configuration.
export const SITE_URL = 'https://www.wkhach.dev';
export const SITE_NAME = 'William Kim HACH';
export const SITE_TITLE = `${SITE_NAME} — Développeur full-stack à Mulhouse`;
export const SITE_DESCRIPTION = 'Développeur full-stack à Mulhouse et ancien responsable logistique, je développe Trame, un outil de planification d’entrepôt. Découvrez mes projets web et mobiles.';
export const SOCIAL_IMAGE = '/og-portfolio-washi-v2.png';
export const person = {
    '@type': 'Person',
    '@id': `${SITE_URL}/#william-kim-hach`,
    name: SITE_NAME,
    jobTitle: 'Développeur full-stack',
    url: `${SITE_URL}/`,
    description: 'Développeur full-stack à Mulhouse, en formation à l’UHA 4.0. Après quatre ans et demi comme responsable logistique, je développe Trame pour planifier les équipes d’entrepôt.',
    sameAs: [
        'https://github.com/hachwilliam89-spec',
        'https://www.linkedin.com/in/william-hach-31117b407/',
    ],
};

export const EN_TITLE = `${SITE_NAME} — Full-stack developer in Mulhouse`;
export const EN_DESCRIPTION = 'Full-stack developer in Mulhouse, France. Explore my web and mobile projects, including Trame, a warehouse scheduling tool inspired by my experience in logistics.';
