# anime_dub

A Chrome extension that reads text aloud in a warm, lively anime-style voice. Paste text in the side panel, press Play, and change the speed while she's talking. Free, and it runs on your own computer.

## Install

Needs Node 24 and Chrome 116 or newer.

```bash
npm install
npm run build
```

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose the `dist` folder.
3. Click the anime_dub icon in the toolbar.

The first Play downloads the voice model from Hugging Face, once: about 330 MB, or about 90 MB on computers without WebGPU. After that it works offline. Your text never leaves your computer.

## Develop

- `npm test` checks how text is split into parts.
- `npm run samples` writes voice samples to `samples/`.
- The voice mix and pitch are at the top of `src/voice.js`.

## Built on

- [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) and [kokoro-js](https://github.com/hexgrad/kokoro), Apache-2.0
- [phonemizer](https://github.com/xenova/phonemizer.js), which includes [espeak-ng](https://github.com/espeak-ng/espeak-ng), GPL-3.0

License: GPL-3.0.
