import { split } from './split.js';

const AHEAD = 2; // chunks made in advance, so there's no gap between sentences
const PREPARING = 'Getting the voice ready. Give me a moment.';
const IDLE_LIMIT = 5 * 60 * 1000; // then close, because the loaded voice takes a lot of memory

const audio = new Audio();
const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });

let run = 0;
let chunks = [];
let clips = []; // blob URLs, by chunk
let asked = 0; // chunks sent to the worker
let at = 0; // chunk being played
let state = 'idle'; // idle | playing | paused
let audible = false;
let pending = PREPARING;
let message = 'Getting my voice ready. Your text stays on this computer.';
let badge = '';
let source = ''; // the whole text, for a popup or pane that opens later
let idleTimer;
let lastPercent;

function show(next, nextMessage = message) {
  state = next;
  message = nextMessage;
  if (next !== 'playing') audible = false;
  if (next === 'idle') badge = '';
  clearTimeout(idleTimer);
  if (next === 'idle') idleTimer = setTimeout(() => window.close(), IDLE_LIMIT);
  publish();
}

function publish() {
  const update = { to: 'view', state, audible, message, badge, text: source, speed: audio.defaultPlaybackRate };
  chrome.runtime.sendMessage(update).catch(console.error);
}

const reading = () => `Reading part ${at + 1} of ${chunks.length}. Here we go.`;

function askAhead() {
  while (asked < chunks.length && asked <= at + AHEAD) {
    worker.postMessage({ run, index: asked, text: chunks[asked] });
    asked++;
  }
}

function playClip() {
  audio.src = clips[at];
  if (state === 'playing') {
    badge = String(at + 1);
    show(state, reading());
    playAudio();
  }
}

function playAudio() {
  const activeRun = run;
  audio.play().catch((error) => {
    if (activeRun === run && error.name !== 'AbortError') fail(error.message);
  });
}

function reset(message) {
  run++;
  worker.postMessage({ run }); // drops anything still waiting
  audio.pause();
  clips.forEach((url) => URL.revokeObjectURL(url));
  [chunks, clips, asked, at] = [[], [], 0, 0];
  show('idle', message);
}

function fail(message) {
  console.error(message);
  reset("I couldn't load or play the voice. Check your internet connection, then press Play to try again.");
  badge = '!'; // visible even with no popup or pane open
  publish();
}

function play(text) {
  source = text;
  chunks = split(text);
  if (!chunks.length) return show('idle', 'Paste some text first. I’m good, but I can’t read a blank page.');
  pending = PREPARING;
  badge = '…';
  show('playing', pending);
  askAhead();
}

function setSpeed(speed) {
  // defaultPlaybackRate too, because loading the next clip resets playbackRate to it.
  audio.playbackRate = audio.defaultPlaybackRate = speed;
  localStorage.speed = speed;
}
setSpeed(Number(localStorage.speed ?? 1));

const commands = {
  hello: publish,
  read: ({ text }) => {
    if (state !== 'idle') reset();
    play(text);
  },
  // Each of these does nothing in the wrong state, so a double click is harmless.
  play: ({ text }) => {
    if (state === 'idle') play(text);
  },
  pause: () => {
    if (state !== 'playing') return;
    audio.pause();
    show('paused', 'Paused. Taking a breather.');
  },
  resume: () => {
    if (state !== 'paused') return;
    show('playing', clips[at] ? reading() : pending);
    if (clips[at]) playAudio();
  },
  stop: () => reset('Stopped. Ready when you are.'),
  speed: ({ speed }) => {
    setSpeed(speed);
    publish();
  },
};

chrome.runtime.onMessage.addListener((message, sender, answer) => {
  if (message.to !== 'player') return;
  answer(true); // tells public/background.js that it got here
  commands[message.type](message);
});

audio.onplaying = () => {
  if (state === 'idle' || audio.paused || audio.ended) return;
  audible = true;
  badge = String(at + 1);
  show('playing', reading());
};

// Chrome can pause the sound itself, for example with the keyboard's play/pause key. Keep up with it.
audio.onpause = () => {
  if (audible && audio.paused && !audio.ended) commands.pause();
};

audio.onwaiting = () => {
  audible = false;
  show(state);
};

audio.onended = () => {
  audible = false;
  URL.revokeObjectURL(clips[at]);
  at++;
  if (at === chunks.length) return reset('Done. That’s the last page.');
  pending = 'Getting the next part ready.';
  show(state, state === 'playing' && !clips[at] ? pending : undefined);
  askAhead();
  if (clips[at]) playClip();
};

worker.onerror = (event) => fail(event.message);
worker.onmessage = ({ data }) => {
  if (data.type === 'progress') {
    const percent = Math.round((100 * data.loaded) / data.total);
    if (percent === lastPercent) return;
    lastPercent = percent;
    if (state !== 'idle') badge = `${percent}%`;
    pending = `Loading the voice: ${percent}% of ${Math.round(data.total / 1e6)} MB. You only download it once.`;
    if (state !== 'paused') show(state, pending);
    return;
  }
  if (data.type === 'ready') {
    pending = PREPARING;
    if (state !== 'idle') badge = '…';
    if (state !== 'paused') show(state, state === 'idle' ? 'Ready when you are. Your text stays on this computer.' : pending);
    return;
  }
  if (data.run !== run) return;
  if (data.type === 'error') return fail(data.message);
  clips[data.index] = URL.createObjectURL(data.blob);
  if (data.index === at) playClip();
};

show('idle');
