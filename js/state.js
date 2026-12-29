// Each person's private progress: saved items, followed topics, steps, daily
// challenge days and badges. It is kept in this browser and copied to the account.
import { BADGES } from './badges.js';
import { tr } from './i18n.js';

const KEY = 'tcc-state';
const EMPTY = { saved: [], topics: [], steps: [], days: [], paths: {}, best: [], made: [], badges: [] };
const fill = (d) => Object.fromEntries(Object.entries(EMPTY).map(([k, v]) => [k, d?.[k] ? structuredClone(d[k]) : structuredClone(v)]));
const join = (a, b) => {
  const both = fill(a);
  for (const k of ['topics', 'steps', 'days', 'best', 'made', 'badges']) both[k] = [...new Set([...a[k], ...b[k]])];
  both.saved = [...a.saved, ...b.saved.filter((x) => !a.saved.some((y) => y.id === x.id))];
  both.paths = { ...b.paths, ...a.paths };
  return both;
};

export function createState(ui, labsDone) {
  let kept = null;
  try { kept = JSON.parse(localStorage[KEY]); } catch { /* nothing yet */ }
  let data = fill(kept?.data);
  let owner = '';
  let unsent = !!kept?.unsent;
  let cacheOwner = kept?.owner || '';
  const changed = new Set();
  const keep = () => { try { localStorage[KEY] = JSON.stringify({ owner: cacheOwner, unsent, data }); } catch { /* private window */ } };

  async function send(badgesToo) {
    if (!owner) return;
    const uid = owner;
    const sent = JSON.stringify(data);
    try {
      await ui.store.saveState(data);
      if (badgesToo) await ui.store.saveBadges(data.badges);
      if (owner === uid && sent === JSON.stringify(data)) { unsent = false; keep(); }
    } catch (e) { console.info('Progress stays on this device:', e.code); }
  }
  function check() {
    const fresh = BADGES.filter((b) => !data.badges.includes(b.id) && b.earned(data, labsDone()));
    if (!fresh.length) return false;
    data.badges.push(...fresh.map((b) => b.id));
    ui.toast(tr('New badge: {name}', { name: fresh.map((b) => tr(b.name)).join(', ') }));
    return true;
  }
  function update(fn) {
    fn(data);
    data.days = data.days.sort().slice(-400);
    data.saved = data.saved.slice(0, 200);
    unsent = true;
    const badge = check();
    keep();
    send(badge);
    changed.forEach((f) => f());
  }
  async function follow(uid) {
    if (uid === owner) return;
    const left = owner && !uid;
    owner = uid;
    if (left) { data = fill(); cacheOwner = ''; unsent = false; keep(); changed.forEach((f) => f(true)); return; }
    if (!uid) { if (cacheOwner) { data = fill(); cacheOwner = ''; keep(); } return; }
    if (cacheOwner && cacheOwner !== uid) { data = fill(); unsent = false; }
    // Progress from before joining, or that could not be sent, is added to the account.
    const mine = !cacheOwner || unsent;
    cacheOwner = uid;
    try {
      const remote = fill(await ui.store.getState());
      if (owner !== uid) return;
      const before = JSON.stringify(remote);
      data = mine ? join(data, remote) : remote;
      const badge = check();
      unsent = JSON.stringify(data) !== before;
      keep();
      if (unsent) send(badge || data.badges.length > remote.badges.length);
    } catch (e) { keep(); console.info('Progress stays on this device:', e.code); }
    if (owner === uid) changed.forEach((f) => f(true));
  }
  return {
    get data() { return data; },
    update,
    follow,
    recheck: () => { if (BADGES.some((b) => !data.badges.includes(b.id) && b.earned(data, labsDone()))) update(() => {}); },
    onChange: (f) => changed.add(f),
    isSaved: (id) => data.saved.some((s) => s.id === id),
  };
}
