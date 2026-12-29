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
test('new terminal labs', () => {
  const run = (id, ...commands) => { const sh = createShell(lab(id).files, lab(id)); return commands.map((c) => sh.exec(c).out).at(-1); };
  assert.match(run('borrowed-power', 'cat /root/flag.txt'), /Permission denied/);
  assert.match(run('borrowed-power', 'cd /root'), /Permission denied/);
  assert.match(run('borrowed-power', 'ls ../../root'), /Permission denied/);
  assert.match(run('borrowed-power', 'find /'), /home/);
  assert.match(run('borrowed-power', 'sudo ls /root'), /not allowed/);
  assert.match(run('borrowed-power', 'sudo -l'), /cat/);
  assert.equal(run('borrowed-power', 'sudo cat /root/flag.txt'), lab('borrowed-power').answer);
  assert.match(run('borrowed-power', 'sudo cat nope', 'cat /root/flag.txt'), /Permission denied/); // root ends after each command
  assert.match(run('climb-the-folders', 'curl http://10.10.10.5/view?file=menu.txt'), /Butter/);
  assert.match(run('climb-the-folders', 'curl http://10.10.10.5/view?file=../x%'), /not found/);
  assert(run('climb-the-folders', lab('climb-the-folders').command).includes(lab('climb-the-folders').answer));
  assert(run('read-the-traffic', lab('read-the-traffic').command).includes(lab('read-the-traffic').answer));
  assert(!run('read-the-traffic', 'cat capture.pcap').includes('cookie-lover'));
  assert(run('secret-in-a-photo', 'strings cookie.jpg').includes(lab('secret-in-a-photo').answer));
  assert(!run('secret-in-a-photo', 'cat cookie.jpg').includes('TCC{'));
  assert(run('where-was-it-taken', 'exiftool holiday.jpg').includes(lab('where-was-it-taken').answer));
  assert(!run('git-never-forgets', 'cat config.txt').includes('TCC{'));
  assert.match(run('git-never-forgets', 'git log'), /7be20f3/);
  assert(run('git-never-forgets', 'git show 7be20f3').includes(lab('git-never-forgets').answer));
  assert.match(run('hidden-file', 'git log'), /not a git/);
  assert.match(run('hidden-file', 'sudo cat x'), /not allowed/);
});
