import test from 'node:test';
import assert from 'node:assert/strict';
import { translatedPath, alternates } from '../lib/i18n/routes.ts';

test('Les liens FR restent canoniques et les fiches EN ont une adresse réciproque', () => {
    for (const [fr, en] of [['/', '/en'], ['/projets/trame', '/en/projets/trame']]) {
        assert.equal(translatedPath(fr, 'en'), en);
        assert.equal(translatedPath(en, 'fr'), fr);
        assert.equal(alternates(fr, 'en').canonical, en);
        assert.deepEqual(alternates(fr, 'fr').languages, { fr, en, 'x-default': fr });
    }
});
