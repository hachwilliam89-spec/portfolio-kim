export interface Screenshot {
    url: string;
    title: string;
    description: string;
    titleEn?: string;
    descriptionEn?: string;
    shortTitle?: string;
    shortTitleEn?: string;
}

export interface RawProjectLinks {
    gitlab?: string;
    demo?: string;
    event?: string;
    /** Lien de téléchargement direct d'une application Android (.apk). */
    apk?: string;
    [key: string]: string | undefined;
}

export interface ProjectLinks {
    live?: string;
    github?: string;
}

export interface CaseStudy {
    need: string;
    role: string;
    result: string;
    challenge: string;
}

/** Chiffre clé d'une fiche, mis en avant sous « Résultat ». */
export interface ProjectHighlight {
    value: string;
    label: string;
    note: string;
}

/** Repère posé sur une capture : position en % de l'image, et ce qu'il faut y voir. */
export interface ShotMark {
    x: number;
    y: number;
    label: string;
}

/** Capture annotée, montrée juste après « Résultat » (utile quand la démo demande un compte). */
export interface AnnotatedShot {
    url: string;
    width: number;
    height: number;
    alt: string;
    caption: string;
    marks: ShotMark[];
}

/** Trailer affiché à la place de la couverture ; les formats vont du plus léger au plus compatible. */
export interface ProjectTrailerData {
    poster: string;
    sources: { url: string; type: string }[];
    title: string;
    titleEn: string;
    caption: string;
    captionEn: string;
    /** Textes à l'écran, dans l'ordre, pour qui ne voit pas la vidéo ou ne lit pas le français. */
    transcript: string[];
    transcriptEn: string[];
}

export interface Project {
    id: number;
    slug: string;
    previousVersionId?: number;
    title: string;
    shortDescription: string;
    shortDescriptionEn?: string;
    description: string;
    descriptionEn?: string;
    caseStudy?: CaseStudy;
    caseStudyEn?: CaseStudy;
    highlight?: ProjectHighlight;
    highlightEn?: ProjectHighlight;
    annotatedShot?: AnnotatedShot;
    annotatedShotEn?: AnnotatedShot;
    tech: string[];
    image: string;
    imageKind?: 'logo' | 'screenshot' | 'widescreen' | 'brand';
    video?: string;
    trailer?: ProjectTrailerData;
    /** La démonstration s'ouvre sans compte : le lien invite à l'essayer. */
    visitorDemo?: boolean;
    /** Précision affichée près des liens (accès, inscriptions). */
    accessNote?: string;
    accessNoteEn?: string;
    searchPreview?: { title: string; description: string };
    award?: { fr: string; en: string };
    status?: 'development';
    screenshots: Screenshot[];
    links?: RawProjectLinks;
}

// Type spécifique pour la modale (toutes propriétés optionnelles sauf les essentielles)
export type ProjectModalData = Pick<Project, 'title' | 'description' | 'screenshots' | 'tech'> & {
    links?: RawProjectLinks;
};
