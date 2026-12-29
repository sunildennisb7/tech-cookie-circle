// The Open Range: a make-believe network of computers that live entirely inside this
// page. Learners scan it, break in and move from one machine to the next with real
// commands. Nothing here ever touches a real computer or the internet.

const flag = (v) => v;
export const FLAGS = [
  { id: 'web-user', value: 'TCC{enumeration_opens_doors}', label: 'web01: user flag' },
  { id: 'web-root', value: 'TCC{sudo_cat_reads_everything}', label: 'web01: root flag' },
  { id: 'db-user', value: 'TCC{never_reuse_a_password}', label: 'db01: user flag' },
  { id: 'db-root', value: 'TCC{suid_bash_gives_root}', label: 'db01: root flag' },
];

// Each machine: open ports, its users and passwords, a small filesystem, the sudo
// rules of each user, and any program left wrongly marked SUID (a way to become root).
export const NETWORK = {
  you: '10.10.10.2',
  subnet: '10.10.10.0/24',
  hosts: {
    '10.10.10.2': {
      name: 'kali', self: true, ports: [],
      users: { hacker: '' },
      fs: {
        home: { hacker: {
          'wordlist.txt': { text: ['123456', 'password', 'qwerty', 'letmein', 'dragon', 'monkey', 'B4king-s3cr3t!', 'cookie', 'admin', 'welcome'].join('\n') },
          'readme.txt': { text: 'Your attack box. Two targets are on this network.\nStart with:  nmap -sn 10.10.10.0/24' },
        } },
      },
    },
    '10.10.10.5': {
      name: 'web01', ports: [[22, 'ssh', 'OpenSSH 8.2p1'], [80, 'http', 'Apache httpd 2.4.41']],
      users: { webadmin: 'B4king-s3cr3t!' },
      http: {
        '/': '<h1>Cookie Bakery</h1>\n<p>Order fresh cookies online.</p>\n<!-- site still under construction -->',
        '/robots.txt': 'User-agent: *\nDisallow: /backup/',
        '/backup/': 'Index of /backup/\n  creds.txt\n  notes.txt',
        '/backup/notes.txt': 'Remember to delete this folder before go-live!',
        '/backup/creds.txt': 'web admin login\nwebadmin:B4king-s3cr3t!',
      },
      sudo: { webadmin: ['cat'] },
      suid: [],
      fs: {
        home: { webadmin: {
          'user.txt': { text: flag('TCC{enumeration_opens_doors}') },
          '.bash_history': { text: 'ls -la\nmysql -h 10.10.10.8 -u dba -p\nclear\nsudo -l' },
        } },
        root: { 'root.txt': { text: `${flag('TCC{sudo_cat_reads_everything}')}\n\n# reminder: db01 (10.10.10.8) dba password is Ch0c0-db-2024` } },
        var: { www: { site: { 'index.html': { text: 'Cookie Bakery' } } } },
      },
    },
    '10.10.10.8': {
      name: 'db01', ports: [[22, 'ssh', 'OpenSSH 8.2p1']],
      users: { dba: 'Ch0c0-db-2024' },
      sudo: {},
      suid: ['bash'],
      fs: {
        home: { dba: {
          'user.txt': { text: flag('TCC{never_reuse_a_password}') },
          'notes.txt': { text: 'The old bash was left with the SUID bit by mistake.\nMust fix during maintenance.' },
        } },
        root: { 'root.txt': { text: flag('TCC{suid_bash_gives_root}') } },
      },
    },
  },
};

const isDir = (n) => n && typeof n.text !== 'string';
class Fail extends Error {}

const HELP = `Find machines   nmap -sn 10.10.10.0/24      (which computers are on the network)
Scan one host   nmap 10.10.10.5             (-sV also shows versions)
Visit a website curl http://10.10.10.5/
Log in          ssh webadmin@10.10.10.5
Look around     pwd  ls  ls -la  cd  cat  grep  find
Who am I        whoami  id  hostname  ifconfig
Become root     sudo -l   sudo cat FILE   bash -p   exit
Also            clear  help`;

