// Tries the daily challenge, paths, polls, saving, following, badges and blog extras.
// Usage: node tests/features.cjs demo|live <screenshot folder>
const { chromium } = require('playwright');
const assert = require('node:assert');
const [mode, out] = process.argv.slice(2);
const live = mode === 'live';
const base = `http://127.0.0.1:8080/?${live ? 'emulator' : 'demo'}`;
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const open = async (opts) => {
    const p = await (await browser.newContext({ reducedMotion: 'reduce', acceptDownloads: true, ...opts })).newPage();
    p.setDefaultTimeout(9000);
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(base);
    await p.waitForSelector('.strip');
    return p;
  };
  const go = async (p, hash, wait) => { await p.evaluate((h) => { location.hash = h; }, hash); await p.waitForSelector(wait); };
  const shot = (p, n) => p.screenshot({ path: `${out}/${mode}-${n}.png` });
  const join = async (p, name) => {
    if (live) {
      await p.fill('[name=email]', `${name.toLowerCase()}-f@example.com`);
      await p.fill('[name=password]', 'secret123');
      await p.click('[data-form=auth] [type=submit]');
    }
    await p.fill('[data-form=profile] [name=name]', name);
    await p.check('.check input');
    await p.click('[data-form=profile] [type=submit]');
    await p.waitForSelector('dialog', { state: 'hidden' });
  };
  // Tries every choice of a question until the right one.
  const solve = async (p, box) => {
    for (let i = 0; i < 4 && !(await p.locator(`${box} .choice.right`).count()); i += 1) await p.locator(`${box} .choice:not(:disabled)`).first().click();
    await p.waitForSelector(`${box} .choice.right`);
  };

  const a = await open({ viewport: { width: 1280, height: 850 } });
  await a.click('.strip');
  await a.waitForSelector('#daily .choice');
  await shot(a, 'learn');
  await solve(a, '#daily');
  await a.waitForSelector('#streak:has-text("1 day")');
  assert.equal(await a.locator('#daily .choice.right').count(), 1);
  await a.click('#daily [data-act=join]');
  await join(a, 'Learner');
  await go(a, '#/', '.strip:has-text("done")');

  // A whole path, up to the certificate.
  await go(a, '#/learn/python', '.steps');
  assert.equal(await a.locator('.steps li.done').count(), 0);
  for (let i = 1; i <= 6; i += 1) {
    await go(a, `#/learn/python?step=${i}`, `.steps li:nth-child(${i}) [aria-current]`);
    if (await a.locator('#watched').count()) await a.click('#watched');
    else for (let q = 1; q <= 4; q += 1) await solve(a, `.question:nth-child(${q})`);
    await a.waitForSelector(`.steps li:nth-child(${i}).done`);
    if (i === 2) await shot(a, 'path');
  }
  await a.click('#step-next a:has-text("certificate")');
  await a.waitForFunction(() => document.querySelector('#certificate')?.naturalWidth === 1600);
  await a.waitForTimeout(200);
  await shot(a, 'certificate');
  const [file] = await Promise.all([a.waitForEvent('download'), a.click('#cert-save')]);
  assert.equal(file.suggestedFilename(), 'tech-cookie-python.png');
  await file.saveAs(`${out}/${mode}-cert.png`);

  // A lab opened from a path leads back to it, and counts there.
  await go(a, '#/learn/safety?step=2', '#step-body a');
  await a.click('#step-body a');
  await a.waitForSelector('.part');
  await a.click('.part.from');
  await a.click('.part.logo');
  await a.click('#mail-check');
  await a.waitForSelector('#mail-says:has-text("1 of the 4")');
  await a.click('.part.logo');
  for (const x of ['hello', 'hurry', 'button']) await a.click(`.part.${x}`);
  await a.click('#mail-check');
  await a.waitForSelector('#mail-says.found');
  await shot(a, 'lab-mail');
  const answer = async (id, text) => { await a.fill('[name=flag]', text); await a.click('[data-form=flag] [type=submit]'); await a.waitForSelector('.defend'); };
  await answer('spot-the-phish', 'TCC{slow_down_and_check}');
  await a.click('.btn:has-text("Back to Stay safe")');
  await a.waitForSelector('.steps li:nth-child(2).done');

  await go(a, '#/lab/someone-elses-bill', '#url');
  await a.fill('#url', 'https://cookie.shop/bill?id=101');
  await a.click('#address button');
  await a.waitForSelector('#site .found');
  await go(a, '#/lab/read-the-source', '#view-source');
  await a.click('#view-source');
  assert.match(await a.textContent('#source'), /c00kie-jar-77/);
  await a.fill('#p', 'c00kie-jar-77');
  await a.click('#site button');
  await a.waitForSelector('#site-says.found');
  await go(a, '#/lab/ping-and-more', '#host');
  await a.fill('#host', '127.0.0.1; cat flag.txt');
  await a.click('#site button');
  await a.waitForSelector('#screen .found');
  await a.fill('#host', '<img src=x onerror=window.bad=1>');
  await a.click('#site button');
  assert.equal(await a.locator('#screen img').count(), 0);

  // A poll.
  await go(a, '#/', '.strip');
  await a.click('.account [data-act=compose]');
  await a.check('[data-form=post] [name=type][value=poll]', { force: true });
  await a.fill('[data-form=post] [name=title]', 'Which video should I make next?');
  await a.fill('[name=option1]', 'Nmap');
  await a.selectOption('[data-form=post] [name=topic]', 'python');
  await a.click('[data-form=post] [type=submit]');
  await a.waitForSelector('[data-form=post] .error:has-text("at least 2")');
  await a.fill('[name=option2]', '<b>Burp</b>');
  await shot(a, 'poll-form');
  await a.click('[data-form=post] [type=submit]');
  await a.waitForSelector('.poll .option');
  assert.equal(await a.locator('.poll b').count(), 0);
  await a.click('#option-1');
  await a.waitForSelector('#option-1 b:has-text("100%")');
  await a.click('#option-0');
  await a.waitForSelector('#option-0[aria-pressed=true] b:has-text("100%")');
  await shot(a, 'poll');
  await a.click('#post-actions .save');
  await a.waitForSelector('#post-actions .save[aria-pressed=true]');
  const poll = await a.evaluate(() => location.hash);

  // Following topics.
  await go(a, '#/topic/python', '#follow');
  await a.click('#follow');
  await go(a, '#/topic/careers', '#follow[aria-pressed=false]');
  await a.click('#follow');
  await a.click('#topics a[href="#/following"]');
  await a.waitForSelector('.card:has-text("Which video")');
  assert(!(await a.locator('.card .meta').allTextContents()).some((t) => /Kali Linux/.test(t)));

  await go(a, '#/me', '.badges');
  for (const b of ['First post', 'First lab solved', 'Path finished']) assert.equal(await a.locator(`.badge:not(.locked):has-text("${b}")`).count(), 1, b);
  assert.equal(await a.locator('.badge.locked:has-text("Lab master")').count(), 1);
  await shot(a, 'badges');
  await a.click('a[href="#/saved"]');
  await a.waitForSelector('.saved:has-text("Which video")');
  if (live) {
    // Everything comes back on another device.
    await a.waitForTimeout(500);
    await a.evaluate(() => { localStorage.removeItem('tcc-state'); });
    await a.reload();
    await a.waitForSelector('.saved:has-text("Which video")');
    await go(a, '#/me', '#main [data-act=signout]');
    const uid = await a.evaluate(async () => new Promise((ok) => { const r = indexedDB.open('firebaseLocalStorageDb'); r.onsuccess = () => { r.result.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').getAll().onsuccess = (e) => ok(e.target.result[0].value.uid); }; }));
    assert((await fetch(`http://127.0.0.1:8181/v1/projects/demo-circle/databases/(default)/documents/admins?documentId=${uid}`, { method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: '{}' })).ok);
    await a.reload();
  }
  await go(a, '#/saved', '.saved');
  await a.click('.saved [data-act=unsave]');
  await a.waitForSelector('.empty');

  // Articles in a series, with tags.
  const write = async (title, part) => {
    await go(a, '#/blog', '.section-head .btn');
    await a.click('.section-head .btn');
    await a.fill('.editor [name=title]', title);
    await a.fill('.editor [name=body]', 'Plenty of useful text for this article, written for a test.');
    await a.fill('.editor [name=tags]', '#Nmap, scanning, nmap');
    await a.fill('.editor [name=series]', 'Nmap  course');
    await a.fill('.editor [name=part]', String(part));
    await a.click('.editor [type=submit]');
    await a.waitForSelector(`.article h1:has-text("${title}")`);
  };
  await write('Second lesson', 2);
  await write('First lesson', 1);
  await a.waitForSelector('#series li:nth-child(2) a:has-text("Second lesson")');
  assert.deepEqual(await a.locator('.article .tags a').allTextContents(), ['#nmap', '#scanning']);
  await a.click('#like-button');
  await a.waitForSelector('#like-button[aria-pressed=true] b:has-text("1")');
  const article = await a.evaluate(() => location.hash);
  await a.fill('[data-form=article-comment] textarea', 'Ask me <b>anything</b>');
  await a.click('[data-form=article-comment] [type=submit]');
  await a.waitForSelector('#comments .comment:has-text("<b>anything")');
  await a.waitForSelector('#comments h2:has-text("1 comment")');
  await shot(a, 'article-extras');

  if (live) {
    const b = await open({ viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true });
    await go(b, article, '#comments .comment');
    await b.click('#like-button');
    await b.waitForSelector('[data-form=auth]');
    await b.click('[data-act=mode], .close').catch(() => {});
    if (await b.locator('dialog[open]').count()) await b.click('.close').catch(() => {});
    await go(b, poll, '.poll .option');
    assert.equal(await b.locator('.poll b').count(), 0); // results stay hidden until voting
    await b.click('#option-1');
    await b.waitForSelector('[data-form=auth]');
    await join(b, 'Reader');
    await b.click('#option-1');
    await b.waitForSelector('#option-1[aria-pressed=true] b:has-text("50%")');
    await go(b, article, '#comments .comment');
    await b.fill('[data-form=article-comment] textarea', 'Thanks for this');
    await b.click('[data-form=article-comment] [type=submit]');
    await a.waitForSelector('#comments .comment:has-text("Thanks for this")');
    await b.click('#comments [data-act=report]');
    await b.click('[data-form=report] [type=submit]');
    await b.waitForSelector('dialog', { state: 'hidden' });
    await go(a, '#/reports', '[data-act=close-report]');
    assert.match(await a.textContent('#main'), /Ask me/);
    const who = await b.locator('#comments .comment:has-text("Ask me") .meta a').getAttribute('href');
    await go(b, who, '.badge:has-text("Path finished")');
    assert.equal(await b.locator('.badge.locked').count(), 0);
    await shot(b, 'phone-profile');
    // Signing out leaves nothing of the first person behind.
    await go(a, '#/me', '#main [data-act=signout]');
    await a.click('#main [data-act=signout]');
    await a.waitForFunction(() => !JSON.parse(localStorage['tcc-state']).data.days.length);
  }
  await go(a, article, '#comments .comment');
  if (!live) {
    await a.click('[data-act=delete-article-comment] >> nth=0');
    await a.click('[data-form=confirm] [type=submit]');
    await a.waitForSelector('#comments h2:has-text("No comments")');
  }
  await a.click('.article .tags a >> nth=0');
  await a.waitForSelector('.article-card:has-text("Second lesson")');
  assert.equal(await a.locator('.article-card').count(), 2);

  const phone = await open({ viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true });
  await phone.click('.tabbar a[href="#/learn"]');
  await phone.waitForSelector('#daily .choice');
  await shot(phone, 'phone-learn');
  await go(phone, '#/learn/kali', '#step h2');
  await shot(phone, 'phone-path');
  assert.deepEqual(errors, []);
  console.log('features', mode, 'passed');
  await browser.close();
})().catch((e) => { console.error('features', mode, 'FAILED', e.stack.slice(0, 900)); process.exit(1); });
