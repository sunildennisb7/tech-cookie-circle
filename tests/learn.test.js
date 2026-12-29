import { test } from 'node:test';
import assert from 'node:assert';
import { streak } from '../js/streak.js';
import { PATHS } from '../js/paths.js';
import { QUESTIONS } from '../js/questions.js';
import { LABS } from '../js/labs.js';
import { LESSONS } from '../js/lessons.js';

test('streaks forgive one missed day a week', () => {
  const on = new Date(2026, 11, 30); // a Wednesday
  const s = (...days) => streak(days.map((d) => `2026-12-${String(d).padStart(2, '0')}`), on);
  assert.equal(s(), 0);
  assert.equal(s(30), 1);
  assert.equal(s(29), 1); // today is still open
  assert.equal(s(28, 29, 30), 3);
  assert.equal(s(28, 30), 2); // Tuesday forgiven
  assert.equal(s(27, 30), 1); // Monday and Tuesday both missed
  assert.equal(s(24, 25, 26, 28, 30), 5); // one in each week
  assert.equal(s(20, 21), 0); // long over
  assert.equal(s(31), 0); // a day in the future does not count
  assert.equal(streak(['2026-12-30', '2026-12-31', '2027-01-01'], new Date(2027, 0, 1)), 3);
});
test('paths point at real labs and quizzes', () => {
  assert.equal(new Set(LABS.map((l) => l.id)).size, LABS.length);
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, QUESTIONS.length);
  for (const step of PATHS.flatMap((p) => p.steps)) {
    if (step.kind === 'lab') assert(LABS.some((l) => l.id === step.id), step.id);
    if (step.kind === 'quiz') assert.equal(QUESTIONS.filter((q) => q.quiz === step.id).length, 4, step.id);
    if (step.kind === 'video') assert.match(step.id, /^[\w-]{11}$/);
    if (step.kind === 'read') assert(LESSONS[step.id], step.id);
  }
  for (const q of QUESTIONS) assert.equal(new Set(q.options).size, q.options.length, q.id);
});
