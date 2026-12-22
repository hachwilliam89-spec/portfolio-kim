import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialPose, changePose, requestedPose, settlePose, isMealTime } from '../features/pip/animation/transitions.ts';

test('la traversée du torii puis le déplacement priment sur un geste de Pip', () => {
    assert.equal(requestedPose('sleep', 'yawn', 'edge', true), 'portal-look');
    assert.equal(requestedPose('sleep', 'yawn', 'edge', false), 'edge');
    assert.equal(requestedPose('sleep', 'yawn', null, false), 'yawn');
});

test('la sieste interrompue par une escalade ne reprend pas une transition périmée', () => {
    const sleepy = changePose(initialPose('idle'), 'sleep', true);
    assert.equal(sleepy.pose, 'doze');
    const climb = changePose(sleepy, 'edge', true);
    assert.equal(climb.pose, 'edge');
    assert.equal(changePose(climb, 'sleep', true).pose, 'sleep');
    assert.equal(changePose(sleepy, 'idle', true).pose, 'wake');
});

test('Pip range son ordinateur, mange, digère et le reprend', () => {
    const stow = changePose(initialPose('work'), 'eat', true);
    assert.equal(stow.pose, 'stow');
    const eating = settlePose(stow);
    assert.equal(eating.pose, 'eat');
    const digesting = changePose(eating, 'idle', true);
    assert.equal(digesting.pose, 'digest');
    const opening = settlePose(digesting);
    assert.equal(opening.pose, 'unstow');
    assert.equal(settlePose(opening).pose, 'idle');
    assert.equal(changePose(initialPose('eat'), 'work', false).pose, 'work');
});

test('le repas se termine à 13 h locales', () => {
    assert.equal(isMealTime(new Date(2026, 9, 12, 12, 59).getTime()), true);
    assert.equal(isMealTime(new Date(2026, 9, 12, 13).getTime()), false);
});

test('la prise de départ dure plus longtemps, puis Pip peut inverser sa marche', async () => {
    const { gripCycle } = await import('../features/pip/movement/climbing.ts');
    const { climbUp, climbDown, climbGrab } = await import('../features/pip/animation/poses.ts');
    const grip = gripCycle(60, true, true);
    assert.equal(grip.first, climbGrab);
    assert.equal(grip.advance(14, 0), null);
    assert.equal(grip.advance(0, 169), null);
    assert.equal(grip.advance(0, 170), climbDown[0]);
    assert.equal(grip.advance(11, 260, false), null);
    assert.equal(grip.advance(1, 261, false), climbUp[1]);
});
