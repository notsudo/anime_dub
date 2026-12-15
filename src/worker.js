import { delivery } from './delivery.js';
import { env, RawAudio } from '@huggingface/transformers';
import { KokoroTTS } from 'kokoro-js';
import ortModule from '../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.mjs?url';
import ortWasm from '../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.wasm?url';
import heartUrl from '../node_modules/kokoro-js/voices/af_heart.bin?url';
import koreUrl from '../node_modules/kokoro-js/voices/af_kore.bin?url';
import { halve } from './split.js';
import { blend, KORE, SEMITONES, setVoice, TooLong } from './voice.js';

// Use the bundled runtime. The default is a CDN, which the Chrome Web Store doesn't allow.
const here = (path) => new URL(path, self.location.href).href;
env.backends.onnx.wasm.wasmPaths = { mjs: here(ortModule), wasm: here(ortWasm) };

// One exact version of the voice, so a change on Hugging Face can't reach anyone unchecked.
const VERSION = '1939ad2a8e416c0acfeecc08a694d14ef25f2231';
env.remotePathTemplate = `{model}/resolve/${VERSION}/`;

// Every version is a separate 326 MB download, so don't keep old ones. First make sure this one was
// saved: on a full disk it can load without being saved.
const savedUrls = async () => (await (await caches.open('transformers-cache')).keys()).map(({ url }) => url);
const isSaved = (urls, file) => urls.some((url) => url.endsWith(`${VERSION}/${file}`));

async function dropOldVersions(file) {
  const urls = await savedUrls();
  if (!isSaved(urls, file)) return;
  const cache = await caches.open('transformers-cache');
  for (const url of urls) if (!url.includes(VERSION)) await cache.delete(url);
}

const loadTable = async (url) => new Float32Array(await (await fetch(here(url))).arrayBuffer());

async function load() {
  const [heart, kore, gpu, urls] = await Promise.all([loadTable(heartUrl), loadTable(koreUrl), navigator.gpu?.requestAdapter(), savedUrls().catch(() => [])]);
  const weights = gpu ? 'onnx/model.onnx' : 'onnx/model_quantized.onnx';
  // Already saved, it only takes a few seconds to load, and a "326 MB" message would look like a new download.
  const downloading = !isSaved(urls, weights);
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
    // Not fp16: it's half the download, but on WebGPU it comes out garbled or silent.
    ...(gpu ? { device: 'webgpu', dtype: 'fp32' } : { device: 'wasm', dtype: 'q8' }),
    progress_callback: ({ status, file, loaded, total }) => {
      // Reading the saved files still counts as a sign of life for the watchdog in src/player.js.
      if (status === 'progress' && file.endsWith('.onnx')) postMessage(downloading ? { type: 'progress', loaded, total } : { type: 'working' });
    },
  });
  // macOS stops graphics work that slows down the rest of the Mac. Parts in the making would then never finish.
  if (gpu) (await env.backends.onnx.webgpu.device).lost.then(({ reason, message }) => postMessage({ type: 'lost', message: `${reason}: ${message}` }));
  setVoice(tts, blend([[heart, 1 - KORE], [kore, KORE]]), SEMITONES);
  await tts.generate('Hi.'); // the first run is slow, so get it over with before Play
  postMessage({ type: 'ready' });
  dropOldVersions(weights).catch(console.error);
  return tts;
}

let model;

// A failed load is forgotten, so the next Play tries again, even if she was stopped meanwhile.
function loadOnce() {
  const loading = load();
  loading.catch(() => {
    if (model === loading) model = undefined;
  });
  return loading;
}
let currentRun = 0;
let queue = Promise.resolve();

async function generate(tts, text, speed, run) {
  if (run !== currentRun) return { clips: [] }; // stopped, so don't make the other pieces
  try {
    const { audio, sampling_rate } = await tts.generate(text, { speed });
    if (run === currentRun) postMessage({ type: 'working', run }); // a part made in many pieces is slow, not frozen
    return { clips: [audio], sampling_rate };
  } catch (error) {
    const halves = halve(text);
    if (!(error instanceof TooLong) || halves.length < 2) throw error;
    const [a, b] = [await generate(tts, halves[0], speed, run), await generate(tts, halves[1], speed, run)];
    return { clips: [...a.clips, ...b.clips], sampling_rate: a.sampling_rate };
  }
}

async function speak({ run, index, text }) {
  if (run !== currentRun) return;
  try {
    model ??= loadOnce();
    const tts = await model;
    const { speed, pause } = delivery(text);
    const { clips, sampling_rate } = await generate(tts, text, speed, run);
    if (run !== currentRun) return;
    const length = clips.reduce((sum, clip) => sum + clip.length, 0);
    const padded = new Float32Array(length + Math.round(sampling_rate * pause));
    let end = 0;
    for (const clip of clips) {
      padded.set(clip, end);
      end += clip.length;
    }
    postMessage({ type: 'audio', run, index, blob: new RawAudio(padded, sampling_rate).toBlob() });
  } catch (error) {
    if (run !== currentRun) return; // stopped, so the voice may be fine: keep it loaded
    model = undefined; // let the next Play try again
    postMessage({ type: 'error', run, message: String(error?.message ?? error) });
  }
}

onmessage = ({ data }) => {
  currentRun = data.run;
  if (data.text) queue = queue.then(() => speak(data));
};

// Start loading as soon as the panel opens. If it fails, the next Play tries again.
model = loadOnce();
model.catch((error) => postMessage({ type: 'error', run: currentRun, message: String(error?.message ?? error) }));
