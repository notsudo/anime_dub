import { env } from '@huggingface/transformers';
import { KokoroTTS } from 'kokoro-js';
import ortModule from '../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.mjs?url';
import ortWasm from '../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.wasm?url';
import heartUrl from '../node_modules/kokoro-js/voices/af_heart.bin?url';
import koreUrl from '../node_modules/kokoro-js/voices/af_kore.bin?url';
import { blend, KORE, SEMITONES, setVoice } from './voice.js';

// Use the bundled runtime. The default is a CDN, which the Chrome Web Store doesn't allow.
const here = (path) => new URL(path, self.location.href).href;
env.backends.onnx.wasm.wasmPaths = { mjs: here(ortModule), wasm: here(ortWasm) };

const loadTable = async (url) => new Float32Array(await (await fetch(here(url))).arrayBuffer());

async function load() {
  const [heart, kore, gpu] = await Promise.all([loadTable(heartUrl), loadTable(koreUrl), navigator.gpu?.requestAdapter()]);
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
    ...(gpu ? { device: 'webgpu', dtype: 'fp32' } : { device: 'wasm', dtype: 'q8' }),
    progress_callback: ({ status, file, loaded, total }) => {
      if (status === 'progress' && file.endsWith('.onnx')) postMessage({ type: 'progress', loaded, total });
    },
  });
  setVoice(tts, blend([[heart, 1 - KORE], [kore, KORE]]), SEMITONES);
  return tts;
}

let model;
let currentRun = 0;
let queue = Promise.resolve();

async function speak({ run, index, text }) {
  if (run !== currentRun) return;
  try {
    model ??= load();
    const tts = await model;
    if (run !== currentRun) return;
    // Playful delivery: a bit faster when excited.
    const audio = await tts.generate(text, { speed: text.includes('!') ? 1.08 : 1 });
    // A small beat after a question or a trailing "...", so the next line lands.
    const beat = /(\?|…|\.\.\.)["'”’)]*$/.test(text) ? 0.35 : 0.1;
    const padded = new Float32Array(audio.audio.length + Math.round(audio.sampling_rate * beat));
    padded.set(audio.audio);
    audio.audio = padded;
    postMessage({ type: 'audio', run, index, blob: audio.toBlob() });
  } catch (error) {
    model = undefined; // let the next Play try again
    postMessage({ type: 'error', run, message: String(error?.message ?? error) });
  }
}

onmessage = ({ data }) => {
  currentRun = data.run;
  if (data.text) queue = queue.then(() => speak(data));
};
