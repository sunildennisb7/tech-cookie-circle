// The blog: a list, an article, and the editor that only admins can open.
import { esc, safeUrl, ago } from './format.js';
import { markdown, minutes } from './markdown.js';
import { MESSAGES } from './messages.js';
import { tr } from './i18n.js';

const PAGE = 12;
const byline = (a) => `<p class="meta"><span>${esc(a.name)}</span> <time>${ago(a.createdAt)}</time> <span>${tr('{n} min read', { n: minutes(a.body) })}</span></p>`;
const cover = (a) => (a.cover ? `<img class="cover" src="${esc(a.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '');

export function createBlog(ui) {
  const { $, main, store, loading, decode, paint, explain } = ui;
  const oldRules = () => tr(MESSAGES['rules-old']);
  const problem = (e) => (e?.code === 'permission-denied' ? oldRules() : explain(e));

  function list() {
    main.innerHTML = `<div class="section-head"><div><h1>${tr('Blog')}</h1><p class="quiet">${tr('Lessons, news and guides from the Tech Cookie team.')}</p></div>
        ${ui.me?.isAdmin ? `<a class="btn primary" href="#/write">${tr('Write an article')}</a>` : ''}</div>
      <div id="drafts"></div>
      <ul class="feed articles enter" id="articles">${loading('li')}</ul>
      <button class="btn wide" id="more" hidden>${tr('Show older articles')}</button>`;
    decode($('h1', main));
    let max = PAGE;
    let stop = () => {};
    const load = () => {
      stop();
      stop = store.watchBlog(max, (items, hasMore) => {
        paint($('#articles'), items.map((a) => `<li class="card article-card">${cover(a)}<div>
          <h2><a href="#/blog/${esc(a.id)}">${esc(a.title)}</a></h2>
          ${a.summary ? `<p class="excerpt">${esc(a.summary)}</p>` : ''}${byline(a)}</div></li>`).join('')
          || `<li class="empty">${tr('No articles yet.')}</li>`);
        $('#more').hidden = !hasMore;
      }, (e) => { $('#articles').innerHTML = `<li class="empty">${esc(problem(e))}</li>`; });
    };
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
    try { a = await store.getArticle(id); } catch (e) {
      if (stillHere()) main.innerHTML = `<p class="empty">${esc(problem(e))}</p>`;
      return;
    }
    if (!stillHere()) return;
    if (!a) { main.innerHTML = `<p class="empty">${tr('This article does not exist or was deleted.')} <a href="#/blog">${tr('Back to the blog')}</a></p>`; return; }
    main.innerHTML = `<article class="article"><p><a href="#/blog">${tr('Back to the blog')}</a></p>
      <h1>${esc(a.title)}</h1>${byline(a)}${cover(a)}<div class="text prose">${markdown(a.body)}</div>
      <div class="row"><button class="btn" data-act="share">${tr('Copy link')}</button>
      ${ui.me?.isAdmin ? `<a class="btn" href="#/write/${esc(a.id)}">${tr('Edit')}</a><button class="link" data-act="delete-article" data-id="${esc(a.id)}">${tr('Delete')}</button>` : ''}</div></article>`;
    ui.setTitle(a.title);
    decode($('h1', main));
  }

  // What is being typed is kept in this browser, so a refresh never loses it.
  async function write(id, draftId, stillHere) {
    if (!ui.me?.isAdmin) { main.innerHTML = `<p class="empty">${tr('Only admins can write articles.')}</p>`; return false; }
    main.innerHTML = loading('p');
    const key = `tcc-write-${id || draftId || 'new'}`;
    const blank = { title: '', summary: '', cover: '', body: '' };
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
    const a = { ...blank, ...(kept || saved) };
    const tool = (act, name, label) => `<button type="button" data-mark="${act}" aria-label="${name}" title="${name}">${label}</button>`;
    main.innerHTML = `<h1>${id ? tr('Edit article') : tr('Write an article')}</h1>
      ${kept ? `<div class="alerts"><p>${tr('Your unsaved changes were restored.')}</p><button class="btn" type="button" id="discard">${tr('Discard them')}</button></div>` : ''}
      <form data-form="article" class="editor">
        <label>${tr('Title')}<input name="title" required minlength="3" maxlength="140" value="${esc(a.title)}"></label>
        <label>${tr('Short summary')}<textarea name="summary" rows="2" maxlength="300">${esc(a.summary)}</textarea></label>
        <label>${tr('Cover image link (optional)')}<input type="url" name="cover" maxlength="500" placeholder="https://" value="${esc(a.cover)}"></label>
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
      const f = Object.fromEntries(['title', 'summary', 'cover', 'body'].map((n) => [n, form.elements[n].value.trim()]));
      if (f.cover && !safeUrl(f.cover).startsWith('https:')) throw ui.friendly(tr('The image link must start with https://'));
      f.cover = f.cover && safeUrl(f.cover);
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

  return {
    list, article, write,
    submit: () => publish(),
    remove: (id) => ui.confirmDialog(tr('Delete this article?'), tr('It will disappear for everyone.'), tr('Delete article'), async () => { await store.deleteArticle(id); location.hash = '#/blog'; }),
  };
}
