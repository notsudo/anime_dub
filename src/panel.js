// The popup and the side pane: a remote control for src/player.js, which makes and plays the sound.
const $ = (id) => document.getElementById(id);
const [text, toggle, toggleLabel, stop, speed, speedValue, status] = ['text', 'toggle', 'toggle-label', 'stop', 'speed', 'speed-value', 'status'].map($);
const presets = document.querySelectorAll('.presets button');
const send = (type, data) => chrome.runtime.sendMessage({ to: 'background', type, ...data }).catch(console.error);

// What was typed here, kept apart from what she's reading. It's in memory only, and gone when Chrome closes.
let { draft } = await chrome.storage.session.get('draft');
chrome.storage.session.onChanged.addListener((changes) => {
  if (!changes.draft) return;
  draft = changes.draft.newValue;
  if (state === 'idle' && !document.hasFocus()) text.value = draft; // typed in the popup while the pane is open, or the other way round
});

let state; // unknown until the player answers

chrome.runtime.onMessage.addListener((update) => {
  if (update.to !== 'view') return;
  const { audible, message } = update;
  const before = state;
  state = update.state;
  document.body.dataset.state = state === 'playing' && !audible ? 'idle' : state;
  toggleLabel.textContent = { idle: 'Play', playing: 'Pause', paused: 'Resume' }[state];
  toggle.classList.toggle('pauses', state === 'playing'); // picks the icon
  if (state === 'idle' && document.activeElement === stop) toggle.focus(); // a disabled button would drop the keyboard's place
  stop.disabled = state === 'idle';
  text.readOnly = state !== 'idle';
  status.ariaLive = /%/.test(message) ? 'off' : 'polite'; // don't have a screen reader say every percent
  if (status.textContent !== message) status.textContent = message;
  // Leave the box and the slider alone while they're being used here.
  if (state !== 'idle') text.value = update.text;
  else if (before !== 'idle') text.value = draft ?? update.text;
  if (!before || !document.hasFocus() || document.activeElement !== speed) showSpeed(update.speed);
});

function showSpeed(value) {
  speed.value = value;
  speedValue.textContent = `${speed.valueAsNumber}x`;
  for (const preset of presets) preset.ariaPressed = String(Number(preset.value) === speed.valueAsNumber);
}

function pickSpeed(value) {
  showSpeed(value);
  send('speed', { speed: speed.valueAsNumber });
}

text.oninput = () => {
  draft = text.value;
  chrome.storage.session.set({ draft }).catch(console.error);
};
toggle.onclick = (event) => {
  if (event.detail > 1) return; // the second half of a double click would pause what the first one started
  send({ playing: 'pause', paused: 'resume' }[state] ?? 'play', { text: text.value });
};
stop.onclick = () => send('stop');
speed.oninput = () => pickSpeed(speed.value);
for (const preset of presets) preset.onclick = () => pickSpeed(preset.value);

if (location.search === '?popup') document.body.classList.add('popup');
send('hello'); // opens the player if needed, which starts loading the voice
