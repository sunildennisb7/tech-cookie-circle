import { firebaseConfig } from './config.js';
import { TOPICS, TYPES, REPORT_REASONS, RULES } from './topics.js';
import { MESSAGES } from './messages.js';
import { calm, startSpace, warp, decode, arrive, burst, pulse, slideIn } from './motion.js';
import { LANGUAGES, language, setLanguage, tr } from './i18n.js';
import { esc, safeUrl, youtubeId, rich, plain, ago } from './format.js';
import { createBlog } from './blog.js';
import { createLab } from './lab.js';
import { createLearn } from './learn.js';
import { createRange } from './range-ui.js';
import { createState } from './state.js';
import { BADGES } from './badges.js';

const $ = (sel, root = document) => root.querySelector(sel);
const main = $('#main');
const dialog = $('#dialog');
const PAGE = 20;
const SEARCH_SIZE = 200;

const useEmulator = location.hostname === '127.0.0.1' && new URLSearchParams(location.search).has('emulator');
const useDemo = location.hostname === '127.0.0.1' && new URLSearchParams(location.search).has('demo');
const { createStore } = (firebaseConfig && !useDemo) || useEmulator
  ? await import('./store-firebase.js') : await import('./store-demo.js');
const store = createStore(useEmulator ? { apiKey: 'test', projectId: 'demo-circle' } : firebaseConfig, { emulator: useEmulator });

let me = null;
let userReady = false;
let teachers = new Set();
let stops = [];
let viewNumber = 0;
let afterSignIn = null;
let inbox = { items: [], ready: false, off: false };

const topicOf = (id) => TOPICS.find((t) => t.id === id) || { id, name: id, color: '#777' };
const typeOf = (id) => TYPES.find((t) => t.id === id) || TYPES[0];
const isMine = (x) => me && x.uid === me.uid;
const options = (list, chosen) => list.map((o) => `<option value="${o.id}"${o.id === chosen ? ' selected' : ''}>${esc(tr(o.name))}</option>`).join('');

/* ---------- messages and dialogs ---------- */

