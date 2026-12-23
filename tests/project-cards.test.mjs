import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { currentProjects, projects, projectShareImage } from '../features/projects/data/catalog.ts';
import { projectCard, projectPair } from '../features/projects/data/presentation.ts';

test('La carte garde la capture choisie et son indice dans le carrousel', () => {
    for (const project of currentProjects) {
        const card = projectCard(project, 'en');
        assert.equal(card.shortDescription, project.shortDescriptionEn ?? project.shortDescription);
        for (const field of ['description', 'descriptionEn', 'caseStudy', 'screenshots', 'annotatedShot', 'searchPreview']) {
            assert.equal(field in card, false);
        }
        if (card.preview) assert.equal(card.preview.url, project.screenshots[card.preview.index].url);
    }
    const trame = currentProjects.find(p => p.slug === 'trame');
    assert.match(projectCard(trame, 'fr').preview.url, /trame-planning-semaine/);
});

test('Chaque modale retrouve sa fiche et seulement son éventuelle version précédente', () => {
    for (const project of currentProjects) {
        const pair = projectPair(project.slug);
        assert.equal(pair.project, project);
        assert.equal(pair.relatedProject, projects.find(other => other.id === project.previousVersionId));
    }
    assert.equal(projectPair('inconnu'), undefined);
});

test('Chaque capture a un titre et une légende en anglais', () => {
    for (const project of projects) {
        for (const shot of project.screenshots) assert.ok(shot.titleEn && shot.descriptionEn, `${project.slug} : ${shot.url}`);
    }
});

test('Chaque fiche a son image de partage', () => {
    for (const project of currentProjects) {
        assert.ok(existsSync(new URL(`../public${projectShareImage(project)}`, import.meta.url)), `${project.slug} : lancer scripts/partage-projets.mjs`);
    }
});
