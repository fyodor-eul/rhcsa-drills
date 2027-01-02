// Name chips: tap a file or directory name instead of typing it.
// Also the IP addresses in the task.
// From the task's own words, and from the files that match the word being typed.
const NAMES = (() => {
  const tok = s => String(s || '').match(/"[^"]*"|'[^']*'|\S+/g) || [];
  const unq = x => x.replace(/^["']|["']$/g, '');
  const trim = w => w.replace(/^[(“"'`]+/, '').replace(/[.,;:!?)”"'`]+$/, '');
  // A path, or a name with a file ending. Not a unit, a host name, a network or a port.
  const pathy = w => {
    if (/^(\/|~\/|\.\/)[\w.@+\/-]*[\w\/]$/.test(w) && w.length > 1) return !/^\/\d+$/.test(w);
    return /^[A-Za-z_][\w-]+(\.[A-Za-z0-9]{1,5}){1,2}$/.test(w) && !/\.(service|timer|socket|target|mount|path|slice|scope|com|org|net|io)$/i.test(w);
  };
  const STOP = new Set(['system', 'systems', 'that', 'with', 'from', 'to', 'of', 'in', 'and', 'or', 'the', 'a', 'an', 'is', 'it', 'there', 'here', 'name', 'names', 'called', 'named', 'for', 'on', 'as', 'by', 'you', 'mode', 'owner', 'type', 'size', 'list', 'permissions', 'once', 'larger', 'smaller', 'bigger', 'under', 'over', 'open', 'older', 'newer', 'owned', 'which', 'still', 'they', 'are', 'must', 'can', 'will', 'server', 'keeps', 'at', 'here', 'gets', 'has', 'is', 'live', 'back', 'come', 'first', 'without', 'service', 'before', 'after', 'last', 'again', 'only', 'then']);
  // Only file and directory names: paths, names with an ending, and names the task calls a file or directory.
  function fromTask(text) {
    const T = String(text || '').replace(/<[^>]+>/g, ' ').replace(/`/g, ''), out = [];
    const add = x => { if (x && x.length < 60 && !out.includes(x)) out.push(x) };
    for (const w of tok(T).map(trim)) if (pathy(w) || /^https?:\/\/[\w.-]+\/[\w.\/~%+-]*[\w\/]$/.test(w)) add(w);
    for (const m of T.matchAll(/\b(?:file|files|directory|directories|folder|folders|dir|script|archive)\s+(?:called\s+|named\s+)?([A-Za-z_~.\/][\w.\/~-]*)/gi)) { const w = trim(m[1]); if (w && !STOP.has(w.toLowerCase())) add(w) }
    return out;
  }
  // IP addresses and networks the task names.
  const ips = text => [...new Set([...String(text || '').replace(/<[^>]+>/g, ' ').matchAll(/(?<![\w.-])(\d{1,3}(?:\.\d{1,3}){3})(\/\d{1,2}(?!\d))?(?![\w-]|\.\d)/g)].filter(m => m[1].split('.').every(n => +n < 256)).map(m => m[0]))];
  // An address can follow user@ or http://, and gets no space after it, so : or / can come next.
  function addrs(text, v, w) {
    const i2 = w.lastIndexOf('//'), k = Math.max(w.lastIndexOf('@') + 1, i2 < 0 ? 0 : i2 + 2), part = w.slice(k), used = new Set(ips(v.replace(/[@"'=]/g, ' ')));
    return ips(text).filter(n => n !== part && n.startsWith(part) && !used.has(n)).map(n => ({ l: n, r: w.slice(0, k) + n, ip: true }));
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
    for (const n of fromTask(text)) if (!seen.has(n) || n.startsWith(w) && w) if (!w || n.startsWith(w) && n !== w) push({ l: n, r: n + (n.endsWith('/') ? '' : ' ') });
    for (const c of addrs(text, v, w)) push(c);
    if (w && !first) for (const c of files(S, w)) push(c);
    // The task's own names always stay in the row, so it does not jump while you type.
    // The ones that match the word come first and are marked; the others go in after the cursor.
    if (w) out.forEach(c => { c.m = 1 });
    for (const n of [...fromTask(text), ...ips(text)]) if (!out.some(c => c.l === n)) push({ l: n, r: n + (n.endsWith('/') ? '' : ' '), add: 1, ip: /^\d/.test(n) });
    return out.slice(0, 30);
  }
  // Puts a chip in: it replaces the word being typed, or goes in at the cursor.
  function put(v, p, c) {
    if (c.add) { const a = v.slice(0, p), rest = v.slice(p), sp = a && !/\s$/.test(a) ? ' ' : '', r = /^\s/.test(rest) ? c.r.trimEnd() : c.r; return { v: a + sp + r + rest, p: (a + sp + r).length } }
    const { w } = at(v, p); let a = v.slice(0, p - w.length), r = c.r;
    if (!w && a && !/\s$/.test(a) && !(c.ip && /=["']?$/.test(a))) a += ' ';
    const rest = v.slice(p); if (/^\s/.test(rest) && r.endsWith(' ')) r = r.trimEnd();
    return { v: a + r + rest, p: (a + r).length };
  }
  return { list, put, fromTask };
})();