const explain = (e) => {
  console.error(e);
  return tr(MESSAGES[e?.code] || tr('Something went wrong. Please try again.'));
};
let toastTimer;
function toast(text) {
  $('#toast').textContent = text;
  slideIn($('#toast'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 4500);
}
const showError = (e) => toast(explain(e));

function openDialog(title, html, { locked = false } = {}) {
  dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2>
    ${locked ? '' : `<button type="button" class="close" data-act="close" aria-label="${tr('Close')}">×</button>`}</div>${html}`;
  dialog.dataset.locked = locked ? '1' : '';
  if (!dialog.open) dialog.showModal();
}
const closeDialog = () => { dialog.dataset.locked = ''; if (dialog.open) dialog.close(); };
dialog.addEventListener('cancel', (e) => { if (dialog.dataset.locked) e.preventDefault(); });
dialog.addEventListener('close', () => { if (!me) afterSignIn = null; });

// Runs a form's work with its button disabled, and shows any error inside the form.
async function submit(form, work) {
  const button = $('[type=submit]', form);
  const error = $('.error', form);
  if (button.disabled) return;
  button.disabled = true;
  error.textContent = '';
  try { await work(); } catch (e) { error.textContent = e.friendly || explain(e); } finally { button.disabled = false; }
}
const friendly = (text) => Object.assign(new Error(text), { friendly: text });

/* ---------- signing in ---------- */

function signInDialog(mode = 'in') {
  if (store.demo) { nameDialog(); return; }
  const up = mode === 'up';
  openDialog(up ? tr('Create your account') : tr('Sign in'), `
    <button type="button" class="btn wide" data-act="google">${tr('Continue with Google')}</button>
    <p class="or">${tr('or use your email')}</p>
    <form data-form="auth" data-mode="${mode}">
      <label>${tr('Email')}<input type="email" name="email" required autocomplete="email"></label>
      <label>${tr('Password')}<input type="password" name="password" required minlength="6" autocomplete="${up ? 'new' : 'current'}-password"></label>
      <p class="error" role="alert"></p>
      <button type="submit" class="btn primary wide">${up ? tr('Create account') : tr('Sign in')}</button>
    </form>
    <p class="switch">${up
      ? `${tr('Already have an account?')} <button type="button" class="link" data-act="signin">${tr('Sign in')}</button>`
      : `${tr('New here?')} <button type="button" class="link" data-act="signup">${tr('Create an account')}</button> · <button type="button" class="link" data-act="reset">${tr('Forgot password')}</button>`}</p>`);
}

function nameDialog() {
  const first = !me?.name;
  openDialog(first ? tr('Choose your public name') : tr('Edit your profile'), `
    <form data-form="profile">
      <label>${tr('Name')}<input name="name" required minlength="2" maxlength="40" value="${esc(me?.name || me?.suggestedName)}" autocomplete="nickname">
        <small>${tr('Everyone can see this. A nickname is fine.')}</small></label>
      <label>${tr('What are you learning? (optional)')}<textarea name="bio" rows="2" maxlength="300">${esc(me?.bio)}</textarea></label>
      ${first ? `<fieldset class="agree"><legend>${tr('Our rules')}</legend><ul>${RULES.map((r) => `<li>${esc(tr(r))}</li>`).join('')}</ul>
        <label class="check"><input type="checkbox" required> ${tr('I agree to follow these rules')}</label></fieldset>` : ''}
      <p class="error" role="alert"></p>
      <button type="submit" class="btn primary wide">${first ? tr('Join the circle') : tr('Save profile')}</button>
    </form>
    ${first && !store.demo ? `<p class="switch"><button type="button" class="link" data-act="signout">${tr('Sign out')}</button></p>` : ''}`,
  { locked: first && !store.demo });
}

// Runs `then` now if the person can take part, or after they have signed in.
function needMember(then) {
  if (me?.isBanned) { toast(tr('A moderator has paused your account, so you cannot post.')); return; }
  if (me?.name) { then(); return; }
  if (me) nameDialog(); else signInDialog('up');
  afterSignIn = then;
}

/* ---------- page frame ---------- */

const route = () => {
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?');
  const [page = '', id = ''] = path.split('/');
  return { page, id: decodeURIComponent(id), params: new URLSearchParams(qs) };
};

// Text that sits in index.html rather than being drawn by this file.
function applyLanguage() {
  document.documentElement.lang = language;
  $('.skip').textContent = tr('Skip to posts');
  $('.search input').placeholder = tr('Search posts');
  $('.search input').setAttribute('aria-label', tr('Search posts'));
  $('#language').setAttribute('aria-label', tr('Language'));
  $('#sections').setAttribute('aria-label', tr('Sections'));
  $('#topics').setAttribute('aria-label', tr('Topics'));
  $('#tabbar').setAttribute('aria-label', tr('Main menu'));
}
$('#language').innerHTML = LANGUAGES.map((l) => `<option value="${l.id}" lang="${l.id}">${l.name}</option>`).join('');
$('#language').value = language;
$('#language').addEventListener('change', (e) => {
  const draft = $('.reply textarea')?.value;
  setLanguage(e.target.value);
  applyLanguage();
  render();
  if (draft) $('.reply textarea').value = draft;
});

const SECTIONS = [
  { id: 'community', href: '#/', name: 'Community', icon: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5' },
  { id: 'learn', href: '#/learn', name: 'Learn', icon: 'M3 9l9-5 9 5-9 5zM7 11.500v5c3 2.500 7 2.500 10 0v-5' },
  { id: 'lab', href: '#/lab', name: 'Lab', icon: 'M3 4h18v16H3zM7 9l3 3-3 3M12 15h5' },
  { id: 'blog', href: '#/blog', name: 'Blog', icon: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3' },
];
const sectionOf = (page) => (['blog', 'write'].includes(page) ? 'blog' : page === 'range' ? 'lab' : ['lab', 'learn'].includes(page) ? page : ['', 'topic', 'post', 'following'].includes(page) ? 'community' : '');
const icon = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function frame() {
  const { page, id } = route();
  const here = page === '' ? '' : page === 'topic' ? id : page === 'following' ? page : null;
  const item = (href, name, color, key) => `<a href="${href}"${here === key ? ' aria-current="page"' : ''} style="--c:${color}" data-topic="${key}">${esc(name)}</a>`;
  $('#topics').innerHTML = item('#/', tr('All topics'), 'var(--ink)', '') + (state.data.topics.length ? item('#/following', tr('My topics'), 'var(--lime)', 'following') : '') + TOPICS.map((t) => item(`#/topic/${t.id}`, tr(t.name), t.color, t.id)).join('');

  const section = sectionOf(page);
  $('.layout').classList.toggle('solo', ['blog', 'lab', 'learn'].includes(section));
  const go = (s) => `<a href="${s.href}"${s.id === section ? ' aria-current="page"' : ''}>`;
  $('#sections').innerHTML = SECTIONS.map((s) => `${go(s)}${tr(s.name)}</a>`).join('');

  $('#account').innerHTML = me?.name
    ? `<button class="btn primary" data-act="compose">${tr('New post')}</button>${bell()}<a class="avatar" href="#/me" aria-label="${tr('Your profile')}">${esc([...me.name][0].toUpperCase())}</a>`
    : `<button class="btn primary" data-act="join">${me ? tr('Finish joining') : tr('Join')}</button>`;

  const tabs = SECTIONS.map((s) => `${go(s)}${icon(s.icon)}<span>${tr(s.name)}</span></a>`);
  $('#tabbar').innerHTML = `${tabs[0]}${tabs[1]}<button data-act="compose" aria-label="${tr('New post')}">${icon('M12 5v14M5 12h14')}</button>${tabs[2]}${tabs[3]}`;

  $('#side').innerHTML = `
    <section><h2>${tr('House rules')}</h2><ol>${RULES.map((r) => `<li>${esc(tr(r))}</li>`).join('')}</ol></section>
    <section><h2>${tr('Learn with videos')}</h2><p>${tr('Free lessons in Telugu on ethical hacking, Kali Linux and Python.')}</p>
      <a href="https://www.youtube.com/@tech-cookie" target="_blank" rel="noopener">${tr('Tech Cookie on YouTube')}</a></section>
    ${me?.isAdmin ? `<section><h2>${tr('Moderator')}</h2><a href="#/reports">${tr('Review reports')}</a></section>` : ''}`;

  hero();
  $('#notice').innerHTML = store.demo
    ? `<p class="banner"><strong>${tr('Demo mode.')}</strong> ${tr('Sample posts only. What you write stays in this browser and nobody else can see it.')}</p>`
    : me?.isBanned ? `<p class="banner">${tr('A moderator has paused your account. You can read posts but not write.')}</p>` : '';
}

/* ---------- notifications ---------- */

const unread = () => inbox.items.filter((n) => !n.seen);
const bell = () => {
  const n = unread().length;
  return `<a class="bell" id="bell" href="#/inbox" aria-label="${n ? tr('Notifications: {n}', { n }) : tr('Notifications')}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7zM10 20h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>${n ? `<b>${n > 29 ? '30+' : n}</b>` : ''}</a>`;
};
const INBOX_TEXT = {
  reply: '{name} replied to your post',
  thread: '{name} replied in a conversation you joined',
  answer: '{name} marked your answer as the best',
};
const inboxText = (n) => tr(INBOX_TEXT[n.kind] || INBOX_TEXT.reply, { name: n.fromName });
let pageTitle = '';
function setTitle(text = pageTitle) {
  pageTitle = text;
  const n = unread().length;
  document.title = `${n ? `(${n}) ` : ''}${text ? `${text} · ` : ''}Tech Cookie Circle`;
}
const markSeen = (items) => { if (items.length) store.markSeen(items.map((n) => n.id)).catch(console.error); };
// Reading a post clears its notifications.
function seePost() {
  if (current && !document.hidden) markSeen(unread().filter((n) => n.postId === current.id));
}
document.addEventListener('visibilitychange', seePost);

async function deviceAlert(n) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const options = { body: n.title, icon: 'icons/icon-192.png', tag: n.id, data: { url: `${location.pathname}#/post/${n.postId}` } };
  const worker = await navigator.serviceWorker?.getRegistration();
  if (worker) { worker.showNotification(inboxText(n), options); return; }
  const alert = new Notification(inboxText(n), options);
  alert.onclick = () => { window.focus(); location.hash = `#/post/${n.postId}`; };
}

let stopInbox = null;
let inboxOwner = '';
function followInbox() {
  const uid = me?.name ? me.uid : '';
  if (uid === inboxOwner) return;
  inboxOwner = uid;
  stopInbox?.();
  stopInbox = null;
  inbox = { items: [], ready: false, off: false };
  const show = () => {
    if ($('#bell')) $('#bell').outerHTML = bell();
    setTitle();
    if (route().page === 'inbox') inboxPage();
  };
  if (!uid) { show(); return; }
  let known = null;
  stopInbox = store.watchInbox((items) => {
    const fresh = known ? items.filter((n) => !n.seen && !known.has(n.id)) : [];
    known = new Set([...(known || []), ...items.map((n) => n.id)]);
    inbox = { items, ready: true, off: false };
    const best = items.filter((n) => n.kind === 'answer' && !state.data.best.includes(n.id)).map((n) => n.id);
    if (best.length) state.update((d) => { d.best = [...d.best, ...best].slice(-100); });
    for (const n of fresh) {
      if (document.hidden) deviceAlert(n).catch(console.error);
      else if (current?.id !== n.postId) toast(inboxText(n));
    }
    show();
    seePost();
  }, (e) => {
    // The project is still using security rules from before notifications existed.
    console.info('Notifications are off:', e.code);
    inbox = { items: [], ready: true, off: true };
    show();
  });
}

