import Image from 'next/image';
import type { Project } from './data/types';

/**
 * eager : les images des cartes partent dès que la section des projets approche (Projects.tsx). En « lazy » seul,
 * Safari n'attend que l'image soit presque à l'écran pour la télécharger : on voyait les cartes se remplir.
 */
export default function ProjectCover({ project, eager = false, detail = false }: { project: Pick<Project, 'image' | 'imageKind' | 'title'>; eager?: boolean; detail?: boolean }) {
    const loading = eager ? 'eager' as const : undefined;
    if (project.imageKind === 'brand') {
        // Fond « encre » de la charte du projet, sur lequel son logo clair a été dessiné.
        return (
            <div className="flex h-full w-full items-center justify-center bg-[#181d31] p-8">
                <Image src={project.image} alt={project.title} width={423} height={120} loading={loading}
                    className="h-auto w-full max-w-xs" />
            </div>
        );
    }
    if (project.imageKind === 'logo') {
        return (
            <div className="flex h-full w-full items-center justify-center bg-[#ecfdf5] p-8">
                <div className="relative aspect-[690/280] w-full max-w-sm overflow-hidden">
                    <Image
                        src={project.image}
                        alt={project.title}
                        loading={loading}
                        width={1160}
                        height={280}
                        className="h-full w-[168.12%] max-w-none"
                    />
                </div>
            </div>
        );
    }

    return project.image ? (
        <Image
            src={project.image}
            alt={project.title}
            loading={loading}
            fill
            sizes={detail ? '(max-width: 1024px) 100vw, 976px' : '(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw'}
            className={`object-cover ${project.imageKind === 'screenshot' ? 'object-top' : ''}`}
        />
    ) : (
        <div className="flex h-full items-center justify-center bg-gold/10 font-display text-4xl text-ink/50">
            {project.title}
        </div>
    );
}
