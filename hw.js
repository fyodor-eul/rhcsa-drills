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
    if (k === 'cover') { if (this.on) return dead('You opened a server while it was running. This model is not made for that: fans turn and the board has power. Shut it down first.'); if (this.cover) { this.cover = false; return ok('The cover is off. Inside are four drive bays, the board with its SATA ports, and the power supply.') } this.cover = true; return ok('The cover is back on.') }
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
  text: 'Ticket: the database on db01 needs its own disk, at least 400 GB. It reads and writes many small pieces all day, so it must be flash, not a hard disk.\nFit a disk from the shelf. Then give it one partition with XFS, mounted at /data.\nThe Server button takes you to the machine. Look at what is in it before you switch it off.',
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
    [S => S.hw.on || !S.hw.cord || !!fresh(S)?.pw, 'It is off, but the board still has standby power. What gives it that?', 'Drag the plug out of the server.', ['cord']],
    [S => S.hw.on || S.hw.strap || !!fresh(S)?.pw, 'Your body can carry static that kills a chip. Protect the parts.', 'Drag the clip of the wrist strap to the metal case.', ['strap']],
    [S => S.hw.on || !S.hw.cover || (!!fresh(S)?.pw && fresh(S).port !== null), 'You have to get inside.', 'Slide the cover off.', ['cover']],
    [S => !!fresh(S), 'Read the labels. Three things must fit: the width of the bay, the connector on the board, and what the ticket asks for.', 'Drag the 480 GB SSD into an empty bay.', ['part:hdd2t', 'part:sas960', 'part:ssd120', 'part:nvme1t', 'part:ssd480']],
    [S => fresh(S)?.port != null, 'The disk is in its bay, but nothing connects it to the board.', 'Drag a cable from a free SATA port to the new disk.', ['port:0', 'port:1', 'port:2', 'port:3']],
    [S => !!fresh(S)?.pw, 'It also needs power.', 'Drag a lead from the power supply to the new disk.', ['psu']],
    [S => S.hw.on || S.hw.cover, 'Close the server.', 'Drag the cover back on.', ['cover']], [S => S.hw.on || S.hw.cord, 'Give it power again.', 'Drag the plug back into the server.', ['cord']], [S => S.hw.on && !!live(S), 'Start it.', 'Press the power button.', ['power']],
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
// ---------- The bench: the server on a desk. You move the parts themselves, by dragging or with two taps.
const HW_CSS = `#hv{flex:1;min-height:0;display:flex;flex-direction:column;padding:0}#hm{flex:none;min-height:5.4em;max-height:34vh;overflow-y:auto;padding:10px 14px 6px;font-size:14px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}@media (min-height:700px){#hm{min-height:7.2em}}#hm.b{color:#ff7b72}#hm button{display:block;margin-top:10px;background:#1c1a1c;border:1px solid #443d41;border-radius:6px;min-height:44px;padding:0 16px;font:inherit;color:#e9e4e5}
#hs{flex:1;min-height:0;width:100%;display:block;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;margin-bottom:env(safe-area-inset-bottom,0px)}#hs text{font:11px "Red Hat Mono",ui-monospace,Menlo,monospace;fill:#a79fa3;pointer-events:none}#hs .ln{fill:none;stroke:#8a8286;stroke-width:1.5}#hs .bx{fill:#151315;stroke:#8a8286;stroke-width:1.5}#hs .ht{fill:transparent;stroke:none}#hs g[data-h]{cursor:grab;outline:0}#hs .dk{fill:#2b272a;stroke:#e9e4e5}#hs .gd{fill:#f2cd7c;stroke:none}#hs .wr{fill:none;stroke:#cfc7ca;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}#hs .cd{fill:none;stroke:#ff6b61;stroke-width:3;stroke-linecap:round}#hs .cp{fill:none;stroke:#f2cd7c;stroke-width:3;stroke-linecap:round}#hs .st{fill:none;stroke:#8fd9d0;stroke-width:2.5;stroke-linecap:round}#hs text.wt{fill:#e9e4e5}#hs .sel .bx,#hs .on .bx,#hs g[data-h]:focus-visible .bx{stroke:#ff6b61;stroke-width:3}#hs .go .bx{stroke:#8fd9d0;stroke-dasharray:4 3}#hs .go.on .bx{stroke:#8fd9d0;stroke-width:4;stroke-dasharray:none}#hs .away{opacity:.22}#hs .gl .bx{stroke:#f2cd7c;stroke-width:3.5;animation:hgl .9s ease-in-out infinite alternate}#hs #dg{pointer-events:none}#hs #dg.bk{transition:transform .18s ease-out}@keyframes hgl{to{stroke:#fff3cf;stroke-width:6}}@media (prefers-reduced-motion:reduce){#hs .gl .bx{animation:none}#hs #dg.bk{transition:none}}`;
const SPOT = { hdd2t: [-4, 416], sas960: [158, 426], nvme1t: [272, 441], ssd120: [-4, 494], ssd480: [110, 494] };
// c: root, esc, hw(), act(action) -> result, over() to start again, go(where): terminal, ticket or hint
function openBench(c) {
  const { root, esc } = c; if (!document.getElementById('hcss')) { const s = document.createElement('style'); s.id = 'hcss'; s.textContent = HW_CSS; document.head.append(s) }
  root.innerHTML = '<div id="hm" role="status"></div><svg id="hs" viewBox="-13 2 390 552" preserveAspectRatio="xMidYMin meet" role="group" aria-label="The server on a desk, with a shelf of parts"></svg>'; const M = root.firstChild, V = root.lastChild;
  let sel = null, glow = [], msg = '', bad = false, D = null;
  const rc = (x, y, w, h, k = 'bx', r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${k}"/>`, tx = (x, y, s, a = '', k = '') => `<text x="${x}" y="${y}" ${a} class="${k}">${esc(s)}</text>`, mid = 'text-anchor="middle"', off = h => D?.h === h && D.live && /^(part|bay|cover|strap|cord|pw)/.test(h) ? ' away' : '';
  const hit = (h, label, x, cls = '') => `<g data-h="${h}" role="button" tabindex="0" aria-label="${esc(label)}" class="${cls}${sel === h ? ' sel' : ''}${glow.includes(h) ? ' gl' : ''}${off(h)}">${x}</g>`;
  const by = i => 22 + i * 50, port = i => [52 + (i % 2) * 64, 152 + (i >> 1) * 48], [kind, num] = [h => (h || '').split(':')[0], h => +(h || '').split(':')[1]], part = h => kind(h) === 'part' ? h.split(':')[1] : null;
  // A disk as it looks: SATA has a gap between its two connectors, SAS has none, NVMe is a bare card.
  function disk(x, y, p, os) {
    const t = os ? 'RHEL' : p.t.match(/^\d+ [GT]B/)[0]; if (p.plug === 'm2') return rc(x, y - 18, 86, 52, 'ht') + rc(x, y, 82, 16, 'bx dk', 1) + rc(x, y + 2, 5, 12, 'gd', 0) + rc(x + 14, y + 3, 16, 10, 'ln', 1) + rc(x + 34, y + 3, 16, 10, 'ln', 1) + tx(x + 41, y + 32, t, mid, 'wt'); const big = p.w === 3.5, w = big ? 150 : 102, h = big ? 68 : 44;
    return rc(x, y, w, h, 'bx dk') + (p.plug === 'sas' ? rc(x, y + 7, 6, 32, 'gd', 0) : rc(x, y + 7, 6, 11, 'gd', 0) + rc(x, y + 23, 6, 17, 'gd', 0)) + (big ? `<circle cx="${x + 108}" cy="${y + 34}" r="25" class="ln"/><circle cx="${x + 108}" cy="${y + 34}" r="6" class="ln"/>` : `<path class="ln" d="M${x + w - 12} ${y + 12}V${y + 32}"/>`) + tx(x + 16, y + (big ? 38 : 27), t, 'style="font-size:12.5px"', 'wt');
  }
  const cord = (x, y, up) => `<path class="wr" d="M${x} ${y}${up ? `H18C8 ${y} 8 ${y + 10} 8 ${y + 20}` : `C${x - 14} ${y + 2} 8 ${y + 10} 8 ${y + 22}`}V352"/>` + rc(x - 6, y - 9, 13, 18, 'bx dk', 2);
  const strap = worn => worn ? `<path class="st" d="M96 312C96 330 120 326 118 344"/><ellipse cx="118" cy="358" rx="22" ry="13" class="st"/>` + rc(90, 304, 12, 14, 'bx dk', 2) : `<ellipse cx="78" cy="358" rx="22" ry="13" class="st"/><path class="st" d="M100 358C112 346 116 372 128 360"/>` + rc(126, 352, 16, 12, 'bx dk', 2);
  const data = (x, y, a, b, i = 0) => `<path class="cd" pointer-events="none" d="M${x} ${y}C${x - 34 - i * 3} ${y} ${a + 26} ${b} ${a} ${b}"/>`, lead = (x, y, i = 0) => `<path class="cp" pointer-events="none" d="M${x} ${y}H${199 - i * 3}V258"/>`;
  function pic() {
    const H = c.hw(), P = part(sel), holdD = kind(sel) === 'port' && !H.bay.some(b => b?.port === num(sel)), holdL = sel === 'psu', goBay = i => { const d = H.bay[i]; return (P && !d) || (holdD && d && d.port === null) || (holdL && d && !d.pw) ? 'go' : '' }; let s = `<path class="ln" style="stroke:#3a3639" d="M-13 322H377M-13 406H377"/>` + rc(30, 8, 324, 304, 'bx', 6);
    if (!H.cover) {
      s += `<rect x="40" y="18" width="146" height="228" rx="3" class="ln"/><rect x="54" y="32" width="62" height="62" rx="3" class="ln"/><circle cx="85" cy="63" r="25" class="ln"/><circle cx="85" cy="63" r="7" class="ln"/><path class="ln" d="M85 56V38M92 63H110M85 70V88M78 63H60"/>` + [132, 144, 156, 168].map((x, i) => `<rect x="${x}" y="30" width="7" height="72" class="${i < 2 ? 'dk' : 'ln'}"/>`).join('') + tx(150, 117, 'RAM', mid) + tx(85, 117, 'CPU', mid);
      s += hit('psu', 'Power supply, with spare power leads', rc(40, 258, 266, 46) + tx(52, 285, 'Power supply') + `<path class="cp" d="M268 270C256 272 256 290 244 290"/>` + rc(268, 264, 14, 12, 'gd', 1));
      for (let p = 0; p < 4; p++) { const [x, y] = port(p), u = H.bay.findIndex(b => b && b.port === p); s += hit('port:' + p, `Port SATA${p}, ${u < 0 ? 'free' : 'used by bay ' + (u + 1)}`, rc(x, y, 58, 42) + `<path class="ln" d="M${x + 14} ${y + 28}h30v5h-6"/>` + tx(x + 29, y + 17, 'SATA' + p, mid), u < 0 && kind(sel) === 'bay' && H.bay[num(sel)]?.port === null ? 'go' : '') }
      for (let i = 0; i < 4; i++) { const d = H.bay[i], y = by(i); s += (D?.h === 'bay:' + i && D.live ? rc(204, y, 102, 44) : '') + hit('bay:' + i, `Bay ${i + 1}, ${d ? d.label : 'empty'}`, d ? disk(204, y, d.os ? { plug: 'sata' } : PARTS[d.id], d.os) : rc(204, y, 102, 44) + tx(255, y + 27, `bay ${i + 1}`, mid), goBay(i)) }
      H.bay.forEach((d, i) => { if (!d) return; const y = by(i); if (d.port !== null && !(D?.live && D.h === 'port:' + d.port)) { const [a, b] = port(d.port); s += data(206, y + 13, a + 44, b + 34, i) } if (d.pw) { if (!(D?.live && D.h === 'pw:' + i)) s += lead(206, y + 32, i); s += hit('pw:' + i, `Power lead of bay ${i + 1}`, rc(176, y + 22, 30, 24, 'ht') + rc(197, y + 25, 9, 14, 'bx', 1)) } });
    }
    s += `<path class="ln" d="M312 8V312"/>` + [150, 166, 182, 198, 214].map(y => `<path class="ln" d="M322 ${y}H344"/>`).join('') + hit('power', 'Power button, the server is ' + (H.on ? 'on' : 'off'), rc(310, 20, 50, 62, 'ht') + `<circle cx="333" cy="46" r="13" class="bx"/><path class="ln" d="M333 38v8M328 41a7 7 0 1 0 10 0"/><circle cx="333" cy="72" r="3.5" fill="${H.on ? '#7fd28f' : '#3a3639'}"/>`);
    s += hit('cover', 'Cover of the server, ' + (H.cover ? 'closed' : 'off'), H.cover ? lid(0) : rc(352, 12, 25, 298, 'ht') + rc(362, 16, 10, 288, 'bx dk', 2));
    s += tx(-10, 382, 'wall') + rc(-6, 344, 20, 24, 'ln', 2) + hit('cord', 'Power cord, ' + (H.cord ? 'plugged in' : 'out'), (H.cord ? rc(-13, 254, 54, 110, 'ht') : rc(-13, 308, 62, 58, 'ht')) + (H.cord ? cord(32, 280, true) : cord(34, 334)));
    s += hit('strap', 'Wrist strap, ' + (H.strap ? 'worn and clipped to the case' : 'on the desk'), rc(H.strap ? 84 : 54, H.strap ? 300 : 338, H.strap ? 60 : 92, H.strap ? 76 : 46, 'ht') + strap(H.strap)) + tx(H.strap ? 118 : 96, 397, 'wrist strap', mid);
    s += hit('terminal', 'Monitor: go to the terminal', rc(168, 330, 66, 70, 'ht') + rc(174, 334, 54, 36) + `<path class="ln" d="M201 370v7M188 377h26"/>` + tx(180, 350, H.on ? '~]# _' : '', 'style="font-size:10px"', 'wt')) + tx(201, 397, 'terminal', mid);
    s += hit('ticket', 'Paper ticket: read the task', rc(246, 330, 54, 70, 'ht') + rc(256, 332, 34, 46, 'bx', 1) + '<path class="ln" d="M262 342h22M262 350h22M262 358h22M262 366h12"/>') + tx(273, 397, 'ticket', mid) + hit('hint', 'Hint', rc(310, 330, 56, 70, 'ht') + '<circle cx="337" cy="355" r="19" class="bx"/>' + tx(337, 361, '?', mid + ' style="font-size:17px;font-weight:700"', 'wt')) + tx(337, 397, 'hint', mid);
    for (const k of H.shelf) s += hit('part:' + k, `On the shelf: ${PARTS[k].t}`, disk(...SPOT[k], PARTS[k]));
    return s + '<g id="dg"></g>';
  }
  const lid = () => rc(38, 16, 270, 288, 'bx') + [56, 70, 84, 98, 112].map(y => `<path class="ln" d="M70 ${y}H276"/>`).join('') + tx(173, 178, 'db01', mid + ' style="font-size:24px;font-weight:700"', 'wt') + tx(173, 200, '4 bays, 2.5 inch', mid) + [[48, 26], [298, 26], [48, 294], [298, 294]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" class="ln"/>`).join('');
  function draw(keep) { V.innerHTML = pic(); M.className = bad ? 'b' : ''; M.innerHTML = esc(msg) + (c.hw().fail ? '<button type="button">Start over</button>' : ''); if (keep) V.querySelector(`[data-h="${keep}"]`)?.focus({ preventScroll: true }) }
  M.onclick = e => { if (e.target.tagName === 'BUTTON') c.over() };
  const say = (m, b) => { msg = m; bad = !!b }, run = a => { const r = c.act(a); say(r.m, !r.ok || r.fail || r.slip); glow = []; if (r.ok || !/already in use/.test(r.m)) sel = null; return r };
  const ask = (h, m, act) => { if (sel === h) return run(act); sel = h; say(m) };
  // Two taps do what a drag does: first the thing, then its place (or the same thing again).
  function tap(h) {
    const H = c.hw(), k = kind(h), n = num(h); if (k === 'terminal' || k === 'ticket' || k === 'hint') { if (k !== 'hint') glow = []; return c.go(k) } if (H.fail) return; glow = [];
    if (k === 'power') return run(['power']); if (k === 'cord') return ask(h, H.cord ? 'The power cord, plugged in. Drag the plug out, or tap it again.' : 'The power cord, unplugged. Drag the plug to the server, or tap it again.', ['cord']);
    if (k === 'strap') return ask(h, H.strap ? 'The strap connects you to the case. Drag it off, or tap it again.' : 'An anti-static wrist strap. Drag its clip to the metal case, or tap it again.', ['strap']);
    if (k === 'cover') { if (part(sel)) return say('The cover is in the way.', true); return ask(h, H.cover ? 'The side cover. Slide it off, or tap it again.' : 'The cover of the server. Drag it back on, or tap it again.', ['cover']) }
    const P = part(h); if (P) { if (sel === h) { sel = null; return say('') } sel = h; return say(`The label says: ${PARTS[P].l.join(', ')}.\n${H.cover ? 'The server is still closed.' : 'Drag it to a bay, or tap a bay.'}`) }
    if (k === 'bay') { const d = H.bay[n]; if (part(sel)) return run(['fit', part(sel), n]); if (sel === 'psu') return run(['lead', n]); if (kind(sel) === 'port' && !H.bay.some(b => b?.port === num(sel))) return run(['data', n, num(sel)]); if (!d) { sel = null; return say(`Bay ${n + 1} is empty.`) } return ask(h, `Bay ${n + 1}: ${d.label}. Serial ${d.serial}.\nData cable: ${d.port === null ? 'none' : 'SATA' + d.port}. Power: ${d.pw ? 'connected' : 'none'}.\nDrag it out, or tap it again.`, ['pull', n]) }
    if (k === 'port') { const u = H.bay.findIndex(b => b && b.port === n); if (u >= 0) return ask(h, `SATA${n} goes to the disk in bay ${u + 1}. Drag the cable away to unplug it, or tap it again.`, ['undata', u]); if (kind(sel) === 'bay' && H.bay[num(sel)]) return run(['data', num(sel), n]); sel = h; return say(`SATA${n} is free. Drag a cable from here to a disk, or tap the disk.`) }
    if (k === 'psu') { sel = h; return say('The power supply has spare leads. Drag one to a disk, or tap the disk.') } if (k === 'pw') return ask(h, `The power lead of bay ${n + 1}. Drag it off, or tap it again.`, ['unlead', n]);
  }
  const at = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(V.getScreenCTM().inverse()); return [p.x, p.y] }, inCase = ([x, y]) => x > 30 && x < 350 && y > 4 && y < 322;
  const near = (p, list, r) => { let b = null, m = r; for (const [h, x, y] of list) { const d = Math.hypot((p[0] - x) * .7, p[1] - y); if (d < m) { m = d; b = h } } return b }, bays = f => [0, 1, 2, 3].filter(f).map(i => ['bay:' + i, 255, by(i) + 22]), ports = f => [0, 1, 2, 3].filter(f).map(i => ['port:' + i, port(i)[0] + 29, port(i)[1] + 21]);
  // What is under the thing you hold
  function over() {
    const H = c.hw(), k = kind(D.h), n = num(D.h), [dx, dy] = [D.p[0] - D.s[0], D.p[1] - D.s[1]]; if (k === 'part' || k === 'bay') { if (H.cover) return null; const [x, y] = D.c; return near([x + dx, y + dy], bays(i => i !== n || k === 'part'), 46) } if (k === 'port') return D.cable === 'move' ? near(D.tip, ports(i => i !== n && !H.bay.some(b => b?.port === i)), 34) : near(D.tip, bays(i => H.bay[i]), 42); if (k === 'psu') return near(D.tip, bays(i => H.bay[i]), 42); return null;
  }
  function ghost() {
    const H = c.hw(), k = kind(D.h), n = num(D.h), g = V.querySelector('#dg'), [dx, dy] = [D.p[0] - D.s[0], D.p[1] - D.s[1]], t = D.tip = [D.p[0], D.p[1] - (D.touch ? 26 : 0)];
    if (k === 'cord') { g.innerHTML = cord(...t) } else if (k === 'port') { const u = H.bay.findIndex(b => b?.port === n), [a, b] = port(n); g.innerHTML = (u < 0 ? data(...t, a + 44, b + 34) : data(206, by(u) + 13, ...t)) + rc(t[0] - 5, t[1] - 5, 10, 10, 'gd', 1) } else if (k === 'psu') g.innerHTML = `<path class="cp" d="M250 258C250 230 ${t[0] - 40} ${t[1] + 20} ${t[0]} ${t[1]}"/>` + rc(t[0] - 5, t[1] - 6, 10, 12, 'gd', 1); else if (k === 'pw') g.innerHTML = `<path class="cp" d="M199 258C199 230 ${t[0] - 30} ${t[1] + 20} ${t[0]} ${t[1]}"/>` + rc(t[0] - 5, t[1] - 6, 10, 12, 'gd', 1);
    else { if (!D.made) { D.made = true; const d = k === 'bay' && H.bay[n]; g.innerHTML = k === 'part' ? disk(...SPOT[part(D.h)], PARTS[part(D.h)]) : k === 'bay' ? disk(204, by(n), d.os ? { plug: 'sata' } : PARTS[d.id], d.os) : k === 'strap' ? strap(H.strap) : H.cover ? lid() : rc(362, 16, 10, 288, 'bx dk', 2) } g.style.transform = `translate(${dx}px,${dy}px)` }
    const o = over(); if (o !== D.o) { V.querySelector('.on')?.classList.remove('on'); V.querySelector(`[data-h="${o}"]`)?.classList.add('on'); D.o = o }
  }
  function drop() {
    const H = c.hw(), k = kind(D.h), n = num(D.h), o = over(), [dx, dy] = [D.p[0] - D.s[0], D.p[1] - D.s[1]], far = Math.hypot(dx, dy); sel = null;
    if (k === 'cord') return H.cord ? (D.tip[0] < 12 || Math.hypot(D.tip[0] - 32, D.tip[1] - 280) > 26) && run(['cord']) : Math.hypot(D.tip[0] - 32, D.tip[1] - 280) < 56 && run(['cord']);
    if (k === 'cover') return H.cover ? far > 60 && run(['cover']) : D.p[0] < 320 && run(['cover']); if (k === 'strap') return H.strap ? far > 44 && !inCase(D.p) && run(['strap']) : inCase([128 + 6 + dx, 358 + dy]) && run(['strap']);
    if (k === 'part') { if (o) return run(['fit', part(D.h), num(o)]); if (H.cover && inCase(D.p)) say('The cover is in the way.', true); return } if (k === 'psu') return o && run(['lead', num(o)]); if (k === 'pw') return far > 24 && run(['unlead', n]);
    if (k === 'port') { const u = H.bay.findIndex(b => b && b.port === n); if (u < 0) return o && run(['data', num(o), n]); if (far < 30) return; const r = run(['undata', u]); return r.ok && !r.fail && o ? run(['data', u, num(o)]) : r }
    if (k === 'bay') { if (far < 36) return; const out = !o && (D.p[0] < 190 || D.p[0] > 320 || D.p[1] > 250); if (!o && !out) return; const id = H.bay[n].id; if (o && H.bay[num(o)]) return say('There is already a disk in that bay.', true); const r = run(['pull', n]); return r.ok && o ? run(['fit', id, num(o)]) : r }
  }
  const can = h => { const H = c.hw(), k = kind(h); return !H.fail && (['cord', 'cover', 'strap', 'part', 'port', 'psu', 'pw'].includes(k) || (k === 'bay' && !!H.bay[num(h)])) };
  V.onpointerdown = e => { if (D || e.button) return; const g = e.target.closest('[data-h]'); if (!g) return; const p = at(e), h = g.dataset.h, b = g.getBBox(), k = kind(h), n = num(h); D = { id: e.pointerId, h, s: p, p, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', c: k === 'bay' ? [255, by(n) + 22] : [b.x + b.width / 2, b.y + b.height / 2], cable: k === 'port' && c.hw().bay.some(d => d?.port === n) ? 'move' : '' }; try { V.setPointerCapture(e.pointerId) } catch { } };
  V.onpointermove = e => { if (!D || e.pointerId !== D.id) return; if (!D.live) { if (Math.hypot(e.clientX - D.x, e.clientY - D.y) < 9) return; if (!can(D.h)) { D.dead = true; return } D.live = true; glow = []; const k = kind(D.h); sel = k === 'part' || k === 'psu' || (k === 'port' && !D.cable) ? D.h : null; draw() } D.p = at(e); ghost() };
  V.onpointerup = e => { if (!D || e.pointerId !== D.id) return; const d = D; if (!d.live) { D = null; if (!d.dead) tap(d.h); if (V.isConnected) draw(); return } D.p = at(e); D.tip = [D.p[0], D.p[1] - (D.touch ? 26 : 0)]; const r = drop(); if (!V.isConnected) return D = null; if (r?.ok || !d.made) { D = null; return draw() } const g = V.querySelector('#dg'); g.classList.add('bk'); g.style.transform = 'translate(0px,0px)'; M.className = bad ? 'b' : ''; M.textContent = msg; setTimeout(() => { if (D === d) { D = null; if (V.isConnected) draw() } }, 190) };
  V.onpointercancel = () => { D = null; draw() };
  V.onkeydown = e => { const h = e.target.dataset?.h; if (h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tap(h); if (V.isConnected) draw(h) } };
  return { say(m, b) { say(m, b); draw() }, glow(list, m) { glow = list; sel = null; say(m); draw() } };
}
