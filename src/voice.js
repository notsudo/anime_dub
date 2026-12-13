import { Tensor } from '@huggingface/transformers';

const STYLE_DIM = 256;
const SAMPLE_RATE = 24000;

// Each part is [voice table, weight]; weights should add up to 1.
export function blend(parts) {
  return parts[0][0].map((_, i) => parts.reduce((sum, [table, weight]) => sum + table[i] * weight, 0));
}

// kokoro-js only accepts its own voice names, so swap the style table it feeds the model.
// Pitch: speak slower by `ratio`, then label the audio with a faster sample rate.
// The length stays the same and the voice gets higher.
export function setVoice(tts, table, semitones = 0) {
  const ratio = 2 ** (semitones / 12);
  tts.generate_from_ids = async (input_ids, { speed = 1 } = {}) => {
    const tokens = Math.min(Math.max(input_ids.dims.at(-1) - 2, 0), 509);
    const style = table.slice(tokens * STYLE_DIM, (tokens + 1) * STYLE_DIM);
    const { waveform } = await tts.model({
      input_ids,
      style: new Tensor('float32', style, [1, STYLE_DIM]),
      speed: new Tensor('float32', [speed / ratio], [1]),
    });
    return { audio: waveform.data, sampling_rate: Math.round(SAMPLE_RATE * ratio) };
  };
}
