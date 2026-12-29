// Drives the real pages in a browser. Usage: node tests/e2e.cjs demo|live <screenshot folder>
// "live" needs the Firebase auth and firestore emulators running.
const { chromium } = require('playwright');
const assert = require('node:assert');
const [mode, out] = process.argv.slice(2);
const base = 'http://127.0.0.1:8080/' + (mode === 'live' ? '?emulator' : '?demo');
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const open = async (opts) => {
    const p = await (await browser.newContext(opts)).newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await p.goto(base);
    return p;
  };
  const phone = { viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true };
  const shot = (p, n) => p.screenshot({ path: `${out}/${mode}-${n}.png` });
  const noSideways = async (p) => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page scrolls sideways');
  const join = async (p, name) => {
    await p.click('#account [data-act=join]');
    if (mode === 'live') {
      await p.fill('[name=email]', name.toLowerCase() + '@example.com');
      await p.fill('[name=password]', 'secret123');
      await p.click('[data-form=auth] [type=submit]');
    }
    await p.waitForSelector('[data-form=profile]');
    if (name === 'Ann') await shot(p, 'join');
    await p.fill('[data-form=profile] [name=name]', name);
    await p.check('.check input');
    await p.click('[data-form=profile] [type=submit]');
    await p.waitForSelector('dialog', { state: 'hidden' });
  };
  const compose = async (p, title, body, link = '') => {
    await p.click('[data-act=compose]:visible');
    await p.selectOption('[name=topic]', 'python');
    await p.fill('[name=title]', title);
    await p.fill('dialog [name=body]', body);
    await p.fill('[name=link]', link);
    await shot(p, 'compose');
    await p.click('[data-form=post] [type=submit]');
    await p.waitForSelector(`#post h1:text-is(${JSON.stringify(title)})`);
  };

  const ann = await open({ viewport: { width: 1280, height: 850 } });
  if (mode === 'demo') { await ann.waitForSelector('#cookie canvas'); await ann.waitForTimeout(6000); await shot(ann, 'desktop'); }
  await join(ann, 'Ann');
  await compose(ann, 'తెలుగు <b>loops</b> question', 'Why?<img src=x onerror="window.hacked=1">\n```\nfor i in range(3): print(i)\n```\nsee https://example.com/a.', 'https://youtu.be/dQw4w9WgXcQ');
  assert.equal(await ann.evaluate(() => window.hacked), undefined);
  assert.equal(await ann.locator('#post img, #post h1 b, #post .text b').count(), 0);
  assert.equal(await ann.locator('#post iframe').count(), 1);
  const hash = await ann.evaluate(() => location.hash);

  if (mode === 'live') {
    const bob = await open(phone);
    await bob.waitForSelector('.card');
    await bob.evaluate((h) => { location.hash = h; }, hash);
    await bob.waitForSelector('#post h1');
    // Reply while signed out: the text must survive joining and then be sent.
    await bob.fill('.reply textarea', 'Use `range` like this');
    await bob.click('.reply [type=submit]');
    await bob.fill('[name=email]', 'bob@example.com');
    await bob.fill('[name=password]', 'secret123');
    await bob.click('[data-form=auth] [type=submit]');
    await bob.fill('[data-form=profile] [name=name]', 'Bob');
    await bob.check('.check input');
    await bob.click('[data-form=profile] [type=submit]');
    await ann.waitForSelector('.comment:has-text("range")'); // arrives live on Ann's screen
    await bob.click('#post-actions .vote.up');
    await ann.waitForSelector('#post-actions .votes b:text-is("1")');
    await ann.click('.comment .vote.up');
    await bob.waitForSelector('.comment .votes b:text-is("1")');
    await bob.click('#post-actions .vote.down');
    await ann.waitForSelector('#post-actions .votes b:text-is("-1")');
    await ann.click('.comment [data-act=reply]');
    await ann.fill('.reply textarea', 'Nested thanks');
    await ann.click('.reply [type=submit]');
    await bob.waitForSelector('.nested .comment:has-text("Nested thanks")');
    await ann.click('[data-act=answer]');
    await bob.waitForSelector('.comment.best');
    await noSideways(bob);
    await ann.evaluate(() => { location.hash = '#/'; });
    await ann.waitForSelector('.hero.compact');
    await ann.waitForTimeout(3000);
    await shot(ann, 'member-home');
    await ann.evaluate((h) => { location.hash = h; }, hash);
    await shot(bob, 'phone-post');
    await bob.click('#post-actions [data-act=report]');
    await bob.click('[data-form=report] [type=submit]');
    await bob.waitForSelector('#toast:has-text("Thank you")');

    // Make Ann a teacher the way the owner does it: outside the app.
    const adminHeaders = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
    const uid = await ann.evaluate(() => document.querySelector('#post .meta a[href^="#/user/"]').hash.split('/')[2]);
    const r = await fetch(`http://127.0.0.1:8181/v1/projects/demo-circle/databases/(default)/documents/admins?documentId=${uid}`, { method: 'POST', headers: adminHeaders, body: '{}' });
    assert(r.ok);
    await ann.click('.side a[href="#/reports"]');
    await ann.waitForSelector('.card:has-text("Not about learning")');
    await ann.evaluate((h) => { location.hash = h; }, hash);
    await ann.click('.comment .meta a');
    await ann.click('[data-act=ban]');
    await ann.click('[data-form=confirm] [type=submit]');
    await bob.waitForSelector('.banner:has-text("paused")');
    await bob.fill('.reply textarea', 'still here?');
    await bob.click('.reply [type=submit]');
    await bob.waitForSelector('#toast:has-text("paused")');
    await ann.evaluate((h) => { location.hash = h; }, hash);
    await ann.click('.comment:has-text("range") [data-act=delete-comment]');
    await ann.click('[data-form=confirm] [type=submit]');
    await ann.waitForSelector('.comment:has-text("range")', { state: 'detached' });
    await ann.waitForSelector('.comment:has-text("Nested thanks")'); // its replies stay
    // Filters, sign out, sign back in.
    await ann.goto(base + '#/topic/python?type=question');
    await ann.waitForSelector('.card');
    await ann.goto(base + '#/topic/careers');
    await ann.waitForSelector('.empty');
    await ann.goto(base + '#/me');
    await ann.click('#main [data-act=signout]');
    await ann.click('#account [data-act=join]');
    await ann.click('[data-act=signin]');
    await ann.fill('[name=email]', 'ann@example.com');
    await ann.fill('[name=password]', 'secret123');
    await ann.click('[data-form=auth] [type=submit]');
    await ann.waitForSelector('#main h1:has-text("Ann")');
    await ann.waitForSelector('dialog', { state: 'hidden' });
  } else {
    await ann.fill('.reply textarea', 'My reply');
    await ann.click('.reply [type=submit]');
    await ann.waitForSelector('.comment');
    await ann.click('[data-act=answer]');
    await ann.waitForSelector('.comment.best');
    await ann.reload();
    await ann.waitForSelector('.comment.best');
    await ann.fill('.search input', 'click a link');
    await ann.press('.search input', 'Enter');
    await ann.waitForSelector('h1:has-text("Results")');
    await ann.waitForSelector('.card');
    assert.equal(await ann.locator('.card').count(), 1);
    const mob = await open(phone);
    await mob.waitForSelector('.card');
    await mob.waitForSelector('#cookie canvas');
    await mob.waitForTimeout(6000);
    await noSideways(mob);
    await shot(mob, 'phone');
    const dark = await open({ ...phone, reducedMotion: 'reduce' });
    await dark.waitForSelector('#cookie canvas');
    await dark.evaluate(() => { location.hash = '#/post/s1'; });
    await dark.waitForSelector('.comment.best');
    await noSideways(dark);
    await shot(dark, 'phone-calm');
    await compose(ann, 'To be deleted', '');
    await ann.click('[data-act=delete-post]');
    await ann.click('[data-form=confirm] [type=submit]');
    await ann.waitForSelector('h1:has-text("What are you learning")');
  }
  const real = errors.filter((e) => !/Failed to load resource|ERR_/.test(e));
  assert.deepEqual(real, []);
  console.log(mode, 'passed');
  await browser.close();
})().catch((e) => { console.error(mode, 'FAILED', e.stack); process.exit(1); });
