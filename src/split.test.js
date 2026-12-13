import assert from 'node:assert/strict';
import test from 'node:test';
import { split } from './split.js';

const squash = (s) => s.replace(/\s+/g, '');

test('keeps every character of normal text, in order', () => {
  const text = 'Hey! You came back. ' + 'The rain kept falling, softly, on the old roof of the shop. '.repeat(30) + '\n\nThe end';
  assert.equal(squash(split(text).join('')), squash(text));
});

test('joins a short sentence to the next one', () => {
  assert.deepEqual(split('Hey! It is so good to see you again tonight.'), ['Hey! It is so good to see you again tonight.']);
});

test('keeps chunks short enough, even with no punctuation or spaces', () => {
  for (const text of ['word '.repeat(400), 'a'.repeat(1000), 'one, two '.repeat(200)]) {
    const chunks = split(text);
    assert.ok(chunks.every((c) => c.length <= 300));
    assert.equal(squash(chunks.join('')), squash(text));
  }
});

test('returns nothing for empty or symbol-only text', () => {
  assert.deepEqual(split(' \n\n *** \n'), []);
});
