# anime_dub

Project note and Build Brief: `~/Documents/Brain/Notes/anime_dub.md`. Read it before planning a feature.

- `src/voice.js`: voice blending and pitch, shared by the samples script and the extension.
- `npm run samples`: renders the voice options to `samples/` (not committed).
- Extension code must all be bundled. Only model weights may be downloaded at runtime (Chrome Web Store rule).
