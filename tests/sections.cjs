// Tries the blog, the lab and voting in a browser. Usage: node tests/sections.cjs demo|live <screenshot folder>
const { chromium } = require('playwright');
const assert = require('node:assert');
const [mode, out] = process.argv.slice(2);
const base = `http://127.0.0.1:8080/?${mode === 'live' ? 'emulator' : 'demo'}`;
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const open = async (opts) => {
    const p = await (await browser.newContext({ reducedMotion: 'reduce', ...opts })).newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(base);
    return p;
  };
  const go = async (p, hash, wait) => { await p.evaluate((h) => { location.hash = h; }, hash); await p.waitForSelector(wait); };
  const shot = (p, n) => p.screenshot({ path: `${out}/${mode}-${n}.png` });
  const type = async (p, line) => { await p.fill('#line', line); await p.press('#line', 'Enter'); };
  const answer = async (p, text) => { await p.fill('[name=flag]', text); await p.click('[data-form=flag] [type=submit]'); };

  // Practise signed out first; the progress must follow into the account.
  const a = await open({ viewport: { width: 1280, height: 850 } });
  await a.click('.sections a[href="#/lab"]');
  await a.click('.lab-card a >> nth=0');
  await type(a, 'ls -a');
  await type(a, '<img src=x onerror=window.bad=1>');
  await a.fill('#line', 'cat .f');
  await a.press('#line', 'Tab');
  assert.equal(await a.inputValue('#line'), 'cat .flag.txt ');
  await a.press('#line', 'Enter');
  await a.waitForSelector('.screen .found');
  assert.equal(await a.evaluate(() => window.bad), undefined);
  await answer(a, 'TCC{wrong}');
  await a.waitForSelector('.flag .error:has-text("Not quite")');
  await answer(a, 'TCC{hidden_is_not_secret}');
  await a.waitForSelector('.defend');
  await shot(a, 'lab-terminal');

  await a.click('#account [data-act=join]');
  if (mode === 'live') {
    await a.fill('[name=email]', 'writer@example.com');
    await a.fill('[name=password]', 'secret123');
    await a.click('[data-form=auth] [type=submit]');
  }
  await a.fill('[data-form=profile] [name=name]', 'Writer');
  await a.check('.check input');
  await a.click('[data-form=profile] [type=submit]');
  await a.waitForSelector('dialog', { state: 'hidden' });
  assert(await a.locator('.screen .found').count(), 'joining restarted the exercise');

  await go(a, '#/lab/break-the-login', '#site');
  await a.fill('#u', 'admin');
  await a.click('#site button');
  await a.waitForSelector('#site-says:has-text("Wrong")');
  await a.fill('#u', "admin' --");
  await a.click('#site button');
  await a.waitForSelector('#site-says.found');
  await shot(a, 'lab-login');
  await answer(a, 'TCC{never_paste_text_into_sql}');
  await a.waitForSelector('.defend');
  await go(a, '#/lab/change-the-cookie', '#jar');
  await a.fill('#role', 'admin');
  await a.click('#jar button');
  await a.waitForSelector('#site .found');
  for (const attack of ['<img src=x onerror=alert(1)>', '<script>alert(1)</script>', '<svg onload=alert(1)>']) {
    await go(a, '#/lab', '.lab-card');
    await go(a, '#/lab/run-your-script', '#find');
    await a.fill('#find', 'cookies');
    await a.click('#site button');
    await a.fill('#find', attack);
    await a.click('#site button');
    await a.waitForSelector('#won:has-text("TCC{")');
  }
  // The typed code runs in a sealed frame: no way into the app or its storage.
  await a.fill('#find', '<script>try{alert(parent.document.title)}catch(e){alert("sealed")}</script>');
  await a.click('#site button');
  await a.waitForSelector('#won:has-text("sealed")');
  await go(a, '#/lab', '.lab-card.done');
  assert.equal(await a.locator('.lab-card.done').count(), 2);

  if (mode === 'live') {
    await go(a, '#/write', '.empty:has-text("Only admins")');
    await go(a, '#/me', '#main [data-act=signout]');
    const uid = await a.evaluate(async () => (await indexedDB.databases(), new Promise((ok) => { const r = indexedDB.open('firebaseLocalStorageDb'); r.onsuccess = () => { r.result.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').getAll().onsuccess = (e) => ok(e.target.result[0].value.uid); }; })));
    const r = await fetch(`http://127.0.0.1:8181/v1/projects/demo-circle/databases/(default)/documents/admins?documentId=${uid}`, { method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: '{}' });
    assert(r.ok);
    await a.waitForTimeout(500);
    await a.evaluate(() => { localStorage.removeItem('tcc-lab'); });
    await a.reload();
    await go(a, '#/lab', '.lab-card.done'); // comes back from the account
    assert.equal(await a.locator('.lab-card.done').count(), 2);
  }

  await go(a, '#/blog', '.section-head .btn');
  await a.click('.section-head .btn');
  await a.fill('.editor [name=title]', 'Nmap <b>basics</b>');
  await a.fill('.editor [name=body]', '## Start\n\nHello **bold *deep* text** and `code` [site](https://example.com) [bad](javascript:alert(1))\n\n- one\n- two\n\n<script>window.bad=1</script>\n\n```\nnmap 10.10.10.5\n```\n\nhttps://youtu.be/dQw4w9WgXcQ');
  await a.reload();
  await a.waitForSelector('#discard');
  assert.match(await a.inputValue('.editor [name=body]'), /nmap/);
  await a.click('#preview-toggle');
  await a.waitForSelector('#preview h2:has-text("Start")');
  await a.click('#preview-toggle');
  await a.click('#save-draft');
  await a.waitForFunction(() => location.hash.includes('draft='));
  await a.waitForSelector('.editor');
  await go(a, '#/blog', '#drafts .note');
  await a.click('#drafts .note');
  await a.waitForSelector('#delete-draft');
  await a.fill('.editor [name=cover]', 'http://example.com/a.png');
  await a.click('.editor [type=submit]');
  await a.waitForSelector('.editor .error:has-text("https://")');
  await a.fill('.editor [name=cover]', '');
  await a.click('.editor [type=submit]');
  await a.waitForSelector('.article .prose h2');
  assert.equal(await a.locator('.prose strong em').count(), 1);
  assert.equal(await a.locator('.prose li').count(), 2);
  assert.equal(await a.locator('.prose iframe').count(), 1);
  assert.equal(await a.locator('.article script, .article h1 b, .prose a[href^=javascript]').count(), 0);
  assert.equal(await a.evaluate(() => window.bad), undefined);
  await shot(a, 'article');
  await a.click('.article a[href^="#/write/"]');
  await a.fill('.editor [name=title]', 'Nmap for beginners');
  await a.click('.editor [type=submit]');
  await a.waitForSelector('.article h1:has-text("Nmap for beginners")');
  const link = await a.evaluate(() => location.hash);
  await go(a, '#/blog', '.article-card:has-text("Nmap for beginners")');
  assert.equal(await a.locator('#drafts .note').count(), 0);

  const reader = await open({ viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true });
  if (mode === 'live') {
    await go(reader, link, '.article h1');
    assert.equal(await reader.locator('[data-act=delete-article]').count(), 0);
  }
  await reader.click('.tabbar a[href="#/blog"]');
  await reader.waitForSelector('.article-card');
  await reader.click('.tabbar a[href="#/lab"]');
  await reader.waitForSelector('.lab-card');
  await shot(reader, 'phone-lab');
  await go(reader, '#/lab/decode', '#line');
  await reader.click('[data-key="|"]');
  assert.equal(await reader.inputValue('#line'), '|');
  await shot(reader, 'phone-terminal');

  await go(a, link, '[data-act=delete-article]');
  await a.click('[data-act=delete-article]');
  await a.click('[data-form=confirm] [type=submit]');
  await a.waitForSelector('#articles');
  await a.waitForFunction(() => !document.body.textContent.includes('Nmap for beginners'));

  if (mode === 'demo') {
    // Sorting, voting both ways, and an order that stays put while voting.
    await go(a, '#/?sort=top', '.sorts a[aria-current]:has-text("Top")');
    const scores = await a.locator('.card .votes b').allTextContents();
    assert.deepEqual(scores, [...scores].sort((x, y) => y - x));
    const last = a.locator('.card').last();
    const title = await last.locator('h2').textContent();
    const before = Number(await last.locator('.votes b').textContent());
    await last.locator('.vote.down').click();
    assert.equal(Number(await last.locator('.votes b').textContent()), before - 1);
    await last.locator('.vote.up').click();
    assert.equal(Number(await last.locator('.votes b').textContent()), before + 1);
    assert.equal(await last.locator('h2').textContent(), title);
    await last.locator('.vote.up').click();
    assert.equal(Number(await last.locator('.votes b').textContent()), before);
    await go(a, '#/post/s1', '.nested .comment');
    await shot(a, 'thread');
  }
  assert.deepEqual(errors, []);
  console.log('sections', mode, 'passed');
  await browser.close();
})().catch((e) => { console.error('sections', mode, 'FAILED', e.stack.slice(0, 900)); process.exit(1); });
