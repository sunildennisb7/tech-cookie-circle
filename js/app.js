import { firebaseConfig } from './config.js';
import { TOPICS, TYPES, REPORT_REASONS, RULES } from './topics.js';
import { esc, safeUrl, youtubeId, rich, plain, ago } from './format.js';

const $ = (sel, root = document) => root.querySelector(sel);
const main = $('#main');
const dialog = $('#dialog');
const PAGE = 20;
const SEARCH_SIZE = 200;

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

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

const topicOf = (id) => TOPICS.find((t) => t.id === id) || { id, name: id, color: '#777' };
const typeOf = (id) => TYPES.find((t) => t.id === id) || TYPES[0];
const isMine = (x) => me && x.uid === me.uid;
const options = (list, chosen) => list.map((o) => `<option value="${o.id}"${o.id === chosen ? ' selected' : ''}>${esc(o.name)}</option>`).join('');

/* ---------- messages and dialogs ---------- */

const MESSAGES = {
  'auth/invalid-credential': 'That email and password do not match. Try again or reset your password.',
  'auth/email-already-in-use': 'That email already has an account. Choose Sign in instead.',
  'auth/weak-password': 'Use a password with at least 6 characters.',
  'auth/invalid-email': 'Check the email address and try again.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes and try again.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups and try again.',
  'auth/unauthorized-domain': 'This web address is not allowed to sign people in yet. The owner needs to add it in Firebase (README, step 2).',
  'auth/operation-not-allowed': 'This way of signing in is not turned on yet. The owner can turn it on in Firebase (README, step 2).',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
  unavailable: 'No connection. Check your internet and try again.',
  'permission-denied': 'You do not have permission to do that.',
  'resource-exhausted': 'The community has reached its free limit for today. Try again tomorrow.',
};
const explain = (e) => {
  console.error(e);
  return MESSAGES[e?.code] || 'Something went wrong. Please try again.';
};
let toastTimer;
function toast(text) {
  $('#toast').textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 4500);
}
const showError = (e) => toast(explain(e));

function openDialog(title, html, { locked = false } = {}) {
  dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2>
    ${locked ? '' : '<button type="button" class="close" data-act="close" aria-label="Close">×</button>'}</div>${html}`;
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
  openDialog(up ? 'Create your account' : 'Sign in', `
    <button type="button" class="btn wide" data-act="google">Continue with Google</button>
    <p class="or">or use your email</p>
    <form data-form="auth" data-mode="${mode}">
      <label>Email<input type="email" name="email" required autocomplete="email"></label>
      <label>Password<input type="password" name="password" required minlength="6" autocomplete="${up ? 'new' : 'current'}-password"></label>
      <p class="error" role="alert"></p>
      <button type="submit" class="btn primary wide">${up ? 'Create account' : 'Sign in'}</button>
    </form>
    <p class="switch">${up
      ? 'Already have an account? <button type="button" class="link" data-act="signin">Sign in</button>'
      : 'New here? <button type="button" class="link" data-act="signup">Create an account</button> · <button type="button" class="link" data-act="reset">Forgot password</button>'}</p>`);
}

function nameDialog() {
  const first = !me?.name;
  openDialog(first ? 'Choose your public name' : 'Edit your profile', `
    <form data-form="profile">
      <label>Name<input name="name" required minlength="2" maxlength="40" value="${esc(me?.name || me?.suggestedName)}" autocomplete="nickname">
        <small>Everyone can see this. A nickname is fine.</small></label>
      <label>What are you learning? (optional)<textarea name="bio" rows="2" maxlength="300">${esc(me?.bio)}</textarea></label>
      ${first ? `<fieldset class="agree"><legend>Our rules</legend><ul>${RULES.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
        <label class="check"><input type="checkbox" required> I agree to follow these rules</label></fieldset>` : ''}
      <p class="error" role="alert"></p>
      <button type="submit" class="btn primary wide">${first ? 'Join the circle' : 'Save profile'}</button>
    </form>
    ${first && !store.demo ? '<p class="switch"><button type="button" class="link" data-act="signout">Sign out</button></p>' : ''}`,
  { locked: first && !store.demo });
}

// Runs `then` now if the person can take part, or after they have signed in.
function needMember(then) {
  if (me?.isBanned) { toast('A moderator has paused your account, so you cannot post.'); return; }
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

function frame() {
  const { page, id } = route();
  const here = page === '' ? '' : page === 'topic' ? id : null;
  const item = (href, name, color, key) => `<a href="${href}"${here === key ? ' aria-current="page"' : ''} style="--c:${color}" data-topic="${key}">${esc(name)}</a>`;
  $('#topics').innerHTML = item('#/', 'All topics', 'var(--ink)', '') + TOPICS.map((t) => item(`#/topic/${t.id}`, t.name, t.color, t.id)).join('');

  $('#account').innerHTML = me?.name
    ? `<button class="btn primary" data-act="compose">New post</button><a class="avatar" href="#/me" aria-label="Your profile">${esc([...me.name][0].toUpperCase())}</a>`
    : `<button class="btn primary" data-act="join">${me ? 'Finish joining' : 'Join'}</button>`;

  const tab = (href, name, key) => `<a href="${href}"${page === key ? ' aria-current="page"' : ''}>${name}</a>`;
  $('#tabbar').innerHTML = `${tab('#/', 'Home', '')}<button data-act="compose">New post</button>${tab('#/me', 'Profile', 'me')}`;

  $('#side').innerHTML = `
    <section><h2>House rules</h2><ol>${RULES.map((r) => `<li>${esc(r)}</li>`).join('')}</ol></section>
    <section><h2>Learn with videos</h2><p>Free lessons in Telugu on ethical hacking, Kali Linux and Python.</p>
      <a href="https://www.youtube.com/@tech-cookie" target="_blank" rel="noopener">Tech Cookie on YouTube</a></section>
    ${me?.isAdmin ? '<section><h2>Moderator</h2><a href="#/reports">Review reports</a></section>' : ''}`;

  hero();
  $('#notice').innerHTML = store.demo
    ? '<p class="banner"><strong>Demo mode.</strong> Sample posts only. What you write stays in this browser and nobody else can see it.</p>'
    : me?.isBanned ? '<p class="banner">A moderator has paused your account. You can read posts but not write.</p>' : '';
}

