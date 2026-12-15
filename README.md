# Mira

The code for Mira, a Chrome extension. The repository keeps its old name, anime_dub.

A Chrome extension that reads text aloud in a warm, lively anime-style voice. Highlight text on a page, right-click and choose **Read with Mira**, or click the toolbar icon, paste text and press Play. She keeps reading after the popup closes, and you can change the speed while she's talking. If you'd rather keep the controls open, right-click the icon and choose **Open side panel**. Free, and it runs on your own computer.

![Mira's popup reading a short story out loud, with Play, Stop and speed buttons](store/screenshot-1.png)

## Install

Needs Node 24 and Chrome 123 or newer.

```bash
npm install
npm run build
```

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose the `dist` folder.
3. Click the Mira icon in the toolbar, or highlight some text and right-click it.

After a new build, click the reload arrow on Mira in `chrome://extensions`, or the right-click menu may be missing.

Right after you install it, it downloads the voice model from Hugging Face, once: about 330 MB, or about 90 MB on computers without WebGPU. After that it works offline. Your text never leaves your computer: the extension is only able to contact Hugging Face, where the voice comes from. See [PRIVACY.md](PRIVACY.md).

## Develop

- `npm test` runs the tests.
- `npm run package` makes the zip for the Chrome Web Store. The text and pictures for its page are in `store/`.
- `npm run samples` writes voice samples to `samples/`.
- The voice mix and pitch are at the top of `src/voice.js`.

## Built on

- [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) and [kokoro-js](https://github.com/hexgrad/kokoro), Apache-2.0
- [phonemizer](https://github.com/xenova/phonemizer.js), Apache-2.0, which includes [espeak-ng](https://github.com/espeak-ng/espeak-ng), GPL-3.0-or-later

The character is an original design, made with Google Antigravity's image generator.

Everything inside, with its licenses: [public/licenses/README.txt](public/licenses/README.txt).

License: GPL-3.0.
