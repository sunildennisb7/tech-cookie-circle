// The blog: a list, an article, and the editor that only admins can open.
import { burst } from './motion.js';
import { esc, safeUrl, ago, rich } from './format.js';
import { markdown, minutes } from './markdown.js';
import { MESSAGES } from './messages.js';
import { tr } from './i18n.js';
import { guide, guides, isGuide } from './guides.js';

const PAGE = 12;
const byline = (a) => `<p class="meta"><span>${esc(a.name)}</span> <time>${ago(a.createdAt)}</time> <span>${tr('{n} min read', { n: a.minutes || minutes(a.body) })}</span></p>`;
const tags = (a) => (a.tags?.length ? `<p class="tags">${a.tags.map((t) => `<a href="#/blog?tag=${encodeURIComponent(t)}">#${esc(t)}</a>`).join(' ')}</p>` : '');
const partOf = (a) => (a.series ? `<p class="kind">${esc(a.series)} · ${tr('Part {n}', { n: a.part || 1 })}</p>` : '');
const SUBJECTS = ['hacking', 'programming', 'sap', 'linux', 'web', 'cloud', 'security', 'career', 'beginners', 'tinglish'];
// A drawn cover for articles without a picture: cubes in the subject's colours.
const LOOK = { tinglish: ['TE', '#ff5ccd'], sap: ['SAP', '#45b5ff'], hacking: ['>_', '#c9ff3b'], security: ['***', '#2fe6b0'], linux: ['$', '#ffd84a'], python: ['py', '#ffd84a'], javascript: ['JS', '#ffd84a'], typescript: ['TS', '#45b5ff'], java: ['Java', '#ff9d42'], c: ['C', '#45b5ff'], cpp: ['C++', '#45b5ff'], go: ['Go', '#2fe6b0'], rust: ['Rs', '#ff6257'], php: ['php', '#b8a0ff'], ruby: ['Rb', '#ff6257'], sql: ['SQL', '#2fe6b0'], bash: ['$', '#c9ff3b'], cloud: ['~/', '#45b5ff'], ai: ['AI', '#ff5ccd'], git: ['git', '#ff6257'], web: ['</>', '#ff9d42'], programming: ['{ }', '#b8a0ff'] };
function drawn(a) {
  const own = ['tinglish', 'sap'].find((t) => a.tags?.includes(t)) || (a.series === 'Programming languages' && a.tags?.find((t) => LOOK[t] && t !== 'programming')) || a.tags?.find((t) => LOOK[t]);
  const [mark, color] = LOOK[own] || LOOK.programming;
  let seed = [...a.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 2147483647, 7);
  const next = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const cubes = Array.from({ length: 26 }, () => {
    const s = 8 + next() * 20;
    const x = 200 + next() * 440;
    const y = 10 + next() * 250;
    return `<g transform="translate(${x.toFixed()} ${y.toFixed()})" opacity="${(0.35 + next() * 0.65).toFixed(2)}" fill="${[color, '#7b4dff', color, '#4b2f9a'][Math.floor(next() * 4)]}"><path d="M0 ${-s}L${s} ${-s / 2}L0 0L${-s} ${-s / 2}z" fill-opacity="1"/><path d="M${-s} ${-s / 2}L0 0V${s}L${-s} ${s / 2}z" fill-opacity=".62"/><path d="M${s} ${-s / 2}L0 0V${s}L${s} ${s / 2}z" fill-opacity=".36"/></g>`;
  }).join('');
  return `<svg class="cover" viewBox="0 0 640 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="640" height="280" fill="#160e2b"/>${cubes}<text x="34" y="176" fill="${color}" stroke="#160e2b" stroke-width="14" paint-order="stroke">${esc(mark)}</text></svg>`;
}
const cover = (a) => (a.cover ? `<img class="cover" src="${esc(a.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '');

export function createBlog(ui) {
  const { $, main, store, loading, decode, paint, explain } = ui;
  const oldRules = () => tr(MESSAGES['rules-old']);
  const problem = (e) => (e?.code === 'permission-denied' ? oldRules() : explain(e));

  // The ready-made articles, unless an admin has already published them.
  // The database is asked once per visit, so moving around the blog stays quick.
  let known = null;
  const waiting = async () => {
    known ||= store.hasGuides().catch(() => false);
    return await known ? [] : guides().catch((e) => { console.info(e); return []; });
  };

  function list(tag = '') {
    main.innerHTML = `<div class="section-head"><div><h1>${tr('Blog')}${tag ? ` <span class="tag">#${esc(tag)}</span>` : ''}</h1>${tag ? `<p><a href="#/blog">${tr('Show all articles')}</a></p>` : ''}<p class="quiet">${tr('Lessons, news and guides from the Tech Cookie team.')}</p></div>
        ${ui.me?.isAdmin ? `<a class="btn primary" href="#/write">${tr('Write an article')}</a>` : ''}</div>
      <nav class="tags subjects">${SUBJECTS.map((t) => `<a href="#/blog?tag=${t}"${t === tag ? ' aria-current="page"' : ''}>#${t}</a>`).join('')}</nav>
      <div id="ready"></div><div id="drafts"></div>
      <ul class="feed articles enter" id="articles">${loading('li')}</ul>
      <button class="btn wide" id="more" hidden>${tr('Show older articles')}</button>`;
    if (!tag) decode($('h1', main));
    let max = PAGE;
    let stop = () => {};
    let off = false; // the database has no blog yet, so there is nothing to ask it again
    const load = () => {
      stop();
      let posted = null;
      let ready = null;
      const show = (items, hasMore) => { posted = items; more = hasMore; draw(); };
      let more = false;
      const draw = () => {
        if (!posted || !ready || !$('#articles')) return;
        const all = [...posted, ...(posted.some((a) => isGuide(a.id)) ? [] : ready)].sort((x, y) => y.createdAt - x.createdAt);
        const items = tag ? all : all.slice(0, max);
        paint($('#articles'), items.map((a) => `<li class="card article-card">${cover(a) || drawn(a)}<div>${partOf(a)}
          <h2><a href="#/blog/${esc(a.id)}">${esc(a.title)}</a></h2>
          ${a.summary ? `<p class="excerpt">${esc(a.summary)}</p>` : ''}${byline(a)}${tags(a)}</div></li>`).join('')
          || `<li class="empty">${tr('No articles yet.')}</li>`);
        $('#more').hidden = !more && all.length <= items.length;
      };
      // Without the database, the ready-made articles are still there to read.
      const oops = (e) => {
        if (!$('#articles')) return;
        off = e.code === 'permission-denied';
        if (ready?.length) { console.info('Only ready-made articles:', e.code); show([], false); } else if (ready) $('#articles').innerHTML = `<li class="empty">${esc(problem(e))}</li>`; else failed = e;
      };
      let failed = null;
      waiting().then((list2) => {
        ready = list2.filter((a) => !tag || a.tags.includes(tag));
        offer(list2);
        if (failed) oops(failed); else draw();
      });
      if (tag) store.articlesWith('tags', tag).then((items) => { if ($('#articles')) show(items, false); }, oops);
      else if (off) show([], false);
      else stop = store.watchBlog(max, show, oops);
    };
    // Lets an admin publish the ready-made articles as their own.
    const offer = (list2) => {
      const box = $('#ready');
      if (!box || !list2.length || !ui.me?.isAdmin) return;
      box.innerHTML = `<div class="alerts"><p>${tr('{n} ready-made articles are on this page. Publish them under your name to edit them and to allow likes and comments.', { n: list2.length })}</p><button type="button" class="btn primary">${tr('Publish all')}</button><p class="error" role="alert"></p></div>`;
      $('button', box).onclick = async (e) => {
        const b = e.target;
        b.disabled = true;
        try {
          for (const [i, a] of [...list2].reverse().entries()) {
            b.textContent = tr('{n} of {total} published', { n: i, total: list2.length });
            const { title, summary, cover: image, body, tags: labels, series, part } = await guide(a.id);
            await store.publishGuide(a.id, { title, summary, cover: image, body, tags: labels, series, part });
          }
          known = Promise.resolve(true);
          box.innerHTML = '';
          if (route0 === location.hash) load();
          ui.toast(tr('Published'));
        } catch (err) { b.disabled = false; b.textContent = tr('Publish all'); $('.error', box).textContent = problem(err); }
      };
    };
    const route0 = location.hash;
    $('#more').onclick = () => { max += PAGE; load(); };
    load();
    if (ui.me?.isAdmin) {
      const box = $('#drafts');
      store.listDrafts().then((drafts) => {
        if (!drafts.length) return;
        box.innerHTML = `<h2>${tr('Drafts')}</h2><ul class="plain">${drafts.map((d) => `<li><a class="note" href="#/write?draft=${esc(d.id)}"><b>${esc(d.title) || tr('Untitled')}</b></a></li>`).join('')}</ul>`;
      }, (e) => console.info('Drafts are off:', e.code));
    }
    return () => stop();
  }

  async function article(id, stillHere) {
    main.innerHTML = loading('p');
    let a;
    try {
      a = isGuide(id) && (await waiting()).length ? await guide(id) : await store.getArticle(id);
    } catch (e) {
      if (stillHere()) main.innerHTML = `<p class="empty">${esc(problem(e))}</p>`;
      return;
    }
    if (!stillHere()) return;
    if (!a) { main.innerHTML = `<p class="empty">${tr('This article does not exist or was deleted.')} <a href="#/blog">${tr('Back to the blog')}</a></p>`; return; }
    main.innerHTML = `<article class="article"><p><a href="#/blog">${tr('Back to the blog')}</a></p>
      ${partOf(a)}<h1>${esc(a.title)}</h1>${byline(a)}${tags(a)}${cover(a)}<div class="text prose">${markdown(a.body)}</div>
      <nav id="series"></nav>
      <div class="row"><span id="like"></span>${ui.saveButton('b', a.id, a.title)}<button class="link" data-act="share">${tr('Copy link')}</button>
      ${ui.me?.isAdmin && !a.guide ? `<a class="btn" href="#/write/${esc(a.id)}">${tr('Edit')}</a><button class="link" data-act="delete-article" data-id="${esc(a.id)}">${tr('Delete')}</button>` : ''}</div>
      ${a.guide ? '</article>' : `<section id="comments" aria-label="${tr('Comments')}"></section>
      <form data-form="article-comment" class="reply"><label>${tr('Your comment')}<textarea name="body" rows="3" required maxlength="3000"></textarea></label><p class="error" role="alert"></p><button type="submit" class="btn primary">${tr('Send')}</button></form></article>`}`;
    ui.setTitle(a.title);
    decode($('h1', main));
    const series = (all) => {
      if (!stillHere() || all.length < 2) return;
      all.sort((x, y) => (x.part || 1) - (y.part || 1));
      $('#series').innerHTML = `<h2>${tr('More in this series')}</h2><ol>${all.map((x) => `<li value="${x.part || 1}">${x.id === a.id ? `<b aria-current="page">${esc(x.title)}</b>` : `<a href="#/blog/${esc(x.id)}">${esc(x.title)}</a>`}</li>`).join('')}</ol>`;
    };
    if (a.guide) { series((await guides()).filter((x) => x.series === a.series)); return; }
    let comments = [];
    const draw = () => {
      const liked = !!ui.me && (a.helpful || []).includes(ui.me.uid);
      const n = (a.helpful || []).length;
      paint($('#like'), `<button class="btn like" id="like-button" aria-pressed="${liked}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 21C5 15 3 12 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5C21 12 19 15 12 21z" fill="${liked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8"/></svg> ${tr('Like')}${n ? ` <b>${n}</b>` : ''}</button>`);
      $('#like-button').onclick = (e) => ui.needMember(async () => {
        const on = !(a.helpful || []).includes(ui.me.uid);
        if (on) burst(e.currentTarget || $('#like-button'));
        try {
          await store.likeArticle(a.id, on);
          a.helpful = [...(a.helpful || []).filter((u) => u !== ui.me.uid), ...(on ? [ui.me.uid] : [])];
          if (stillHere()) draw();
        } catch (err) { ui.toast(problem(err)); }
      });
      paint($('#comments'), `<h2>${comments.length ? tr(comments.length === 1 ? '{n} comment' : '{n} comments', { n: comments.length }) : tr('No comments yet')}</h2>${comments.map((c) => `<div class="comment"><p class="meta">${ui.person(c)} <time>${ago(c.createdAt)}</time></p><div class="text">${rich(c.body)}</div><div class="row">
        ${ui.me && (c.uid === ui.me.uid || ui.me.isAdmin) ? `<button class="link" data-act="delete-article-comment" data-id="${esc(a.id)}" data-cid="${esc(c.id)}">${tr('Delete')}</button>` : ''}
        ${ui.me?.uid === c.uid ? '' : `<button class="link" data-act="report" data-where="blog" data-post="${esc(a.id)}" data-cid="${esc(c.id)}">${tr('Report')}</button>`}</div></div>`).join('')}`);
    };
    draw();
    ui.onLeave(store.watchArticleComments(a.id, (list2) => { comments = list2; draw(); }, (e) => console.info('Comments are off:', e.code)));
    ui.setRedraw(draw, ui.me?.isAdmin);
    comment = (body) => store.addArticleComment(a.id, body).catch((e) => { throw ui.friendly(problem(e)); });
    if (a.series) {
      store.articlesWith('series', a.series).then(series, console.info);
    }
  }

  // What is being typed is kept in this browser, so a refresh never loses it.
  async function write(id, draftId, stillHere) {
    if (!ui.me?.isAdmin) { main.innerHTML = `<p class="empty">${tr('Only admins can write articles.')}</p>`; return false; }
    main.innerHTML = loading('p');
    const key = `tcc-write-${id || draftId || 'new'}`;
    const blank = { title: '', summary: '', cover: '', body: '', tags: '', series: '', part: '1' };
    const flat = (x) => ({ ...x, tags: Array.isArray(x.tags) ? x.tags.join(', ') : x.tags || '', part: String(x.part || 1) });
    let saved = blank;
    try {
      if (id) saved = await store.getArticle(id);
      else if (draftId) saved = (await store.listDrafts()).find((d) => d.id === draftId);
    } catch (e) {
      if (stillHere()) main.innerHTML = `<p class="empty">${esc(problem(e))}</p>`;
      return false;
    }
    if (!stillHere()) return false;
    if (!saved) { main.innerHTML = `<p class="empty">${tr('This article does not exist or was deleted.')} <a href="#/blog">${tr('Back to the blog')}</a></p>`; return false; }
    let kept = null;
    try { kept = JSON.parse(localStorage[key]); } catch { /* nothing was kept */ }
    const a = { ...blank, ...flat(kept || saved) };
    const tool = (act, name, label) => `<button type="button" data-mark="${act}" aria-label="${name}" title="${name}">${label}</button>`;
    main.innerHTML = `<h1>${id ? tr('Edit article') : tr('Write an article')}</h1>
      ${kept ? `<div class="alerts"><p>${tr('Your unsaved changes were restored.')}</p><button class="btn" type="button" id="discard">${tr('Discard them')}</button></div>` : ''}
      <form data-form="article" class="editor">
        <label>${tr('Title')}<input name="title" required minlength="3" maxlength="140" value="${esc(a.title)}"></label>
        <label>${tr('Short summary')}<textarea name="summary" rows="2" maxlength="300">${esc(a.summary)}</textarea></label>
        <label>${tr('Cover image link (optional)')}<input type="url" name="cover" maxlength="500" placeholder="https://" value="${esc(a.cover)}"></label>
        <label>${tr('Tags, separated by commas (optional)')}<input name="tags" maxlength="120" placeholder="nmap, kali" value="${esc(a.tags)}"></label>
        <div class="pair"><label>${tr('Series name (optional)')}<input name="series" maxlength="80" value="${esc(a.series)}"></label><label>${tr('Part number')}<input type="number" name="part" min="1" max="99" value="${esc(a.part)}"></label></div>
        <div class="tools" role="toolbar" aria-label="${tr('Formatting')}">
          ${tool('bold', tr('Bold'), '<b>B</b>')}${tool('heading', tr('Heading'), 'H')}${tool('list', tr('List'), '•')}${tool('quote', tr('Quote'), '”')}${tool('code', tr('Code'), '&lt;/&gt;')}${tool('link', tr('Link'), '↗')}${tool('image', tr('Image'), '▣')}
          <button type="button" class="preview-toggle" id="preview-toggle" aria-pressed="false">${tr('Preview')}</button></div>
        <label id="body-label"><span class="hidden-label">${tr('Article')}</span><textarea name="body" rows="18" required maxlength="60000">${esc(a.body)}</textarea>
          <small>${tr('To show a YouTube video, paste its link on a line of its own.')}</small></label>
        <div id="preview" class="text prose" hidden></div>
        <p class="error" role="alert"></p>
        <div class="row"><button type="submit" class="btn primary">${id ? tr('Save changes') : tr('Publish')}</button>
          ${id ? '' : `<button type="button" class="btn" id="save-draft">${tr('Save draft')}</button>`}
          ${draftId ? `<button type="button" class="link" id="delete-draft">${tr('Delete draft')}</button>` : ''}</div>
      </form>`;
    const form = $('form', main);
    const area = form.elements.body;
    const fields = () => {
      const f = Object.fromEntries(['title', 'summary', 'cover', 'body', 'series'].map((n) => [n, form.elements[n].value.trim()]));
      if (f.cover && !safeUrl(f.cover).startsWith('https:')) throw ui.friendly(tr('The image link must start with https://'));
      f.cover = f.cover && safeUrl(f.cover);
      f.series = f.series.replace(/\s+/g, ' ');
      f.part = Math.min(99, Math.max(1, parseInt(form.elements.part.value, 10) || 1));
      f.tags = [...new Set(form.elements.tags.value.split(',').map((t) => t.trim().replace(/^#/, '').toLowerCase().slice(0, 24)).filter(Boolean))].slice(0, 5);
      return f;
    };
    const keep = () => { localStorage[key] = JSON.stringify(Object.fromEntries(Object.keys(blank).map((n) => [n, form.elements[n].value]))); };
    const forget = () => localStorage.removeItem(key);
    form.addEventListener('input', keep);
    if (kept) $('#discard').onclick = () => { forget(); ui.render(); };
    $('.tools', form).addEventListener('click', (e) => {
      const mark = e.target.closest('[data-mark]')?.dataset.mark;
      if (!mark) return;
      const { selectionStart: s, selectionEnd: end, value } = area;
      const text = value.slice(s, end);
      const start = s === 0 || value[s - 1] === '\n' ? '' : '\n';
      const each = (p) => start + (text || ' ').split('\n').map((l) => p + l.trimStart()).join('\n');
      const made = {
        bold: () => `**${text || tr('Bold')}**`, heading: () => each('## '), list: () => each('- '), quote: () => each('> '),
        code: () => (text.includes('\n') || !text ? `${start}\`\`\`\n${text}\n\`\`\`\n` : `\`${text}\``),
        link: () => `[${text || tr('Link')}](https://)`, image: () => `![${text}](https://)`,
      }[mark]();
      area.focus();
      area.setRangeText(made, s, end, 'end');
      keep();
    });
    $('#preview-toggle').onclick = (e) => {
      const on = $('#preview').hidden;
      if (on) $('#preview').innerHTML = markdown(area.value) || `<p class="quiet">…</p>`;
      $('#preview').hidden = !on;
      $('#body-label').hidden = on;
      e.target.setAttribute('aria-pressed', on);
    };
    if (!id) {
      $('#save-draft').onclick = async (e) => {
        e.target.disabled = true;
        try {
          const newId = await store.saveDraft(draftId, fields());
          forget();
          ui.toast(tr('Draft saved'));
          if (!draftId && stillHere()) location.hash = `#/write?draft=${newId}`;
        } catch (err) { $('.error', form).textContent = err.friendly || problem(err); }
        e.target.disabled = false;
      };
    }
    if (draftId) $('#delete-draft').onclick = () => ui.confirmDialog(tr('Delete this draft?'), tr('It will disappear for every admin.'), tr('Delete draft'), async () => { await store.deleteDraft(draftId); forget(); location.hash = '#/blog'; });
    publish = async () => {
      const f = fields();
      if (f.title.length < 3 || !f.body) throw ui.friendly(tr('Write a title and some text first.'));
      let to = id;
      try { if (id) await store.updateArticle(id, f); else to = await store.publishArticle(draftId, f); } catch (e) { throw ui.friendly(problem(e)); }
      forget();
      ui.toast(id ? tr('Saved') : tr('Published'));
      location.hash = `#/blog/${to}`;
    };
    return true;
  }
  let publish = null;
  let comment = null;

  return {
    list, article, write,
    submit: () => publish(),
    comment: (body) => comment(body),
    removeComment: (id, cid) => ui.confirmDialog(tr('Delete this comment?'), tr('It will disappear for everyone.'), tr('Delete comment'), () => store.deleteArticleComment(id, cid)),
    remove: (id) => ui.confirmDialog(tr('Delete this article?'), tr('It will disappear for everyone.'), tr('Delete article'), async () => { await store.deleteArticle(id); location.hash = '#/blog'; }),
  };
}
