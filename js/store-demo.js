// Demo mode: the same functions as store-firebase.js, kept in this browser only.
const KEY = 'tcc-demo-v1';
const HOUR = 3600e3;

function seed() {
  const now = Date.now();
  const post = (id, name, type, topic, hours, title, body, extra = {}) => ({
    id, uid: 'sample-' + name, name: name + ' (sample)', type, topic, title, body, link: '',
    createdAt: now - hours * HOUR, helpful: [], answerId: '', comments: [], ...extra,
  });
  const comment = (id, name, hours, body) => ({ id, uid: 'sample-' + name, name: name + ' (sample)', body, createdAt: now - hours * HOUR });
  return {
    me: null, reports: [], bans: [],
    posts: [
      post('s1', 'Ravi', 'question', 'kali-linux', 2, 'Permission denied when I run my script in Kali',
        'I wrote a small script but it will not start:\n```\n$ ./scan.sh\nbash: ./scan.sh: Permission denied\n```\nWhat am I missing?', {
          helpful: ['a', 'b', 'c'], answerId: 'c1',
          comments: [
            comment('c1', 'Meena', 1.5, 'The file is not marked as executable yet. Run `chmod +x scan.sh` once, then try `./scan.sh` again.'),
            comment('c2', 'Ravi', 1.2, 'That worked, thank you!'),
          ],
        }),
      post('s2', 'Meena', 'progress', 'python', 6, 'Finished loops and wrote my first number guessing game',
        'Day 9 of learning Python. The part that finally made sense was `while True` with a `break`.', { helpful: ['a', 'b', 'c', 'd', 'e'] }),
      post('s3', 'Kiran', 'question', 'ethical-hacking', 20, 'Where can I practise legally as a beginner?',
        'I have watched a few lessons and want hands-on practice without breaking any law. What do you use?', { helpful: ['a', 'b'] }),
      post('s4', 'Asha', 'resource', 'cyber-safety', 30, 'Three checks before you click a link in a message',
        '1. Read the website name slowly, from right to left.\n2. Ask why it is urgent.\n3. Open the official app instead of the link.', { helpful: ['a', 'b', 'c', 'd'] }),
    ],
  };
}

export function createStore() {
  let data;
  try { data = JSON.parse(localStorage.getItem(KEY)); } catch { data = null; }
  if (!data) data = seed();
  data.inbox ||= [{ id: 'n1', kind: 'thread', postId: 's1', commentId: 'c2', title: 'Permission denied when I run my script in Kali', fromUid: 'sample-Ravi', fromName: 'Ravi (sample)', createdAt: Date.now() - HOUR, seen: false }];
  const watchers = new Set();
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private window: keep in memory */ }
    watchers.forEach((f) => f());
  };
  const watch = (f) => { watchers.add(f); queueMicrotask(() => watchers.has(f) && f()); return () => watchers.delete(f); };
  const newId = () => Math.random().toString(36).slice(2, 12);
  const find = (id) => data.posts.find((p) => p.id === id);
  const view = ({ comments, ...p }) => ({ ...p, commentCount: comments.length });
  const newest = (list) => [...list].sort((a, b) => b.createdAt - a.createdAt).map(view);

  return {
    demo: true,
    onUser: (cb) => { watch(() => cb(data.me && { ...data.me, isAdmin: true, isBanned: false })); },
    async signOut() { data.me = null; save(); },
    async saveProfile({ name, bio }) { data.me = { uid: 'demo-me', name, bio }; save(); },
    async getProfile(uid) {
      if (data.me?.uid === uid) return data.me;
      const p = data.posts.flatMap((x) => [x, ...x.comments]).find((x) => x.uid === uid);
      return p ? { uid, name: p.name, bio: '' } : null;
    },
    async teacherIds() { return []; },

    watchFeed: ({ feed, max }, cb) => watch(() => {
      const all = newest(data.posts.filter((p) => !feed || p.topic === feed || p.type === feed));
      cb(all.slice(0, max), all.length > max);
    }),
    async userPosts(uid) { return newest(data.posts.filter((p) => p.uid === uid)); },
    watchPost: (id, cb) => watch(() => { const p = find(id); cb(p ? view(p) : null); }),
    watchComments: (id, cb) => watch(() => cb([...(find(id)?.comments || [])])),

    async createPost(p) {
      const id = newId();
      data.posts.push({ ...p, id, uid: data.me.uid, name: data.me.name, createdAt: Date.now(), helpful: [], answerId: '', comments: [] });
      save();
      return id;
    },
    async deletePost(id) { data.posts = data.posts.filter((p) => p.id !== id); save(); },
    async setHelpful(id, on) {
      const p = find(id);
      p.helpful = p.helpful.filter((u) => u !== data.me.uid);
      if (on) p.helpful.push(data.me.uid);
      save();
    },
    async setAnswer(post, answer) { find(post.id).answerId = answer?.id || ''; save(); },
    async addComment(post, comments, body) {
      find(post.id).comments.push({ id: newId(), uid: data.me.uid, name: data.me.name, body, createdAt: Date.now() });
      save();
    },
    async deleteComment(post, cid) {
      const p = find(post.id);
      p.comments = p.comments.filter((c) => c.id !== cid);
      if (p.answerId === cid) p.answerId = '';
      save();
    },
    watchInbox: (cb) => watch(() => cb(data.inbox.map((n) => ({ ...n })))),
    async markSeen(ids) { data.inbox.forEach((n) => { if (ids.includes(n.id)) n.seen = true; }); save(); },
    async report({ postId, commentId = '', reason }) {
      data.reports.unshift({ id: newId(), uid: data.me.uid, postId, commentId, reason, createdAt: Date.now() });
      save();
    },
    async listReports() {
      return data.reports.map((r) => {
        const p = find(r.postId);
        return { ...r, target: (r.commentId ? p?.comments.find((c) => c.id === r.commentId) : p) || null };
      });
    },
    async closeReport(id) { data.reports = data.reports.filter((r) => r.id !== id); save(); },
    async listBans() { return data.bans; },
    async setBan(uid, name, on) { data.bans = data.bans.filter((b) => b.uid !== uid); if (on) data.bans.push({ uid, name }); save(); },
  };
}
