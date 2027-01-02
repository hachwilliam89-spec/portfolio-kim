import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { currentProjects, projects, publicProjects, projectShareImage } from '../features/projects/data/catalog.ts';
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

test('Chaque modale retrouve sa fiche et sa version précédente immédiate', () => {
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
    for (const project of publicProjects) {
        assert.ok(existsSync(new URL(`../public${projectShareImage(project)}`, import.meta.url)), `${project.slug} : lancer scripts/partage-projets.mjs`);
    }
});

test('War Seasons présente Godot et permet de remonter à Phaser puis au projet étudiant', () => {
    const { project, relatedProject, archives } = projectPair('kcd-formes');
    assert.ok(project.tech.includes('Godot 4'));
    assert.ok(project.tech.includes('Next.js'));
    assert.ok(project.tech.includes('Phaser'));
    assert.equal(project.links.demo, 'https://kcd-formes.fr/?version=godot');
    assert.ok(relatedProject.tech.includes('Phaser'));
    assert.equal(relatedProject.links.demo, 'https://kcd-formes.fr/?version=phaser');
    assert.deepEqual(archives.map(item => item.slug), ['kcd-formes-v1']);
    assert.equal(archives[0].id, relatedProject.previousVersionId);
    assert.deepEqual(currentProjects.filter(item => item.slug.startsWith('kcd-formes')), [project]);
});

test('Chaque duché de War Seasons garde un seul nom, dans les deux langues', () => {
    const sheets = JSON.stringify(publicProjects.filter(item => item.slug.startsWith('kcd-formes')));
    assert.doesNotMatch(sheets, /Terres désolées|La Fourche|The Fork|Jardins éveillés|Awakened Gardens|Val des feuilles|Valley of Leaves/);
    for (const duchy of ['Valfleur', 'Solkar', 'Akagane', 'Nordheim']) assert.ok(sheets.includes(duchy), duchy);
});