/* ---------- hero and motion ---------- */

let cookie = null;
let cookieAsked = false;
function hero() {
  const { page, params } = route();
  const show = page === '' && !params.get('q');
  $('#hero').hidden = !show;
  if (!show) return;
  $('#hero').classList.toggle('compact', !!me?.name);
  const html = me?.name
    ? `<h1>What are you learning today, <em>${esc(me.name)}</em>?</h1><p>Ask a question, share what helped you, or log today’s progress.</p>`
    : `<h1>Learn ethical hacking. <em>Together.</em></h1>
      <p>A free community for ethical hacking, Kali Linux, Python and cyber safety. Ask in Telugu or English.</p>
      <div class="row"><button class="btn primary big" data-act="join">Join free</button><a class="btn big" href="#/?type=question">Browse questions</a></div>`;
  if ($('#hero-text').innerHTML !== html) $('#hero-text').innerHTML = html;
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
    box.innerHTML = '<img src="icons/icon.svg" alt="">';
  }
}
// Pointing at a topic raises its chips on the 3D cookie.
for (const type of ['pointerover', 'focusin']) $('#topics').addEventListener(type, (e) => cookie?.highlight(e.target.closest('a')?.dataset.topic || null));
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
// Little cubes fly out when something is marked helpful.
function sparks(button) {
  if (calm) return;
  const b = button.getBoundingClientRect();
  for (let i = 0; i < 12; i += 1) {
    const s = document.createElement('i');
    s.className = 'spark';
    s.style.left = `${b.left + b.width / 2}px`;
    s.style.top = `${b.top + b.height / 2}px`;
    document.body.append(s);
    const a = (i / 12) * Math.PI * 2;
    const d = 40 + Math.random() * 40;
    s.animate([
      { transform: 'translate(-50%, -50%) rotate3d(1, 1, 0, 0deg)', opacity: 1 },
      { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) rotate3d(1, 1, 0, 400deg) scale(.2)`, opacity: 0 },
    ], { duration: 650, easing: 'cubic-bezier(.1,.7,.3,1)' }).onfinish = () => s.remove();
  }
}

/* ---------- pieces ---------- */

const person = (x) => `<a href="#/user/${encodeURIComponent(x.uid)}">${esc(x.name)}</a>${teachers.has(x.uid) ? ' <span class="teacher">Teacher</span>' : ''}`;
const meta = (p) => `<p class="meta"><a class="topic" href="#/topic/${esc(p.topic)}">${esc(topicOf(p.topic).name)}</a> ${person(p)} <time>${ago(p.createdAt)}</time></p>`;
const helpfulButton = (p) => {
  const on = me && p.helpful.includes(me.uid);
  return `<button class="helpful" id="h-${esc(p.id)}" data-act="helpful" data-id="${esc(p.id)}" data-on="${on ? 1 : ''}" aria-pressed="${!!on}">Helpful${p.helpful.length ? ` <b>${p.helpful.length}</b>` : ''}</button>`;
};
const replies = (p) => {
  const word = p.type === 'question' ? 'answer' : 'reply';
  const n = p.commentCount;
  return n === 0 ? (p.type === 'question' ? 'Needs an answer' : 'No replies yet') : `${n} ${n === 1 ? word : word === 'reply' ? 'replies' : 'answers'}`;
};
const card = (p) => {
  const text = plain(p.body);
  return `<li class="card" style="--c:${topicOf(p.topic).color}">
    <p class="kind">${typeOf(p.type).name}${p.answerId ? ' <span class="solved">Answered</span>' : ''}</p>
    <h2><a href="#/post/${esc(p.id)}">${esc(p.title)}</a></h2>
    ${text ? `<p class="excerpt">${esc(text.slice(0, 220))}${text.length > 220 ? '…' : ''}</p>` : ''}
    ${meta(p)}
    <div class="row">${helpfulButton(p)}<a class="replies" href="#/post/${esc(p.id)}">${replies(p)}</a></div>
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

function feedPage(topic, params) {
  const type = params.get('type') || '';
  const q = (params.get('q') || '').trim().toLowerCase();
  const t = topic && topicOf(topic);
  const base = topic ? `#/topic/${topic}` : '#/';
  main.innerHTML = `
    ${q ? `<h1>Results for “${esc(q)}”</h1>` : t ? `<h1 class="topic-title" style="--c:${t.color}">${esc(t.name)}</h1>` : ''}
    ${q ? `<p class="quiet">Looking through the latest ${SEARCH_SIZE} posts. <a href="#/">Clear search</a></p>`
      : `<div class="filters">${[{ id: '', plural: 'Everything' }, ...TYPES].map((x) => `<a href="${base}${x.id ? `?type=${x.id}` : ''}"${x.id === type ? ' aria-current="true"' : ''}>${x.plural}</a>`).join('')}</div>`}
    <ul class="feed" id="feed"><li class="quiet">Loading posts…</li></ul>
    <button class="btn wide" id="more" hidden>Show older posts</button>`;
  const list = $('#feed');
  const more = $('#more');
  let max = q ? SEARCH_SIZE : PAGE;
  let first = true;
  let stop = () => {};
  const load = () => {
    stop();
    stop = store.watchFeed({ feed: topic || type, max }, (posts, hasMore) => {
      // With both a topic and a type chosen, the type is filtered here.
      const shown = posts.filter((p) => (!type || p.type === type)
        && (!q || `${p.title} ${p.body} ${p.name} ${topicOf(p.topic).name}`.toLowerCase().includes(q)));
      paint(list, shown.map(card).join('') || `<li class="empty">${q ? 'No posts match. Try another word, or ask it as a question.'
        : hasMore ? 'None in the newest posts. Older posts may have some.' : 'Nothing here yet. Be the first to post.'}</li>`);
      if (first && !calm) {
        first = false;
        list.classList.add('enter');
        setTimeout(() => list.classList.remove('enter'), 1200);
      }
      more.hidden = !!q || !hasMore;
    }, failed(list));
  };
  more.onclick = () => { max += PAGE; load(); };
  load();
  stops.push(() => stop());
}

function postPage(id) {
  main.innerHTML = `<article id="post"><p class="quiet">Loading…</p></article>
    <section id="comments" aria-label="Replies"></section>
    <form data-form="comment" class="reply" hidden>
      <label><span id="reply-label">Your reply</span><textarea name="body" rows="4" required maxlength="3000"></textarea>
        <small>Put code between three backticks: \`\`\`code\`\`\`</small></label>
      <p class="error" role="alert"></p><button type="submit" class="btn primary">Send</button>
    </form>`;
  const box = $('#post');
  const list = $('#comments');
  const form = $('form', main);
  let post = null;
  let comments = null;
  let video = '';
  const drawComments = () => {
    if (!post || !comments) return;
    const canMark = isMine(post) && post.type === 'question' && !me.isBanned;
    const sorted = [...comments].sort((a, b) => (b.id === post.answerId) - (a.id === post.answerId));
    paint(list, `<h2>${comments.length ? replies({ ...post, commentCount: comments.length }) : 'No replies yet'}</h2>` + sorted.map((c) => `
      <div class="comment${c.id === post.answerId ? ' best' : ''}">
        ${c.id === post.answerId ? '<p class="solved">Marked as the answer</p>' : ''}
        <p class="meta">${person(c)} <time>${ago(c.createdAt)}</time></p>
        <div class="text">${rich(c.body)}</div>
        <div class="row">
          ${canMark ? `<button class="link" id="a-${esc(c.id)}" data-act="answer" data-cid="${esc(c.id)}">${c.id === post.answerId ? 'Remove answer mark' : 'Mark as the answer'}</button>` : ''}
          ${isMine(c) || me?.isAdmin ? `<button class="link" data-act="delete-comment" data-cid="${esc(c.id)}">Delete</button>` : ''}
          ${isMine(c) ? '' : `<button class="link" data-act="report" data-cid="${esc(c.id)}">Report</button>`}
        </div>
      </div>`).join(''));
  };
  const drawPost = () => {
    const p = post;
    const url = safeUrl(p.link);
    const vid = youtubeId(p.link);
    box.style.setProperty('--c', topicOf(p.topic).color);
    if (!$('#post-body')) {
      box.innerHTML = `<p class="kind">${typeOf(p.type).name}</p><h1>${esc(p.title)}</h1>${meta(p)}
        <div class="text" id="post-body">${rich(p.body)}</div><div id="post-link"></div><div class="row" id="post-actions"></div>`;
      document.title = `${p.title} · Tech Cookie Circle`;
    }
    if (url && video !== url) {
      video = url;
      $('#post-link').innerHTML = (vid ? `<iframe src="https://www.youtube-nocookie.com/embed/${vid}" title="Video" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen"></iframe>` : '')
        + `<p><a class="out" href="${esc(url)}" target="_blank" rel="noopener nofollow ugc">Open ${esc(new URL(url).hostname)}</a></p>`;
    }
    paint($('#post-actions'), `${helpfulButton(p)}<button class="link" data-act="share">Copy link</button>
      ${isMine(p) || me?.isAdmin ? '<button class="link" data-act="delete-post">Delete</button>' : ''}
      ${isMine(p) ? '' : '<button class="link" data-act="report">Report</button>'}`);
    $('#reply-label').textContent = p.type === 'question' ? 'Your answer' : 'Your reply';
    form.hidden = false;
  };
  stops.push(store.watchPost(id, (p) => {
    post = p;
    if (!p) {
      box.innerHTML = '<p class="empty">This post does not exist or was deleted. <a href="#/">Back to all posts</a></p>';
      list.innerHTML = '';
      form.hidden = true;
      return;
    }
    drawPost();
    drawComments();
  }, failed(box)));
  stops.push(store.watchComments(id, (c) => { comments = c; drawComments(); }, failed(list)));
  redraw = () => { if (post) { drawPost(); drawComments(); } };
  current = { id, post: () => post, comment: (cid) => comments?.find((c) => c.id === cid) };
}

async function userPage(uid) {
  const mine = me && uid === me.uid;
  const turn = viewNumber;
  const [profile, posts] = await Promise.all([mine ? me : store.getProfile(uid), store.userPosts(uid)]);
  if (turn !== viewNumber) return;
  if (!profile) { main.innerHTML = '<p class="empty">This person was not found.</p>'; return; }
  const helped = posts.reduce((n, p) => n + p.helpful.length, 0);
  main.innerHTML = `<h1>${esc(profile.name)}${teachers.has(uid) ? ' <span class="teacher">Teacher</span>' : ''}</h1>
    ${profile.bio ? `<p class="bio">${esc(profile.bio)}</p>` : ''}
    <p class="quiet">${posts.length} ${posts.length === 1 ? 'post' : 'posts'}, marked helpful ${helped} ${helped === 1 ? 'time' : 'times'}</p>
    ${mine ? '<div class="row"><button class="btn" data-act="edit-profile">Edit profile</button><button class="btn" data-act="signout">Sign out</button></div>' : ''}
    ${me?.isAdmin && !mine ? `<div class="row"><button class="btn" data-act="ban" data-uid="${esc(uid)}" data-name="${esc(profile.name)}">Ban this person</button></div>` : ''}
    ${mine && me.isAdmin ? '<p><a href="#/reports">Review reports</a></p>' : ''}
    <ul class="feed">${posts.map(card).join('') || '<li class="empty">No posts yet.</li>'}</ul>`;
}

async function reportsPage() {
  if (!me?.isAdmin) { main.innerHTML = '<p class="empty">Only moderators can see this page.</p>'; return; }
  const turn = viewNumber;
  const [reports, bans] = await Promise.all([store.listReports(), store.listBans()]);
  if (turn !== viewNumber) return;
  main.innerHTML = `<h1>Reports</h1><ul class="feed">${reports.map((r) => `<li class="card">
      <p class="kind">${esc(r.reason)}</p>
      ${r.target ? `<p class="excerpt">${esc((r.target.title ? r.target.title + '. ' : '') + plain(r.target.body)).slice(0, 400)}</p><p class="meta">By ${person(r.target)}</p>` : '<p class="excerpt">Already deleted.</p>'}
      <div class="row">${r.target ? `<a class="btn" href="#/post/${esc(r.postId)}">Open post</a>` : ''}<button class="btn" data-act="close-report" data-id="${esc(r.id)}">Close report</button></div></li>`).join('') || '<li class="empty">No reports to review.</li>'}</ul>
    <h2>Banned people</h2><ul class="plain">${bans.map((b) => `<li>${esc(b.name)} <button class="link" data-act="unban" data-uid="${esc(b.uid)}">Unban</button></li>`).join('') || '<li class="quiet">Nobody is banned.</li>'}</ul>`;
}

let current = null;
let redraw = null;
function render() {
  stops.forEach((f) => f());
  stops = [];
  current = null;
  redraw = null;
  viewNumber += 1;
  document.title = 'Tech Cookie Circle';
  const { page, id, params } = route();
  $('.search input').value = params.get('q') || '';
  frame();
  if (page === 'post' && /^[\w-]+$/.test(id)) postPage(id);
  else if (page === 'topic' && TOPICS.some((t) => t.id === id)) feedPage(id, params);
  else if (page === 'user' || page === 'me' || page === 'reports') {
    main.innerHTML = '<p class="quiet">Loading…</p>';
    if (page !== 'user' && !userReady) return;
    if (page === 'me' && !me?.name) {
      main.innerHTML = '<h1>Your profile</h1><p>Join to ask questions, share resources and track your progress.</p><button class="btn primary" data-act="join">Join</button>';
      return;
    }
    (page === 'reports' ? reportsPage() : userPage(page === 'me' ? me.uid : id)).catch(failed(main));
  } else feedPage('', params);
}
let lastPath = route().page + route().id;
window.addEventListener('hashchange', () => {
  closeDialog();
  render();
  const path = route().page + route().id;
  // Switching a filter on the same page should not jump back to the top.
  if (path !== lastPath || route().params.get('q')) window.scrollTo(0, 0);
  lastPath = path;
  main.focus({ preventScroll: true });
  if (!calm) main.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)' });
});

/* ---------- actions ---------- */

function composeDialog() {
  const { page, id } = route();
  openDialog('New post', `<form data-form="post">
    <fieldset class="types"><legend>What kind of post?</legend>${TYPES.map((t, i) => `<label><input type="radio" name="type" value="${t.id}"${i ? '' : ' checked'}><span><b>${t.name}</b>${t.hint}</span></label>`).join('')}</fieldset>
    <label>Topic<select name="topic" required><option value="">Choose a topic</option>${options(TOPICS, page === 'topic' ? id : '')}</select></label>
    <label>Title<input name="title" required minlength="5" maxlength="140"></label>
    <label>Details<textarea name="body" rows="6" maxlength="5000"></textarea><small>Put code between three backticks: \`\`\`code\`\`\`</small></label>
    <label>Link (optional)<input type="url" name="link" maxlength="500" placeholder="https://"></label>
    <p class="error" role="alert"></p><button type="submit" class="btn primary wide">Post</button></form>`);
}

function confirmDialog(title, text, button, work) {
  openDialog(title, `<form data-form="confirm"><p>${esc(text)}</p><p class="error" role="alert"></p>
    <div class="row"><button type="submit" class="btn danger">${esc(button)}</button><button type="button" class="btn" data-act="close">Cancel</button></div></form>`);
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
      $('.error', dialog).textContent = 'If that email has an account, a reset link is on its way.';
    } catch (e) { $('.error', dialog).textContent = explain(e); }
  },
  signout: () => store.signOut().then(closeDialog),
  'edit-profile': nameDialog,
  compose: () => needMember(composeDialog),
  helpful: (b) => needMember(() => {
    if (!b.dataset.on) sparks(b);
    store.setHelpful(b.dataset.id, !b.dataset.on).catch(showError);
  }),
  answer: (b) => store.setAnswer(current.id, current.post().answerId === b.dataset.cid ? '' : b.dataset.cid).catch(showError),
  async share() {
    try { await navigator.clipboard.writeText(location.href); toast('Link copied'); } catch { toast('Copy the address from your browser bar.'); }
  },
  'delete-post': () => {
    const { id } = current;
    confirmDialog('Delete this post?', 'The post and its replies will disappear for everyone.', 'Delete post', async () => { await store.deletePost(id); location.hash = '#/'; });
  },
  'delete-comment': (b) => {
    const post = current.post();
    confirmDialog('Delete this reply?', 'It will disappear for everyone.', 'Delete reply', () => store.deleteComment(post, b.dataset.cid));
  },
  report: (b) => needMember(() => openDialog('Report to a moderator', `<form data-form="report" data-post="${esc(current.id)}" data-cid="${esc(b.dataset.cid)}">
    <label>What is wrong?<select name="reason">${REPORT_REASONS.map((r) => `<option>${esc(r)}</option>`).join('')}</select></label>
    <p class="error" role="alert"></p><button type="submit" class="btn primary wide">Send report</button></form>`)),
  'close-report': (b) => store.closeReport(b.dataset.id).then(render, showError),
  ban: (b) => confirmDialog(`Ban ${b.dataset.name}?`, 'They will be able to read but not post, reply or mark things helpful. You can undo this on the Reports page.', 'Ban', async () => {
    await store.setBan(b.dataset.uid, b.dataset.name, true);
    toast('Banned');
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
    if (name.length < 2) throw friendly('Use a name with at least 2 characters.');
    await store.saveProfile({ name, bio: f.bio.trim() });
    // On a slow connection the person may already have moved on to another dialog.
    if (dialog.contains(form)) closeDialog();
    if (route().page === 'me') render();
  },
  async post(form, f) {
    const link = f.link.trim();
    const title = f.title.trim();
    if (title.length < 5) throw friendly('Write a title with at least 5 characters.');
    if (link && !safeUrl(link)) throw friendly('The link must start with http:// or https://');
    const id = await store.createPost({ type: f.type, topic: f.topic, title, body: f.body.trim(), link: safeUrl(link) });
    closeDialog();
    location.hash = `#/post/${id}`;
  },
  async report(form, f) {
    await store.report({ postId: form.dataset.post, commentId: form.dataset.cid, reason: f.reason });
    closeDialog();
    toast('Thank you. A moderator will look at it.');
  },
  async confirm() { await confirmWork(); closeDialog(); },
};
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target;
  const f = Object.fromEntries(new FormData(form));
  if (form.matches('.search')) {
    const q = f.q.trim();
    location.hash = q ? `#/?q=${encodeURIComponent(q)}` : '#/';
  } else if (form.dataset.form === 'comment') {
    const body = f.body.trim();
    const { id } = current;
    if (body) needMember(() => submit(form, async () => { await store.addComment(id, body); form.reset(); }));
  } else submit(form, () => FORMS[form.dataset.form](form, f));
});

/* ---------- start ---------- */

store.onUser((u) => {
  const before = `${me?.uid}|${me?.isAdmin}|${me?.name}`;
  const first = !userReady;
  me = u;
  userReady = true;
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
render();
store.teacherIds().then((ids) => { teachers = new Set(ids); if (ids.length) { if (redraw) redraw(); else render(); } }, console.error);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
