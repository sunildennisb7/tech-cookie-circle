// Three people talk, and the right ones are notified. Needs the Firebase emulators.
// Usage: node tests/notifications.cjs <screenshot folder>
const { chromium } = require('playwright');
const assert = require('node:assert');
const base = 'http://127.0.0.1:8080/?emulator';
(async () => {
  const browser = await chromium.launch();
  const join = async (name) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', permissions: ['notifications'], viewport: { width: 1100, height: 800 } });
    const p = await ctx.newPage();
    p.setDefaultTimeout(10000);
    p.on('pageerror', (e) => { console.error('page error', e.message); process.exit(1); });
    await p.addInitScript(() => {
      window.alerts = [];
      window.Notification = class { constructor(t, o) { window.alerts.push(`${t} | ${o.body}`); } static permission = 'granted'; };
    });
    await p.goto(base);
    await p.click('#account [data-act=join]');
    await p.fill('[name=email]', `${name.toLowerCase()}-n@example.com`);
    await p.fill('[name=password]', 'secret123');
    await p.click('[data-form=auth] [type=submit]');
    await p.fill('[data-form=profile] [name=name]', name);
    await p.check('.check input');
    await p.click('[data-form=profile] [type=submit]');
    await p.waitForSelector('#bell');
    await p.waitForSelector('dialog', { state: 'hidden' });
    return p;
  };
  const go = (p, hash) => p.evaluate((h) => { location.hash = h; }, hash);
  const reply = async (p, hash, text) => {
    await go(p, hash);
    await p.waitForSelector('#comments h2');
    await p.fill('.reply textarea', text);
    await p.click('.reply [type=submit]');
    await p.waitForSelector(`.comment:has-text("${text}")`);
  };
  const badge = (p, n) => p.waitForSelector(`#bell b:text-is("${n}")`);
  const [asker, bob, cat] = await Promise.all(['Asker', 'Bob', 'Cat'].map(join));

  await asker.click('[data-act=compose]:visible');
  await asker.selectOption('[name=topic]', 'python');
  await asker.fill('[name=title]', 'Which editor should I use');
  await asker.click('[data-form=post] [type=submit]');
  await asker.waitForSelector('#post h1');
  const hash = await asker.evaluate(() => location.hash);

  await go(asker, '#/');
  await reply(bob, hash, 'Try VS Code');
  await badge(asker, 1);
  await asker.waitForSelector('#toast:has-text("Bob replied to your post")');
  assert.match(await asker.title(), /^\(1\) /);
  assert.equal(await bob.locator('#bell b').count(), 0); // not told about his own reply

  await reply(cat, hash, 'Or Thonny');
  await badge(asker, 2);
  // Bob is reading that post, so his notification is cleared by itself.
  await bob.waitForSelector('.comment:has-text("Or Thonny")');
  await go(bob, '#/inbox');
  await bob.waitForSelector('.note:not(.new):has-text("Cat replied in a conversation you joined")');

  await go(asker, '#/inbox');
  await asker.waitForSelector('.note.new >> nth=1');
  await asker.screenshot({ path: `${process.argv[2]}/inbox.png` });
  await asker.click('.note.new >> nth=0');
  await asker.waitForSelector('#post h1');
  await asker.waitForSelector('#bell b', { state: 'detached' }); // reading the post clears both

  // In the background a device alert is shown instead of a message in the page.
  await bob.evaluate(() => Object.defineProperty(document, 'hidden', { get: () => true }));
  await asker.click('.comment:has-text("VS Code") [data-act=answer]');
  await badge(bob, 1);
  assert.deepEqual(await bob.evaluate(() => window.alerts), ['Asker marked your answer as the best | Which editor should I use']);
  await bob.click('[data-act=read-all]');
  await bob.waitForSelector('#bell b', { state: 'detached' });
  await go(bob, '#/me');
  await bob.click('#main [data-act=signout]');
  await bob.waitForSelector('#account [data-act=join]');
  assert.doesNotMatch(await bob.title(), /^\(/);
  console.log('notifications passed');
  await browser.close();
})().catch((e) => { console.error('notifications FAILED', e.stack); process.exit(1); });
