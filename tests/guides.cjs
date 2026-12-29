// Ready-made articles: readable by everyone, then published by an admin.
// Usage: node tests/guides.cjs live|old <screenshot folder>   ("old" = rules without a blog)
const { chromium } = require('playwright');
const assert = require('node:assert');
const { readdirSync } = require('node:fs');
const [mode, out] = process.argv.slice(2);
const TOTAL = readdirSync(`${process.env.ROOT || '.'}/content/blog`).filter((f) => f.endsWith('.md')).length;
(async () => {
  const b = await chromium.launch();
  const errors = [];
  const open = async (o) => { const p = await (await b.newContext({ reducedMotion: 'reduce', ...o })).newPage(); p.setDefaultTimeout(9000); p.on('pageerror', (e) => errors.push(e.message)); await p.goto('http://127.0.0.1:8080/?emulator'); await p.waitForSelector('#feed'); return p; };
  const go = async (p, h, w) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForSelector(w); };
  const every = async (p) => { while (await p.locator('#more:visible').count()) { const n = await p.locator('.article-card').count(); await p.click('#more'); await p.waitForFunction((x) => document.querySelectorAll('.article-card').length > x, n); } return p.locator('.article-card h2 a[href*="guide-"]').count(); };
  const a = await open({ viewport: { width: 1280, height: 850 } });
  await go(a, '#/blog', '.article-card');
  await a.waitForTimeout(300);
  await a.screenshot({ path: `${out}/guides-${mode}.png` });
  assert.equal(await every(a), TOTAL);
  await go(a, '#/blog?tag=sap', '.article-card:has-text("What is SAP")');
  await go(a, '#/blog/guide-sql-injection-explained', '.prose pre');
  await a.waitForSelector('#series li:nth-child(7)');
  assert.equal(await a.locator('#comments, .like').count(), 0);
  await a.screenshot({ path: `${out}/guides-${mode}-article.png` });
  await a.click('#series a >> nth=0');
  await a.waitForSelector('.article h1:has-text("What is ethical hacking")');
  await go(a, '#/blog/guide-nope', '.empty');
  if (mode === 'live') {
    await a.click('#account [data-act=join]');
    await a.fill('[name=email]', 'guide@example.com'); await a.fill('[name=password]', 'secret123'); await a.click('[data-form=auth] [type=submit]');
    await a.fill('[data-form=profile] [name=name]', 'Boss'); await a.check('.check input'); await a.click('[data-form=profile] [type=submit]');
    await a.waitForSelector('dialog', { state: 'hidden' });
    await go(a, '#/blog', '.article-card');
    assert.equal(await a.locator('#ready button').count(), 0); // members are not offered this
    const uid = await a.evaluate(() => new Promise((ok) => { const r = indexedDB.open('firebaseLocalStorageDb'); r.onsuccess = () => { r.result.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').getAll().onsuccess = (e) => ok(e.target.result[0].value.uid); }; }));
    await fetch(`http://127.0.0.1:8181/v1/projects/demo-circle/databases/(default)/documents/admins?documentId=${uid}`, { method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: '{}' });
    await a.reload();
    await a.click('#ready button');
    await a.waitForSelector('#toast:has-text("Published")', { timeout: 25000 });
    await a.waitForSelector('.article-card:has-text("Boss")');
    assert.equal(await a.locator('.article-card:has-text("Tech Cookie")').count(), 0);
    assert.equal(await every(a), TOTAL); // no doubles
    assert.match(await a.locator('.article-card h2').first().textContent(), /What is ethical hacking/);
    await go(a, '#/blog/guide-what-is-sap', '#like-button');
    await a.waitForSelector('#series li:nth-child(8)');
    await a.click('[data-act=delete-article]'); await a.click('[data-form=confirm] [type=submit]');
    await go(a, '#/blog', '.article-card');
    assert.equal(await every(a), TOTAL - 1);
    const r = await open({ viewport: { width: 375, height: 760 }, isMobile: true });
    await go(r, '#/blog/guide-what-is-sap', '.empty'); // a deleted one stays deleted
    await go(r, '#/blog/guide-python-first-program', '#like-button');
    await r.screenshot({ path: `${out}/guides-phone.png` });
  }
  assert.deepEqual(errors, []);
  console.log('guides', mode, 'passed');
  await b.close();
})().catch((e) => { console.error('guides', mode, 'FAILED', e.stack.slice(0, 700)); process.exit(1); });
