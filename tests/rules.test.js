import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds as ok, assertFails as no } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, deleteDoc, getDoc, getDocs, collection, writeBatch, serverTimestamp, increment, arrayUnion, arrayRemove, setLogLevel } from 'firebase/firestore';

setLogLevel('silent');
let env;
const db = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
const post = (uid, name, over = {}) => ({
  uid, name, type: 'question', topic: 'python', title: 'How do loops work', body: '', link: '',
  createdAt: serverTimestamp(), feeds: { python: serverTimestamp(), question: serverTimestamp() },
  helpful: [], commentCount: 0, lastComment: '', answerId: '', ...over,
});
const comment = (d, uid, name, id, { count = 1, bump = true, extra = {} } = {}) => {
  const b = writeBatch(d);
  b.set(doc(d, 'posts/p/comments', id), { uid, name, body: 'hi', createdAt: serverTimestamp(), ...extra });
  if (bump) b.update(doc(d, 'posts/p'), { commentCount: increment(count), lastComment: id });
  return b.commit();
};
const uncomment = (d, id, extra = {}) => {
  const b = writeBatch(d);
  b.delete(doc(d, 'posts/p/comments', id));
  b.update(doc(d, 'posts/p'), { commentCount: increment(-1), lastComment: id, ...extra });
  return b.commit();
};

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-circle', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8181 } });
});
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const d = c.firestore();
    for (const [id, name] of [['ann', 'Ann'], ['bob', 'Bob'], ['bad', 'Bad'], ['boss', 'Boss']]) await setDoc(doc(d, 'users', id), { name, bio: '' });
    await setDoc(doc(d, 'admins/boss'), {});
    await setDoc(doc(d, 'bans/bad'), { name: 'Bad' });
  });
  await ok(setDoc(doc(db('ann'), 'posts/p'), post('ann', 'Ann')));
});

