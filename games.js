// Hardware mini games for the Feed. Each game() returns a spec in one of five modes:
// mc (pick one), order (tap in order), tap (tap the right spots), pair (match left to right), steps (a few yes/no rounds).
// Drawings are small SVGs that use classes styled in index.html (.gb box, .gd dim line, .gc chip, .gp gold, .gl label, .ok/.bad leds).
const GAMES = (() => {
 const R = a => a[Math.floor(Math.random() * a.length)];
 const shuf = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.floor(Math.random() * i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
 const pick = (a, n) => shuf(a).slice(0, n);
 const svg = (w, h, b) => `<svg class="gart" viewBox="0 0 ${w} ${h}" role="img">${b}</svg>`;
 const opts = (right, wrong, n = 4) => { const o = shuf([right, ...pick(wrong.filter(x => x !== right), n - 1)]); return { o, a: o.indexOf(right) }; };

 // ---------- 1. Name that part
 const PCB = '#2d5a3a', PCBE = '#1f3f29', CHIP = '#1b1b1b', CE = '#3a3a3a', GOLD = '#d8a657';
 const pins = (x0, x1, y, gap, skip) => { let o = ''; for (let x = x0; x <= x1; x += gap) if (!skip || x < skip[0] || x > skip[1]) o += `M${x} ${y}v8`; return `<path d="${o}" stroke="#a67f3e" stroke-width=".6"/>`; };
 const PARTS = {
  'DIMM (memory stick)': svg(200, 80, `<rect x="6" y="14" width="188" height="46" rx="2" fill="${PCB}" stroke="${PCBE}"/><path d="M6 26a4 4 0 0 1 0 8M194 26a4 4 0 0 0 0 8" fill="#111"/>${[16, 38, 60, 82, 110, 132, 154].map(x => `<rect x="${x}" y="20" width="18" height="22" rx="1" fill="${CHIP}" stroke="${CE}"/>`).join('')}<rect x="176" y="20" width="12" height="22" rx="1" fill="${CHIP}" stroke="${CE}"/><rect x="10" y="52" width="88" height="8" fill="${GOLD}"/><rect x="108" y="52" width="82" height="8" fill="${GOLD}"/>${pins(14, 186, 52, 4, [96, 110])}`),
  'NVMe M.2 SSD': svg(200, 80, `<rect x="18" y="26" width="164" height="28" rx="2" fill="#1e3b5c" stroke="#16283d"/><rect x="18" y="28" width="8" height="10" fill="${GOLD}"/><rect x="18" y="42" width="8" height="10" fill="${GOLD}"/><rect x="34" y="31" width="14" height="18" rx="1" fill="${CHIP}" stroke="${CE}"/><rect x="56" y="30" width="34" height="20" rx="1" fill="${CHIP}" stroke="${CE}"/><rect x="98" y="30" width="34" height="20" rx="1" fill="${CHIP}" stroke="${CE}"/><rect x="140" y="30" width="26" height="20" rx="1" fill="${CHIP}" stroke="${CE}"/><path d="M182 34a6 6 0 0 0 0 12" fill="#111" stroke="${GOLD}"/>`),
  'SATA SSD (2.5")': svg(200, 80, `<rect x="40" y="6" width="120" height="68" rx="5" fill="#3a3639" stroke="#7c6f64"/><rect x="52" y="16" width="96" height="40" rx="2" fill="#242124" stroke="#5a5357"/><path d="M60 26h60M60 34h40M60 42h50" stroke="#5a5357" stroke-width="3" stroke-linecap="round"/>${[[46, 12], [154, 12], [46, 68], [154, 68]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#111"/>`).join('')}<path d="M160 18h8v16h-8z M160 40h8v26h-8z" fill="#242124" stroke="${GOLD}"/><path d="M164 18v4M164 40v4" stroke="${GOLD}"/>`),
  'Network card (NIC)': svg(200, 80, `<rect x="34" y="10" width="150" height="50" rx="2" fill="${PCB}" stroke="${PCBE}"/><rect x="92" y="20" width="34" height="30" rx="2" fill="${CHIP}" stroke="${CE}"/><rect x="66" y="60" width="28" height="8" fill="${GOLD}"/><rect x="100" y="60" width="62" height="8" fill="${GOLD}"/><rect x="18" y="4" width="14" height="72" rx="1" fill="#a89984" stroke="#7c6f64"/><rect x="20" y="16" width="10" height="14" fill="#111"/><rect x="23" y="13" width="4" height="3" fill="#111"/><rect x="20" y="40" width="10" height="14" fill="#111"/><rect x="23" y="37" width="4" height="3" fill="#111"/><circle cx="25" cy="34" r="1.3" fill="#a9b665"/><circle cx="25" cy="58" r="1.3" fill="${GOLD}"/>`),
  'Storage controller (HBA)': svg(200, 80, `<rect x="34" y="10" width="150" height="50" rx="2" fill="${PCB}" stroke="${PCBE}"/>${[90, 97, 104, 111, 118, 125].map(x => `<rect x="${x}" y="16" width="4" height="38" fill="#5a5357"/>`).join('')}<rect x="150" y="14" width="26" height="12" rx="1" fill="${CHIP}" stroke="#a89984"/><rect x="150" y="32" width="26" height="12" rx="1" fill="${CHIP}" stroke="#a89984"/><rect x="66" y="60" width="28" height="8" fill="${GOLD}"/><rect x="100" y="60" width="62" height="8" fill="${GOLD}"/><rect x="18" y="4" width="14" height="72" rx="1" fill="#a89984" stroke="#7c6f64"/><rect x="21" y="14" width="8" height="22" rx="1" fill="#111"/><rect x="21" y="44" width="8" height="22" rx="1" fill="#111"/>`),
  'Power supply (PSU)': svg(200, 80, `<rect x="20" y="10" width="160" height="60" rx="3" fill="#3a3639" stroke="#7c6f64"/><circle cx="66" cy="40" r="24" fill="${CHIP}" stroke="#5a5357"/><path d="M66 16v48M42 40h48M49 23l34 34M83 23L49 57" stroke="#5a5357" stroke-width="2"/><circle cx="66" cy="40" r="5" fill="#3a3639"/><path d="M112 26h28l-4 22h-20z" fill="#111" stroke="#a89984"/><rect x="119" y="32" width="3" height="8" fill="#a89984"/><rect x="126" y="32" width="3" height="8" fill="#a89984"/><rect x="133" y="32" width="3" height="8" fill="#a89984"/><circle cx="160" cy="30" r="3" fill="#a9b665"/><path d="M150 58h24" stroke="#a89984" stroke-width="4" stroke-linecap="round"/>`),
 };
 const PART_W = { 'DIMM (memory stick)': 'Long, thin, a row of chips and a notch off-centre in the gold edge.', 'NVMe M.2 SSD': 'Small stick with a notched edge connector and a screw half-hole at the end.', 'SATA SSD (2.5")': 'A 2.5" box with the L-shaped SATA data and power connectors on its side.', 'Network card (NIC)': 'A PCIe card whose bracket has RJ45 ports with the clip notch.', 'Storage controller (HBA)': 'A PCIe card with a heatsink and wide mini-SAS ports for disk cables.', 'Power supply (PSU)': 'A box with a fan and a C14 socket for the power cord.' };
 function g1() { const n = R(Object.keys(PARTS)), { o, a } = opts(n, Object.keys(PARTS)); return { mode: 'mc', k: 'part', title: 'Name that part', art: PARTS[n], q: 'What is this?', o, a, w: PART_W[n] }; }

 // ---------- 2. Which port is this?
 const PORTS = {
  'RJ45 (Ethernet)': svg(120, 80, `<path class="hwb" d="M34 20h52v40h-14v6h-24v-6h-14z"/>${[0,1,2,3,4,5,6,7].map(i => `<rect class="gp" x="${42 + i * 5}" y="24" width="2" height="10"/>`).join('')}`),
  'SFP+ cage (fibre or DAC)': svg(120, 80, `<rect class="hwb" x="22" y="28" width="76" height="24" rx="2"/><rect class="gd" x="28" y="33" width="64" height="14"/><path class="gd" d="M60 33v14"/>`),
  'USB-A': svg(120, 80, `<rect class="hwb" x="32" y="26" width="56" height="28" rx="2"/><rect class="gp" x="38" y="32" width="44" height="8"/>`),
  'USB-C': svg(120, 80, `<rect class="hwb" x="34" y="30" width="52" height="20" rx="10"/><rect class="gp" x="44" y="38" width="32" height="4" rx="2"/>`),
  'VGA (video)': svg(120, 80, `<path class="hwb" d="M22 24h76l-7 32h-62z"/>${[0,1,2,3,4].map(i => `<circle class="gp" cx="${38 + i * 11}" cy="32" r="2"/>`).join('')}${[0,1,2,3,4].map(i => `<circle class="gp" cx="${38 + i * 11}" cy="40" r="2"/>`).join('')}${[0,1,2,3,4].map(i => `<circle class="gp" cx="${38 + i * 11}" cy="48" r="2"/>`).join('')}`),
  'Serial (DB9) console': svg(120, 80, `<path class="hwb" d="M26 26h68l-7 28h-54z"/>${[0,1,2,3,4].map(i => `<circle class="gp" cx="${38 + i * 11}" cy="35" r="2.2"/>`).join('')}${[0,1,2,3].map(i => `<circle class="gp" cx="${43.5 + i * 11}" cy="45" r="2.2"/>`).join('')}`),
 };
 const PORT_W = { 'RJ45 (Ethernet)': 'Square with a clip notch and 8 pins.', 'SFP+ cage (fibre or DAC)': 'A flat empty cage for a transceiver or a DAC cable.', 'USB-A': 'Flat rectangle with a tongue on one side.', 'USB-C': 'Small rounded oval, the same both ways up.', 'VGA (video)': 'Trapezoid with 15 pins in 3 rows.', 'Serial (DB9) console': 'Trapezoid with 9 pins in 2 rows: the classic console port.' };
 function g2() { const n = R(Object.keys(PORTS)), { o, a } = opts(n, Object.keys(PORTS)); return { mode: 'mc', k: 'port', title: 'Which port is this?', art: PORTS[n], q: 'Name this port.', o, a, w: PORT_W[n] }; }

 // ---------- 3. Speed sort
 const SPEEDS = [['USB 2.0', 0.48], ['1 Gb Ethernet', 1], ['SATA III', 6], ['SAS-3', 12], ['25 Gb Ethernet', 25], ['NVMe Gen3 x4', 32], ['NVMe Gen4 x4', 64], ['100 Gb Ethernet', 100]];
 function g3() { const s = pick(SPEEDS, 4).sort((a, b) => a[1] - b[1]); return { mode: 'order', k: 'speed', title: 'Speed sort', q: 'Tap from slowest to fastest.', items: s.map(x => x[0]), w: s.map(x => `${x[0]} ${x[1] < 1 ? '480 Mb/s' : '~' + x[1] + ' Gb/s'}`).join(' · ') }; }

 // ---------- 4. Plug it in
 const PLUGS = [['SATA data cable', 'SATA port on the board'], ['8-pin EPS cable', 'CPU power socket'], ['24-pin ATX cable', 'Main board power'], ['M.2 drive', 'M.2 slot'], ['GPU', 'PCIe x16 slot'], ['DAC cable', 'SFP+ cage'], ['Cat6 cable', 'RJ45 port']];
 function g4() { const p = pick(PLUGS, 3); return { mode: 'pair', k: 'plug', title: 'Plug it in', q: 'Tap a part, then where it goes.', left: p.map(x => x[0]), right: shuf(p.map(x => x[1])), pairs: Object.fromEntries(p), w: p.map(x => x[0] + ' → ' + x[1]).join(' · ') }; }

 // ---------- 5. Memory slots
 function g5() { const n = R([2, 4]), S = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D1', 'D2'], want = ['A1', 'B1', 'C1', 'D1'].slice(0, n);
  const art = svg(220, 120, `<rect class="hwb" x="88" y="36" width="44" height="44" rx="3"/><text class="gl" x="110" y="62" text-anchor="middle">CPU</text>${S.map((s, i) => { const x = i < 4 ? 10 + i * 18 : 146 + (i - 4) * 18; return `<g class="gt" data-gt="${s}" tabindex="0"><rect class="gslot" x="${x}" y="14" width="12" height="92" rx="2"/><text class="gl" x="${x + 6}" y="116" text-anchor="middle">${s}</text></g>`; }).join('')}`);
  return { mode: 'tap', k: 'dimm', title: 'Memory slots', q: `You have ${n} DIMMs. The manual says: put the first DIMM of each channel in slot 1 (A1, B1, ...). Tap where they go.`, art, want, w: `${want.join(', ')}: one DIMM per channel, so they all run at once (${n === 2 ? 'dual' : 'quad'} channel). Two in A1 and A2 would share one channel.` }; }

 // ---------- 6. Rack it
 function g6() { return { mode: 'order', k: 'rack', title: 'Rack it', q: 'Tap from the bottom of the rack up.', items: ['UPS', '2U storage server', '1U server', '1U switch'], w: 'Heaviest at the bottom keeps the rack stable: the UPS (batteries) first, the switch near the top where the cables come in.' }; }

 // ---------- 7. Pull the right disk
 function g7() { const hex = () => Math.random().toString(36).slice(2, 8).toUpperCase(), d = ['sda', 'sdb', 'sdc', 'sdd'], ser = d.map(() => 'WD' + hex()), bad = R([1, 2, 3]), bays = shuf([0, 1, 2, 3]);
  const out = `NAME   SIZE SERIAL\n${d.map((x, i) => `${x}   4T  ${ser[i]}`).join('\n')}`;
  const art = `<pre class="fpre gout"><span class="dim"># </span>lsblk -d -o NAME,SIZE,SERIAL\n${out}</pre>` + svg(220, 92, bays.map((di, b) => `<g class="gt" data-gt="${di}" tabindex="0"><rect class="gbay" x="${6 + b * 53}" y="8" width="48" height="76" rx="3"/><path d="M${12 + b * 53} 24h36M${12 + b * 53} 29h36" stroke="#5a5357"/><circle class="ledok" cx="${14 + b * 53}" cy="16" r="2.5"/><text class="gl" x="${30 + b * 53}" y="44" text-anchor="middle">Bay ${b}</text><text class="gls" x="${30 + b * 53}" y="62" text-anchor="middle">${ser[di]}</text></g>`).join(''));
  return { mode: 'tap', k: 'disk', title: 'Pull the right disk', q: `smartctl says ${d[bad]} is failing. Tap the bay to pull.`, art, want: [String(bad)], w: `Match the serial, ${ser[bad]}, not the letter: bay numbers and sdX names rarely line up, and pulling a healthy disk can take a degraded array down.` }; }

 // ---------- 8. Blinking lights
 const LEDS = [
  [{ disk: 2 }, 'The disk in bay 2 has failed', 'An amber disk LED marks a failed or failing disk. Check it in the OS, then replace that bay.'],
  [{ psu: 2 }, 'One power supply has failed', 'PSU2 is amber while PSU1 is green: the server runs on one PSU and has lost its spare.'],
  [{ health: 1 }, 'A fault is logged: check the BMC/IPMI log', 'The health LED is generic. The BMC event log (ipmitool sel list) says what it is.'],
  [{ link: 1 }, 'NIC 1 has no link: check the cable and switch port', 'A dark link LED on a port that should be used means no link at all.'],
 ];
 function g8() { const [s, right, w] = R(LEDS), wrong = LEDS.map(x => x[1]);
  const L = (x, y, on, lab) => `<circle class="${on ? 'ledbad' : 'ledok'}" cx="${x}" cy="${y}" r="4"/><text class="gls" x="${x}" y="${y + 14}" text-anchor="middle">${lab}</text>`;
  const art = svg(240, 100, `<rect class="hwb" x="4" y="6" width="232" height="88" rx="4"/>${[0,1,2,3].map(i => `<rect class="gbay" x="${12 + i * 40}" y="14" width="34" height="44" rx="2"/><path class="gd" d="M${16 + i * 40} 34h26M${16 + i * 40} 40h26M${16 + i * 40} 46h26" style="stroke:#5a5357"/>${L(29 + i * 40, 24, s.disk === i, 'Bay ' + i)}`).join('')}${L(184, 24, s.psu === 1, 'PSU1')}${L(214, 24, s.psu === 2, 'PSU2')}${L(184, 58, s.health, 'Health')}${s.link ? `<circle class="ledoff" cx="214" cy="58" r="4"/><text class="gls" x="214" y="72" text-anchor="middle">NIC1</text>` : L(214, 58, 0, 'NIC1')}`);
  const { o, a } = opts(right, wrong); return { mode: 'mc', k: 'led', title: 'Blinking lights', art, q: 'What does the front panel tell you?', o, a, w }; }

 // ---------- 9. POST and beep codes
 const POST = [
  ['Fans spin, no picture, and it beeps over and over right after a RAM upgrade.', 'A DIMM is not seated properly', 'Repeated beeps at power on usually mean memory. Reseat the new DIMMs firmly until both clips close.'],
  ['Nothing at all: no fans, no lights, no beep.', 'No power: the cord, the PDU or the PSU', 'With no fans at all, the board never got power. Check the cord and PDU first, then the PSU.'],
  ['It passes POST, then shows "No bootable device".', 'Wrong boot order, or the boot disk is not found', 'The hardware is fine. Firmware cannot find a disk to boot: check the boot order and the disk.'],
  ['Every boot says "CMOS checksum error" and the clock shows the year 2000.', 'The CMOS battery is flat', 'Settings and the clock are lost at every power off: replace the coin cell battery.'],
  ['It stops at "Configuring memory" after adding two DIMMs.', 'The new DIMMs are in the wrong slots or do not match', 'Mixed or wrongly placed DIMMs can stop memory training. Check the slot order and the part numbers.'],
 ];
 function g9() { const [sym, right, w] = R(POST), { o, a } = opts(right, POST.map(x => x[1])); return { mode: 'mc', k: 'post', title: 'Won\'t boot', art: `<p class="gsym">${sym}</p>`, q: 'What is the most likely cause?', o, a, w }; }

 // ---------- 10. Hot or cold swap?
 const SWAP = [['A disk in a hot-swap caddy', true, 'Hot-swap bays are made for this: pull it while running.'], ['A redundant power supply', true, 'With two PSUs, one can be swapped while the other carries the load.'], ['A fan in a hot-swap fan module', true, 'Server fan modules are usually hot-swap. Be quick: airflow drops.'], ['A DIMM', false, 'Memory is never hot-swapped in normal servers. Power off first.'], ['The CPU', false, 'Always power off, and use the socket tool.'], ['A PCIe network card', false, 'Most servers need a power off for PCIe cards.'], ['The M.2 boot drive on the board', false, 'It sits on the board, and the OS runs from it: power off.']];
 function g10() { const [p, hot, w] = R(SWAP); return { mode: 'mc', k: 'swap', title: 'Hot or cold swap?', art: `<p class="gsym">${p}</p>`, q: 'Can you replace it while the server runs?', o: ['Yes, hot swap', 'No, power off first'], a: hot ? 0 : 1, two: true, w }; }

 // ---------- 11. RAID survival
 const LVL = { 'RAID 0': [2, f => f.length === 0], 'RAID 1': [2, f => f.length < 2], 'RAID 5': [4, f => f.length < 2], 'RAID 6': [5, f => f.length < 3], 'RAID 10': [4, f => !(f.includes(0) && f.includes(1)) && !(f.includes(2) && f.includes(3))] };
 function g11() { const lv = R(Object.keys(LVL)), [n, alive] = LVL[lv], order = shuf([...Array(n).keys()]).slice(0, Math.min(2, n)), steps = []; const f = [];
  const draw = F => svg(240, 70, `<text class="gl" x="6" y="14">${lv}${lv === 'RAID 10' ? ' (mirrors: d1+d2, d3+d4)' : ''}</text>${[...Array(n).keys()].map(i => `<rect class="${F.includes(i) ? 'gfail' : 'gbay'}" x="${6 + i * 46}" y="22" width="40" height="40" rx="3"/><text class="gl" x="${26 + i * 46}" y="47" text-anchor="middle">${F.includes(i) ? '✗' : 'd' + (i + 1)}</text>`).join('')}`);
  for (const d of order) { f.push(d); const ok = alive(f); steps.push({ art: draw([...f]), q: `d${d + 1} fails${f.length > 1 ? ' too' : ''}. Is the data still there?`, a: ok ? 0 : 1 }); if (!ok) break; }
  const W = { 'RAID 0': 'RAID 0 has no copy: one failed disk loses everything.', 'RAID 1': 'A mirror survives as long as one copy is left.', 'RAID 5': 'RAID 5 survives one failed disk, not two.', 'RAID 6': 'RAID 6 has two parity blocks: it survives any two failed disks.', 'RAID 10': 'RAID 10 survives as long as each mirror pair keeps one disk.' };
  return { mode: 'steps', k: 'raid', title: 'RAID survival', steps, o: ['Yes, still there', 'No, data lost'], w: W[lv] }; }

 // ---------- 12. Pick the RAID
 const NEED = [['4 disks of 4 TB. Survive any two failed disks.', 'RAID 6', 'RAID 6: two disks of parity, 8 TB usable.'], ['4 disks of 4 TB. Survive one failed disk, as much space as possible.', 'RAID 5', 'RAID 5: one disk of parity, 12 TB usable.'], ['2 disks of 2 TB for the OS. Survive one failure.', 'RAID 1', 'RAID 1 mirrors the two disks: 2 TB usable.'], ['4 disks of 4 TB for a busy database: fast writes and survive a failure.', 'RAID 10', 'RAID 10: mirrors striped together, no parity to compute, 8 TB usable.'], ['2 disks of 2 TB for scratch data you can lose. As fast as possible.', 'RAID 0', 'RAID 0 stripes with no copy: fast, 4 TB, and nothing survives a failure.']];
 function g12() { const [s, r, w] = R(NEED), { o, a } = opts(r, ['RAID 0', 'RAID 1', 'RAID 5', 'RAID 6', 'RAID 10']); return { mode: 'mc', k: 'raidpick', title: 'Pick the RAID', art: `<p class="gsym">${s}</p>`, q: 'Which RAID level?', o, a, w }; }

 // ---------- 13. Power budget
 function g13() { const cpu = R([125, 165, 205]), dimm = R([8, 12, 16]), disk = R([4, 8, 12]), P = [['2 CPUs', 2 * cpu], [dimm + ' DIMMs', dimm * 5], [disk + ' disks', disk * 10], ['Fans and board', 80], ['NIC and HBA', 40]], tot = P.reduce((s, x) => s + x[1], 0), need = tot * 1.25, psus = [500, 750, 1000, 1300, 1600], right = psus.find(p => p >= need) || 1600;
  const art = `<pre class="fpre gout">${P.map(x => `${x[0].padEnd(16)}${String(x[1]).padStart(4)} W`).join('\n')}\n${'Total'.padEnd(16)}${String(tot).padStart(4)} W</pre>`;
  const o = psus.filter(p => Math.abs(psus.indexOf(p) - psus.indexOf(right)) <= 2).slice(0, 4); return { mode: 'mc', k: 'psu', title: 'Power budget', art, q: 'Keep 25% headroom. Pick the smallest PSU that is enough.', o: o.map(p => p + ' W'), a: o.indexOf(right), w: `${tot} W × 1.25 = ${Math.round(need)} W, so ${right} W. Smaller would run near its limit and hot.` }; }

 // ---------- 14. Cable trace
 function g14() { const perm = shuf([0, 1, 2, 3]), q = R([0, 1, 2, 3]), X = i => 30 + i * 60;
  const art = svg(240, 170, `${[0,1,2,3].map(i => `<rect class="gbay" x="${X(i) - 20}" y="6" width="40" height="22" rx="3"/><text class="gl" x="${X(i)}" y="21" text-anchor="middle">eth${i}</text>`).join('')}${perm.map((p, i) => `<path class="gwire" d="M${X(i)} 28C${X(i)} ${70 + i * 8} ${X(p)} ${100 - i * 8} ${X(p)} 136"/>`).join('')}${[0,1,2,3].map(i => `<g class="gt" data-gt="${i}" tabindex="0"><rect class="gport" x="${X(i) - 20}" y="136" width="40" height="26" rx="3"/><text class="gl" x="${X(i)}" y="153" text-anchor="middle">${i + 1}</text></g>`).join('')}`);
  return { mode: 'tap', k: 'trace', title: 'Cable trace', q: `Which switch port is eth${q} plugged into? Tap it.`, art, want: [String(perm[q])], w: `eth${q} goes to switch port ${perm[q] + 1}. On a real switch, LLDP (lldpctl) can tell you without tracing.` }; }

 // ---------- 15. Boot order
 const BOOT = [['Install RHEL from the ISO mounted in the BMC as virtual media.', 'UEFI: Virtual CD/DVD'], ['Install over the network from the PXE server.', 'UEFI: PXE IPv4 (NIC 1)'], ['The install is done. Boot the new system normally.', 'UEFI: Red Hat Enterprise Linux (NVMe)'], ['Boot the rescue USB stick to repair the system.', 'UEFI: USB stick']];
 function g15() { const [s, r] = R(BOOT), all = BOOT.map(x => x[1]), list = shuf(all); return { mode: 'mc', k: 'boot', title: 'Boot order', art: `<p class="gsym">${s}</p><pre class="fpre gout">Boot menu\n${list.map((x, i) => `${i + 1}. ${x}`).join('\n')}</pre>`, q: 'Which entry goes first?', o: list, a: list.indexOf(r), w: `Put "${r}" first (or pick it once from the one-time boot menu, often F11/F12).` }; }

 const EXTRA = {
  'front-panel': svg(240, 100, `<rect class="hwb" x="4" y="6" width="232" height="88" rx="4"/>${[0,1,2,3].map(i => `<rect class="gbay" x="${12 + i * 40}" y="14" width="34" height="72" rx="2"/><path d="M${16 + i * 40} 40h26M${16 + i * 40} 46h26M${16 + i * 40} 52h26" stroke="#5a5357"/><circle class="${i === 2 ? 'ledbad' : 'ledok'}" cx="${20 + i * 40}" cy="22" r="3"/><text class="gls" x="${29 + i * 40}" y="78" text-anchor="middle">Bay ${i}</text>`).join('')}<circle class="ledok" cx="184" cy="24" r="4"/><text class="gls" x="184" y="38" text-anchor="middle">PSU1</text><circle class="ledok" cx="214" cy="24" r="4"/><text class="gls" x="214" y="38" text-anchor="middle">PSU2</text><circle class="ledok" cx="199" cy="62" r="4"/><text class="gls" x="199" y="76" text-anchor="middle">health</text>`),
  raid: svg(240, 70, `<text class="gl" x="6" y="14">RAID 5, degraded</text>${[0,1,2,3].map(i => `<rect class="${i === 1 ? 'gfail' : 'gbay'}" x="${6 + i * 58}" y="22" width="52" height="40" rx="3"/><text class="gl" x="${32 + i * 58}" y="47" text-anchor="middle">${i === 1 ? '✗' : 'd' + (i + 1)}</text>`).join('')}`),
 };
 const ALL = { part: g1, port: g2, speed: g3, plug: g4, dimm: g5, rack: g6, disk: g7, led: g8, post: g9, swap: g10, raid: g11, raidpick: g12, psu: g13, trace: g14, boot: g15 };
 return { ALL, art: n => PARTS[n] || PORTS[n] || EXTRA[n] || '', any(skip = []) { const k = R(Object.keys(ALL).filter(x => !skip.includes(x))) || 'part'; return ALL[k](); } };
})();
