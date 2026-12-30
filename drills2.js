// Drills, manual pages, guide and lessons for text tools, finding, archives and performance.
// Drills with run: true are marked by result. Your line and the answer both run on a small sample server, and the results must be the same.
const SAMPLE = S => {
  const put = (p, c, o = {}) => { const q = p.split('/'); for (let i = 2; i < q.length; i++) { const d = q.slice(0, i).join('/'); if (!S.root.get(d)) S.root.set(d, { ...mkNode('d'), t: Date.now() - 50 * 864e5 }) } const { age = 1, ...x } = o; S.root.set(p, { ...mkNode(x.k || 'f'), c: c || '', ...x, t: Date.now() - age * 864e5 }) };
  S.root.get('/etc/passwd').c += 'sara:x:1001:1001::/home/sara:/bin/bash\nomar:x:1002:1002::/home/omar:/bin/sh\n'; S.root.get('/etc/group').c += 'sara:x:1001:\nomar:x:1002:\n'; for (const u of ['sara', 'omar']) put('/home/' + u, '', { k: 'd', u, g: u, m: 0o700 });
  put('/root/staff.csv', 'name,dept,pay\nsara,it,4200\nomar,hr,3100\nmei,it,5100\nlina,ops,3900\njon,hr,3300\n'); put('/root/names.txt', 'mei\nsara\nomar\nmei\njon\nsara\nmei\n'); put('/root/sizes.txt', '10 logs\n9 mail\n120 web\n33 db\n');
  put('/root/app.conf', '# main settings\nport = 8080\nhost = old.lab.local\n\n# backup of old.lab.local\nbackup = old.lab.local, old.lab.local\ndebug = yes\n'); put('/root/app.conf.new', '# main settings\nport = 9090\nhost = old.lab.local\n\n# backup of old.lab.local\nbackup = old.lab.local, old.lab.local\ndebug = yes\n');
  put('/root/app.log', '08:00 INFO start\n08:10 ERROR mail: refused\n08:10 INFO retry in 5 s\n08:12 error text in lower case\n08:30 WARN slow\n08:41 ERROR db: timeout\n08:41 INFO retry in 9 s\n08:59 INFO end\n');
  put('/root/access.log', ['10.0.0.5 - - "GET / HTTP/1.1" 200 512', '10.0.0.9 - - "GET /admin HTTP/1.1" 403 99', '10.0.0.5 - - "GET /cart HTTP/1.1" 500 12', '10.0.0.7 - - "POST /login HTTP/1.1" 200 77', '10.0.0.5 - - "GET /x HTTP/1.1" 404 5', '10.0.0.9 - - "GET /help HTTP/1.1" 200 1024'].join('\n') + '\n');
  put('/srv/www/index.html', '<h1>hi</h1>\n', { age: .2 }); put('/srv/www/about.html', '<p>about</p>\n<!-- TODO photo -->\n', { age: 20 }); put('/srv/www/img/Logo.PNG', 'img', { age: 100 }); put('/srv/www/img/photo.png', 'img', { sz: 157286400, age: 3, u: 'sara', g: 'sara' }); put('/srv/www/empty.txt', '', { age: 9 }); put('/srv/www/cache', '', { k: 'd' }); put('/srv/www/cache/a.tmp', 'x', { age: 12 }); put('/srv/www/cache/b.tmp', 'y', { age: .1 }); put('/srv/www/open.sh', '#!/bin/bash\n# TODO fix\necho\n', { m: 0o777, age: 8 }); put('/srv/www/conf/site.conf', 'listen = 80\n', { age: 2, u: 'omar', g: 'omar', m: 0o640 }); put('/srv/www/conf/latest', 'site.conf', { k: 'l', m: 0o777 });
  put('/usr/bin/passwd', 'ELF', { m: 0o4755, age: 300 }); put('/usr/bin/su', 'ELF', { m: 0o4755, age: 300 }); put('/usr/bin/less', 'ELF', { m: 0o755, age: 300 }); put('/backup', '', { k: 'd' }); put('/root/docs/a.txt', 'a\n'); put('/root/docs/b.txt', 'b\n'); put('/root/docs/tmp/c.tmp', 'c\n');
  const L = [['docs', 'd'], ['docs/a.txt', 'f', 'old a\n'], ['docs/b.txt', 'f', 'old b\n'], ['docs/notes/todo.txt', 'f', 'todo\n']].map(([p, k, c]) => ({ p, k, m: k === 'd' ? 0o755 : 0o644, u: 'root', g: 'root', c: c || '', t: Date.now() - 9 * 864e5 })); put('/backup/docs.tar.gz', '\x1fGZ\x1fTA' + JSON.stringify(L)); put('/backup/docs.tar.xz', '\x1fXZ\x1fTA' + JSON.stringify(L)); put('/root/site.zip', '\x1fZI' + JSON.stringify(L.slice(1))); put('/root/old.log.gz', '\x1fGZ08:00 ERROR disk\n08:01 INFO ok\n'); put('/root/big.log', 'x\n'.repeat(400)); for (const [p, c] of [['index.js', 'start()\n'], ['package.json', '{"name":"app"}\n'], ['src/util.js', '// TODO clean up\n'], ['node_modules/express/index.js', '// TODO\n'], ['node_modules/express/package.json', '{}\n'], ['.git/config', '[core]\n'], ['debug.log', 'x\n'], ['logs/run.log', 'x\n'], ['.env', 'DB_PASSWORD=secret\n'], ['.husky/pre-commit', 'npm test\n'], ['.husky/_/husky.sh', '# made by husky\n'], ['src/helpers.js', 'export function myFunc(a) {\n  return a * 2\n}\n'], ['src/main.js', "import { myFunc } from './helpers.js'\nconst double = myFunc\nconst other = (x) => x\nconsole.log(double(2))\n"], ['src/old.js', 'const myFunc = (a) => a + 1\n']]) put('/root/app/' + p, c);
  put('/root/db.log.bz2', '\x1fBZ09:00 INFO ok\n09:02 ERROR locked\n09:03 INFO ok\n'); put('/root/mail.log.xz', '\x1fXZ07:00 INFO ok\n07:30 WARN slow\n07:45 INFO last line\n'); put('/srv/app/debug.log', 'DEBUG\n', { sz: 4e9, keep: 1 }); S.locdb = ['/etc/ssh/sshd_config', '/root/staff.csv']; S.pkgs.add('tree');
};
// Commands that only look. In any drill they run on the practice server and show their output, and they are never marked wrong.
const LOOK = /^(ls|ll|cat|head|tail|less|more|stat|file|id|groups|getent|getfacl|ls[a-z]*|df|du|free|uptime|uname|hostname|hostnamectl|whoami|pwd|date|ps|top|ss|ip|ping|nmcli|findmnt|blkid|mount|swapon|lvs|vgs|pvs|lvdisplay|vgdisplay|pvdisplay|wc|grep|egrep|find|locate|which|type|tree|diff|journalctl|dmesg|rpm|dnf|yum|firewall-cmd|semanage|getsebool|sestatus|getenforce|matchpathcon|crontab|atq|tuned-adm|timedatectl|chronyc|podman|systemctl|cut|sort|uniq|awk|sed|tr|echo|printf|man|history|env|printenv|umask|chage|last|w|who|nproc|vmstat|iostat|lsof|pgrep|pidof|xfs_info|tune2fs|vdostats|stratis|exportfs|showmount|ausearch|sealert|realpath|readlink|namei)$/;
function looks(line) { let L; try { L = split(line) } catch { return false } return L.length > 0 && L.every(c => { const p = parse(c); if (!p.cmd) return false; if (p.cmd === 'cd') return true; if (/^(zcat|bzcat|xzcat|zstdcat|zgrep|bzgrep|xzgrep|zless|zipinfo)$/.test(p.cmd)) return !Object.keys(p.r || {}).some(k => k.includes('>')); if (p.cmd === 'unzip') return /(^|\s)-[a-zA-Z]*[lv]/.test(c.w.slice(1).join(' ')); const W = c.w.slice(1).join(' '); if (p.cmd === 'tar') { const w = c.w.slice(1).filter(x => /^-?[a-zA-Z]+$/.test(x)).filter((x, i) => i === 0 || x[0] === '-').map(x => x.replace(/^-/, '')).join(''); return (/t/.test(w) || /--list\b/.test(W)) && !/[cxru]/.test(w) && !Object.keys(p.r || {}).some(k => k.includes('>')) } if (p.cmd === 'stratis') { const w = c.w.slice(1).filter(x => x[0] !== '-'); return !Object.keys(p.r || {}).some(k => k.includes('>')) && (w.length < 2 || w[1] === 'list' || /^(report|daemon)$/.test(w[0])) } if (/^(gzip|xz|bzip2|zstd)$/.test(p.cmd)) return /(^|\s)(-[a-zA-Z]*l\b|--list)/.test(W); if (p.cmd === 'find') return !p.a?.some(x => /^-(delete|exec|execdir|ok|fprint)/.test(x)) && !Object.keys(p.r || {}).some(k => k.includes('>')); if (!LOOK.test(p.cmd) || !CMD[p.cmd] || Object.keys(p.r || {}).some(k => k.includes('>'))) return false; if (p.cmd === 'systemctl') return /^(status|is-active|is-enabled|is-failed|list-units|list-unit-files|list-timers|cat|show|get-default|list-dependencies)$/.test(p.a?.find(x => x[0] !== '-') || ''); if (p.cmd === 'sed') return !p.a?.some(x => /^-[a-zA-Z]*i/.test(x)); if (/^(dnf|yum)$/.test(p.cmd)) return /^(list|info|search|provides|repolist|history|check-update)$/.test(p.a?.find(x => x[0] !== '-') || ''); if (p.cmd === 'crontab') return p.a?.includes('-l'); if (p.cmd === 'firewall-cmd') return p.a?.every(x => /^--(list|get|query|state|info|zone)/.test(x)); if (p.cmd === 'nmcli') return !/(add|modify|mod|delete|up|down|reload)\b/.test(p.a?.join(' ') || ''); if (p.cmd === 'semanage') return p.a?.some(x => /^-l|--list/.test(x)); if (p.cmd === 'podman') return /^(ps|images|logs|inspect|search|info)$/.test(p.a?.[0] || ''); if (p.cmd === 'ip') return !/\b(add|del|set|flush)\b/.test(p.a?.join(' ') || ''); if (p.cmd === 'mount' || p.cmd === 'swapon') return !p.a?.some(x => x[0] !== '-'); if (p.cmd === 'chage') return p.a?.includes('-l'); return true }) }
// The practice server of the drill on screen. It is rebuilt each time from the commands that are kept:
// looks, cd, and a right answer. A wrong command leaves no trace, so you can try again.
let PS = { task: null, log: [] };
const psFor = task => { if (PS.task !== task) PS = { task, log: task.cd ? ['cd ' + task.cd] : [], looks: task.cd ? ['cd ' + task.cd] : [], steps: 0 }; return PS }, psReset = () => { PS = { task: null, log: [] } };
const setupFor = task => S => { SAMPLE(S); for (const p of new Set((task.t.match(/(?<![\w.])\/[\w./-]*\w/g) || []))) if (!S.root.get(p) && !/^\/(proc|sys|dev)\b/.test(p)) { const q = p.split('/'); for (let i = 2; i < q.length; i++) { const d = q.slice(0, i).join('/'); if (!S.root.get(d)) S.root.set(d, { ...mkNode('d'), z: S.defLabel(d) }) } S.root.set(p, { ...mkNode(/\.\w+$/.test(p) && !/^\/(etc|srv|home|var|opt|mnt|data)\/?[\w-]*$/.test(p) || /^\/etc\/[^/]+$/.test(p) ? 'f' : 'd'), z: S.defLabel(p) }) } };
// The practice server of a drill, after the commands in log.
function simFor(task, log = []) { const S = new Sim({ setup: S => { setupFor(task)(S); if (task.disks) emptyDisks(S, task.disks[1], 20, task.disks[0]) }, after: (task.pre || task.fix) && (S => { for (const c of task.pre || []) { S.run(c); if (S.pending) S.run('y') } task.fix?.(S); S.fstabSeen = S.read('/etc/fstab'); S.hist = []; S.pending = null }), host: 'sample' }); for (const l of log) S.run(l); return S }
function runOn(task, log, line) {
  const S = simFor(task, log); S.errs = []; const now = Date.now(), out = (stripAnsi(S.run(line).join('')).split('\n').map(l => l.trimEnd()).join('\n') + (S.pending ? '\n' + S.pending.prompt : '')).replace(/\s+$/, '');
  const norm = c => { if (!isBin(c)) return c; const k = binKind(c), i = binIn(c); if (k === 'TA' || k === 'ZI') return k + JSON.stringify(JSON.parse(i).filter(x => k === 'TA' || x.k !== 'd').map(x => [x.p.replace(/^\.\//, ''), x.k, x.c, x.m]).sort()); return k + norm(i) };
  const files = new Map([...S.root].filter(([p]) => !/^\/(var\/log|dev|run|proc|sys|etc\/ssh)\b/.test(p)).map(([p, n]) => [p, { k: n.k, m: n.m, u: n.u, g: n.g, t: /^\/root\/\.?$/.test(p) || n.k === 'd' && now - n.t < 3e5 || isBin(n.c || '') ? '' : Math.round((now - n.t) / 6e5), sz: n.sz || '', keep: n.keep || '', c: norm(n.c || ''), raw: n.c || '' }]));
  const state = S.stateKey?.() || '', tree = [...files].map(([p, n]) => `${p} ${n.k} ${n.m} ${n.u} ${n.g} ${n.t} ${n.sz} ${n.keep} ${n.c}`).sort().join('\n') + '\n' + state;
  return { out, files, state, cmp: out.replace(/\/dev\/mapper\/([\w.+]+?)-([\w.+]+)/g, '/dev/$1/$2').replace(/[ \t]+/g, ' '), tree, errs: new Set((S.errs || []).flatMap(x => stripAnsi(x).split('\n').map(l => l.trimEnd())).filter(l => l && !/Removing leading|replaced with/.test(l))) };
}
const rowsFrom = b => { const r = [], L = b.out ? b.out.split('\n') : []; for (const l of L.slice(0, 20)) { const k = l.startsWith('-bash:') || b.errs.has(l) ? 'bad' : 'out'; r.at(-1)?.k === k ? r.at(-1).m += '\n' + l : r.push({ k, m: l }) } if (L.length > 20) r.push({ k: 'dim', m: `and ${L.length - 20} more lines` }); return r };
const baseOf = (task, P) => { const k = P.log.join('\n'); if (P.bk !== k) { P.bk = k; P.base = runOn(task, P.log, 'true') } return P.base };
function lookOn(task, line) { const P = psFor(task), b = runOn(task, P.log, line); if (b.tree === baseOf(task, P).tree) { P.log.push(line); P.looks.push(line) } const r = rowsFrom(b); r.look = true; return r }
// Says in plain words how the result of the line differs from the result of the answer.
const PACK = k => ({ TA: 'a plain tar archive', GZ: 'gzip', BZ: 'bzip2', XZ: 'xz', ZS: 'zstd', ZI: 'zip' }[k] || 'plain text'), BYTES = n => n === 1 ? '1 byte' : n + ' bytes', MODE = m => (m & 0o7777).toString(8).padStart(3, '0');
function why(a, b) {
  const W = [], A = a.files, B = b.files, sz = n => n.sz !== '' ? +n.sz : (n.raw || '').length, kind = k => ({ f: 'a file', d: 'a directory', l: 'a link' }[k] || 'something else');
  for (const [p, x] of A) { if (W.length > 3) break; const y = B.get(p); if (!y) { W.push(`${p} is gone, but it should still be there.`); continue }
    if (x.k !== y.k) { W.push(`${p} is ${kind(y.k)}, but it should be ${kind(x.k)}.`); continue }
    if (x.c !== y.c || x.sz !== y.sz) { const xs = sz(x), ys = sz(y), xc = x.raw, yc = y.raw;
      if (isBin(xc) || isBin(yc)) { const ls = c => { try { return isBin(c) && /^(TA|ZI)/.test(x.c) ? JSON.parse(binIn(c)).map(e => e.p.replace(/^\.\//, '')) : null } catch { return null } }, la = ls(xc), lb = ls(yc); if (la && lb) { const miss = la.filter(q => !lb.includes(q)), extra = lb.filter(q => !la.includes(q)); W.push(`The archive ${p} ${extra.length ? `has ${extra.slice(0, 3).join(', ')}${extra.length > 3 ? ' and more' : ''} in it, which should not be there` : ''}${extra.length && miss.length ? ', and ' : ''}${miss.length ? `is missing ${miss.slice(0, 3).join(', ')}${miss.length > 3 ? ' and more' : ''}` : ''}${!miss.length && !extra.length ? 'has the right files, but packed differently (other options or compression)' : ''}.`) } else W.push(`${p} is ${PACK(isBin(yc) && binKind(yc))}, but it should be ${PACK(isBin(xc) && binKind(xc))}.`); continue }
      if (yc === xc + '\n') { W.push(`${p} has ${BYTES(ys)}, but it should have ${BYTES(xs)}. It ends with an extra newline${xs ? '' : ', so it is not empty'}: echo always adds one. echo -n leaves it out.`); continue }
      if (xc === yc + '\n') { W.push(`${p} has ${BYTES(ys)}, but it should have ${BYTES(xs)}: the newline at the end is missing.`); continue }
      if (!xs) { W.push(`${p} should be empty, but it has ${BYTES(ys)}.`); continue }
      if (x.sz !== '' || y.sz !== '') { W.push(`${p} has ${BYTES(ys)}, but it should have ${BYTES(xs)}.`); continue }
      const la = xc.split('\n'), lb = yc.split('\n'); let i = 0; while (i < la.length && la[i] === lb[i]) i++; const q = v => v === undefined ? 'missing' : v === '' ? 'empty' : `"${v.length > 60 ? v.slice(0, 57) + '...' : v}"`;
      W.push(`${p} has ${BYTES(ys)}, but it should have ${BYTES(xs)}. ${la.length !== lb.length ? `It has ${lb.length} lines instead of ${la.length}. ` : ''}Line ${i + 1} is ${q(lb[i])}, but should be ${q(la[i])}.`); continue }
    if (x.m !== y.m) W.push(`${p} has mode ${MODE(y.m)}, but it should be ${MODE(x.m)}.`);
    if (x.u !== y.u || x.g !== y.g) W.push(`${p} belongs to ${y.u}:${y.g}, but it should belong to ${x.u}:${x.g}.`);
    if (x.t !== y.t) W.push(`${p} has a new modification time. The task wants the original time kept.`);
    if (x.keep !== y.keep) W.push(`${p} is not kept the way it should be.`) }
  for (const p of B.keys()) { if (W.length > 3) break; if (!A.has(p)) { const par = p.replace(/\/[^/]+$/, ''); if (!A.has(par) || B.get(par)?.k === 'd' && !B.has(par + '/..')) W.push(`${p} was made, but the task does not ask for it.`) } }
  if (a.state !== b.state) { try { const x = JSON.parse(a.state), y = JSON.parse(b.state), sz = (g, l) => lvLong(l[2] || l[1] * g[1]), vols = [];
    for (const g of x.v) { const h = y.v.find(q => q[0] === g[0]); if (!h) { vols.push(`There is no volume group ${g[0]}.`); continue } if (g[1] !== h[1]) vols.push(`${g[0]} has extents of ${lvLong(h[1])}, but they should be ${lvLong(g[1])}.`); if (g[2].join() !== h[2].join()) vols.push(`${g[0]} is on ${h[2].join(', ').replace(/\*/g, '') || 'no disks'}, but it should be on ${g[2].join(', ').replace(/\*/g, '')}.`);
      for (const l of g[3]) { const k = h[3].find(q => q[0] === l[0]); if (!k) { vols.push(`There is no volume ${g[0]}/${l[0]}.`); continue } if (sz(g, l) !== sz(h, k)) vols.push(`${g[0]}/${l[0]} is ${sz(h, k)}, but it should be ${sz(g, l)}.`); if (l[8] !== k[8]) vols.push(`${g[0]}/${l[0]} has ${k[8] || 'no filesystem'}, but it should have ${l[8] || 'none'}.`); else if (l[9] !== k[9]) vols.push(`The filesystem on ${g[0]}/${l[0]} is not grown to the size of the volume.`); if (l[11] !== k[11] || l[12] !== k[12]) vols.push(`Compression or deduplication on ${g[0]}/${l[0]} is not set as asked.`); if (l[13] !== k[13] || l[14] !== k[14]) vols.push(`${g[0]}/${l[0]} is not in the state it should be (active, or waiting to merge).`) }
      for (const k of h[3]) if (!g[3].some(l => l[0] === k[0])) vols.push(`${g[0]}/${k[0]} was made, but the task does not ask for it.`) }
    for (const h of y.v) if (!x.v.some(g => g[0] === h[0])) vols.push(`Volume group ${h[0]} was made, but the task does not ask for it.`);
    if (JSON.stringify(x.d) !== JSON.stringify(y.d)) W.push('The disks or partitions are not as they should be. Look with lsblk or parted print.');
    if (JSON.stringify(x.v) !== JSON.stringify(y.v)) W.push(...(vols.length ? vols.slice(0, 3) : ['The volumes are not as they should be. Look with lvs and vgs.']));
    if (JSON.stringify(x.s) !== JSON.stringify(y.s)) W.push('The Stratis pools or filesystems are not as they should be. Look with stratis pool list and stratis filesystem list.');
    if (JSON.stringify(x.m) !== JSON.stringify(y.m)) { const ma = x.m.map(m => m[1]), mb = y.m.map(m => m[1]), miss = ma.filter(d => !mb.includes(d)), extra = mb.filter(d => !ma.includes(d)); W.push(miss.length ? `Nothing is mounted at ${miss.join(', ')}.` : extra.length ? `Something is mounted at ${extra.join(', ')}, which the task does not ask for.` : 'Something is mounted from the wrong place, or with the wrong options. Look with findmnt.') }
    if (JSON.stringify(x.u) !== JSON.stringify(y.u)) W.push('A service is not running or enabled as it should be. Look with systemctl status.');
    if (JSON.stringify(x.p) !== JSON.stringify(y.p)) W.push('The installed packages are not as they should be.');
    if (JSON.stringify(x.procs) !== JSON.stringify(y.procs)) { const k = q => q.join(' '), miss = (x.procs || []).filter(q => !(y.procs || []).some(r => k(r) === k(q))), extra = (y.procs || []).filter(q => !(x.procs || []).some(r => k(r) === k(q))); if (miss.length) W.push(`${miss[0][0]} (run by ${miss[0][1]}) has stopped, but it should still run.`); if (extra.length) W.push(`${extra[0][0]} (run by ${extra[0][1]}) still runs, but it should be stopped.`) }
    if (JSON.stringify(x.held) !== JSON.stringify(y.held)) for (const [p, z] of y.held || []) { const w = (x.held || []).find(q => q[0] === p); if (!w || w[1] !== z) W.push(`The deleted file ${p} still takes ${z >= GiB ? (z / GiB).toFixed(1) + ' GiB' : z + ' bytes'}${w ? `, but it should take ${w[1]} bytes` : ''}.`) }
    if (JSON.stringify(x.who) !== JSON.stringify(y.who)) W.push(y.who?.[1] > x.who?.[1] ? `You are logged in as ${y.who[0]} over SSH now, but the task does not log you in.` : y.who?.[1] < x.who?.[1] ? `You are not logged in over SSH, but the task logs you in${x.who[0] !== y.who[0] ? ' as ' + x.who[0] : ''}.` : `You are ${y.who?.[0]}, but should be ${x.who?.[0]}.`) } catch { W.push('The disks, volumes or services are not as they should be.') } }
  return W.slice(0, 4);
}
// The result of the line must be the result of the answer, on the same server.
// Steps that worked are kept, so a task can be done in several commands. The answer is checked on the
// server as it was before those steps; a command with an error leaves no trace.
function runSame(task, line) {
  const P = psFor(task), k = P.looks.join('\n'), a = task.res?.k === k ? task.res : task.res = { ...runOn(task, P.looks, task.s), k }, b = line.trim() === task.s && !P.steps ? a : runOn(task, P.log, line);
  const clean = !b.errs?.size && !/cannot|rror|denied|No such|not found|nvalid|usage:/i.test(b.out);
  const ok = a.tree === b.tree && (P.steps ? clean : a.cmp === b.cmp || ((!a.out || /^\s+adding/.test(a.out)) && !/cannot|rror|denied|No such/.test(b.out)));
  const r = rowsFrom(b); if (ok) { P.log.push(line); r.ok = true; return r } const base = baseOf(task, P).tree, changed = b.tree !== base;
  if (changed && clean && !(r.length && r.every(x => x.k === 'bad'))) { P.log.push(line); P.steps++; const w = why(a, b); r.push({ k: 'warn', m: 'Done. That worked, but the task is not finished yet' + (w.length ? ':\n' + w.map(x => '- ' + x).join('\n') : '.') }); r.push({ k: 'dim', m: 'Keep going from here, or tap Reset to start again.' }); r.step = true; return r }
  if (!(r.length && r.every(x => x.k === 'bad'))) { const w = a.tree === b.tree ? [] : why(a, b); r.push({ k: 'warn', m: (a.out === b.out || a.tree !== b.tree && w.length ? (w.length ? (b.out && a.out === b.out ? 'The output is right, but the result is not:\n' : 'It ran, but this is not the result:\n') + w.map(x => '- ' + x).join('\n') : (b.out && a.out === b.out ? 'The output is right, but ' : 'It ran, but ') + 'the files are not as they should be.') : b.out ? 'It ran, but this is not the result the task asks for.' : 'It ran, but it printed nothing.') }) }
  if (changed) r.push({ k: 'dim', m: 'That had an error, so nothing was kept. The server is as it was before it.' }); return r;
}
{
const A = (id, c, t, s, w, e = {}) => TASKS.push({ id, c, t, s, w, run: !e.alt, m: e.m, cd: e.cd, a: [s, ...(e.alt || [])].map(x => split(x).map(y => ({ ...parse(y), ok: e.ok || '' }))) });
const T = 'Text tools', P = 'Performance', F = 'Files', Z = 'Archives';
// ---------- grep
A('tx1', T, 'Show the lines of app.log with ERROR in capitals, with their line numbers.', 'grep -n ERROR app.log', '-n puts the line number first. Without -i, grep minds capitals.');
A('tx2', T, 'Show the lines of app.log with error, in small or capital letters.', 'grep -i error app.log', '-i ignores the difference between small and capital letters.');
A('tx3', T, 'Show each ERROR line of app.log and the one line after it.', 'grep -A1 ERROR app.log', '-A is after, -B is before, and -C is both. -- separates the groups.');
A('tx4', T, 'Show app.conf without comment lines and without empty lines.', "grep -Ev '^(#|$)' app.conf", '-v turns the match around. -E lets you use | for or.', {});
A('tx5', T, 'Count the lines of app.log that contain INFO.', 'grep -c INFO app.log', '-c counts the lines, not the words. grep INFO app.log | wc -l does the same.');
A('tx6', T, 'List only the names of the files under /srv/www that contain TODO.', 'grep -rl TODO /srv/www', '-r goes into directories, and -l prints only the names.');
A('tx7', T, 'Print only the IP address at the start of each line of access.log, with grep or another tool.', "grep -oE '^[0-9.]+' access.log", '-o prints only the part that matches, not the whole line.');
// ---------- cut, sort, uniq, tr, wc
A('tx8', T, 'staff.csv has lines like sara,it,4200. Print the first and the third column, with the comma.', 'cut -d, -f1,3 staff.csv', '-d is the separator, and -f the columns you want.');
A('tx9', T, 'Print the login name and the shell of every user in /etc/passwd, like root:/bin/bash.', 'cut -d: -f1,7 /etc/passwd', 'The separator in /etc/passwd is a colon. The name is column 1 and the shell is column 7.');
A('tx10', T, 'sizes.txt has lines like 120 web. Sort it by number, the largest first.', 'sort -rn sizes.txt', 'Without -n, 9 comes after 120, because sort compares text. -r turns the order around.');
A('tx11', T, 'Print each name in names.txt only once, sorted.', 'sort -u names.txt', 'sort names.txt | uniq gives the same. uniq alone only sees doubles that stand next to each other.');
A('tx12', T, 'Count how often each name is in names.txt, the most frequent first.', 'sort names.txt | uniq -c | sort -rn', 'Learn this line by heart: sort, uniq -c, sort -rn. It answers most questions about logs.');
A('tx13', T, 'Sort staff.csv by the third column as numbers, the smallest first.', 'sort -t, -k3 -n staff.csv', '-t is the separator, and -k the column. The title line counts as 0.');
A('tx14', T, 'Print names.txt in capital letters.', "tr 'a-z' 'A-Z' < names.txt", 'tr changes single characters. It takes no file name, so use < or a pipe.');
A('tx15', T, 'Print the number of lines in access.log, only the number.', 'wc -l < access.log', 'With the file name as an argument, wc prints the name too.');
// ---------- sed
A('tx16', T, 'Print lines 2 to 4 of app.log with sed.', "sed -n '2,4p' app.log", '-n stops sed from printing every line. p prints the ones you name.');
A('tx17', T, 'Change old.lab.local to new.lab.local everywhere in app.conf, in the file itself.', "sed -i 's/old.lab.local/new.lab.local/g' app.conf", '-i writes to the file. Without g, only the first match on each line changes.');
A('tx18', T, 'In app.conf, change the port to 9090 in the file itself, and keep a copy of the old file as app.conf.bak.', "sed -i.bak 's/^port = .*/port = 9090/' app.conf", 'The word after -i is the ending for the backup. .* means: the rest of the line.');
A('tx19', T, 'Delete all lines that start with # from app.conf, in the file itself.', "sed -i '/^#/d' app.conf", 'A pattern before the command picks the lines. d deletes them.');
A('tx20', T, 'Add the line timeout = 30 after the port line of app.conf, in the file itself.', "sed -i '/^port/a timeout = 30' app.conf", 'a adds after the line, and i before it.');
// ---------- awk
A('tx21', T, 'Print the first word and the last word of each line of access.log, with a space between them.', "awk '{print $1, $NF}' access.log", '$1 is the first column. NF is the number of columns, so $NF is the last one.');
A('tx22', T, 'Print the login names of all users in /etc/passwd with a UID of 1000 or more.', "awk -F: '$3 >= 1000 {print $1}' /etc/passwd", '-F sets the separator. The test before the braces picks the lines. The system user nobody has 65534, so it is in the list too.');
A('tx23', T, 'Print the total of the third column of staff.csv.', "awk -F, '{s += $3} END {print s}' staff.csv", 'END runs once, after the last line. The title counts as 0.');
A('tx24', T, 'Print the second column of staff.csv, but skip the title line.', "awk -F, 'NR > 1 {print $2}' staff.csv", 'NR is the number of the line. tail -n +2 staff.csv | cut -d, -f2 works too.');
A('tx25', T, 'In access.log, the status code is the column before the last. Print the lines with a status of 400 or more.', "awk '$(NF-1) >= 400' access.log", 'Without braces, awk prints the whole line.');
A('tx26', T, 'Print the 2 addresses with the most lines in access.log, with their counts.', "awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -2", 'One small tool after another. Build it step by step, and look at the output after each one.');
A('tx27', T, 'Show the difference between app.conf and app.conf.new.', 'diff app.conf app.conf.new', '< is a line of the first file, and > of the second. diff -u gives the form that patches use.');
A('tx28', T, 'Sort names.txt, show it on the screen, and save it in sorted.txt, all in one line.', 'sort names.txt | tee sorted.txt', 'tee writes to the file and passes everything on. tee -a adds to the file.');
// ---------- find and copy
A('f20', F, 'Find all files and directories under /srv/www whose name ends in .png, in small or capital letters.', "find /srv/www -iname '*.png'", '-iname ignores capitals. Quote the star, or the shell replaces it first.');
A('f9', F, 'Find regular files under /srv/www that changed in the last 24 hours.', 'find /srv/www -type f -mtime -1', '-mtime counts days. -1 is less than one day ago, and +7 is more than seven days ago. -mmin counts minutes.');
A('f10', F, 'Delete the files that end in .tmp under /srv/www and are older than 7 days.', "find /srv/www -type f -name '*.tmp' -mtime +7 -delete", 'Run it without -delete first, and read the list. -delete must come last.');
A('f11', F, 'Find all regular files under /usr with the set-UID bit.', 'find /usr -type f -perm -4000', 'The dash means: at least these bits. Without it, the mode must be exactly 4000.');
A('f12', F, 'Find the empty regular files under /srv/www.', 'find /srv/www -type f -empty', 'Without -type f you also get empty directories.');
A('f13', F, 'Copy every regular file under /srv/www that belongs to sara to /backup.', "find /srv/www -type f -user sara -exec cp {} /backup \\;", '{} is the file that was found. \\; ends the command.');
A('f14', F, 'Find regular files under /srv/www that everyone may write to.', 'find /srv/www -type f -perm -o=w', 'A dangerous mode on a server. -perm -2 is the same.');
A('f15', F, 'Find files under /srv/www that belong to neither root nor sara.', 'find /srv/www ! -user root ! -user sara', '! turns a test around. Tests after each other must all be true. Use -o for or.');
A('f16', F, 'Find files with sshd_config in their path quickly, from the index and not from the disk.', 'locate sshd_config', 'locate reads a list that is made once a day. Run updatedb to make it new.');
A('f17', F, 'Copy the directory /srv/www to /backup, and keep the links, owners, modes and times.', 'cp -a /srv/www /backup', '-a is archive: -r, -p and links as they are. A plain cp -r gives you new files of your own.');
A('f18', F, 'Copy /srv/www/conf/site.conf to /backup with the same mode, owner and time.', 'cp -p /srv/www/conf/site.conf /backup', '-p preserves mode, owner and time. Run it as root, or you cannot give the file to someone else.');
A('f19', F, 'Give about.html in /srv/www the time of 1 January 2026, 08:00.', "touch -d '2026-01-01 08:00' /srv/www/about.html", 'Useful to test find -mtime. Without -d, touch sets the time of now.');
// ---------- archives
A('a12', Z, 'Pack the directory docs into docs.tar.gz, but without the directory docs/tmp.', 'tar -czf docs.tar.gz --exclude=docs/tmp docs', 'Write the path in --exclude the way it is in the archive.');
A('a13', Z, 'Get only the file docs/a.txt out of /backup/docs.tar.gz, into the current directory.', 'tar -xzf /backup/docs.tar.gz docs/a.txt', 'See the names with tar -tf first. You must write the name exactly as it is listed.');
A('a14', Z, 'Extract /backup/docs.tar.gz into the directory /srv.', 'tar -xzf /backup/docs.tar.gz -C /srv', '-C changes the directory first. It must exist.');
A('a15', Z, 'Pack the directory docs with everything in it into docs.zip.', 'zip -r docs.zip docs', 'Without -r you get an empty directory. Windows opens zip files without extra tools.');
A('a16', Z, 'Unpack site.zip into the directory /srv.', 'unzip site.zip -d /srv', '-d is the directory to unpack into. unzip -o overwrites without a question.', { alt: ['unzip -d /srv site.zip', 'unzip site.zip -d /srv/'] });
A('a17', Z, 'List what is in site.zip without unpacking it.', 'unzip -l site.zip', 'The same idea as tar -t.', { alt: ['unzip -v site.zip', 'zipinfo site.zip'] });
A('a18', Z, 'Show the lines with ERROR in the compressed file old.log.gz, without unpacking it.', 'zgrep ERROR old.log.gz', 'zcat old.log.gz | grep ERROR works too. Old logs are often compressed.');
A('a19', Z, 'Compress big.log with gzip, but keep the original.', 'gzip -k big.log', 'Without -k the original is replaced.');
// leaving things out
A('a20', Z, 'Pack the directory app into app.zip, but without app/node_modules.', "zip -r app.zip app -x 'app/node_modules/*'", 'The pattern must match the whole path, so end it with /*. -x node_modules alone leaves nothing out. Quote it, or the shell replaces the star first.');
A('a21', Z, 'Pack app into app.zip, but without any node_modules or .git directory, at any depth.', "zip -r app.zip app -x '*/node_modules/*' '*/.git/*'", 'After -x you can give many patterns. The star also matches a slash here.');
A('a22', Z, 'Pack app into app.tar.gz, but without node_modules and .git.', 'tar -czf app.tar.gz --exclude=node_modules --exclude=.git app', 'In tar the name is enough, at any depth. Put --exclude before the directory: after it, tar ignores it. Do not end it with a slash.');
A('a23', Z, 'Pack app into app.tar.xz, compressed with xz, but without the files that end in .log.', "tar -cJf app.tar.xz --exclude='*.log' app", 'Quote the star. Without the quotes, the shell may replace it before tar sees it.');
A('a24', Z, 'Copy app to /backup with rsync, keep modes and times, but leave out node_modules.', 'rsync -a --exclude=node_modules app /backup', 'cp has no option to leave something out, so use rsync. app without a slash copies the directory itself.');
// xz, bzip2 and zstd
A('a25', Z, 'Extract /backup/docs.tar.xz into the directory /srv.', 'tar -xf /backup/docs.tar.xz -C /srv', 'tar finds out the compression by itself when it extracts. -J also works.');
A('a26', Z, 'Show the lines with ERROR in db.log.bz2, without unpacking the file.', 'bzgrep ERROR db.log.bz2', 'bzcat db.log.bz2 | grep ERROR does the same. For xz there are xzgrep and xzcat.');
A('a27', Z, 'Show only the last line of mail.log.xz, without unpacking the file.', 'xzcat mail.log.xz | tail -1', 'xzcat prints the text and leaves the file alone. xz -dc is the same.');
A('a28', Z, 'Extract /backup/docs.tar.gz into /srv, but without the first directory docs, so that a.txt lands directly in /srv.', 'tar -xzf /backup/docs.tar.gz -C /srv --strip-components=1', 'It removes that many directories from the start of each name. Useful for downloads with a version in the directory name.');
A('a29', Z, 'Pack the directory docs into docs.tar.zst, compressed with zstd.', 'tar --zstd -cf docs.tar.zst docs', 'zstd is new and very fast, with files a little larger than xz. tar -caf chooses the compression from the ending of the name.');
// the same idea in grep and find
A('tx29', T, 'List the names of the files under app that contain TODO, but do not look in node_modules.', 'grep -rl --exclude-dir=node_modules TODO app', 'Without it, grep reads thousands of files that are not yours. --include=\'*.js\' reads only some files.');
A('f21', F, 'Find all files under app whose name ends in .js, but do not go into app/node_modules.', "find app -path app/node_modules -prune -o -name '*.js' -print", '-prune stops find from going in. The -o means or, and -print at the end is needed.');
// project trees, from his own notes
const IN = { cd: '/root/app' }, here = 'You are in the project /root/app. ';
A('f22', F, here + 'Show its tree with hidden files too. List node_modules and .git, but do not show what is inside them.', 'find . \\( -name node_modules -o -name .git \\) -prune -print -o -print | tree -a --fromfile .', 'find lists the paths, and tree draws them. -prune stops find from going in, and -print still prints the directory itself. -name matches at any depth.', IN);
A('f23', F, here + 'Show the tree like before, but cut only ./node_modules, ./.git and ./.husky/_ at the top of the project, by their path.', 'find . \\( -path ./node_modules -o -path ./.git -o -path ./.husky/_ \\) -prune -print -o -print | tree -a --fromfile .', '-path matches the whole path, so a node_modules deeper down is still shown.', IN);
A('f24', F, here + 'Show the same tree with a / after every directory, also after the ones you cut.', "find . \\( -path ./node_modules -o -path ./.git -o -path ./.husky/_ \\) -type d -prune -printf '%p/\\n' -o -print | tree -aF --fromfile .", "tree only knows that a path is a directory when something is inside it, or when it ends with /. -printf '%p/\\n' adds that slash to the ones you cut.", IN);
A('f25', F, here + 'List all .js files, but not the ones inside ./node_modules.', 'find . -name "*.js" -not -path "./node_modules/*"', '-not turns the test around. Quote the patterns, or the shell expands the star first.', IN);
A('f26', F, here + 'Show the .js files outside ./node_modules and ./.git as a tree, with a / after every directory.', 'find . -name "*.js" -not -path "./node_modules/*" -not -path "./.git/*" | tree -aF --fromfile .', 'Only the directories that hold a .js file appear.', IN);
A('a30', Z, 'Pack the directory app into project.zip, without any node_modules and without the file .env, which holds a password.', "zip -r project.zip ./app -x '*/node_modules/*' -x '*/.env'", 'Each -x takes a pattern for the whole path. List it after with unzip -l.');
A('tx30', T, here + 'Find where myFunc is written as a function. Show the file and the line number.', 'grep -rn "function myFunc" .', '-r goes into directories, -n adds the line number. Add --exclude-dir=node_modules on a real project.', IN);
A('tx31', T, here + 'Find where myFunc is defined, written either as function myFunc or as myFunc = .', 'grep -rn "function myFunc\\| myFunc =" .', 'In a basic pattern, \\| means or. With grep -E you write it as |.', IN);
// ---------- performance
A('pf1', P, 'Show how long the server has been up, and its load of the last 1, 5 and 15 minutes.', 'uptime', 'Compare the load with the number of CPUs. If it is higher, processes are waiting. If the first number is the highest, it is getting worse.', { alt: ['w', 'cat /proc/loadavg'] });
A('pf2', P, 'Show how many CPUs this server has.', 'nproc', 'A load of 4 is full on 4 CPUs, but easy on 16.', { alt: ['lscpu'] });
A('pf3', P, 'List all processes, with the most CPU first.', 'ps aux --sort=-%cpu', 'The minus sorts from high to low. Put | head behind it.', { alt: ['ps aux --sort=-%cpu | head', 'ps aux --sort=-pcpu', 'ps aux --sort -%cpu', 'ps aux --sort -%cpu | head', 'ps -eo pid,user,%cpu,comm --sort=-%cpu | head', 'top -o %CPU', 'ps -ef --sort=-%cpu', 'ps aux --sort=-%cpu | head -5', 'ps aux --sort=-%cpu | head -10'] });
A('pf4', P, 'List all processes, with the most memory first.', 'ps aux --sort=-%mem', 'In top, press M for the same order.', { alt: ['ps aux --sort=-%mem | head', 'ps aux --sort=-pmem', 'ps aux --sort=-rss', 'ps aux --sort -%mem', 'ps aux --sort -%mem | head', 'ps aux --sort -rss', 'ps aux --sort=-rss | head', 'top -o %MEM', 'ps aux --sort=-%mem | head -5', 'ps aux --sort=-%mem | head -10'] });
A('pf5', P, 'Show the memory and swap in readable units.', 'free -h', 'Look at available, not at free. Linux uses free memory as a cache and gives it back when needed.', { alt: ['free -m', 'free -g'] });
A('pf6', P, 'Show CPU, memory, swap and I/O once per second, 5 times.', 'vmstat 1 5', 'r is processes that wait for a CPU. si and so are swap in and out: not 0 for long means too little memory. wa is waiting for disks.');
TASKS.at(-1).run = false;
A('pf7', P, 'Show how busy each disk is, with the extended numbers.', 'iostat -x', 'The last column, %util, near 100 means the disk is full of work. await is how long each request takes, in milliseconds. It is in the package sysstat.', { alt: ['iostat -xz', 'iostat -dx', 'iostat -xd', 'iostat -x 1', 'iostat -xz 1', 'iostat -x 1 3', 'iostat -x 1 5', 'iostat -x 2'] });
A('pf8', P, 'Show which processes read and write to the disk.', 'pidstat -d', 'iotop -o shows the same, with only the busy ones. Both need a package: sysstat and iotop.', { alt: ['iotop', 'iotop -o', 'pidstat -d 1', 'iotop -ob', 'pidstat -d 1 5'] });
A('pf9', P, 'Show how much space each filesystem has left, in readable units.', 'df -h', 'If df says there is space but you cannot write, check df -i. The inodes can run out too.', { alt: ['df -hT', 'df -Th', 'df -H'] });
A('pf10', P, 'Show the total size of each directory directly under /var, smallest first, in readable units.', 'du -h --max-depth=1 /var | sort -h', 'sort -h understands 900K and 2G. Then go into the biggest one and do it again.', { alt: ['du -sh /var/* | sort -h', 'du -h -d1 /var | sort -h', 'du -h -d 1 /var | sort -h', 'du -xh --max-depth=1 /var | sort -h', 'du -hd1 /var | sort -h', 'du -xh -d1 /var | sort -h', 'du -xh -d 1 /var | sort -h'] });
A('pf11', P, 'Find all regular files on the root filesystem larger than 1 GB, and do not go into other filesystems.', 'find / -xdev -type f -size +1G', '-xdev stays on one filesystem, so /proc and network mounts are skipped.', { alt: ['find / -type f -size +1G -xdev', 'find / -xdev -size +1G -type f', 'find / -mount -type f -size +1G', 'find / -xdev -type f -size +1G -ls', 'find / -xdev -type f -size +1024M'] });
A('pf12', P, 'df shows a full disk, but you deleted the big file. Find the process that still has a deleted file open.', 'lsof +L1', 'The space comes back when the process closes the file. Restart that service.', { alt: ['lsof / | grep deleted', 'lsof | grep deleted', 'lsof -nP +L1', 'lsof +L1 /'] });
A('pf13', P, 'Empty the file /srv/app/debug.log without deleting it, because a service has it open.', 'truncate -s 0 /srv/app/debug.log', 'The service can go on writing, and the space is free at once. > /srv/app/debug.log does the same.');
A('pf14', P, 'Give process 2301 a lower priority: nice value 15.', 'renice -n 15 -p 2301', 'A higher nice value is nicer to others, so it gets less CPU. Only root can make it lower again.', { alt: ['renice 15 2301', 'renice 15 -p 2301', 'renice -n 15 2301', 'renice -n 15 --pid 2301'] });
A('pf15', P, 'Let process 2301 use the disk only when nobody else needs it.', 'ionice -c 3 -p 2301', 'Class 3 is idle. For a service, set IOSchedulingClass=idle in its unit file.', { alt: ['ionice -c3 -p 2301', 'ionice -c idle -p 2301', 'ionice -c3 -p2301'] });
A('pf16', P, 'Find out which service process 2301 belongs to.', 'systemctl status 2301', 'systemctl status takes a PID too. If you only kill the process, systemd may start it again, so you need to know the service.', { alt: ['ps -o unit 2301', 'ps -o unit -p 2301', 'ps -o unit= -p 2301', 'ps -p 2301 -o unit'] });
A('pf17', P, 'Limit the service report to 1 GB of memory, now and after a reboot.', 'systemctl set-property report.service MemoryMax=1G', 'systemd writes a small file for it, so it stays. CPUQuota=50% limits the CPU in the same way.', { alt: ['systemctl set-property report MemoryMax=1G', 'systemctl set-property report MemoryMax=1024M', 'systemctl set-property report.service MemoryMax=1024M'] });
A('pf18', P, 'Show the processor use of today, from the history that sysstat keeps.', 'sar -u', 'The other tools show now. sar shows what happened at 3 in the morning. sar -r is memory, and sar -q is the load.', { alt: ['sar'] });
A('pf19', P, 'Show the messages of the kernel about processes that were killed because the memory was full.', 'journalctl -k | grep -i oom', 'OOM is out of memory. The kernel picks a big process and ends it.', { alt: ["journalctl -k -g oom", "journalctl -k | grep -i 'out of memory'", 'dmesg | grep -i oom', "dmesg | grep -i 'out of memory'", 'dmesg -T | grep -i oom', "dmesg -T | grep -i 'out of memory'", 'journalctl -k | grep -i kill', 'dmesg | grep -i kill', 'dmesg -T | grep -i kill', "journalctl -k --grep=oom", 'journalctl -k --grep oom'] });
A('pf20', P, 'Set the tuned profile for the best throughput of a server: throughput-performance.', 'tuned-adm profile throughput-performance', 'tuned changes many kernel settings at once. tuned-adm recommend tells you the profile for this machine.', { alt: [] });

// ---------- Manual pages
const M = (n, d, s, o, x, e) => { if (Object.hasOwn(MAN, n)) { const have = MAN[n][2]; for (const l of o.split('\n')) if (!have.includes(l.split(' :: ')[0])) MAN[n][2] += '\n' + l } else MAN[n] = [d, s, o, x, e] };
M('grep', 'x', 'x', "-A N :: also N lines after each match\n-B N :: also N lines before\n-C N :: also N lines on both sides\n-c :: count the lines\n-l :: only the names of the files\n-o :: only the part that matches\n-w :: whole words");
M('find', 'x', 'x', '-iname PATTERN :: like -name, but ignores capitals\n-mmin [+-]N :: modified N minutes ago\n-newer FILE :: modified after FILE\n-empty :: empty files and directories\n-perm -MODE :: at least these bits\n-maxdepth N :: go only N levels deep\n-xdev :: stay on one filesystem\n! TEST :: the test must not be true\nA -o B :: A or B\n-delete :: delete the results, always the last word\n-exec CMD {} + :: one command for all results together');
M('tar', 'x', 'x', '--exclude=NAME :: leave it out at any depth, written before the directory\n--exclude-vcs :: leave out .git and the like\n-X FILE :: read the names to leave out from FILE\n-C DIR :: change to DIR first\n--strip-components=N :: remove N directories from the start of each name\n--zstd :: compress with zstd\n-a :: choose the compression from the ending of the name');
M('tree', 'show directories as a tree', 'tree [options] [DIR]', "-a :: show hidden files too\n-F :: a / after directories\n-d :: only directories\n-L N :: go only N levels deep\n-I 'A|B' :: leave out names that match\n--fromfile . :: draw the paths that come in on a pipe, like the output of find", "tree -aF -L 2\nfind . -name '*.js' | tree --fromfile .", 'find, ls');
M('bzcat', 'print a file that is compressed with bzip2', 'bzcat FILE.bz2', 'bzgrep PATTERN FILE.bz2 :: search in it', 'bzcat db.log.bz2 | tail', 'bzip2, xzcat');
M('bzgrep', 'search in files compressed with bzip2', 'bzgrep [grep options] PATTERN FILE.bz2', '-i :: ignore capitals', 'bzgrep ERROR db.log.bz2', 'bzcat, zgrep');
M('xzcat', 'print a file that is compressed with xz', 'xzcat FILE.xz', 'xzgrep PATTERN FILE.xz :: search in it', 'xzcat mail.log.xz | tail -1', 'xz, bzcat');
M('zstd', 'compress or decompress files with zstd', 'zstd [options] FILE', '-d :: decompress\n--rm :: delete the original, which zstd keeps if you do not say this\n-19 :: smaller, but slower', 'zstd app.log', 'xz, gzip');
M('zcat', 'print a file that is compressed with gzip', 'zcat FILE.gz', 'zgrep PATTERN FILE.gz :: search in it', 'zcat old.log.gz | tail', 'gzip, zgrep');
M('cp', 'copy files and directories', 'cp [options] SOURCE... DEST', '-r :: copy directories with everything in them\n-p :: preserve mode, owner and time\n-a :: archive: -r and -p, and links stay links\n-i :: ask before overwriting\n-u :: only when the source is newer\n-v :: show what is copied\nSOURCE/. :: the contents of the directory, with hidden files', 'cp -a /srv/app /backup/', 'mv, rsync');
M('mv', 'move or rename files', 'mv [options] SOURCE... DEST', '-i :: ask before overwriting\n-n :: never overwrite\n-v :: show what is moved', 'mv app.conf app.conf.old', 'cp');
M('rsync', 'copy only what is different', 'rsync [options] SOURCE DEST', '-a :: keep modes, owners, times and links\n-v :: show the files\n-n :: only show what would happen\n--exclude=NAME :: leave it out at any depth\n--delete :: delete in DEST what is not in SOURCE\nSOURCE/ :: with a slash at the end, the contents and not the directory', 'rsync -av /srv/www/ /backup/www/', 'cp');
M('zip', 'pack files in a zip archive', 'zip [options] ARCHIVE.zip FILE...', "-r :: go into directories\n-q :: print nothing\n-x 'PATTERN' :: leave these out, with the whole path: 'app/node_modules/*'\n-9 :: smaller, but slower", "zip -r site.zip site\nzip -r app.zip app -x '*/node_modules/*' '*/.git/*'", 'unzip, tar');
M('unzip', 'unpack a zip archive', 'unzip [options] ARCHIVE.zip [FILE...]', '-l :: only list the contents\n-d DIR :: unpack into DIR\n-o :: overwrite without asking\n-n :: never overwrite', 'unzip site.zip -d /srv', 'zip');
M('zgrep', 'search in compressed files', 'zgrep [grep options] PATTERN FILE.gz', '-i :: ignore capitals\nzcat FILE.gz :: print the whole file', 'zgrep error messages-20260301.gz', 'grep, gzip');
M('locate', 'find files by name from an index', 'locate [options] PATTERN', '-i :: ignore capitals\nupdatedb :: a separate command that makes the index new', 'locate sshd_config', 'find');
M('updatedb', 'make the index of locate new', 'updatedb', 'no options :: runs once a day by itself', 'updatedb', 'locate');
M('cut', 'print columns of each line', 'cut [options] [FILE...]', '-d C :: the character between the columns, a tab if you leave it out\n-f LIST :: the columns, like 1,3 or 2-4 or 5-\n-c LIST :: characters instead of columns', 'cut -d: -f1,7 /etc/passwd', 'awk');
M('sed', 'change text line by line', "sed [options] 'COMMAND' [FILE...]", "s/OLD/NEW/ :: replace the first match on each line\ns/OLD/NEW/g :: replace all of them\n/PATTERN/d :: delete the lines that match\nNp, N,Mp :: print line N, or N to M, together with -n\n/PATTERN/a TEXT :: add a line after\n/PATTERN/i TEXT :: add a line before\n-i :: change the file itself\n-i.bak :: the same, and keep the old file as FILE.bak\n-n :: print only what p prints\n-E :: extended patterns, as in grep -E\n-e CMD :: give more than one command", "sed 's#/old/path#/new/path#g' app.conf\nsed -n '/BEGIN/,/END/p' file", 'awk, grep');
M('awk', 'work with columns of text', "awk [options] 'TEST {ACTION}' [FILE...]", "-F C :: the character between the columns, spaces if you leave it out\n-v NAME=VALUE :: give awk a variable\n$1, $2 :: a column\n$0 :: the whole line\n$NF :: the last column\nNR :: the number of the line\n/PATTERN/ :: only lines that match\nBEGIN {...} :: before the first line\nEND {...} :: after the last line\ns[$1] += $2 :: add up for each name in column 1", "awk -F: '$3 >= 1000 {print $1}' /etc/passwd\ndf -h | awk 'NR > 1 {print $5, $6}'", 'cut, sed');
M('sort', 'sort lines', 'sort [options] [FILE...]', '-n :: as numbers\n-h :: sizes like 900K and 2G\n-r :: the other way around\n-u :: each line only once\n-t C :: the character between the columns\n-k N :: sort by column N', 'sort -t: -k3 -n /etc/passwd', 'uniq');
M('uniq', 'handle equal lines that follow each other', 'uniq [options] [FILE]', '-c :: put the count in front\n-d :: only lines that are there more than once\n-u :: only lines that are there once', 'sort names.txt | uniq -c', 'sort');
M('tr', 'change or delete characters', 'tr [options] SET1 [SET2]', '-d :: delete the characters\n-s :: make repeated characters one\na-z, 0-9 :: a range', "echo $PATH | tr ':' '\\n'", 'sed');
M('wc', 'count lines, words and bytes', 'wc [options] [FILE...]', '-l :: lines\n-w :: words\n-c :: bytes', 'wc -l /etc/passwd');
M('tee', 'write to a file and to the screen', 'COMMAND | tee [options] FILE', '-a :: add to the file', 'dmesg | tee /tmp/boot.txt');
M('diff', 'show the difference between files', 'diff [options] FILE1 FILE2', '-u :: the form that patches use\n-r :: compare directories\n-q :: only say whether they differ\n< and > :: a line of the first file, and of the second', 'diff -u app.conf app.conf.new');
M('xargs', 'use text as arguments of a command', 'COMMAND | xargs [options] COMMAND', '-n N :: N arguments at a time\n-I {} :: put the argument in the place of {}\n-0 :: for names with spaces, together with find -print0', "find /tmp -name '*.tmp' | xargs rm -f", 'find');
M('paste', 'join files side by side', 'paste [options] FILE...', '-d C :: the character between them\n-s :: all lines of a file in one line', "cut -d: -f1 /etc/passwd | paste -sd,", 'cut');
M('column', 'line up text in columns', 'column [options] [FILE]', '-t :: make a table\n-s C :: the character between the columns', 'column -t -s: /etc/passwd');
M('touch', 'set the time of a file, or make an empty one', 'touch [options] FILE...', "-d TEXT :: this time, like '2 days ago'\n-r FILE :: the time of another file", "touch -d '2026-01-01 08:00' a.txt", 'stat');
M('stat', 'show owner, mode, size and times', 'stat [options] FILE...', "-c FORMAT :: choose what to print: %a mode, %U owner, %s size, %y time", "stat -c '%a %U %n' /etc/shadow", 'ls');
M('uptime', 'show how long the system runs, and its load', 'uptime [-p]', '-p :: only the time\nload average :: the last 1, 5 and 15 minutes', 'uptime', 'top, nproc');
M('nproc', 'show the number of CPUs', 'nproc', 'no options :: prints one number\nlscpu :: a separate command with all details', 'nproc');
M('free', 'show memory and swap', 'free [options]', '-h :: readable units\navailable :: what programs can still get', 'free -h', 'vmstat');
M('vmstat', 'show CPU, memory, swap and I/O', 'vmstat [SECONDS [TIMES]]', 'r :: processes that wait for a CPU\nb :: processes that wait for a disk\nsi, so :: swap in and swap out\nus, sy, id, wa :: CPU for programs, the kernel, nothing, and waiting for disks', 'vmstat 1 5', 'iostat, free');
M('iostat', 'show how busy the disks are', 'iostat [options] [SECONDS [TIMES]]', '-x :: more numbers, with %util and await\n-z :: leave out disks that do nothing\n-d :: only the disks', 'iostat -xz 1', 'vmstat, pidstat');
M('pidstat', 'show the use per process', 'pidstat [options] [SECONDS [TIMES]]', '-u :: CPU\n-r :: memory\n-d :: disks', 'pidstat -d 1', 'iostat, sar');
M('mpstat', 'show the use per CPU', 'mpstat [options] [SECONDS [TIMES]]', '-P ALL :: each CPU on its own line', 'mpstat -P ALL 1', 'sar');
M('sar', 'show the use from history', 'sar [options]', '-u :: CPU\n-r :: memory\n-q :: load\n-f FILE :: another day, from /var/log/sa', 'sar -u', 'iostat');
M('iotop', 'show which processes use the disks', 'iotop [options]', '-o :: only the busy ones\n-b :: print as text', 'iotop -o', 'pidstat');
M('du', 'show the size of files and directories', 'du [options] [PATH...]', '-s :: only the total\n-h :: readable units\n-x :: stay on one filesystem\n--max-depth=N, -d N :: go only N levels deep', 'du -xh --max-depth=1 / | sort -h', 'df');
M('lsof', 'x', 'x', '+L1 :: deleted files that are still open\n+D DIR, FILE :: who has it open');
M('ionice', 'show or set the disk priority', 'ionice [options] [-p PID | COMMAND]', '-c 1, 2, 3 :: realtime, best-effort, idle\n-n 0-7 :: priority in the class, 0 is the highest\n-p PID :: a running process', 'ionice -c 3 -p 2301', 'nice');
M('renice', 'change the nice value of a process', 'renice -n VALUE -p PID', '-n VALUE :: from -20 to 19, a higher one gets less CPU\n-p PID :: the process\n-u USER :: all processes of a user', 'renice -n 10 -p 2301', 'nice, ionice');
M('pidof', 'show the PID of a program', 'pidof NAME', 'no options :: prints all PIDs in one line', 'pidof sshd');
M('findmnt', 'show what is mounted', 'findmnt [options] [PATH]', '--verify :: check /etc/fstab for mistakes\n-t TYPE :: only this filesystem type', 'findmnt /data', 'mount');
M('truncate', 'x', 'x', '-s 0 :: empty the file');
M('systemctl', 'x', 'x', 'status PID :: the service of a process\nset-property UNIT MemoryMax=1G :: limit a service, for good\nset-property UNIT CPUQuota=50% :: limit its CPU\nedit UNIT :: change a unit in its own small file');

// ---------- Guide
{ const g = GUIDE.find(g => g.drills.includes(Z)); g.scenarios.push('## Send a project without node_modules', '`node_modules` is large, and `npm install` makes it again from `package.json`. Leave it out, and also `.git` and secrets in `.env`.', '```bash', 'du -sh app/* app/.git | sort -h             # what is big?', "zip -r app.zip app -x '*/node_modules/*' '*/.git/*' '*/.env'", 'unzip -l app.zip | grep -c node_modules     # must be 0', 'tar -czf app.tar.gz --exclude=node_modules --exclude=.git --exclude=.env app', '```');
g.notes.push('### Leaving things out', '| Tool | How |', '| --- | --- |', "| zip | `-x 'app/node_modules/*'` |", '| tar | `--exclude=node_modules` before the directory |', '| rsync | `--exclude=node_modules` |', '| grep -r | `--exclude-dir=node_modules` |', '| find | `-path app/node_modules -prune -o ... -print` |', '- **zip** compares the whole path. `-x node_modules` leaves nothing out', '- **tar** needs only the name. `--exclude` after the directory has no effect, and neither does a name with a slash at the end', '- Quote patterns with a star', '- Always list the archive after it: `unzip -l`, `tar -tf`',
'### Which compression?', '| Tool | Size | Speed | tar |', '| --- | --- | --- | --- |', '| gzip | good | fast | `-z` |', '| bzip2 | smaller | slow | `-j` |', '| xz | smallest | slowest | `-J` |', '| zstd | small | very fast | `--zstd` |', '- `zcat`, `bzcat` and `xzcat` print a compressed file. `zgrep`, `bzgrep` and `xzgrep` search in it', '- To extract, `tar -xf` finds out the type by itself') }
GUIDE.push(
{ t: 'Text Tools', drills: [T, F], scenarios: [
'## Who tried to log in?', 'Many failed logins are in `/var/log/secure`. Which addresses are the worst?', '```bash', "grep 'Failed password' /var/log/secure | head -3      # look at a few lines first", "grep 'Failed password' /var/log/secure | awk '{print $(NF-3)}' | sort | uniq -c | sort -rn | head", '```',
'## Change a setting on many servers', 'The same change must work in a script, so no editor.', '```bash', "grep -n '^port' app.conf                             # is the line there, and only once?", "sed 's/^port = .*/port = 9090/' app.conf | diff app.conf -   # see the change first", "sed -i.bak 's/^port = .*/port = 9090/' app.conf       # then do it, with a backup", '```',
'## Clean up old files safely', '```bash', "find /srv/files -type f -name '*.tmp' -mtime +30         # read the list first", "find /srv/files -type f -name '*.tmp' -mtime +30 -delete", '```'],
notes: [
'### Which tool for what', '| You want to | Use |', '| --- | --- |', '| pick lines | `grep` |', '| pick columns with one separator | `cut` |', '| pick columns split by spaces, or calculate | `awk` |', '| replace text, or delete lines | `sed` |', '| count equal lines | `sort` then `uniq -c` |', '| change single characters | `tr` |',
'### The line to know by heart', '```bash', "awk '{print $1}' access.log | sort | uniq -c | sort -rn | head", '```', 'Take a column, sort, count, sort by the count, show the top.',
'### sed', '```bash', "sed 's/old/new/' f       # first one on each line", "sed 's/old/new/g' f      # all of them", "sed '/^#/d' f            # delete comments", "sed -n '5,10p' f         # print lines 5 to 10", "sed -i 's/a/b/' f        # change the file itself", '```',
'### awk', '```bash', "awk '{print $2}' f                   # second column", "awk -F: '$3 >= 1000 {print $1}' f    # only some lines", "awk '{s += $3} END {print s}' f      # add up a column", "awk '{s[$1] += $3} END {for (k in s) print k, s[k]}' f   # add up for each name", '```',
'### Copies', '- `cp` makes a new file: your owner, the time of now', '- `cp -p` preserves mode, owner and time', '- `cp -a` does that for a whole directory, and links stay links', '- `cp -a dir/. other/` copies the contents, with hidden files',
'### find', '- `-mtime +7` is more than 7 days ago, `-mtime -1` is in the last day', '- `-size +100M` is larger than 100 MB', '- `-perm -4000` is at least these bits, `-perm 644` is exactly', "- `-exec cmd {} \\;` runs once for each file, `-exec cmd {} +` once for all", '- Quote patterns: `-name \'*.log\'`'] },
{ t: 'Performance Troubleshooting', drills: [P, 'Processes'], scenarios: [
'## The server is slow. The first minute', '```bash', 'uptime                        # is the load higher than the number of CPUs?', 'nproc', 'free -h                       # is there memory available? is swap in use?', 'vmstat 1 5                    # r: waiting for CPU, so: swapping, wa: waiting for disks', 'df -h                         # is a filesystem full?', 'journalctl -p err -b | tail   # what does the system say?', '```',
'## The disk is full', '```bash', 'df -h', 'du -xh --max-depth=1 / | sort -h | tail     # go down into the biggest one', 'find / -xdev -type f -size +1G', 'lsof +L1                                    # deleted files that still take space', '> /var/log/app/debug.log                    # empty a log that is in use, do not delete it', '```',
'## A service eats everything', '```bash', 'ps aux --sort=-%cpu | head', 'systemctl status PID                                   # which service is it?', 'systemctl set-property NAME.service CPUQuota=50% MemoryMax=1G', '```'],
notes: [
'### What is the problem?', '| You see | It is | Look next |', '| --- | --- | --- |', '| high load, `us` high, `id` near 0 | CPU | `ps aux --sort=-%cpu` |', '| high load, `wa` high | a disk | `iostat -x`, `pidstat -d` |', '| little `available`, `so` not 0 | memory | `ps aux --sort=-%mem` |', '| No space left on device | a full disk | `df -h`, `df -i`, `du` |',
'### Load', '- The load counts processes that run or wait, for a CPU or for a disk', '- Compare it with `nproc`. A load of 4 is full on 4 CPUs', '- Three numbers: 1, 5 and 15 minutes. If the first is the highest, it is getting worse',
'### Memory', '- Look at `available`, not at `free`. The cache is given back when needed', '- Some swap in use is fine. `si` and `so` that are not 0 for a long time are not', '- When nothing is left, the kernel kills a process: `journalctl -k | grep -i oom`',
'### For now, or for good?', '| For now | For good, in the unit under [Service] |', '| --- | --- |', '| `renice -n 10 -p PID` | `Nice=10` |', '| `ionice -c 3 -p PID` | `IOSchedulingClass=idle` |', '| `kill PID` | `systemctl disable --now NAME` |', '| | `MemoryMax=1G`, `CPUQuota=50%` |', 'After you change a unit: `systemctl daemon-reload`, then `systemctl restart NAME`.',
'### Tools', '- `sysstat` has `iostat`, `pidstat`, `mpstat` and `sar`. `sar` also shows the past', '- `tuned-adm active` and `tuned-adm recommend` for the profile'] });

// ---------- Lessons
{ const l = LESSONS.find(l => l.id === 'archive'); l.cards.push(`## Leave things out
A project can have huge directories that nobody needs in the archive, like \`node_modules\`.
\`\`\`
zip -r app.zip app -x 'app/node_modules/*'
tar -czf app.tar.gz --exclude=node_modules app
\`\`\`
**zip** compares the whole path, so \`-x node_modules\` leaves nothing out. **tar** needs only the name, but \`--exclude\` must come before the directory.

Look into the archive after it: \`unzip -l\` or \`tar -tf\`.`); l.quiz.push(['Which one leaves node_modules out?', ['tar -czf a.tgz --exclude=node_modules app', 'tar -czf a.tgz app --exclude=node_modules', 'zip -r a.zip app -x node_modules'], 'tar reads from left to right, so the exclude comes first. zip needs the whole path, with /* at the end.']); l.type.push('a22') }
LESSONS.push(
{ id: 'text', t: 'Text tools: grep, cut, sed, awk', d: T, cards: [
`## One tool, one job
Linux keeps settings and logs as plain text. Small tools each do one thing, and a pipe joins them.

| Job | Tool |
| --- | --- |
| pick lines | \`grep\` |
| pick columns | \`cut\` or \`awk\` |
| replace or delete | \`sed\` |
| sort and count | \`sort\`, \`uniq -c\` |

Build a long line step by step. Look at the output after each pipe.`,
`## Columns
\`\`\`
cut -d: -f1,7 /etc/passwd
awk -F: '{print $1, $7}' /etc/passwd
\`\`\`
**cut** needs exactly one separator. **awk** splits at any number of spaces, so it is better for the output of commands.

In awk, \`$1\` is the first column, \`$NF\` the last one, and \`NR\` the number of the line. A test in front picks lines:
\`\`\`
awk -F: '$3 >= 1000 {print $1}' /etc/passwd
\`\`\``,
`## Count things
\`\`\`
awk '{print $1}' access.log | sort | uniq -c | sort -rn | head
\`\`\`
\`uniq\` only sees equal lines that stand **next to each other**. That is why \`sort\` comes first. Then \`sort -rn\` puts the biggest count on top.`,
`## Change text
\`\`\`
sed 's/old/new/g' app.conf        # only shows it
sed -i 's/old/new/g' app.conf     # changes the file
sed -i '/^#/d' app.conf           # deletes comments
\`\`\`
Try it without \`-i\` first. \`-i.bak\` keeps the old file. Without \`g\`, only the first match on each line changes.`],
 quiz: [['Why is there a sort before uniq -c?', ['uniq only joins lines next to each other', 'uniq needs numbers', 'It makes it faster'], 'Equal lines must stand together, or they are counted apart.'],
  ['What is $NF in awk?', ['The last column', 'The number of the line', 'The file name'], 'NF is the number of columns. With the $ it is the column with that number.'],
  ['What does sed do without -i?', ['It shows the result and leaves the file alone', 'It changes the file', 'It asks you first'], 'That makes it safe to try.'],
  ['The columns are split by different numbers of spaces. What do you use?', ['awk', 'cut', 'tr -d'], 'cut sees each space as a new column.']], type: ['tx8', 'tx12', 'tx17', 'tx22'] },
{ id: 'perf', t: 'Why is the server slow?', d: P, cards: [
`## Four things can run out
A slow server is short of one of these: **CPU**, **memory**, **disk speed** or **disk space**. Find out which one first. Do not start killing processes.
\`\`\`
uptime
free -h
vmstat 1 5
df -h
\`\`\``,
`## Read the load
\`\`\`
load average: 4.96, 2.10, 0.80
\`\`\`
These are the last 1, 5 and 15 minutes. Here it is getting worse. Compare it with the number of CPUs from \`nproc\`: on 4 CPUs, a load of 5 means that something is always waiting.

The load also counts processes that wait for a **disk**. So a high load with an idle CPU is a disk problem.`,
`## Then find who
| Short of | Who is it |
| --- | --- |
| CPU | \`ps aux --sort=-%cpu\` |
| memory | \`ps aux --sort=-%mem\` |
| disk speed | \`iostat -x\`, then \`pidstat -d\` |
| disk space | \`du -xh --max-depth=1 /\` |

\`systemctl status PID\` tells you which service a process belongs to.`,
`## Fix it for good
\`kill\` and \`renice\` only help until the next start. For a service, change the service:
\`\`\`
systemctl disable --now NAME
systemctl set-property NAME MemoryMax=1G
\`\`\`
A **deleted** file keeps its space as long as a program has it open. \`lsof +L1\` shows it. Empty a log that is in use with \`> file\` instead of deleting it.`],
 quiz: [['The load is 8 on 4 CPUs, but the CPU is 90% idle. What is slow?', ['A disk', 'The CPU', 'The network card'], 'Processes that wait for a disk count in the load too. Look at wa in top.'],
  ['Which number in free -h matters?', ['available', 'free', 'shared'], 'Linux uses free memory as a cache and gives it back.'],
  ['You deleted a 50 GB log, but df still shows a full disk. Why?', ['A program still has it open', 'df needs a reboot', 'It is in the trash'], 'Restart that service. lsof +L1 shows which one.'],
  ['You kill a process and it comes back. What now?', ['Find its service with systemctl status PID', 'Use kill -9', 'Reboot'], 'systemd starts it again. Stop and disable the service.']], type: ['pf1', 'pf3', 'pf7', 'pf12'] });
{ const g = GUIDE.find(g => g.t === 'Text Tools'); g.scenarios.push('## See a project without node_modules', 'A JavaScript project can hold thousands of files in `node_modules`. Draw only your own files.', '```bash', "find . \\( -name node_modules -o -name .git \\) -prune -print -o -print | tree -a --fromfile .", "find . -name '*.js' -not -path './node_modules/*' | tree -aF --fromfile .", 'grep -rn --exclude-dir=node_modules "function myFunc" .', '```') }
}