test('who can post', async () => {
  await no(setDoc(doc(db(), 'posts/x'), post('ann', 'Ann')));
  await no(setDoc(doc(db('bad'), 'posts/x'), post('bad', 'Bad')));
  await no(setDoc(doc(db('new'), 'posts/x'), post('new', 'New')));
  await no(setDoc(doc(db('bob'), 'posts/x'), post('ann', 'Ann')));
  await no(setDoc(doc(db('bob'), 'posts/x'), post('bob', 'Ann')));
});
test('post contents are checked', async () => {
  for (const bad of [{ title: 'x' }, { type: 'advert' }, { link: 'javascript:alert(1)' }, { helpful: ['bob'] }, { commentCount: 9 }, { extra: 1 }, { body: 'x'.repeat(5001) }, { createdAt: new Date(2099, 1) }, { feeds: { python: new Date(2099, 1), question: serverTimestamp() } }]) {
    await no(setDoc(doc(db('bob'), 'posts/x'), post('bob', 'Bob', bad)));
  }
});
test('helpful marks', async () => {
  const p = doc(db('bob'), 'posts/p');
  await no(updateDoc(p, { helpful: arrayUnion('ann') }));
  await ok(updateDoc(p, { helpful: arrayUnion('bob') }));
  await no(updateDoc(p, { helpful: ['bob', 'bob'] }));
  await no(updateDoc(doc(db('ann'), 'posts/p'), { helpful: arrayRemove('bob') }));
  await ok(updateDoc(p, { helpful: arrayRemove('bob') }));
  await no(updateDoc(doc(db('bad'), 'posts/p'), { helpful: arrayUnion('bad') }));
});
test('comments and count move together', async () => {
  await ok(comment(db('bob'), 'bob', 'Bob', 'c1'));
  await no(comment(db('bob'), 'bob', 'Bob', 'c2', { bump: false }));
  await no(comment(db('bob'), 'bob', 'Bob', 'c2', { count: 5 }));
  await no(comment(db('bob'), 'bob', 'Ann', 'c2'));
  await no(comment(db('bad'), 'bad', 'Bad', 'c2'));
  await no(updateDoc(doc(db('bob'), 'posts/p'), { commentCount: 50 }));
  await no(updateDoc(doc(db('bob'), 'posts/p'), { commentCount: increment(-1), lastComment: 'c1' }));
  await no(uncomment(db('ann'), 'c1'));
  await ok(uncomment(db('bob'), 'c1'));
});
test('only the asker marks an answer, and deleting it clears it', async () => {
  await comment(db('bob'), 'bob', 'Bob', 'c1');
  await no(updateDoc(doc(db('bob'), 'posts/p'), { answerId: 'c1' }));
  await no(updateDoc(doc(db('ann'), 'posts/p'), { answerId: 'nope' }));
  await ok(updateDoc(doc(db('ann'), 'posts/p'), { answerId: 'c1' }));
  await no(uncomment(db('bob'), 'c1'));
  await ok(uncomment(db('bob'), 'c1', { answerId: '' }));
});
test('editing and deleting posts', async () => {
  await no(updateDoc(doc(db('ann'), 'posts/p'), { title: 'Changed title' }));
  await no(deleteDoc(doc(db('bob'), 'posts/p')));
  await ok(deleteDoc(doc(db('boss'), 'posts/p')));
});
test('moderator powers stay with moderators', async () => {
  await no(setDoc(doc(db('ann'), 'admins/ann'), {}));
  await no(setDoc(doc(db('boss'), 'admins/ann'), {}));
  await no(setDoc(doc(db('ann'), 'bans/bob'), { name: 'Bob' }));
  await no(deleteDoc(doc(db('bad'), 'bans/bad')));
  await ok(setDoc(doc(db('boss'), 'bans/bob'), { name: 'Bob' }));
  await ok(setDoc(doc(db('ann'), 'reports/r'), { uid: 'ann', postId: 'p', commentId: '', reason: 'Spam', createdAt: serverTimestamp() }));
  await no(getDocs(collection(db('ann'), 'reports')));
  await ok(getDocs(collection(db('boss'), 'reports')));
});
test('notifications', async () => {
  const send = (from, name, to, over = {}, id) => {
    const n = { kind: 'reply', postId: 'p', commentId: 'c1', proof: '', title: 'How do loops work', fromUid: from, fromName: name, createdAt: serverTimestamp(), seen: false, ...over };
    return setDoc(doc(db(from), 'users', to, 'inbox', id || n.commentId), n);
  };
  await comment(db('bob'), 'bob', 'Bob', 'c1');
  await no(send('boss', 'Boss', 'ann')); // did not write that reply
  await no(send('bob', 'Bob', 'boss')); // not the post's owner
  await no(send('bob', 'Ann', 'ann'));
  await no(send('bob', 'Bob', 'ann', { title: 'Buy my course' }));
  await no(send('bob', 'Bob', 'ann', { commentId: 'nope' }));
  await no(send('bob', 'Bob', 'ann', { extra: 1 }));
  await no(send('bob', 'Bob', 'ann', {}, 'other-id'));
  await ok(send('bob', 'Bob', 'ann'));
  await no(send('bob', 'Bob', 'ann')); // only once
  await ok(comment(db('boss'), 'boss', 'Boss', 'c2'));
  await no(send('boss', 'Boss', 'bob', { kind: 'thread', commentId: 'c2', proof: 'c2' }));
  await ok(send('boss', 'Boss', 'bob', { kind: 'thread', commentId: 'c2', proof: 'c1' }));
  const answer = { kind: 'answer', commentId: 'c1' };
  await no(send('ann', 'Ann', 'bob', answer, 'answer-c1')); // not marked yet
  await ok(updateDoc(doc(db('ann'), 'posts/p'), { answerId: 'c1' }));
  await ok(send('ann', 'Ann', 'bob', answer, 'answer-c1'));
  await no(getDocs(collection(db('bob'), 'users/ann/inbox')));
  await ok(getDocs(collection(db('ann'), 'users/ann/inbox')));
  await no(updateDoc(doc(db('ann'), 'users/ann/inbox/c1'), { title: 'x' }));
  await no(updateDoc(doc(db('bob'), 'users/ann/inbox/c1'), { seen: true }));
  await ok(updateDoc(doc(db('ann'), 'users/ann/inbox/c1'), { seen: true }));
});
test('profiles', async () => {
  await ok(setDoc(doc(db('new'), 'users/new'), { name: 'Newbie', bio: '' }));
  await no(setDoc(doc(db('new'), 'users/ann'), { name: 'Hacked', bio: '' }));
  await no(setDoc(doc(db('new'), 'users/new'), { name: 'Newbie', bio: '', admin: true }));
  await ok(getDoc(doc(db(), 'users/ann')));
});
test('votes go one way, and only for yourself', async () => {
  await ok(comment(db('bob'), 'bob', 'Bob', 'c1'));
  await ok(comment(db('bob'), 'bob', 'Bob', 'c2', { extra: { parent: 'c1' } }));
  await no(comment(db('bob'), 'bob', 'Bob', 'c3', { extra: { parent: 5 } }));
  await no(comment(db('bob'), 'bob', 'Bob', 'c3', { extra: { helpful: ['bob', 'x'] } }));
  for (const path of ['posts/p', 'posts/p/comments/c1']) {
    const x = doc(db('bob'), path);
    await no(updateDoc(x, { down: arrayUnion('ann') }));
    await ok(updateDoc(x, { helpful: arrayRemove('bob'), down: arrayUnion('bob') }));
    await no(updateDoc(x, { helpful: arrayUnion('bob') })); // both ways at once
    await ok(updateDoc(x, { helpful: arrayUnion('bob'), down: arrayRemove('bob') }));
    await no(updateDoc(doc(db('ann'), path), { helpful: arrayRemove('bob') }));
    await no(updateDoc(doc(db('ann'), path), { down: ['ann', 'boss'] }));
    await no(updateDoc(doc(db('bad'), path), { down: arrayUnion('bad') }));
    await no(updateDoc(doc(db(), path), { down: arrayUnion('x') }));
  }
  await no(updateDoc(doc(db('bob'), 'posts/p/comments/c1'), { body: 'changed' }));
});
test('only admins write the blog', async () => {
  const article = (uid, name, over = {}) => ({ uid, name, title: 'Hello there', summary: '', cover: '', body: 'Text', createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...over });
  const fields = { title: 'New title', summary: '', cover: 'https://example.com/a.png', body: 'x', updatedAt: serverTimestamp() };
  await no(setDoc(doc(db('ann'), 'blog/a'), article('ann', 'Ann')));
  await no(setDoc(doc(db('boss'), 'blog/a'), article('ann', 'Ann')));
  await no(setDoc(doc(db('boss'), 'blog/a'), article('boss', 'Boss', { cover: 'javascript:alert(1)' })));
  await no(setDoc(doc(db('boss'), 'blog/a'), article('boss', 'Boss', { extra: 1 })));
  await ok(setDoc(doc(db('boss'), 'blog/a'), article('boss', 'Boss')));
  await ok(getDoc(doc(db(), 'blog/a')));
  await no(updateDoc(doc(db('ann'), 'blog/a'), fields));
  await no(updateDoc(doc(db('boss'), 'blog/a'), { ...fields, uid: 'ann' }));
  await ok(updateDoc(doc(db('boss'), 'blog/a'), fields));
  await no(deleteDoc(doc(db('ann'), 'blog/a')));
  await ok(deleteDoc(doc(db('boss'), 'blog/a')));
  await no(setDoc(doc(db('ann'), 'drafts/d'), fields));
  await ok(setDoc(doc(db('boss'), 'drafts/d'), fields));
  await no(getDocs(collection(db('ann'), 'drafts')));
  await ok(getDocs(collection(db('boss'), 'drafts')));
});
test('lab progress is private', async () => {
  await ok(setDoc(doc(db('ann'), 'users/ann/lab/progress'), { done: ['hidden-file'] }));
  await no(setDoc(doc(db('ann'), 'users/ann/lab/progress'), { done: ['x'], extra: 1 }));
  await no(setDoc(doc(db('bob'), 'users/ann/lab/progress'), { done: [] }));
  await no(getDoc(doc(db('bob'), 'users/ann/lab/progress')));
  await ok(getDoc(doc(db('ann'), 'users/ann/lab/progress')));
});
test('polls: one choice each, and only your own', async () => {
  const poll = (over = {}) => post('ann', 'Ann', { type: 'poll', feeds: { python: serverTimestamp(), poll: serverTimestamp() }, options: ['One', 'Two'], votes: {}, ...over });
  for (const bad of [{ options: ['One'] }, { options: 'One' }, { options: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] }, { options: ['One', 5] }, { options: ['One', 'x'.repeat(101)] }, { votes: { ann: 0 } }]) await no(setDoc(doc(db('ann'), 'posts/q'), poll(bad)));
  await no(setDoc(doc(db('ann'), 'posts/q'), post('ann', 'Ann', { options: ['One', 'Two'], votes: {} })));
  await ok(setDoc(doc(db('ann'), 'posts/q'), poll()));
  const q = (uid) => doc(db(uid), 'posts/q');
  await ok(updateDoc(q('bob'), { 'votes.bob': 1 }));
  await ok(updateDoc(q('bob'), { 'votes.bob': 0 }));
  await no(updateDoc(q('bob'), { 'votes.bob': 2 }));
  await no(updateDoc(q('bob'), { 'votes.bob': -1 }));
  await no(updateDoc(q('bob'), { 'votes.bob': 'x' }));
  await no(updateDoc(q('ann'), { 'votes.bob': 1 }));
  await no(updateDoc(q('ann'), { votes: {} }));
  await no(updateDoc(q('ann'), { options: ['Two', 'One'] }));
  await no(updateDoc(q('bad'), { 'votes.bad': 1 }));
  await no(updateDoc(q(), { 'votes.x': 1 }));
  await ok(updateDoc(q('ann'), { helpful: arrayUnion('ann') }));
});
test('blog likes, comments, tags and series', async () => {
  const article = (over = {}) => ({ uid: 'boss', name: 'Boss', title: 'Hello there', summary: '', cover: '', body: 'x'.repeat(40), createdAt: serverTimestamp(), updatedAt: serverTimestamp(), helpful: [], tags: ['nmap'], series: 'Kali', part: 2, ...over });
  for (const bad of [{ helpful: ['boss'] }, { tags: 'nmap' }, { tags: ['a', 'b', 'c', 'd', 'e', 'f'] }, { series: 'x'.repeat(81) }, { part: 0 }, { part: 'one' }]) await no(setDoc(doc(db('boss'), 'blog/a'), article(bad)));
  await ok(setDoc(doc(db('boss'), 'blog/a'), article()));
  await ok(updateDoc(doc(db('bob'), 'blog/a'), { helpful: arrayUnion('bob') }));
  await no(updateDoc(doc(db('ann'), 'blog/a'), { helpful: arrayRemove('bob') }));
  await no(updateDoc(doc(db('ann'), 'blog/a'), { helpful: arrayUnion('ann'), title: 'Hacked it' }));
  await no(updateDoc(doc(db('bad'), 'blog/a'), { helpful: arrayUnion('bad') }));
  await ok(updateDoc(doc(db('boss'), 'blog/a'), { tags: ['kali'], series: '', part: 1, updatedAt: serverTimestamp() }));
  const c = (uid, name, over = {}) => ({ uid, name, body: 'Nice', createdAt: serverTimestamp(), ...over });
  const at = (uid, id = 'c') => doc(db(uid), 'blog/a/comments', id);
  await no(setDoc(at(), c('ann', 'Ann')));
  await no(setDoc(at('bad'), c('bad', 'Bad')));
  await no(setDoc(at('bob'), c('ann', 'Ann')));
  await no(setDoc(at('bob'), c('bob', 'Bob', { body: '' })));
  await no(setDoc(doc(db('bob'), 'blog/none/comments/c'), c('bob', 'Bob')));
  await ok(setDoc(at('bob'), c('bob', 'Bob')));
  await ok(getDoc(at()));
  await no(updateDoc(at('bob'), { body: 'Changed' }));
  await no(deleteDoc(at('ann')));
  await ok(deleteDoc(at('bob')));
  await ok(setDoc(at('bob', 'd'), c('bob', 'Bob')));
  await ok(setDoc(doc(db('ann'), 'reports/r1'), { uid: 'ann', postId: 'a', commentId: 'd', reason: 'Spam', createdAt: serverTimestamp(), where: 'blog' }));
  await no(setDoc(doc(db('ann'), 'reports/r2'), { uid: 'ann', postId: 'a', commentId: 'd', reason: 'Spam', createdAt: serverTimestamp(), where: 'x' }));
  await ok(deleteDoc(at('boss', 'd')));
});
test('progress is private and badges are public', async () => {
  const s = { saved: [{ kind: 'p', id: 'p', title: 'T' }], topics: ['python'], steps: [], days: ['2026-12-29'], paths: {}, best: [], made: [], badges: [] };
  const at = (uid) => doc(db(uid), 'users/ann/state/main');
  await ok(setDoc(at('ann'), s));
  await ok(getDoc(at('ann')));
  await no(getDoc(at('bob')));
  await no(getDoc(at()));
  await no(setDoc(at('bob'), s));
  await no(setDoc(at('ann'), { ...s, extra: 1 }));
  await no(setDoc(at('ann'), { ...s, days: Array(501).fill('x') }));
  const b = (uid) => doc(db(uid), 'users/ann/public/badges');
  await ok(setDoc(b('ann'), { list: ['first-lab'] }));
  await ok(getDoc(b()));
  await no(setDoc(b('bob'), { list: [] }));
  await no(setDoc(b('ann'), { list: ['x'], extra: 1 }));
  await no(setDoc(doc(db('bad'), 'users/bad/public/badges'), { list: [] }));
});
