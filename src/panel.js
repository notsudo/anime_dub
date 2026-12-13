import { split } from './split.js';

const AHEAD = 2; // chunks made in advance, so there's no gap between sentences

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

function show(next, message = '') {
  state = next;
  toggle.textContent = { idle: 'Play', playing: 'Pause', paused: 'Resume' }[next];
  stop.disabled = next === 'idle';
  text.readOnly = next !== 'idle';
  status.textContent = message;
}

function askAhead() {
  while (asked < chunks.length && asked <= at + AHEAD) {
    worker.postMessage({ run, index: asked, text: chunks[asked] });
    asked++;
  }
}

function playClip() {
  audio.src = clips[at];
  if (state === 'playing') audio.play().catch((error) => error.name !== 'AbortError' && fail(error.message));
  status.textContent = `Reading part ${at + 1} of ${chunks.length}`;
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
  reset("The voice couldn't load or play. Check your internet connection and press Play to try again.");
}

toggle.onclick = () => {
  if (state === 'playing') {
    audio.pause();
    show('paused', 'Paused');
  } else if (state === 'paused') {
    show('playing', `Reading part ${at + 1} of ${chunks.length}`);
    if (clips[at]) audio.play();
  } else {
    chunks = split(text.value);
    if (!chunks.length) return show('idle', 'Paste some text first.');
    show('playing', 'Getting the voice ready…');
    askAhead();
  }
};

stop.onclick = () => reset('Stopped');

speed.oninput = () => {
  // defaultPlaybackRate too, because loading the next clip resets playbackRate to it.
  audio.playbackRate = audio.defaultPlaybackRate = speed.valueAsNumber;
  speedValue.textContent = `${speed.valueAsNumber}x`;
  localStorage.speed = speed.value;
};
speed.value = localStorage.speed ?? 1;
speed.oninput();

audio.onended = () => {
  URL.revokeObjectURL(clips[at]);
  at++;
  if (at === chunks.length) return reset('Done');
  askAhead();
  if (clips[at]) playClip();
};

worker.onerror = (event) => fail(event.message);
worker.onmessage = ({ data }) => {
  if (data.type === 'progress') {
    const percent = Math.round((100 * data.loaded) / data.total);
    if (state !== 'idle') status.textContent = percent < 100 ? `Loading the voice: ${percent}%` : 'Getting the voice ready…';
    return;
  }
  if (data.run !== run) return;
  if (data.type === 'error') return fail(data.message);
  clips[data.index] = URL.createObjectURL(data.blob);
  if (data.index === at) playClip();
};
