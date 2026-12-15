# Chrome Web Store listing

Copy each part into the same field in the [Developer Dashboard](https://chrome.google.com/webstore/devconsole). The title and the short summary come from `public/manifest.json`.

## Package

Upload `mira.zip` (`npm run package` makes it).

## Store listing tab

**Description**

```
Mira reads text aloud in a warm, lively anime-style voice. It's free, and the voice runs on your own computer.

HOW TO USE IT
• Highlight text on a page, right-click and choose "Read with Mira".
• Or click the toolbar icon, paste your text and press Play.
• She keeps reading after the popup closes, so you can get back to what you were doing.
• Want the controls to stay open? Right-click the icon and choose "Open side panel".

WHAT YOU GET
• A natural grown-up voice that gets livelier with the text and pauses like a person would.
• Speed from 0.5x to 3x, with 1x, 2x and 3x buttons. Change it while she's talking.
• Pause, resume and stop whenever you like.
• An anime character who talks while she reads and rests when you pause.

YOUR TEXT STAYS WITH YOU
Your text never leaves your computer. No account, no ads, no tracking. Mira only uses the text you give it, and it can't read the pages you visit.

GOOD TO KNOW
• Right after you install it, it downloads the voice from Hugging Face, once. That's about 330 MB, or about 90 MB on computers without WebGPU. After that it works offline.
• It reads English.
• It works best on a computer with a decent graphics card. Without one it still works, with short gaps at high speeds.
• The voice is computer-made. It doesn't copy a real person.

Mira is open source (GPL-3.0): https://github.com/notsudo/anime_dub
```

**Category:** Accessibility

**Language:** English

**Store icon:** `public/icons/128.png`

**Screenshots, in this order:** `store/screenshot-1.png` to `store/screenshot-4.png`

**Small promo tile:** `store/promo-small.png`

**Homepage URL:** `https://github.com/notsudo/anime_dub`

**Support URL:** `https://github.com/notsudo/anime_dub/issues`

**Mature content:** No

## Privacy tab

**Single purpose**

```
Reads text aloud. The user highlights text on a page or pastes it, and the extension speaks it with a voice that runs on their own computer.
```

**Why it needs `contextMenus`**

```
Adds "Read with Mira" to the right-click menu for highlighted text, and "Open side panel" to the right-click menu of the toolbar icon. Chrome passes the highlighted text to the extension only when the user clicks the menu item.
```

**Why it needs `offscreen`**

```
Makes and plays the speech in a hidden page, so reading continues after the popup closes. A service worker can't play sound or run the voice model in a worker. The page closes 30 minutes after the reading ends.
```

**Why it needs `sidePanel`**

```
Shows the same controls as the popup in Chrome's side panel, for people who want them to stay open. The user opens it from the right-click menu of the toolbar icon.
```

**Why it needs `storage`**

```
Keeps the text the user typed while the popup is closed, using chrome.storage.session. It stays in memory on the user's computer and is gone when Chrome closes.
```

**Remote code:** No, I am not using remote code.

If they ask for details:

```
All JavaScript and WebAssembly is inside the package. The only downloads are data files for the voice model (weights, tokenizer and JSON config) from one fixed version on huggingface.co. The content security policy blocks every other website and only runs scripts from the package.
```

**What user data do you collect:** tick **Website content** only.

Nothing is sent to us, but Google's rules count text taken from a page as user data even when it stays on the computer, and the privacy policy says the same.

**Certifications:** all three are true, so tick them.

**Privacy policy URL:** `https://github.com/notsudo/anime_dub/blob/main/PRIVACY.md`

## Distribution tab

Free, public, all regions.

## Test instructions tab

```
No account needed.
1. Highlight a paragraph of English text on any page, right-click and choose "Read with Mira".
2. Right after install, it downloads the voice (about 330 MB, or 90 MB without WebGPU). Open the popup to see the progress.
3. She starts reading. Click the toolbar icon to pause, stop or change the speed.
```

## Before you press Submit

1. The repository must be public. Until then the source link, the privacy policy and the support page show an error to everyone else, and Google rejects a privacy link that doesn't open.
2. The version needs a tag on GitHub (`git tag v0.5.3 && git push origin v0.5.3`), because the license notes point to it.
3. Google asks for a developer account (a one-time fee), a checked contact email and 2-step login. You can't change the account's email later, so Google suggests a separate one.
4. Google asks if you're a "trader" under EU law. Answer that yourself: it's about whether you publish this as a business.
