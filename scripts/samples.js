// Writes the same paragraph in 4 voices to samples/, to choose one by ear.
import { mkdir, readFile } from 'node:fs/promises';
import { RawAudio } from '@huggingface/transformers';
import { KokoroTTS } from 'kokoro-js';
import { blend, setVoice } from '../src/voice.js';

const TEXT = [
  "Hey, you're back. Get comfortable, and I'll read to you for a while.",
  'The rain had been falling since noon, tapping softly against the window of the little bookshop.',
  'She turned the page, smiled, and read the next line out loud.',
  "Don't rush. We have all evening, and there are so many stories left.",
];

const load = async (name) => {
  const file = await readFile(new URL(`../node_modules/kokoro-js/voices/${name}.bin`, import.meta.url));
  return new Float32Array(new Uint8Array(file).buffer);
};
const [heart, bella, kore] = await Promise.all(['af_heart', 'af_bella', 'af_kore'].map(load));

// A grown woman's normal speaking tone: no whisper voice (af_nicole) and no raised pitch, which sounds like a child.
const SAMPLES = {
  '9-heart-natural': [heart, 0],
  '10-bella-natural': [bella, 0],
  '11-heart-bella-low': [blend([[heart, 0.5], [bella, 0.5]]), -1],
  '12-heart-kore-low': [blend([[heart, 0.6], [kore, 0.4]]), -1],
};

await mkdir('samples', { recursive: true });
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });

for (const [name, [table, semitones]] of Object.entries(SAMPLES)) {
  setVoice(tts, table, semitones);
  const chunks = [];
  let rate;
  for (const sentence of TEXT) {
    const { audio, sampling_rate } = await tts.generate(sentence);
    rate = sampling_rate;
    chunks.push(audio, new Float32Array(rate * 0.25));
  }
  const all = new Float32Array(chunks.reduce((n, c) => n + c.length, 0));
  let at = 0;
  for (const chunk of chunks) {
    all.set(chunk, at);
    at += chunk.length;
  }
  await new RawAudio(all, rate).save(`samples/${name}.wav`);
  console.log(`${name}: ${(all.length / rate).toFixed(1)}s`);
}
