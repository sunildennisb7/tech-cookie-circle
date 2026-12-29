// The Learn section: the daily challenge, learning paths, quizzes and certificates.
import { PATHS } from './paths.js';
import { QUESTIONS } from './questions.js';
import { LESSONS } from './lessons.js';
import { LABS } from './labs.js';
import { dayKey, dayNumber, streak } from './streak.js';
import { esc } from './format.js';
import { tr, dateLocale } from './i18n.js';
import { burst } from './motion.js';

const code = (text) => text.split('`').map((t, i) => (i % 2 ? `<code>${esc(t)}</code>` : esc(t))).join('');
const say = (text) => code(tr(text));
const stepKey = (path, i) => `${path.id}/${i}`;
const todaysQuestion = () => QUESTIONS[(dayNumber() * 7) % QUESTIONS.length];

export function createLearn(ui) {
  const { $, main, state, lab } = ui;

  // One question. Wrong choices are crossed out, and the right one explains itself.
  function ask(box, q, onRight) {
    const order = q.options.map((text, i) => ({ text, right: i === 0, at: (i * 5 + dayNumber() + q.id.length * 3 + Number(q.id.slice(1))) % 7 })).sort((a, b) => a.at - b.at);
    box.innerHTML = `<p class="ask">${say(q.q)}</p><div class="choices">${order.map((o, i) => `<button type="button" class="choice" data-i="${i}">${say(o.text)}</button>`).join('')}</div><p class="why" role="status"></p>`;
    box.addEventListener('click', (e) => {
      const b = e.target.closest('.choice');
      if (!b || b.disabled) return;
      b.disabled = true;
      const { right } = order[b.dataset.i];
      b.classList.add(right ? 'right' : 'wrong');
      $('.why', box).innerHTML = right ? say(q.why) : tr('Not that one. Try again.');
      if (!right) return;
      box.querySelectorAll('.choice').forEach((x) => { x.disabled = true; });
      burst(b, 26);
      onRight();
    });
  }

  const doneToday = () => state.data.days.includes(dayKey());
  const week = () => {
    const have = new Set(state.data.days);
    return `<span class="pips" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return `<i${have.has(dayKey(d)) ? ' class="on"' : ''}></i>`; }).join('')}</span>`;
  };
  const streakText = () => { const n = streak(state.data.days); return n ? tr(n === 1 ? 'Streak: {n} day' : 'Streak: {n} days', { n }) : tr('Start your streak today'); };
  // The small reminder above the community feed.
  const strip = () => `<a class="strip" href="#/learn"><strong>${doneToday() ? tr('Daily challenge done') : tr('Today’s challenge is ready')}</strong><span>${streakText()}</span>${week()}</a>`;

  const isDone = (path, i) => (path.steps[i].kind === 'lab' ? lab.done().has(path.steps[i].id) : state.data.steps.includes(stepKey(path, i)));
  const progress = (path) => path.steps.filter((_, i) => isDone(path, i)).length;
  const finishIfDone = (path) => {
    if (progress(path) < path.steps.length || state.data.paths[path.id]) return;
    state.update((d) => { d.paths[path.id] = dayKey(); });
  };
  const bar = (path) => `<span class="bar" role="img" aria-label="${tr('{n} of {total} steps', { n: progress(path), total: path.steps.length })}"><i style="width:${(progress(path) / path.steps.length) * 100}%"></i></span>`;

  function home() {
    main.innerHTML = `<div class="section-head"><div><h1>${tr('Learn')}</h1><p class="quiet">${tr('One small challenge a day, and step-by-step paths made from Tech Cookie videos, quizzes and labs.')}</p></div></div>
      <section class="daily"><div class="daily-head"><h2>${tr('Daily challenge')}</h2><div id="streak"></div></div><div id="daily"></div></section>
      <h2 class="paths-title">${tr('Learning paths')}</h2>
      <ul class="paths">${PATHS.map((p) => `<li class="card path-card" style="--c:${p.color}">${ui.cube}<div><h3><a href="#/learn/${p.id}">${tr(p.title)}</a></h3><p class="excerpt">${tr(p.about)}</p>
        <p class="meta"><span>${state.data.paths[p.id] ? tr('Path finished') : tr('{n} of {total} steps', { n: progress(p), total: p.steps.length })}</span></p>${bar(p)}</div></li>`).join('')}</ul>`;
    ui.decode($('h1', main));
    const showStreak = () => { $('#streak').innerHTML = `<strong>${streakText()}</strong>${week()}<small>${tr('You can miss one day each week.')}</small>`; };
    showStreak();
    const q = todaysQuestion();
    if (doneToday()) $('#daily').innerHTML = `<p class="ask">${say(q.q)}</p><p class="solved">${say(q.options[0])}</p><p>${say(q.why)}</p><p class="quiet">${tr('Done for today. A new challenge comes tomorrow.')}</p>`;
    else {
      ask($('#daily'), q, () => {
        state.update((d) => { if (!d.days.includes(dayKey())) d.days.push(dayKey()); });
        showStreak();
        $('#daily').insertAdjacentHTML('beforeend', `<p class="quiet">${tr('Done for today. A new challenge comes tomorrow.')}${ui.me?.name ? '' : ` <button class="link" data-act="join">${tr('Join to keep your progress on all your devices.')}</button>`}</p>`);
      });
    }
  }

  const KIND = { video: 'Video', lab: 'Lab', quiz: 'Quiz', read: 'Lesson' };
  const stepTitle = (s) => (s.kind === 'video' ? tr(s.title) : s.kind === 'lab' ? tr(LABS.find((l) => l.id === s.id).title) : s.kind === 'read' ? LESSONS[s.id].name : tr('Check what you learned'));
  function path(id, wanted) {
    const p = PATHS.find((x) => x.id === id);
    const first = p.steps.findIndex((_, i) => !isDone(p, i));
    const now = p.steps[wanted - 1] ? wanted - 1 : first; // -1 when everything is done
    const go = (i) => `#/learn/${p.id}?step=${i + 1}`;
    finishIfDone(p);
    main.innerHTML = `<div class="path" style="--c:${p.color}"><p><a href="#/learn">${tr('Back to all paths')}</a></p><h1>${tr(p.title)}</h1><p class="quiet">${tr(p.about)}</p>${bar(p)}
      <div class="path-body"><ol class="steps">${p.steps.map((s, i) => `<li${isDone(p, i) ? ' class="done"' : ''}><a href="${go(i)}"${i === now ? ' aria-current="step"' : ''}><small>${tr(KIND[s.kind])}</small>${stepTitle(s)}</a></li>`).join('')}</ol>
      <section class="step" id="step"></section></div></div>`;
    ui.setTitle(tr(p.title));
    const box = $('#step');
    const nextButton = () => {
      const after = p.steps.findIndex((_, i) => i > now && !isDone(p, i));
      const left = after >= 0 ? after : p.steps.findIndex((_, i) => !isDone(p, i));
      return left >= 0 ? `<a class="btn primary" href="${go(left)}">${tr('Next step')}</a>` : `<a class="btn primary" href="#/learn/${p.id}?step=0">${tr('Get your certificate')}</a>`;
    };
    if (now < 0 || (first < 0 && wanted === 0)) { finished(box, p); return; }
    const s = p.steps[now];
    const complete = () => {
      if (!isDone(p, now)) state.update((d) => { d.steps.push(stepKey(p, now)); });
      finishIfDone(p);
      $(`.steps li:nth-child(${now + 1})`, main).classList.add('done');
      $('.bar', main).outerHTML = bar(p);
    };
    box.innerHTML = `<p class="kind">${tr(KIND[s.kind])}</p><h2>${stepTitle(s)}</h2><div id="step-body"></div><div class="row" id="step-next">${isDone(p, now) ? nextButton() : ''}</div>`;
    const body = $('#step-body');
    if (s.kind === 'video') {
      body.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${s.id}" title="${tr('Video')}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen"></iframe>
        <p><a href="https://www.youtube.com/watch?v=${s.id}" target="_blank" rel="noopener">${tr('Open on YouTube')}</a></p>${isDone(p, now) ? '' : `<button type="button" class="btn primary" id="watched">${tr('I have watched this')}</button>`}`;
      if ($('#watched')) $('#watched').onclick = (e) => { burst(e.target); complete(); e.target.remove(); $('#step-next').innerHTML = nextButton(); };
    } else if (s.kind === 'lab') {
      const l = LABS.find((x) => x.id === s.id);
      body.innerHTML = `<p>${esc(tr(l.learn))}</p><a class="btn${isDone(p, now) ? '' : ' primary'}" href="#/lab/${l.id}?path=${p.id}">${isDone(p, now) ? tr('Open the lab again') : tr('Open the lab')}</a>`;
    } else if (s.kind === 'read') {
      const le = LESSONS[s.id];
      const block = (label, text, pre) => `<h3 class="lesson-h">${tr(label)}</h3>${pre ? `<pre class="raw"><code>${esc(text)}</code></pre>` : `<p>${esc(text)}</p>`}`;
      body.innerHTML = `<div class="lesson"><p class="lead">${esc(le.tagline)}</p>
        ${block('Why it matters', le.why)}
        ${block('Main compiler', le.compiler)}
        ${block('Install it', le.install, true)}
        ${block('A first program', le.hello, true)}
        ${block('Compile and run', le.run, true)}</div>
        ${isDone(p, now) ? '' : `<button type="button" class="btn primary" id="read-done">${tr('I have read this')}</button>`}`;
      if ($('#read-done')) $('#read-done').onclick = (e) => { burst(e.target); complete(); e.target.remove(); $('#step-next').innerHTML = nextButton(); };
    } else {
      const list = QUESTIONS.filter((q) => q.quiz === s.id);
      let right = 0;
      for (const q of list) {
        const one = document.createElement('div');
        one.className = 'question';
        body.append(one);
        ask(one, q, () => { right += 1; if (right === list.length) { complete(); $('#step-next').innerHTML = nextButton(); } });
      }
    }
  }

  function finished(box, p) {
    box.innerHTML = `<h2>${tr('Path finished')}</h2><p>${tr('You completed every step. Well done!')}</p>
      ${ui.me?.name ? `<img class="certificate" id="certificate" alt="${tr('Certificate of completion')}"><div class="row"><a class="btn primary" id="cert-save" download="tech-cookie-${p.id}.png">${tr('Download certificate')}</a><button type="button" class="btn" id="cert-share" hidden>${tr('Share')}</button></div>
        <p class="quiet">${tr('Learning certificate from a community. It is not an official qualification.')}</p>`
      : `<button class="btn primary" data-act="join">${tr('Join to put your name on a certificate')}</button>`}`;
    if (!ui.me?.name) return;
    certify(p).catch((e) => { box.insertAdjacentHTML('beforeend', `<p class="error">${esc(ui.explain(e))}</p>`); });
  }
  let shown = '';
  async function certify(p) {
    const { certificate } = await import('./certificate.js');
    const blob = await certificate({ name: ui.me.name, path: p, date: state.data.paths[p.id] || dayKey() });
    const img = $('#certificate');
    if (!img) return;
    if (shown) URL.revokeObjectURL(shown);
    shown = URL.createObjectURL(blob);
    img.src = shown;
    $('#cert-save').href = shown;
    const file = new File([blob], `tech-cookie-${p.id}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      $('#cert-share').hidden = false;
      $('#cert-share').onclick = () => navigator.share({ files: [file], title: 'Tech Cookie Circle' }).catch(() => {});
    }
  }

  return {
    home, path, strip,
    has: (id) => PATHS.some((p) => p.id === id),
    title: (id) => tr(PATHS.find((p) => p.id === id).title),
    // Finished paths, for the profile page.
    finished: () => PATHS.filter((p) => state.data.paths[p.id]).map((p) => `<li><a href="#/learn/${p.id}?step=0">${tr(p.title)}</a> <span class="quiet">${new Date(`${state.data.paths[p.id]}T12:00`).toLocaleDateString(dateLocale())}</span></li>`).join(''),
    settle: () => PATHS.forEach(finishIfDone),
  };
}
