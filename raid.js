// Software RAID on the practice server: mdadm create, detail, fail, remove, add, stop, assemble,
// /proc/mdstat with a short rebuild, /etc/mdadm.conf at boot, and the mdmonitor service.
{
const P = Sim.prototype, now = () => Date.now();
const MIN = { 0: 2, 1: 2, 5: 3, 6: 4, 10: 4 }, DUR = { resync: 30e3, recovery: 24e3 };
const lvOf = v => { const x = String(v ?? '').toLowerCase().replace(/^raid/, ''); return x === 'mirror' ? 1 : x === 'stripe' ? 0 : x in MIN ? +x : NaN };
const tol = m => ({ 0: 0, 1: m.n - 1, 5: 1, 6: 2, 10: 1 })[m.lv];
const all = S => S.md ??= [], live = S => all(S).filter(m => !m.off);
const named = (S, p) => live(S).find(m => '/dev/' + m.name === p);
const cuu = m => m.uuid.replace(/-/g, '').padEnd(32, '0').slice(0, 32).match(/.{8}/g).join(':');
const ctime = t => { const d = new Date(t); return `${DOW[d.getDay()]} ${MON[d.getMonth()]} ${lpad(d.getDate(), 2)} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())} ${d.getFullYear()}` };
// Where a disk or partition is: its path, and its major and minor numbers.
const where = (S, c) => { for (const [i, d] of S.disks.entries()) { const maj = S.hw ? 8 : 252; if (d === c) return { path: '/dev/' + d.name, maj, min: i * 16, d }; for (const p of d.parts) if (p === c) return { path: `/dev/${d.name}${p.n}`, maj, min: i * 16 + p.n, d } } return { path: '?', maj: 0, min: 0 } };
const pth = (S, x) => where(S, x.c).path, short = (S, x) => pth(S, x).slice(5);
const act = m => m.mem.filter(x => x.st === 'active'), prog = m => m.sync ? Math.min(1, (now() - m.sync.t0) / m.sync.dur) : 1;
const lvName = m => 'raid' + m.lv, minor = m => +m.name.slice(2) || 0;
// md0 gets kernel messages as RAID 1 ("md/raid1:md0") or RAID 4/5/6 ("md/raid:md0").
const kmsg = (S, m, t) => S.jl('kernel', `md/${m.lv === 1 ? 'raid1' : m.lv === 10 ? 'raid10' : m.lv === 0 ? 'raid0' : 'raid'}:${m.name}: ${t}`);
function startRec(S, m) { if (m.dead || m.sync || !m.lv || act(m).length + m.mem.filter(x => x.st === 'rebuild').length >= m.n) return; const sp = m.mem.find(x => x.st === 'spare'); if (!sp) return; const used = new Set(m.mem.filter(x => x.st === 'active' || x.st === 'rebuild').map(x => x.slot)); let s = 0; while (used.has(s)) s++; Object.assign(sp, { st: 'rebuild', slot: s }); m.sync = { kind: 'recovery', t0: now(), dur: DUR.recovery, x: sp }; m.ev++; S.jl('kernel', `md: recovery of RAID array ${m.name}`) }
function tick(S, m) { if (!m.sync || prog(m) < 1) return; const s = m.sync; m.sync = null; if (s.x) s.x.st = 'active'; m.ev++; S.jl('kernel', `md: ${m.name}: ${s.kind} done.`); startRec(S, m) }
const tickAll = S => { for (const m of live(S)) tick(S, m); if (S.mdJ) { for (const j of S.mdJ) S.jl('kernel', j); S.mdJ = null } };
globalThis.mdDone = S => { for (const m of live(S)) if (m.sync) m.sync.t0 = -1e12; tickAll(S) };
const busy = (S, t) => { const c = t.part || t.d; return !!(c.md || c.lvm || c.os || S.vgOf?.(c.pv) || c.strat || S.mounts.some(m => m.src === t.path) || (!t.part && (S.inUse(t.d) || t.d.os))) };
const sect = t => t.part ? t.part.size : t.d.sectors;
const has = (S, t) => { const c = t.part || t.d; return c.sb ? 'raid' : c.pv ? 'an LVM2_member' : c.fs ? `a ${c.fs.type} file system` : !t.part && t.d.pt ? `a partition table (${t.d.pt})` : '' };
const take = (S, t, m) => { const c = t.part || t.d; c.fs = null; delete c.pv; delete c.sb; if (!t.part) { t.d.pt = null; t.d.parts = [] } c.md = m.name };
const bar = p => { const k = Math.floor(p * 20); return '[' + '='.repeat(k) + '>' + '.'.repeat(20 - k) + ']' };
const kib = s => Math.floor(s / 2);
const per = m => m.per, slots = m => { const r = Array(m.n).fill('_'); for (const x of act(m)) if (x.slot < m.n) r[x.slot] = 'U'; return r.join('') };

function mdstat(S) {
  tickAll(S); const L = live(S), pers = new Set(); for (const m of all(S)) (m.lv === 5 || m.lv === 6 ? ['raid6', 'raid5', 'raid4'] : [lvName(m)]).forEach(x => pers.add(x));
  let o = 'Personalities : ' + [...pers].map(x => `[${x}]`).join(' ') + '\n';
  for (const m of L) {
    const devs = [...m.mem].sort((a, b) => b.num - a.num).map(x => `${short(S, x)}[${x.num}]${x.st === 'faulty' ? '(F)' : x.st === 'spare' ? '(S)' : ''}`).join(' '), k = kib(m.size), st = `[${m.n}/${act(m).length}] [${slots(m)}]`;
    o += `${m.name} : active ${lvName(m)} ${devs}\n      ${k} blocks super 1.2 ${m.lv === 0 ? '512k chunks' : m.lv === 1 ? st : m.lv === 10 ? '512K chunks 2 near-copies ' + st : `level ${m.lv}, 512k chunk, algorithm 2 ${st}`}\n`;
    if (m.sync) { const p = prog(m), t = kib(per(m)), left = (1 - p) * m.sync.dur / 6e4; o += `      ${bar(p)}  ${m.sync.kind} = ${(p * 100).toFixed(1)}% (${Math.floor(t * p)}/${t}) finish=${left.toFixed(1)}min speed=${Math.round(t / (m.sync.dur / 1e3))}K/sec\n` }
    o += '\n';
  }
  return o + 'unused devices: <none>\n';
}
function detail(S, m, io) {
  tickAll(S); const A = act(m), sp = m.mem.filter(x => x.st === 'spare' || x.st === 'rebuild'), F = m.mem.filter(x => x.st === 'faulty'), g = b => `${(b / 2 ** 30).toFixed(2)} GiB ${(b / 1e9).toFixed(2)} GB`;
  const state = ['clean', A.length < m.n && 'degraded', m.dead && 'FAILED', m.sync?.kind === 'recovery' && 'recovering', m.sync?.kind === 'resync' && 'resyncing'].filter(Boolean).join(', '), R = n => lpad(n, 18);
  let o = `/dev/${m.name}:\n${R('Version')} : 1.2\n${R('Creation Time')} : ${ctime(m.t)}\n${R('Raid Level')} : ${lvName(m)}\n${R('Array Size')} : ${kib(m.size)} (${g(m.size * SEC)})\n` + (m.lv ? `${R('Used Dev Size')} : ${kib(per(m))} (${g(per(m) * SEC)})\n` : '') + `${R('Raid Devices')} : ${m.n}\n${R('Total Devices')} : ${m.mem.length}\n${R('Persistence')} : Superblock is persistent\n\n${R('Update Time')} : ${ctime(m.up || m.t)}\n${R('State')} : ${state}\n${R('Active Devices')} : ${A.length}\n${R('Working Devices')} : ${A.length + sp.length}\n${R('Failed Devices')} : ${F.length}\n${R('Spare Devices')} : ${sp.length}\n\n` + (m.lv === 5 || m.lv === 6 ? `${R('Layout')} : left-symmetric\n` : m.lv === 10 ? `${R('Layout')} : near=2\n` : '') + (m.lv !== 1 ? `${R('Chunk Size')} : 512K\n\n` : '') + `${R('Consistency Policy')} : resync\n\n` + (m.sync ? `${R(m.sync.kind === 'recovery' ? 'Rebuild Status' : 'Resync Status')} : ${Math.floor(prog(m) * 100)}% complete\n\n` : '') + `${R('Name')} : ${m.label}  (local to host ${S.host.split('.')[0]})\n${R('UUID')} : ${cuu(m)}\n${R('Events')} : ${m.ev}\n\n    Number   Major   Minor   RaidDevice State\n`;
  const row = (x, rd, s) => { const w = where(S, x.c); return `${lpad(x.num, 8)}${lpad(w.maj, 8)}${lpad(w.min, 8)}${lpad(rd, 8)}      ${s}   ${w.path}\n` };
  for (let s = 0; s < m.n; s++) { const x = m.mem.find(y => (y.st === 'active' || y.st === 'rebuild') && y.slot === s); o += x ? row(x, s, x.st === 'rebuild' ? 'spare rebuilding' : 'active sync') : `${lpad('-', 8)}${lpad(0, 8)}${lpad(0, 8)}${lpad(s, 8)}      removed\n` }
  for (const x of m.mem.filter(y => y.st === 'spare')) o += '\n' + row(x, '-', 'spare');
  for (const x of F) o += '\n' + row(x, '-', 'faulty');
  io.p(o.trimEnd());
}
const confNames = S => { const r = {}; for (const l of (S.read('/etc/mdadm.conf') || '').split('\n')) { const x = l.match(/^\s*ARRAY\s+(\S+).*?UUID=([0-9a-fA-F:]+)/); if (x) r[x[2].toLowerCase()] = x[1].replace(/^\/dev\/md\//, '/dev/md') } return r };
const freeName = S => { let n = 127; while (named(S, '/dev/md' + n)) n--; return 'md' + n };
function start(S, m, name) { m.off = false; m.name = name; m.mem = m.mem.filter(x => x.st !== 'faulty' && (x.c.sb === m.uuid || x.c.md === m.name)); for (const x of m.mem) { x.c.md = name; delete x.c.sb } if (m.mem.filter(x => x.st === 'rebuild').length && !m.sync) for (const x of m.mem) if (x.st === 'rebuild') x.st = 'spare'; m.ev++; startRec(S, m) }

const HELP = `mdadm is used for building, managing, and monitoring
Linux md devices (aka RAID arrays)
Usage: mdadm --create device options...
            Create a new array from unused devices.
       mdadm --assemble device options...
            Assemble a previously created array.
       mdadm --manage device options...
            make changes to an existing array.
       mdadm --detail device
            show the state of an array.`;
CMD.mdadm = function (a, io) {
  if (rootOnly(this, io, 'mdadm: must be super-user to perform this action')) return 1; tickAll(this);
  const S = this, LONG = { level: 'l', 'raid-devices': 'n', 'spare-devices': 'x', create: 'C', detail: 'D', fail: 'f', 'set-faulty': 'f', remove: 'r', add: 'a', 're-add': 'a', stop: 'S', assemble: 'A', scan: 's', run: 'R', force: 'F', examine: 'E', manage: 'm', 'zero-superblock': 'z', verbose: 'v', chunk: 'c', metadata: 'e', grow: 'G', help: 'h', query: 'Q', monitor: 'M' };
  const o = {}, ops = [], pos = []; let i = 0;
  const val = (k, v) => v ?? a[++i];
  for (; i < a.length; i++) {
    const x = a[i]; let k, v; if (/^--/.test(x)) { const [n, w] = [x.slice(2).split('=')[0], x.includes('=') ? x.slice(x.indexOf('=') + 1) : undefined]; k = LONG[n]; if (!k) { io.e(`mdadm: unrecognized option '${x}'\nUsage: mdadm --help\n  for help`); return 2 } v = w }
    else if (/^-[A-Za-z]/.test(x)) { for (let j = 1; j < x.length; j++) { const c = x[j]; if ('lnxce'.includes(c)) { o[c] = x.slice(j + 1) || a[++i]; break } if ('fra'.includes(c) && j === x.length - 1) { ops.push([c, a[++i]]); break } if (!'CDSAsRFEvGhQM'.includes(c)) { io.e(`mdadm: invalid option -- '${c}'\nUsage: mdadm --help\n  for help`); return 2 } o[c] = true } continue }
    else { if (ops.length && ops.at(-1)[1] === undefined) ops.at(-1)[1] = x; else pos.push(x); continue }
    if ('lnxce'.includes(k)) o[k] = val(k, v); else if ('fra'.includes(k)) ops.push([k, v ?? (a[i + 1] && a[i + 1][0] !== '-' ? a[++i] : undefined)]); else o[k] = true;
  }
  if (o.h) { io.p(HELP); return 0 }
  if (o.G) { io.e('mdadm: (The practice server cannot grow or reshape arrays.)'); return 1 }
  if (o.M) { io.e('mdadm: (Use the mdmonitor service: systemctl enable --now mdmonitor.)'); return 1 }
  // ---- create
  if (o.C) {
    const dev = pos.shift(); if (!dev) { io.e('mdadm: an md device must be given in this mode'); return 2 } if (!/^\/dev\/md\d+$/.test(dev)) { io.e(`mdadm: ${dev} is an invalid name for an md device.  Try /dev/md0 or /dev/md1`); return 1 }
    if (named(S, dev)) { io.e(`mdadm: cannot open ${dev}: Device or resource busy`); return 1 }
    if (o.l === undefined) { io.e('mdadm: a RAID level is needed to create an array.'); return 2 } const lv = lvOf(o.l); if (isNaN(lv)) { io.e(`mdadm: invalid raid level: ${o.l}`); return 2 }
    if (o.n === undefined) { io.e('mdadm: no raid-devices specified.'); return 2 } const n = +o.n, x = +(o.x || 0); if (!(n > 0)) { io.e(`mdadm: invalid number of raid devices: ${o.n}`); return 2 }
    if (n < MIN[lv]) { io.e(`mdadm: at least ${MIN[lv]} raid-devices needed for level ${lv}`); return 2 } if (lv === 0 && x) { io.e('mdadm: RAID0 cannot have spares'); return 2 }
    if (pos.length > n + x) { io.e(`mdadm: You have listed more devices (${pos.length}) than are in the array(${n + x})!`); return 2 } if (pos.length < n + x) { io.e("mdadm: You haven't given enough devices (real or missing) to create this array"); return 2 }
    const T = []; for (const p of pos) { const t = S.blk(p); if (!t || t.lv) { io.e(t ? `mdadm: cannot open ${p}: Device or resource busy` : `mdadm: cannot open ${p}: No such file or directory`); return 1 } if (T.some(u => (u.part || u.d) === (t.part || t.d))) { io.e(`mdadm: ${p} is listed twice`); return 1 } if (busy(S, t)) { io.e(`mdadm: cannot open ${p}: Device or resource busy`); return 1 } T.push(t) }
    const mn = Math.min(...T.map(sect)), pr = Math.floor((mn - 34816) / 1024) * 1024, size = { 0: n * pr, 1: pr, 5: (n - 1) * pr, 6: (n - 2) * pr, 10: n / 2 * pr }[lv];
    const go1 = io2 => {
      const name = dev.slice(5), m = { name, lv, n, per: pr, size, t: now(), uuid: S.newUuid(), label: `${S.host.split('.')[0]}:${minor({ name })}`, ev: 1, mem: [], fs: null };
      T.forEach((t, j) => { take(S, t, m); const spare = j >= n, last = lv === 5 && j === n - 1; m.mem.push({ c: t.part || t.d, num: lv === 5 ? (j < n - 1 ? j : j === n - 1 ? n : n + 1 + (j - n)) : j, slot: spare ? null : j, st: spare ? 'spare' : last ? 'rebuild' : 'active' }) });
      if (lv === 5) m.sync = { kind: 'recovery', t0: now(), dur: DUR.recovery, x: m.mem[n - 1] }; else if (lv) m.sync = { kind: 'resync', t0: now(), dur: DUR.resync };
      all(S).push(m); S.devs(); S.jl('kernel', `md/${lv === 1 ? 'raid1' : lv === 0 ? 'raid0' : lv === 10 ? 'raid10' : 'raid'}:${name}: raid level ${lv} active with ${act(m).length} out of ${n} devices`);
      io2.p('mdadm: Defaulting to version 1.2 metadata\nmdadm: array ' + dev + ' started.'); return 0 };
    const warn = T.map(t => [t.path, has(S, t)]).filter(w => w[1]), note = lv === 1 && !o.e;
    for (const [p, w] of warn) io.p(w === 'raid' ? `mdadm: ${p} appears to be part of a raid array:\n       level=raid? devices=? ctime=?` : `mdadm: ${p} appears to contain ${w}`);
    if (note) io.p("mdadm: Note: this array has metadata at the start and\n    may not be suitable as a boot device.  If you plan to\n    store '/boot' on this device please ensure that\n    your boot-loader understands md/v1.x metadata, or use\n    --metadata=0.90");
    if (o.R || (!warn.length && !note)) return go1(io);
    return S.ask('Continue creating array? ', (v, i2) => /^y/i.test(v.trim()) ? go1(i2) : (i2.e('mdadm: create aborted.'), 1));
  }
  // ---- information
  if (o.D && o.s) { for (const m of live(S)) io.p(`ARRAY /dev/${m.name} metadata=1.2${m.mem.some(x => x.st === 'spare') ? ' spares=' + m.mem.filter(x => x.st === 'spare').length : ''} name=${m.label} UUID=${cuu(m)}`); return 0 }
  if (o.E && o.s) { for (const m of all(S)) io.p(`ARRAY /dev/md/${m.label.split(':')[1]}  metadata=1.2 UUID=${cuu(m)} name=${m.label}`); return 0 }
  if (o.D) { if (!pos.length) { io.e('mdadm: No devices given.'); return 1 } let r = 0; for (const p of pos) { const m = named(S, S.look(p).abs); if (!m) { io.e(S.look(p).node ? `mdadm: ${p} does not appear to be an md device` : `mdadm: cannot open ${p}: No such file or directory`); r = 1; continue } detail(S, m, io) } return r }
  if (o.E) { let r = 0; for (const p of pos) { const t = S.blk(p), c = t && (t.part || t.d), m = c && all(S).find(y => y.name === c.md && !y.off || y.uuid === c.sb); if (!m) { io.e(`mdadm: No md superblock detected on ${p}.`); r = 1; continue } const me = m.mem.find(x => x.c === c), st = Array.from({ length: m.n }, (_, s) => m.mem.some(x => x.slot === s && x.st === 'active') ? 'A' : m.mem.some(x => x.slot === s && x.st === 'rebuild') ? 'R' : '.').join(''); io.p(`${p}:\n          Magic : a92b4efc\n        Version : 1.2\n     Array UUID : ${cuu(m)}\n           Name : ${m.label}  (local to host ${S.host.split('.')[0]})\n  Creation Time : ${ctime(m.t)}\n     Raid Level : ${lvName(m)}\n   Raid Devices : ${m.n}\n\n    Device Role : ${!me || me.st === 'faulty' ? 'spare' : me.st === 'spare' ? 'spare' : 'Active device ' + me.slot}\n    Array State : ${st} ('A' == active, '.' == missing, 'R' == replacing)`) } return r }
  if (o.z) { let r = 0; for (const p of [...pos, ...ops.map(x => x[1])].filter(Boolean)) { const t = S.blk(p), c = t && (t.part || t.d); if (!c) { io.e(`mdadm: Couldn't open ${p} for write - not zeroing`); r = 1 } else if (c.md) { io.e(`mdadm: Couldn't open ${p} for write - not zeroing`); r = 1 } else if (!c.sb) { io.e(`mdadm: Unrecognised md component device - ${p}`); r = 1 } else { delete c.sb; S.devs() } } return r }
  // ---- stop and assemble
  if (o.S) { const L = o.s ? live(S) : pos.map(p => named(S, S.look(p).abs) || p); if (!L.length) { io.e('mdadm: No devices given.'); return 1 } let r = 0; for (const m of L) { if (typeof m === 'string') { io.e(`mdadm: error opening ${m}: No such file or directory`); r = 1; continue } if (S.mounts.some(x => x.src === '/dev/' + m.name)) { io.e(`mdadm: Cannot get exclusive access to /dev/${m.name}:Perhaps a running process, mounted filesystem or active volume group?`); r = 1; continue } m.off = true; m.sync = null; for (const x of m.mem) { x.c.sb = m.uuid; delete x.c.md } S.devs(); io.p(`mdadm: stopped /dev/${m.name}`) } return r }
  if (o.A) {
    const conf = confNames(S); let L;
    if (o.s || !pos.length) L = all(S).filter(m => m.off).map(m => [m, conf[cuu(m)] || null]);
    else { const dev = pos.shift(), cs = pos.map(p => { const t = S.blk(p); return t && (t.part || t.d) }); if (named(S, dev)) { io.e(`mdadm: ${dev} is already in use.`); return 1 } const m = all(S).find(y => y.off && cs.some(c => c && c.sb === y.uuid)); if (!m) { io.e(`mdadm: no recogniseable superblock on ${pos[0] || dev}`); return 1 } L = [[m, dev]] }
    if (!L.length) { io.e(live(S).length ? 'mdadm: No arrays found to assemble: every array is already running.' : 'mdadm: No arrays found in config file or automatically'); return 1 }
    for (const [m, d] of L) { start(S, m, (d && !named(S, d) ? d : '/dev/' + freeName(S)).slice(5)); const A = act(m).length, sp = m.mem.filter(x => x.st === 'spare').length; io.p(`mdadm: /dev/${m.name} has been started with ${A} drive${A > 1 ? 's' : ''}${A < m.n ? ` (out of ${m.n})` : ''}${sp ? ` and ${sp} spare${sp > 1 ? 's' : ''}` : ''}.`) } S.devs(); return 0;
  }
  // ---- manage: mdadm /dev/md0 --fail /dev/sdc --remove /dev/sdc --add /dev/sde
  if (ops.length) {
    const dev = pos.shift(); if (!dev) { io.e('mdadm: an md device must be given in this mode'); return 2 } const m = named(S, S.look(dev).abs); if (!m) { io.e(S.look(dev).node ? `mdadm: ${dev} does not appear to be an md device` : `mdadm: error opening ${dev}: No such file or directory`); return 1 }
    for (const [k, p] of ops) {
      if (!p) { io.e('mdadm: no devices to manage'); return 1 }
      if (k === 'r' && /^(failed|detached)$/.test(p)) { for (const x of m.mem.filter(y => y.st === 'faulty')) { m.mem = m.mem.filter(y => y !== x); x.c.sb = m.uuid; delete x.c.md; io.p(`mdadm: hot removed ${pth(S, x)} from /dev/${m.name}`) } m.ev++; S.devs(); continue }
      const t = S.blk(p), c = t && (t.part || t.d), x = c && m.mem.find(y => y.c === c);
      if (k === 'f') {
        if (!x) { io.e(`mdadm: set device faulty failed for ${p}:  No such device`); return 1 }
        const others = act(m).filter(y => y !== x).length; if (!m.lv || (m.lv === 1 && x.st === 'active' && !others)) { io.e(`mdadm: set device faulty failed for ${p}:  Device or resource busy`); return 1 }
        if (x.st !== 'faulty') { const was = x.st; x.st = 'faulty'; x.slot = null; m.ev++; m.up = now(); if (m.sync && (m.sync.x === x || m.sync.kind === 'resync')) m.sync = null; if (was === 'active') { kmsg(S, m, `Disk failure on ${t.path.slice(5)}, disabling device.`); if (m.n - act(m).length > tol(m)) { m.dead = true; kmsg(S, m, `Cannot continue operation (${m.n - act(m).length}/${m.n} failed).`) } else kmsg(S, m, `Operation continuing on ${act(m).length} devices.`) } }
        io.p(`mdadm: set ${p} faulty in /dev/${m.name}`); startRec(S, m); continue
      }
      if (k === 'r') {
        if (!x) { io.e(`mdadm: hot remove failed for ${p}: No such device or address`); return 1 } if (x.st === 'active' || x.st === 'rebuild') { io.e(`mdadm: hot remove failed for ${p}: Device or resource busy`); return 1 }
        m.mem = m.mem.filter(y => y !== x); delete c.md; c.sb = m.uuid; m.ev++; m.up = now(); S.devs(); io.p(`mdadm: hot removed ${p} from /dev/${m.name}`); continue
      }
      // add
      if (!t || t.lv) { io.e(t ? `mdadm: Cannot open ${p}: Device or resource busy` : `mdadm: cannot find ${p}: No such file or directory`); return 1 }
      if (busy(S, t)) { io.e(`mdadm: Cannot open ${p}: Device or resource busy`); return 1 }
      if (!m.lv) { io.e(`mdadm: add new device failed for ${p} as ${m.mem.length}: Invalid argument`); return 1 }
      if (sect(t) - 34816 < per(m)) { io.e(`mdadm: ${p} not large enough to join array`); return 1 }
      const again = c.sb === m.uuid; take(S, t, m); m.mem.push({ c, num: Math.max(...m.mem.map(y => y.num), -1) + 1, slot: null, st: 'spare' }); m.ev++; m.up = now(); S.devs(); io.p(`mdadm: ${again ? 're-added' : 'added'} ${p}`); startRec(S, m);
    }
    return 0;
  }
  if (o.Q) { for (const p of pos) { const m = named(S, S.look(p).abs); io.p(m ? `${p}: ${bin(m.size * SEC)} ${lvName(m)} ${m.n} devices, ${m.mem.filter(x => x.st === 'spare').length} spares. Use mdadm --detail for more detail.` : `${p}: is not an md array`) } return 0 }
  if (!a.length) { io.e('Usage: mdadm --help\n  for help'); return 2 }
  io.e('mdadm: No devices given.'); return 2;
};

// ---- the arrays as block devices
const devs = P.devs; P.devs = function () {
  devs.call(this); const M = this.root, put = p => M.set(p, { ...mkNode('b'), m: 0o660, g: 'disk', z: 'fixed_disk_device_t', t: this.up || now() });
  for (const m of all(this)) for (const x of m.mem) { const w = where(this, x.c); if (w.d && this.dev[w.path]) this.dev[w.path] = { type: 'linux_raid_member', uuid: m.uuid, label: m.label, size: this.dev[w.path].size } }
  for (const d of this.disks || []) for (const c of [d, ...d.parts]) if (c.sb && !c.md) { const w = where(this, c), m = all(this).find(y => y.uuid === c.sb); if (this.dev[w.path] && m) this.dev[w.path] = { type: 'linux_raid_member', uuid: m.uuid, label: m.label, size: this.dev[w.path].size } }
  for (const m of live(this)) { const p = '/dev/' + m.name, f = m.fs; put(p); this.dev[p] = { type: f?.type, uuid: f?.uuid, label: f?.label, fs: f?.map, size: m.size * SEC / GiB, f }; if (f) M.set('/dev/disk/by-uuid/' + f.uuid, { ...mkNode('b'), k: 'l', m: 0o777, g: 'root', c: p, t: now() }) }
};
const blk = P.blk; P.blk = function (p) { const r = blk.call(this, p); if (r) return r; const l = this.look(p), m = l.node && named(this, l.abs); return m ? { d: { name: m.name, parts: [] }, part: m, lv: true, path: l.abs } : null };
const iu = P.inUse; P.inUse = function (d) { return iu.call(this, d) || !!d.md || !!d.parts?.some(p => p.md) };
// For lsblk: the type of a member, and the array as a child row under each member.
P.mdFs = function (c) { const m = all(this).find(y => (c.md && !y.off && y.name === c.md) || y.uuid === c.sb); return m ? { type: 'linux_raid_member', uuid: m.uuid, label: m.label } : null };
P.mdKids = function (c, pre, rows, base, sz, mp) { const m = c.md && named(this, '/dev/' + c.md); if (!m || m.mem.find(x => x.c === c)?.st === 'faulty') return; const q = '/dev/' + m.name; rows.push({ ...base, model: '', serial: '', tran: '', name: m.name, pre: pre + '└─', size: sz(m.size * SEC), type: lvName(m), mp: mp(q), fs: m.fs, mm: '9:' + minor(m), path: q }) };
// /proc/mdstat, made fresh each time it is read.
const tg = P.trigger; P.trigger = function (abs) { if (abs === '/proc/mdstat') this.root.set(abs, { k: 'f', m: 0o444, u: 'root', g: 'root', z: 'proc_t', t: now(), c: mdstat(this) }); return tg.call(this, abs) };
// At boot every array comes back. One that is not in /etc/mdadm.conf gets a name from md127 down.
const bu = P.bootUp; P.bootUp = function () { if (this.md?.length) { const conf = confNames(this); for (const m of this.md) { tick(this, m); m.sync &&= { ...m.sync, t0: now() - prog(m) * m.sync.dur }; for (const x of m.mem) { delete x.c.md; x.c.sb = m.uuid } m.off = true } for (const m of this.md) { const d = conf[cuu(m)]; start(this, m, (d && !named(this, d) ? d : '/dev/' + freeName(this)).slice(5)) } } return bu.call(this) };
// mdmonitor refuses to start without somewhere to send alerts.
const su = P.startUnit; P.startUnit = function (n) { const u = this.units[n]; if (n === 'mdmonitor' && u && !u.active && !/^\s*(MAILADDR|PROGRAM)\s+\S/m.test(this.read('/etc/mdadm.conf') || '')) { const e = 'mdadm: No mail address or alert command - not monitoring.'; u.failed = true; u.active = false; u.since = now(); this.jl('mdadm', e); this.jl('systemd', `Failed to start ${UNIT[n]}.`); return e } return su.call(this, n) };
const jc = CMD.journalctl; CMD.journalctl = function (a, io) { tickAll(this); const p = io.p; return jc.call(this, a, { ...io, p: s => p(String(s).replace(/ kernel\[\d+\]:/, ' kernel:')) }) };
UNIT.mdmonitor = 'Software RAID monitoring and management';
if (!PKG.mdadm) PKG.mdadm = { v: '4.2-14.el9_4', r: 'BaseOS', s: ['mdmonitor'], x: 'The mdadm program controls Linux md devices (software RAID arrays)' };
DEF.mdadm = { v: 'lnxCfrac', l: { level: 'l', 'raid-devices': 'n', 'spare-devices': 'x', create: 'C', fail: 'f', 'set-faulty': 'f', remove: 'r', add: 'a', detail: 'D', stop: 'S', assemble: 'A', scan: 's', run: 'R', examine: 'E', 'zero-superblock': 'z' } };
const td = tidy; tidy = function (p) { p = td(p); if (p.cmd === 'mdadm') { delete p.o.manage; delete p.o.v; delete p.o.verbose; if (typeof p.o.l === 'string') p.o.l = String(lvOf(p.o.l)) } return p };
MAN.mdadm = ['manage software RAID arrays', 'mdadm MODE DEVICE [options] [DISKS...]', '--create /dev/md0 --level=N --raid-devices=N DISKS :: build an array (short: -C -l -n)\n--spare-devices=N :: how many of the DISKS are hot spares (-x)\n--detail /dev/md0 :: state, size and every disk (-D)\n--detail --scan :: one ARRAY line per array, for /etc/mdadm.conf (-Ds)\nMD --fail DISK :: mark a disk as failed (-f)\nMD --remove DISK :: take a failed or spare disk out (-r)\nMD --add DISK :: add a disk: it rebuilds, or waits as a spare (-a)\n--stop /dev/md0 :: stop an array that is not mounted (-S)\n--assemble --scan :: start the arrays again (-As)\n--examine DISK :: the RAID superblock on a disk (-E)\n--zero-superblock DISK :: wipe the RAID superblock of a disk that left an array', 'mdadm --create /dev/md0 --level=5 --raid-devices=3 /dev/sdb /dev/sdc /dev/sdd', 'cat, lsblk, mkfs.xfs'];
}
// ---- RAID lessons, drills, a guide page and Feed cards
{
const C = 'RAID', A = (id, t, s, w, alt = []) => TASKS.push({ id, c: C, t, s, w, run: false, a: [s, ...alt].map(x => split(x).map(y => ({ ...parse(y), ok: '' }))) });
A('md1', 'Show the state of every software RAID array.', 'cat /proc/mdstat', 'Each U is a working disk and _ a missing one. (F) marks a failed disk, (S) a spare.');
A('md2', 'Create the RAID 1 array /dev/md0 from /dev/sdb and /dev/sdc.', 'mdadm --create /dev/md0 --level=1 --raid-devices=2 /dev/sdb /dev/sdc', 'RAID 1 asks "Continue creating array?" about boot devices. Answer y.', ['mdadm -C /dev/md0 -l 1 -n 2 /dev/sdb /dev/sdc', 'mdadm --create /dev/md0 --level=raid1 --raid-devices=2 /dev/sdb /dev/sdc', 'mdadm --create /dev/md0 -l 1 -n 2 /dev/sdb /dev/sdc']);
A('md3', 'Create the RAID 5 array /dev/md0 from /dev/sdb, /dev/sdc and /dev/sdd.', 'mdadm --create /dev/md0 --level=5 --raid-devices=3 /dev/sdb /dev/sdc /dev/sdd', 'You can use it at once. /proc/mdstat shows recovery until the parity is built.', ['mdadm -C /dev/md0 -l 5 -n 3 /dev/sdb /dev/sdc /dev/sdd', 'mdadm --create /dev/md0 --level=raid5 --raid-devices=3 /dev/sdb /dev/sdc /dev/sdd', 'mdadm --create /dev/md0 -l 5 -n 3 /dev/sdb /dev/sdc /dev/sdd']);
A('md4', 'Create the RAID 5 array /dev/md0 from /dev/sdb, /dev/sdc and /dev/sdd, with /dev/sde as a hot spare.', 'mdadm --create /dev/md0 --level=5 --raid-devices=3 --spare-devices=1 /dev/sdb /dev/sdc /dev/sdd /dev/sde', 'The disks after the first three become spares. A spare starts a rebuild on its own when a disk fails.', ['mdadm -C /dev/md0 -l 5 -n 3 -x 1 /dev/sdb /dev/sdc /dev/sdd /dev/sde']);
A('md5', 'Show everything about the array /dev/md0: its state and each disk.', 'mdadm --detail /dev/md0', 'Read State first: clean, or degraded. The table at the bottom shows which disk is which.', ['mdadm -D /dev/md0']);
A('md6', 'Mark /dev/sdc as failed in /dev/md0.', 'mdadm /dev/md0 --fail /dev/sdc', 'Do this when SMART says a disk is dying but the kernel has not dropped it yet. Then you can remove it.', ['mdadm /dev/md0 -f /dev/sdc', 'mdadm --manage /dev/md0 --fail /dev/sdc']);
A('md7', 'Take the failed disk /dev/sdc out of /dev/md0.', 'mdadm /dev/md0 --remove /dev/sdc', 'Only a failed or spare disk can be removed. A working disk says Device or resource busy.', ['mdadm /dev/md0 -r /dev/sdc', 'mdadm --manage /dev/md0 --remove /dev/sdc']);
A('md8', 'Add the new disk /dev/sde to the degraded array /dev/md0.', 'mdadm /dev/md0 --add /dev/sde', 'The rebuild starts at once. In a healthy array the disk waits as a spare.', ['mdadm /dev/md0 -a /dev/sde', 'mdadm --manage /dev/md0 --add /dev/sde']);
A('md9', 'Save the running arrays to /etc/mdadm.conf, so they keep their names at boot.', 'mdadm --detail --scan >> /etc/mdadm.conf', 'Without it an array can come back as /dev/md127.', ['mdadm -Ds >> /etc/mdadm.conf']);
A('md10', 'Stop the array /dev/md0. It is not mounted.', 'mdadm --stop /dev/md0', 'A mounted array cannot be stopped. Unmount it first.', ['mdadm -S /dev/md0']);
A('md11', 'Start every stopped array again.', 'mdadm --assemble --scan', 'mdadm finds the arrays from the superblocks on the disks and the names in /etc/mdadm.conf.', ['mdadm -As']);
A('md12', 'Format the array /dev/md0 with XFS.', 'mkfs.xfs /dev/md0', 'An array is formatted like a disk. Mount it, or make it an LVM physical volume.', ['mkfs -t xfs /dev/md0']);
A('md13', 'Wipe the RAID superblock from /dev/sdc, a disk that left an array.', 'mdadm --zero-superblock /dev/sdc', 'Otherwise the disk still says linux_raid_member, and mdadm may put it back into an array.');

const R = (S, ...c) => { emptyDisks(S, 5, 20, 'sd'); S.addPkg('mdadm'); S.syncDisks(); for (const x of c) { S.run(x); mdDone(S) } S.pending = null };
const mk5 = ['mdadm --create /dev/md0 --level=5 --raid-devices=3 /dev/sdb /dev/sdc /dev/sdd', 'mkfs.xfs -q /dev/md0', 'mkdir -p /data'];
const L = [
{ id: 'raid1', t: 'RAID 1: Levels, and why', d: C, try: true, readyFn: S => R(S, ...mk5, 'mount /dev/md0 /data'), tryNote: 'md0 is a working RAID 5 of sdb, sdc and sdd, mounted at /data. sde and sdf are empty.', cards: [
`## Many disks as one
RAID puts several disks together, so that one can fail without losing data, or so they are faster.
| Level | Disks | Survives | Usable |
| --- | --- | --- | --- |
| 0 | 2+ | nothing | all |
| 1 | 2 | 1 failure | half |
| 5 | 3+ | 1 failure | all but 1 |
| 6 | 4+ | 2 failures | all but 2 |
| 10 | 4+ | 1 per mirror pair | half |
RAID is **not a backup**: a deleted file is deleted on every disk.`,
`## How much space?
Count in disks of the same size:
\`\`\`
RAID 1:  2 × 4 TB  →  4 TB
RAID 5:  4 × 4 TB  → 12 TB
RAID 6:  4 × 4 TB  →  8 TB
RAID 10: 4 × 4 TB  →  8 TB
\`\`\`
Mixed sizes? Every disk counts as the smallest one.`,
`## Failure and rebuild
@art raid
When a disk fails, the array is **degraded** but still works. Replace the disk and it **rebuilds**, which takes hours on big disks. A second failure during a rebuild loses RAID 5. That is why big arrays use RAID 6.
A **hot spare** is an extra disk that starts the rebuild on its own.`,
`## Hardware or software RAID
A **RAID card** does the work and shows Linux one disk. **Software RAID** is done by Linux with \`mdadm\`, and the array is \`/dev/md0\`.
\`\`\`
cat /proc/mdstat
lsblk
\`\`\`
> \`[UUU]\` means all three disks work. \`[UU_]\` means one is missing: degraded.`],
 quiz: [['4 disks of 4 TB in RAID 5. How much is usable?', ['12 TB', '8 TB', '16 TB'], 'RAID 5 keeps one disk of parity: 3 × 4 TB.'],
  ['Which level survives any two failed disks?', ['RAID 6', 'RAID 5', 'RAID 10'], 'RAID 6 has two parity blocks. RAID 10 survives two only if they are in different pairs.'],
  ['Is RAID a backup?', ['No: a deleted file is gone on every disk', 'Yes, with RAID 1', 'Yes, with RAID 6'], 'RAID protects against a failed disk, not against mistakes.'],
  ['/proc/mdstat shows [UU_]. What does it mean?', ['One of three disks is missing: degraded', 'All disks are fine', 'The array is stopped'], 'Each U is a working disk, and _ is a missing one.'],
  ['RAID 0 with 2 disks, and one fails. What is left?', ['Nothing: all data is lost', 'Half of the files', 'Everything, but slower'], 'RAID 0 spreads every file over both disks and keeps no copy.']], type: ['md1'] },
{ id: 'raid2', t: 'RAID 2: Build an array with mdadm', d: C, try: true, readyFn: S => R(S), tryNote: 'This server has five empty 20 GiB disks, sdb to sdf.', cards: [
`## The whole way
\`\`\`
mdadm --create /dev/md0 --level=5 --raid-devices=3 /dev/sdb /dev/sdc /dev/sdd
cat /proc/mdstat
mkfs.xfs /dev/md0
mkdir /data
mount /dev/md0 /data
\`\`\`
1. three disks become one array
2. you check that it runs
3. a filesystem goes on the array
4. it gets a mount point and is mounted

The next cards go through it.`,
`## --create, word by word
\`\`\`
mdadm --create /dev/md0 --level=5 --raid-devices=3 /dev/sdb /dev/sdc /dev/sdd
\`\`\`
| Part | Means |
| --- | --- |
| \`--create /dev/md0\` | the new array |
| \`--level=5\` | RAID 5 |
| \`--raid-devices=3\` | it has 3 disks |
| the rest | which disks |
Short: \`mdadm -C /dev/md0 -l 5 -n 3 ...\`. For RAID 1 mdadm asks **Continue creating array?** Answer \`y\`.`,
`## Watch it build
\`\`\`
cat /proc/mdstat
\`\`\`
A new RAID 5 shows \`[UU_]\` and **recovery** at first: it is computing the parity. That is normal. You can already use it, and \`[UUU]\` comes when it is done.
> RAID 1 shows \`resync\` instead, while it copies the first disk to the second.`,
`## Look closer
\`\`\`
mdadm --detail /dev/md0
lsblk
\`\`\`
\`--detail\` shows the level, the size, the **State** and a table of the disks. \`lsblk\` shows \`md0\` under each of its disks, with the type raid5.`,
`## A spare from the start
\`\`\`
mdadm --create /dev/md1 --level=1 --raid-devices=2 --spare-devices=1 /dev/sde /dev/sdf ...
\`\`\`
With \`--spare-devices=1\`, the last disk listed waits as a **hot spare**, marked \`(S)\` in \`/proc/mdstat\`. Here you would need a third free disk.
> mdadm will not use a disk that is mounted or in use: **Device or resource busy**.`],
 quiz: [['Which option sets the number of disks in the array?', ['--raid-devices', '--level', '--spare-devices'], '--raid-devices, or -n. --level is the RAID level.'],
  ['A new RAID 5 shows [UU_] and recovery. What do you do?', ['Nothing: it is building the parity', 'Replace the third disk', 'Create it again'], 'The third U comes when the parity is built. The array works meanwhile.'],
  ['What is the array called after mdadm --create /dev/md0 ...?', ['/dev/md0', '/dev/sdb', '/dev/mapper/md0'], 'You choose the name in the command.'],
  ['Which command shows the State and every disk of md0?', ['mdadm --detail /dev/md0', 'mdadm --scan', 'lsblk -f'], '--detail, or -D.']], type: ['md2', 'md3', 'md4', 'md5', 'md12'] },
{ id: 'raid3', t: 'RAID 3: A disk fails', d: C, try: true, readyFn: S => { R(S, ...mk5, 'mount /dev/md0 /data', 'echo "invoice data" > /data/report.txt', 'mdadm /dev/md0 --fail /dev/sdc') }, tryNote: 'md0 is a RAID 5 of sdb, sdc and sdd, mounted at /data. sdc has failed. sde and sdf are new, empty disks.', cards: [
`## Spot it
\`\`\`
cat /proc/mdstat
mdadm --detail /dev/md0
ls /data
\`\`\`
\`sdc[1](F)\` is the failed disk, and \`[3/2] [U_U]\` says two of three work. \`--detail\` says **degraded**. The files are all still there.`,
`## Replace the disk
\`\`\`
mdadm /dev/md0 --remove /dev/sdc
mdadm /dev/md0 --add /dev/sde
\`\`\`
1. take the failed disk out of the array
2. swap it in the server
3. add the new disk

If the kernel has not marked the disk failed yet, for example when only SMART warns, run \`mdadm /dev/md0 --fail /dev/sdc\` first.`,
`## Watch the rebuild
\`\`\`
cat /proc/mdstat
\`\`\`
**recovery** with a percentage and **finish** shows the time left. Here it takes half a minute; on big disks it takes hours.
> Don't touch the other disks until it is done. Another failure now loses RAID 5.`,
`## Add a hot spare
\`\`\`
mdadm /dev/md0 --add /dev/sdf
cat /proc/mdstat
\`\`\`
In a healthy array a new disk waits as a spare: \`sdf[5](S)\`. Fail another disk and watch the spare take over:
\`\`\`
mdadm /dev/md0 --fail /dev/sdb
cat /proc/mdstat
\`\`\``,
`## Which disk do I pull?
Names like sdc can change. On a real server, find the **serial number** and match it with the label on the disk:
\`\`\`
lsblk -d -o NAME,SIZE,SERIAL
\`\`\`
> The virtual disks here have no serial. The Hardware lesson "Disks and bays" has a server where they do.`],
 quiz: [['mdstat shows sdc[1](F). What is sdc?', ['A failed disk', 'A spare', 'A disk being rebuilt'], '(F) means failed, (S) means spare.'],
  ['What comes before --add, to replace a failed disk?', ['mdadm /dev/md0 --remove /dev/sdc', 'mdadm --stop /dev/md0', 'umount /data'], 'Take the failed disk out, swap it, add the new one. The array stays mounted.'],
  ['You run --remove on a working disk. What happens?', ['Device or resource busy: nothing changes', 'It is removed and the array is degraded', 'The array stops'], 'Only failed or spare disks can be removed. Mark it failed first if you really mean it.'],
  ['You add a disk to a healthy array. What does it become?', ['A hot spare', 'A fourth working disk', 'Nothing until a reboot'], 'It waits, marked (S), and starts a rebuild on its own when a disk fails.']], type: ['md6', 'md7', 'md8', 'md1'] },
{ id: 'raid4', t: 'RAID 4: Keep it after a reboot', d: C, try: true, readyFn: S => R(S, ...mk5), tryNote: 'md0 is a new RAID 5 of sdb, sdc and sdd with an XFS filesystem. It is not in /etc/mdadm.conf or /etc/fstab yet.', cards: [
`## Save the array
\`\`\`
mdadm --detail --scan >> /etc/mdadm.conf
cat /etc/mdadm.conf
\`\`\`
One **ARRAY** line per array, with its UUID. At boot the arrays start anyway, but one that is not in this file can come back as **/dev/md127**.`,
`## Mount it at boot
\`\`\`
blkid /dev/md0
vim /etc/fstab
\`\`\`
The line, with the filesystem UUID from blkid:
\`\`\`
UUID=... /data xfs defaults 0 0
\`\`\`
Then \`mount -a\` and \`findmnt /data\`.
> Use the UUID that \`blkid /dev/md0\` shows. The UUID in mdadm.conf is the array's, not the filesystem's.`,
`## Test with a reboot
\`\`\`
reboot
cat /proc/mdstat
findmnt /data
\`\`\`
md0 is back under its own name, and /data is mounted. Try it once without the ARRAY line: \`md127\` appears instead.`,
`## Get told when a disk fails
\`\`\`
echo "MAILADDR root" >> /etc/mdadm.conf
systemctl enable --now mdmonitor
\`\`\`
mdmonitor watches the arrays and sends a mail when a disk fails. Without a MAILADDR line it refuses to start.`,
`## Take an array apart
\`\`\`
umount /data
mdadm --stop /dev/md0
mdadm --zero-superblock /dev/sdb /dev/sdc /dev/sdd
\`\`\`
Then remove its lines from /etc/mdadm.conf and /etc/fstab. Without \`--zero-superblock\` the disks still say they belong to an array.`],
 quiz: [['After a reboot the array is /dev/md127. Why?', ['It is not in /etc/mdadm.conf', 'A disk failed', 'mdmonitor is not running'], 'Save it with mdadm --detail --scan >> /etc/mdadm.conf.'],
  ['Which UUID goes in /etc/fstab?', ['The filesystem UUID from blkid /dev/md0', 'The UUID in /etc/mdadm.conf', 'The UUID of /dev/sdb'], 'fstab mounts a filesystem. The mdadm.conf UUID names the array.'],
  ['mdmonitor fails to start. What is missing?', ['A MAILADDR line in /etc/mdadm.conf', 'The mdadm package', 'A hot spare'], 'It needs somewhere to send its alerts.'],
  ['mdadm --stop says it cannot get exclusive access. Why?', ['The array is still mounted', 'The array is degraded', 'mdadm.conf is missing'], 'Unmount it first.']], type: ['md9', 'md10', 'md11', 'md13'] },
];
for (const l of L) LESSONS.push(l);
if (typeof GUIDE !== 'undefined') { const i = GUIDE.findIndex(g => /^LVM/.test(g.t)); GUIDE.splice(i + 1, 0, { t: 'Software RAID', drills: [C], scenarios: [
'## A disk of the RAID failed', '`/proc/mdstat` shows `sdc[1](F)` and `[U_U]`. The new disk is `/dev/sde`.', '```bash', 'cat /proc/mdstat', 'mdadm /dev/md0 --remove /dev/sdc', '# swap the disk', 'mdadm /dev/md0 --add /dev/sde', 'cat /proc/mdstat                    # recovery = ..%', '```', '**Check:** `[UUU]` once the rebuild is done.', '> **Watch out:** if the disk is only failing and not marked (F) yet, run `mdadm /dev/md0 --fail /dev/sdc` first.',
'## A mirror for /data', '```bash', 'mdadm --create /dev/md0 --level=1 --raid-devices=2 /dev/sdb /dev/sdc', 'mkfs.xfs /dev/md0', 'mkdir /data', 'mdadm --detail --scan >> /etc/mdadm.conf', 'echo "UUID=$(blkid -s UUID -o value /dev/md0) /data xfs defaults 0 0" >> /etc/fstab', 'mount -a', '```', '**Check:** `findmnt /data`, then a reboot.', '> **Watch out:** answer `y` to "Continue creating array?". It only warns about booting from the array.',
'## After a reboot the array is md127', 'fstab says `/dev/md0`, so /data fails to mount.', '```bash', 'cat /proc/mdstat                    # md127 : active raid1 ...', 'mdadm --stop /dev/md127', 'mdadm --assemble /dev/md0 /dev/sdb /dev/sdc', 'mdadm --detail --scan >> /etc/mdadm.conf', '```', '**Check:** reboot, and `cat /proc/mdstat` shows md0.', '> **Watch out:** use `UUID=` in fstab too. Then the name of the array does not matter for mounting.'],
 notes: ['```bash', 'cat /proc/mdstat', 'mdadm --detail /dev/md0', 'mdadm --create /dev/md0 --level=5 --raid-devices=3 --spare-devices=1 /dev/sd{b,c,d,e}', 'mdadm /dev/md0 --fail /dev/sdc --remove /dev/sdc', 'mdadm /dev/md0 --add /dev/sde', 'mdadm --detail --scan >> /etc/mdadm.conf', 'mdadm --stop /dev/md0', 'mdadm --assemble --scan', 'mdadm --zero-superblock /dev/sdc', '```'] }) }
if (typeof FEED_PUZ !== 'undefined') FEED_PUZ.push({ id: 'p25', c: C, steps: [['cat /proc/mdstat', ['Personalities : [raid6] [raid5] [raid4]', 'md0 : active raid5 sdd[2] sdc[1](F) sdb[0]', '      41908224 blocks super 1.2 level 5, 512k chunk, algorithm 2 [3/2] [U_U]', '', 'unused devices: <none>']], ['lsblk -d -o NAME,SIZE', ['NAME SIZE', 'sda   20G', 'sdb   20G', 'sdc   20G', 'sdd   20G', 'sde   20G']]], clue: [0, 1], n: { '0.1': 'sdc is (F): failed', '0.2': '[U_U]: degraded, still working', '1.5': 'sde is new and empty' }, q: "What's the fix?", o: ['mdadm /dev/md0 --remove /dev/sdc, then --add /dev/sde', 'mdadm --create /dev/md0 again, with sde', 'mkfs.xfs /dev/md0, then restore the backup'], a: 0, w: 'The array still works. Remove the failed disk, add the new one, and it rebuilds while in use.' },
 { id: 'p26', c: C, steps: [['systemctl --failed', ['  UNIT       LOAD   ACTIVE SUB    DESCRIPTION', '● data.mount loaded failed failed /data']], ['journalctl -u data.mount -n 1', ['mount[640]: mount: /data: special device /dev/md0 does not exist.']], ['cat /proc/mdstat', ['Personalities : [raid1]', 'md127 : active raid1 sdc[1] sdb[0]', '      20954112 blocks super 1.2 [2/2] [UU]']]], clue: [2, 1], n: { '1.0': 'fstab asks for md0', '2.1': 'the mirror came back as md127' }, q: 'What went wrong?', o: ['The array is not in /etc/mdadm.conf, so it came back as md127', 'A disk of the mirror failed', 'The XFS filesystem is damaged'], a: 0, w: 'Save it with mdadm --detail --scan >> /etc/mdadm.conf, and use UUID= in fstab so the name does not matter.' });
if (typeof FEED_OUT !== 'undefined') FEED_OUT.push({ id: 'o31', c: C, cmd: 'cat /proc/mdstat', out: 'md0 : active raid1 sdc[1] sdb[0]\n      20954112 blocks super 1.2 [2/2] [UU]\n      [=====>...............]  resync = 27.4% (5741504/20954112) finish=1.3min', q: 'Can you put a filesystem on md0 now?', o: ['Yes: it works while it syncs', 'No: wait for the resync', 'No: one disk is missing'], a: 0, w: 'The mirror copies in the background. [UU] says both disks are there.' });
if (typeof FEED_BAD !== 'undefined') FEED_BAD.push({ id: 'b41', ctx: 'md0 is RAID 5. sdc already failed.', cmd: 'mdadm /dev/md0 --fail /dev/sdb', bad: true, w: 'sdb is one of the two disks still working. A second failure loses RAID 5.' },
 { id: 'b42', ctx: 'md0 is degraded. sde is a new, empty disk.', cmd: 'mdadm /dev/md0 --add /dev/sde', bad: false, w: 'The new disk joins the array and the rebuild starts.' });
}
