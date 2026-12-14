import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

mock.timers.enable({ apis: ['setTimeout'] });
mock.method(console, 'warn', () => {});
mock.method(console, 'error', () => {});

const voices = [];
let view;
let command;

globalThis.window = { close() {} };
globalThis.localStorage = {};
globalThis.Audio = class {
  play = async () => {};
  pause() {}
};
globalThis.Worker = class {
  asked = [];
  constructor() {
    voices.push(this);
  }
  postMessage(data) {
    if (data.text) this.asked.push(data);
  }
  terminate() {
    this.stopped = true;
  }
};
globalThis.chrome = {
  runtime: {
    sendMessage: async (update) => (view = update),
    onMessage: { addListener: (listen) => (command = (type, more) => listen({ to: 'player', type, ...more }, null, () => {})) },
  },
};
await import('./player.js');

const parts = (voice) => voice.asked.map(({ index }) => index);
const answer = (voice, index) => voice.onmessage({ data: { type: 'audio', run: voice.asked.at(-1).run, index, blob: new Blob() } });
const text = Array.from({ length: 6 }, (_, i) => `This is sentence number ${i} and it is long enough.`).join(' ');

test('a frozen voice is started again at the part it owed, and gives up after three freezes', () => {
  command('read', { text });
  answer(voices[0], 0);
  assert.deepEqual(parts(voices[0]), [0, 1, 2]);

  mock.timers.tick(29_000);
  answer(voices[0], 1); // slow, but alive
  mock.timers.tick(29_000);
  assert.equal(voices.length, 1);

  mock.timers.tick(1_000);
  assert.equal(voices.length, 2);
  assert.ok(voices[0].stopped);
  assert.deepEqual(parts(voices[1]), [2]);
  assert.match(view.message, /Reading part 1 of 6/); // the parts already made keep playing

  mock.timers.tick(60_000);
  mock.timers.tick(120_000);
  const fresh = voices.at(-1);
  fresh.onmessage({ data: { type: 'ready' } }); // doesn't hide the error
  assert.equal(view.state, 'idle');
  assert.equal(view.badge, '!');
  assert.match(view.message, /keeps freezing/);

  // The next Play starts with a fresh voice and full patience.
  command('play', { text });
  assert.deepEqual(parts(fresh), [0, 1, 2]);
  answer(fresh, 0);
  mock.timers.tick(30_000);
  assert.deepEqual(parts(voices.at(-1)), [1, 2]);
});

test('a voice that owes nothing is left alone', () => {
  command('read', { text: 'Only one sentence, but it is a long enough one.' });
  answer(voices.at(-1), 0);
  const before = voices.length;
  mock.timers.tick(200_000);
  assert.equal(voices.length, before);
});
