// The Open Range page: a terminal beside a live mission panel. The network itself
// lives in range.js, which has no page code so it can be tested on its own.
// ---- The page: a terminal on the left, the mission on the right ----
import { createNet, FLAGS, NETWORK } from './range.js';
import { esc } from './format.js';
import { tr } from './i18n.js';
import { burst } from './motion.js';

const SAVE = 'tcc-range';
const readSaved = () => { try { return new Set(JSON.parse(localStorage[SAVE]) || []); } catch { return new Set(); } };

export function createRange(ui) {
  const { $, main } = ui;
  let found = readSaved();

  function page() {
    const total = FLAGS.length;
    main.innerHTML = `<div class="range">
      <div class="section-head"><div><h1>${tr('The Open Range')}</h1>
        <p class="quiet">${tr('A whole network of practice machines, living inside this page. Scan it, break in and move from one computer to the next. Nothing here is real, so you can try anything.')}</p></div></div>
      <div class="range-grid">
        <div class="range-term">
          <div class="bench-head"><span>${tr('Your attack box')} — kali @ ${NETWORK.you}</span><button type="button" class="link" id="reset">${tr('Start again')}</button></div>
          <div class="screen raw" id="screen" role="log" tabindex="0"></div>
          <form id="shell" class="raw"><label for="line" id="prompt"></label><input id="line" aria-label="${tr('Type a command')}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send"></form>
          <div class="keys" role="group">${['Tab', '↑', '-', '/', '.'].map((k) => `<button type="button" data-key="${esc(k)}">${esc(k)}</button>`).join('')}</div>
        </div>
        <aside class="range-side">
          <div class="mission">
            <h2>${tr('Mission')}</h2>
            <p>${tr('Two target machines are on the network. Capture all four flags.')}</p>
            <ol class="flags" id="flags"></ol>
            <div id="range-done"></div>
          </div>
          <details class="range-help"><summary>${tr('How do I start?')}</summary>
            <ol>
              <li>${tr('Find the machines:')} <code>nmap -sn ${NETWORK.subnet}</code></li>
              <li>${tr('Scan one you found:')} <code>nmap 10.10.10.5</code></li>
              <li>${tr('Open its website:')} <code>curl http://10.10.10.5/</code></li>
              <li>${tr('Look for things left behind, then log in with')} <code>ssh</code>.</li>
              <li>${tr('On a machine, try')} <code>whoami</code>, <code>ls -la</code>, <code>sudo -l</code>.</li>
            </ol>
            <p class="quiet">${tr('Type help at any time to see every command.')}</p>
          </details>
          <p class="quiet"><a href="#/lab">${tr('Back to the guided labs')}</a> · <a href="#/topic/ethical-hacking">${tr('Ask the community')}</a></p>
        </aside>
      </div>
      <p class="quiet">${tr('Only use these skills on systems you own or have written permission to test.')}</p>
    </div>`;
    ui.setTitle(tr('The Open Range'));
    ui.decode($('h1', main));
    drawFlags();
    terminal();
  }

  function drawFlags() {
    const total = FLAGS.length;
    $('#flags').innerHTML = FLAGS.map((f) => `<li class="${found.has(f.id) ? 'got' : ''}"><span class="tick" aria-hidden="true"></span>${found.has(f.id) ? esc(f.value) : `<span class="hidden-flag">${tr(f.label)}</span>`}</li>`).join('');
    const done = FLAGS.filter((f) => found.has(f.id)).length;
    const box = $('#range-done');
    if (done === total) box.innerHTML = `<p class="solved big">${tr('All flags captured. You rooted the whole network!')}</p><p><a class="btn primary" href="#/topic/progress">${tr('Share it in the community')}</a></p>`;
    else box.innerHTML = `<p class="count">${tr('{n} of {total} flags', { n: done, total })}</p>`;
  }

  function terminal() {
    let net = createNet();
    const history = [];
    let back = 0;
    const screen = $('#screen');
    const line = $('#line');
    const print = (text, cls = '') => {
      if (text === '' && !cls) return;
      const row = document.createElement('div');
      row.className = cls;
      row.textContent = text;
      if (/TCC\{/.test(text)) row.classList.add('found');
      screen.append(row);
      screen.scrollTop = screen.scrollHeight;
    };
    let asking = false;
    const ready = () => {
      $('#prompt').textContent = net.prompt();
      line.type = net.masked() ? 'password' : 'text';
    };
    const welcome = () => { print('Open Range — type help to begin, or   nmap -sn ' + NETWORK.subnet, 'dim'); ready(); };
    welcome();
    const afterRun = () => {
      const before = found.size;
      for (const id of net.captured()) found.add(id);
      if (found.size !== before) {
        localStorage[SAVE] = JSON.stringify([...found]);
        drawFlags();
        burst($('#flags .got:last-child') || $('#flags'), 24);
        if (FLAGS.every((f) => found.has(f.id))) ui.toast(tr('Network fully rooted!'));
        else ui.toast(tr('Flag captured!'));
      }
    };
    const complete = () => {
      const [, start, word] = line.value.match(/^(.*[\s])?(.*)$/s);
      const folder = word.includes('/') ? null : net.names();
      if (!word || !folder) return false;
      const fits = [...new Set(folder)].filter((n) => n.startsWith(word));
      if (fits.length === 1) line.value = `${start || ''}${fits[0]} `;
      else if (fits.length) print(fits.join('  '), 'dim');
      return true;
    };
    const older = (by) => { back = Math.min(history.length, Math.max(0, back + by)); line.value = back ? history[history.length - back] : ''; };
    $('#shell').addEventListener('submit', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const raw = line.value;
      const text = raw.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/—/g, '--').replace(/–/g, '-');
      // When a password is asked for, echo the prompt but never the secret.
      print(net.masked() ? `${net.prompt()}` : `${net.prompt()} ${text}`, 'typed');
      if (!net.masked() && text.trim()) { history.push(text); }
      back = 0;
      line.value = '';
      const r = net.exec(text);
      if (r.clear) screen.textContent = '';
      else print(r.out);
      afterRun();
      ready();
    });
    line.addEventListener('keydown', (e) => {
      if (net.masked()) return;
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); older(e.key === 'ArrowUp' ? 1 : -1); }
      if (e.key === 'Tab' && !e.shiftKey && complete()) e.preventDefault();
    });
    $('.keys', main).addEventListener('click', (e) => {
      const k = e.target.dataset.key;
      if (!k) return;
      line.focus();
      if (k === 'Tab') complete(); else if (k === '↑') older(1); else line.setRangeText(k, line.selectionStart, line.selectionEnd, 'end');
    });
    screen.addEventListener('click', () => { if (!String(getSelection())) line.focus(); });
    $('#reset').onclick = () => { net = createNet(); screen.textContent = ''; line.type = 'text'; welcome(); line.focus(); };
    if (matchMedia('(hover: hover)').matches) line.focus({ preventScroll: true });
  }

  return { page };
}
