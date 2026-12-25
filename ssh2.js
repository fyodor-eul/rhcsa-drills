// SSH as a real server does it: drop-in files, who may log in, keys by name, logs, and the client tools.
{
const P = Sim.prototype, NOROUTE = { net: 'Network is unreachable', host: 'No route to host', lost: 'Connection timed out' }, home = S => S.users().find(u => u.n === S.user).home;
// ---- files the package brings
const RH = `# This system is following system-wide crypto policy. The changes to
# crypto properties (Ciphers, MACs, ...) will not have any effect in
# this or following included files. To override some configuration option,
# write it before this block or include it before this file.
# Please, see manual pages for update-crypto-policies(8) and sshd_config(5).
Include /etc/crypto-policies/back-ends/opensshserver.config

SyslogFacility AUTHPRIV

ChallengeResponseAuthentication no

GSSAPIAuthentication yes
GSSAPICleanupCredentials no

UsePAM yes

X11Forwarding yes

# It is recommended to use pam_motd in /etc/pam.d/sshd instead of PrintMotd,
# as it is more configurable and versatile than the built-in version.
PrintMotd no
`;
const MAIN = `#	$OpenBSD: sshd_config,v 1.104 2021/07/02 05:11:21 dtucker Exp $

# This is the sshd server system-wide configuration file.  See
# sshd_config(5) for more information.

# To modify the system-wide sshd configuration, create a  *.conf  file under
#  /etc/ssh/sshd_config.d/  which will be automatically included below
Include /etc/ssh/sshd_config.d/*.conf

#Port 22
#ListenAddress 0.0.0.0

# Authentication:

#LoginGraceTime 2m
#PermitRootLogin prohibit-password
#StrictModes yes
#MaxAuthTries 6
#MaxSessions 10

#PubkeyAuthentication yes

AuthorizedKeysFile	.ssh/authorized_keys

# To disable tunneled clear text passwords, change to no here!
#PasswordAuthentication yes
#PermitEmptyPasswords no

#AllowTcpForwarding yes
#X11Forwarding no
#ClientAliveInterval 0
#ClientAliveCountMax 3

# override default of no subsystems
Subsystem	sftp	/usr/libexec/openssh/sftp-server

# Example of overriding settings on a per-user basis
#Match User anoncvs
#	X11Forwarding no
#	AllowTcpForwarding no
#	PermitTTY no
#	ForceCommand cvs server
`;
const HK = { ed25519: ['ssh-ed25519', 'AAAAC3hostkey'], rsa: ['ssh-rsa', 'AAAAB3hostkeyrsa'], ecdsa: ['ecdsa-sha2-nistp256', 'AAAAE2hostkeyec'] };
PKG['openssh-server'].f = { '/etc/ssh/sshd_config': { m: 0o600, c: MAIN }, '/etc/ssh/sshd_config.d': null, '/etc/ssh/sshd_config.d/50-redhat.conf': { m: 0o600, c: RH },
  ...Object.fromEntries(Object.entries(HK).flatMap(([t, [k, b]]) => [[`/etc/ssh/ssh_host_${t}_key`, { m: 0o640, g: 'ssh_keys', c: '-----BEGIN OPENSSH PRIVATE KEY-----\nhostkey\n-----END OPENSSH PRIVATE KEY-----\n' }], [`/etc/ssh/ssh_host_${t}_key.pub`, { m: 0o644, c: `${k} ${b}\n` }]])) };
if (!PKG['openssh-clients']) PKG['openssh-clients'] = { v: '8.7p1-38.el9', r: 'BaseOS', x: 'An open source SSH client applications' };

// ---- the server's settings. The first value counts, except for the lists of users and groups, which add up.
const KEYS = /^(port|addressfamily|listenaddress|hostkey|permitrootlogin|passwordauthentication|pubkeyauthentication|permitemptypasswords|challengeresponseauthentication|kbdinteractiveauthentication|usepam|x11forwarding|x11uselocalhost|x11displayoffset|allowtcpforwarding|allowagentforwarding|gatewayports|permittunnel|subsystem|authorizedkeysfile|allowusers|allowgroups|denyusers|denygroups|maxauthtries|maxsessions|maxstartups|clientaliveinterval|clientalivecountmax|banner|loglevel|syslogfacility|logingracetime|strictmodes|gssapiauthentication|gssapicleanupcredentials|printmotd|printlastlog|acceptenv|usedns|compression|tcpkeepalive|permituserenvironment|permittty|forcecommand|hostbasedauthentication|ignorerhosts|ciphers|macs|kexalgorithms|hostkeyalgorithms|pubkeyacceptedalgorithms|authenticationmethods|chrootdirectory)$/;
const YN = /^(passwordauthentication|pubkeyauthentication|permitemptypasswords|challengeresponseauthentication|kbdinteractiveauthentication|usepam|x11forwarding|x11uselocalhost|gssapiauthentication|gssapicleanupcredentials|printmotd|printlastlog|strictmodes|hostbasedauthentication|ignorerhosts|tcpkeepalive|allowagentforwarding|permittty|usedns)$/, LIST = /^(allowusers|allowgroups|denyusers|denygroups)$/;
const DEF = { port: '22', addressfamily: 'any', permitrootlogin: 'prohibit-password', pubkeyauthentication: 'yes', passwordauthentication: 'yes', kbdinteractiveauthentication: 'yes', permitemptypasswords: 'no', usepam: 'no', maxauthtries: '6', maxsessions: '10', clientaliveinterval: '0', clientalivecountmax: '3', x11forwarding: 'no', allowtcpforwarding: 'yes', allowagentforwarding: 'yes', permittunnel: 'no', gatewayports: 'no', logingracetime: '120', strictmodes: 'yes', printmotd: 'yes', usedns: 'no', authorizedkeysfile: '.ssh/authorized_keys .ssh/authorized_keys2', syslogfacility: 'AUTH', loglevel: 'INFO' };
const glob = s => new RegExp('^' + s.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
P.sshConf = function () {
  const r = { from: {} }, bad = [], seen = new Set(), rd = p => { if (seen.has(p)) return; seen.add(p); let m = false; (this.read(p) || '').split('\n').forEach((l, i) => { const s = l.replace(/#.*/, '').trim(); if (!s) return; const x = s.match(/^(\w+)(?:\s*=\s*|\s+)(.*)$/); if (!x) { bad.push(`${p}: line ${i + 1}: Bad configuration option: ${s}`); return }
      const k = x[1].toLowerCase(), v = x[2].replace(/^"|"$/g, '').trim(); if (k === 'match') { m = true; return } if (m) return;
      if (k === 'include') { for (const g of v.split(/\s+/)) { const dir = g.replace(/\/[^/]*$/, '') || '/', pat = g.slice(dir.length + 1); if (/[*?]/.test(pat)) { for (const f of this.kids(dir).sort()) if (glob(pat).test(f)) rd(dir + '/' + f) } else if (this.look(g).node) rd(g) } return }
      if (!KEYS.test(k)) { bad.push(`${p}: line ${i + 1}: Bad configuration option: ${x[1]}`); return }
      if (k === 'permitrootlogin' && !/^(yes|no|prohibit-password|without-password|forced-commands-only)$/i.test(v) || YN.test(k) && !/^(yes|no)$/i.test(v) || k === 'allowtcpforwarding' && !/^(yes|no|all|local|remote)$/i.test(v)) { bad.push(`${p} line ${i + 1}: unsupported option "${v}".`); return }
      if (/^(maxauthtries|maxsessions|clientalivecountmax|port)$/.test(k) && !/^\d+$/.test(v)) { bad.push(`${p} line ${i + 1}: ${k === 'port' ? 'Badly formatted port number.' : 'invalid integer value.'}`); return }
      if (/^(clientaliveinterval|logingracetime)$/.test(k) && !/^\d+[smh]?$/i.test(v)) { bad.push(`${p} line ${i + 1}: invalid time value.`); return }
      if (LIST.test(k)) { r[k] = [...(r[k] || []), ...v.split(/\s+/)]; r.from[k] ??= p; return } if (r[k] === undefined) { r[k] = k === 'subsystem' || k === 'authorizedkeysfile' || k === 'acceptenv' || k === 'ciphers' ? v : v.toLowerCase(); r.from[k] = p } }) };
  rd('/etc/ssh/sshd_config'); const c = { ...DEF, ...r }; if (bad.length) c.err = bad.join('\n') + `\n/etc/ssh/sshd_config: terminating, ${bad.length} bad configuration options`;
  for (const k of ['clientaliveinterval', 'logingracetime']) { const m = String(c[k]).match(/^(\d+)([smh]?)$/i); if (m) c[k] = String(+m[1] * ({ m: 60, h: 3600 }[m[2].toLowerCase()] || 1)) }
  return c };
// Who may log in, and why not. how is 'pw' or 'key'.
P.sshWhy = function (to, how, ip = '127.0.0.1') {
  const c = this.units.sshd?.conf || this.sshConf(), u = this.users().find(x => x.n === to); if (!u) return `Invalid user ${to} from ${ip}`; const G = this.groupsOf(to), hit = (L, n) => (L || []).some(p => { const [a, h] = p.split('@'); return glob(a).test(n) && (!h || glob(h).test(ip) || h === 'localhost' && /^127\./.test(ip)) });
  if (c.denyusers && hit(c.denyusers, to)) return `User ${to} from ${ip} not allowed because listed in DenyUsers`; if (c.allowusers && !hit(c.allowusers, to)) return `User ${to} from ${ip} not allowed because not listed in AllowUsers`;
  if (c.denygroups && G.some(g => hit(c.denygroups, g))) return `User ${to} from ${ip} not allowed because a group is listed in DenyGroups`; if (c.allowgroups && !G.some(g => hit(c.allowgroups, g))) return `User ${to} from ${ip} not allowed because none of user's groups are listed in AllowGroups`;
  if (to === 'root' && (c.permitrootlogin === 'no' || how === 'pw' && c.permitrootlogin !== 'yes')) return `ROOT LOGIN REFUSED FROM ${ip} port 22`;
  if (how === 'pw' && c.passwordauthentication !== 'yes') return 'password'; if (how === 'key' && c.pubkeyauthentication !== 'yes') return 'publickey'; return '' };
P.sshMay = function (to, how) { return !this.sshWhy(to, how) };
// Does this private key open the account to? Gives the reason if not.
const DEFID = ['id_rsa', 'id_ecdsa', 'id_ecdsa_sk', 'id_ed25519', 'id_ed25519_sk', 'id_dsa'];
P.keyFits = function (to, priv) { const b = this.users().find(u => u.n === to), c = this.units.sshd?.conf || this.sshConf(); if (!b) return 'no user'; if (c.pubkeyauthentication === 'no') return 'publickey off'; const rd = p => this.root.get(p), pub = rd(priv + '.pub'), A = rd(b.home + '/.ssh/authorized_keys'), D = rd(b.home + '/.ssh'), H = rd(b.home);
  if (!pub) return 'no pub'; if (!A || !D) return 'no keys'; if (c.strictmodes !== 'no') { if (H && (H.m & 0o022) && H.u !== 'root') return `Authentication refused: bad ownership or modes for directory ${b.home}`; if ((D.m & 0o022) || ![b.n, 'root'].includes(D.u)) return `Authentication refused: bad ownership or modes for directory ${b.home}/.ssh`; if ((A.m & 0o022) || ![b.n, 'root'].includes(A.u)) return `Authentication refused: bad ownership or modes for file ${b.home}/.ssh/authorized_keys` }
  const k = pub.c.split(' ')[1]; return A.c.split('\n').some(l => l.trim() && !l.trim().startsWith('#') && l.split(/\s+/).includes(k)) ? '' : 'not listed' };
P.keyWorks = function (from, to, ids) { const a = this.users().find(u => u.n === from); if (!a || !this.users().some(u => u.n === to)) return false; if (this.sshWhy(to, 'key')) return false; const L = ids || DEFID.map(x => a.home + '/.ssh/' + x); return L.some(p => { const n = this.root.get(p); return n && !(n.m & 0o077) && !this.keyFits(to, p) }) };
// ---- fingerprints
const hash = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; let o = '', x = h; const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; for (let i = 0; i < 43; i++) { x = Math.imul(x ^ (x >>> 15), 2246822519) >>> 0; x = (x + i * 2654435761 + s.length) >>> 0; o += A[x % 64] } return o };
const fp = blob => blob === 'AAAAC3hostkey' ? '9f2cQ7mVtK1xLr8sPz3aWb' : (blob.match(/^AAAAC3Nza([0-9a-f]{26})/) || [])[1] || hash(blob);
const KT = { 'ssh-ed25519': ['256', 'ED25519'], 'ssh-rsa': ['3072', 'RSA'], 'ecdsa-sha2-nistp256': ['256', 'ECDSA'] };
const kg = CMD['ssh-keygen']; CMD['ssh-keygen'] = function (a, io) {
  const { o } = go('ssh-keygen', a, 't:f:N:b:C:qR:lvE:', {}); if (!o.l) { const r = kg.call(this, a, io); if (o.b && o.f && /^rsa$/.test(o.t || 'rsa')) { const n = this.root.get(this.norm(o.f) + '.pub'); if (n) n.bits = String(o.b) } return r }
  const show = (p, i) => { let f = this.norm(p); if (!this.look(f).node) { i.e(`${p}: No such file or directory`); return 255 } if (!/\.pub$/.test(f) && this.look(f + '.pub').node) f += '.pub'; const t = this.read(f) || '', L = t.split('\n').filter(l => l.trim() && !l.startsWith('#')).map(l => l.trim().split(/\s+/)).filter(w => KT[w[0]]); if (!L.length) { i.e(`${p} is not a public key file.`); return 255 } for (const w of L) i.p(`${this.root.get(f).bits || KT[w[0]][0]} SHA256:${fp(w[1])} ${w.slice(2).join(' ') || 'no comment'} (${KT[w[0]][1]})`); return 0 };
  return o.f ? show(o.f, io) : this.ask(`Enter file in which the key is (${home(this)}/.ssh/id_rsa): `, (x, i) => show(x.trim() || home(this) + '/.ssh/id_rsa', i)) };

// ---- logging in
const mineIp = (S, host, ip) => host === S.host || host === S.host.split('.')[0] || /^127\./.test(ip) || Object.values(S.ifc || {}).some(i => i.addr.some(x => x[0].split('/')[0] === ip));
const UNPROT = (p, m) => `@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\n@         WARNING: UNPROTECTED PRIVATE KEY FILE!          @\n@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\nPermissions 0${(m & 0o777).toString(8)} for '${p}' are too open.\nIt is required that your private key files are NOT accessible by others.\nThis private key will be ignored.\nLoad key "${p}": bad permissions`;
// opt: pwOnly, ids (keys from -i), v (debug lines), port
const dial2 = (S, t, io, ok, opt = {}) => {
  const m = (t || '').match(/^(?:([^@]+)@)?(.+)$/), to = m[1] || S.user, host = m[2], ip = S.resolve(host), from = S.user, port = String(opt.port || 22), cport = S.cport = (S.cport || 41000) + 37, dbg = x => { if (opt.v) io.p('debug1: ' + x) };
  if (opt.v) io.p('OpenSSH_8.7p1, OpenSSL 3.0.7 1 Nov 2022'); dbg('Reading configuration data /etc/ssh/ssh_config');
  if (!ip) { io.e(`ssh: Could not resolve hostname ${host}: Name or service not known`); return 255 } dbg(`Connecting to ${host} [${ip}] port ${port}.`);
  const far = S.reach(ip); if (far) { io.e(`ssh: connect to host ${host} port ${port}: ${NOROUTE[far]}`); return 255 }
  if (!mineIp(S, host, ip) || !S.units.sshd?.active || S.units.sshd.conf.port !== port) { io.e(`ssh: connect to host ${host} port ${port}: Connection refused`); return 255 }
  const c = S.units.sshd.conf, me = S.users().find(u => u.n === from), j = x => S.jl('sshd', x), meth = () => ['publickey', ...(c.passwordauthentication === 'yes' ? ['password'] : [])].join(','), max = +c.maxauthtries;
  dbg('Connection established.'); dbg('Remote protocol version 2.0, remote software version OpenSSH_8.7'); dbg(`Authenticating to ${host}:${port} as '${to}'`);
  let tries = 0; const many = i => { j(`error: maximum authentication attempts exceeded for ${to} from ${ip} port ${cport} ssh2 [preauth]`); i.e(`Received disconnect from ${ip} port ${port}:2: Too many authentication failures\nDisconnected from ${ip} port ${port}`); return 255 };
  const no = i => { i.e(`${to}@${host}: Permission denied (${meth()}).`); return 255 };
  const win = (i, how, k) => { j(`Accepted ${how} for ${to} from ${ip} port ${cport} ssh2${k ? `: ${KT[k[0]]?.[1] || 'ED25519'} SHA256:${fp(k[1])}` : ''}`); j(`pam_unix(sshd:session): session opened for user ${to}(uid=${S.users().find(u => u.n === to)?.uid}) by (uid=0)`); dbg(`Authenticated to ${host} ([${ip}]:${port}) using "${how}".`); return ok(i, to, host, ip, cport) };
  const pw = (i, n) => { if (c.passwordauthentication !== 'yes' || opt.noPw) return no(i); dbg('Next authentication method: password'); return S.ask(`${to}@${host}'s password: `, (x, q) => { tries++; const why = S.sshWhy(to, 'pw', ip), known = S.users().some(u => u.n === to), cur = S.pw?.[to], right = known && (cur === '' ? x === '' && c.permitemptypasswords === 'yes' : !!x && (cur === undefined || cur === x)); if (!why && right) return win(q, 'password');
      if (why && why !== 'password') j(why); else if (why === 'password' || !right) j(`Failed password for ${S.users().some(u => u.n === to) ? '' : 'invalid user '}${to} from ${ip} port ${cport} ssh2`); if (tries >= max) return many(q); if (n < 2) { q.e('Permission denied, please try again.'); return pw(q, n + 1) } return no(q) }, true) };
  const auth = i => { dbg(`Authentications that can continue: ${meth()}`); if (!opt.pwOnly && c.pubkeyauthentication === 'yes') { dbg('Next authentication method: publickey'); const L = opt.ids?.length ? opt.ids : DEFID.map(x => me.home + '/.ssh/' + x);
      for (const p of L) { const n = S.root.get(p); if (!n) { if (opt.ids?.length) i.e(`Warning: Identity file ${p} not accessible: No such file or directory.`); continue } if (n.m & 0o077) { i.e(UNPROT(p, n.m)); continue } const pub = S.read(p + '.pub'); if (!pub) continue; const k = pub.split(' '); dbg(`Offering public key: ${p} ${KT[k[0]]?.[1] || 'ED25519'} SHA256:${fp(k[1])}`); tries++;
        const why = S.sshWhy(to, 'key', ip), fit = S.keyFits(to, p); if (!why && !fit) { dbg(`Server accepts key: ${p} ${KT[k[0]]?.[1] || 'ED25519'} SHA256:${fp(k[1])}`); return win(i, 'publickey', k) } if (why) j(why); else if (fit.startsWith('Authentication refused')) j(fit); if (tries >= max) return many(i); dbg(`Authentications that can continue: ${meth()}`) } }
    return pw(i, 0) };
  const kh = me.home + '/.ssh/known_hosts';
  if ((S.read(kh) || '').split('\n').some(l => l.split(' ')[0].split(',').includes(host))) { dbg(`Host '${host}' is known and matches the ED25519 host key.`); return auth(io) }
  io.p(`The authenticity of host '${host} (${ip})' can't be established.\nED25519 key fingerprint is SHA256:9f2cQ7mVtK1xLr8sPz3aWb.\nThis key is not known by any other names`); return S.ask('Are you sure you want to continue connecting (yes/no/[fingerprint])? ', (x, i) => { if (!/^(yes|SHA256:9f2cQ7mVtK1xLr8sPz3aWb)$/i.test(x.trim())) { i.e('Host key verification failed.'); return 255 } if (!S.look(me.home + '/.ssh').node) { S.mkdirp(me.home + '/.ssh'); Object.assign(S.look(me.home + '/.ssh').node, { m: 0o700, u: from, g: from }) } S.write(kh, (S.read(kh) || '') + `${host} ssh-ed25519 AAAAC3hostkey\n`); i.e(`Warning: Permanently added '${host}' (ED25519) to the list of known hosts.`); return auth(i) }) };
// Sessions, for last, who and ss.
const open = (S, to, ip, cport) => { S.wtmp ??= []; const tty = 'pts/' + (S.wtmp.filter(w => !w.end && /^pts/.test(w.tty)).length + 1); S.wtmp.push({ u: to, tty, ip, t: Date.now(), end: 0, cport }); return tty };
const ex = CMD.exit; CMD.exit = function (a, io) { const s = this.stack.at(-1); if (s?.ssh && this.wtmp) { const w = [...this.wtmp].reverse().find(x => !x.end && /^pts/.test(x.tty)); if (w) w.end = Date.now(); this.jl('sshd', `pam_unix(sshd:session): session closed for user ${this.user}`) } return ex.call(this, a, io) };
CMD.logout = CMD.exit;
CMD.ssh = function (a, io) {
  const ids = [], o = { v: 0 }; let i = 0, user, port; const W = [];
  for (; i < a.length; i++) { const x = a[i]; if (x === '--') { i++; break } if (x[0] !== '-' || x === '-') break; for (let k = 1; k < x.length; k++) { const f = x[k], need = 'ilpoLRDFEJbcemw'.includes(f); if (need) { const v = x.slice(k + 1) || a[++i]; if (v === undefined) throw new Usage('usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-B bind_interface] [-b bind_address]\n           [-c cipher_spec] [-D [bind_address:]port] [-E log_file]\n           [-e escape_char] [-F configfile] [-I pkcs11] [-i identity_file]\n           [-J destination] [-L address] [-l login_name] [-m mac_spec]\n           [-O ctl_cmd] [-o option] [-p port] [-Q query_option] [-R address]\n           [-S ctl_path] [-W host:port] [-w local_tun[:remote_tun]]\n           destination [command [argument ...]]'); if (f === 'i') ids.push(this.norm(v)); else if (f === 'l') user = v; else if (f === 'p') port = v; else if (f === 'o') W.push(v); else if (f === 'L') o.L = v; break } if (f === 'v') o.v++; else o[f] = true } }
  const dest = a[i]; if (!dest) throw new Usage('usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-i identity_file] [-l login_name] [-p port] destination [command [argument ...]]'); const cmd = a.slice(i + 1).join(' '), t = user && !dest.includes('@') ? user + '@' + dest : dest, ow = W.join(' ');
  for (const w of W) { const m = w.match(/^(\w+)\s*=?\s*(.+)$/); if (m && /^port$/i.test(m[1])) port = m[2]; if (m && /^identityfile$/i.test(m[1])) ids.push(this.norm(m[2])) }
  return dial2(this, t, io, (j, to, host, ip, cport) => { const c = this.units.sshd.conf; if (cmd) { const sv = { user: this.user, cwd: this.cwd, env: { ...this.env } }; this.enter(to, host); this.stack.pop(); this.list(lex(cmd), 0); Object.assign(this, sv); return this.code }
    const last = [...(this.wtmp || [])].reverse().find(w => w.u === to && /^pts/.test(w.tty)); open(this, to, ip, cport); this.enter(to, host); if (last) j.p(`Last login: ${long(last.t)} from ${last.ip}`); if ((o.X || o.Y) && c.x11forwarding !== 'yes') j.e('X11 forwarding request failed on channel 0'); if (o.L && /^(no|remote)$/.test(c.allowtcpforwarding)) j.e(`channel 3: open failed: administratively prohibited: open failed`); return 0 },
    { pwOnly: /PreferredAuthentications=password|PubkeyAuthentication=no/i.test(ow), noPw: /PasswordAuthentication=no|BatchMode=yes/i.test(ow), ids, v: o.v, port }) };
CMD['ssh-copy-id'] = function (a, io) { const { o, a: f } = go('ssh-copy-id', a, 'i:p:fno:', {}); if (!f[0]) throw new Usage('Usage: /usr/bin/ssh-copy-id [-h|-?|-f|-n|-s] [-i [identity_file]] [-p port] [-F alternative ssh_config file] [[-o <ssh -o options>] ...] [user@]hostname'); const h = home(this), ps = o.i ? [this.norm(o.i).replace(/(\.pub)?$/, '.pub')] : DEFID.map(t => `${h}/.ssh/${t}.pub`).reverse(), p = ps.find(x => this.look(x).node); if (!p) { io.e(o.i ? `/usr/bin/ssh-copy-id: ERROR: failed to open ID file '${o.i}': No such file or directory` : '/usr/bin/ssh-copy-id: ERROR: No identities found'); return 1 }
  const key = this.read(p), dest = f[0].includes('@') ? f[0] : this.user + '@' + f[0], to = dest.split('@')[0]; io.e(`/usr/bin/ssh-copy-id: INFO: Source of key(s) to be installed: "${p}"`); if (!o.f && this.keyWorks(this.user, to, [p.slice(0, -4)])) { io.e("/usr/bin/ssh-copy-id: INFO: attempting to log in with the new key(s), to filter out any that are already installed\n\n/usr/bin/ssh-copy-id: WARNING: All keys were skipped because they already exist on the remote system.\n\t\t(if you think this is a mistake, you may want to use -f option)\n"); return 0 }
  if (!o.n) io.e('/usr/bin/ssh-copy-id: INFO: attempting to log in with the new key(s), to filter out any that are already installed\n/usr/bin/ssh-copy-id: INFO: 1 key(s) remain to be installed -- if you are prompted now it is to install the new keys');
  return dial2(this, dest, io, (i, to2, host) => { const u = this.users().find(x => x.n === to2), sv = this.user; this.user = 'root'; const d = u.home + '/.ssh', k = d + '/authorized_keys'; if (!this.look(d).node) this.mkdirp(d); this.write(k, (this.read(k) || '') + key); for (const [q, m] of [[d, 0o700], [k, 0o600]]) Object.assign(this.look(q).node, { m, u: to2, g: to2, z: 'ssh_home_t' }); this.user = sv; i.p(`\nNumber of key(s) added: 1\n\nNow try logging into the machine, with:   "ssh '${to2}@${host}'"\nand check to make sure that only the key(s) you wanted were added.\n`); return 0 }, { pwOnly: true, port: o.p }) };
CMD['ssh-keyscan'] = function (a, io) { const { o, a: H } = go('ssh-keyscan', a, 't:p:HqT:', {}); if (!H.length) throw new Usage('usage: ssh-keyscan [-46cDHv] [-f file] [-O option] [-p port] [-T timeout]\n                   [-t type] [host | addrlist namelist]'); const T = (o.t || 'rsa,ecdsa,ed25519').split(','), port = String(o.p || 22); let rc = 0;
  for (const h of H) { const ip = this.resolve(h); if (!ip || this.reach(ip) || !mineIp(this, h, ip) || !this.units.sshd?.active || this.units.sshd.conf.port !== port) { if (!ip) io.e(`getaddrinfo ${h}: Name or service not known`); rc = 1; continue } for (const t of T) { if (!HK[t]) { io.e(`unknown key type ${t}`); return 255 } if (!o.q) io.e(`# ${h}:${port} SSH-2.0-OpenSSH_8.7`); io.p(`${port === '22' ? h : `[${h}]:${port}`} ${HK[t][0]} ${HK[t][1]}`) } } return rc };
// ---- last: logins kept in /var/log/wtmp
const bu = P.bootUp; P.bootUp = function () { bu.call(this); this.wtmp ??= []; for (const w of this.wtmp) if (!w.end) w.end = -1; this.wtmp.push({ u: 'reboot', tty: 'system boot', ip: '0.0.0.0', host: '5.14.0-427.13.1.el9_4.x86_64', t: Date.now(), end: 0 }); this.wtmp.push({ u: 'root', tty: 'tty1', ip: '0.0.0.0', host: '', t: Date.now() + 1000, end: 0 }) };
const long = t => { const d = new Date(t); return `${D3[d.getDay()]} ${M3[d.getMonth()]} ${String(d.getDate()).padStart(2)} ${hm(t)}:${two(d.getSeconds())} ${d.getFullYear()}` };
const D3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], M3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], two = n => String(n).padStart(2, '0'), hm = t => { const d = new Date(t); return `${two(d.getHours())}:${two(d.getMinutes())}` }, day = t => { const d = new Date(t); return `${D3[d.getDay()]} ${M3[d.getMonth()]} ${String(d.getDate()).padStart(2)} ${hm(t)}` };
CMD.last = function (a, io) { const { o, a: f } = go('last', a, 'in:wFx', {}); let L = [...(this.wtmp || [])].reverse(); const N = o.n ?? (a.find(x => /^-\d+$/.test(x)) || '').slice(1); L = L.filter(w => !f.filter(x => !/^-?\d+$/.test(x)).length || f.includes(w.u) || f.includes(w.tty)); if (N) L = L.slice(0, +N);
  for (const w of L) { const h = w.u === 'reboot' ? w.host : o.i ? w.ip : w.tty === 'tty1' ? '' : (/^127\./.test(w.ip) ? 'localhost' : w.ip), end = w.end === 0 ? (w.u === 'reboot' ? '   still running' : '   still logged in') : w.end === -1 ? ' - crash' : ` - ${hm(w.end)}  (${two(Math.floor((w.end - w.t) / 3600e3))}:${two(Math.floor((w.end - w.t) / 60e3) % 60)})`; io.p(`${pad(w.u, 8)} ${pad(w.tty, 12)} ${pad((h || (o.i ? '0.0.0.0' : '')).slice(0, 16), 16)} ${day(w.t)}${end}`) }
  const b = (this.wtmp || [])[0]; io.p(`\nwtmp begins ${long(b ? b.t : Date.now())}`) };
