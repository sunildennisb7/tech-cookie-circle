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