function alertsRow() {
  if (inbox.off || !('Notification' in window)) return '';
  if (Notification.permission === 'granted') return `<p class="quiet">${tr('Alerts are on for this device.')}</p>`;
  if (Notification.permission === 'denied') return `<p class="quiet">${tr('Alerts are blocked in your browser settings.')}</p>`;
  return `<div class="alerts"><p>${tr('Get an alert on this device when the app is open in the background.')}</p><button class="btn" data-act="alerts">${tr('Turn on alerts')}</button></div>`;
}
function inboxPage() {
  const list = inbox.off ? `<li class="empty">${tr('Notifications are not turned on yet. The owner needs to publish the newest rules in Firebase (README, step 2).')}</li>`
    : !inbox.ready ? loading('li')
      : inbox.items.map((n) => `<li><a class="note${n.seen ? '' : ' new'}" href="#/post/${esc(n.postId)}">
          <span>${esc(inboxText(n))}</span><b>${esc(n.title)}</b><time>${ago(n.createdAt)}</time></a></li>`).join('')
        || `<li class="empty">${tr('No notifications yet. When someone replies to you, it shows up here.')}</li>`;
  paint(main, `<h1>${tr('Notifications')}</h1>${alertsRow()}
    ${unread().length ? `<div class="row"><button class="btn" id="read-all" data-act="read-all">${tr('Mark all as read')}</button></div>` : ''}
    <ul class="plain">${list}</ul>`);
}

/* ---------- hero and motion ---------- */

let cookie = null;
let cookieAsked = false;
let heroShown = '';
function hero() {
  const { page, params } = route();
  const show = page === '' && !params.get('q');
  $('#hero').hidden = !show;
  if (!show) return;
  $('#hero').classList.toggle('compact', !!me?.name);
  const html = me?.name
    ? `<h1>${tr('What are you learning today, {name}?', { name: `<em>${esc(me.name)}</em>` })}</h1><p>${tr('Ask a question, share what helped you, or log today’s progress.')}</p>`
    : `<h1>${tr('Learn ethical hacking. *Together.*').replace(/\*(.+?)\*/, '<em>$1</em>')}</h1>
      <p>${tr('A free community for ethical hacking, Kali Linux, Python and cyber safety. Ask in any language you like.')}</p>
      <div class="row"><button class="btn primary big" data-act="join">${tr('Join free')}</button><a class="btn big" href="#/lab">${tr('Enter the lab')}</a></div>`;
  if (heroShown !== html) {
    heroShown = html;
    $('#hero-text').innerHTML = html;
    decode($('#hero-text h1'));
  }
  if (!cookieAsked) { cookieAsked = true; loadCookie(); }
}
async function loadCookie() {
  const box = $('#cookie');
  try {
    if (navigator.connection?.saveData) throw new Error('Data saver is on');
    const { createCookie } = await import('./cookie3d.js');
    cookie = createCookie(box, TOPICS, { still: calm });
  } catch (e) {
    console.info('Showing the flat cookie instead:', e.message);
    box.innerHTML = `<img src="icons/icon.svg" alt="">`;
  }
}
// Pointing at a topic raises its chips on the 3D cookie.
for (const type of ['pointerover', 'focusin']) $('#topics').addEventListener(type, (e) => cookie?.highlight(TOPICS.find((t) => t.id === e.target.closest('a')?.dataset.topic)?.id || null));
for (const type of ['pointerleave', 'focusout']) $('#topics').addEventListener(type, () => cookie?.highlight(null));

// Cards lean towards the pointer, and their edge lights up beneath it.
if (!calm && matchMedia('(hover: hover)').matches) {
  main.addEventListener('pointermove', (e) => {
    const el = e.target.closest('.card');
    if (!el) return;
    const b = el.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width;
    const y = (e.clientY - b.top) / b.height;
    el.style.setProperty('--mx', `${x * 100}%`);
    el.style.setProperty('--my', `${y * 100}%`);
    el.style.setProperty('--ry', `${(x - 0.5) * 5}deg`);
    el.style.setProperty('--rx', `${(0.5 - y) * 5}deg`);
  }, { passive: true });
}
// A ring opens wherever a button or link-button is pressed.
document.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button, .btn, .tabbar a, .sections a, .topics a, .filters a')) pulse(e.clientX, e.clientY);
}, { passive: true });

/* ---------- pieces ---------- */

const cube = '<span class="cube" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>';
function loading(tag, text = tr('Loading…')) { return `<${tag} class="loading">${cube}${text}</${tag}>`; }

const saveButton = (kind, id, title) => {
  const on = state.isSaved(id);
  return `<button class="link save" id="save-${esc(id)}" data-act="save" data-kind="${kind}" data-id="${esc(id)}" data-title="${esc(title)}" aria-pressed="${on}">${on ? tr('Saved for later') : tr('Save for later')}</button>`;
};
const voteCount = (p) => Object.keys(p.votes || {}).length;

