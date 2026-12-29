// Builds content/blog/index.json from the articles beside it. Run: npm run articles
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { minutes } from '../js/markdown.js';

const DIR = 'content/blog';
// The order of the series on the blog, first at the top.
const ORDER = ['Ethical hacking basics', 'Programming languages', 'SAP for beginners', 'Tinglish lessons', 'Everyday safety', 'Linux skills', 'Tech foundations', 'Programming skills'];
export function parse(file) {
  const [, head, body] = readFileSync(`${DIR}/${file}`, 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const f = Object.fromEntries(head.split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]));
  return { id: `guide-${file.replace('.md', '')}`, title: f.title, summary: f.summary, tags: f.tags.split(','), series: f.series, part: Number(f.part), date: f.date, minutes: minutes(body), body };
}
export function build() {
  const list = readdirSync(DIR).filter((f) => f.endsWith('.md')).map((f) => { const { body, ...a } = parse(f); return a; });
  const at = (a) => (ORDER.includes(a.series) ? ORDER.indexOf(a.series) : 99);
  // One part of each series in turn, so the front page shows every subject.
  list.sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1) || a.part - b.part || at(a) - at(b) || (a.id < b.id ? -1 : 1));
  return `[\n${list.map((a) => JSON.stringify(a)).join(',\n')}\n]\n`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(`${DIR}/index.json`, build());
