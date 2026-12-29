import * as fb from '../vendor/firebase.js';

const LIST_MAX = 200;
const millis = (t) => (t && t.toMillis ? t.toMillis() : Date.now());
const read = (snap) => {
  const d = snap.data({ serverTimestamps: 'estimate' });
  return { ...d, id: snap.id, createdAt: millis(d.createdAt) };
};

export function createStore(config, { emulator = false } = {}) {
  const app = fb.initializeApp(config);
  const auth = fb.getAuth(app);
  const db = fb.getFirestore(app);
  if (emulator) {
    fb.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    fb.connectFirestoreEmulator(db, '127.0.0.1', 8181);
  }
  const posts = fb.collection(db, 'posts');
  const postRef = (id) => fb.doc(db, 'posts', id);
  const commentRef = (id, cid) => fb.doc(db, 'posts', id, 'comments', cid);
  let me = null;

  // Best effort: a reply must still go through if its notification cannot be sent.
  const notify = (uid, item) => {
    const id = item.kind === 'answer' ? `answer-${item.commentId}` : item.commentId;
    return fb.setDoc(fb.doc(db, 'users', uid, 'inbox', id), {
      proof: '', ...item, fromUid: me.uid, fromName: me.name, createdAt: fb.serverTimestamp(), seen: false,
    }).catch((e) => console.info('Notification not sent:', e.code));
  };

  return {
    demo: false,

    // Calls back with null (signed out) or { uid, name, bio, isAdmin, isBanned }.
    // name is '' until the person has chosen one.
    onUser(cb, onError) {
      let stop = () => {};
      fb.onAuthStateChanged(auth, (u) => {
        stop();
        stop = () => {};
        if (!u) { me = null; cb(null); return; }
        const parts = {};
        const push = () => {
          if (!('profile' in parts && 'admin' in parts && 'ban' in parts)) return;
          me = {
            uid: u.uid, suggestedName: u.displayName || '',
            name: parts.profile?.name || '', bio: parts.profile?.bio || '',
            isAdmin: parts.admin, isBanned: parts.ban,
          };
          cb(me);
        };
        const watch = (path, key, pick) => fb.onSnapshot(fb.doc(db, path, u.uid), (s) => { parts[key] = pick(s); push(); }, onError);
        const stops = [
          watch('users', 'profile', (s) => s.data() || null),
          watch('admins', 'admin', (s) => s.exists()),
          watch('bans', 'ban', (s) => s.exists()),
        ];
        stop = () => stops.forEach((f) => f());
      });
    },
    signUp: (email, pw) => fb.createUserWithEmailAndPassword(auth, email, pw),
    signIn: (email, pw) => fb.signInWithEmailAndPassword(auth, email, pw),
    signInGoogle: () => fb.signInWithPopup(auth, new fb.GoogleAuthProvider()),
    resetPassword: (email) => fb.sendPasswordResetEmail(auth, email),
    signOut: () => fb.signOut(auth),
    saveProfile: ({ name, bio }) => fb.setDoc(fb.doc(db, 'users', auth.currentUser.uid), { name, bio }),
    async getProfile(uid) {
      const s = await fb.getDoc(fb.doc(db, 'users', uid));
      return s.exists() ? { uid, ...s.data() } : null;
    },
    async teacherIds() {
      return (await fb.getDocs(fb.collection(db, 'admins'))).docs.map((d) => d.id);
    },

    // `feed` is a topic id, a type id, or '' for everything. Each post stores its
    // time under feeds.<topic> and feeds.<type>, so no custom index is needed.
    watchFeed({ feed, max }, cb, onError) {
      const q = fb.query(posts, fb.orderBy(feed ? new fb.FieldPath('feeds', feed) : 'createdAt', 'desc'), fb.limit(max));
      return fb.onSnapshot(q, (s) => cb(s.docs.map(read), s.size === max), onError);
    },
    async userPosts(uid) {
      const s = await fb.getDocs(fb.query(posts, fb.where('uid', '==', uid), fb.limit(LIST_MAX)));
      return s.docs.map(read).sort((a, b) => b.createdAt - a.createdAt);
    },
    watchPost: (id, cb, onError) => fb.onSnapshot(postRef(id), (s) => cb(s.exists() ? read(s) : null), onError),
    watchComments: (id, cb, onError) => fb.onSnapshot(
      fb.query(fb.collection(db, 'posts', id, 'comments'), fb.orderBy('createdAt'), fb.limit(LIST_MAX)),
      (s) => cb(s.docs.map(read)), onError),

    async createPost({ type, topic, title, body, link, options }) {
      const ref = fb.doc(posts);
      const now = fb.serverTimestamp();
      await fb.setDoc(ref, {
        uid: me.uid, name: me.name, type, topic, title, body, link, createdAt: now,
        feeds: { [topic]: now, [type]: now },
        helpful: [], commentCount: 0, lastComment: '', answerId: '',
        ...(options && { options, votes: {} }),
      });
      return ref.id;
    },
    deletePost: (id) => fb.deleteDoc(postRef(id)),
    pick: (id, choice) => fb.updateDoc(postRef(id), new fb.FieldPath('votes', me.uid), choice),
    // dir is 'up', 'down' or '' to take the vote back. cid is '' when voting on the post itself.
    vote({ id, cid, dir, wasDown }) {
      const change = { helpful: dir === 'up' ? fb.arrayUnion(me.uid) : fb.arrayRemove(me.uid) };
      if (dir === 'down') change.down = fb.arrayUnion(me.uid);
      else if (wasDown) change.down = fb.arrayRemove(me.uid);
      return fb.updateDoc(cid ? commentRef(id, cid) : postRef(id), change);
    },
    // `answer` is the chosen comment, or null to remove the mark.
    async setAnswer(post, answer) {
      await fb.updateDoc(postRef(post.id), { answerId: answer?.id || '' });
      if (answer && answer.uid !== me.uid) notify(answer.uid, { kind: 'answer', postId: post.id, commentId: answer.id, title: post.title });
    },
    async addComment(post, comments, body, parent = '') {
      const { id } = post;
      const ref = fb.doc(fb.collection(db, 'posts', id, 'comments'));
      const b = fb.writeBatch(db);
      b.set(ref, { uid: me.uid, name: me.name, body, createdAt: fb.serverTimestamp(), ...(parent && { parent }) });
      b.update(postRef(id), { commentCount: fb.increment(1), lastComment: ref.id });
      await b.commit();
      const item = { postId: id, commentId: ref.id, title: post.title };
      if (post.uid !== me.uid) notify(post.uid, { kind: 'reply', ...item });
      // Also tell the latest 10 other people in the conversation.
      const others = new Map();
      for (const c of [...comments].reverse()) {
        if (c.uid !== me.uid && c.uid !== post.uid && !others.has(c.uid) && others.size < 10) others.set(c.uid, c.id);
      }
      others.forEach((proof, uid) => notify(uid, { kind: 'thread', proof, ...item }));
    },
    async deleteComment(post, cid) {
      const b = fb.writeBatch(db);
      b.delete(commentRef(post.id, cid));
      const change = { commentCount: fb.increment(-1), lastComment: cid };
      if (post.answerId === cid) change.answerId = '';
      b.update(postRef(post.id), change);
      await b.commit();
    },

    watchBlog: (max, cb, onError) => fb.onSnapshot(
      fb.query(fb.collection(db, 'blog'), fb.orderBy('createdAt', 'desc'), fb.limit(max)),
      (s) => cb(s.docs.map(read), s.size === max), onError),
    async getArticle(id) {
      const s = await fb.getDoc(fb.doc(db, 'blog', id));
      return s.exists() ? read(s) : null;
    },
    // Ready-made articles (js/guides.js) keep their id when an admin publishes them.
    async hasGuides() {
      const s = await fb.getDocs(fb.query(fb.collection(db, 'blog'), fb.where(fb.documentId(), '>=', 'guide-'), fb.where(fb.documentId(), '<', 'guide.'), fb.limit(1)));
      return !s.empty;
    },
    async publishGuide(id, fields) {
      const ref = fb.doc(db, 'blog', id);
      if ((await fb.getDoc(ref)).exists()) return;
      const now = fb.serverTimestamp();
      await fb.setDoc(ref, { uid: me.uid, name: me.name, ...fields, helpful: [], createdAt: now, updatedAt: now });
    },
    async listDrafts() {
      const s = await fb.getDocs(fb.query(fb.collection(db, 'drafts'), fb.orderBy('updatedAt', 'desc'), fb.limit(50)));
      return s.docs.map((d) => ({ ...d.data(), id: d.id }));
    },
    async saveDraft(id, fields) {
      const ref = id ? fb.doc(db, 'drafts', id) : fb.doc(fb.collection(db, 'drafts'));
      await fb.setDoc(ref, { ...fields, updatedAt: fb.serverTimestamp() });
      return ref.id;
    },
    deleteDraft: (id) => fb.deleteDoc(fb.doc(db, 'drafts', id)),
    async publishArticle(draftId, fields) {
      const ref = fb.doc(fb.collection(db, 'blog'));
      const now = fb.serverTimestamp();
      const b = fb.writeBatch(db);
      b.set(ref, { uid: me.uid, name: me.name, ...fields, helpful: [], createdAt: now, updatedAt: now });
      if (draftId) b.delete(fb.doc(db, 'drafts', draftId));
      await b.commit();
      return ref.id;
    },
    updateArticle: (id, fields) => fb.updateDoc(fb.doc(db, 'blog', id), { ...fields, updatedAt: fb.serverTimestamp() }),
    deleteArticle: (id) => fb.deleteDoc(fb.doc(db, 'blog', id)),

    // kind is 'tags' or 'series'. Sorted here, so no custom index is needed.
    async articlesWith(kind, value) {
      const s = await fb.getDocs(fb.query(fb.collection(db, 'blog'), fb.where(kind, kind === 'tags' ? 'array-contains' : '==', value), fb.limit(100)));
      return s.docs.map(read).sort((a, b) => b.createdAt - a.createdAt);
    },
    likeArticle: (id, on) => fb.updateDoc(fb.doc(db, 'blog', id), { helpful: on ? fb.arrayUnion(me.uid) : fb.arrayRemove(me.uid) }),
    watchArticleComments: (id, cb, onError) => fb.onSnapshot(
      fb.query(fb.collection(db, 'blog', id, 'comments'), fb.orderBy('createdAt'), fb.limit(LIST_MAX)),
      (s) => cb(s.docs.map(read)), onError),
    addArticleComment: (id, body) => fb.setDoc(fb.doc(fb.collection(db, 'blog', id, 'comments')), { uid: me.uid, name: me.name, body, createdAt: fb.serverTimestamp() }),
    deleteArticleComment: (id, cid) => fb.deleteDoc(fb.doc(db, 'blog', id, 'comments', cid)),

    getState: async () => (await fb.getDoc(fb.doc(db, 'users', me.uid, 'state', 'main'))).data(),
    saveState: (state) => fb.setDoc(fb.doc(db, 'users', me.uid, 'state', 'main'), state),
    getBadges: async (uid) => (await fb.getDoc(fb.doc(db, 'users', uid, 'public', 'badges'))).data()?.list || [],
    saveBadges: (list) => fb.setDoc(fb.doc(db, 'users', me.uid, 'public', 'badges'), { list }),

    async getLabDone() {
      const s = await fb.getDoc(fb.doc(db, 'users', me.uid, 'lab', 'progress'));
      return s.data()?.done || [];
    },
    saveLabDone: (done) => fb.setDoc(fb.doc(db, 'users', me.uid, 'lab', 'progress'), { done }),

    watchInbox: (cb, onError) => fb.onSnapshot(
      fb.query(fb.collection(db, 'users', me.uid, 'inbox'), fb.orderBy('createdAt', 'desc'), fb.limit(30)),
      (s) => cb(s.docs.map(read)), onError),
    async markSeen(ids) {
      const b = fb.writeBatch(db);
      ids.forEach((id) => b.update(fb.doc(db, 'users', me.uid, 'inbox', id), { seen: true }));
      await b.commit();
    },

    report: ({ postId, commentId = '', reason, where = '' }) => fb.setDoc(fb.doc(fb.collection(db, 'reports')), {
      uid: me.uid, postId, commentId, reason, createdAt: fb.serverTimestamp(), ...(where && { where }),
    }),
    // Each report comes back with the reported text, or target: null if it is gone.
    async listReports() {
      const s = await fb.getDocs(fb.query(fb.collection(db, 'reports'), fb.orderBy('createdAt', 'desc'), fb.limit(50)));
      return Promise.all(s.docs.map(read).map(async (r) => {
        const t = await fb.getDoc(r.where === 'blog' ? fb.doc(db, 'blog', r.postId, 'comments', r.commentId) : r.commentId ? commentRef(r.postId, r.commentId) : postRef(r.postId));
        return { ...r, target: t.exists() ? read(t) : null };
      }));
    },
    closeReport: (id) => fb.deleteDoc(fb.doc(db, 'reports', id)),
    async listBans() {
      const s = await fb.getDocs(fb.collection(db, 'bans'));
      return s.docs.map((d) => ({ uid: d.id, name: d.data().name }));
    },
    setBan: (uid, name, on) => (on ? fb.setDoc(fb.doc(db, 'bans', uid), { name }) : fb.deleteDoc(fb.doc(db, 'bans', uid))),
  };
}