export function createNet() {
  const captured = new Set();
  // A stack of sessions. The last one is where you are now. You start on your own box.
  const stack = [{ ip: NETWORK.you, user: 'hacker', cwd: ['home', 'hacker'] }];
  let pending = null; // waiting for an ssh password

  const here = () => stack.at(-1);
  const host = (ip) => NETWORK.hosts[ip];
  const now = () => host(here().ip);
  const homeOf = (user) => (user === 'root' ? ['root'] : ['home', user]);

  const parts = (path) => {
    const s = here();
    const start = path.startsWith('/') ? [] : path.startsWith('~') ? homeOf(s.user) : [...s.cwd];
    for (const p of path.replace(/^~/, '').split('/')) {
      if (p === '..') start.pop(); else if (p && p !== '.') start.push(p);
    }
    return start;
  };
  const at = (list) => list.reduce((n, p) => (isDir(n) && Object.hasOwn(n, p) ? n[p] : undefined), now().fs);
  const locked = (list) => list[0] === 'root' && here().user !== 'root';
  const node = (cmd, path) => {
    const list = parts(path);
    if (locked(list)) throw new Fail(`${cmd}: ${path}: Permission denied`);
    const n = at(list);
    if (n === undefined) throw new Fail(`${cmd}: ${path}: No such file or directory`);
    return n;
  };
  const capture = (text) => { for (const f of FLAGS) if (text.includes(f.value)) captured.add(f.id); return text; };

  const COMMANDS = {
    help: () => HELP,
    clear: () => { throw Object.assign(new Fail(''), { clear: true }); },
    whoami: () => here().user,
    id: () => { const u = here().user; return u === 'root' ? 'uid=0(root) gid=0(root) groups=0(root)' : `uid=1000(${u}) gid=1000(${u}) groups=1000(${u})`; },
    hostname: () => now().name,
    ifconfig: () => `eth0: inet ${here().ip}  netmask 255.255.255.0`,
    pwd: () => `/${here().cwd.join('/')}`,
    echo: (args) => args.join(' '),
    exit() {
      if (stack.length === 1) throw new Fail('You are already on your own attack box.');
      const left = stack.pop();
      return `logout\nConnection to ${left.ip} closed.`;
    },
    nmap(args) {
      const sweep = args.includes('-sn');
      const versions = args.includes('-sV');
      const target = args.filter((a) => !a.startsWith('-')).at(-1);
      if (!target) throw new Fail('Usage: nmap -sn 10.10.10.0/24   or   nmap 10.10.10.5');
      if (target === NETWORK.subnet || target.endsWith('.0/24')) {
        const up = Object.entries(NETWORK.hosts);
        return `Starting Nmap\n${up.map(([ip, h]) => `Nmap scan report for ${ip}${h.self ? ' (you)' : ''}\nHost is up (0.0012s latency).`).join('\n')}\n\nNmap done: 256 IP addresses (${up.length} hosts up) scanned`;
      }
      const h = host(target);
      if (!h) return `Starting Nmap\nNote: Host seems down. (10.10.10.0/24 has a few machines — find them with nmap -sn)`;
      if (!h.ports.length) return `Starting Nmap\nNmap scan report for ${target}\nHost is up.\nAll 1000 scanned ports are closed`;
      const head = `Starting Nmap\nNmap scan report for ${target} (${h.name})\nHost is up (0.0016s latency).\n\nPORT     STATE SERVICE${versions ? ' VERSION' : ''}`;
      const rows = h.ports.map(([p, s, v]) => `${`${p}/tcp`.padEnd(9)}open  ${s}${versions ? `   ${v}` : ''}`).join('\n');
      return `${head}\n${rows}\n\nNmap done: 1 IP address (1 host up) scanned`;
    },
    curl(args) {
      const url = args.find((a) => !a.startsWith('-'));
      if (!url) throw new Fail('Usage: curl http://10.10.10.5/');
      const [, ip, path = '/'] = url.match(/^(?:http:\/\/)?([^/]+)(\/.*)?$/) || [];
      const h = host(ip);
      if (!h || !h.ports.some(([p]) => p === 80)) throw new Fail(`curl: (7) Failed to connect to ${ip || url}: no web server there`);
      const page = h.http[path] ?? h.http[`${path}/`];
      return page === undefined ? `<h1>404 Not Found</h1>` : capture(page);
    },
    ssh(args) {
      const target = args.filter((a) => !a.startsWith('-')).at(-1);
      if (!target) throw new Fail('Usage: ssh user@10.10.10.5');
      const [user, ip] = target.includes('@') ? target.split('@') : [here().user, target];
      const h = host(ip);
      if (!h || !h.ports.some(([p]) => p === 22)) throw new Fail(`ssh: connect to host ${ip} port 22: Connection refused`);
      pending = { user, ip };
      throw Object.assign(new Fail(''), { ask: true });
    },
    sudo(args, input) {
      const rules = now().sudo?.[here().user];
      if (!args.length || args[0] === '-l') {
        if (!rules) throw new Fail(`Sorry, user ${here().user} may not run sudo on ${now().name}.`);
        return `User ${here().user} may run the following commands on ${now().name}:\n${rules.map((c) => `    (root) NOPASSWD: /usr/bin/${c}`).join('\n')}`;
      }
      const name = args[0].replace('/usr/bin/', '').replace('/bin/', '');
      if (!rules || !rules.includes(name)) throw new Fail(`Sorry, user ${here().user} is not allowed to run '${name}' as root on ${now().name}.`);
      const saved = here().user;
      here().user = 'root';
      try { return COMMANDS[name](args.slice(1), input); } finally { here().user = saved; }
    },
    bash(args) {
      if (args.includes('-p')) {
        if (!(now().suid || []).includes('bash')) throw new Fail('bash: running with -p changed nothing (bash is not SUID here).');
        here().user = 'root';
        here().cwd = ['root'];
        return 'root shell! (the SUID bit let bash keep root privileges)';
      }
      return '';
    },
    ls(args) {
      const flags = args.filter((a) => /^-/.test(a)).join('');
      const path = args.find((a) => !/^-/.test(a)) || '.';
      const n = node('ls', path);
      let names = isDir(n) ? Object.keys(n).sort() : [path];
      if (!/a/i.test(flags)) names = names.filter((f) => !f.startsWith('.') || !isDir(n));
      if (!flags.includes('l')) return names.map((f) => f + (isDir(isDir(n) ? n[f] : n) ? '/' : '')).join('  ');
      return names.map((f) => {
        const x = isDir(n) ? n[f] : n;
        const owner = here().cwd[0] === 'root' ? 'root' : here().user;
        return `${isDir(x) ? 'drwxr-xr-x' : '-rw-r--r--'} ${owner} ${String(isDir(x) ? 4096 : x.text.length).padStart(5)} ${f}`;
      }).join('\n');
    },
    cd(args) {
      const target = parts(args[0] || '~');
      if (locked(target)) throw new Fail(`bash: cd: ${args[0]}: Permission denied`);
      const n = at(target);
      if (n === undefined) throw new Fail(`bash: cd: ${args[0]}: No such file or directory`);
      if (!isDir(n)) throw new Fail(`bash: cd: ${args[0]}: Not a directory`);
      here().cwd = target;
      return '';
    },
    cat(args) {
      if (!args.length) throw new Fail('cat: which file? For example: cat user.txt');
      return capture(args.map((f) => { const n = node('cat', f); if (isDir(n)) throw new Fail(`cat: ${f}: Is a directory`); return n.text; }).join('\n'));
    },
    grep(args) {
      const flags = args.filter((a) => /^-[a-z]+$/i.test(a)).join('');
      const [pattern, ...names] = args.filter((a) => !/^-[a-z]+$/i.test(a));
      if (!pattern || !names.length) throw new Fail('Usage: grep WORD FILE');
      let re;
      try { re = new RegExp(pattern, flags.includes('i') ? 'i' : ''); } catch { throw new Fail('grep: bad pattern'); }
      const text = names.map((f) => node('grep', f).text || '').join('\n');
      return capture(text.split('\n').filter((l) => re.test(l)).join('\n'));
    },
    find(args) {
      if (args.includes('-perm') && args.some((a) => a.includes('4000'))) {
        const suid = (now().suid || []).map((b) => `/usr/bin/${b}`);
        return suid.length ? suid.join('\n') : '(no SUID programs found)';
      }
      const start = args[0] && !args[0].startsWith('-') ? args[0] : '.';
      const i = args.indexOf('-name');
      const like = i >= 0 && args[i + 1] ? new RegExp(`^${args[i + 1].replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`) : /./;
      const out = [];
      const walk = (n, path, name) => {
        if (!locked(parts(path)) && like.test(name)) out.push(path);
        if (isDir(n)) for (const k of Object.keys(n)) walk(n[k], `${path.replace(/\/$/, '')}/${k}`, k);
      };
      try { walk(node('find', start), start, start); } catch { /* skip locked */ }
      return out.join('\n');
    },
    hydra(args) {
      const line = args.join(' ');
      const user = (line.match(/-l\s+(\S+)/) || [])[1];
      const listName = (line.match(/-P\s+(\S+)/) || [])[1];
      const target = ((line.match(/ssh:\/\/(\S+)/) || [])[1] || args.filter((a) => !a.startsWith('-') && a.includes('.')).at(-1) || '').replace('ssh://', '');
      if (!user || !listName || !target) throw new Fail('Usage: hydra -l webadmin -P wordlist.txt ssh://10.10.10.5');
      const h = host(target);
      if (!h || !h.ports.some(([p]) => p === 22)) throw new Fail(`hydra: could not connect to ssh://${target}`);
      let words;
      try { words = node('hydra', listName).text.split('\n'); } catch { throw new Fail(`hydra: cannot open ${listName}`); }
      const real = h.users[user];
      const found = words.includes(real);
      return `Hydra starting\n[DATA] trying ${words.length} passwords for user ${user}\n${found ? `[22][ssh] host: ${target}   login: ${user}   password: ${real}\n1 valid password found` : '0 valid passwords found (try another wordlist)'}`;
    },
  };
  COMMANDS.sh = COMMANDS.bash;

  const split = (line) => line.trim().match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g)?.map((w) => w.replace(/^['"]|['"]$/g, '')) || [];

  return {
    captured: () => captured,
    atHost: () => now().name,
    prompt() {
      if (pending) return `${pending.user}@${pending.ip}'s password:`;
      const s = here();
      const mark = s.user === 'root' ? '#' : '$';
      const path = `/${s.cwd.join('/')}`.replace(`/${(s.user === 'root' ? 'root' : `home/${s.user}`)}`, '~');
      return `${s.user}@${now().name}:${path}${mark}`;
    },
    masked: () => !!pending,
    names: () => [...Object.keys(COMMANDS), ...Object.keys(at(here().cwd) || {})],
    exec(line) {
      if (pending) {
        const { user, ip } = pending;
        pending = null;
        const h = host(ip);
        if (h && h.users[user] === line) {
          stack.push({ ip, user, cwd: [...(user === 'root' ? ['root'] : ['home', user])] });
          return { out: `Welcome to ${h.name} (Ubuntu 20.04 LTS)\nLast login: Tue Dec 29 09:14 2026 from ${NETWORK.you}` };
        }
        return { out: `Permission denied, please try again.\n${user}@${ip}: Permission denied (password).` };
      }
      const words = split(line);
      if (!words.length) return { out: '' };
      const [name, ...args] = words;
      try {
        if (name.includes('/') && !Object.hasOwn(COMMANDS, name)) {
          const base = name.split('/').pop();
          if (Object.hasOwn(COMMANDS, base)) return { out: COMMANDS[base](args, null) ?? '' };
          const n = node('bash', name);
          throw new Fail(isDir(n) ? `bash: ${name}: Is a directory` : `bash: ${name}: Permission denied`);
        }
        if (!Object.hasOwn(COMMANDS, name)) throw new Fail(`${name}: command not found. Type help to see what you can use.`);
        return { out: COMMANDS[name](args, null) ?? '' };
      } catch (e) {
        if (!(e instanceof Fail)) throw e;
        return { out: e.message, clear: !!e.clear, ask: !!e.ask };
      }
    },
  };
}
