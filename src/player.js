import { split } from './split.js';

const AHEAD = 6; // chunks made in advance, enough to keep talking while a lost voice starts again
const PREPARING = 'Getting the voice ready. Give me a moment.';
const PATIENCE = 30 * 1000; // how long the voice may stay silent while it owes a part
const IDLE_LIMIT = 30 * 60 * 1000; // then close, because the loaded voice takes about 330 MB

const audio = new Audio();
let worker;
let loaded; // whether this worker's voice is ready to make parts
let patience = PATIENCE;
let restarts = 0; // since the last part arrived
let stuckTimer;

let run = 0;
let chunks = [];
let clips = []; // blob URLs, by chunk
let asked = 0; // chunks sent to the worker
let at = 0; // chunk being played
let state = 'idle'; // idle | playing | paused
let audible = false;
let pending = PREPARING;
let message = 'Getting my voice ready.\nYour text stays on this computer.';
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

function startVoice() {
  loaded = false;
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onerror = (event) => fail(event.message);
  worker.onmessage = hear;
}

// Carries on from the same part.
function restartVoice(reason) {
  console.warn(`The voice stopped. ${reason}`);
  worker.onmessage = null; // the new voice makes its missing parts again
  worker.terminate();
  worker = undefined;
  if (clips.length === asked) return; // it owed nothing (parts arrive in order), so wait until there's more to read
  if (restarts === 2) return fail('The voice stopped three times in a row.', 'The voice keeps freezing. Press Play to try again.');
  restarts++;
  preparing('The voice got stuck, so I’m starting it again.', '…');
  asked = clips.length;
  askAhead();
}

// The voice can also freeze without saying why, so don't wait for a part forever.
function watch() {
  const limit = loaded ? patience : 2 * patience; // loading can be slow the first time
  clearTimeout(stuckTimer);
  stuckTimer = setTimeout(() => {
    if (clips.length === asked) return;
    patience *= 2; // maybe it's only slow
    restartVoice(`It was silent for ${limit / 1000} seconds.`);
  }, limit);
}

// The message while the current part isn't made yet.
function preparing(next, nextBadge) {
  pending = next;
  if (clips[at] || badge === '!') return; // still reading a part made earlier, or showing an error
  if (state !== 'idle') badge = nextBadge;
  if (state !== 'paused') show(state, pending);
}

function askAhead() {
  if (asked === chunks.length) return;
  if (!worker) startVoice();
  if (clips.length === asked) watch();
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
  worker?.postMessage({ run }); // drops anything still waiting
  audio.pause();
  clips.forEach((url) => URL.revokeObjectURL(url));
  [chunks, clips, asked, at] = [[], [], 0, 0];
  show('idle', message);
}

const FAILED = "I couldn't load or play the voice. Check your internet connection, then press Play to try again.";

function fail(error, message = FAILED) {
  console.error(error);
  reset(message);
  badge = '!'; // visible even with no popup or pane open
  publish();
}

function play(text) {
  source = text;
  chunks = split(text);
  if (!chunks.length) return show('idle', 'Paste some text first. I’m good, but I can’t read a blank page.');
  [restarts, patience] = [0, PATIENCE];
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
  if (audio.src !== clips[at]) return; // a late event from text she's no longer reading
  audible = false;
  URL.revokeObjectURL(clips[at]);
  at++;
  if (at === chunks.length) return reset('Done. That’s the last page.');
  if (clips[at]) playClip();
  else preparing('Getting the next part ready.', '…');
  askAhead();
};

function hear({ data }) {
  if (data.type === 'ready') loaded = true;
  if (data.run === undefined || data.run === run) watch(); // not for pieces of stopped text
  if (data.type === 'working') return; // only a sign of life
  if (data.type === 'lost') return restartVoice(data.message);
  if (data.type === 'progress') {
    const percent = Math.round((100 * data.loaded) / data.total);
    if (percent === lastPercent) return;
    lastPercent = percent;
    preparing(`Loading the voice: ${percent}% of ${Math.round(data.total / 1e6)} MB.\nYou only download it once.`, `${percent}%`);
    return;
  }
  if (data.type === 'ready') return preparing(state === 'idle' ? 'Ready when you are.\nYour text stays on this computer.' : PREPARING, '…');
  if (data.run !== run) return;
  if (data.type === 'error' && state === 'idle') return show('idle', FAILED); // nobody asked yet (the download after install), so no alarming badge
  if (data.type === 'error') return fail(data.message);
  restarts = 0;
  clips[data.index] = URL.createObjectURL(data.blob);
  if (data.index === at) playClip();
}

startVoice();
show('idle');