const person = (x) => `<a href="#/user/${encodeURIComponent(x.uid)}">${esc(x.name)}</a>${teachers.has(x.uid) ? ` <span class="teacher">${tr('Teacher')}</span>` : ''}`;
const meta = (p) => `<p class="meta"><a class="topic" href="#/topic/${esc(p.topic)}">${esc(tr(topicOf(p.topic).name))}</a> ${person(p)} <time>${ago(p.createdAt)}</time></p>`;
// Votes are stored as two lists of people: `helpful` (up) and `down`.
const score = (x) => (x.helpful || []).length - (x.down || []).length;
const votes = (x, cid = '') => {
  const mine = !me ? '' : (x.helpful || []).includes(me.uid) ? 'up' : (x.down || []).includes(me.uid) ? 'down' : '';
  const button = (dir, name, path) => `<button class="vote ${dir}" id="${dir}-${esc(x.id)}" data-act="vote" data-dir="${dir}" data-mine="${mine}" data-id="${esc(cid ? '' : x.id)}" data-cid="${esc(cid)}" aria-pressed="${mine === dir}" aria-label="${name}">
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="${path}" fill="currentColor"/></svg></button>`;
  return `<span class="votes">${button('up', tr('Upvote'), 'M12 4l9 10h-5v6H8v-6H3z')}<b>${score(x)}</b>${button('down', tr('Downvote'), 'M12 20l9-10h-5V4H8v6H3z')}</span>`;
};
const replies = (p) => {
  const n = p.commentCount;
  if (p.type === 'question') return n === 0 ? tr('Needs an answer') : tr(n === 1 ? '{n} answer' : '{n} answers', { n });
  return n === 0 ? tr('No replies yet') : tr(n === 1 ? '{n} reply' : '{n} replies', { n });
};
const card = (p) => {
  const text = plain(p.body);
  return `<li class="card" style="--c:${topicOf(p.topic).color}">
    <p class="kind">${tr(typeOf(p.type).name)}${p.answerId ? ` <span class="solved">${tr('Answered')}</span>` : ''}${p.type === 'poll' ? ` · ${tr(voteCount(p) === 1 ? '{n} vote' : '{n} votes', { n: voteCount(p) })}` : ''}</p>
    <h2><a href="#/post/${esc(p.id)}">${esc(p.title)}</a></h2>
    ${text ? `<p class="excerpt">${esc(text.slice(0, 220))}${text.length > 220 ? '…' : ''}</p>` : ''}
    ${meta(p)}
    <div class="row">${votes(p)}<a class="replies" href="#/post/${esc(p.id)}">${replies(p)}</a>${saveButton('p', p.id, p.title)}</div>
  </li>`;
};

// Replaces live content without losing keyboard focus.
function paint(el, html) {
  const id = el.contains(document.activeElement) ? document.activeElement.id : '';
  el.innerHTML = html;
  if (id) document.getElementById(id)?.focus({ preventScroll: true });
}
const failed = (el) => (e) => { el.innerHTML = `<p class="empty">${esc(explain(e))}</p>`; };

/* ---------- pages ---------- */

const SORTS = [{ id: 'hot', name: 'Hot' }, { id: 'new', name: 'New' }, { id: 'top', name: 'Top' }];
const TOP_SIZE = 100;
// Hot mixes votes and replies with age: ten times the votes is worth half a day.
const heat = (p) => Math.sign(score(p)) * Math.log10(Math.max(1, Math.abs(score(p)) + p.commentCount)) + p.createdAt / 45000000;
const ORDER = { hot: (a, b) => heat(b) - heat(a), new: (a, b) => b.createdAt - a.createdAt, top: (a, b) => score(b) - score(a) || b.createdAt - a.createdAt };

// Follows several topics at once and mixes their posts.
function watchTopics(topics, max, cb, onError) {
  const got = new Map();
  const each = Math.ceil(max / 2);
  const all = topics.map((t) => store.watchFeed({ feed: t, max: each }, (posts, more) => {
    got.set(t, { posts, more });
    if (got.size === topics.length) cb([...got.values()].flatMap((x) => x.posts), [...got.values()].some((x) => x.more));
  }, onError));
  return () => all.forEach((f) => f());
}

function feedPage(topic, params, mine = false) {
  const type = params.get('type') || '';
  const q = (params.get('q') || '').trim().toLowerCase();
  const sort = SORTS.some((s) => s.id === params.get('sort')) ? params.get('sort') : 'hot';
  const t = topic && topicOf(topic);
  const base = topic ? `#/topic/${topic}` : mine ? '#/following' : '#/';
  const following = () => state.data.topics.includes(topic);
  const followText = () => (following() ? tr('Following') : tr('Follow this topic'));
  const link = (type2, sort2) => { const s = new URLSearchParams({ ...(type2 && { type: type2 }), ...(sort2 !== 'hot' && { sort: sort2 }) }).toString(); return base + (s && `?${s}`); };
  main.innerHTML = `
    ${q ? `<h1>${tr('Results for “{q}”', { q: esc(q) })}</h1>` : t ? `<h1 class="topic-title" style="--c:${t.color}">${cube}<span>${esc(tr(t.name))}</span></h1><button class="btn follow" id="follow" aria-pressed="${following()}">${followText()}</button>` : mine ? `<h1>${tr('My topics')}</h1>` : learn.strip()}
    ${q ? `<p class="quiet">${tr('Looking through the latest {n} posts.', { n: SEARCH_SIZE })} <a href="#/">${tr('Clear search')}</a></p>`
      : `<div class="filters">${[{ id: '', plural: 'Everything' }, ...TYPES].map((x) => `<a href="${link(x.id, sort)}"${x.id === type ? ' aria-current="true"' : ''}>${tr(x.plural)}</a>`).join('')}</div>
      <div class="sorts" role="group" aria-label="${tr('Sort posts')}">${SORTS.map((s) => `<a href="${link(type, s.id)}"${s.id === sort ? ' aria-current="true"' : ''}>${tr(s.name)}</a>`).join('')}
        ${sort === 'top' ? `<span class="quiet">${tr('From the newest {n} posts', { n: TOP_SIZE })}</span>` : ''}</div>`}
    <ul class="feed" id="feed">${loading('li', tr('Loading posts…'))}</ul>
    <button class="btn wide" id="more" hidden>${tr('Show older posts')}</button>`;
  if (t && !q) $('#follow').onclick = (e) => needMember(() => {
    if (!following()) burst(e.target);
    state.update((d) => { d.topics = following() ? d.topics.filter((x) => x !== topic) : [...d.topics, topic]; });
    $('#follow').textContent = followText();
    $('#follow').setAttribute('aria-pressed', following());
  });
  if (mine && !state.data.topics.length) { $('#feed').innerHTML = `<li class="empty">${tr('You do not follow any topics yet. Open a topic and choose Follow this topic.')}</li>`; return; }
  const list = $('#feed');
  const more = $('#more');
  decode($('h1 > span:not(.cube)', main) || $('h1', main));
  let max = q ? SEARCH_SIZE : sort === 'top' ? TOP_SIZE : PAGE;
  let order = null; // set once per load, so posts do not jump while people vote
  let first = true;
  let stop = () => {};
  const load = () => {
    stop();
    order = null;
    const watch = mine ? (cb, fail) => watchTopics(state.data.topics, max, cb, fail) : (cb, fail) => store.watchFeed({ feed: topic || type, max }, cb, fail);
    stop = watch((posts, hasMore) => {
      // With both a topic and a type chosen, the type is filtered here.
      const shown = posts.filter((p) => (!type || p.type === type)
        && (!q || `${p.title} ${p.body} ${p.name} ${topicOf(p.topic).name} ${tr(topicOf(p.topic).name)}`.toLowerCase().includes(q)));
      if (!q) {
        const fresh = order ? shown.filter((p) => !order.has(p.id)).sort(ORDER.new) : [];
        const known = order ? shown.filter((p) => order.has(p.id)).sort((a, b) => order.get(a.id) - order.get(b.id)) : shown.sort(ORDER[sort]);
        shown.splice(0, shown.length, ...fresh, ...known);
        order = new Map(shown.map((p, i) => [p.id, i]));
      }
      paint(list, shown.map(card).join('') || `<li class="empty">${q ? tr('No posts match. Try another word, or ask it as a question.')
        : hasMore ? tr('None in the newest posts. Older posts may have some.') : tr('Nothing here yet. Be the first to post.')}</li>`);
      if (first && !calm) {
        first = false;
        list.classList.add('enter');
        setTimeout(() => list.classList.remove('enter'), 1200);
      }
      more.hidden = !!q || !hasMore || sort === 'top';
    }, failed(list));
  };
  more.onclick = () => { max += PAGE; load(); };
  load();
  stops.push(() => stop());
}

