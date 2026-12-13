// The popup and the side pane: a remote control for src/player.js, which makes and plays the sound.
const $ = (id) => document.getElementById(id);
const [text, toggle, stop, speed, speedValue, status] = ['text', 'toggle', 'stop', 'speed', 'speed-value', 'status'].map($);
const send = (type, data) => chrome.runtime.sendMessage({ to: 'background', type, ...data }).catch(console.error);

let first = true;

chrome.runtime.onMessage.addListener((update) => {
  if (update.to !== 'view') return;
  const { state, audible, message } = update;
  document.body.dataset.state = state === 'playing' && !audible ? 'idle' : state;
  toggle.textContent = { idle: 'Play', playing: 'Pause', paused: 'Resume' }[state];
  stop.disabled = state === 'idle';
  text.readOnly = state !== 'idle';
  if (status.textContent !== message) status.textContent = message;
  // Leave the box and the slider alone while they're being used here.
  if ((first && !text.value) || state !== 'idle') text.value = update.text;
  if (first || document.activeElement !== speed) showSpeed(update.speed);
  first = false;
});

function showSpeed(value) {
  speed.value = value;
  speedValue.textContent = `${speed.valueAsNumber}x`;
}

text.oninput = () => send('draft', { text: text.value });
toggle.onclick = () => send('toggle', { text: text.value });
stop.onclick = () => send('stop');
speed.oninput = () => {
  showSpeed(speed.value);
  send('speed', { speed: speed.valueAsNumber });
};

if (location.search === '?popup') document.body.classList.add('popup');
send('hello'); // opens the player if needed, which starts loading the voice
