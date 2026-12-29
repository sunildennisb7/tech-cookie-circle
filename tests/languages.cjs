// Opens every screen in every language and looks for leftover English, sideways
// scrolling and cut-off text. Usage: node tests/languages.cjs <screenshot folder>
const { chromium } = require('playwright');
const assert = require('node:assert');
const out = process.argv[2];
const base = 'http://127.0.0.1:8080/?demo';
const FINE = /^(Tech|Cookie|Circle|Google|English|Tinglish|Firebase|README|code|http|https|Test|sample|Ravi|Meena|Kiran|Asha|help|Enter|SQL|XSS|HTML|SSH|unlock|auth|log|txt|robots|words|hash|message|Base|John|the|Ripper|bcrypt|curl|admin|guest|alert|onerror|root|sudo|flag|etc|passwd|view|file|menu|capture|pcap|tcpdump|cookie|jpg|strings|holiday|exiftool|config|password|Git|OTP|Nmap|YouTube|HTTPS|HTTP|kali|web|web01|db01|Ubuntu|Apache|OpenSSH)$/;
(async () => {
  const browser = await chromium.launch();
  const run = async (lang, size) => {
    const phone = size === 'phone';
    const ctx = await browser.newContext({ viewport: phone ? { width: 360, height: 760 } : { width: 1280, height: 850 }, isMobile: phone, reducedMotion: 'reduce', locale: { te: 'te-IN', hi: 'hi-IN' }[lang] || 'en-US' });
    const p = await ctx.newPage();
    p.setDefaultTimeout(15000);
    p.on('pageerror', (e) => { throw e; });
    const check = async (where) => {
      const r = await p.evaluate(() => {
        const words = [];
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walk.nextNode()) {
          const el = walk.currentNode.parentElement;
          // Skip what people wrote themselves.
          if (!el.checkVisibility() || el.closest('.card h2, .excerpt, .note b, #post h1, .text, .raw, .article-card .meta, .article h1, .article .meta, .article .kind, .article-card .kind, .tags, svg, #series ol, .poll .option, code, .certificate, .screen, script, style, noscript, option[lang]')) continue;
          words.push(...(walk.currentNode.data.match(/[A-Za-z]{3,}/g) || []));
        }
        const cut = [...document.querySelectorAll('button, .btn, .filters a, .tabbar a, h1, h2')].filter((e) => e.checkVisibility() && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline').map((e) => e.textContent);
        return { words, cut, search: document.querySelector('.search input').clientWidth, wide: document.documentElement.scrollWidth - innerWidth };
      });
      assert(r.wide <= 0, `${lang} ${size} ${where}: ${r.wide}px too wide`);
      assert(await p.evaluate(() => { const b = document.querySelector('.brand span'); return b.scrollWidth <= b.clientWidth || getComputedStyle(b).display === 'inline'; }), `${lang} ${size} ${where}: app name is cut off`);
      assert(r.search > 150, `${lang} ${size} ${where}: search box is only ${r.search}px`);
      assert.deepEqual(r.cut, [], `${lang} ${size} ${where}: cut off`);
      if (lang === 'te' || lang === 'hi') assert.deepEqual(r.words.filter((w) => !FINE.test(w)), [], `${lang} ${where}: English left`);
      if (['home', 'learn', 'badges', 'poll', 'path kali', 'compose', 'post', 'inbox', 'blog', 'write', 'lab', 'range', 'scan-the-server'].includes(where)) await p.screenshot({ path: `${out}/lang-${lang}-${size}-${where}.png` });
    };
    const go = async (hash, wait) => { await p.evaluate((h) => { location.hash = h; }, hash); await p.waitForSelector(wait); };
    await p.goto(base);
    await p.waitForSelector('.card');
    // A Telugu or Hindi browser gets its own language without choosing.
    assert.equal(await p.inputValue('#language'), ['te', 'hi'].includes(lang) ? lang : 'en');
    await p.selectOption('#language', lang);
    assert.equal(await p.evaluate(() => document.documentElement.lang), lang);
    await p.waitForSelector('#cookie canvas');
    await check('home');
    await go('#/me', '#main [data-act=join]');
    await check('signed-out profile');
    await p.click('#main [data-act=join]');
    await check('join');
    await p.fill('[data-form=profile] [name=name]', 'Test');
    await p.check('.check input');
    await p.click('[data-form=profile] [type=submit]');
    await p.waitForSelector('#main [data-act=signout]');
    await check('profile');
    await go('#/', '.card');
    await check('member home');
    await p.click('[data-act=compose]:visible');
    await check('compose');
    await p.click('.close');
    await go('#/topic/careers', '.empty');
    await check('empty topic');
    await go('#/inbox', '.note.new');
    await check('inbox');
    await go('#/blog', '.article-card');
    await check('blog');
    await go('#/blog/b1', '.article h1');
    await check('article');
    await go('#/write', '.editor');
    await check('write');
    await go('#/lab', '.lab-card');
    await check('lab');
    await go('#/range', '#line');
    await p.waitForTimeout(120);
    await check('range');
    for (const id of ['hidden-file', 'make-it-run', 'catch-the-attacker', 'scan-the-server', 'forgotten-page', 'weak-password', 'decode', 'break-the-login', 'change-the-cookie', 'run-your-script', 'borrowed-power', 'someone-elses-bill', 'read-the-source', 'climb-the-folders', 'ping-and-more', 'spot-the-phish', 'read-the-traffic', 'secret-in-a-photo', 'where-was-it-taken', 'git-never-forgets']) {
      await go(`#/lab/${id}`, `#bench .bench-head`);
      await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
      await check(id);
    }
    await go('#/learn', '#daily .choice');
    await check('learn');
    for (let i = 0; i < 4 && !(await p.locator('.choice.right').count()); i += 1) await p.locator('.choice:not(:disabled)').first().click();
    await check('daily done');
    for (const id of ['kali', 'hacking', 'safety', 'python']) { await go(`#/learn/${id}`, '#step h2'); await check(`path ${id}`); }
    for (const quiz of ['kali?step=4', 'hacking?step=3', 'safety?step=5', 'python?step=2']) { await go(`#/learn/${quiz}`, '.question'); await check(`quiz ${quiz}`); }
    await go('#/following', '.empty');
    await check('following');
    await go('#/saved', '.empty');
    await check('saved');
    await go('#/me', '.badges');
    await check('badges');
    await go('#/post/s9', '.poll');
    await check('poll');
    await go('#/post/s1', '.comment.best');
    await check('post');
    // Changing language keeps a half-written reply.
    await p.fill('.reply textarea', 'draft');
    await p.selectOption('#language', 'en');
    assert.equal(await p.inputValue('.reply textarea'), 'draft');
    await p.selectOption('#language', lang);
    await p.click('#post-actions [data-act=report]');
    await check('report');
    await p.click('[data-form=report] [type=submit]');
    assert.equal(await p.evaluate(() => JSON.parse(localStorage['tcc-demo-v1']).reports[0].reason), 'Not about learning');
    await go('#/reports', '[data-act=close-report]');
    await check('reports');
    await p.reload();
    await p.waitForSelector('#main h1');
    assert.equal(await p.inputValue('#language'), lang); // remembered
    await ctx.close();
  };
  for (const lang of ['en', 'te-Latn', 'te', 'hi']) await Promise.all([run(lang, 'phone'), run(lang, 'desktop')]);
  console.log('languages passed');
  await browser.close();
})().catch((e) => { console.error('languages FAILED', e.message); process.exit(1); });
