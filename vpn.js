// The practice server learns a self-hosted VPN (AmneziaWG, a WireGuard fork that hides from DPI):
// awg, awg-quick and the awg-quick@ service, sysctl with /etc/sysctl.d, umask, ( subshells ),
// <(process substitution), qrencode, tcpdump and curl ifconfig.me. Then three labs use it.
(() => {
const P = Sim.prototype;
const AWG = '/etc/amnezia/amneziawg', KEYS = '/etc/wireguard', PUBIP = '203.0.113.10';

// ---- keys: 32 bytes in base64, 44 characters. Deterministic, so a replay gives the same keys.
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const bytes = s => { let h = 2166136261 >>> 0; const o = []; for (let k = 0; k < 32; k++) { for (const c of s + k) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; o.push(h & 255) } return o };
const b64 = b => { let o = ''; for (let i = 0; i < b.length; i += 3) { const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0); o += B64[n >> 18 & 63] + B64[n >> 12 & 63] + (i + 1 < b.length ? B64[n >> 6 & 63] : '=') + (i + 2 < b.length ? B64[n & 63] : '=') } return o };
const isKey = k => /^[A-Za-z0-9+/]{42}[AEIMQUYcgkosw048]=$/.test(k || '');
const pubOf = k => b64(bytes('pub:' + k));
P.awgKey = function (what = 'priv') { this.awgN = (this.awgN || 0) + 1; return b64(bytes(`${what}:${this.host}:${this.awgN}`)) };
globalThis.AWG_PUB = pubOf;

// ---- config files: [Interface] and [Peer] sections
const IFK = ['Address', 'ListenPort', 'PrivateKey', 'DNS', 'MTU', 'Table', 'PreUp', 'PostUp', 'PreDown', 'PostDown', 'SaveConfig', 'FwMark', 'Jc', 'Jmin', 'Jmax', 'S1', 'S2', 'H1', 'H2', 'H3', 'H4'];
const PK = ['PublicKey', 'PresharedKey', 'AllowedIPs', 'Endpoint', 'PersistentKeepalive'];
const QUICK = ['Address', 'DNS', 'MTU', 'Table', 'PreUp', 'PostUp', 'PreDown', 'PostDown', 'SaveConfig'];
const OBF = ['Jc', 'Jmin', 'Jmax', 'S1', 'S2', 'H1', 'H2', 'H3', 'H4'];
function parseConf(text, strict) {
  const r = { i: {}, peers: [], err: null }; let sec = null;
  for (const raw of (text || '').split('\n')) {
    const l = raw.replace(/#.*/, '').trim(); if (!l) continue;
    if (/^\[Interface\]$/i.test(l)) { sec = r.i; continue } if (/^\[Peer\]$/i.test(l)) { sec = {}; r.peers.push(sec); continue }
    const m = l.match(/^(\w+)\s*=\s*(.*)$/); const keys = sec === r.i ? (strict ? IFK.filter(k => !QUICK.includes(k)) : IFK) : PK;
    const k = m && keys.find(x => x.toLowerCase() === m[1].toLowerCase());
    if (!sec || !k) { r.err = `Line unrecognized: \`${l.replace(/\s+/g, '')}'`; return r }
    sec[k] = m[2].trim();
    if ((k === 'PrivateKey' || k === 'PublicKey' || k === 'PresharedKey') && !isKey(sec[k])) { r.err = `Key is not the correct length or format: \`${sec[k]}'`; return r }
  }
  return r;
}
// The junk settings: the rules AmneziaWG checks. Returns a problem, or ''.
function obfBad(i) {
  const n = k => i[k] === undefined ? null : Number(i[k]); if (OBF.every(k => i[k] === undefined)) return '';
  if (OBF.some(k => i[k] !== undefined && !/^\d+$/.test(i[k]))) return 'the junk settings must be whole numbers';
  const [Jc, Jmin, Jmax, S1, S2] = ['Jc', 'Jmin', 'Jmax', 'S1', 'S2'].map(n), H = ['H1', 'H2', 'H3', 'H4'].map(n);
  if (Jc !== null && (Jc < 1 || Jc > 128)) return 'Jc must be from 1 to 128';
  if (Jmin !== null && Jmax !== null && Jmin >= Jmax) return 'Jmin must be smaller than Jmax';
  if ((S1 !== null && (S1 < 0 || S1 > 150)) || (S2 !== null && (S2 < 0 || S2 > 150))) return 'S1 and S2 must be at most 150';
  if (S1 !== null && S2 !== null && S1 + 56 === S2) return 'S1 + 56 must not be equal to S2';
  if (H.some(h => h !== null && (h < 5 || h > 4294967295))) return 'H1 to H4 must be from 5 to 4294967295';
  if (new Set(H.filter(h => h !== null)).size !== H.filter(h => h !== null).length) return 'H1, H2, H3 and H4 must all be different';
  return '';
}
globalThis.AWG_CONF = { parse: parseConf, obfBad, isKey, pubOf };

// ---- the running interface: S.awg.awg0 = { priv, port, obf, addr, peers: [{ pub, ips, hs, rx, tx }] }
function bring(S, name, text, quiet) {
  const c = parseConf(text); if (c.err) return { err: c.err + '\nConfiguration parsing error' };
  const i = c.i; if (!i.PrivateKey) return { err: 'Configuration parsing error: no PrivateKey' };
  const ob = obfBad(i); if (ob) return { err: `Invalid junk settings: ${ob}` };
  const port = Number(i.ListenPort || 0); if (S.awg && Object.entries(S.awg).some(([n, x]) => n !== name && x.port === port && port)) return { err: `Unable to modify interface: Address already in use` };
  const old = S.awg?.[name];
  const peers = c.peers.map(p => { const o = old?.peers.find(q => q.pub === p.PublicKey); return { pub: p.PublicKey, ips: (p.AllowedIPs || '').split(/\s*,\s*/).filter(Boolean), end: p.Endpoint || '', keep: p.PersistentKeepalive || '', hs: o?.hs || 0, rx: o?.rx || 0, tx: o?.tx || 0 } });
  return { dev: { priv: i.PrivateKey, port, obf: Object.fromEntries(OBF.filter(k => i[k] !== undefined).map(k => [k, Number(i[k])])), addr: (i.Address || '').split(/\s*,\s*/).filter(Boolean), dns: i.DNS || '', peers, since: Date.now() } };
}
const confOf = (S, name) => S.read(`${AWG}/${name}.conf`);
function quickUp(S, name, io) {
  S.awg ??= {}; if (S.awg[name]) { io.e(`awg-quick: \`${name}' already exists`); return 1 }
  const t = confOf(S, name); if (t === null) { io.e(`awg-quick: \`${AWG}/${name}.conf' does not exist`); return 1 }
  io.e(`[#] ip link add ${name} type amneziawg`); io.e('[!] Missing AmneziaWG kernel module. Falling back to slow userspace implementation.'); io.e(`[#] amneziawg-go ${name}`); if (!S.env.PATH.split(':').some(d => S.look(d + '/amneziawg-go').node)) { io.e('/usr/bin/awg-quick: line 99: amneziawg-go: command not found'); return 1 }
  const r = bring(S, name, t); if (r.err) { io.e(r.err); io.e(`[#] ip link delete dev ${name}`); return 1 }
  S.awg[name] = r.dev; io.e(`[#] awg setconf ${name} /dev/fd/63`); for (const a of r.dev.addr) io.e(`[#] ip -${a.includes(':') ? 6 : 4} address add ${a} dev ${name}`); io.e(`[#] ip link set mtu 1420 up dev ${name}`);
  if (r.dev.dns) io.e(`[#] resolvconf -a ${name} -m 0 -x`); return 0;
}
function quickDown(S, name, io) { if (!S.awg?.[name]) { io.e(`awg-quick: \`${name}' is not an AmneziaWG interface`); return 1 } delete S.awg[name]; S.awgDrops = (S.awgDrops || 0) + 1; io.e(`[#] ip link delete dev ${name}`); return 0 }
// What clients out on the internet are doing (set by a lab): they get a handshake when the server knows their key.
// VPN traffic gets out only with forwarding on and a policy that masquerades it.
P.awgNat = function () { const z = Object.entries(this.fw.run?.zones || {}).find(([, o]) => o.interfaces?.includes('awg0'))?.[0]; return this.sysGet('net.ipv4.ip_forward') === '1' && Object.values(this.fw.run?.policies || {}).some(p => p.masq && p.target === 'ACCEPT' && (p.ingress.includes(z) || p.ingress.includes('ANY')) && p.egress.includes('public')) };
P.awgTick = function () { const nat = this.awgNat(); for (const [n, d] of Object.entries(this.awg || {})) for (const p of d.peers) { const c = (this.vpnClients || []).find(x => x.pub === p.pub && x.dev === n); if (c && d.port === c.port) { p.hs = Date.now() - (c.ago || 20) * 1000; p.rx = c.rx || 48210; p.tx = nat ? c.tx || 913744 : 1900; p.end = c.from } } };

// ---- awg
const human = b => b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(2)} KiB` : `${(b / 1048576).toFixed(2)} MiB`;
const agoTxt = t => { const s = Math.max(1, Math.round((Date.now() - t) / 1000)); return s < 60 ? `${s} seconds ago` : `${Math.floor(s / 60)} minute${s >= 120 ? 's' : ''}, ${s % 60} seconds ago` };
CMD.awg = function (a, io) {
  if (!onPath(this, 'awg')) { io.e('bash: awg: command not found...'); return 127 }
  const [c, ...r] = a;
  if (c === '--version' || c === '-v') { io.p('amneziawg-tools v1.0.20241018 - https://amnezia.org'); return 0 }
  if (!c || c === 'help' || c === '--help') { io.p('Usage: awg <cmd> [<args>]\n\nAvailable subcommands:\n  show: Shows the current configuration and device information\n  showconf: Shows the current configuration of a given AmneziaWG interface, for use with `setconf\'\n  set: Change the current configuration, add peers, remove peers, or change peers\n  setconf: Applies a configuration file to an AmneziaWG interface\n  addconf: Appends a configuration file to an AmneziaWG interface\n  syncconf: Synchronizes a configuration file to an AmneziaWG interface\n  genkey: Generates a new private key and writes it to stdout\n  genpsk: Generates a new preshared key and writes it to stdout\n  pubkey: Reads a private key from stdin and writes a public key to stdout'); return c ? 0 : 1 }
  if (c === 'genkey' || c === 'genpsk') { if (io.tty) io.e('Warning: writing to world accessible file.\nConsider setting the umask to 077 and trying again.'); io.p(this.awgKey(c)); return 0 }
  if (c === 'pubkey') { const k = (io.in ?? '').trim(); if (!k && io.in === null) { io.e('awg pubkey reads the private key from stdin. Use: awg pubkey < FILE'); return 1 } if (!isKey(k)) { io.e('awg: Key is not the correct length or format'); return 1 } io.p(pubOf(k)); return 0 }
  if (this.user !== 'root' && c !== 'genkey') { io.e('Unable to access interface: Operation not permitted'); return 1 }
  this.awgTick(); const D = this.awg || {};
  if (c === 'show') { const n = r[0] && r[0] !== 'all' && r[0] !== 'interfaces' ? r[0] : null;
    if (r[0] === 'interfaces') { if (Object.keys(D).length) io.p(Object.keys(D).join(' ')); return 0 }
    if (n && !D[n]) { io.e(`Unable to access interface: No such device`); return 1 }
    const what = r[1]; const show = (name, d) => { if (what === 'public-key') return io.p(pubOf(d.priv)); if (what === 'private-key') return io.p(d.priv); if (what === 'listen-port') return io.p(String(d.port)); if (what === 'peers') return d.peers.length && io.p(d.peers.map(p => p.pub).join('\n')); if (what === 'allowed-ips') return d.peers.forEach(p => io.p(`${p.pub}\t${p.ips.join(' ') || '(none)'}`)); if (what === 'latest-handshakes') return d.peers.forEach(p => io.p(`${p.pub}\t${p.hs ? Math.floor(p.hs / 1000) : 0}`));
      io.p(`${col('1;32', 'interface')}: ${col('32', name)}\n  ${col('1', 'public key')}: ${pubOf(d.priv)}\n  ${col('1', 'private key')}: (hidden)\n  ${col('1', 'listening port')}: ${d.port}${Object.entries(d.obf).map(([k, v]) => `\n  ${col('1', k.toLowerCase())}: ${v}`).join('')}`);
      for (const p of [...d.peers].sort((x, y) => (y.hs || 0) - (x.hs || 0))) io.p(`\n${col('1;33', 'peer')}: ${col('33', p.pub)}${p.hs && p.end ? `\n  ${col('1', 'endpoint')}: ${p.end}` : ''}\n  ${col('1', 'allowed ips')}: ${p.ips.join(', ') || '(none)'}${p.hs ? `\n  ${col('1', 'latest handshake')}: ${agoTxt(p.hs)}\n  ${col('1', 'transfer')}: ${human(p.rx)} received, ${human(p.tx)} sent` : ''}${p.keep ? `\n  ${col('1', 'persistent keepalive')}: every ${p.keep} seconds` : ''}`) };
    for (const [name, d] of Object.entries(D)) if (!n || n === name) show(name, d); return 0 }
  if (c === 'showconf') { const d = D[r[0]]; if (!d) { io.e('Unable to access interface: No such device'); return 1 } io.p(`[Interface]\nListenPort = ${d.port}\nPrivateKey = ${d.priv}${Object.entries(d.obf).map(([k, v]) => `\n${k} = ${v}`).join('')}`); for (const p of d.peers) io.p(`\n[Peer]\nPublicKey = ${p.pub}\nAllowedIPs = ${p.ips.join(', ')}${p.end ? '\nEndpoint = ' + p.end : ''}`); return 0 }
  if (c === 'setconf' || c === 'syncconf' || c === 'addconf') { const [n, f] = r; if (!D[n]) { io.e('Unable to modify interface: No such device'); return 1 } if (!f) { io.e(`Usage: awg ${c} <interface> <configuration filename>`); return 1 } const t = this.read(f); if (t === null) { io.e(`fopen: No such file or directory`); return 1 }
    const p = parseConf(t, true); if (p.err) { io.e(p.err + (/Line unrecognized: `(Address|DNS|MTU|Table|Pre|Post|SaveConfig)/.test(p.err) ? '\nConfiguration parsing error\n(That line is for awg-quick. Give awg the stripped file: awg syncconf awg0 <(awg-quick strip awg0))' : '\nConfiguration parsing error')); return 1 }
    const b = bring(this, n, c === 'addconf' ? (awgText(D[n]) + '\n' + t) : t.replace(/^\[Interface\]/m, '[Interface]\nPrivateKey = ' + (p.i.PrivateKey || D[n].priv))); if (b.err) { io.e(b.err); return 1 }
    if (c === 'setconf') for (const q of b.dev.peers) { q.hs = 0; q.rx = 0; q.tx = 0 }
    b.dev.addr = D[n].addr; b.dev.port = p.i.ListenPort ? Number(p.i.ListenPort) : D[n].port; D[n] = b.dev; return 0 }
  if (c === 'set') { const [n, ...x] = r; const d = D[n]; if (!d) { io.e('Unable to modify interface: No such device'); return 1 }
    for (let i = 0; i < x.length; i++) { if (x[i] === 'listen-port') d.port = Number(x[++i]); else if (x[i] === 'peer') { const k = x[++i]; if (!isKey(k)) { io.e(`Key is not the correct length or format: \`${k}'`); return 1 } let q = d.peers.find(p => p.pub === k); if (x[i + 1] === 'remove') { d.peers = d.peers.filter(p => p !== q); i++; continue } if (!q) d.peers.push(q = { pub: k, ips: [], hs: 0, rx: 0, tx: 0 }); while (x[i + 1] && x[i + 1] !== 'peer') { const o = x[++i]; if (o === 'allowed-ips') q.ips = x[++i].split(',').filter(Boolean); else if (o === 'endpoint' || o === 'persistent-keepalive' || o === 'preshared-key') i++ } } }
    return 0 }
  io.e(`Invalid subcommand: \`${c}'`); return 1;
};
const awgText = d => `[Interface]\nPrivateKey = ${d.priv}\nListenPort = ${d.port}\n` + d.peers.map(p => `[Peer]\nPublicKey = ${p.pub}\nAllowedIPs = ${p.ips.join(', ')}\n`).join('');

