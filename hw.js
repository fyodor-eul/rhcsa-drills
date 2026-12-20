// The hardware of a simulated server, and the jobs on it. Every move is an action, so it can be saved and replayed.
const PARTS = {
  hdd2t: { t: '2 TB hard disk', l: ['3.5 inch', 'SATA 6 Gb/s', '7200 rpm', '2 TB'], w: 3.5, plug: 'sata', sectors: 3907029168, rota: true, model: 'HD-2000S 3.5', serial: 'H2K7731' },
  sas960: { t: '960 GB SAS SSD', l: ['2.5 inch', 'SAS 12 Gb/s', 'flash', '960 GB'], w: 2.5, plug: 'sas', sectors: 1875385008, model: 'SSD-960A', serial: 'A960214' },
  ssd120: { t: '120 GB SSD', l: ['2.5 inch', 'SATA 6 Gb/s', 'flash', '120 GB'], w: 2.5, plug: 'sata', sectors: 234441648, model: 'SSD-120S', serial: 'S120882' },
  nvme1t: { t: '1 TB NVMe SSD', l: ['M.2 2280', 'NVMe, PCIe 4.0 x4', 'flash', '1 TB'], w: 0, plug: 'm2', sectors: 1953525168, model: 'SSD-1000N', serial: 'N1T0456' },
  ssd480: { t: '480 GB SSD', l: ['2.5 inch', 'SATA 6 Gb/s', 'flash', '480 GB'], w: 2.5, plug: 'sata', sectors: 937703088, model: 'SSD-480S', serial: 'S480317' },
};
const SLIP = { strap: 'You touched parts without the wrist strap.', cord: 'You worked inside while the power cord was still plugged in.' };
// bay[i]: a disk with port (data cable) and pw (power lead)
class Hw {
  constructor(S, o) { this.S = S; this.on = true; this.cord = true; this.cover = true; this.strap = false; this.slips = new Set(); this.fail = null; this.shelf = o.shelf.slice(); this.bay = [null, null, null, null]; this.bay[0] = Object.assign(S.os, { port: 0, pw: true, label: 'System disk, 120 GB SATA SSD' }) }
  links() { return [0, 1, 2, 3].map(p => this.bay.find(d => d && d.port === p && d.pw) || null) }
  seen() { return this.on || !this.was ? (this.was = this.links().filter(Boolean)) : this.was }
  touch() { if (!this.strap) this.slips.add('strap'); if (this.cord) this.slips.add('cord') }
  // Returns what the person sees. ok: it worked.
  do(a, S) {
    const r = this.act(a, S); if (r.ok) this.last = a; return r;
  }
  act([k, x, y], S) {
    const no = m => ({ m }), ok = (m, e = {}) => ({ ok: true, m, ...e }), old = this.slips.size, worked = (m, e) => { this.touch(); const n = [...this.slips].slice(old); return ok(n.length ? n.map(s => 'Slip: ' + SLIP[s]).join(' ') + ' ' + m : m, { ...e, slip: n.length > 0 }) }, dead = m => { this.fail = m; return { ok: true, fail: true, m } };
    if (this.fail) return no('This ticket has failed. Start over.');
    if (k === 'strap') { this.strap = !this.strap; return ok(this.strap ? 'The strap is on your wrist and clipped to the metal case. Static now goes to the case, not into the parts.' : 'You took the strap off.') }
    if (k === 'cord') { if (this.on) { this.on = false; this.cord = false; return dead('You pulled the power cord out of a running server. Linux had no time to write its data to the disk. Shut it down from the terminal first.') } this.cord = !this.cord; return ok(this.cord ? 'The power cord is in. A small light on the board shows standby power.' : 'The power cord is out. The server has no power at all now.') }
    if (k === 'cover') { if (this.on) return dead('You opened a server while it was running. This model is not made for that: fans turn and the board has power. Shut it down first.'); if (this.cover) { this.cover = false; return ok('The cover is off. You see four drive bays, the board with its SATA ports, and the power supply.') } this.cover = true; return ok('The cover is back on.') }
    if (k === 'power') {
      if (this.on) { this.on = false; return ok('A short press asks Linux to shut down, like poweroff. The server is off.', { off: true }) } if (!this.cord) return no('Nothing happens. It has no power.'); if (!this.cover) return no('It beeps and stays off. This model does not start without its cover.');
      if (!this.links().some(d => d?.os)) return no('The fans start, then the screen says: No bootable device. You switch it off again. The disk with RHEL on it is not connected.'); this.on = true; S.bootUp(); return ok('The server starts.', { boot: true });
    }
    if (this.cover) return no('The cover is in the way.');
    if (k === 'fit') { const p = PARTS[x], i = this.shelf.indexOf(x); if (i < 0) return no('That part is not on the shelf.'); if (p.plug === 'm2') return no('This is a small card for an M.2 slot. The board has no such slot, and a bay cannot hold it.'); if (this.bay[y]) return no('There is already a disk in this bay.'); if (p.w === 3.5) return no('It does not go in. The disk is 3.5 inches wide, and these bays are made for 2.5 inch.'); this.shelf.splice(i, 1); this.bay[y] = { id: x, sectors: p.sectors, model: p.model, serial: p.serial, rota: !!p.rota, tran: 'sata', pt: null, parts: [], fs: null, plug: p.plug, label: p.t, port: null, pw: false, ...(this.keep?.[x] || {}) }; return worked(`The ${p.t} clicks into bay ${y + 1}. It has two connectors at the back: one for data, one for power.`) }
    const d = this.bay[x];
    if (k === 'data') { if (!d) return no('There is no disk in that bay.'); if (d.port !== null) return no('This disk already has a data cable.'); if (d.plug === 'sas') return no('The SATA cable does not go on. This is a SAS connector, with no gap between data and power. It needs a SAS controller, and this server has none.'); if (this.bay.some(b => b && b.port === y)) return no(`Port SATA${y} is already in use.`); d.port = y; return worked(`Data cable connected: bay ${x + 1} to SATA${y}.`) }
    if (k === 'lead') { if (!d) return no('There is no disk in that bay.'); if (d.pw) return no('This disk already has power.'); d.pw = true; return worked(`Power lead connected to bay ${x + 1}.`) }
    if (k === 'undata') { if (!d || d.port === null) return no('No data cable there.'); d.port = null; return worked(`You unplugged the data cable from bay ${x + 1}.`) }
    if (k === 'unlead') { if (!d || !d.pw) return no('No power lead there.'); d.pw = false; return worked(`You unplugged the power lead from bay ${x + 1}.`) }
    if (k === 'pull') { if (!d) return no('This bay is empty.'); if (d.port !== null || d.pw) return no('Its cables hold it. Unplug them first.'); if (d.os) return no('This is the disk with RHEL on it. It stays.'); this.bay[x] = null; this.shelf.push(d.id); (this.keep ??= {})[d.id] = { pt: d.pt, parts: d.parts, fs: d.fs }; return worked(`You put the ${d.label} back on the shelf.`) }
    return no('Nothing happens.');
  }
}
// ---------- The job
{
const G4 = 400e9, fresh = S => S.hw.bay.find(d => d && !d.os && d.sectors * SEC >= G4 && !d.rota), live = S => { const d = fresh(S); return d && S.disks.includes(d) && S.hw.on ? d : null };
const onNew = (S, src) => { const d = live(S), t = S.blk(src); return d && t?.part && t.d === d ? t : null }, data = S => S.mounts.find(m => m.dir === '/data');
const name = S => '/dev/' + (live(S)?.name || 'sdb'), P1 = S => { const d = live(S); return d?.parts[0] ? `/dev/${d.name}${d.parts[0].n}` : name(S) + '1' }, line = S => S.fstab().find(e => !e.bad && e.dir.replace(/(.)\/$/, '$1') === '/data');
const good = S => { const d = live(S); return d?.parts.find(p => p.size * SEC >= G4) };
LABS.unshift({
  id: 'h-disk', t: 'Add a disk to a server', d: 'Hardware', host: 'db01', sim: true, hw: true, goals: {}, req: [],
  text: 'Ticket: the database on db01 needs its own disk, at least 400 GB. It reads and writes many small pieces all day, so it must be flash, not a hard disk.\nFit a disk from the shelf. Then give it one partition with XFS, mounted at /data.\nTap Server below to go to the machine. Look at what is in it before you switch it off.',
  setup(S) { S.os = osDisk(S, { sectors: 234441648, model: 'SSD-120S', serial: 'S120107', tran: 'sata' }); S.os.parts[1].lvm[0].g = 104; S.os.parts[1].lvm[1].g = 4; S.hw = new Hw(S, { shelf: ['hdd2t', 'sas960', 'ssd120', 'nvme1t', 'ssd480'] }) },
  checks: [
    ['Linux sees a new flash disk of at least 400 GB', S => !!live(S)],
    ['It has a partition of at least 400 GB', S => !!good(S)],
    ['The partition has an XFS filesystem', S => good(S)?.fs?.type === 'xfs'],
    ['It is mounted at /data, and writable', S => { const m = data(S), t = m && onNew(S, m.src); return !!t && t.part === good(S) && m.type === 'xfs' && m.opts[0] === 'rw' }],
    ['/etc/fstab finds it by UUID or label, not by a name like /dev/sdb1', S => { const e = line(S), d = e && S.findDev(e.src); return !!d && /^(UUID|LABEL)=|^\/dev\/disk\/by-uuid\//.test(e.src) && !!onNew(S, d[0]) }],
  ],
  steps: [
    [S => !S.hw.on || !!live(S), 'See what is there now: lsblk -d -o NAME,SIZE,ROTA,TRAN. TRAN is how the disk connects, and ROTA 1 means a spinning disk. Then shut the server down from here.', 'poweroff'],
    [S => S.hw.on || !S.hw.cord || !!fresh(S)?.pw, 'It is off, but the board still has standby power. What gives it that?', 'Tap Power cord to pull it out.'],
    [S => S.hw.on || S.hw.strap || !!fresh(S)?.pw, 'Your body can carry static that kills a chip. Protect the parts.', 'Tap Wrist strap.'],
    [S => S.hw.on || !S.hw.cover || (!!fresh(S)?.pw && fresh(S).port !== null), 'You have to get inside.', 'Tap Cover.'],
    [S => !!fresh(S), 'Read the labels. Three things must fit: the width of the bay, the connector on the board, and what the ticket asks for.', 'Tap the 480 GB SSD, then an empty bay.'],
    [S => fresh(S)?.port != null, 'The disk is in its bay, but nothing connects it to the board.', 'Tap Data cable, then the new disk, then a free SATA port.'],
    [S => !!fresh(S)?.pw, 'It also needs power.', 'Tap Power lead, then the new disk.'],
    [S => S.hw.on || S.hw.cover, 'Close the server.', 'Tap Cover.'], [S => S.hw.on || S.hw.cord, 'Give it power again.', 'Tap Power cord.'], [S => S.hw.on && !!live(S), 'Start it.', 'Tap Power button.'],
    [S => live(S)?.pt, 'Find the new disk with lsblk. It has no partitions yet, so first write an empty partition table. GPT is the modern type.', S => `parted ${name(S)} mklabel gpt`],
    [S => !!good(S), 'Make one partition over the whole disk. Start at 1MiB, so it is aligned.', S => `parted ${name(S)} mkpart data xfs 1MiB 100%`],
    [S => good(S)?.fs?.type === 'xfs', 'parted only made the space. The filesystem comes from another command.', S => `mkfs.xfs ${P1(S)}`],
    [S => S.look('/data').node?.k === 'd', 'A mount needs an empty directory.', 'mkdir /data'],
    [S => { const e = line(S); return !!e && /^(UUID|LABEL)=|by-uuid/.test(e.src) && !!S.findDev(e.src) }, 'Disk names can change when someone moves a cable. The UUID stays the same: blkid shows it. Put the mount in /etc/fstab.', S => `echo "UUID=$(blkid -s UUID -o value ${P1(S)}) /data xfs defaults 0 0" >> /etc/fstab`],
    [S => !!data(S), 'Test the line now, without a reboot.', 'systemctl daemon-reload\nmount -a'],
  ],
  w: 'SATA names follow the ports, so sdb can become sda after a cable moves. That is why the UUID goes in /etc/fstab. On a server with hot-swap bays at the front you could do this without a shutdown.',
});
}
// ---------- The bench: what you see when you walk to the server
const HW_CSS = `#hv{flex:1;min-height:0;display:flex;flex-direction:column;padding:8px 10px 0}#hv>*{width:100%;max-width:460px;margin-inline:auto}#hc{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-bottom:calc(12px + env(safe-area-inset-bottom,0px))}#hv svg{flex:none;display:block;max-height:44vh;touch-action:manipulation}#hv text{font:11px "Red Hat Mono",ui-monospace,Menlo,monospace;fill:#a79fa3}#hv .ln{fill:none;stroke:#8a8286;stroke-width:1.5}#hv .bx{fill:#151315;stroke:#8a8286;stroke-width:1.5}#hv g[data-h]{cursor:pointer;outline:0}#hv g[data-h]:focus-visible .bx{stroke:#ff6b61;stroke-width:3}#hv .dk{fill:#2b272a;stroke:#e9e4e5}#hv .sel .bx{stroke:#ff6b61;stroke-width:3}#hv .go .bx{stroke:#8fd9d0;stroke-dasharray:4 3}#hv .cd{fill:none;stroke:#ff6b61;stroke-width:3;stroke-linecap:round}#hv .cp{fill:none;stroke:#f2cd7c;stroke-width:3;stroke-linecap:round}#hv .wt{fill:#e9e4e5}
#hm{flex:none;min-height:4.5em;max-height:38vh;overflow-y:auto;margin:6px auto;font-size:14px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}#hm.b{color:#ff7b72}#hv .hb{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px}#hv .sw{grid-template-columns:repeat(4,1fr)}#hv .sw button{padding:6px;font-size:12px}#hv button{background:#1c1a1c;border:1px solid #443d41;border-radius:6px;min-height:44px;padding:6px 10px;font:inherit;font-size:13.5px;line-height:1.35;text-align:left;color:#e9e4e5}#hv button small{display:block;font-size:12px;color:#a79fa3}#hv button[aria-pressed=true]{border-color:#ff6b61;box-shadow:inset 0 0 0 1px #ff6b61}#hv h3{font-size:13.5px;margin:10px auto 6px;font-weight:700}#hv .hb .wide{grid-column:1/-1}`;
// c: root element, hw(), act(action) -> result, over() to start again, esc
function openBench(c) {
  const { root, esc } = c; if (!document.getElementById('hcss')) { const s = document.createElement('style'); s.id = 'hcss'; s.textContent = HW_CSS; document.head.append(s) }
  let sel = null, first = null, info = null, msg = '', bad = false; const hit = (h, label, x, cls = '') => `<g data-h="${h}" role="button" tabindex="0" aria-label="${esc(label)}" class="${cls}">${x}</g>`, rc = (x, y, w, h, k = 'bx', r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${k}"/>`, tx = (x, y, s, a = '', k = '') => `<text x="${x}" y="${y}" ${a} class="${k}">${esc(s)}</text>`;
  const by = i => 22 + i * 50, port = i => [52 + (i % 2) * 64, 152 + (i >> 1) * 48];
  function pic() {
    const H = c.hw(); let s = rc(30, 8, 324, 304, 'bx', 6);
    if (H.cover) s += hit('cover', 'Cover of the server', rc(38, 16, 270, 288) + [56, 70, 84, 98, 112].map(y => `<path class="ln" d="M70 ${y}H276"/>`).join('') + tx(173, 178, 'db01', 'text-anchor="middle" style="font-size:24px;font-weight:700"', 'wt') + tx(173, 200, '4 bays, 2.5 inch', 'text-anchor="middle"') + [[48, 26], [298, 26], [48, 294], [298, 294]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" class="ln"/>`).join(''));
    else {
      s += `<rect x="40" y="18" width="146" height="228" rx="3" class="ln"/><rect x="54" y="32" width="62" height="62" rx="3" class="ln"/><circle cx="85" cy="63" r="25" class="ln"/><circle cx="85" cy="63" r="7" class="ln"/><path class="ln" d="M85 56V38M92 63H110M85 70V88M78 63H60"/>` + [132, 144, 156, 168].map((x, i) => `<rect x="${x}" y="30" width="7" height="72" class="${i < 2 ? 'dk' : 'ln'}"/>`).join('') + tx(150, 117, 'RAM', 'text-anchor="middle"') + tx(85, 117, 'CPU', 'text-anchor="middle"') + tx(48, 142, 'SATA') + rc(40, 258, 266, 46) + tx(52, 285, 'Power supply');
      for (let p = 0; p < 4; p++) { const [x, y] = port(p), u = H.bay.findIndex(b => b && b.port === p); s += hit('port:' + p, `Port SATA${p}, ${u < 0 ? 'free' : 'used by bay ' + (u + 1)}`, rc(x, y, 58, 42) + `<path class="ln" d="M${x + 14} ${y + 28}h30v5h-6"/>` + tx(x + 29, y + 17, 'SATA' + p, 'text-anchor="middle"'), (sel === 'data' && first !== null && u < 0 ? 'go' : '') + (u < 0 ? '' : ' used')) }
      for (let i = 0; i < 4; i++) { const d = H.bay[i], y = by(i); s += hit('bay:' + i, `Bay ${i + 1}, ${d ? d.label : 'empty'}`, rc(204, y, 102, 44, d ? 'bx dk' : 'bx') + (d ? tx(216, y + 19, d.os ? 'RHEL' : d.label.replace(/ (SAS )?SSD.*/, ''), '', 'wt') + tx(216, y + 34, d.plug === 'sas' ? 'SAS SSD' : 'SATA SSD') : tx(255, y + 27, `bay ${i + 1}`, 'text-anchor="middle"')), first === i || info === i ? 'sel' : (PARTS[sel] && !d) || ((sel === 'data' && first === null && d && d.port === null) || (sel === 'lead' && d && !d.pw)) ? 'go' : '') }
      H.bay.forEach((d, i) => { if (!d) return; const y = by(i); if (d.port !== null) { const [a, b] = port(d.port); s += `<path class="cd" pointer-events="none" d="M204 ${y + 13}H${194 - i * 2}C${178 - i * 3} ${y + 13} ${a + 70} ${b + 34} ${a + 44} ${b + 34}"/>` } if (d.pw) s += `<path class="cp" pointer-events="none" d="M204 ${y + 32}H${199 - i * 3}V258"/>` });
    }
    s += `<path class="ln" d="M312 8V312"/>` + [150, 166, 182, 198, 214].map(y => `<path class="ln" d="M322 ${y}H344"/>`).join('') + hit('power', 'Power button, the server is ' + (H.on ? 'on' : 'off'), `<rect x="310" y="20" width="50" height="60" fill="transparent"/><circle cx="333" cy="46" r="13" class="bx"/><path class="ln" d="M333 38v8M328 41a7 7 0 1 0 10 0"/><circle cx="333" cy="72" r="3.5" fill="${H.on ? '#7fd28f' : '#3a3639'}"/>`);
    s += hit('cord', 'Power cord, ' + (H.cord ? 'in' : 'out'), `<rect x="0" y="254" width="50" height="60" fill="transparent"/><rect x="0" y="313" width="180" height="47" fill="transparent"/>` + (H.cord ? '<path class="ln" style="stroke-width:4;stroke:#cfc7ca" d="M32 280H18C8 280 8 290 8 300V344H60"/><rect x="26" y="272" width="12" height="16" class="dk"/>' : '<rect x="26" y="272" width="10" height="16" class="bx"/><path class="ln" style="stroke-width:4;stroke:#cfc7ca" d="M16 326H8V344H60"/><rect x="14" y="318" width="12" height="16" class="dk"/>') + tx(68, 348, H.cord ? 'power cord' : 'power cord, out'));
    if (H.strap) s += `<path class="ln" style="stroke:#8fd9d0;stroke-dasharray:3 3" d="M300 312C300 340 282 344 268 344"/>` + tx(262, 348, 'strap', 'text-anchor="end"');
    return `<svg viewBox="0 0 364 360" role="group" aria-label="The server db01">${s}</svg>`;
  }
  function draw(keep) {
    const H = c.hw(), at = document.getElementById('hc')?.scrollTop || 0, sw = (h, t, v) => `<button type="button" data-h="${h}">${t}<small>${v}</small></button>`, pk = (k, t, v) => `<button type="button" data-p="${k}" aria-pressed="${sel === k}">${t}<small>${v}</small></button>`, d = info !== null && H.bay[info];
    root.innerHTML = `${pic()}<div id="hm" role="status" class="${bad ? 'b' : ''}">${esc(msg)}</div><div id="hc">${H.fail ? '<div class="hb"><button type="button" class="wide" data-over>Start over</button></div>' : `${d ? `<div class="hb">${d.port !== null ? `<button type="button" data-h="undata:${info}">Unplug data cable</button>` : ''}${d.pw ? `<button type="button" data-h="unlead:${info}">Unplug power lead</button>` : ''}<button type="button" data-h="pull:${info}">Take the disk out</button><button type="button" data-none>Leave it</button></div>` : ''}<div class="hb sw">${sw('power', 'Power button', H.on ? 'on' : 'off')}${sw('cord', 'Power cord', H.cord ? 'in' : 'out')}${sw('cover', 'Cover', H.cover ? 'closed' : 'off')}${sw('strap', 'Wrist strap', H.strap ? 'worn' : 'not worn')}</div><div class="hb">${pk('data', 'Data cable', 'SATA')}${pk('lead', 'Power lead', 'from the power supply')}</div><h3>Shelf</h3><div class="hb">${H.shelf.map(k => pk(k, esc(PARTS[k].t), esc(PARTS[k].l.slice(0, 3).join(', ')))).join('')}</div>`}</div>`; document.getElementById('hc').scrollTop = at; if (keep) root.querySelector(`[data-h="${keep}"],[data-p="${keep}"]`)?.focus({ preventScroll: true });
  }
  const say = (m, b) => { msg = m; bad = !!b }, run = a => { const r = c.act(a); say(r.m, !r.ok || r.fail || r.slip); if (r.ok || !/already in use/.test(r.m)) sel = first = null; if (r.ok) info = null; return r };
  function tap(h) {
    const [k, x] = h.split(':'), n = +x, H = c.hw(); if (H.fail) return;
    if (['power', 'cord', 'cover', 'strap', 'undata', 'unlead', 'pull'].includes(k)) { if (k === 'cover' && PARTS[sel] && H.cover) return say('The cover is in the way.', true); run(x === undefined ? [k] : [k, n]); return }
    if (k === 'bay') {
      const d = H.bay[n]; if (PARTS[sel]) return void run(['fit', sel, n]); if (sel === 'lead') return void run(['lead', n]);
      if (sel === 'data') { if (!d) return say('There is no disk in that bay.', true); if (d.port !== null || d.plug === 'sas') return void run(['data', n, 0]); first = n; return say(`One end is on the disk in bay ${n + 1}. Now tap a SATA port on the board.`) }
      info = info === n || !d ? null : n; return say(d ? `Bay ${n + 1}: ${d.label}\nModel ${d.model}, serial ${d.serial}\nData cable: ${d.port === null ? 'none' : 'SATA' + d.port}. Power lead: ${d.pw ? 'connected' : 'none'}.` : `Bay ${n + 1} is empty. Pick a part from the shelf, then tap the bay.`);
    }
    if (k === 'port') { if (sel === 'data' && first !== null) return void run(['data', first, n]); if (sel === 'data') return say('Put the cable on the disk first, then on the port.', true); const u = H.bay.findIndex(b => b && b.port === n); return say(u < 0 ? `SATA${n} is free.` : `SATA${n} goes to the disk in bay ${u + 1}.`) }
  }
  root.onclick = e => { const g = e.target.closest('[data-h],[data-p],[data-over],[data-none]'); if (!g) return; if (g.hasAttribute('data-over')) return c.over(); if (g.hasAttribute('data-none')) { info = null; say(''); return draw() } const p = g.dataset.p; if (p) { info = null; first = null; sel = sel === p ? null : p; const H = c.hw(); say(!sel ? '' : p === 'data' ? 'You hold a SATA data cable. Tap the disk it goes on.' : p === 'lead' ? 'You hold a power lead. Tap the disk it goes on.' : `On the label: ${PARTS[p].l.join(', ')}.\n${H.cover ? 'You cannot reach the bays yet.' : 'Tap a bay to fit it.'}`) } else tap(g.dataset.h); if (root.isConnected) draw(p || g.dataset.h) };
  root.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.h && e.target.tagName.toLowerCase() === 'g') { e.preventDefault(); tap(e.target.dataset.h); draw(e.target.dataset.h) } };
  return { draw, say(m, b) { say(m, b); draw() }, reset() { sel = first = info = null; say('') } };
}
