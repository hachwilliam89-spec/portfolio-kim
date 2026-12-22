import { currentProjects } from '@/features/projects/data/catalog';
import { projectPair } from '@/features/projects/data/presentation';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
    return currentProjects.map(({ slug }) => ({ slug }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
    const pair = projectPair((await params).slug);
    return pair ? Response.json(pair) : new Response(null, { status: 404 });
}
