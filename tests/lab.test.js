// Every lab can be solved the way it teaches, and wrong approaches fail.
import { test } from 'node:test';
import assert from 'node:assert';
import { LABS } from '../js/labs.js';
import { createShell } from '../js/terminal.js';
import { query, loginQuery } from '../js/sql.js';

const lab = (id) => LABS.find((l) => l.id === id);
const solve = (id, ...commands) => { const sh = createShell(lab(id).files); return commands.map((c) => sh.exec(c).out).at(-1); };

test('terminal labs', () => {
  assert(!solve('hidden-file', 'ls').includes('flag'));
  assert(solve('hidden-file', 'ls -a').includes('.flag.txt'));
  assert.equal(solve('hidden-file', 'cat .flag.txt'), lab('hidden-file').answer);
  assert.match(solve('make-it-run', './unlock.sh'), /Permission denied/);
  assert.equal(solve('make-it-run', 'chmod +x unlock.sh', './unlock.sh'), lab('make-it-run').answer);
  assert.equal(solve('make-it-run', 'chmod 755 unlock.sh', './unlock.sh'), lab('make-it-run').answer);
  assert.match(solve('make-it-run', 'chmod 644 unlock.sh', './unlock.sh'), /Permission denied/);
  const top = solve('catch-the-attacker', `${lab('catch-the-attacker').command} | sort -n | tail -n 1`);
  assert(top.endsWith(lab('catch-the-attacker').answer), top);
  assert.match(solve('scan-the-server', 'nmap -sV 10.10.10.5'), /31337/);
  assert(solve('scan-the-server', 'nc 10.10.10.5 31337').includes(lab('scan-the-server').answer));
  assert.match(solve('scan-the-server', 'nmap example.com'), /permission/);
  assert.match(solve('forgotten-page', 'curl http://10.10.10.5/robots.txt'), /old-backup/);
  assert(solve('forgotten-page', 'curl 10.10.10.5/old-backup/users.bak').includes(lab('forgotten-page').answer));
  assert(solve('weak-password', lab('weak-password').command).includes(lab('weak-password').answer));
  assert.equal(solve('decode', lab('decode').command), lab('decode').answer);
});
test('the shell copes with mistakes', () => {
  const sh = createShell({ 'a b.txt': { text: 'x' }, d: {} });
  for (const line of ['', '   ', '|', 'cat', 'cat nope', 'cat d', 'cd nope', 'grep', 'grep [ "a b.txt"', "echo 'x", 'constructor', 'cat __proto__', 'tr a b', 'cut x', 'head -n', 'chmod', 'john', 'nc', 'curl', 'base64 -d "a b.txt"', 'ls | | ls', 'rm -rf /', 'echo a > b', './d', 'sort nope', 'cd ../../../..']) assert.equal(typeof sh.exec(line).out, 'string', line);
  assert.equal(sh.exec('cd ~').out, '');
  assert.equal(sh.exec('cat "a b.txt"').out, 'x');
});
test('sql injection', () => {
  const login = (u, p = '') => query(loginQuery(u, p)).map((r) => r.name);
  assert.deepEqual(login('admin', 'guess'), []);
  assert.deepEqual(login('admin', 'v9#Lq2!xRw8'), ['admin']);
  for (const u of ["admin' --", "admin'#", "' OR 1=1 --", "' or '1'='1' -- ", "admin' OR '1'='2"]) assert.equal(login(u)[0], 'admin', u);
  assert.equal(login('x', "' OR '1'='1")[0], 'admin');
  assert.throws(() => login("admin'"));
  assert.throws(() => login("' ) --"));
});
