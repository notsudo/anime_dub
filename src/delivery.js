export function delivery(text) {
  // Parts can end with dialogue quotes or brackets after the punctuation.
  const ending = text.trimEnd().replace(/["'”’»\])}]+$/u, '').trimEnd();
  if (/!+[!?]*$/u.test(ending)) return { speed: 1.1, pause: 0.14 };
  if (ending.endsWith('?')) return { speed: 0.98, pause: 0.32 };
  if (/(?:…|\.{3}|—)$/u.test(ending)) return { speed: 0.92, pause: 0.52 };
  return { speed: 1, pause: 0.1 };
}