function postPage(id) {
  main.innerHTML = `<article id="post">${loading('p')}</article>
    <section id="comments" aria-label="${tr('Replies')}"></section>
    <form data-form="comment" class="reply" hidden>
      <p class="replying" id="replying" hidden><span></span><button type="button" class="link" data-act="reply-cancel">${tr('Cancel')}</button></p>
      <label><span id="reply-label">${tr('Your reply')}</span><textarea name="body" rows="4" required maxlength="3000"></textarea>
        <small>${tr('Put code between three backticks:')} \`\`\`code\`\`\`</small></label>
      <p class="error" role="alert"></p><button type="submit" class="btn primary">${tr('Send')}</button>
    </form>`;
  const box = $('#post');
  const list = $('#comments');
  const form = $('form', main);
  let post = null;
  let comments = null;
  const rank = new Map();
  let seen = null; // replies already on screen, so that new ones can make an entrance
  let video = '';
  const drawComments = () => {
    if (!post || !comments) return;
    const canMark = isMine(post) && post.type === 'question' && !me.isBanned;
    // The best replies come first, but the order is only worked out once per reply,
    // so nothing jumps around while people vote.
    for (const c of comments) if (!rank.has(c.id)) rank.set(c.id, seen ? -1e6 : score(c));
    const ids = new Set(comments.map((c) => c.id));
    const under = new Map();
    for (const c of comments) {
      const parent = ids.has(c.parent) ? c.parent : '';
      under.set(parent, [...(under.get(parent) || []), c]);
    }
    const best = (c) => c.id === post.answerId || (under.get(c.id) || []).some(best);
    const branch = (parent, depth) => (under.get(parent) || [])
      .sort((a, b) => best(b) - best(a) || rank.get(b.id) - rank.get(a.id) || a.createdAt - b.createdAt)
      .map((c) => {
        const inside = branch(c.id, depth + 1);
        return `<div class="thread">${one(c)}${inside && `<div class="${depth < 4 ? 'nested' : ''}">${inside}</div>`}</div>`;
      }).join('');
    const one = (c) => `
      <div class="comment${c.id === post.answerId ? ' best' : ''}${seen && !seen.has(c.id) ? ' new' : ''}">
        ${c.id === post.answerId ? `<p class="solved">${tr('Marked as the answer')}</p>` : ''}
        <p class="meta">${person(c)} <time>${ago(c.createdAt)}</time></p>
        <div class="text">${rich(c.body)}</div>
        <div class="row">
          ${votes(c, c.id)}
          <button class="link" id="r-${esc(c.id)}" data-act="reply" data-cid="${esc(c.id)}">${tr('Reply')}</button>
          ${canMark ? `<button class="link" id="a-${esc(c.id)}" data-act="answer" data-cid="${esc(c.id)}">${c.id === post.answerId ? tr('Remove answer mark') : tr('Mark as the answer')}</button>` : ''}
          ${isMine(c) || me?.isAdmin ? `<button class="link" data-act="delete-comment" data-cid="${esc(c.id)}">${tr('Delete')}</button>` : ''}
          ${isMine(c) ? '' : `<button class="link" data-act="report" data-cid="${esc(c.id)}">${tr('Report')}</button>`}
        </div>
      </div>`;
    paint(list, `<h2>${comments.length ? replies({ ...post, commentCount: comments.length }) : tr('No replies yet')}</h2>${branch('', 1)}`);
    if (!seen || comments.some((c) => !seen.has(c.id))) {
      seen = new Set(comments.map((c) => c.id));
    }
  };
  const drawPost = () => {
    const p = post;
    const url = safeUrl(p.link);
    const vid = youtubeId(p.link);
    box.style.setProperty('--c', topicOf(p.topic).color);
    if (!$('#post-body')) {
      box.innerHTML = `<p class="kind">${tr(typeOf(p.type).name)}</p><h1>${esc(p.title)}</h1>${meta(p)}
        <div class="text" id="post-body">${rich(p.body)}</div><div id="poll"></div><div id="post-link"></div><div class="row" id="post-actions"></div>`;
      setTitle(p.title);
      decode($('h1', box));
    }
    if (url && video !== url) {
      video = url;
      $('#post-link').innerHTML = (vid ? `<iframe src="https://www.youtube-nocookie.com/embed/${vid}" title="${tr('Video')}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen"></iframe>` : '')
        + `<p><a class="out" href="${esc(url)}" target="_blank" rel="noopener nofollow ugc">${tr('Open {site}', { site: esc(new URL(url).hostname) })}</a></p>`;
    }
    if (p.type === 'poll') {
      const total = voteCount(p);
      const mine = me ? p.votes[me.uid] : undefined;
      paint($('#poll'), `<div class="poll">${p.options.map((o, i) => {
        const n = Object.values(p.votes).filter((v) => v === i).length;
        const share = total ? Math.round((n / total) * 100) : 0;
        return `<button class="option" id="option-${i}" data-act="pick" data-i="${i}" aria-pressed="${mine === i}"><i style="width:${mine === undefined ? 0 : share}%"></i><span>${esc(o)}</span>${mine === undefined ? '' : `<b>${share}%</b>`}</button>`;
      }).join('')}<p class="quiet">${tr(total === 1 ? '{n} vote' : '{n} votes', { n: total })}${mine === undefined ? ` · ${tr('Vote to see the results.')}` : ''}</p></div>`);
    }
    paint($('#post-actions'), `${votes(p)}${saveButton('p', p.id, p.title)}<button class="link" data-act="share">${tr('Copy link')}</button>
      ${isMine(p) || me?.isAdmin ? `<button class="link" data-act="delete-post">${tr('Delete')}</button>` : ''}
      ${isMine(p) ? '' : `<button class="link" data-act="report">${tr('Report')}</button>`}`);
    $('#reply-label').textContent = p.type === 'question' ? tr('Your answer') : tr('Your reply');
    form.hidden = false;
  };
  stops.push(store.watchPost(id, (p) => {
    post = p;
    if (!p) {
      box.innerHTML = `<p class="empty">${tr('This post does not exist or was deleted.')} <a href="#/">${tr('Back to all posts')}</a></p>`;
      list.innerHTML = '';
      form.hidden = true;
      return;
    }
    drawPost();
    drawComments();
  }, failed(box)));
  stops.push(store.watchComments(id, (c) => { comments = c; drawComments(); }, failed(list)));
  redraw = () => { if (post) { drawPost(); drawComments(); } };
  const replyTo = (c) => {
    current.parent = c?.id || '';
    $('#replying').hidden = !c;
    if (c) { $('#replying span').textContent = tr('Replying to {name}', { name: c.name }); form.elements.body.focus(); form.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }
  };
  current = { id, replyTo, parent: '', post: () => post, comments: () => comments || [] };
  seePost();
}

