const { chromium } = require('playwright');
const assert = require('node:assert');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const errors = [];
  const check = async (p, label) => {
    const steps = await p.locator('.steps li').count();
    assert.equal(steps, 10, `${label}: expected 10 steps, got ${steps}`);
    // open first lesson
    await p.locator('.steps li a').first().click();
    await p.waitForSelector('.lesson');
    const h2 = await p.locator('#step h2').innerText();
    assert.equal(h2, 'Python', `${label}: first lesson is ${h2}`);
    const body = await p.locator('.lesson').innerText();
    for (const want of ['CPython', 'python3 hello.py', 'Hello, Tech Cookie!']) assert(body.includes(want), `${label}: lesson missing ${want}`);
    // mark read -> progress + next step button
    await p.locator('#read-done').click();
    await p.waitForSelector('#step-next .btn');
    assert(await p.locator('.steps li.done').count() >= 1, `${label}: step not marked done`);
    await p.screenshot({ path: `${out}/${label}-lang-lesson.png` });
  };
  for (const [label, opts] of [['desktop', {}], ['phone', { viewport: { width: 375, height: 760 }, isMobile: true }]]) {
    const p = await (await b.newContext(opts)).newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errors.push(label + ': ' + e.message));
    p.on('console', (m) => m.type() === 'error' && errors.push(label + ': ' + m.text()));
    await p.goto('http://127.0.0.1:8080/?demo#/learn/languages');
    await p.waitForSelector('.steps');
    await check(p, label);
    await p.close();
  }
  await b.close();
  assert.equal(errors.length, 0, 'console errors:\n' + errors.join('\n'));
  console.log('languages path browser test ok');
})().catch((e) => { console.error('FAIL:', e.message); process.exit(1); });
