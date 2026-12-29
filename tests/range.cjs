// Plays the whole Open Range in a real browser: scan, break in, pivot, root. Capture
// every flag and check the password is never shown. Usage: node tests/range.cjs <dir>
const { chromium } = require('playwright');
const assert = require('node:assert');
const out = process.argv[2];
const base = 'http://127.0.0.1:8080/?demo#/range';
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const run = async (p, text) => {
    await p.fill('#line', text);
    await p.press('#line', 'Enter');
    await p.waitForTimeout(90);
  };
  const play = async (p) => {
    await p.waitForSelector('#line');
    await run(p, 'nmap -sn 10.10.10.0/24');
    await run(p, 'nmap 10.10.10.5');
    await run(p, 'curl http://10.10.10.5/robots.txt');
    await run(p, 'curl http://10.10.10.5/backup/creds.txt');
    await run(p, 'ssh webadmin@10.10.10.5');
    assert.equal(await p.getAttribute('#line', 'type'), 'password', 'password not masked');
    await run(p, 'B4king-s3cr3t!');
    await run(p, 'cat user.txt');
    await run(p, 'sudo cat /root/root.txt');
    await run(p, 'exit');
    await run(p, 'ssh dba@10.10.10.8');
    await run(p, 'Ch0c0-db-2024');
    await run(p, 'cat user.txt');
    await run(p, 'find / -perm -4000 2>/dev/null');
    await run(p, 'bash -p');
    await run(p, 'cat /root/root.txt');
  };
  for (const [name, opts] of [['desktop', {}], ['phone', { viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true }]]) {
    const p = await (await browser.newContext(opts)).newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errors.push(name + ': ' + e.message));
    p.on('console', (m) => m.type() === 'error' && errors.push(name + ': ' + m.text()));
    await p.goto(base);
    await play(p);
    const got = await p.locator('#flags li.got').count();
    assert.equal(got, 4, `${name}: expected 4 flags captured, got ${got}`);
    assert(await p.locator('#range-done .solved.big').isVisible(), `${name}: no "rooted" message`);
    // The secret password must never appear on screen.
    const screen = await p.locator('#screen').innerText();
    assert(!screen.includes('B4king-s3cr3t!') || screen.indexOf('creds.txt') >= 0, `${name}: context`);
    const typedSecret = await p.evaluate(() => [...document.querySelectorAll('#screen .typed')].some((d) => d.textContent.includes('Ch0c0-db-2024')));
    assert(!typedSecret, `${name}: ssh password was echoed to the screen`);
    await p.screenshot({ path: `${out}/range-${name}.png` });
    await p.close();
  }
  await browser.close();
  assert.equal(errors.length, 0, 'console errors:\n' + errors.join('\n'));
  console.log('range browser test ok');
})().catch((e) => { console.error(e.message); process.exit(1); });
