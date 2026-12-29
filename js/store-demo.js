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
            { ...comment('c2', 'Ravi', 1.2, 'That worked, thank you!'), parent: 'c1' },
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
  if (!data.posts.some((p) => p.id === 's9')) {
    data.posts.push({
      id: 's9', uid: 'sample-Meena', name: 'Meena (sample)', type: 'poll', topic: 'python', title: 'What should we learn together next?', body: '', link: '',
      createdAt: Date.now() - 9 * HOUR, helpful: ['a'], answerId: '', comments: [], options: ['Nmap', 'Python', 'Web security'], votes: { a: 0, b: 2, c: 2 },
    });
  }
  data.drafts ||= [];
  data.blog ||= [{
    id: 'b1', uid: 'sample-Asha', name: 'Asha (sample)', title: 'Your first week with Kali Linux', summary: 'Five small habits that make the terminal feel like home.', cover: '', tags: ['kali', 'linux'], series: 'Kali diary', part: 1, helpful: ['a', 'b'],
    comments: [{ id: 'bc1', uid: 'sample-Ravi', name: 'Ravi (sample)', body: 'The notes tip helped me a lot.', createdAt: Date.now() - 20 * HOUR }],
    body: 'Kali can feel like a lot on day one. **Start small** and repeat these every day.\n\n## Learn to move around\n\n- `pwd` shows where you are\n- `ls -la` shows what is here\n- `cd` takes you somewhere else\n\n## Write down what you try\n\n> Notes turn a lucky guess into a skill.\n\n```\nmkdir notes\ncd notes\n```',
    createdAt: Date.now() - 50 * HOUR, updatedAt: Date.now() - 50 * HOUR,
  }];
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
      data.posts.push({ ...p, ...(p.options && { votes: {} }), id, uid: data.me.uid, name: data.me.name, createdAt: Date.now(), helpful: [], answerId: '', comments: [] });
      save();
      return id;
    },
    async pick(id, choice) { find(id).votes[data.me.uid] = choice; save(); },
    async deletePost(id) { data.posts = data.posts.filter((p) => p.id !== id); save(); },
    async vote({ id, cid, dir }) {
      const x = cid ? find(id).comments.find((c) => c.id === cid) : find(id);
      for (const [key, name] of [['helpful', 'up'], ['down', 'down']]) {
        x[key] = (x[key] || []).filter((u) => u !== data.me.uid);
        if (dir === name) x[key].push(data.me.uid);
      }
      save();
    },
    async setAnswer(post, answer) { find(post.id).answerId = answer?.id || ''; save(); },
    async addComment(post, comments, body, parent = '') {
      find(post.id).comments.push({ id: newId(), uid: data.me.uid, name: data.me.name, body, parent, createdAt: Date.now() });
      save();
    },
    async deleteComment(post, cid) {
      const p = find(post.id);
      p.comments = p.comments.filter((c) => c.id !== cid);
      if (p.answerId === cid) p.answerId = '';
      save();
    },
    watchBlog: (max, cb) => watch(() => {
      const all = [...data.blog].sort((a, b) => b.createdAt - a.createdAt);
      cb(all.slice(0, max), all.length > max);
    }),
    async getArticle(id) { return data.blog.find((a) => a.id === id) || null; },
    async hasGuides() { return data.blog.some((a) => a.id.startsWith('guide-')); },
    async publishGuide(id, fields) {
      if (data.blog.some((a) => a.id === id)) return;
      data.blog.push({ ...fields, helpful: [], id, uid: data.me.uid, name: data.me.name, createdAt: Date.now(), updatedAt: Date.now() });
      save();
    },
    async listDrafts() { return data.drafts; },
    async saveDraft(id, fields) {
      const draft = { ...fields, id: id || newId() };
      data.drafts = [draft, ...data.drafts.filter((d) => d.id !== id)];
      save();
      return draft.id;
    },
    async deleteDraft(id) { data.drafts = data.drafts.filter((d) => d.id !== id); save(); },
    async publishArticle(draftId, fields) {
      const id = newId();
      data.drafts = data.drafts.filter((d) => d.id !== draftId);
      data.blog.push({ ...fields, helpful: [], id, uid: data.me.uid, name: data.me.name, createdAt: Date.now(), updatedAt: Date.now() });
      save();
      return id;
    },
    async updateArticle(id, fields) { Object.assign(data.blog.find((a) => a.id === id), fields, { updatedAt: Date.now() }); save(); },
    async deleteArticle(id) { data.blog = data.blog.filter((a) => a.id !== id); save(); },
    async articlesWith(kind, value) { return data.blog.filter((a) => (kind === 'tags' ? a.tags?.includes(value) : a.series === value)).sort((a, b) => b.createdAt - a.createdAt); },
    async likeArticle(id, on) {
      const a = data.blog.find((x) => x.id === id);
      a.helpful = [...(a.helpful || []).filter((u) => u !== data.me.uid), ...(on ? [data.me.uid] : [])];
      save();
    },
    watchArticleComments: (id, cb) => watch(() => cb([...(data.blog.find((a) => a.id === id)?.comments || [])])),
    async addArticleComment(id, body) {
      (data.blog.find((a) => a.id === id).comments ||= []).push({ id: newId(), uid: data.me.uid, name: data.me.name, body, createdAt: Date.now() });
      save();
    },
    async deleteArticleComment(id, cid) { const a = data.blog.find((x) => x.id === id); a.comments = a.comments.filter((c) => c.id !== cid); save(); },
    async getState() { return data.state; },
    async saveState(state) { data.state = structuredClone(state); save(); },
    async getBadges(uid) { return uid === data.me?.uid ? data.badges || [] : ['first-post', 'first-lab', 'helper']; },
    async saveBadges(list) { data.badges = [...list]; save(); },
    async getLabDone() { return data.labDone || []; },
    async saveLabDone(done) { data.labDone = done; save(); },
    watchInbox: (cb) => watch(() => cb(data.inbox.map((n) => ({ ...n })))),
    async markSeen(ids) { data.inbox.forEach((n) => { if (ids.includes(n.id)) n.seen = true; }); save(); },
    async report({ postId, commentId = '', reason, where = '' }) {
      data.reports.unshift({ id: newId(), uid: data.me.uid, postId, commentId, reason, where, createdAt: Date.now() });
      save();
    },
    async listReports() {
      return data.reports.map((r) => {
        const p = r.where === 'blog' ? data.blog.find((a) => a.id === r.postId) : find(r.postId);
        return { ...r, target: (r.commentId ? p?.comments?.find((c) => c.id === r.commentId) : p) || null };
      });
    },
    async closeReport(id) { data.reports = data.reports.filter((r) => r.id !== id); save(); },
    async listBans() { return data.bans; },
    async setBan(uid, name, on) { data.bans = data.bans.filter((b) => b.uid !== uid); if (on) data.bans.push({ uid, name }); save(); },
  };
}
