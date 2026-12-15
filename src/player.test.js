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
let audio;
globalThis.Audio = class {
  constructor() {
    audio = this;
  }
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
const ready = (voice) => voice.onmessage({ data: { type: 'ready' } });
const text = Array.from({ length: 6 }, (_, i) => `This is sentence number ${i} and it is long enough.`).join(' ');

test('a failed download right after install says so, without a warning badge', () => {
  voices[0].onmessage({ data: { type: 'error', run: 0, message: 'offline' } });
  assert.equal(view.badge, '');
  assert.match(view.message, /couldn't load/);
});

test('a frozen voice is started again at the part it owed, and gives up after three freezes', () => {
  command('read', { text });
  mock.timers.tick(59_000); // loading may take longer than making a part
  assert.equal(voices.length, 1);
  ready(voices[0]);
  answer(voices[0], 0);
  assert.deepEqual(parts(voices[0]), [0, 1, 2, 3, 4, 5]);

  mock.timers.tick(29_000);
  answer(voices[0], 1); // slow, but alive
  mock.timers.tick(29_000);
  assert.equal(voices.length, 1);

  mock.timers.tick(1_000);
  assert.equal(voices.length, 2);
  assert.ok(voices[0].stopped);
  assert.deepEqual(parts(voices[1]), [2, 3, 4, 5]);
  assert.match(view.message, /Reading part 1 of 6/); // the parts already made keep playing

  mock.timers.tick(120_000);
  mock.timers.tick(240_000);
  assert.equal(view.state, 'idle');
  assert.equal(view.badge, '!');
  assert.match(view.message, /keeps freezing/);

  // The next Play starts with a fresh voice and full patience.
  command('play', { text });
  const fresh = voices.at(-1);
  ready(fresh);
  assert.deepEqual(parts(fresh), [0, 1, 2, 3, 4, 5]);
  answer(fresh, 0);
  mock.timers.tick(30_000);
  assert.deepEqual(parts(voices.at(-1)), [1, 2, 3, 4, 5]);
});

test('a voice that owes nothing is left alone', () => {
  command('read', { text: 'Only one sentence, but it is a long enough one.' });
  answer(voices.at(-1), 0);
  const before = voices.length;
  mock.timers.tick(200_000);
  assert.equal(voices.length, before);
});

test('a late "ended" from the old text does not skip the first part of the new one', () => {
  command('read', { text });
  answer(voices.at(-1), 0);
  command('read', { text });
  audio.onended();
  answer(voices.at(-1), 0);
  assert.match(view.message, /Reading part 1 of 6/);
  audio.onended();
  assert.equal(view.badge, '…'); // part 2 isn't made yet
  assert.match(view.message, /next part/);
});

test('a part made in many pieces is not mistaken for a frozen voice', () => {
  command('read', { text });
  const before = voices.length;
  ready(voices.at(-1));
  const { run } = voices.at(-1).asked.at(-1);
  for (let piece = 0; piece < 5; piece++) {
    mock.timers.tick(29_000);
    voices.at(-1).onmessage({ data: { type: 'working', run } });
  }
  assert.equal(voices.length, before);
  mock.timers.tick(15_000);
  voices.at(-1).onmessage({ data: { type: 'working', run: run - 1 } }); // from stopped text, so no sign of life
  mock.timers.tick(15_000); // silent for too long after all
  assert.equal(voices.length, before + 1);
  command('stop');
});

test('when the graphics card drops out, the voice starts again at once', () => {
  command('read', { text });
  answer(voices.at(-1), 0);
  const lost = () => voices.at(-1).onmessage({ data: { type: 'lost', message: 'test' } });
  const before = voices.length;
  lost();
  assert.equal(voices.length, before + 1);
  assert.deepEqual(parts(voices.at(-1)), [1, 2, 3, 4, 5]);
  assert.match(view.message, /Reading part 1 of 6/); // part 1 keeps playing
  command('stop');
  lost(); // with nothing to read, it doesn't start again until it's needed
  assert.equal(voices.length, before + 1);
  assert.equal(view.state, 'idle');
  command('play', { text });
  assert.equal(voices.length, before + 2);
  assert.deepEqual(parts(voices.at(-1)), [0, 1, 2, 3, 4, 5]);
});