// ---- ss: listening sockets and open connections
CMD.ss = function (a, io) { const F = a.filter(x => /^-/.test(x)).join('').replace(/-/g, ''), has = c => F.includes(c), tcp = has('t') || !has('u'), udp = has('u'), lis = has('l'), all = has('a'), num = has('n'), pr = has('p') && this.user === 'root', R = [], PN = { 22: 'ssh', 80: 'http', 443: 'https', 2049: 'nfs', 323: '323', 8080: 'webcache' }, pt = p => num ? String(p) : PN[p] || String(p), proc = (n, pid, fd) => pr ? `users:(("${n}",pid=${pid},fd=${fd}))` : '';
  const pids = this.procs?.() || [], pidOf = n => pids.find(p => p.cmd === n || p.cmd?.startsWith?.(n) || p.comm === n)?.pid || 812;
  if (tcp && (lis || all)) for (const [p, n] of this.listens()) for (const ad of ['0.0.0.0', '[::]']) R.push(['tcp', 'LISTEN', '0', '128', `${ad}:${pt(p)}`, `${ad}:*`, proc(n, pidOf(n), ad === '0.0.0.0' ? 3 : 4)]);
  if (udp && (lis || all) && this.units.chronyd?.active) for (const ad of ['127.0.0.1', '[::1]']) R.push(['udp', 'UNCONN', '0', '0', `${ad}:${pt(323)}`, num ? (ad[0] === '[' ? '[::]:*' : '0.0.0.0:*') : '*:*', proc('chronyd', pidOf('chronyd'), 5)]);
  if (tcp && !lis) for (const w of (this.wtmp || []).filter(x => !x.end && /^pts/.test(x.tty))) { const sp = 1600 + (w.cport % 300); R.push(['tcp', 'ESTAB', '0', '0', `${w.ip}:${pt(22)}`, `${w.ip}:${w.cport}`, proc('sshd', sp, 4)]); R.push(['tcp', 'ESTAB', '0', '0', `${w.ip}:${w.cport}`, `${w.ip}:${pt(22)}`, proc('ssh', sp + 3, 3)]) }
  const net = tcp && udp, H = [...(net ? ['Netid'] : []), 'State', 'Recv-Q', 'Send-Q', 'Local Address:Port', 'Peer Address:Port', 'Process'], T = R.map(r => net ? r : r.slice(1)), W = H.map((h, i) => Math.max(h.length, ...T.map(r => r[i].length))), off = net ? 1 : 0;
  for (const r of [H, ...T]) io.p(r.map((x, i) => i === off + 3 || i === off + 4 ? lpad(x, W[i]) : pad(x, W[i])).join(' ').trimEnd()) };
