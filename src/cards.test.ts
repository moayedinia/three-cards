import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dealQuestion, ideaOf, isDeal, readCards, sceneQuestion, titleOf } from './cards.ts';

const ANSWER = `Title: The Last Ferry
Hook: Ines wants to leave the island.
Twist: The ferry sank years ago.

Title: Salt
Hook: A chef hides a letter.
Twist: She wrote it herself.

Title: Low Tide
Hook: Two brothers dig for a safe.
Twist: It holds their own names.`;

test('reads three complete cards', () => {
  const cards = readCards(ANSWER);
  assert.equal(cards.length, 3);
  assert.deepEqual(cards[1], { title: 'Salt', hook: 'A chef hides a letter.', twist: 'She wrote it herself.' });
});

test('reads a card that is still being written', () => {
  assert.deepEqual(readCards('Title: Salt\nHook: A chef hi'), [{ title: 'Salt', hook: 'A chef hi', twist: '' }]);
});

test('accepts the Markdown some models add anyway', () => {
  assert.deepEqual(readCards('**1. Title:** Salt\n- **Hook:** A chef.\n**Twist**: Hers.'),
    [{ title: 'Salt', hook: 'A chef.', twist: 'Hers.' }]);
});

test('joins a wrapped line, ignores an introduction and keeps three cards at most', () => {
  assert.deepEqual(readCards('Here you go!\nTitle: Salt\nHook: A chef\nhides a letter.')[0].hook,
    'A chef hides a letter.');
  assert.equal(readCards(`${ANSWER}\n\nTitle: Extra`).length, 3);
});

test('an answer without cards gives none', () => {
  assert.deepEqual(readCards('I cannot help with that.'), []);
});

test('a question keeps the idea or the title it carries', () => {
  assert.equal(isDeal(dealQuestion('a lighthouse')), true);
  assert.equal(ideaOf(dealQuestion('a lighthouse')), 'a lighthouse');
  assert.equal(titleOf(sceneQuestion({ title: 'Salt', hook: '', twist: '' })), 'Salt');
});
