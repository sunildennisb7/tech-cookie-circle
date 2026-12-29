// Checks that every text the app shows has all three translations.
import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import TEXT from '../js/translations.js';
import { TOPICS, TYPES, REPORT_REASONS, RULES } from '../js/topics.js';
import { LABS, TRACKS } from '../js/labs.js';
import { FLAGS } from '../js/range.js';
import { PATHS } from '../js/paths.js';
import { BADGES } from '../js/badges.js';
import { QUESTIONS } from '../js/questions.js';
import { MESSAGES } from '../js/messages.js';

const code = ['app', 'format', 'blog', 'lab', 'learn', 'state', 'certificate', 'range-ui'].map((f) => readFileSync(`js/${f}.js`, 'utf8')).join('\n');
const used = new Set([
  ...[...code.matchAll(/\btr\(([^)]*?)[,)]/g)].flatMap((m) => [...m[1].matchAll(/'((?:[^'\\]|\\.)+)'/g)].map((x) => x[1])),
  ...[...code.matchAll(/\btr\(\s*'((?:[^'\\]|\\.)+)'/g)].map((m) => m[1]),
  ...PATHS.flatMap((p) => [p.title, p.about, ...p.steps.map((s) => s.title).filter(Boolean)]), ...BADGES.flatMap((b) => [b.name, b.how]),
  // Options written as `code` or as a number stay as they are.
  ...QUESTIONS.flatMap((q) => [q.q, q.why, ...q.options.filter((o) => !/^(`.*`|\d+)$/.test(o))]), 'Learn', 'Lab', 'Quiz', 'Video',
  'Lesson', 'Why it matters', 'Main compiler', 'Install it', 'A first program', 'Compile and run',
  ...TRACKS, ...LABS.flatMap((l) => [l.title, l.learn, l.task, l.hint, l.defend, l.level]), 'Sections',
  ...FLAGS.map((f) => f.label),
  ...TOPICS.map((t) => t.name), ...TYPES.flatMap((t) => [t.name, t.plural, t.hint]),
  ...REPORT_REASONS, ...RULES, ...Object.values(MESSAGES), 'Everything',
]);
['question', 'rules-old', 'permission-denied'].forEach((code) => used.delete(code));
const marks = (s) => (s.match(/\{\w+\}|\*/g) || []).sort().join();

test('nothing is missing', () => {
  for (const key of used) assert(TEXT[key], `No translation for: ${key}`);
});
test('nothing is left over', () => {
  // Texts with brackets inside are found by looking for them in the code.
  for (const key of Object.keys(TEXT)) assert(used.has(key) || code.includes(`'${key}'`), `Not used: ${key}`);
});
test('each has three languages, the right letters and the same placeholders', () => {
  for (const [key, list] of Object.entries(TEXT)) {
    assert.equal(list.length, 3, key);
    const [latin, telugu, hindi] = list;
    assert(!/[^\u0000-\u024F\u2000-\u206F]/.test(latin), `Tinglish letters: ${key}`);
    assert(/[\u0C00-\u0C7F]/.test(telugu) && !/[\u0900-\u0963]/.test(telugu), `Telugu letters: ${key}`);
    assert(/[\u0900-\u097F]/.test(hindi) && !/[\u0C00-\u0C7F]/.test(hindi), `Hindi letters: ${key}`);
    for (const t of list) { assert.equal(marks(t), marks(key), key); assert(!/[<>]/.test(t), key); if (!key.includes('`')) assert(!t.includes('"'), key); }
  }
});