async function userPage(uid) {
  const mine = me && uid === me.uid;
  const turn = viewNumber;
  const [profile, posts, shown] = await Promise.all([mine ? me : store.getProfile(uid), store.userPosts(uid), mine ? [] : store.getBadges(uid).catch(() => [])]);
  if (turn !== viewNumber) return;
  if (!profile) { main.innerHTML = `<p class="empty">${tr('This person was not found.')}</p>`; return; }
  if (mine && posts.some((p) => score(p) >= 10) && !state.data.made.includes('popular')) state.update((d) => d.made.push('popular'));
  if (mine && posts.length && !state.data.made.includes('post')) state.update((d) => d.made.push('post'));
  const has = mine ? state.data.badges : shown;
  const badges = BADGES.filter((b) => mine || has.includes(b.id)).map((b) => `<li class="badge${has.includes(b.id) ? '' : ' locked'}" style="--c:${b.color}"><i aria-hidden="true"></i><b>${tr(b.name)}</b>${mine && !has.includes(b.id) ? `<small>${tr(b.how)}</small>` : ''}</li>`).join('');
  const paths = mine ? learn.finished() : '';
  const points = posts.reduce((n, p) => n + score(p), 0);
  main.innerHTML = `<h1>${esc(profile.name)}${teachers.has(uid) ? ` <span class="teacher">${tr('Teacher')}</span>` : ''}</h1>
    ${profile.bio ? `<p class="bio">${esc(profile.bio)}</p>` : ''}
    <p class="quiet">${tr('Posts: {n}', { n: posts.length })} · ${tr('Points: {n}', { n: points })}</p>
    ${mine ? `<div class="row"><button class="btn" data-act="edit-profile">${tr('Edit profile')}</button><a class="btn" href="#/saved">${tr('Saved items')}</a><button class="btn" data-act="signout">${tr('Sign out')}</button></div>` : ''}
    ${me?.isAdmin && !mine ? `<div class="row"><button class="btn" data-act="ban" data-uid="${esc(uid)}" data-name="${esc(profile.name)}">${tr('Ban this person')}</button></div>` : ''}
    ${mine && me.isAdmin ? `<p><a href="#/reports">${tr('Review reports')}</a></p>` : ''}
    ${badges ? `<h2>${tr('Badges')}</h2><ul class="badges">${badges}</ul>` : ''}
    ${paths ? `<h2>${tr('Certificates')}</h2><ul class="plain">${paths}</ul>` : ''}
    <h2>${tr('Posts')}</h2><ul class="feed enter">${posts.map(card).join('') || `<li class="empty">${tr('No posts yet.')}</li>`}</ul>`;
}

function savedPage() {
  main.innerHTML = `<h1>${tr('Saved items')}</h1><p class="quiet">${tr('Only you can see this list.')}</p><ul class="plain">${state.data.saved.map((s) => `<li class="saved"><a class="note" href="#/${s.kind === 'b' ? 'blog' : 'post'}/${esc(s.id)}"><span>${s.kind === 'b' ? tr('Article') : tr('Post')}</span><b>${esc(s.title)}</b></a><button class="link" data-act="unsave" data-id="${esc(s.id)}">${tr('Remove')}</button></li>`).join('') || `<li class="empty">${tr('Nothing saved yet. Choose Save for later on any post or article.')}</li>`}</ul>`;
}

async function reportsPage() {
  if (!me?.isAdmin) { main.innerHTML = `<p class="empty">${tr('Only moderators can see this page.')}</p>`; return; }
  const turn = viewNumber;
  const [reports, bans] = await Promise.all([store.listReports(), store.listBans()]);
  if (turn !== viewNumber) return;
  main.innerHTML = `<h1>${tr('Reports')}</h1><ul class="feed">${reports.map((r) => `<li class="card">
      <p class="kind">${esc(tr(r.reason))}</p>
      ${r.target ? `<p class="excerpt">${esc((r.target.title ? r.target.title + '. ' : '') + plain(r.target.body)).slice(0, 400)}</p><p class="meta">${tr('Written by')} ${person(r.target)}</p>` : `<p class="excerpt">${tr('Already deleted.')}</p>`}
      <div class="row">${r.target ? `<a class="btn" href="#/${r.where === 'blog' ? 'blog' : 'post'}/${esc(r.postId)}">${tr('Open post')}</a>` : ''}<button class="btn" data-act="close-report" data-id="${esc(r.id)}">${tr('Close report')}</button></div></li>`).join('') || `<li class="empty">${tr('No reports to review.')}</li>`}</ul>
    <h2>${tr('Banned people')}</h2><ul class="plain">${bans.map((b) => `<li>${esc(b.name)} <button class="link" data-act="unban" data-uid="${esc(b.uid)}">${tr('Unban')}</button></li>`).join('') || `<li class="quiet">${tr('Nobody is banned.')}</li>`}</ul>`;
}

const ui = { $, main, store, paint, loading, decode, explain, friendly, toast, setTitle, confirmDialog, needMember, person, saveButton, cube, render: () => render(), get me() { return me; },
  onLeave: (f) => stops.push(f),
  // Repaints in place when the person changes, unless they became or stopped being an admin.
  setRedraw: (f, admin) => { redraw = () => { if (!!me?.isAdmin === !!admin) f(); else render(); }; },
  pathTitle: (id) => learn.title(id),
  progress: () => { state?.recheck(); learn?.settle(); },
};
let learn = null;
const blog = createBlog(ui);
const lab = createLab(ui);
const state = createState(ui, () => lab.done().size);
Object.assign(ui, { state, lab });
learn = createLearn(ui);
const range = createRange(ui);
// `arrived` is true when progress came from the account rather than from a click here.
state.onChange((arrived) => {
  frame();
  if (!arrived) return;
  if (['saved', 'following', 'me'].includes(route().page) || (route().page === 'learn' && !$('.choice:disabled', main))) render();
  else main.querySelectorAll('.save').forEach((b) => { b.outerHTML = saveButton(b.dataset.kind, b.dataset.id, b.dataset.title); });
});

