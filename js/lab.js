// The hacking lab: a list of exercises, and a safe workbench for each one.
import { LABS, TRACKS } from './labs.js';
import { createShell } from './terminal.js';
import { query, loginQuery } from './sql.js';
import { esc } from './format.js';
import { tr } from './i18n.js';
import { burst } from './motion.js';

const KEY = 'tcc-lab';
const cube = '<span class="cube" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>';
const flagOf = (id) => LABS.find((l) => l.id === id).answer;

export function createLab(ui) {
  const { $, main, store } = ui;
  let done = new Set();
  const readLocal = () => { try { return JSON.parse(localStorage[KEY]) || []; } catch { return []; } };
  done = new Set(readLocal());
  let owner = '';

  // Progress made before joining is added to the account.
  async function follow(uid) {
    if (uid === owner) return;
    const left = owner && !uid;
    owner = uid;
    if (left) { done = new Set(); localStorage.removeItem(KEY); refresh(); return; }
    if (!uid) return;
    try {
      const remote = await store.getLabDone();
      if (owner !== uid) return;
      const all = new Set([...remote, ...done]);
      if (all.size > remote.length) await store.saveLabDone([...all]);
      done = all;
      localStorage[KEY] = JSON.stringify([...done]);
      refresh();
      ui.progress();
    } catch (e) { console.info('Lab progress stays on this device:', e.code); }
  }
  function finish(id) {
    done.add(id);
    localStorage[KEY] = JSON.stringify([...done]);
    if (owner) store.saveLabDone([...done]).catch((e) => console.info('Lab progress stays on this device:', e.code));
    ui.progress();
  }
  const refresh = () => { if ($('#lab-list')) list(); };

  function list() {
    const solved = LABS.filter((l) => done.has(l.id)).length;
    main.innerHTML = `<div class="section-head"><div><h1>${tr('Hacking lab')}</h1>
        <p class="quiet">${tr('Practise on pretend computers that live inside this page. Nothing here touches a real system, so you cannot break anything.')}</p></div></div>
      <a class="card range-cta" href="#/range"><span class="range-cta-badge">${tr('New')}</span><div><h2>${tr('The Open Range')}</h2>
        <p>${tr('A full network of machines to hack through with real commands: scan, break in, grab the flag and move to the next one.')}</p>
        <span class="btn primary">${tr('Enter the range')}</span></div></a>
      <div class="lab-progress" id="lab-list"><span class="pips" aria-hidden="true">${LABS.map((l) => `<i${done.has(l.id) ? ' class="on"' : ''}></i>`).join('')}</span>
        <strong>${tr('{n} of {total} solved', { n: solved, total: LABS.length })}</strong>
        ${ui.me?.name ? '' : `<button class="link" data-act="join">${tr('Join to keep your progress on all your devices.')}</button>`}</div>
      ${TRACKS.map((t, i) => `<section class="track"><h2>${tr(t)}</h2><ul class="labs">${LABS.filter((l) => l.track === i).map((l) => `
        <li class="card lab-card${done.has(l.id) ? ' done' : ''}">${cube}<div><h3><a href="#/lab/${l.id}">${tr(l.title)}</a></h3>
          <p class="meta"><span>${tr(l.level)}</span>${done.has(l.id) ? `<span class="solved">${tr('Solved')}</span>` : ''}</p></div></li>`).join('')}</ul></section>`).join('')}
      <p class="quiet">${tr('Only use these skills on systems you own or have written permission to test.')}</p>`;
    if (solved === LABS.length) $('.lab-progress strong').textContent = tr('You solved every lab. Share it in the community!');
  }

  function open(id, from = '') {
    const at = LABS.findIndex((l) => l.id === id);
    const lab = LABS[at];
    const next = LABS[at + 1];
    const back = from ? `<a href="#/learn/${from}">${tr('Back to {path}', { path: ui.pathTitle(from) })}</a>` : `<a href="#/lab">${tr('Back to all labs')}</a>`;
    main.innerHTML = `<p>${back}</p>
      <h1>${tr(lab.title)}</h1>
      <div class="lab"><div class="brief">
        <h2>${tr('What you will learn')}</h2><p>${esc(tr(lab.learn))}</p>
        <h2>${tr('Your task')}</h2><p>${esc(tr(lab.task))}</p>
        <details><summary>${tr('Show a hint')}</summary><p>${esc(tr(lab.hint))}</p>
          <details><summary>${tr('Show what to type')}</summary><p><code class="raw">${esc(lab.command)}</code></p></details></details>
        <form data-form="flag" class="flag"><label>${tr('Your answer')}<input name="flag" required maxlength="100" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
          <p class="error" role="alert"></p><button type="submit" class="btn primary">${tr('Check answer')}</button></form>
        <div id="after"></div>
      </div><div class="bench" id="bench"></div></div>
      <p class="quiet"><a href="#/topic/ethical-hacking">${tr('Stuck? Ask the community')}</a></p>`;
    ui.setTitle(tr(lab.title));
    ui.decode($('h1', main));
    const after = () => {
      if (!done.has(id)) return;
      $('#after').innerHTML = `<div class="defend"><p class="solved">${tr('Solved')}</p><h2>${tr('How to defend against this')}</h2><p>${esc(tr(lab.defend))}</p>
        ${from ? back.replace('<a', '<a class="btn primary"') : `<a class="btn" href="${next ? `#/lab/${next.id}` : '#/lab'}">${next ? tr('Next lab') : tr('Back to all labs')}</a>`}</div>`;
    };
    after();
    check = async (value, form) => {
      const clean = (s) => s.trim().toLowerCase();
      if (clean(value) !== clean(lab.answer)) throw ui.friendly(tr('Not quite. Look again and check every letter.'));
      const first = !done.has(id);
      finish(id);
      after();
      if (first) { burst($('[type=submit]', form), 60); ui.toast(tr('Solved! Well done.')); }
    };
    return BENCHES[lab.bench]($('#bench'), lab);
  }
  let check = null;

  const BENCHES = {
    terminal(box, lab) {
      let shell = createShell(lab.files, lab);
      const history = [];
      let back = 0;
      box.innerHTML = `<div class="bench-head"><span>${tr('Practice terminal')}</span><button type="button" class="link" id="again">${tr('Start again')}</button></div>
        <div class="screen raw" id="screen" role="log" tabindex="0"></div>
        <form id="shell" class="raw"><label for="line" id="prompt"></label><input id="line" aria-label="${tr('Type a command')}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send"></form>
        <div class="keys" role="group">${['Tab', '↑', '|', '-', "'", '.', '/'].map((k) => `<button type="button" data-key="${esc(k)}">${esc(k)}</button>`).join('')}</div>
        <p class="quiet">${tr('Type help and press Enter to see the commands.')}</p>`;
      const screen = $('#screen');
      const line = $('#line');
      const print = (text, cls = '') => {
        const row = document.createElement('div');
        row.className = cls;
        row.textContent = text;
        if (text.includes('TCC{')) row.classList.add('found');
        screen.append(row);
        screen.scrollTop = screen.scrollHeight;
      };
      const ready = () => { $('#prompt').textContent = shell.prompt(); };
      const complete = () => {
        const [, start, word] = line.value.match(/^(.*[\s|])?(.*)$/s);
        const folder = word.includes('/') ? null : shell.names();
        if (!word || !folder) return false;
        const fits = folder.filter((n) => n.startsWith(word));
        if (fits.length === 1) line.value = `${start || ''}${fits[0]} `;
        else if (fits.length) print(fits.join('  '), 'dim');
        return true;
      };
      const older = (by) => { back = Math.min(history.length, Math.max(0, back + by)); line.value = back ? history[history.length - back] : ''; };
      $('#shell').addEventListener('submit', (e) => {
        e.preventDefault();
        e.stopPropagation();
        // Phone keyboards like to swap in curly quotes and long dashes.
        const text = line.value.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/—/g, '--').replace(/–/g, '-');
        print(`${shell.prompt()} ${text}`, 'typed');
        if (text.trim()) history.push(text);
        back = 0;
        line.value = '';
        const r = shell.exec(text);
        if (r.clear) screen.textContent = ''; else if (r.out) print(r.out);
        ready();
      });
      line.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); older(e.key === 'ArrowUp' ? 1 : -1); }
        if (e.key === 'Tab' && !e.shiftKey && complete()) e.preventDefault();
      });
      $('.keys', box).addEventListener('click', (e) => {
        const k = e.target.dataset.key;
        if (!k) return;
        line.focus();
        if (k === 'Tab') complete(); else if (k === '↑') older(1); else line.setRangeText(k, line.selectionStart, line.selectionEnd, 'end');
      });
      screen.addEventListener('click', () => { if (!String(getSelection())) line.focus(); });
      $('#again').onclick = () => { shell = createShell(lab.files, lab); screen.textContent = ''; ready(); line.focus(); };
      ready();
      if (matchMedia('(hover: hover)').matches) line.focus({ preventScroll: true });
    },

    login(box, lab) {
      box.innerHTML = `<div class="bench-head"><span>${tr('Practice website')}</span></div>
        <form class="site raw" id="site"><b>Cookie Bank</b><label>Username<input id="u" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
          <label>Password<input id="p" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button class="btn">Log in</button><p id="site-says" role="status"></p></form>
        <p class="bench-label">${tr('The query this site sends')}</p><pre class="raw"><code id="sql"></code></pre>`;
      const sql = () => loginQuery($('#u').value.replace(/[‘’]/g, "'").replace(/—/g, '--'), $('#p').value.replace(/[‘’]/g, "'").replace(/—/g, '--'));
      const show = () => { $('#sql').textContent = sql(); };
      box.addEventListener('input', show);
      $('#site').addEventListener('submit', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const says = $('#site-says');
        says.className = '';
        try {
          const [who] = query(sql());
          says.textContent = !who ? 'Wrong username or password.' : who.name === 'admin' ? `Welcome, admin! ${flagOf(lab.id)}` : `Welcome, ${who.name}! (only admin can see the flag)`;
          if (who?.name === 'admin') says.className = 'found';
        } catch (err) { says.textContent = `Database error: ${err.message}`; }
      });
      show();
    },

    cookie(box, lab) {
      box.innerHTML = `<div class="bench-head"><span>${tr('Practice website')}</span></div>
        <div class="site raw" id="site" role="status"></div>
        <p class="bench-label">${tr('Cookies in your browser')}</p>
        <form id="jar" class="jar"><label class="raw">role =<input id="role" value="guest" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button class="btn">${tr('Reload the page')}</button></form>`;
      const load = () => {
        const admin = $('#role').value.trim().toLowerCase() === 'admin';
        $('#site').innerHTML = admin
          ? `<b>Admin panel</b><p>Welcome back, boss.</p><p class="found">${esc(flagOf(lab.id))}</p>`
          : `<b>Cookie Shop</b><p>You are signed in as: ${esc($('#role').value)}</p><p>The admin panel is for the admin role only.</p>`;
      };
      $('#jar').addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); load(); });
      load();
    },

    bill(box, lab) {
      const bills = { 101: ['admin', flagOf(lab.id)], 102: ['Ravi', '3 butter cookies'], 103: ['Meena', '1 birthday cake'], 104: ['You', '2 chocolate cookies'] };
      box.innerHTML = `<div class="bench-head"><span>${tr('Practice website')}</span></div>
        <form class="address raw" id="address"><input id="url" value="https://cookie.shop/bill?id=104" aria-label="${tr('Web address')}" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn">${tr('Go')}</button></form>
        <div class="site raw" id="site" role="status"></div>`;
      const load = () => {
        const id = $('#url').value.trim().match(/^(?:https?:\/\/)?cookie\.shop\/bill\?id=(\d+)$/)?.[1];
        const bill = bills[id];
        $('#site').innerHTML = bill ? `<b>Bill ${id}</b><p>Customer: ${bill[0]}</p><p${id === '101' ? ' class="found"' : ''}>${esc(bill[1])}</p>` : '<b>404</b><p>Nothing here.</p>';
      };
      $('#address').addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); load(); });
      load();
    },

    source(box, lab) {
      box.innerHTML = `<div class="bench-head"><span>${tr('Practice website')}</span><button type="button" class="link" id="view-source" aria-expanded="false">${tr('View page source')}</button></div>
        <form class="site raw" id="site"><b>Cookie Vault</b><label>Password<input id="p" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button class="btn">Open vault</button><p id="site-says" role="status"></p></form>
        <pre class="raw" id="source" hidden><code></code></pre>`;
      $('#source code').textContent = `<form onsubmit="return check()">\n  <input id="password">\n  <button>Open vault</button>\n</form>\n\n<script>\n  // TODO: move this to the server\n  function check() {\n    if (password.value === "${lab.command}") {\n      openVault();\n    }\n    return false;\n  }\n</script>`;
      $('#view-source').onclick = (e) => { const s = $('#source'); s.hidden = !s.hidden; e.target.setAttribute('aria-expanded', !s.hidden); };
      $('#site').addEventListener('submit', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const right = $('#p').value.trim() === lab.command;
        $('#site-says').textContent = right ? `Vault open! ${flagOf(lab.id)}` : 'Wrong password.';
        $('#site-says').className = right ? 'found' : '';
      });
    },

    ping(box, lab) {
      box.innerHTML = `<div class="bench-head"><span>${tr('Practice website')}</span></div>
        <form class="site raw" id="site"><b>Ping tool</b><label>Address<input id="host" placeholder="127.0.0.1" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button class="btn">Ping</button></form>
        <p class="bench-label">${tr('What the server runs and answers')}</p><div class="screen raw" id="screen" role="log" tabindex="0"></div>`;
      $('#site').addEventListener('submit', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const typed = $('#host').value.trim();
        const [host, ...more] = typed.split(/;|&&|\|\||[|&]/);
        const shell = createShell(lab.files);
        const out = [/^[\w.-]+$/.test(host.trim()) ? `PING ${host.trim()}: 64 bytes, time=0.04 ms` : 'ping: bad address', ...more.map((c) => shell.exec(c).out)].join('\n');
        $('#screen').innerHTML = `<div class="typed">$ ping -c 1 ${esc(typed)}</div><div class="${out.includes('TCC{') ? 'found' : ''}">${esc(out)}</div>`;
      });
    },

    mail(box, lab) {
      const parts = [['from', 'From: Cookie Bank <security@cookie-bank-login.com>', 1], ['date', 'Tue 29 Dec, 09:14', 0], ['logo', 'COOKIE BANK', 0], ['hello', 'Dear customer,', 1], ['what', 'We updated our app this month.', 0], ['hurry', 'Your account will be closed in 2 hours unless you confirm your password.', 1], ['button', 'Confirm now → http://cookie-bank.example.verify-me.net', 1], ['bye', 'Cookie Bank, Hyderabad', 0]];
      box.innerHTML = `<div class="bench-head"><span>${tr('Practice email')}</span></div>
        <div class="site raw mail" id="site">${parts.map(([id, text]) => `<button type="button" class="part ${id}" data-part="${id}" aria-pressed="false">${esc(text)}</button>`).join('')}</div>
        <div class="row"><button type="button" class="btn" id="mail-check">${tr('Check my choices')}</button></div><p id="mail-says" role="status"></p>`;
      $('#site').addEventListener('click', (e) => { const b = e.target.closest('.part'); if (b) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); });
      $('#mail-check').onclick = () => {
        const chosen = parts.filter(([id]) => $(`[data-part=${id}]`, box).getAttribute('aria-pressed') === 'true');
        const right = chosen.filter((p) => p[2]).length;
        const all = right === 4 && chosen.length === 4;
        $('#mail-says').className = all ? 'found' : '';
        $('#mail-says').textContent = all ? flagOf(lab.id) : tr('{n} of the 4 warning signs found, and {m} wrong choices.', { n: right, m: chosen.length - right });
      };
    },

    search(box, lab) {
      box.innerHTML = `<div class="bench-head"><span>${tr('Practice website')}</span></div>
        <form class="site raw" id="site"><b>Cookie Search</b><label>Search<input id="find" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button class="btn">Search</button></form>
        <iframe class="result" id="result" sandbox="allow-scripts" title="${tr('Practice website')}"></iframe><p class="found raw" id="won" role="status"></p>`;
      const result = $('#result');
      // What is typed really runs, but only inside a sealed frame: it has no access to this
      // site or to anyone's account, and its policy blocks the network.
      const show = (text) => {
        result.srcdoc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'"><script>alert=(x)=>parent.postMessage({lab:'xss',said:String(x)},'*')</script><style>body{font:16px system-ui;background:#fff;color:#222;margin:14px}</style><p>You searched for: ${text}</p><p>0 cookies found.</p>`;
      };
      const heard = (e) => {
        if (e.source !== result.contentWindow || e.data?.lab !== 'xss') return;
        $('#won').textContent = `alert(${String(e.data.said).slice(0, 60)}) → ${flagOf(lab.id)}`;
      };
      window.addEventListener('message', heard);
      $('#site').addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); $('#won').textContent = ''; show($('#find').value); });
      show('');
      return () => window.removeEventListener('message', heard);
    },
  };

  return { list, open, done: () => done, follow, has: (id) => LABS.some((l) => l.id === id), submit: (form, f) => check(f.flag, form) };
}
