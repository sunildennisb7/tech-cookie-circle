// A small pretend Linux shell for the lab: a folder tree, pipes and the commands
// a beginner needs. Nothing here touches the real computer or the network.
import { SERVER, CRACKED } from './labs.js';

const isDir = (n) => n && typeof n.text !== 'string';
const HOME = ['home', 'student'];
class Fail extends Error {}

function split(line) {
  // Turns a line into commands separated by |, each a list of words. Quotes group words.
  const commands = [[]];
  let word = null;
  let quote = '';
  for (const ch of line) {
    if (quote) { if (ch === quote) quote = ''; else word += ch; } else if (ch === '"' || ch === "'") { quote = ch; word ??= ''; } else if (/\s/.test(ch)) {
      if (word !== null) commands.at(-1).push(word);
      word = null;
    } else if (ch === '|') {
      if (word !== null) commands.at(-1).push(word);
      word = null;
      commands.push([]);
    } else if (ch === '>' || ch === '<' || ch === ';' || ch === '&') throw new Fail(`bash: "${ch}" is not part of this practice shell. Use one command at a time, or join them with |`);
    else word = (word ?? '') + ch;
  }
  if (quote) throw new Fail(`bash: missing closing ${quote}`);
  if (word !== null) commands.at(-1).push(word);
  return commands;
}
const range = (set) => set.replace(/(.)-(.)/g, (_, a, b) => {
  let out = '';
  for (let c = a.charCodeAt(0); c <= b.charCodeAt(0); c += 1) out += String.fromCharCode(c);
  return out;
});

const HELP = `Look around   pwd  ls  cd  cat  file  find  whoami
Work on text  grep  cut  sort  uniq  head  tail  wc  tr  base64  echo
Permissions   chmod  (then run a script with ./name)
Network       nmap  curl  nc
Passwords     john   sudo -l
Files         strings  exiftool  tcpdump -r  git log
Also          clear  help  |  (sends one result into the next command)`;