// ---- sshd -T and -t
CMD.sshd = function (a, io) { if (rootOnly(this, io, 'sshd: no hostkeys available -- exiting.')) return 1; const c = this.sshConf(); if (c.err) { io.e(c.err); return 255 } if (!a.includes('-T')) return 0;
  const L = ['port', 'addressfamily', '-listen', 'usepam', 'logingracetime', 'x11displayoffset', 'maxauthtries', 'maxsessions', 'clientaliveinterval', 'clientalivecountmax', 'permitrootlogin', 'syslogfacility', 'loglevel', 'strictmodes', 'pubkeyauthentication', 'passwordauthentication', 'kbdinteractiveauthentication', 'permitemptypasswords', 'printmotd', 'x11forwarding', 'x11uselocalhost', 'allowtcpforwarding', 'allowagentforwarding', 'gatewayports', 'permittunnel', 'usedns', 'authorizedkeysfile', 'subsystem', 'allowusers', 'allowgroups', 'denyusers', 'denygroups'];
  const V = { ...c, usepam: c.usepam, x11displayoffset: '10', x11uselocalhost: c.x11uselocalhost || 'yes', gatewayports: c.gatewayports, subsystem: (c.subsystem || 'sftp /usr/libexec/openssh/sftp-server').replace(/\s+/g, ' ') };
  for (const k of L) { if (k === '-listen') { io.p(`listenaddress [::]:${c.port}\nlistenaddress 0.0.0.0:${c.port}`); continue } const v = V[k]; if (v === undefined) continue; if (Array.isArray(v)) { for (const x of v) io.p(`${k} ${x}`); continue } io.p(`${k} ${k === 'syslogfacility' ? String(v).toUpperCase() : v}`) } };
