import assert from 'node:assert/strict';
import test from 'node:test';
import { delivery } from './delivery.js';

test('delivery uses the punctuation at the end of a part', () => {
  assert.deepEqual(delivery('Look out!”  '), { speed: 1.1, pause: 0.14 });
  assert.deepEqual(delivery('You did what?!'), { speed: 1.1, pause: 0.14 });
  assert.deepEqual(delivery('(Are you sure?)'), { speed: 0.98, pause: 0.32 });
  assert.deepEqual(delivery('I thought…’'), { speed: 0.92, pause: 0.52 });
  assert.deepEqual(delivery('And then...'), { speed: 0.92, pause: 0.52 });
  assert.deepEqual(delivery('Wait! I found it.'), { speed: 1, pause: 0.1 });
  assert.deepEqual(delivery('Then she turned,'), { speed: 1, pause: 0.1 });
});
