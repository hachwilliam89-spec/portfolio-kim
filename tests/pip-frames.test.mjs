import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFrameTrack } from '../features/pip/animation/frame-track.ts';

test('La séquence de Pip reste locale et les poses figées ne réveillent pas les abonnés', () => {
    const track = createFrameTrack();
    let draws = 0;
    const stop = track.subscribe(() => draws++);
    track.setFrame({ pose: 'edge', index: 4 });
    track.setFrame(previous => ({ ...previous, index: previous.index + 1 }));
    track.setFrame(previous => previous);
    assert.deepEqual(track.read(), { pose: 'edge', index: 5 });
    assert.equal(draws, 2);
    stop();
    track.setFrame({ pose: 'idle', index: 0 });
    assert.equal(draws, 2);
    assert.notEqual(createFrameTrack().read(), track.read());
});