let current = null;
let redraw = null;
function render() {
  stops.forEach((f) => f());
  stops = [];
  current = null;
  redraw = null;
  viewNumber += 1;
  const turn = viewNumber;
  const here = () => turn === viewNumber;
  setTitle('');
  const { page, id, params } = route();
  $('.search input').value = params.get('q') || '';
  frame();
  if (page === 'post' && /^[\w-]+$/.test(id)) postPage(id);
  else if (page === 'lab') {
    if (!lab.has(id)) lab.list();
    else {
      const from = params.get('path') || '';
      const stop = lab.open(id, learn.has(from) ? from : '');
      if (stop) stops.push(stop);
      redraw = () => {}; // signing in must not restart the exercise
    }
  } else if (page === 'range') range.page();
  else if (page === 'learn') {
    if (learn.has(id)) learn.path(id, Number(params.get('step') ?? NaN)); else learn.home();
  } else if (page === 'following') feedPage('', params, true);
  else if (page === 'blog') {
    if (id) blog.article(id, here); else stops.push(blog.list(params.get('tag') || ''));
  } else if (page === 'write') {
    if (!userReady) main.innerHTML = loading('p');
    else blog.write(id, params.get('draft') || '', here).then((open) => { if (open && here()) redraw = () => { if (!me?.isAdmin) render(); }; });
  } else if (page === 'topic' && TOPICS.some((t) => t.id === id)) feedPage(id, params);
  else if (page === 'user' || page === 'me' || page === 'reports' || page === 'inbox' || page === 'saved') {
    main.innerHTML = loading('p');
    if (page !== 'user' && !userReady) return;
    if (['me', 'inbox', 'saved'].includes(page) && !me?.name) {
      main.innerHTML = `<h1>${tr('Your profile')}</h1><p>${tr('Join to ask questions, share resources and track your progress.')}</p><button class="btn primary" data-act="join">${tr('Join')}</button>`;
      return;
    }
    if (page === 'inbox') { inboxPage(); return; }
    if (page === 'saved') { savedPage(); return; }
    (page === 'reports' ? reportsPage() : userPage(page === 'me' ? me.uid : id)).catch(failed(main));
  } else feedPage('', params);
}
const pathNow = () => { const { page, id, params } = route(); return `${page}/${id}/${params.get('step') || ''}`; };
let lastPath = pathNow();
window.addEventListener('hashchange', () => {
  closeDialog();
  render();
  const path = pathNow();
  // Switching a filter on the same page should not jump back to the top.
  if (path !== lastPath || route().params.get('q')) window.scrollTo(0, 0);
  lastPath = path;
  main.focus({ preventScroll: true });
  warp();
  arrive(main);
});

/* ---------- actions ---------- */

function composeDialog() {
  const { page, id } = route();
  openDialog(tr('New post'), `<form data-form="post">
    <fieldset class="types"><legend>${tr('What kind of post?')}</legend>${TYPES.map((t, i) => `<label><input type="radio" name="type" value="${t.id}"${i ? '' : ' checked'}><span><b>${tr(t.name)}</b>${tr(t.hint)}</span></label>`).join('')}</fieldset>
    <fieldset class="poll-options"><legend>${tr('Options to choose from')}</legend>${[1, 2, 3, 4].map((n) => `<input name="option${n}" maxlength="100" aria-label="${tr('Option {n}', { n })}" placeholder="${tr('Option {n}', { n })}">`).join('')}</fieldset>
    <label>${tr('Topic')}<select name="topic" required><option value="">${tr('Choose a topic')}</option>${options(TOPICS, page === 'topic' ? id : '')}</select></label>
    <label>${tr('Title')}<input name="title" required minlength="5" maxlength="140"></label>
    <label>${tr('Details')}<textarea name="body" rows="6" maxlength="5000"></textarea><small>${tr('Put code between three backticks:')} \`\`\`code\`\`\`</small></label>
    <label>${tr('Link (optional)')}<input type="url" name="link" maxlength="500" placeholder="https://"></label>
    <p class="error" role="alert"></p><button type="submit" class="btn primary wide">${tr('Post')}</button></form>`);
}

function confirmDialog(title, text, button, work) {
  openDialog(title, `<form data-form="confirm"><p>${esc(text)}</p><p class="error" role="alert"></p>
    <div class="row"><button type="submit" class="btn danger">${esc(button)}</button><button type="button" class="btn" data-act="close">${tr('Cancel')}</button></div></form>`);
  confirmWork = work;
}
let confirmWork = null;

