import { split } from './split.js';

const AHEAD = 2; // chunks made in advance, so there's no gap between sentences
const PREPARING = 'Getting the voice ready. Give me a moment.';

const $ = (id) => document.getElementById(id);
const [text, toggle, stop, speed, speedValue, status] = ['text', 'toggle', 'stop', 'speed', 'speed-value', 'status'].map($);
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

function show(next, message) {
  state = next;
  if (next !== 'playing') audible = false;
  document.body.dataset.state = next === 'playing' && !audible ? 'idle' : next;
  toggle.textContent = { idle: 'Play', playing: 'Pause', paused: 'Resume' }[next];
  stop.disabled = next === 'idle';
  text.readOnly = next !== 'idle';
  if (message !== undefined) status.textContent = message;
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
}

toggle.onclick = () => {
  if (state === 'playing') {
    audio.pause();
    show('paused', 'Paused. Taking a breather.');
  } else if (state === 'paused') {
    show('playing', clips[at] ? reading() : pending);
    if (clips[at]) playAudio();
  } else {
    chunks = split(text.value);
    if (!chunks.length) return show('idle', 'Paste some text first. I’m good, but I can’t read a blank page.');
    pending = PREPARING;
    show('playing', pending);
    askAhead();
  }
};

stop.onclick = () => reset('Stopped. Ready when you are.');

speed.oninput = () => {
  // defaultPlaybackRate too, because loading the next clip resets playbackRate to it.
  audio.playbackRate = audio.defaultPlaybackRate = speed.valueAsNumber;
  speedValue.textContent = `${speed.valueAsNumber}x`;
  localStorage.speed = speed.value;
};
speed.value = localStorage.speed ?? 1;
speed.oninput();

audio.onplaying = () => {
  if (state !== 'playing' || audio.paused || audio.ended) return;
  audible = true;
  show(state);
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
    pending = `Loading the voice: ${percent}% of ${Math.round(data.total / 1e6)} MB. You only download it once.`;
    if (state !== 'paused') show(state, pending);
    return;
  }
  if (data.type === 'ready') {
    pending = PREPARING;
    if (state !== 'paused') show(state, state === 'idle' ? 'Ready when you are. Your text stays on this computer.' : pending);
    return;
  }
  if (data.run !== run) return;
  if (data.type === 'error') return fail(data.message);
  clips[data.index] = URL.createObjectURL(data.blob);
  if (data.index === at) playClip();
};

// Text sent by the right-click menu in this window (see public/background.js).
const { id: windowId } = await chrome.windows.getCurrent();
const key = `read-${windowId}`;

function readSelection(selection) {
  if (!selection) return;
  chrome.storage.session.remove(key);
  if (state !== 'idle') reset();
  text.value = selection;
  toggle.click();
}

chrome.storage.session.onChanged.addListener((changes) => readSelection(changes[key]?.newValue));
readSelection((await chrome.storage.session.get(key))[key]);
