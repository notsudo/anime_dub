# anime_dub

Project note and Build Brief: `~/Documents/Brain/Notes/anime_dub.md`. Read it before planning a feature.

- `src/voice.js`: voice blending and pitch, shared by the samples script and the extension.
- `src/panel.js` (the page: playback, speed) asks `src/worker.js` (Kokoro) for one part at a time. `src/split.js` makes the parts.
- `src/delivery.js` picks speed and pause per part. The portrait is inline SVG in `panel.html`, driven by `data-state` on `body`. She is always an adult.
- `npm run build` writes `dist/`, which is what Chrome loads. `npm test` runs the splitter tests.
- The voice is an original mix of Kokoro's stock voices: adult woman, normal tone. Never clone or imitate a real person.
- `npm run samples`: renders the voice options to `samples/` (not committed).
- Extension code must all be bundled. Only model weights may be downloaded at runtime (Chrome Web Store rule).
