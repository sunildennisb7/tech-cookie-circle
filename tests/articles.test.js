// Checks every ready-made article, and runs the programs in them against the output they show.
// Languages that are not installed are skipped and listed at the end.
import { test } from 'node:test';
import assert from 'node:assert';
import { promisify } from 'node:util';
import { execFile, execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, parse } from './build-articles.js';
import { LABS } from '../js/labs.js';
import { PATHS } from '../js/paths.js';
import { markdown } from '../js/markdown.js';

const run = promisify(execFile);
const SQL = 'import sqlite3,sys\nd=sqlite3.connect(":memory:")\nfor part in open(sys.argv[1]).read().split("--NEXT--"):\n  print("--NEXT--")\n  for s in part.split(";"):\n    if s.strip():\n      for r in d.execute(s): print("|".join(map(str,r)))\n';
const HOW = {
  python: ['a.py', 'python3 a.py'], javascript: ['a.mjs', 'node a.mjs'], bash: ['a.sh', 'bash a.sh'], ruby: ['a.rb', 'ruby a.rb'], php: ['a.php', 'php a.php'],
  typescript: ['a.ts', 'tsc --strict --target es2022 --module es2022 --lib es2022,dom a.ts && node a.js'], java: ['Main.java', 'java Main.java'],
  c: ['a.c', 'gcc -Wall -Wextra -Wno-format-truncation -Werror a.c -o a && ./a'], cpp: ['a.cpp', 'g++ -std=c++20 -Wall -Wextra -Werror a.cpp -o a && ./a'],
  go: ['a.go', 'go run a.go'], rust: ['a.rs', 'rustc -D warnings a.rs -o a 2>/dev/null && ./a'],
};
const has = (c) => { try { execFileSync('sh', ['-c', `command -v ${c}`]); return true; } catch { return false; } };
const files = readdirSync('content/blog').filter((f) => f.endsWith('.md'));

test('articles are complete and the index is up to date', () => {
  assert.equal(readFileSync('content/blog/index.json', 'utf8'), build(), 'run: npm run articles');
  for (const f of files) {
    const a = parse(f);
    assert(a.title.length >= 3 && a.title.length <= 140 && a.summary.length <= 300 && a.tags.length <= 5 && a.series.length <= 80, f);
    assert(!/<h1/.test(markdown(a.body)) && (a.body.match(/^```/gm) || []).length % 2 === 0, f);
    for (const [, page, id] of a.body.matchAll(/tech-cookie-circle\/#\/(\w+)\/([\w-]+)/g)) {
      assert((page === 'lab' ? LABS : PATHS).some((x) => x.id === id), `${f}: ${page}/${id}`);
    }
  }
});

test('programs print what the articles say', async () => {
  const skipped = new Set();
  const jobs = [];
  for (const f of files) {
    const sql = [];
    for (const [, lang, code, shown] of readFileSync(`content/blog/${f}`, 'utf8').matchAll(/^```(\w+)\n([\s\S]*?)^```\n+(?:```output\n([\s\S]*?)^```)?/gm)) {
      if (lang === 'html' || lang === 'output') continue;
      assert(shown !== undefined, `${f}: no output shown for ${lang}`);
      if (lang === 'sql') { sql.push([code, shown]); continue; }
      assert(HOW[lang], `${f}: ${lang}`);
      const tool = HOW[lang][1].split(' ')[0];
      if (has(tool)) jobs.push({ f, lang, code, shown }); else skipped.add(lang);
    }
    if (sql.length) jobs.push({ f, lang: 'sql', code: sql.map((s) => s[0]).join('--NEXT--'), shown: sql.map((s) => `--NEXT--\n${s[1]}`).join('') });
  }
  const bad = [];
  const one = async ({ f, lang, code, shown }) => {
    const cwd = mkdtempSync(join(tmpdir(), 'article-'));
    const [name, command] = HOW[lang] || ['a.sql', 'python3 run.py a.sql'];
    writeFileSync(join(cwd, name), code);
    writeFileSync(join(cwd, 'run.py'), SQL);
    let got;
    try { got = (await run('sh', ['-c', command], { cwd, timeout: 60000 })).stdout; } catch (e) { got = `${e.stdout}${e.stderr}`.slice(0, 500); }
    const clean = (s) => s.replace(/[ \t]+$/gm, '').trimEnd();
    if (clean(got) !== clean(shown)) bad.push(`${f} (${lang})\n--- shown\n${shown}--- got\n${got}`);
  };
  await Promise.all([1, 2, 3, 4].map(async () => { while (jobs.length) await one(jobs.shift()); }));
  assert.deepEqual(bad, [], bad.join('\n'));
  if (skipped.size) console.log('Not installed, so not run:', [...skipped].join(', '));
});
