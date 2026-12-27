import test from 'node:test';
import assert from 'node:assert/strict';
import { currentProjects } from '../features/projects/data/catalog.ts';
import { projectFilters } from '../features/projects/data/filters.ts';

test('La grille filtre les versions actuelles sans doublons ni correspondances partielles', () => {
    const filters = projectFilters(currentProjects);
    const slugs = id => filters.find(filter => filter.id === id).items.map(p => p.slug).sort();
    assert.deepEqual(slugs('IA'), ['ctrl-c-nuit-de-l-info', 'xip-telecom']);
    assert.deepEqual(slugs('Optimisation'), ['recycle-dashboard', 'trame']);
    assert.deepEqual(slugs('Mobile'), ['equilibre']);
    assert.deepEqual(slugs('Java / Spring'), ['kcd-formes']);
    assert.deepEqual(slugs('Python'), ['trame', 'xip-telecom']);
    assert.deepEqual(slugs('React'), [...slugs('Next.js'), 'ctrl-c-nuit-de-l-info', 'evaluation-rh'].sort());
    assert.ok(slugs('TypeScript').includes('miyazaki-garden'));
    assert.deepEqual(filters.filter(f => f.items.some(p => p.slug === 'trame')).map(f => f.id).sort(),
        ['Angular', 'NestJS', 'Optimisation', 'Python', 'TypeScript']);
    assert.deepEqual(projectFilters([{ tech: ['JavaScript', 'React Native'] }]).map(f => f.id), ['Mobile']);
});
