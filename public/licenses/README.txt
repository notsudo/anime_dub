anime_dub
Copyright (C) 2026 notsudo

This program is free software: you can redistribute it and/or modify it under
the terms of the GNU General Public License, version 3, as published by the
Free Software Foundation. It comes with NO WARRANTY. See GPL-3.0.txt.

Complete source code, including how to build it:
https://github.com/notsudo/anime_dub
Every version in the Chrome Web Store has a tag there, like v0.5.1.


What it is built on
-------------------

kokoro-js 1.2.1, with the Kokoro-82M voices "af_heart" and "af_kore"
  by hexgrad. Apache License 2.0 (Apache-2.0.txt).
  https://github.com/hexgrad/kokoro
  https://huggingface.co/hexgrad/Kokoro-82M
  Changed: the two voices are blended into a new one.

Transformers.js 3.8.1 (@huggingface/transformers)
  by Hugging Face. Apache License 2.0 (Apache-2.0.txt).
  https://github.com/huggingface/transformers.js
  Changed: the address of its CDN is removed.

phonemizer 1.2.1
  by Xenova. Apache License 2.0 (Apache-2.0.txt).
  https://github.com/xenova/phonemizer.js/tree/6835144b7ee9043129222549c1ed2f6a27216278

eSpeak NG, inside phonemizer
  by the eSpeak NG authors. GNU General Public License, version 3 or later
  (GPL-3.0.txt).
  Source, and how to compile it for the web (the "emscripten" folder):
  https://github.com/espeak-ng/espeak-ng
  phonemizer doesn't say which version of eSpeak NG it was made from.

ONNX Runtime Web
  Copyright (c) Microsoft Corporation. MIT License (below).
  https://github.com/microsoft/onnxruntime/tree/89f8206ba4
  What is inside it: onnxruntime-ThirdPartyNotices.txt.

@huggingface/jinja 0.5
  Copyright (c) 2023 Hugging Face. MIT License (below).
  https://github.com/huggingface/huggingface.js

Zen Maru Gothic (the font)
  SIL Open Font License 1.1 (zen-maru-gothic-OFL.txt).
  https://github.com/googlefonts/zen-marugothic

The voice model is not in this package. The extension downloads it once from
https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX (Apache License 2.0).


MIT License
-----------

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
