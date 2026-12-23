import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTACT_LIMITS, escapeHtml, parseContactMessage } from '../lib/contact.ts';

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
