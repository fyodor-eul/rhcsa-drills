// Name chips: tap a file or directory name instead of typing it.
// From the task's own words, and from the files that match the word being typed.
const NAMES = (() => {
  const tok = s => String(s || '').match(/"[^"]*"|'[^']*'|\S+/g) || [];
  const unq = x => x.replace(/^["']|["']$/g, '');
  const trim = w => w.replace(/^[(“"'`]+/, '').replace(/[.,;:!?)”"'`]+$/, '');
  const pathy = w => /^(\/|~\/|\.\/)[\w.@+\/-]*[\w\/]$/.test(w) && w.length > 1 || /^[A-Za-z_][\w-]+(\.[A-Za-z0-9]{1,5}){1,2}$/.test(w);
  function fromTask(text, ans) {
    const T = String(text || '').replace(/<[^>]+>/g, ' '), words = new Set(tok(T).map(trim)), out = [];
    const add = x => { if (x && x.length < 60 && !out.includes(x)) out.push(x) };
    for (const line of String(ans || '').split(/\n|&&|\|\||;|\|/)) for (const a of tok(line.trim()).slice(1).map(unq)) {
      if (a[0] === '-' && !a.includes('=')) continue; const v = a[0] === '-' ? a.slice(a.indexOf('=') + 1) : a; if (words.has(v) && !/^\d+$/.test(v)) add(v);
    }
    for (const w of words) if (pathy(w)) add(w);
    return out;
  }
  // The word that ends at the cursor, and whether it is where a command goes.
  const at = (v, p) => { const b = v.slice(0, p), w = b.match(/(?:[^\s|;&<>="']|\\ )*$/)[0], head = b.slice(0, b.length - w.length); return { w, head, first: /(^|[|;&]\s*|\bsudo\s+)$/.test(head) } };
  function files(S, w) {
    if (!S?.look || !w || w[0] === '-' || w.includes('$')) return [];
    const k = w.lastIndexOf('/') + 1, d = w.slice(0, k), b = w.slice(k); let dir;
    try { dir = S.look((d || '.').replace(/^~/, S.env?.HOME || '/root')) } catch { return [] }
    if (dir.node?.k !== 'd') return [];
    return S.kids(dir.abs).filter(x => x.startsWith(b) && (b[0] === '.' || x[0] !== '.')).sort().slice(0, 30).map(x => { const isD = S.look(dir.abs.replace(/\/$/, '') + '/' + x).node?.k === 'd'; return { l: x + (isD ? '/' : ''), r: d + x + (isD ? '/' : ' ') } });
  }
  function list(S, text, ans, v, p) {
    const { w, first } = at(v, p), seen = new Set(tok(v)), out = [], has = new Set();
    const push = c => { const k = c.r.trim().replace(/(.)\/$/, '$1'); if (!has.has(k)) { has.add(k); out.push(c) } };
    for (const n of fromTask(text, ans)) if (!seen.has(n) || n.startsWith(w) && w) if (!w || n.startsWith(w) && n !== w) push({ l: n, r: n + (n.endsWith('/') ? '' : ' ') });
    if (w && !first) for (const c of files(S, w)) push(c);
    return out.slice(0, 30);
  }
  // Puts a chip in: it replaces the word being typed, or goes in at the cursor.
  function put(v, p, c) {
    const { w } = at(v, p); let a = v.slice(0, p - w.length), r = c.r;
    if (!w && a && !/\s$/.test(a)) a += ' ';
    const rest = v.slice(p); if (/^\s/.test(rest) && r.endsWith(' ')) r = r.trimEnd();
    return { v: a + r + rest, p: (a + r).length };
  }
  return { list, put, fromTask };
})();