// reload sends a hang-up signal: sshd starts itself again with the new settings. With a broken file it stops, but open sessions stay.
P.reloadSshd = function () { const u = this.units.sshd, c = this.sshConf(); this.jl('sshd', 'Received SIGHUP; restarting.'); if (c.err) { for (const l of c.err.split('\n')) this.jl('sshd', l); u.active = false; u.failed = true; this.jl('systemd', 'sshd.service: Main process exited, code=exited, status=255/EXCEPTION'); this.jl('systemd', 'sshd.service: Failed with result \'exit-code\'.'); return } u.conf = c; this.jl('sshd', `Server listening on 0.0.0.0 port ${c.port}.`); this.jl('sshd', `Server listening on :: port ${c.port}.`) };
const su = P.startUnit; P.startUnit = function (n) { const was = this.units[n]?.active, e = su.call(this, n); if (n === 'sshd' && !was && this.units.sshd?.active) { const p = this.units.sshd.conf?.port || 22; this.jl('sshd', `Server listening on 0.0.0.0 port ${p}.`); this.jl('sshd', `Server listening on :: port ${p}.`) } return e };
// passwd keeps the password, so a wrong one fails over SSH. -d empties it; --stdin reads it from a pipe, as on RHEL.
const pw0 = CMD.passwd; CMD.passwd = function (a, io) { const n = a.find(x => x[0] !== '-') || this.user, set = v => { (this.pw ??= {})[n] = v };
  if (!this.users().some(u => u.n === n)) return pw0.call(this, a, io); if (n !== this.user && this.user !== 'root') { io.e('passwd: Only root can specify a user name.'); return 1 }
  if (a.includes('-d') || a.includes('--delete')) { if (rootOnly(this, io, 'passwd: Only root can do that.')) return 1; set(''); io.p(`Removing password for user ${n}.\npasswd: Success`); return 0 }
  if (a.includes('--stdin')) { if (rootOnly(this, io, 'passwd: Only root can do that.')) return 1; const v = (io.in || '').split('\n')[0]; io.p(`Changing password for user ${n}.`); if (!v) { io.e('passwd: Authentication token manipulation error'); return 1 } set(v); io.p('passwd: all authentication tokens updated successfully.'); return 0 }
  if (a.some(x => /^-[lu]$|^-[xnwie]$/.test(x))) return pw0.call(this, a, io);
  io.p(`Changing password for user ${n}.`); return this.ask('New password: ', (x, o) => this.ask('Retype new password: ', (y, q) => { if (x !== y) { q.e('Sorry, passwords do not match.'); return 1 } set(x); q.p('passwd: all authentication tokens updated successfully.') }, true), true) };
CMD.chpasswd = function (a, io) { if (rootOnly(this, io, 'chpasswd: Permission denied.')) return 1; for (const l of (io.in || '').split('\n').filter(Boolean)) { const [u, ...p] = l.split(':'); if (!this.users().some(x => x.n === u)) { io.e(`chpasswd: (user ${u}) pam_chauthtok() failed, error:\nAuthentication token manipulation error\nchpasswd: (line 1, user ${u}) password not changed`); return 1 } (this.pw ??= {})[u] = p.join(':') } return 0 };
// For drills marked by their result: who you are and where also count.
const sk = P.stateKey; P.stateKey = function () { const j = JSON.parse(sk.call(this)); j.who = [this.user, this.stack.length]; return JSON.stringify(j) };
}
