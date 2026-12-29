// A tiny database for the login exercise. It really evaluates the WHERE part of the
// query, so any working injection succeeds, not just one expected answer.
const USERS = [
  { name: 'admin', password: 'v9#Lq2!xRw8' },
  { name: 'meena', password: 'k4$Tz7@pNm1' },
];
export const loginQuery = (name, password) => `SELECT * FROM users WHERE name = '${name}' AND password = '${password}'`;

function tokens(sql) {
  const out = [];
  let s = sql;
  while ((s = s.trimStart())) {
    if (s.startsWith('--') || s.startsWith('#') || s.startsWith(';')) break;
    const m = s.match(/^'((?:[^']|'')*)'|^(\d+)|^([a-z_]\w*)|^(<>|!=|<=|>=|[=<>()])/i);
    if (!m) throw new Error(`near "${s.slice(0, 12)}"`);
    if (m[1] !== undefined) out.push({ value: m[1].replace(/''/g, "'") });
    else if (m[2]) out.push({ value: Number(m[2]) });
    else if (m[3]) out.push(/^(and|or|not|true|false|like)$/i.test(m[3]) ? { op: m[3].toLowerCase() } : { column: m[3].toLowerCase() });
    else out.push({ op: m[4] });
    s = s.slice(m[0].length);
  }
  return out;
}

export function query(sql) {
  const list = tokens(sql.replace(/^.*? WHERE /, ''));
  let i = 0;
  const next = (op) => list[i]?.op === op && (i += 1);
  const operand = () => {
    const t = list[i];
    i += 1;
    if (!t) throw new Error('at the end of the query');
    if (t.op === 'true') return () => 1;
    if (t.op === 'false') return () => 0;
    if (t.op === '(') {
      const inner = either();
      if (!next(')')) throw new Error('missing )');
      return inner;
    }
    if (t.column) {
      if (!(t.column in USERS[0])) throw new Error(`no such column: ${t.column}`);
      return (row) => row[t.column];
    }
    if ('value' in t) return () => t.value;
    throw new Error(`near "${t.op}"`);
  };
  const compare = () => {
    if (next('not')) { const f = compare(); return (r) => !truth(f(r)); }
    const a = operand();
    for (const [op, test] of [['=', (x, y) => x === y], ['<>', (x, y) => x !== y], ['!=', (x, y) => x !== y], ['<', (x, y) => x < y], ['>', (x, y) => x > y], ['<=', (x, y) => x <= y], ['>=', (x, y) => x >= y],
      ['like', (x, y) => new RegExp(`^${String(y).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.')}$`, 'i').test(x)]]) {
      if (next(op)) { const b = operand(); return (r) => test(a(r), b(r)); }
    }
    return a;
  };
  const truth = (v) => (typeof v === 'string' ? parseFloat(v) > 0 : !!v);
  const both = () => { let f = compare(); while (next('and')) { const a = f; const b = compare(); f = (r) => truth(a(r)) && truth(b(r)); } return f; };
  function either() { let f = both(); while (next('or')) { const a = f; const b = both(); f = (r) => truth(a(r)) || truth(b(r)); } return f; }
  const where = either();
  if (i < list.length) throw new Error(`near "${list[i].value ?? list[i].column ?? list[i].op}"`);
  return USERS.filter((r) => truth(where(r)));
}
