import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTACT_LIMITS, CONTACT_TRAP, escapeHtml, isTrapped, parseContactMessage } from '../lib/contact.ts';
import { createRateLimiter } from '../lib/rate-limit.ts';

const valid = { name: 'Aïko', email: 'aiko@example.com', message: 'Bonjour,\nune question.' };

test('un message valide est nettoyé et garde ses sauts de ligne', () => {
    assert.deepEqual(parseContactMessage({ ...valid, name: '  Aïko\r\n Tanaka ', email: ' aiko@example.com ' }), { ...valid, name: 'Aïko Tanaka' });
});

test('un champ manquant, trop long ou d’un autre type est refusé', () => {
    for (const data of [null, 'texte', [], {}, { ...valid, message: '   ' }, { ...valid, name: { a: 1 } }]) {
        assert.equal(parseContactMessage(data), null);
    }
    for (const field of ['name', 'message']) {
        assert.ok(parseContactMessage({ ...valid, [field]: 'a'.repeat(CONTACT_LIMITS[field]) }));
        assert.equal(parseContactMessage({ ...valid, [field]: 'a'.repeat(CONTACT_LIMITS[field] + 1) }), null);
    }
});

test('une adresse email mal formée est refusée', () => {
    for (const email of ['aiko', 'aiko@', 'aiko@example', 'a b@example.com', '"><b>@example.com', 'a@example.com,b@example.com']) {
        assert.equal(parseContactMessage({ ...valid, email }), null, email);
    }
    assert.ok(parseContactMessage({ ...valid, email: 'aiko.tanaka+stage@mail.example.fr' }));
});

test('le HTML saisi est affiché comme du texte', () => {
    assert.equal(escapeHtml(`<img src="x" onerror='a()'> & co`), '&lt;img src=&quot;x&quot; onerror=&#39;a()&#39;&gt; &amp; co');
});

test('seul un champ piège rempli signale un robot', () => {
    assert.equal(isTrapped({ ...valid, [CONTACT_TRAP]: 'https://spam.example' }), true);
    for (const data of [null, 'texte', valid, { ...valid, [CONTACT_TRAP]: ' ' }]) assert.equal(isTrapped(data), false);
});

test('la limite d’envois compte par visiteur et se libère avec le temps', () => {
    let time = 0;
    const allow = createRateLimiter({ max: 2, windowMs: 1000, now: () => time });
    assert.deepEqual([allow('a'), allow('a'), allow('a')], [true, true, false]);
    assert.equal(allow('b'), true);
    time = 1000;
    assert.equal(allow('a'), true);
});
