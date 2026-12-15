# anime_dub

Project note and Build Brief: `~/Documents/Brain/Notes/anime_dub.md`. Read it before planning a feature.

- `src/voice.js`: voice blending and pitch, shared by the samples script and the extension.
- `src/player.js` runs in a hidden offscreen page (`player.html`): playback, speed and state. It asks `src/worker.js` (Kokoro) for one part at a time. If the voice owes a part and stays silent (it reports every finished piece) for 30 seconds (60 while loading), `watch()` starts a new worker at that part. `src/split.js` makes the parts.
- `src/panel.js` is only a remote control, used by both the popup and the side pane (`panel.html`). Its commands go through `public/background.js`, which opens the player when needed.
- `src/delivery.js` picks speed and pause per part. The portrait is three stacked images in `src/character/` (base, closed eyes, open mouth), driven by `data-state` on `body`. The full-size originals are in `art/`: to change her, edit `art/base.jpg` so the layers still line up. She is always an adult.
- Look: every colour comes from her picture (hair, cardigan, eyes) and is a variable at the top of `src/panel.css`. No blue and no orange. Status messages are shown as anime subtitles over the portrait.
- macOS can stop her graphics work when the Mac is busy ("Impacting Interactivity"). The worker then posts `lost` and the player restarts it at once.
- The manifest's content security policy only lets the extension reach Hugging Face. The voice model is pinned to one version in `src/worker.js` (`VERSION`).
- `npm run build` writes `dist/`, which is what Chrome loads. `npm test` runs the tests.
- The extension is called Mira everywhere people see it. The repository and folder keep the name anime_dub.
- `npm run package` writes `mira.zip` for the Chrome Web Store. Raise the version in `public/manifest.json` first, and push a tag for it (like `v0.5.1`), because the license notes point to it. It stops if the library's CDN address is back in the code, because reviewers reject that.
- `store/listing.md` has the text for every field in the store's dashboard. `PRIVACY.md`, the listing and the app must always say the same thing.
- The voice is an original mix of Kokoro's stock voices: adult woman, normal tone. Never clone or imitate a real person.
- `npm run samples`: renders the voice options to `samples/` (not committed).
- Extension code must all be bundled. Only the model's data files (weights and JSON config) may be downloaded at runtime, never code (Chrome Web Store rule).
