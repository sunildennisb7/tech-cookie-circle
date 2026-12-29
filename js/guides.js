// Ready-made articles that come with the site (content/blog). They are readable by everyone
// without the database, until an admin publishes them in the blog under their own name.
const PREFIX = 'guide-';
let index = null;
const get = async (path) => {
  const res = await fetch(`content/blog/${path}`);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res;
};
export const isGuide = (id) => id.startsWith(PREFIX);
export async function guides() {
  index ||= get('index.json').then((r) => r.json()).then((list) => list.map((a, i) => ({ ...a, name: 'Tech Cookie', cover: '', helpful: [], guide: true, createdAt: Math.min(Date.now(), new Date(`${a.date}T00:00`).getTime()) - i * 1000 })));
  try { return await index; } catch (e) { index = null; throw e; }
}
export async function guide(id) {
  const a = (await guides()).find((x) => x.id === id);
  if (!a) return null;
  const text = await (await get(`${id.slice(PREFIX.length)}.md`)).text();
  return { ...a, body: text.replace(/^---\n[\s\S]*?\n---\n/, '') };
}