// ---- awg-quick
CMD['awg-quick'] = function (a, io) {
  if (!onPath(this, 'awg-quick')) { io.e('bash: awg-quick: command not found...'); return 127 }
  const [c, x] = a; if (!c || !x || !/^(up|down|strip|save)$/.test(c)) { io.e('Usage: awg-quick [ up | down | save | strip ] [ CONFIG_FILE | INTERFACE ]'); return 1 }
  if (this.user !== 'root') { io.e('awg-quick must be run as root. Please enter the password for root to continue:'); return 1 }
  const name = x.replace(/^.*\//, '').replace(/\.conf$/, ''); if (x.includes('/') && x !== `${AWG}/${name}.conf`) { io.e(`awg-quick: (In this practice server, keep the config in ${AWG}/)`); return 1 }
  if (c === 'strip') { const t = confOf(this, name); if (t === null) { io.e(`awg-quick: \`${AWG}/${name}.conf' does not exist`); return 1 } io.p(t.split('\n').filter(l => { const k = l.replace(/#.*/, '').trim().match(/^(\w+)\s*=/); return l.replace(/#.*/, '').trim() && !(k && QUICK.some(q => q.toLowerCase() === k[1].toLowerCase())) }).map(l => l.replace(/\s*#.*/, '')).filter(Boolean).join('\n')); return 0 }
  if (c === 'save') { io.e('awg-quick: (save is not needed here: edit the .conf file)'); return 1 }
  const u = this.units[`awg-quick@${name}`]; if (c === 'up') { const r = quickUp(this, name, io); if (!r && u) { } return r }
  return quickDown(this, name, io);
};
// ---- the service: awg-quick@awg0 runs awg-quick up awg0 at start and down at stop; reload = syncconf.
UNIT['awg-quick@awg0'] = 'AmneziaWG via awg-quick(8) for awg0';
const st0 = P.startUnit, sp0 = P.stopUnit;
P.startUnit = function (n) { if (!/^awg-quick@/.test(n)) return st0.call(this, n); const u = this.units[n], name = n.split('@')[1], L = []; if (this.awg?.[name]) { u.active = true; return } const io = { p: s => L.push(s), e: s => L.push(s), out: s => L.push(s), err: s => L.push(s), in: null };
  this.jl('systemd', `Starting ${UNIT[n] || n}...`); const r = quickUp(this, name, io); for (const l of L) this.jl('awg-quick', l); u.since = Date.now();
  if (r) { u.active = false; u.failed = true; this.jl('systemd', `${n}.service: Main process exited, code=exited, status=1/FAILURE`); this.jl('systemd', `${n}.service: Failed with result 'exit-code'.`); this.jl('systemd', `Failed to start ${UNIT[n] || n}.`) } else { u.active = true; u.failed = false; this.jl('systemd', `Finished ${UNIT[n] || n}.`) } };
P.stopUnit = function (n) { if (!/^awg-quick@/.test(n)) return sp0.call(this, n); const u = this.units[n], name = n.split('@')[1]; if (this.awg?.[name]) quickDown(this, name, { p: () => { }, e: s => this.jl('awg-quick', s) }); if (u) { u.active = false; u.failed = false } };
const sc0 = CMD.systemctl; CMD.systemctl = function (a, io, n) {
  const i = a.findIndex(x => /^awg-quick@/.test(x)); const un = i >= 0 ? a[i].replace(/\.service$/, '') : null;
  if (un && !this.units[un] && /^awg-quick@[\w-]+$/.test(un)) { const name = un.split('@')[1]; if (this.look('/usr/lib/systemd/system/awg-quick@.service').node) { this.units[un] = { enabled: false, active: false, wanted: 'multi-user.target' }; UNIT[un] = `AmneziaWG via awg-quick(8) for ${name}` } }
  if (un && a[0] === 'reload' && this.units[un]?.active) { const name = un.split('@')[1], t = confOf(this, name); const b = t !== null && bring(this, name, t); if (!b || b.err) { io.e(`Job for ${un}.service failed.`); this.jl('awg-quick', b?.err || 'no config'); return 1 } b.dev.addr = this.awg[name].addr; this.awg[name] = b.dev; return 0 }
  const r = sc0.call(this, a, io, n); const U = un && this.units[un];
  if (U && U.failed && /^(start|restart|reload-or-restart|try-restart)$|^enable$/.test(a[0]) && (a[0] !== 'enable' || a.includes('--now'))) { io.e(`Job for ${un}.service failed because the control process exited with error code.\nSee "systemctl status ${un}.service" and "journalctl -xeu ${un}.service" for details.`); return 1 }
  return r;
};

// ---- sysctl, and /proc/sys
const SYSDEF = { 'net.ipv4.ip_forward': '0', 'net.ipv4.conf.all.rp_filter': '1', 'net.ipv6.conf.all.forwarding': '0', 'net.ipv6.conf.all.disable_ipv6': '0', 'vm.swappiness': '60', 'vm.overcommit_memory': '0', 'kernel.panic': '0', 'net.core.somaxconn': '4096', 'fs.file-max': '9223372036854775807' };
const sysRead = t => (t || '').split('\n').map(l => l.replace(/[#;].*/, '').trim()).filter(Boolean).map(l => { const m = l.match(/^-?([\w./-]+)\s*=\s*(.*)$/); return m ? [m[1].replace(/\//g, '.'), m[2].trim()] : [l, null] });
P.sysFiles = function () { const d = this.look('/etc/sysctl.d').node ? this.kids('/etc/sysctl.d').filter(f => f.endsWith('.conf')).sort().map(f => '/etc/sysctl.d/' + f) : []; return [...d, ...(this.look('/etc/sysctl.conf').node ? ['/etc/sysctl.conf'] : [])] };
P.sysBoot = function () { this.sysk = { ...SYSDEF, 'kernel.hostname': this.host }; for (const f of this.sysFiles()) for (const [k, v] of sysRead(this.read(f))) if (v !== null && k in this.sysk) this.sysk[k] = v };
P.sysGet = function (k) { if (!this.sysk) this.sysBoot(); return this.sysk[k] };
const bu0 = P.bootUp; P.bootUp = function () { this.awg = {}; this.umask = undefined; this.sysk = null; const r = bu0.call(this); try { this.sysBoot() } catch { } return r };
CMD.sysctl = function (a, io) {
  if (!this.sysk) this.sysBoot(); const flags = a.filter(x => /^-/.test(x)), args = a.filter(x => !/^-/.test(x) || /^-?\w+\./.test(x) === false && false), q = flags.includes('-q'), nOnly = flags.includes('-n');
  const set = (k, v) => { k = k.replace(/\//g, '.'); if (!(k in this.sysk)) { io.e(`sysctl: cannot stat /proc/sys/${k.replace(/\./g, '/')}: No such file or directory`); return 255 } if (this.user !== 'root') { io.e(`sysctl: permission denied on key "${k}"`); return 255 } this.sysk[k] = v; if (!q) io.p(`${k} = ${v}`); return 0 };
  const load = (files, show) => { let c = 0; for (const f of files) { const t = this.read(f); if (t === null) { io.e(`sysctl: cannot open "${f}": No such file or directory`); c = 255; continue } if (show) io.p(`* Applying ${f} ...`); for (const [k, v] of sysRead(t)) { if (v === null) { io.e(`sysctl: ${f}: line is not of the form name=value: ${k}`); continue } c = set(k, v) || c } } return c };
  if (flags.includes('--system')) { io.p('* Applying /usr/lib/sysctl.d/10-default-yama-scope.conf ...\nkernel.yama.ptrace_scope = 0\n* Applying /usr/lib/sysctl.d/50-default.conf ...\nkernel.sysrq = 16\nkernel.core_uses_pid = 1\nnet.ipv4.conf.all.rp_filter = 1'); return load(this.sysFiles(), true) }
  if (flags.includes('-p') || flags.some(x => x.startsWith('--load'))) { const f = a.filter(x => !/^-/.test(x)); return load(f.length ? f : ['/etc/sysctl.conf']) }
  if (flags.includes('-a') || flags.includes('--all')) { io.p(Object.entries(this.sysk).sort().map(([k, v]) => `${k} = ${v}`).join('\n')); return 0 }
  const w = a.filter(x => !/^-/.test(x)); if (!w.length) { io.e('sysctl: no variables specified\nTry `sysctl --help\' for more information.'); return 255 } let c = 0;
  for (const x of w) { const m = x.match(/^([\w./-]+)=(.*)$/); if (m) { c = set(m[1], m[2]) || c; continue } const k = x.replace(/\//g, '.'); if (!(k in this.sysk)) { io.e(`sysctl: cannot stat /proc/sys/${k.replace(/\./g, '/')}: No such file or directory`); c = 255; continue } io.p(nOnly ? this.sysk[k] : `${k} = ${this.sysk[k]}`) }
  return c;
};
const cat0 = CMD.cat; CMD.cat = function (a, io, n) { if (a.length && a.every(x => /^\/proc\/sys\//.test(x))) { let c = 0; for (const x of a) { const v = this.read(x); if (v === null) { io.e(`cat: ${x}: No such file or directory`); c = 1 } else io.out(v) } return c } return cat0.call(this, a, io, n) };
const rd0 = P.read; P.read = function (p) { const m = typeof p === 'string' && p.match(/^\/proc\/sys\/(.+)$/); if (m) { const k = m[1].replace(/\//g, '.'); const v = this.sysGet(k); return v === undefined ? rd0.call(this, p) : v + '\n' } return rd0.call(this, p) };
const wr0 = P.write; P.write = function (p, text, app) { const m = typeof p === 'string' && p.match(/^\/proc\/sys\/(.+)$/); if (m) { const k = m[1].replace(/\//g, '.'); if (this.sysGet(k) === undefined) return 'No such file or directory'; if (this.user !== 'root') return 'Permission denied'; const v = (text || '').trim(); if (v) this.sysk[k] = v; return null } return wr0.call(this, p, text, app) };

// ---- umask: new files get 666 minus the mask, new directories 777 minus the mask
CMD.umask = function (a, io) { if (!a.length) { io.p((this.umask ?? 0o022).toString(8).padStart(4, '0')); return 0 } if (a[0] === '-S') { const u = this.umask ?? 0o022, s = x => 'rwx'.split('').filter((c, i) => !(x >> (2 - i) & 1)).join(''); io.p(`u=${s(u >> 6 & 7)},g=${s(u >> 3 & 7)},o=${s(u & 7)}`); return 0 } if (!/^[0-7]{1,4}$/.test(a[0])) { io.e(`-bash: umask: ${a[0]}: octal number out of range`); return 1 } this.umask = parseInt(a[0], 8); return 0 };
const cr0 = P.create; P.create = function (p, o) { const r = cr0.call(this, p, o); if (!r && this.umask !== undefined && o && o.m === undefined) { const n = this.look(p, false).node; if (n && (n.k === 'f' || n.k === 'd')) n.m = (n.k === 'd' ? 0o777 : 0o666) & ~this.umask } return r };

// ---- ( subshells ) and <(process substitution), before the normal shell sees the line
const depth = s => { let d = 0, q = ''; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === q) q = ''; continue } if (c === "'" || c === '"') { q = c; continue } if (c === '\\') { i++; continue } if (c === '(') d++; if (c === ')') d-- } return d };
const capture = (S, c) => { const keep = S.out, b = []; S.out = []; try { S.pipeCapture(lex(c), b) } catch (e) { b.push(e.message) } S.out = keep; return stripAnsi(b.join('')) };
const run0 = P.run; P.run = function (line) {
  if (this.pending || typeof line !== 'string') return run0.call(this, line);
  if (/<\(/.test(line) && !/^\s*\(/.test(line)) line = line.replace(/<\(((?:[^()]|\([^()]*\))*)\)/g, (_, c) => { this.fdn = (this.fdn || 62) + 1; if (!this.root.get('/dev/fd')) this.root.set('/dev/fd', { ...mkNode('d') }); this.root.set('/dev/fd/' + this.fdn, { ...mkNode('f'), c: capture(this, c) }); return '/dev/fd/' + this.fdn });
  const tl = line.trim(); if (!/^\((?!\()/.test(tl)) return run0.call(this, line);
  if (depth(tl) > 0) { const L = [line], self = this; this.log.push(line); this.out = []; this.act = null; this.hist.push(line); const more = x => { L.push(x); if (depth(L.join('\n')) <= 0) { const keep = self.out; self.pending = null; self.log.pop(); self.hist.pop(); const o = P.run.call(self, L.join('\n')); self.out = keep.concat(o); return self.code } return self.ask('> ', more) }; this.ask('> ', more); return this.out }
  // A subshell: cd, variables and umask inside it are forgotten afterwards.
  const end = tl.lastIndexOf(')'), inner = tl.slice(1, end), after = tl.slice(end + 1).trim();
  this.log.push(line); this.out = []; this.act = null; this.hist.push(line);
  const save = { cwd: this.cwd, env: { ...this.env }, um: this.umask }; let t; try { t = lex(inner.replace(/^\s*\n/, '')) } catch (e) { this.out.push('-bash: ' + e.message + '\n'); this.code = 2; return this.out }
  if (t.length) this.list(t, this.last ?? 0); this.cwd = save.cwd; this.env = save.env; this.umask = save.um; this.last = this.code;
  if (after) { const o = this.out, c = this.code; if (/^(&&|\|\||;)/.test(after) && !(/^&&/.test(after) && c) && !(/^\|\|/.test(after) && !c)) { const r = P.run.call(this, after.replace(/^(&&|\|\||;)\s*/, '')); this.log.pop(); this.hist.pop(); this.out = o.concat(r) } }
  return this.out;
};

// ---- qrencode, tcpdump, curl ifconfig.me, and ip for awg0
CMD.qrencode = function (a, io) { let t = 'PNG', o = null; const f = []; for (let i = 0; i < a.length; i++) { if (a[i] === '-t') t = a[++i]; else if (a[i].startsWith('-t')) t = a[i].slice(2); else if (a[i] === '-o') o = a[++i]; else if (!a[i].startsWith('-')) f.push(a[i]) } const text = f.length ? f.join(' ') : io.in ?? ''; if (!text) { io.e('qrencode: No input data'); return 1 }
  if (o) { const e = this.write(o, `\x89PNG QR code (${text.length} bytes of text)\n`); if (e) { io.e(`qrencode: ${o}: ${e}`); return 1 } return 0 }
  if (!/^(ANSIUTF8|UTF8|ANSI|ASCII|ASCIIi|UTF8i|ANSIUTF8i)$/i.test(t)) { io.e('qrencode: Cannot write a PNG to the terminal. Use -t ansiutf8, or -o FILE.png'); return 1 }
  const N = 29, b = bytes(text + text.length), bit = (x, y) => { const fin = (cx, cy) => x >= cx && x < cx + 7 && y >= cy && y < cy + 7 && (x === cx || x === cx + 6 || y === cy || y === cy + 6 || (x >= cx + 2 && x <= cx + 4 && y >= cy + 2 && y <= cy + 4)); if (fin(0, 0) || fin(N - 7, 0) || fin(0, N - 7)) return 1; if ((x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9)) return 0; return (b[(x * 7 + y * 13) % 32] >> ((x + y) % 8)) & 1 };
  const L = []; for (let y = -1; y < N + 1; y += 2) { let s = ''; for (let x = -1; x < N + 1; x++) { const top = y >= 0 && y < N && x >= 0 && x < N ? bit(x, y) : 0, bot = y + 1 >= 0 && y + 1 < N && x >= 0 && x < N ? bit(x, y + 1) : 0; s += top && bot ? ' ' : top ? '▄' : bot ? '▀' : '█' } L.push('█' + s + '█') } io.p('█'.repeat(N + 4)); io.p(L.join('\n')); io.p('█'.repeat(N + 4)); return 0 };
CMD.tcpdump = function (a, io) { if (this.user !== 'root') { io.e('tcpdump: enp1s0: You don\'t have permission to capture on that device'); return 1 } const ii = a.indexOf('-i'), dev = ii >= 0 ? a[ii + 1] : (a.find(x => /^-\w*i$/.test(x)) ? a[a.findIndex(x => /^-\w*i$/.test(x)) + 1] : 'enp1s0'); const pm = a.join(' ').match(/port (\d+)/), port = pm ? +pm[1] : null, ci = a.indexOf('-c'), max = ci >= 0 ? +a[ci + 1] : 8;
  if (dev !== 'enp1s0' && dev !== 'any' && !(this.awg?.[dev])) { io.e(`tcpdump: ${dev}: No such device exists\n(SIOCGIFHWADDR: No such device)`); return 1 }
  io.e('dropped privs to tcpdump\ntcpdump: verbose output suppressed, use -v[v]... for full protocol decode'); io.e(`listening on ${dev}, link-type EN10MB (Ethernet), snapshot length 262144 bytes`); this.awgTick();
  const L = [], now = new Date(); let t = 0; const ts = () => { const d = new Date(now.getTime() + (t += 713)); return d.toTimeString().slice(0, 8) + '.' + String(d.getMilliseconds() * 1000 + 211).padStart(6, '0') };
  if (dev !== 'enp1s0' && dev !== 'any') { const d = this.awg[dev]; for (const c of this.vpnClients || []) if (d.peers.some(p => p.pub === c.pub)) L.push(`${ts()} IP ${c.vip}.52144 > 142.250.66.78.443: Flags [S], length 0`, ...(!this.awgNat() ? [] : [`${ts()} IP 142.250.66.78.443 > ${c.vip}.52144: Flags [S.], length 0`])) }
  else for (const c of this.vpnClients || []) { if (port && port !== c.port) continue; const d = this.awg?.awg0, ok = d && d.port === c.port && d.peers.some(p => p.pub === c.pub), [ip, sp] = c.from.split(':'); L.push(`${ts()} IP ${ip}.${sp} > ${PUBIP}.${c.port}: UDP, length ${148 + (c.junk || 0)}`); if (ok) L.push(`${ts()} IP ${PUBIP}.${c.port} > ${ip}.${sp}: UDP, length 92`); else L.push(`${ts()} IP ${ip}.${sp} > ${PUBIP}.${c.port}: UDP, length 148`) }
  const out = L.slice(0, max); if (out.length) io.p(out.join('\n')); io.e(`${out.length ? '^C' : '^C'}\n${out.length} packets captured\n${out.length} packets received by filter\n0 packets dropped by kernel`); return 0 };
const cu0 = CMD.curl; CMD.curl = function (a, io, n) { const u = a.find(x => !x.startsWith('-')); if (u && /^(https?:\/\/)?(ifconfig\.me|icanhazip\.com|ifconfig\.co|api\.ipify\.org)\/?$/.test(u)) { io.p(this.pubIp || PUBIP); return 0 } return cu0.call(this, a, io, n) };
const ip0 = CMD.ip; CMD.ip = function (a, io, n) { const D = this.awg || {}, names = Object.keys(D); const blk = (name, d, k) => `${k}: ${name}: <POINTOPOINT,NOARP,UP,LOWER_UP> mtu 1420 qdisc fq_codel state UNKNOWN group default qlen 500\n    link/none ${d.addr.map(x => `\n    inet ${x} scope global ${name}\n       valid_lft forever preferred_lft forever`).join('')}`;
  const j = a.join(' '); const want = names.find(x => new RegExp(`\\b${x}\\b`).test(j)); if (want && /^(a|addr|address|link|l)\b/.test(j)) { io.p(blk(want, D[want], 5)); return 0 }
  const r = ip0.call(this, a, io, n); if (names.length && /^(a|addr|address)( show)?$/.test(j)) names.forEach((x, i) => io.p(blk(x, D[x], 5 + i))); return r };

Object.assign(MAN, {
  awg: ['configure AmneziaWG interfaces (a WireGuard fork that hides from DPI)', 'awg <show|showconf|set|setconf|syncconf|genkey|pubkey> [ARGS]', 'genkey :: print a new private key (save it with umask 077)\npubkey :: read a private key on stdin, print its public key: awg pubkey < FILE\nshow [IFACE] :: the running interface, its peers and their last handshake\nshowconf IFACE :: the running config\nsyncconf IFACE FILE :: apply FILE without dropping connected peers\nsetconf IFACE FILE :: apply FILE and start every peer again\nset IFACE peer KEY allowed-ips IP/32 :: add or change one peer live', 'awg syncconf awg0 <(awg-quick strip awg0)', 'awg-quick'],
  'awg-quick': ['set up an AmneziaWG interface from a config file', 'awg-quick <up|down|strip> IFACE', `up IFACE :: read ${AWG}/IFACE.conf, create the interface, add the address\ndown IFACE :: remove it\nstrip IFACE :: print the config without the awg-quick lines (Address, DNS...), for awg syncconf\nat boot :: systemctl enable --now awg-quick@IFACE`, 'awg-quick strip awg0', 'awg'],
  sysctl: ['read and set kernel settings at runtime', 'sysctl [-w] KEY[=VALUE] | -p [FILE] | --system | -a', 'KEY :: show the value, like net.ipv4.ip_forward\n-w KEY=VALUE :: set it now (gone after a reboot)\n-n :: print only the value\n-p FILE :: load the settings in FILE\n--system :: load every file in /etc/sysctl.d and /etc/sysctl.conf, as at boot\n-a :: show all', "echo 'net.ipv4.ip_forward = 1' > /etc/sysctl.d/99-forward.conf; sysctl --system", 'sysctl.d'],
  'sysctl.d': ['kernel settings loaded at boot', '/etc/sysctl.d/NAME.conf', 'KEY = VALUE :: one setting per line\n# :: a comment\nload order :: files load in name order, so 99- comes last and wins', 'net.ipv4.ip_forward = 1', 'sysctl'],
  umask: ['the permissions new files do not get', 'umask [MODE]', 'MODE :: such as 077: new files 600, new directories 700\n(no MODE) :: show the current mask, usually 0022\n-S :: show it as letters\n(umask 077; CMD) :: only for CMD, in a subshell', '(umask 077; awg genkey > /etc/wireguard/server.key)', 'chmod'],
  qrencode: ['make a QR code from text', 'qrencode [-t ansiutf8 | -o FILE.png] [TEXT] < FILE', '-t ansiutf8 :: draw it in the terminal\n-o FILE.png :: write a picture\nNo TEXT :: read from stdin', 'qrencode -t ansiutf8 < /root/phone.conf', 'awg'],
  tcpdump: ['watch network packets', 'tcpdump [-n] [-i IFACE] [-c COUNT] [FILTER]', '-i IFACE :: the card to watch, like enp1s0\n-n :: show numbers, not names\n-c N :: stop after N packets\nudp port 443 :: a filter: only these packets', 'tcpdump -ni enp1s0 udp port 443', 'ip'],
});
})();

// ---- building AmneziaWG from source: dnf install golang git make gcc, git clone, make, make install
Object.assign(PKG, { golang: { v: '1.22.9-2.el9', r: 'AppStream', f: { '/usr/bin/go': { m: 0o755 } }, x: 'The Go Programming Language' }, git: { v: '2.43.5-1.el9', r: 'AppStream', f: { '/usr/bin/git': { m: 0o755 } }, x: 'Fast Version Control System' }, make: { v: '4.3-8.el9', r: 'BaseOS', f: { '/usr/bin/make': { m: 0o755 } }, x: 'A GNU tool which simplifies the build process' }, gcc: { v: '11.5.0-2.el9', r: 'AppStream', f: { '/usr/bin/gcc': { m: 0o755 }, '/usr/bin/cc': { m: 0o755 } }, x: 'Various compilers (C, C++, Objective-C, ...)' }, qrencode: { v: '4.1.1-1.el9', r: 'AppStream', f: { '/usr/bin/qrencode': { m: 0o755 } }, x: 'Generate QR 2D barcodes' } });
const has = (S, p) => !!S.look(p).node, onPath = (S, n) => S.env.PATH.split(':').map(d => d + '/' + n).find(p => { const x = S.look(p).node; return x && x.k === 'f' && (x.m & 0o111) });
const AWGUNIT = "[Unit]\nDescription=AmneziaWG via awg-quick(8) for %I\nAfter=network-online.target nss-lookup.target\nWants=network-online.target nss-lookup.target\nDocumentation=man:awg-quick(8)\nDocumentation=man:awg(8)\n\n[Service]\nType=oneshot\nRemainAfterExit=yes\nExecStart=/usr/bin/awg-quick up %i\nExecStop=/usr/bin/awg-quick down %i\nExecReload=/bin/bash -c 'exec /usr/bin/awg syncconf %i <(exec /usr/bin/awg-quick strip %i)'\nEnvironment=WG_ENDPOINT_RESOLUTION_RETRIES=infinity\n\n[Install]\nWantedBy=multi-user.target\n";
const REPO = { 'amneziawg-go': { '/Makefile': '# amneziawg-go\nPREFIX ?= /usr\nall: amneziawg-go\namneziawg-go:\n\tgo build -v -o "amneziawg-go"\ninstall: amneziawg-go\n\t@install -v -d "$(DESTDIR)$(BINDIR)" && install -v -m 0755 "amneziawg-go" "$(DESTDIR)$(BINDIR)/amneziawg-go"\n', '/README.md': '# Go Implementation of AmneziaWG\n', '/go.mod': 'module github.com/amnezia-vpn/amneziawg-go\n', '/main.go': 'package main\n', '/device': null, '/tun': null }, 'amneziawg-tools': { '/README.md': '# amneziawg-tools: the awg and awg-quick tools\n', '/src/Makefile': '# amneziawg-tools\nPREFIX ?= /usr\nWITH_WGQUICK ?= yes\nWITH_SYSTEMDUNITS ?= yes\n', '/src/wg.c': '/* awg */\n', '/src/config.c': '', '/src/wg-quick/linux.bash': '#!/bin/bash\n', '/src/systemd/wg-quick@.service': AWGUNIT, '/src/man/wg.8': '', '/src/man/wg-quick.8': '' } };
const need = (S, n, io) => { if (onPath(S, n)) return true; io.e(`bash: ${n}: command not found...`); return false };
const exe = (S, p, c) => { S.mkdirp(p.replace(/\/[^/]+$/, '')); S.write(p, c); S.look(p).node.m = 0o755 };
CMD.git = function (a, io) { if (!need(this, 'git', io)) return 127; const [c, u, d] = a;
  if (c === '--version' || c === 'version') { io.p('git version 2.43.5'); return 0 }
  if (c === 'clone') { if (!u) { io.e('fatal: You must specify a repository to clone.'); return 129 } const name = d || (u.split('/').pop() || '').replace(/\.git$/, ''), m = u.match(/^(?:https:\/\/|git@)github\.com[/:]amnezia-vpn\/([\w-]+?)(?:\.git)?\/?$/);
    if (this.noInet) { io.e(`Cloning into '${name}'...\nfatal: unable to access '${u}': Could not resolve host: github.com`); return 128 } if (!m || !REPO[m[1]]) { io.e(`Cloning into '${name}'...\nremote: Repository not found.\nfatal: repository '${u}' not found`); return 128 }
    const dir = (name.startsWith('/') ? '' : (this.cwd === '/' ? '' : this.cwd) + '/') + name; if (this.look(dir).node && this.kids(dir).length) { io.e(`fatal: destination path '${name}' already exists and is not an empty directory.`); return 128 }
    io.e(`Cloning into '${name}'...`); io.e('remote: Enumerating objects: 2416, done.\nremote: Counting objects: 100% (812/812), done.\nremote: Compressing objects: 100% (301/301), done.\nremote: Total 2416 (delta 598), reused 511 (delta 511), pack-reused 1604\nReceiving objects: 100% (2416/2416), 1.21 MiB | 4.02 MiB/s, done.\nResolving deltas: 100% (1571/1571), done.');
    this.mkdirp(dir + '/.git'); for (const [q, c2] of Object.entries(REPO[m[1]])) { if (c2 === null) { this.mkdirp(dir + q); continue } this.mkdirp((dir + q).replace(/\/[^/]+$/, '')); this.write(dir + q, c2) } return 0 }
  if (c === 'pull') { io.p('Already up to date.'); return 0 } if (c === 'status') { io.p('On branch master\nnothing to commit, working tree clean'); return 0 }
  io.e(`git: '${c}' is not a git command here. (clone, pull, status and --version work on this server.)`); return 1 };
CMD.make = function (a, io) { if (!need(this, 'make', io)) return 127; const here = this.cwd === '/' ? '' : this.cwd, mk = this.read(here + '/Makefile'); const vars = Object.fromEntries(a.filter(x => x.includes('=')).map(x => x.split('='))), tgt = a.find(x => !x.includes('=') && !x.startsWith('-')) || 'all';
  if (mk === null) { io.e('make: *** No targets specified and no makefile found.  Stop.'); return 2 }
  if (/^# amneziawg-go/.test(mk)) { const built = () => { if (has(this, here + '/amneziawg-go')) return true; io.p('go build -v -o "amneziawg-go"'); if (!onPath(this, 'go')) { io.e('make: go: No such file or directory\nmake: *** [Makefile:19: amneziawg-go] Error 127'); return false } io.p('go: downloading golang.org/x/crypto v0.21.0\ngo: downloading golang.org/x/sys v0.18.0\ngo: downloading golang.zx2c4.com/wintun v0.0.0-20230126152724-0fa3db229ce2\ngolang.org/x/sys/unix\ngithub.com/amnezia-vpn/amneziawg-go/tun\ngithub.com/amnezia-vpn/amneziawg-go/device\ngithub.com/amnezia-vpn/amneziawg-go'); exe(this, here + '/amneziawg-go', '\x7fELF amneziawg-go\n'); return true };
    if (!built()) return 2; if (tgt === 'install') { if (this.user !== 'root') { io.e("install: cannot create regular file '/usr/bin/amneziawg-go': Permission denied\nmake: *** [Makefile:27: install] Error 1"); return 2 } io.p("'amneziawg-go' -> '/usr/bin/amneziawg-go'"); exe(this, '/usr/bin/amneziawg-go', '\x7fELF amneziawg-go\n') } return 0 }
  if (/^# amneziawg-tools/.test(mk)) { const built = () => { if (has(this, here + '/wg')) return true; if (!onPath(this, 'cc')) { io.e('  CC      wg.o\nmake: cc: No such file or directory\nmake: *** [<builtin>: wg.o] Error 127'); return false } io.p(['wg', 'config', 'curve25519', 'encoding', 'ipc', 'terminal', 'show', 'showconf', 'set', 'setconf', 'genkey', 'pubkey'].map(x => `  CC      ${x}.o`).join('\n') + '\n  LD      wg'); exe(this, here + '/wg', '\x7fELF awg\n'); return true };
    if (!built()) return 2; if (tgt !== 'install') return 0; if (this.user !== 'root') { io.e("install: cannot create regular file '/usr/bin/awg': Permission denied\nmake: *** [Makefile:58: install] Error 1"); return 2 }
    const put = (from, to, m = 0o755) => { io.p(`'${from}' -> '${to}'`); this.mkdirp(to.replace(/\/[^/]+$/, '')); this.write(to, m === 0o755 ? '\x7fELF ' + to + '\n' : (this.read(here + '/' + from) || '')); this.look(to).node.m = m };
    put('wg', '/usr/bin/awg'); put('man/wg.8', '/usr/share/man/man8/awg.8', 0o644);
    if (vars.WITH_WGQUICK !== 'no') { put('wg-quick/linux.bash', '/usr/bin/awg-quick'); put('man/wg-quick.8', '/usr/share/man/man8/awg-quick.8', 0o644); if (!this.look('/etc/amnezia/amneziawg').node) { this.mkdirp('/etc/amnezia/amneziawg'); this.look('/etc/amnezia/amneziawg').node.m = 0o700; io.p("install: creating directory '/etc/amnezia/amneziawg'") } }
    if (vars.WITH_SYSTEMDUNITS !== 'no' && vars.WITH_WGQUICK !== 'no') put('systemd/wg-quick@.service', '/usr/lib/systemd/system/awg-quick@.service', 0o644);
    return 0 }
  io.e(`make: *** No rule to make target '${tgt}'.  Stop.`); return 2 };
CMD.go = function (a, io) { if (!need(this, 'go', io)) return 127; if (a[0] === 'version') { io.p('go version go1.22.9 (Red Hat 1.22.9-2.el9) linux/amd64'); return 0 } io.e('go: (only go version works on this server; use make to build)'); return 2 };
CMD['amneziawg-go'] = function (a, io) { if (!onPath(this, 'amneziawg-go')) { io.e('bash: amneziawg-go: command not found...'); return 127 } if (a[0] === '--version' || a[0] === '-v') { io.p('amneziawg-go v0.2.12\n\nUserspace AmneziaWG daemon for linux-amd64.'); return 0 } io.e('Usage: amneziawg-go [-f/--foreground] INTERFACE-NAME\n(awg-quick starts it for you.)'); return 2 };
const wh0 = CMD.which; CMD.which = function (a, io) { let c = 0; for (const x of a) { const f = onPath(this, x); if (f) { io.p(f); continue } if (['awg', 'awg-quick', 'amneziawg-go', 'go', 'git', 'make', 'gcc', 'cc', 'qrencode'].includes(x)) { io.e(`/usr/bin/which: no ${x} in (${this.env.PATH})`); c = 1; continue } c = wh0.call(this, [x], io) || c } return c };
Object.assign(MAN, { git: ['get and track source code', 'git clone URL [DIR]', 'clone URL :: copy a repository into a new directory\npull :: get the newest changes\nstatus :: what changed here\n--version :: which git', 'git clone https://github.com/amnezia-vpn/amneziawg-go', 'make'], make: ['build a program from its Makefile', 'make [TARGET] [VAR=value]', '(no target) :: build it in this directory\ninstall :: copy it into the system (as root)\nVAR=value :: a build option, like WITH_WGQUICK=yes\nclean :: remove what was built', 'make && make install', 'git'], go: ['the Go language tools', 'go version', 'version :: show the Go version\nbuild :: build a program (make runs it for you)', 'go version', 'make'] });

// ---- man page examples
if (typeof MX === 'function') {
MX('firewall-cmd', [
  ['firewall-cmd --state', 'is firewalld running?'],
  ['firewall-cmd --list-all', 'every rule of the default zone'],
  ['firewall-cmd --get-active-zones', 'the zones in use, with their cards and sources'],
  ['firewall-cmd --permanent --add-service=http', 'allow a service, saved'],
  ['firewall-cmd --permanent --add-port=8443/tcp', 'open a port, saved'],
  ['firewall-cmd --reload', 'make the saved rules active'],
  ['firewall-cmd --permanent --zone=internal --add-source=192.168.100.0/24', 'these addresses use zone internal'],
  ['firewall-cmd --permanent --new-zone=wireguard', 'a new zone (only with --permanent)'],
  ["firewall-cmd --permanent --add-rich-rule='rule family=\"ipv4\" source address=\"10.0.0.66\" service name=\"ssh\" reject'", 'refuse ssh from one address'],
  ['firewall-cmd --permanent --new-policy=officeOut', 'a policy: rules for traffic through the server'],
  ['firewall-cmd --permanent --policy=officeOut --add-ingress-zone=internal', 'traffic that comes from zone internal'],
  ['firewall-cmd --permanent --policy=officeOut --add-egress-zone=public', 'and goes to zone public'],
  ['firewall-cmd --permanent --policy=officeOut --set-target=ACCEPT', 'let it through'],
  ['firewall-cmd --permanent --policy=officeOut --add-masquerade', 'NAT: the server\'s address on the way out'],
  ['firewall-cmd --info-policy=officeOut', 'everything about one policy'],
  ['firewall-cmd --runtime-to-permanent', 'save the rules you tested without --permanent'],
  ['firewall-cmd --list-services', 'only the allowed services'],
  ['firewall-cmd --list-ports', 'only the opened ports'],
  ['firewall-cmd --get-services', 'every service name firewalld knows'],
  ['firewall-cmd --permanent --remove-service=cockpit', 'close a service again'],
  ['firewall-cmd --get-default-zone', 'the zone for cards that have none set'],
  ['firewall-cmd --set-default-zone=work', 'change that zone'],
  ['firewall-cmd --permanent --zone=internal --change-interface=enp2s0', 'move a card to another zone'],
  ['firewall-cmd --permanent --zone=drop --add-source=203.0.113.99', 'zones drop and block: drop ignores, block refuses'],
  ['firewall-cmd --get-icmptypes', 'the names of ping and other ICMP types'],
  ['firewall-cmd --permanent --add-icmp-block=echo-request', 'no answer to ping'],
  ['firewall-cmd --permanent --remove-icmp-block=echo-request', 'answer ping again'],
  ['firewall-cmd --permanent --add-icmp-block-inversion', 'turn the ICMP list into: block all but these'],
  ['firewall-cmd --panic-on', 'drop all traffic at once; --panic-off ends it. Never over SSH'],
], [
  ['firewall-cmd --permanent --add-service=nfs && firewall-cmd --reload', 'open a service and load it in one line'],
  ['firewall-cmd --permanent --zone=public --add-port=443/udp', 'a VPN on UDP 443, like AmneziaWG or WireGuard'],
  ['firewall-cmd --permanent --zone=wireguard --add-interface=awg0', 'put the VPN card in its own zone'],
  ['firewall-cmd --info-policy=wgToWan', 'VPN phones connect but nothing loads: is masquerade on?'],
]);
MX('sysctl', [
  ['sysctl net.ipv4.ip_forward', 'show one setting'],
  ['sysctl -n net.ipv4.ip_forward', 'only the value'],
  ['sysctl -w net.ipv4.ip_forward=1', 'change it now, until the next reboot'],
  ['sysctl -p /etc/sysctl.d/90-forward.conf', 'load one file'],
  ['sysctl --system', 'load every file, as at boot'],
  ['sysctl -a', 'every setting'],
], [
  ["echo 'net.ipv4.ip_forward = 1' > /etc/sysctl.d/90-forward.conf && sysctl --system", 'turn on forwarding for good, and now'],
  ['sysctl -a | grep swappiness', 'find a setting by part of its name'],
]);
MX('awg', [
  ['awg genkey', 'a new private key'],
  ['awg pubkey < /etc/wireguard/server.key', 'its public key'],
  ['awg show', 'the interface, its peers and their last handshake'],
  ['awg show awg0 peers', 'only the peers\' keys'],
  ['awg showconf awg0', 'the running config'],
  ['awg syncconf awg0 <(awg-quick strip awg0)', 'load the config without dropping anyone'],
  ['awg setconf awg0 /root/awg0-stripped.conf', 'load a stripped config and start every peer again'],
  ['awg set awg0 peer KEY allowed-ips 10.66.0.4/32', 'add one peer live'],
], [
  ['(umask 077; awg genkey > /etc/wireguard/server.key)', 'a private key that is never readable by others'],
  ['awg show | grep -A4 10.66.0.2', 'has this phone had a handshake?'],
]);
MX('awg-quick', [
  ['awg-quick up awg0', 'start the VPN from awg0.conf'],
  ['awg-quick down awg0', 'stop it'],
  ['awg-quick strip awg0', 'the config without the awg-quick lines'],
], [
  ['systemctl enable --now awg-quick@awg0', 'start it now and at every boot'],
  ['journalctl -u awg-quick@awg0 -n 20', 'why it did not start'],
]);
}

// ---------------- the VPN labs ----------------
{
const AWG = '/etc/amnezia/amneziawg', KEYS = '/etc/wireguard', C = globalThis.AWG_CONF, PUBIP = '203.0.113.10';
const put = (S, p, c, o = {}) => { const q = p.split('/'); for (let i = 2; i < q.length; i++) { const d = q.slice(0, i).join('/'); if (!S.root.get(d)) S.root.set(d, { ...mkNode('d'), z: S.defLabel?.(d) }) } S.root.set(p, { ...mkNode(o.k || 'f'), c: c || '', z: S.defLabel?.(p), ...o }) };
const nd = (S, p) => S.look(p).node, up = (S, u) => !!S.units[u]?.active && !!S.units[u].enabled;
const REPOF = '[rhel-baseos]\nname=RHEL 9 BaseOS\nbaseurl=http://repo.lab.local/BaseOS\nenabled=1\ngpgcheck=1\ngpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-redhat-release\n\n[rhel-appstream]\nname=RHEL 9 AppStream\nbaseurl=http://repo.lab.local/AppStream\nenabled=1\ngpgcheck=1\ngpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-redhat-release\n';
const base = (S, bare) => { S.pubIp = PUBIP; put(S, '/etc/yum.repos.d/rhel.repo', REPOF); if (!bare) { for (const b of ['/usr/bin/awg', '/usr/bin/awg-quick', '/usr/local/bin/amneziawg-go', '/usr/bin/qrencode']) put(S, b, '\x7fELF\n', { m: 0o755 }); put(S, '/usr/lib/systemd/system/awg-quick@.service', AWGUNIT); put(S, AWG, '', { k: 'd', m: 0o700 }); S.units['awg-quick@awg0'] = { enabled: false, active: false, wanted: 'multi-user.target' } } put(S, '/etc/sysctl.conf', '# sysctl settings are defined through files in\n# /usr/lib/sysctl.d/, /run/sysctl.d/, and /etc/sysctl.d/.\n'); put(S, '/etc/sysctl.d', '', { k: 'd' }) };
const OB = 'Jc = 4\nJmin = 40\nJmax = 70\nS1 = 52\nS2 = 81\nH1 = 1293847561\nH2 = 2384756192\nH3 = 3475619283\nH4 = 4056192837';
const conf = S => C.parse(S.read(`${AWG}/awg0.conf`) || '');
const fwRun = S => S.fw.run, zoneOf = (t, n) => n === 'public' ? t : t?.zones?.[n];
const polOk = (t, masqOnly) => { const p = t?.policies?.wgToWan; return !!p && p.ingress.includes('wireguard') && p.egress.includes('public') && p.target === 'ACCEPT' && p.masq };
const pubPort = t => !!t && t.interfaces?.includes('enp1s0') && t.ports?.includes('443/udp');
const wgZone = t => { const z = zoneOf(t, 'wireguard'); return !!z?.custom && z.interfaces.includes('awg0') && z.services.includes('ssh') };
const privOk = S => { const d = nd(S, KEYS), k = nd(S, KEYS + '/server.key'); return d?.k === 'd' && (d.m & 0o777) === 0o700 && !!k && (k.m & 0o077) === 0 && C.isKey((k.c || '').trim()) };
const pubOk = S => { const k = (S.read(KEYS + '/server.key') || '').trim(), p = (S.read(KEYS + '/server.pub') || '').trim(); return C.isKey(k) && p === C.pubOf(k) };
const confOk = S => { const t = S.read(`${AWG}/awg0.conf`), n = nd(S, `${AWG}/awg0.conf`); if (t === null || !n) return false; const c = C.parse(t), k = (S.read(KEYS + '/server.key') || '').trim(); return !c.err && (n.m & 0o077) === 0 && (c.i.Address || '').split(/\s*,\s*/).includes('10.66.0.1/24') && c.i.ListenPort === '443' && c.i.PrivateKey === k && ['Jc', 'Jmin', 'Jmax', 'S1', 'S2', 'H1', 'H2', 'H3', 'H4'].every(x => c.i[x] !== undefined) && !C.obfBad(c.i) };
const svcOk = S => up(S, 'awg-quick@awg0') && S.awg?.awg0?.port === 443;
const lab = o => LABS.push({ host: 'vpn01', sim: true, goals: {}, req: [], d: 'VPN', ...o });

// ---- 1: the server
const FW = 'firewall-cmd --permanent --zone=public --add-port=443/udp\nfirewall-cmd --permanent --new-zone=wireguard\nfirewall-cmd --permanent --zone=wireguard --add-interface=awg0\nfirewall-cmd --permanent --zone=wireguard --add-service=ssh\nfirewall-cmd --permanent --new-policy=wgToWan\nfirewall-cmd --permanent --policy=wgToWan --add-ingress-zone=wireguard\nfirewall-cmd --permanent --policy=wgToWan --add-egress-zone=public\nfirewall-cmd --permanent --policy=wgToWan --set-target=ACCEPT\nfirewall-cmd --permanent --policy=wgToWan --add-masquerade\nfirewall-cmd --reload';
const CONF = `mkdir -p ${AWG}\n(umask 077; cat > ${AWG}/awg0.conf <<EOF\n[Interface]\nAddress = 10.66.0.1/24\nListenPort = 443\nPrivateKey = $(cat ${KEYS}/server.key)\n${OB}\nEOF\n)`;
// ---- a small cloud server: 512 MB of memory and no swap, until you add a swap file
const SP = Sim.prototype, sl0 = SP.swapList; SP.swapList = function () { const L = sl0.call(this); return this.small ? L.filter(x => !x.base) : L };
const me0 = SP.memory; SP.memory = function () { const M = me0.call(this); if (!this.small) return M; const sw = (this.swaps || []).reduce((t, x) => t + x.size, 0); return { ...M, T: 458, used: 231, cache: 121, free: 106, av: 187, S: sw, swap: 0 } };
const SWAPOK = S => S.swapList().some(x => x.path === '/swapfile');
const SWAPFS = S => S.fstab().some(e => e && !e.bad && e.src === '/swapfile' && e.type === 'swap');
const SWAPSZ = S => { const n = S.look('/swapfile').node, m = (n?.sz || 0) / 1048576; return n?.k === 'f' && m >= 1000 && m <= 1100 };
lab({ id: 'v-swap', d: 'Storage', host: 'cloud01', t: 'A swap file for a small server', w: 'A small cloud server often has no swap at all. A swap file needs no new disk: make the file, chmod 600, mkswap, swapon, and a line in /etc/fstab so it comes back after a reboot.',
  text: 'This cloud server has only 512 MB of memory and no swap. Big jobs, like compiling software or a busy database, get killed when memory runs out.\nAdd a 1 GiB swap file, /swapfile, that only root can read. It must be in use now and after a reboot.',
  setup: S => { S.small = true; const f = S.root.get('/etc/fstab'); if (f) f.c = f.c.split('\n').filter(l => !/\sswap\s/.test(l)).join('\n') },
  checks: [['/swapfile is 1 GiB', SWAPSZ], ['Only root can read it: mode 600', S => (S.look('/swapfile').node?.m & 0o777) === 0o600], ['It has a swap header (mkswap)', S => !!S.look('/swapfile').node?.swapfs], ['It is in use as swap, now and after a reboot', SWAPOK], ['/etc/fstab turns it on at boot', SWAPFS]],
  steps: [[S => SWAPOK(S) || (S.hist || []).some(c => /^\s*(free|swapon\s+(--show|-s)|cat\s+\/proc\/(swaps|meminfo))\b/.test(c)), 'Look first: how much memory is there, and is there any swap?', 'free -h\nswapon --show\ndf -h /'], [SWAPSZ, 'Make a 1 GiB file. fallocate is fast; dd if=/dev/zero of=/swapfile bs=1M count=1024 works too.', 'fallocate -l 1G /swapfile'], [S => (S.look('/swapfile').node?.m & 0o777) === 0o600, 'Swap can hold passwords from memory, so only root may read it.', 'chmod 600 /swapfile'], [S => !!S.look('/swapfile').node?.swapfs, 'Write the swap header.', 'mkswap /swapfile'], [SWAPOK, 'Turn it on now.', 'swapon /swapfile'], [SWAPFS, 'Add the fstab line, so it is on at every boot.', "echo '/swapfile none swap defaults 0 0' >> /etc/fstab"]] });
// ---- systemctl list-unit-files PATTERN and systemctl cat for template units (awg-quick@.service), as real systemd shows them
{
  const DIRS = ['/etc/systemd/system', '/usr/lib/systemd/system'], glob = p => new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
  const sc1 = CMD.systemctl; CMD.systemctl = function (a, io, n) {
    const [c, ...u] = a.filter(x => x[0] !== '-'), tp = (a.find(x => /^--type=/.test(x)) || '').slice(7);
    if (c === 'list-unit-files' && (u.length || tp)) {
      const rows = new Map(), st = x => x.masked ? 'masked' : x.custom === 'container' ? 'generated' : x.enabled ? 'enabled' : x.wanted === undefined || x.wanted ? 'disabled' : 'static';
      for (const [k, x] of Object.entries(this.units || {})) if (!k.includes('@')) rows.set(/\.\w+$/.test(k) ? k : k + '.service', st(x));
      for (const d of DIRS) for (const f of (this.look(d).node ? this.kids(d) : [])) { if (!/\.(service|timer|socket|target|mount|path)$/.test(f) || rows.has(f)) continue; const b = f.replace(/\.service$/, ''); if (/@\.\w+$/.test(f)) { const t = f.replace(/\.\w+$/, ''); rows.set(f, Object.entries(this.units || {}).some(([k, x]) => k.startsWith(t) && k.length > t.length && x.enabled) ? 'indirect' : 'disabled') } else rows.set(f, this.units?.[b] ? st(this.units[b]) : /\[Install\]/.test(this.read(d + '/' + f) || '') ? 'disabled' : 'static') }
      const R = u.map(glob); let L = [...rows].filter(([f]) => (!R.length || R.some(r => r.test(f))) && (!tp || f.endsWith('.' + tp))).sort((x, y) => x[0] < y[0] ? -1 : 1);
      const w = Math.max(9, ...L.map(([f]) => f.length)) + 1; io.p(`${'UNIT FILE'.padEnd(w)} STATE    PRESET`); for (const [f, s] of L) io.p(`${f.padEnd(w)} ${s.padEnd(8)} ${s === 'static' ? '-' : 'disabled'}`); io.p(`\n${L.length} unit files listed.`); return 0;
    }
    if (c === 'cat' && u.length && u.every(x => /@/.test(x))) { let out = []; for (const x of u) { const f = x.replace(/\.service$/, '').replace(/@.*$/, '@') + '.service', d = DIRS.find(d => this.look(d + '/' + f).node); if (!d) { io.e(`No files found for ${x}.`); return 1 } out.push(`# ${d}/${f}\n${(this.read(d + '/' + f) || '').replace(/\n$/, '')}`) } io.p(out.join('\n\n')); return 0 }
    if (/^(re)?enable$|^status$/.test(c) && u.some(x => /@./.test(x))) { const fx = t => String(t).replace(/(\/usr\/lib\/systemd\/system\/[\w.-]+@)[\w-]+(\.service)/g, '$1$2'), io2 = { ...io, p: t => io.p(fx(t)), e: t => io.e(fx(t)) }; return sc1.call(this, a, io2, n) }
    return sc1.call(this, a, io, n);
  };
}

// ---- the same job on Fedora, whose root filesystem is Btrfs
// On Btrfs a swap file must be NOCOW and fully allocated; btrfs filesystem mkswapfile makes one in a single step.
// A fallocate file gets through mkswap, but swapon refuses it: Invalid argument. RHEL has no btrfs at all.
{
  const MiB = 1048576, num = v => { const m = String(v || '').match(/^(\d+(?:\.\d+)?)([KMGT]?)(?:i?B)?$/i); return m ? Math.round(+m[1] * { '': 1, K: 1024, M: MiB, G: 1024 * MiB, T: 1024 * 1024 * MiB }[m[2].toUpperCase()]) : null };
  const onB = (S, p) => S.btrfsRoot && S.look(p).abs?.startsWith('/') && !S.mounts.some(m => m.dir !== '/' && (S.look(p).abs === m.dir || S.look(p).abs.startsWith(m.dir + '/')));
  const bad = (S, x) => { if (!x.file || !S.btrfsRoot || !onB(S, x.path)) return false; const n = S.look(x.path).node; return !!n && !n.nocow };
  CMD.btrfs = function (a, io) {
    if (!this.btrfsRoot) { io.e('bash: btrfs: command not found...'); return 127 }
    if (a[0] === '--version' || a[0] === 'version') { io.p('btrfs-progs v6.11\n-EXPERIMENTAL -INJECT -STATIC +LZO +ZSTD +UDEV +FSVERITY +ZONED CRYPTO=libgcrypt'); return 0 }
    const sub = a[0] || '', cmd = a[1] || '';
    if (!/^fi(l(e(s(y(s(t(e(m)?)?)?)?)?)?)?)?$/.test(sub)) { io.e(sub ? `btrfs: unknown token '${sub}'\n(here: btrfs filesystem mkswapfile --size 1G /swapfile, btrfs filesystem df /, btrfs --version)` : 'usage: btrfs [--help] [--version] <group> [<group>...] <command> [<args>]\n(here: btrfs filesystem mkswapfile --size 1G /swapfile)'); return 1 }
    if (cmd === 'df' || cmd === 'usage') { io.p('Data, single: total=9.01GiB, used=3.12GiB\nSystem, DUP: total=8.00MiB, used=16.00KiB\nMetadata, DUP: total=512.00MiB, used=166.02MiB\nGlobalReserve, single: total=10.75MiB, used=0.00B'); return 0 }
    if (cmd !== 'mkswapfile') { io.e(`btrfs filesystem: unknown token '${cmd}'\n(here: btrfs filesystem mkswapfile --size 1G /swapfile)`); return 1 }
    if (rootOnly(this, io, 'ERROR: cannot create new swapfile: Permission denied')) return 1;
    let sz = 2048 * MiB, f = null, uuid = null;
    for (let k = 2; k < a.length; k++) { const x = a[k]; if (x === '-s' || x === '--size') { sz = num(a[++k]); if (sz == null) { io.e(`ERROR: invalid size: ${a[k]}`); return 1 } } else if (/^--size=/.test(x)) { sz = num(x.slice(7)); if (sz == null) { io.e(`ERROR: invalid size: ${x.slice(7)}`); return 1 } } else if (x === '-U' || x === '--uuid') uuid = a[++k]; else if (x[0] === '-') { io.e(`btrfs filesystem mkswapfile: unrecognized option '${x}'`); return 1 } else f = x }
    if (!f) { io.e('btrfs filesystem mkswapfile: exactly 1 argument expected, 0 given'); return 1 }
    if (this.look(f).node) { io.e(`ERROR: cannot create new swapfile: File exists`); return 1 }
    if (this.create(f, { k: 'f', c: '' }) === false) return 1; const n = this.look(f).node; if (!n) { io.e(`ERROR: cannot create new swapfile: No such file or directory`); return 1 }
    n.m = 0o600; n.sz = sz; n.nocow = true; n.swapfs = { uuid: uuid || this.newUuid() }; n.t = Date.now();
    const g = sz / 1024 / MiB; io.p(`create swapfile ${f} size ${g >= 1 ? g.toFixed(2) + 'GiB' : (sz / MiB).toFixed(2) + 'MiB'} (${sz})`); return 0;
  };
  const so0 = CMD.swapon; CMD.swapon = function (a, io, n) { const had = new Set((this.swaps || []).map(x => x.path)), r = so0.call(this, a, io, n); let c = r; this.swaps = (this.swaps || []).filter(x => { if (had.has(x.path) || !bad(this, x)) return true; io.e(`swapon: ${x.path}: swapon failed: Invalid argument`); c = 1; return false }); return c };
  const ROOTB = S => { const m = S.mounts.find(x => x.dir === '/'); if (m) { m.type = 'btrfs'; m.src = '/dev/vda4'; m.opts = ['rw', 'relatime', 'seclabel', 'compress=zstd:1', 'ssd', 'discard=async', 'space_cache=v2', 'subvolid=256', 'subvol=/root'] } };
  const bu0 = Sim.prototype.bootUp; Sim.prototype.bootUp = function () { const r = bu0.apply(this, arguments); if (this.btrfsRoot) ROOTB(this); if (this.btrfsRoot && this.swaps?.length) { const off = this.swaps.filter(x => bad(this, x)); if (off.length) { this.swaps = this.swaps.filter(x => !off.includes(x)) } } return r };
  // chattr +C / lsattr, so the NOCOW flag can be seen
  const ch0 = CMD.chattr; CMD.chattr = function (a, io, n) { const op = a.find(x => /^[+-=][a-zA-Z]+$/.test(x)), fs = a.filter(x => x !== op && x[0] !== '-'); if (!op || !/C/.test(op)) return ch0 ? ch0.call(this, a, io, n) : (io.e('chattr: (here only +C and -C, the NOCOW flag)'), 1); for (const f of fs) { const nd = this.look(f).node; if (!nd) { io.e(`chattr: No such file or directory while trying to stat ${f}`); return 1 } if (!this.btrfsRoot) { io.e(`chattr: Operation not supported while setting flags on ${f}`); return 1 } if ((nd.sz || 0) > 0 && op[0] === '+') { io.e(`(On Btrfs, +C only works on an empty file. Delete ${f}, touch it, chattr +C it, then fallocate.)`); continue } nd.nocow = op[0] !== '-' } return 0 };
  const ls0 = CMD.lsattr; CMD.lsattr = function (a, io, n) { const fs = a.filter(x => x[0] !== '-'); if (!fs.length) return ls0 ? ls0.call(this, a, io, n) : 0; for (const f of fs) { const nd = this.look(f).node; if (!nd) { io.e(`lsattr: No such file or directory while trying to stat ${f}`); return 1 } io.p(`${(nd.nocow ? '---------------C------' : '----------------------')} ${f}`) } return 0 };
  Object.assign(MAN, {
    btrfs: ['manage Btrfs filesystems', 'btrfs filesystem mkswapfile [--size SIZE] FILE | btrfs filesystem df PATH | btrfs --version', 'filesystem mkswapfile FILE :: make a swap file on Btrfs in one step: NOCOW, fully allocated, mode 600, with a swap header\n-s, --size SIZE :: its size, such as 1G (default 2G)\n-U, --uuid UUID :: the swap UUID (default: a new one)\nfilesystem df PATH :: how the space is used\nnote :: a swap file on Btrfs must not be copy-on-write; fallocate + mkswap files fail at swapon with Invalid argument', 'btrfs filesystem mkswapfile --size 1G /swapfile', 'swapon, mkswap, chattr'],
  });
  if (typeof MX === 'function') MX('btrfs', [['btrfs filesystem mkswapfile --size 1G /swapfile', 'a 1 GiB swap file, ready for swapon'], ['btrfs filesystem df /', 'how the space is used'], ['lsattr /swapfile', 'C means NOCOW, as swap on Btrfs needs']], [['swapon /swapfile', 'turn it on'], ["echo '/swapfile none swap defaults 0 0' >> /etc/fstab", 'and at every boot'], ['df -Th /', 'is / btrfs or xfs? That decides the method']]);
  const FEDORA = 'NAME="Fedora Linux"\nVERSION="41 (Cloud Edition)"\nID=fedora\nVERSION_ID=41\nPRETTY_NAME="Fedora Linux 41 (Cloud Edition)"\nVARIANT_ID=cloud\n';
  const LOOKB = S => (S.hist || []).some(c => /^\s*(df\b.*\s-\w*T|df\s+--print-type|findmnt\b|lsblk\s+.*-\w*f|mount\s*$|mount\s*\|\s*grep|stat\s+-f|btrfs\s+fi)/.test(c));
  const NOCOW = S => !!S.look('/swapfile').node?.nocow;
  lab({ id: 'v-btrfs', d: 'Storage', host: 'fedora01', t: 'Swap on Fedora (Btrfs)', w: 'Fedora puts / on Btrfs. There, a swap file made with fallocate and mkswap fails at swapon with Invalid argument: Btrfs needs a NOCOW file. btrfs filesystem mkswapfile makes the right kind in one step.',
    text: 'This Fedora cloud server has only 512 MB of memory and no swap. Big jobs get killed when memory runs out.\nAdd a 1 GiB swap file, /swapfile, that only root can read. It must be in use now and after a reboot. Check what filesystem / uses first.',
    setup: S => { S.small = true; S.btrfsRoot = true; ROOTB(S); const o = S.root.get('/etc/os-release'); if (o) o.c = FEDORA; const r = S.root.get('/etc/redhat-release'); if (r) r.c = 'Fedora release 41 (Forty One)\n'; const f = S.root.get('/etc/fstab'); if (f) f.c = f.c.split('\n').filter(l => !/\sswap\s/.test(l)).map(l => /\s\/\s/.test(l) ? 'UUID=4a1c7e0b-3f6d-4c2a-9b8e-2d5f7a1c9e33 /                       btrfs   subvol=root,compress=zstd:1 0 0' : l).join('\n') },
    checks: [['/swapfile is 1 GiB', SWAPSZ], ['Only root can read it: mode 600', S => (S.look('/swapfile').node?.m & 0o777) === 0o600], ['It is in use as swap, now and after a reboot', SWAPOK], ['/etc/fstab turns it on at boot', SWAPFS]],
    steps: [[S => SWAPOK(S) || LOOKB(S), 'Look first. free and swapon --show: memory and swap. df -Th /: the Type column says which filesystem / is, and that decides how you make the swap file.', 'free -h\nswapon --show\ndf -Th /'], [S => SWAPSZ(S) && NOCOW(S) && !!S.look('/swapfile').node?.swapfs, '/ is btrfs. fallocate + mkswap would fail at swapon with Invalid argument. On Btrfs one command makes the file, NOCOW, mode 600, with the swap header. If you made one the other way, rm /swapfile first.', 'btrfs filesystem mkswapfile --size 1G /swapfile'], [SWAPOK, 'Turn it on now.', 'swapon /swapfile\nswapon --show'], [SWAPFS, 'Add the fstab line, so it is on at every boot.', "echo '/swapfile none swap defaults 0 0' >> /etc/fstab"]] });
}


lab({ id: 'v-server', t: 'VPN server (AmneziaWG)', w: 'Six parts: the build, forwarding, firewall, keys, config, service. Forwarding and the masquerade policy are what make the VPN reach the internet; without them phones connect, but nothing loads.',
  text: 'Family phones in a country need a VPN that DPI does not block. AmneziaWG is not in the RHEL repositories: build it from source first, from https://github.com/amnezia-vpn/amneziawg-go and https://github.com/amnezia-vpn/amneziawg-tools. Then set up the server on UDP 443: VPN network 10.66.0.0/24, the server is 10.66.0.1. The internet card is enp1s0.',
  setup: S => base(S, true),
  checks: [['AmneziaWG is built and installed: awg, awg-quick, amneziawg-go and the awg-quick@ service', S => !!S.look('/usr/bin/awg').node && !!S.look('/usr/bin/awg-quick').node && ['/usr/local/bin/amneziawg-go', '/usr/bin/amneziawg-go'].some(p => S.look(p).node) && !!S.look('/usr/lib/systemd/system/awg-quick@.service').node], ['IPv4 forwarding is on', S => S.sysGet('net.ipv4.ip_forward') === '1'], ['UDP 443 is open in zone public (enp1s0)', S => pubPort(fwRun(S))], ['awg0 is in its own zone wireguard, which allows ssh', S => wgZone(fwRun(S))], ['Policy wgToWan: from wireguard to public, ACCEPT, with masquerade', S => polOk(fwRun(S))], [`Keys in ${KEYS}: the folder has mode 700, server.key has mode 600, server.pub matches it`, S => privOk(S) && pubOk(S)], [`${AWG}/awg0.conf: 10.66.0.1/24, port 443, the real private key, mode 600, valid junk settings`, confOk], ['awg-quick@awg0 runs now and at boot, on port 443', svcOk]],
  steps: [[S => ['golang', 'git', 'make', 'gcc'].every(p => S.pkgs.has(p)), 'AmneziaWG is not in the repositories, so you build it. That needs the Go compiler, git, make and a C compiler.', 'dnf install -y golang git make gcc'], [S => ['/usr/local/bin/amneziawg-go', '/usr/bin/amneziawg-go'].some(p => S.look(p).node), 'First the userspace program that does the VPN work, written in Go.', 'cd ~\ngit clone https://github.com/amnezia-vpn/amneziawg-go\ncd amneziawg-go && make && cp amneziawg-go /usr/local/bin/'], [S => !!S.look('/usr/bin/awg').node && !!S.look('/usr/bin/awg-quick').node && !!S.look('/usr/lib/systemd/system/awg-quick@.service').node, 'Then the tools: awg, awg-quick and the service file. systemd must reread its units after a new one is installed.', 'cd ~\ngit clone https://github.com/amnezia-vpn/amneziawg-tools\ncd amneziawg-tools/src && make && make install WITH_WGQUICK=yes WITH_SYSTEMDUNITS=yes\nsystemctl daemon-reload'],
    [S => S.sysFiles().some(f => /^net[./]ipv4[./]ip_forward\s*=\s*1\s*$/m.test(S.read(f) || '')), 'Forwarding lets the server pass VPN traffic on to the internet. Put it in a file in /etc/sysctl.d, so it is on at every boot.', "echo 'net.ipv4.ip_forward = 1' > /etc/sysctl.d/99-wireguard.conf"], [S => S.sysGet('net.ipv4.ip_forward') === '1', 'The file is read at boot. Load it now too.', 'sysctl --system'],
    [S => pubPort(S.fw.perm), 'Open UDP 443 in the zone of the internet card, for good.', 'firewall-cmd --permanent --zone=public --add-port=443/udp'], [S => wgZone(S.fw.perm), 'The VPN card awg0 gets a zone of its own. Allow ssh there, so you can log in over the VPN.', 'firewall-cmd --permanent --new-zone=wireguard\nfirewall-cmd --permanent --zone=wireguard --add-interface=awg0\nfirewall-cmd --permanent --zone=wireguard --add-service=ssh'], [S => polOk(S.fw.perm), 'A policy lets traffic from the VPN zone out to the internet zone, and masquerade hides the VPN addresses behind the server.', 'firewall-cmd --permanent --new-policy=wgToWan\nfirewall-cmd --permanent --policy=wgToWan --add-ingress-zone=wireguard\nfirewall-cmd --permanent --policy=wgToWan --add-egress-zone=public\nfirewall-cmd --permanent --policy=wgToWan --set-target=ACCEPT\nfirewall-cmd --permanent --policy=wgToWan --add-masquerade'], [S => pubPort(fwRun(S)) && wgZone(fwRun(S)) && polOk(fwRun(S)), 'The rules are saved, but not active yet.', 'firewall-cmd --reload'],
    [S => nd(S, KEYS)?.k === 'd' && (nd(S, KEYS).m & 0o777) === 0o700, `Make ${KEYS} with mode 700: only root may look inside.`, `install -d -m 700 ${KEYS}`], [privOk, 'Make the private key with umask 077, so the file is born with mode 600. The ( ) keep the umask for this one command.', `(umask 077; awg genkey > ${KEYS}/server.key)`], [pubOk, 'The public key comes from the private key. awg pubkey reads it from stdin, so the < is needed.', `awg pubkey < ${KEYS}/server.key > ${KEYS}/server.pub`],
    [confOk, 'Write the config. An unquoted EOF fills in $(cat ...), so the real key goes in. The junk settings must be the same on every client: S1 + 56 must not be S2, and H1 to H4 must all differ.', CONF], [svcOk, 'Start the service now and at boot. It runs awg-quick up awg0.', 'systemctl enable --now awg-quick@awg0']] });

// ---- a running server, for labs 2 and 3
const LAPTOP = 'laptop', running = (S, o = {}) => { base(S);
  put(S, '/etc/sysctl.d/99-wireguard.conf', o.noFwd ? '# net.ipv4.ip_forward = 1\n' : 'net.ipv4.ip_forward = 1\n');
  const sk = S.awgKey('priv'), lk = S.awgKey('priv'); put(S, KEYS, '', { k: 'd', m: 0o700 }); put(S, KEYS + '/server.key', sk + '\n', { m: 0o600 }); put(S, KEYS + '/server.pub', C.pubOf(sk) + '\n', { m: 0o600 }); put(S, KEYS + '/laptop.pub', C.pubOf(lk) + '\n', { m: 0o600 });
  const peers = [[LAPTOP, C.pubOf(lk), '10.66.0.3/32'], ...(o.peers || [])];
  put(S, `${AWG}/awg0.conf`, `[Interface]\nAddress = 10.66.0.1/24\nListenPort = 443\nPrivateKey = ${sk}\n${OB}\n` + peers.map(([n, k, ip]) => `\n[Peer]\n# ${n}\nPublicKey = ${k}\nAllowedIPs = ${ip}\n`).join(''), { m: 0o600 });
  const fw = t => { t.ports = [...(t.ports || []), '443/udp']; t.zones ??= {}; t.zones.wireguard = { services: ['ssh'], ports: [], sources: [], interfaces: ['awg0'], rich: [], masq: false, custom: true, target: 'default' }; t.policies = { wgToWan: { ingress: ['wireguard'], egress: ['public'], target: 'ACCEPT', masq: !o.noMasq, services: [], ports: [] } } };
  S.fwZone(S.fw.perm, 'public'); fw(S.fw.perm);
  S.units['awg-quick@awg0'].enabled = true; S.vpnClients = [{ name: LAPTOP, pub: C.pubOf(lk), dev: 'awg0', port: 443, from: '37.111.52.9:51820', vip: '10.66.0.3', ago: 14 }, ...(o.clients || [])]; return { sk, lk } };
const peerIn = (t, k, ip) => t.peers.some(p => p.PublicKey === k && (p.AllowedIPs || '').split(/\s*,\s*/).includes(ip));
const live = (S, k, ip) => !!S.awg?.awg0?.peers.some(p => p.pub === k && p.ips.includes(ip));

// ---- 2: add a device
const PH = `${KEYS}/mum-phone`, PC = '/root/mum-phone.conf';
const phPub = S => (S.read(PH + '.pub') || '').trim();
const clientOk = S => { const t = S.read(PC), n = nd(S, PC); if (t === null || !n) return false; const c = C.parse(t), sv = conf(S), k = phPub(S); if (c.err || (n.m & 0o077) !== 0 || !C.isKey(c.i.PrivateKey) || C.pubOf(c.i.PrivateKey) !== k) return false; const p = c.peers[0] || {};
  return (c.i.Address || '').replace(/\s/g, '') === '10.66.0.2/32' && ['Jc', 'Jmin', 'Jmax', 'S1', 'S2', 'H1', 'H2', 'H3', 'H4'].every(x => c.i[x] !== undefined && Number(c.i[x]) === Number(sv.i[x])) && p.PublicKey === (S.read(KEYS + '/server.pub') || '').trim() && p.Endpoint === PUBIP + ':443' && (p.AllowedIPs || '').split(/\s*,\s*/).includes('0.0.0.0/0') };
const ADD = `grep AllowedIPs ${AWG}/awg0.conf\n(umask 077; awg genkey > ${PH}.key)\nawg pubkey < ${PH}.key > ${PH}.pub\nprintf '\\n[Peer]\\n# mum-phone\\nPublicKey = %s\\nAllowedIPs = 10.66.0.2/32\\n' "$(cat ${PH}.pub)" >> ${AWG}/awg0.conf\nawg syncconf awg0 <(awg-quick strip awg0)`;
const CLIENT = `(umask 077; cat > ${PC} <<EOF\n[Interface]\nPrivateKey = $(cat ${PH}.key)\nAddress = 10.66.0.2/32\nDNS = 1.1.1.1\n$(grep -E '^(Jc|Jmin|Jmax|S1|S2|H1|H2|H3|H4) =' ${AWG}/awg0.conf)\n\n[Peer]\nPublicKey = $(cat ${KEYS}/server.pub)\nEndpoint = ${PUBIP}:443\nAllowedIPs = 0.0.0.0/0\nPersistentKeepalive = 25\nEOF\n)`;
lab({ id: 'v-peer', t: 'VPN: add a device', w: 'awg syncconf loads new peers without dropping the others. Each device gets its own key pair and its own address, and its private key leaves the server once it is in the client config.',
  text: `The VPN runs, and the laptop (10.66.0.3) is connected. Add mum's new phone as 10.66.0.2, without dropping the laptop. Leave her client config in ${PC}, ready to scan. The server's public address is ${PUBIP}.`,
  setup(S) { running(S) }, after: S => { S.journal = []; S.hist = []; S.awgDrops = 0 },
  checks: [[`The phone has its own keys: ${PH}.pub is there, and no private key but the server's is left in ${KEYS}`, S => C.isKey(phPub(S)) && !S.kids(KEYS).some(f => f !== 'server.key' && C.isKey((S.read(KEYS + '/' + f) || '').trim()) && !f.endsWith('.pub'))],
    ['awg0.conf has a [Peer] for the phone with 10.66.0.2/32, and the laptop is still there', S => { const c = conf(S); return !c.err && peerIn(c, phPub(S), '10.66.0.2/32') && c.peers.some(p => (p.AllowedIPs || '').includes('10.66.0.3/32')) }],
    ['The running VPN knows the phone, and the laptop stayed connected', S => live(S, phPub(S), '10.66.0.2/32') && S.awg.awg0.peers.some(p => p.ips.includes('10.66.0.3/32')) && !(S.awgDrops > 0)],
    [`${PC}: the phone's private key, 10.66.0.2/32, the same junk settings, the server key and ${PUBIP}:443, all traffic, mode 600`, clientOk]],
  steps: [[S => C.isKey(phPub(S)), 'One key pair per device. Make the private key with umask 077, then its public key.', `(umask 077; awg genkey > ${PH}.key)\nawg pubkey < ${PH}.key > ${PH}.pub`], [S => { const c = conf(S); return !c.err && peerIn(c, phPub(S), '10.66.0.2/32') }, 'Add a [Peer] block to the server config. grep AllowedIPs shows the addresses in use.', `grep AllowedIPs ${AWG}/awg0.conf\nprintf '\\n[Peer]\\n# mum-phone\\nPublicKey = %s\\nAllowedIPs = 10.66.0.2/32\\n' "$(cat ${PH}.pub)" >> ${AWG}/awg0.conf`], [S => live(S, phPub(S), '10.66.0.2/32'), 'Load it without a restart, so the laptop stays connected. awg wants the file without the awg-quick lines.', 'awg syncconf awg0 <(awg-quick strip awg0)'], [clientOk, 'Write the phone\'s config: its private key, the same junk settings, and the server as its peer.', CLIENT], [S => !S.read(PH + '.key'), 'The private key is in the client config now. It should not stay on the server.', `rm -f ${PH}.key`]] });

// ---- 3: the incident
const MUM_OLD = C.pubOf('mum-phone old'), MUM_NEW = C.pubOf('mum-phone new');
lab({ id: 'v-fix', t: 'VPN: Waiting for handshake', w: 'Follow the packet: tcpdump shows if it reaches the server, awg show shows if the key is known, and the policy and forwarding decide if it gets out. Only data sent and none received almost always means a key or junk setting that does not match.',
  text: 'Two reports this morning. Mum: her new phone says "Waiting for handshake". It made a new key: the app shows public key ' + MUM_NEW + '. Your laptop: connected, but no website loads. Find out why, and fix both for good.',
  setup(S) { running(S, { noMasq: true, peers: [['mum-phone', MUM_OLD, '10.66.0.2/32']], clients: [{ name: 'mum-phone', pub: MUM_NEW, dev: 'awg0', port: 443, from: '103.25.11.40:40112', vip: '10.66.0.2', ago: 9 }] }); S.newMum = MUM_NEW },
  after: S => { S.journal = []; S.hist = []; S.awgDrops = 0 },
  checks: [["Mum's phone gets a handshake: the server has her new key for 10.66.0.2/32, now and after a reboot", S => { const c = conf(S); return !c.err && peerIn(c, S.newMum, '10.66.0.2/32') && live(S, S.newMum, '10.66.0.2/32') }], ['VPN clients reach the internet: forwarding is on and wgToWan masquerades, also after a reboot', S => S.sysGet('net.ipv4.ip_forward') === '1' && polOk(fwRun(S))], ['The laptop still has its peer', S => !!S.awg?.awg0?.peers.some(p => p.ips.includes('10.66.0.3/32'))]],
  steps: [[S => { const c = conf(S); return !c.err && peerIn(c, S.newMum, '10.66.0.2/32') }, "Her packets arrive (tcpdump -ni enp1s0 udp port 443) but get no answer, and awg show has an old key for 10.66.0.2. Put her new key in awg0.conf.", `sed -i "s|${MUM_OLD}|${MUM_NEW}|" ${AWG}/awg0.conf`], [S => live(S, S.newMum, '10.66.0.2/32'), 'Load the changed config without dropping the laptop.', 'awg syncconf awg0 <(awg-quick strip awg0)'], [S => polOk(S.fw.perm), 'The laptop has a handshake, but sends much more than it gets back. firewall-cmd --info-policy=wgToWan: is masquerade on?', 'firewall-cmd --permanent --policy=wgToWan --add-masquerade\nfirewall-cmd --reload'], [S => polOk(fwRun(S)), 'The rule is saved, but not active yet.', 'firewall-cmd --reload']] });
}

// Firewall 3 lesson, written by gen/b5.py. Edit the generator, not this block.
{
const NEW = [
{ id: "fw3", t: "Firewall 3: Policies and masquerade", d: "Firewall", try: true, readyFn: S => { for (const t of [S.fw.perm, S.fw.run]) if (t) { const z = S.fwZone(t, 'internal'); if (!z.sources.includes('192.168.100.0/24')) z.sources.push('192.168.100.0/24') } }, tryNote: "Zone internal has the office network 192.168.100.0/24.", cards: ["## Zone or policy\nA **zone** filters traffic that comes **to** the server: ssh to it, a web page on it.\n\nA **policy** filters traffic that goes **through** the server, from one zone to another:\n- office PCs out to the internet\n- VPN phones out to the internet\n\n| Word | Means |\n| --- | --- |\n| ingress zone | where the traffic comes from |\n| egress zone | where it goes to |", "## The way of one packet\nA phone on the VPN opens a web page:\n1. the packet arrives on `awg0`, which is in zone **wireguard**\n2. policy **wgToWan** (wireguard to public) says ACCEPT\n3. **masquerade** swaps the phone's address `10.66.0.2` for the server's own address\n4. it leaves on `enp1s0`, zone **public**, to the internet\n5. the reply comes back to the server, which hands it to the phone\n\nWithout step 3, the reply would go to `10.66.0.2`, which nobody on the internet can reach.", "## Two things must be on\n| Part | Where | Without it |\n| --- | --- | --- |\n| forwarding | the kernel: `net.ipv4.ip_forward = 1` | Linux drops every packet that is not for itself |\n| a policy with masquerade | firewalld | packets are blocked, or go out but no reply comes back |\n\nForwarding is a kernel setting, so it is not in firewalld. Save it in `/etc/sysctl.d` to keep it after a reboot.", "## The whole way\n```\nfirewall-cmd --permanent --new-policy=officeOut\nfirewall-cmd --permanent --policy=officeOut --add-ingress-zone=internal\nfirewall-cmd --permanent --policy=officeOut --add-egress-zone=public\nfirewall-cmd --permanent --policy=officeOut --set-target=ACCEPT\nfirewall-cmd --permanent --policy=officeOut --add-masquerade\nfirewall-cmd --reload\necho 'net.ipv4.ip_forward = 1' > /etc/sysctl.d/90-forward.conf\nsysctl --system\n```\n1. make the policy\n2. traffic from zone internal\n3. going to zone public\n4. let it through\n5. hide the office addresses behind the server\n6. load the saved rules\n7. turn on forwarding for good\n8. and now", "## Word by word\n| Part | Means |\n| --- | --- |\n| `--new-policy=NAME` | a new, empty policy. Only with `--permanent` |\n| `--policy=NAME` | change this policy, like `--zone` for a zone |\n| `--add-ingress-zone=Z` | traffic coming from zone Z |\n| `--add-egress-zone=Z` | traffic going to zone Z |\n| `HOST` | as a zone name: the server itself |\n| `ANY` | as a zone name: every zone |\n| `--set-target=ACCEPT` | let it through. Also `REJECT`, `DROP`, or `CONTINUE` (the default: no decision) |\n| `--add-masquerade` | NAT: use the server's own address on the way out |", "## Check it worked\n```\nfirewall-cmd --get-policies\nfirewall-cmd --info-policy=officeOut\nsysctl net.ipv4.ip_forward\n```\n`--info-policy` shows the zones, the target and `masquerade: yes`. **(active)** after its name means both zones are in use.", "## Common mistakes\n| You see | Why |\n| --- | --- |\n| connected, but no website loads | masquerade is missing, or forwarding is 0 |\n| `Option can be used only with --permanent` | `--new-policy` and `--set-target` only work with `--permanent` |\n| `INVALID_ZONE` | the zone does not exist yet, or you typed its name wrong |\n| it works, but not after a reboot | forwarding was set with `sysctl -w`, or a rule has no `--permanent` |\n| the policy does nothing | `--reload` is missing, or the target is still `CONTINUE` |", "## Your turn 1\n\n@task p1", "## Your turn 2\n\n@task p2", "## Your turn 3\n\n@task p3", "## Try it for real\n\n@task lab:v-fix"], quiz: [["Which one filters traffic that goes through the server, from one zone to another?", ["A policy", "A zone", "A rich rule"], "A zone is about traffic to the server itself."],["What does masquerade do?", ["Puts the server's address on packets going out", "Hides the server from ping", "Encrypts the traffic"], "Replies then come back to the server."],["The policy is right, but nothing gets through. What else must be on?", ["IPv4 forwarding in the kernel", "SELinux", "The ssh service"], "sysctl net.ipv4.ip_forward must be 1."],["Which target does a new policy have?", ["CONTINUE", "ACCEPT", "DROP"], "CONTINUE makes no decision, so set ACCEPT."],["How do you keep forwarding on after a reboot?", ["A file in /etc/sysctl.d", "sysctl -w net.ipv4.ip_forward=1", "firewall-cmd --permanent --add-forward"], "sysctl -w only lasts until the reboot."]], type: ["w27", "w28", "w29", "w30", "w31", "w32", "w33", "w34"], tasks: { "p1": { t: "Let the office out", text: "The office network 192.168.100.0/24 is in zone internal. Make a policy named officeOut that lets traffic from internal out to public, with masquerade. It must be active now and saved.", setup: S => { for (const t of [S.fw.perm, S.fw.run]) if (t) { const z = S.fwZone(t, 'internal'); if (!z.sources.includes('192.168.100.0/24')) z.sources.push('192.168.100.0/24') } }, noboot: false, checks: [["officeOut goes from zone internal to zone public, saved", S => { const p = S.fw.perm.policies?.officeOut; return !!p && p.ingress.includes('internal') && p.egress.includes('public') }],["Its target is ACCEPT and it masquerades, saved", S => (t => { const p = t?.policies?.officeOut; return !!p && p.ingress.includes('internal') && p.egress.length === 1 && p.egress[0] === 'public' && p.target === 'ACCEPT' && p.masq })(S.fw.perm)],["It is active now", S => (t => { const p = t?.policies?.officeOut; return !!p && p.ingress.includes('internal') && p.egress.length === 1 && p.egress[0] === 'public' && p.target === 'ACCEPT' && p.masq })(S.fw.run)]], steps: [[S => !!S.fw.perm.policies?.officeOut, "A policy is made with --permanent only.", "firewall-cmd --permanent --new-policy=officeOut"],[S => { const p = S.fw.perm.policies?.officeOut; return !!p && p.ingress.includes('internal') && p.egress.includes('public') }, "Say where the traffic comes from, and where it goes.", "firewall-cmd --permanent --policy=officeOut --add-ingress-zone=internal\nfirewall-cmd --permanent --policy=officeOut --add-egress-zone=public"],[S => (t => { const p = t?.policies?.officeOut; return !!p && p.ingress.includes('internal') && p.egress.length === 1 && p.egress[0] === 'public' && p.target === 'ACCEPT' && p.masq })(S.fw.perm), "A new policy decides nothing (CONTINUE). Let it through, and hide the office addresses.", "firewall-cmd --permanent --policy=officeOut --set-target=ACCEPT\nfirewall-cmd --permanent --policy=officeOut --add-masquerade"],[S => (t => { const p = t?.policies?.officeOut; return !!p && p.ingress.includes('internal') && p.egress.length === 1 && p.egress[0] === 'public' && p.target === 'ACCEPT' && p.masq })(S.fw.run), "Load the saved rules.", "firewall-cmd --reload"]] }, "p2": { t: "A policy that goes nowhere", text: "Office PCs in 192.168.100.0/24 cannot reach the internet. Someone made the policy officeOut. Find what is wrong and fix it, now and saved. The internet card is in zone public.", setup: S => { for (const t of [S.fw.perm, S.fw.run]) if (t) { const z = S.fwZone(t, 'internal'); if (!z.sources.includes('192.168.100.0/24')) z.sources.push('192.168.100.0/24') }; for (const t of [S.fw.perm, S.fw.run]) if (t) t.policies = { officeOut: { ingress: ['internal'], egress: ['external'], target: 'ACCEPT', masq: true, services: [], ports: [] } }; if (!S.look('/etc/sysctl.d').node) S.root.set('/etc/sysctl.d', { ...mkNode('d') }) }, noboot: false, checks: [["officeOut sends traffic to zone public only, saved", S => (t => { const p = t?.policies?.officeOut; return !!p && p.ingress.includes('internal') && p.egress.length === 1 && p.egress[0] === 'public' && p.target === 'ACCEPT' && p.masq })(S.fw.perm)],["The fix is active now", S => (t => { const p = t?.policies?.officeOut; return !!p && p.ingress.includes('internal') && p.egress.length === 1 && p.egress[0] === 'public' && p.target === 'ACCEPT' && p.masq })(S.fw.run)]], steps: [[S => (t => { const p = t?.policies?.officeOut; return !!p && p.ingress.includes('internal') && p.egress.length === 1 && p.egress[0] === 'public' && p.target === 'ACCEPT' && p.masq })(S.fw.perm), "firewall-cmd --info-policy=officeOut: look at egress-zones. Which zone is the internet card in?", "firewall-cmd --permanent --policy=officeOut --remove-egress-zone=external\nfirewall-cmd --permanent --policy=officeOut --add-egress-zone=public"],[S => (t => { const p = t?.policies?.officeOut; return !!p && p.ingress.includes('internal') && p.egress.length === 1 && p.egress[0] === 'public' && p.target === 'ACCEPT' && p.masq })(S.fw.run), "Load the saved rules.", "firewall-cmd --reload"]] }, "p3": { t: "The kernel side", text: "The policy officeOut is right, but office traffic still does not get through the server. Fix the part that is not in firewalld, now and after every reboot.", setup: S => { for (const t of [S.fw.perm, S.fw.run]) if (t) { const z = S.fwZone(t, 'internal'); if (!z.sources.includes('192.168.100.0/24')) z.sources.push('192.168.100.0/24') }; for (const t of [S.fw.perm, S.fw.run]) if (t) t.policies = { officeOut: { ingress: ['internal'], egress: ['public'], target: 'ACCEPT', masq: true, services: [], ports: [] } }; if (!S.look('/etc/sysctl.d').node) S.root.set('/etc/sysctl.d', { ...mkNode('d') }) }, noboot: false, checks: [["IPv4 forwarding is on, also after a reboot", S => S.sysGet('net.ipv4.ip_forward') === '1']], steps: [[S => S.sysFiles().some(f => /^net[./]ipv4[./]ip_forward\s*=\s*1\s*$/m.test(S.read(f) || '')), "sysctl net.ipv4.ip_forward shows 0. Save the setting in a file in /etc/sysctl.d, so it is there at every boot.", "echo 'net.ipv4.ip_forward = 1' > /etc/sysctl.d/90-forward.conf"],[S => S.sysGet('net.ipv4.ip_forward') === '1', "The file is read at boot. Load it now.", "sysctl --system"]] } } },
];
for (const l of NEW) { const i = LESSONS.findIndex(x => x.id === l.id); if (i >= 0) LESSONS[i] = l; else LESSONS.push(l) }
}
