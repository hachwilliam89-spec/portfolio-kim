import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readSumi, recordVictory } from '../features/sumi/storage.ts';

// Même contrat que le navigateur, sans accès au stockage réel du poste.
const entries = new Map();
const storage = {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
};
Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
globalThis.window = new EventTarget();

test('une victoire sans erreur est un record et reste meilleure que les suivantes', () => {
    const first = recordVictory('bonneteau', 0, '/test');
    assert.equal(first.firstSeal, true);
    assert.deepEqual(first.fresh, [2, 3, 7, 5]);
    const next = recordVictory('bonneteau', 2, '/test');
    assert.equal(next.record, false);
    assert.equal(readSumi().seals.bonneteau, 0);
    assert.deepEqual(next.fresh, []);
});

test('les quatre défis de Sumi suffisent pour son amitié, même sans dragon', () => {
    entries.clear();
    for (const name of ['cache', 'bonneteau', 'grimaces']) recordVictory(name, 3, '/jeu');
    assert.ok(!readSumi().fragments.includes(6));
    assert.deepEqual(recordVictory('pas', 8000, '/jeu').fresh, [6]);
    assert.deepEqual(readSumi().fragments, [0,1,2,3,4,5,6,7]);
    assert.equal(readSumi().seals.dragon, undefined);
});

test('le carnet conserve six victoires et le meilleur chrono', () => {
    entries.clear();
    for (let score = 9; score >= 1; score--) recordVictory('dragon', score, '/dragon');
    assert.equal(recordVictory('dragon', 1, '/dragon').record, false);
    assert.equal(recordVictory('dragon', 0.9, '/dragon').record, true);
    assert.equal(readSumi().ledger.length, 6);
    assert.equal(readSumi().ledger[0].score, 0.9);
});

test('si le stockage refuse les écritures, les victoires restent disponibles pour la visite', () => {
    entries.clear();
    storage.setItem = () => { throw new Error('QuotaExceededError'); };
    recordVictory('cache', 8000, '/a');
    recordVictory('dragon', 5400, '/b');
    assert.deepEqual(readSumi().seals, {cache: 8000, dragon: 5400});
    assert.equal(readSumi().ledger.length, 2);

    // La prochaine victoire resynchronise le carnet complet.
    storage.setItem = (key, value) => entries.set(key, value);
    recordVictory('cache', 9000, '/nouveau');
    assert.deepEqual(JSON.parse(entries.get('sumi-progress')).seals, {cache: 8000, dragon: 5400});
});

test('une sauvegarde partiellement invalide conserve les scores exploitables', () => {
    storage.setItem('sumi-progress', '{"seals":{"cache":12,"pas":-3},"fragments":[7,7,9],"ledger":[null]}');
    assert.deepEqual(readSumi(), { seals: {cache: 12}, fragments: [0,1,7], ledger: [] });
});
