# anime_dub

A Chrome extension that reads text aloud in a soft, whispery anime-style voice. Free, and everything runs on your own computer.

Status: choosing the voice. The extension itself isn't built yet.

## Hear the voices

Needs Node 24.

```bash
npm install
npm run samples
```

This downloads the Kokoro model (about 326 MB, once) and writes 4 versions of the same paragraph to `samples/`.

## Built on

- [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) and [kokoro-js](https://github.com/hexgrad/kokoro), Apache-2.0
- [phonemizer](https://github.com/xenova/phonemizer.js), which includes [espeak-ng](https://github.com/espeak-ng/espeak-ng), GPL-3.0

License: GPL-3.0.
