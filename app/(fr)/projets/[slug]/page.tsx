import ProjectPage, { projectMetadata, type Props } from '@/app/ProjectPage';

export { generateStaticParams } from '@/app/ProjectPage';
export const dynamicParams = false;

export function generateMetadata(props: Props) {
    return projectMetadata(props, 'fr');
}

export default function Page(props: Props) {
    return <ProjectPage {...props} lang="fr" />;
}