const ACTIONS = {
  close: closeDialog,
  join: () => needMember(() => {}),
  signin: () => signInDialog('in'),
  signup: () => signInDialog('up'),
  google: () => store.signInGoogle().catch((e) => {
    if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) $('.error', dialog).textContent = explain(e);
  }),
  async reset() {
    const field = $('[name=email]', dialog);
    if (!field.reportValidity()) return;
    try {
      await store.resetPassword(field.value.trim());
      $('.error', dialog).textContent = tr('If that email has an account, a reset link is on its way.');
    } catch (e) { $('.error', dialog).textContent = explain(e); }
  },
  signout: () => store.signOut().then(closeDialog),
  'edit-profile': nameDialog,
  compose: () => needMember(composeDialog),
  vote: (b) => {
    const { id, cid, dir, mine } = b.dataset;
    const post = id || current.id;
    needMember(() => {
      const next = mine === dir ? '' : dir;
      if (next === 'up') burst(b);
      store.vote({ id: post, cid, dir: next, wasDown: mine === 'down' })
        .catch((e) => (e.code === 'permission-denied' ? toast(tr(MESSAGES['rules-old'])) : showError(e)));
    });
  },
  pick: (b) => {
    const post = current.id;
    needMember(() => store.pick(post, Number(b.dataset.i)).catch(showError));
  },
  save: (b) => {
    const { kind, id, title } = b.dataset;
    needMember(() => {
      const on = !state.isSaved(id);
      if (on) burst(b, 14);
      state.update((d) => { d.saved = on ? [{ kind, id, title }, ...d.saved] : d.saved.filter((s) => s.id !== id); });
      const now = document.getElementById(`save-${id}`);
      if (now) now.outerHTML = saveButton(kind, id, title);
    });
  },
  unsave: (b) => { state.update((d) => { d.saved = d.saved.filter((s) => s.id !== b.dataset.id); }); savedPage(); },
  'delete-article-comment': (b) => blog.removeComment(b.dataset.id, b.dataset.cid),
  reply: (b) => current.replyTo(current.comments().find((c) => c.id === b.dataset.cid)),
  'reply-cancel': () => current.replyTo(null),
  'delete-article': (b) => blog.remove(b.dataset.id),
  answer: (b) => {
    if (current.post().answerId !== b.dataset.cid) burst(b, 34);
    store.setAnswer(current.post(), current.post().answerId === b.dataset.cid ? null : current.comments().find((c) => c.id === b.dataset.cid)).catch(showError);
  },
  'read-all': () => markSeen(unread()),
  async alerts() { await Notification.requestPermission(); if (route().page === 'inbox') inboxPage(); },
  async share() {
    try { await navigator.clipboard.writeText(location.href); toast(tr('Link copied')); } catch { toast(tr('Copy the address from your browser bar.')); }
  },
  'delete-post': () => {
    const { id } = current;
    confirmDialog(tr('Delete this post?'), tr('The post and its replies will disappear for everyone.'), tr('Delete post'), async () => { await store.deletePost(id); location.hash = '#/'; });
  },
  'delete-comment': (b) => {
    const post = current.post();
    confirmDialog(tr('Delete this reply?'), tr('It will disappear for everyone.'), tr('Delete reply'), () => store.deleteComment(post, b.dataset.cid));
  },
  report: (b) => needMember(() => openDialog(tr('Report to a moderator'), `<form data-form="report" data-where="${esc(b.dataset.where)}" data-post="${esc(b.dataset.post || current?.id)}" data-cid="${esc(b.dataset.cid)}">
    <label>${tr('What is wrong?')}<select name="reason">${REPORT_REASONS.map((r) => `<option value="${esc(r)}">${esc(tr(r))}</option>`).join('')}</select></label>
    <p class="error" role="alert"></p><button type="submit" class="btn primary wide">${tr('Send report')}</button></form>`)),
  'close-report': (b) => store.closeReport(b.dataset.id).then(render, showError),
  ban: (b) => confirmDialog(tr('Ban {name}?', { name: b.dataset.name }), tr('They will be able to read but not post, reply or vote. You can undo this on the Reports page.'), tr('Ban'), async () => {
    await store.setBan(b.dataset.uid, b.dataset.name, true);
    toast(tr('Banned'));
  }),
  unban: (b) => store.setBan(b.dataset.uid, '', false).then(render, showError),
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b) ACTIONS[b.dataset.act](b);
});

const FORMS = {
  auth: (form, f) => (form.dataset.mode === 'up' ? store.signUp : store.signIn)(f.email.trim(), f.password),
  async profile(form, f) {
    const name = f.name.trim().replace(/\s+/g, ' ');
    if (name.length < 2) throw friendly(tr('Use a name with at least 2 characters.'));
    await store.saveProfile({ name, bio: f.bio.trim() });
    // On a slow connection the person may already have moved on to another dialog.
    if (dialog.contains(form)) closeDialog();
    if (route().page === 'me') render();
  },
  async post(form, f) {
    const link = f.link.trim();
    const title = f.title.trim();
    if (title.length < 5) throw friendly(tr('Write a title with at least 5 characters.'));
    if (link && !safeUrl(link)) throw friendly(tr('The link must start with http:// or https://'));
    const choices = [1, 2, 3, 4].map((n) => f[`option${n}`].trim()).filter(Boolean);
    if (f.type === 'poll' && (choices.length < 2 || new Set(choices).size < choices.length)) throw friendly(tr('Write at least 2 different options.'));
    const id = await store.createPost({ ...(f.type === 'poll' && { options: choices }), type: f.type, topic: f.topic, title, body: f.body.trim(), link: safeUrl(link) }).catch((e) => { throw f.type === 'poll' && e.code === 'permission-denied' ? friendly(tr(MESSAGES['rules-old'])) : e; });
    if (!state.data.made.includes('post')) state.update((d) => d.made.push('post'));
    closeDialog();
    location.hash = `#/post/${id}`;
  },
  async report(form, f) {
    await store.report({ postId: form.dataset.post, commentId: form.dataset.cid, reason: f.reason, where: form.dataset.where });
    closeDialog();
    toast(tr('Thank you. A moderator will look at it.'));
  },
  article: () => blog.submit(),
  flag: (form, f) => lab.submit(form, f),
  async confirm() { await confirmWork(); closeDialog(); },
};
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target;
  const f = Object.fromEntries(new FormData(form));
  if (form.matches('.search')) {
    const q = f.q.trim();
    location.hash = q ? `#/?q=${encodeURIComponent(q)}` : '#/';
  } else if (form.dataset.form === 'article-comment') {
    const body = f.body.trim();
    const send = blog.comment;
    if (body) needMember(() => submit(form, async () => { await send(body); form.reset(); }));
  } else if (form.dataset.form === 'comment') {
    const body = f.body.trim();
    const here = current;
    if (body) needMember(() => submit(form, async () => { 
      const parent = here.comments().some((c) => c.id === here.parent) ? here.parent : '';
      try { await store.addComment(here.post(), here.comments(), body, parent); } catch (e2) { throw parent && e2.code === 'permission-denied' ? friendly(tr(MESSAGES['rules-old'])) : e2; }
      form.reset();
      if (current === here) here.replyTo(null);
    }));
  } else submit(form, () => FORMS[form.dataset.form](form, f));
});

/* ---------- start ---------- */

store.onUser((u) => {
  const before = `${me?.uid}|${me?.isAdmin}|${me?.name}`;
  const first = !userReady;
  me = u;
  userReady = true;
  followInbox();
  lab.follow(me?.name ? me.uid : '');
  state.follow(me?.name ? me.uid : '');
  frame();
  if (`${me?.uid}|${me?.isAdmin}|${me?.name}` !== before || first) {
    // Keep a half-written reply: a post page only repaints its own parts.
    if (redraw) redraw(); else render();
  }
  if (me && !me.name) nameDialog();
  else if (me && dialog.open && $('[data-form=auth]', dialog)) closeDialog();
  if (me?.name && afterSignIn) {
    const go = afterSignIn;
    afterSignIn = null;
    closeDialog();
    go();
  }
}, showError);
applyLanguage();
startSpace($('#space'));
$('#topics').classList.add('enter');
setTimeout(() => $('#topics').classList.remove('enter'), 1500);
render();
store.teacherIds().then((ids) => { teachers = new Set(ids); if (ids.length) { if (redraw) redraw(); else render(); } }, console.error);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
