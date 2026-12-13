const MIN = 40; // Kokoro sounds weak on very short text, so "Hey!" is read with the next sentence.
const MAX = 300; // Kokoro silently drops everything past about 500 sounds.

const sentences = new Intl.Segmenter('en', { granularity: 'sentence' });

// Steps back if `at` would cut a two-unit character, like an emoji, in half.
const whole = (text, at) => (/[\uD800-\uDBFF]/.test(text[at - 1]) ? at - 1 : at);

// For a part that's short on paper but long out loud, like a row of big numbers.
export function halve(text) {
  const middle = text.length >> 1;
  const space = text.lastIndexOf(' ', middle);
  const at = space > 0 ? space : whole(text, middle) || 2;
  return [text.slice(0, at).trim(), text.slice(at).trim()].filter(Boolean);
}

// Cuts a long sentence at the last comma-like mark that fits, then at a space, then anywhere.
function cut(text) {
  const parts = [];
  while (text.length > MAX) {
    const head = text.slice(0, MAX);
    const mark = Math.max(...[', ', '; ', ': ', '— '].map((m) => head.lastIndexOf(m))) + 1;
    const at = mark > MIN ? mark : head.lastIndexOf(' ') > 0 ? head.lastIndexOf(' ') : whole(text, MAX);
    parts.push(text.slice(0, at).trim());
    text = text.slice(at).trim();
  }
  return [...parts, text];
}

export function split(text) {
  const chunks = [];
  for (const paragraph of text.split(/\n\s*\n/)) {
    let held = '';
    for (const { segment } of sentences.segment(paragraph.replace(/\s+/g, ' ').trim())) {
      held += segment;
      if (held.trim().length < MIN) continue;
      chunks.push(...cut(held.trim()));
      held = '';
    }
    if (held.trim()) chunks.push(held.trim());
  }
  // Skip chunks with nothing to say, like "***".
  return chunks.filter((chunk) => /[\p{L}\p{N}]/u.test(chunk));
}