export function createShell(files, { sudo = null, root: rootFiles = {}, git = null } = {}) {
  const root = { home: { student: structuredClone(files) }, etc: { hostname: { text: 'lab' } }, tmp: {}, root: structuredClone(rootFiles) };
  let asRoot = false;
  let cwd = [...HOME];

  const parts = (path) => {
    const start = path.startsWith('/') ? [] : path.startsWith('~') ? [...HOME] : [...cwd];
    for (const p of path.replace(/^~/, '').split('/')) {
      if (p === '..') start.pop(); else if (p && p !== '.') start.push(p);
    }
    return start;
  };
  const at = (list) => list.reduce((n, p) => (isDir(n) && Object.hasOwn(n, p) ? n[p] : undefined), root);
  const locked = (list) => list[0] === 'root' && !asRoot;
  const node = (cmd, path) => {
    if (locked(parts(path))) throw new Fail(`${cmd}: ${path}: Permission denied`);
    const n = at(parts(path));
    if (!n) throw new Fail(`${cmd}: ${path}: No such file or directory`);
    return n;
  };
  const read = (cmd, names, input) => {
    if (!names.length) {
      if (input === null) throw new Fail(`${cmd}: which file? For example: ${cmd} notes.txt`);
      return input;
    }
    return names.map((name) => {
      const n = node(cmd, name);
      if (isDir(n)) throw new Fail(`${cmd}: ${name}: Is a directory`);
      return n.text;
    }).join('\n');
  };
  const run = (name) => {
    const n = node('bash', name);
    if (isDir(n)) throw new Fail(`bash: ${name}: Is a directory`);
    return n.run ?? n.text;
  };
  const lines = (s) => (s === '' ? [] : s.split('\n'));
  const where = () => { const p = `/${cwd.join('/')}`; return p.startsWith('/home/student') ? `~${p.slice(13)}` : p; };
  // -n 5, -n5 and -5 all mean five.
  const amount = (args, fallback) => {
    const i = args.findIndex((a) => /^-n?\d*$/.test(a));
    if (i < 0) return fallback;
    const [flag] = args.splice(i, 1);
    const n = Number(flag.replace(/\D/g, '') || args.splice(i, 1)[0]);
    if (!n) throw new Fail('How many lines? For example: head -n 5 notes.txt');
    return n;
  };
  const option = (args, letter) => {
    const i = args.findIndex((a) => a.startsWith(`-${letter}`));
    if (i < 0) return null;
    const [flag] = args.splice(i, 1);
    return flag.length > 2 ? flag.slice(2) : args.splice(i, 1)[0];
  };

  const COMMANDS = {
    help: () => HELP,
    pwd: () => `/${cwd.join('/')}`,
    whoami: () => (asRoot ? 'root' : 'student'),
    sudo(args, input) {
      if (!sudo) throw new Fail('sudo: student is not allowed to use sudo in this lab.');
      if (!args.length || args[0] === '-l') return `User student may run these commands on lab:\n${sudo.map((c) => `    (root) NOPASSWD: /usr/bin/${c}`).join('\n')}`;
      const name = args[0].replace('/usr/bin/', '');
      if (!sudo.includes(name)) throw new Fail(`Sorry, user student is not allowed to run ${name} as root.`);
      asRoot = true;
      try { return COMMANDS[name](args.slice(1), input); } finally { asRoot = false; }
    },
    strings: (args) => args.map((f) => { const n = node('strings', f); return n.strings ?? n.text ?? ''; }).join('\n') || 'Usage: strings FILE',
    exiftool: (args) => args.map((f) => node('exiftool', f).exif ?? 'File Type      : TXT').join('\n') || 'Usage: exiftool FILE',
    tcpdump(args) {
      const f = args.filter((a) => !a.startsWith('-')).at(-1);
      if (!f) throw new Fail('Usage: tcpdump -r FILE');
      const n = node('tcpdump', f);
      if (!n.packets) throw new Fail(`tcpdump: ${f}: not a capture file`);
      return n.packets;
    },
    git(args) {
      if (!git) throw new Fail('fatal: not a git repository');
      const change = (c) => `commit ${c.id}\n\n    ${c.text}\n\n${c.diff}`;
      if (args[0] === 'log') return args.includes('-p') ? git.map(change).join('\n\n') : git.map((c) => `${c.id} ${c.text}`).join('\n');
      if (args[0] === 'show') {
        const c = args[1] ? git.find((x) => args[1].length > 3 && x.id.startsWith(args[1])) : git[0];
        if (!c) throw new Fail(`fatal: unknown revision ${args[1]}`);
        return change(c);
      }
      throw new Fail('This practice git knows: git log, and git show ID');
    },
    echo: (args) => args.join(' '),
    clear: () => { throw Object.assign(new Fail(''), { clear: true }); },
    ls(args) {
      const flags = args.filter((a) => /^-/.test(a)).join('');
      const path = args.find((a) => !/^-/.test(a)) || '.';
      const n = node('ls', path);
      let names = isDir(n) ? Object.keys(n).sort((a, b) => a.replace('.', '').localeCompare(b.replace('.', ''))) : [path];
      if (!/a/i.test(flags)) names = names.filter((f) => !f.startsWith('.') || !isDir(n));
      const look = (f) => (isDir(n) ? n[f] : n);
      if (!flags.includes('l')) return names.map((f) => f + (isDir(look(f)) ? '/' : '')).join('  ');
      return names.map((f) => {
        const x = look(f);
        const mode = isDir(x) ? 'drwxr-xr-x' : x.x ? '-rwxr-xr-x' : '-rw-r--r--';
        return `${mode} student ${String(isDir(x) ? 4096 : x.text.length).padStart(5)} ${f}`;
      }).join('\n');
    },
    cd(args) {
      const target = parts(args[0] || '~');
      const n = at(target);
      if (locked(target)) throw new Fail(`bash: cd: ${args[0]}: Permission denied`);
      if (!n) throw new Fail(`bash: cd: ${args[0]}: No such file or directory`);
      if (!isDir(n)) throw new Fail(`bash: cd: ${args[0]}: Not a directory`);
      cwd = target;
      return '';
    },
    cat: (args, input) => read('cat', args, input),
    file: (args) => args.map((f) => {
      const n = node('file', f);
      return `${f}: ${isDir(n) ? 'directory' : n.kind ? n.kind : n.text.startsWith('#!') ? 'Bourne-Again shell script, ASCII text' : 'ASCII text'}`;
    }).join('\n') || 'file: which file?',
    find(args) {
      const start = args[0] && !args[0].startsWith('-') ? args[0] : '.';
      const i = args.indexOf('-name');
      const like = i >= 0 && args[i + 1] ? new RegExp(`^${args[i + 1].replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`) : /./;
      const out = [];
      const walk = (n, path, name) => {
        if (like.test(name)) out.push(path);
        if (isDir(n)) Object.keys(n).forEach((k) => walk(n[k], `${path.replace(/\/$/, '')}/${k}`, k));
      };
      walk(node('find', start), start, start);
      return out.join('\n');
    },
    grep(args, input) {
      const flags = args.filter((a) => /^-[a-z]+$/i.test(a)).join('');
      const [pattern, ...names] = args.filter((a) => !/^-[a-z]+$/i.test(a));
      if (!pattern) throw new Fail('Usage: grep WORD FILE');
      let re;
      try { re = new RegExp(pattern, flags.includes('i') ? 'i' : ''); } catch { throw new Fail('grep: that pattern is not valid'); }
      const found = lines(read('grep', names, input)).filter((l) => re.test(l) !== flags.includes('v'));
      return flags.includes('c') ? String(found.length) : found.join('\n');
    },
    cut(args, input) {
      const a = [...args];
      const by = option(a, 'd') ?? '\t';
      const field = Number(option(a, 'f'));
      if (!field) throw new Fail("Usage: cut -d' ' -f1 FILE");
      return lines(read('cut', a, input)).map((l) => l.split(by)[field - 1] ?? '').join('\n');
    },
    sort(args, input) {
      const flags = args.filter((a) => a.startsWith('-')).join('');
      const list = lines(read('sort', args.filter((a) => !a.startsWith('-')), input));
      list.sort(flags.includes('n') ? (a, b) => parseFloat(a) - parseFloat(b) : undefined);
      return (flags.includes('r') ? list.reverse() : list).join('\n');
    },
    uniq(args, input) {
      const groups = [];
      for (const l of lines(read('uniq', args.filter((a) => !a.startsWith('-')), input))) {
        if (groups.at(-1)?.[1] === l) groups.at(-1)[0] += 1; else groups.push([1, l]);
      }
      return groups.map(([n, l]) => (args.includes('-c') ? `${String(n).padStart(7)} ${l}` : l)).join('\n');
    },
    head(args, input) { const a = [...args]; const n = amount(a, 10); return lines(read('head', a, input)).slice(0, n).join('\n'); },
    tail(args, input) { const a = [...args]; const n = amount(a, 10); return lines(read('tail', a, input)).slice(-n).join('\n'); },
    wc(args, input) {
      const s = read('wc', args.filter((a) => !a.startsWith('-')), input);
      const all = [lines(s).length, (s.match(/\S+/g) || []).length, s.length];
      return args.includes('-l') ? String(all[0]) : all.join(' ');
    },
    tr(args, input) {
      if (args.length !== 2 || input === null) throw new Fail("Usage: cat FILE | tr 'a-z' 'A-Z'");
      const [a, b] = args.map(range);
      return [...input].map((c) => { const i = a.indexOf(c); return i < 0 ? c : b[Math.min(i, b.length - 1)] ?? c; }).join('');
    },
    base64(args, input) {
      const text = read('base64', args.filter((a) => !a.startsWith('-')), input);
      if (!args.some((a) => a === '-d' || a === '--decode')) return btoa(unescape(encodeURIComponent(text)));
      try { return atob(text.trim()); } catch { throw new Fail('base64: invalid input'); }
    },
    chmod(args) {
      const [mode, ...names] = args;
      if (!mode || !names.length) throw new Fail('Usage: chmod +x FILE');
      const on = /^[ua]?\+[rw]*x/.test(mode) || /^[1357]/.test(mode.slice(-3));
      const off = /^[ua]?-[rw]*x/.test(mode) || /^[0246]/.test(mode.slice(-3));
      if (!on && !off) throw new Fail(`chmod: invalid mode: ${mode}`);
      names.forEach((f) => { const n = node('chmod', f); if (!isDir(n)) n.x = on; });
      return '';
    },
    bash: (args) => (args[0] ? run(args[0]) : ''),
    nmap(args) {
      const target = args.filter((a) => !a.startsWith('-')).at(-1);
      if (!target) throw new Fail(`Usage: nmap ${SERVER.ip}`);
      if (target !== SERVER.ip) throw new Fail(`This practice network only has ${SERVER.ip}. Only scan machines you have permission to test.`);
      return `Starting Nmap\nNmap scan report for ${SERVER.ip}\nHost is up (0.0021s latency).\nNot shown: 997 closed ports\n\nPORT      STATE SERVICE\n${SERVER.ports.map(([p, s]) => `${`${p}/tcp`.padEnd(9)} open  ${s}`).join('\n')}\n\nNmap done: 1 IP address (1 host up) scanned`;
    },
    nc(args) {
      const [host, port] = args.filter((a) => !a.startsWith('-'));
      if (!host || !port) throw new Fail(`Usage: nc ${SERVER.ip} PORT`);
      if (host !== SERVER.ip) throw new Fail(`nc: ${host}: not part of the practice network`);
      if (!SERVER.ports.some(([p]) => String(p) === port)) throw new Fail(`nc: connect to ${host} port ${port} failed: Connection refused`);
      return SERVER.talk[port] || '(connected, but nothing answers. Try curl for a website.)';
    },
    curl(args) {
      const url = args.find((a) => !a.startsWith('-'));
      if (!url) throw new Fail(`Usage: curl http://${SERVER.ip}/`);
      const [, host, path = '/'] = url.match(/^(?:http:\/\/)?([^/]+)(\/.*)?$/) || [];
      if (host !== SERVER.ip) throw new Fail(`curl: (6) ${host || url} is not part of the practice network. Try http://${SERVER.ip}/`);
      if (path.startsWith('/view?file=')) {
        const at2 = [];
        for (const p of `/var/www/site/pages/${decodeURIComponent(path.slice(11).replace(/%(?![0-9a-f]{2})/gi, '%25'))}`.split('/')) { if (p === '..') at2.pop(); else if (p && p !== '.') at2.push(p); }
        const found = `/${at2.join('/')}`;
        return SERVER.disk[found] ?? `File not found: ${found}`;
      }
      return SERVER.pages[path] ?? SERVER.pages[`${path}/`] ?? '<h1>404 Not Found</h1>';
    },
    john(args) {
      const a = args.filter((x) => !x.startsWith('--format'));
      let list = a.find((x) => x.startsWith('--wordlist'));
      if (!list) throw new Fail('Usage: john --wordlist=words.txt hash.txt');
      a.splice(a.indexOf(list), 1);
      list = list.split('=')[1] || a.shift();
      const words = lines(read('john', [list], null));
      const hash = read('john', a, null).trim();
      const word = CRACKED[hash];
      const head = `Loaded 1 password hash (Raw-MD5)\nTrying ${words.length} words...\n`;
      return head + (word && words.includes(word) ? `${word}        (?)\n1g 0:00:00:01 DONE. Session completed.` : 'No password found in this list.');
    },
  };
  COMMANDS.sh = COMMANDS.bash;

  return {
    prompt: () => `student@lab:${where()}$`,
    names: () => [...Object.keys(COMMANDS), ...Object.keys(at(cwd))],
    // Returns { out, clear }.
    exec(line) {
      try {
        let input = null;
        const all = split(line);
        for (const [name, ...args] of all) {
          if (name === undefined) { if (all.length > 1) throw new Fail('bash: syntax error near |'); return { out: '' }; }
          if (Object.hasOwn(COMMANDS, name)) input = COMMANDS[name](args, input);
          else if (name.includes('/')) {
            const n = node('bash', name);
            if (isDir(n)) throw new Fail(`bash: ${name}: Is a directory`);
            if (!n.x) throw new Fail(`bash: ${name}: Permission denied`);
            input = run(name);
          } else throw new Fail(`${name}: command not found. Type help to see what you can use.`);
        }
        return { out: input ?? '' };
      } catch (e) {
        if (!(e instanceof Fail)) throw e;
        return { out: e.message, clear: !!e.clear };
      }
    },
  };
}
