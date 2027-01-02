// A small simulated RHEL 9 server: files, mounts, packages, services, firewall, SELinux, NFS, autofs, and a shell.
// Nothing here checks "expected" commands. Commands change the state, and labs look at the state.
const ESC = '\x1b[', col = (n, s) => ESC + n + 'm' + s + ESC + '0m', stripAnsi = s => s.replace(/\x1b\[[\d;]*m/g, '');
const pad = (s, n) => String(s).padEnd(n), lpad = (s, n) => String(s).padStart(n);
const D = (m = 0o755) => ({ k: 'd', m }), mkfs = o => { const f = new Map([['/', mkNode('d')]]); for (const p in o) { const c = p.split('/').filter(Boolean); let q = ''; c.forEach((x, i) => { q += '/' + x; if (i < c.length - 1) { if (!f.has(q)) f.set(q, mkNode('d')) } else f.set(q, o[p] === null ? mkNode('d') : typeof o[p] === 'object' ? { ...mkNode(o[p].k || 'f'), ...o[p] } : { ...mkNode('f'), c: o[p] }) }) } return f };
function mkNode(k) { return { k, m: k === 'd' ? 0o755 : k === 'l' ? 0o777 : 0o644, u: 'root', g: 'root', c: '', z: '', t: 0 } }
const ISO = () => mkfs({ '/BaseOS/Packages': null, '/BaseOS/repodata/repomd.xml': '<repomd/>\n', '/AppStream/Packages': null, '/AppStream/repodata/repomd.xml': '<repomd/>\n', '/EFI/BOOT': null, '/images/install.img': '', '/isolinux': null, '/media.repo': '[InstallMedia]\nname=Red Hat Enterprise Linux 9.4.0\nmediaid=None\nmetadata_expire=-1\ngpgcheck=0\ncost=500\n', '/RPM-GPG-KEY-redhat-release': 'KEY\n', '/extra_files.json': '{}\n' });
// Packages: r repository, d dependencies, f files it brings, s services, x description
const PKG = {
  httpd: { v: '2.4.62-1.el9', r: 'AppStream', d: ['httpd-tools', 'mailcap'], s: ['httpd'], f: { '/etc/httpd/conf/httpd.conf': 'ServerRoot "/etc/httpd"\nListen 80\nInclude conf.modules.d/*.conf\nUser apache\nGroup apache\nServerAdmin root@localhost\n<Directory />\n    AllowOverride none\n    Require all denied\n</Directory>\nDocumentRoot "/var/www/html"\n<Directory "/var/www/html">\n    Require all granted\n</Directory>\nIncludeOptional conf.d/*.conf\n', '/etc/httpd/conf.d': null, '/var/www/html': null, '/var/log/httpd': null, '/usr/sbin/httpd': { m: 0o755 } }, x: 'Apache HTTP Server' },
  'httpd-tools': { v: '2.4.62-1.el9', r: 'AppStream', x: 'Tools for use with the Apache HTTP Server' }, mailcap: { v: '2.1.49-5.el9', r: 'BaseOS', a: 'noarch', x: 'Helper application and MIME type associations' },
  'nfs-utils': { v: '2.5.4-26.el9', r: 'BaseOS', d: ['rpcbind', 'gssproxy'], s: ['nfs-server'], f: { '/etc/nfs.conf': '[general]\n', '/usr/sbin/exportfs': { m: 0o755 }, '/usr/sbin/mount.nfs': { m: 0o755 } }, x: 'NFS utilities and supporting clients and daemons for the kernel NFS server' },
  rpcbind: { v: '1.2.6-7.el9', r: 'BaseOS', s: ['rpcbind'], x: 'Universal Addresses to RPC Program Number Mapper' }, gssproxy: { v: '0.8.4-6.el9', r: 'BaseOS', x: 'GSSAPI Proxy' },
  autofs: { v: '5.1.7-58.el9', r: 'BaseOS', s: ['autofs'], f: { '/etc/auto.master': '#\n# Sample auto.master file\n# This is a \'master\' automounter map and it has the following format:\n# mount-point [map-type[,format]:]map [options]\n#\n/misc\t/etc/auto.misc\n/net\t-hosts\n+dir:/etc/auto.master.d\n+auto.master\n', '/etc/auto.misc': '#\n# This is an automounter map and it has the following format\n# key [ -mount-options-separated-by-comma ] location\n#\ncd\t\t-fstype=iso9660,ro,nosuid,nodev\t:/dev/cdrom\n', '/etc/auto.master.d': null, '/etc/autofs.conf': '[ autofs ]\ntimeout = 300\n' }, x: 'A tool for automatically mounting and unmounting filesystems' },
  tmux: { v: '3.2a-5.el9', r: 'BaseOS', x: 'A terminal multiplexer' }, tree: { v: '1.8.0-10.el9', r: 'BaseOS', x: 'File system tree viewer' }, 'vim-enhanced': { v: '8.2.2637-21.el9', r: 'AppStream', x: 'A version of the VIM editor which includes recent enhancements' },
  'policycoreutils-python-utils': { v: '3.6-2.1.el9', r: 'AppStream', a: 'noarch', f: { '/usr/sbin/semanage': { m: 0o755 } }, x: 'SELinux policy core python utilities' }, 'bash-completion': { v: '2.11-5.el9', r: 'BaseOS', a: 'noarch', x: 'Programmable completion for Bash' }, 'bind-utils': { v: '9.16.23-18.el9', r: 'AppStream', x: 'Utilities for querying DNS name servers' },
  bash: { v: '5.1.8-9.el9', r: 'BaseOS', x: 'The GNU Bourne Again shell' }, chrony: { v: '4.5-1.el9', r: 'BaseOS', s: ['chronyd'], x: 'An NTP client/server' }, firewalld: { v: '1.3.4-1.el9', r: 'BaseOS', s: ['firewalld'], x: 'A firewall daemon with D-Bus interface' }, 'openssh-server': { v: '8.7p1-38.el9', r: 'BaseOS', s: ['sshd'], f: { '/etc/ssh/sshd_config': { m: 0o600, c: 'Include /etc/ssh/sshd_config.d/*.conf\n#Port 22\n#PermitRootLogin prohibit-password\nAuthorizedKeysFile .ssh/authorized_keys\nSubsystem sftp /usr/libexec/openssh/sftp-server\n' }, '/etc/ssh/sshd_config.d': null }, x: 'An open source SSH server daemon' }, cronie: { v: '1.5.7-11.el9', r: 'BaseOS', s: ['crond'], x: 'Cron daemon for executing programs at set times' }, rsyslog: { v: '8.2310.0-4.el9', r: 'AppStream', s: ['rsyslog'], x: 'Enhanced system logging and kernel message trapping daemon' }, NetworkManager: { v: '1.46.0-1.el9', r: 'BaseOS', s: ['NetworkManager'], x: 'Network connection manager and user applications' },
};
const BASEPK = ['bash', 'chrony', 'firewalld', 'openssh-server', 'cronie', 'rsyslog', 'NetworkManager', 'policycoreutils-python-utils', 'vim-enhanced', 'bash-completion'];
const UNIT = { httpd: 'The Apache HTTP Server', 'nfs-server': 'NFS server and services', rpcbind: 'RPC Bind', autofs: 'Automounts filesystems on demand', chronyd: 'NTP client/server', firewalld: 'firewalld - dynamic firewall daemon', sshd: 'OpenSSH server daemon', crond: 'Command Scheduler', rsyslog: 'System Logging Service', NetworkManager: 'Network Manager' };
const FWSVC = ['cockpit', 'dhcpv6-client', 'dns', 'ftp', 'http', 'https', 'mountd', 'mysql', 'nfs', 'nfs3', 'ntp', 'postgresql', 'rpc-bind', 'samba', 'smtp', 'ssh', 'tftp'];
const LABELS = [[/^\/etc(\/|$)/, 'etc_t'], [/^\/root(\/|$)/, 'admin_home_t'], [/^\/home$/, 'home_root_t'], [/^\/home\/[^/]+$/, 'user_home_dir_t'], [/^\/home\//, 'user_home_t'], [/^\/var\/www(\/|$)/, 'httpd_sys_content_t'], [/^\/var\/log(\/|$)/, 'var_log_t'], [/^\/(var|srv)(\/|$)/, 'var_t'], [/^\/mnt(\/|$)/, 'mnt_t'], [/^\/tmp(\/|$)/, 'tmp_t'], [/^\/usr(\/|$)/, 'usr_t'], [/^\/$/, 'root_t'], [/./, 'default_t']];
const BOOLS = ['httpd_can_network_connect', 'httpd_can_network_connect_db', 'httpd_enable_homedirs', 'httpd_use_nfs', 'nfs_export_all_ro:on', 'nfs_export_all_rw:on', 'nfsd_anon_write', 'samba_enable_home_dirs', 'use_nfs_home_dirs', 'use_samba_home_dirs'];
const MOPTS = /^(defaults|rw|ro|auto|noauto|exec|noexec|suid|nosuid|dev|nodev|user|nouser|users|async|sync|atime|noatime|relatime|nodiratime|loop|_netdev|nofail|remount|hard|soft|intr|bg|fg|tcp|udp|nouuid|discard|seclabel|x-systemd\.\S+|(nfs)?vers=[\d.]+|timeo=\d+|retrans=\d+|[rw]size=\d+|sec=\w+|proto=\w+|context=\S+|uid=\d+|gid=\d+|umask=\d+|mode=\d+|comment=\S*)$/;
const enoent = 'No such file or directory';

class Sim {
  constructor(lab) {
    this.lab = lab; this.host = lab.host || 'client1'; this.log = []; this.hist = []; this.cols = 46; this.pending = null; this.editor = null; this.journal = [];
    this.root = mkfs({
      '/boot/grub2': null, '/dev': null, '/etc/fstab': '\n#\n# /etc/fstab\n# Created by anaconda\n#\n/dev/mapper/rhel-root   /       xfs     defaults        0 0\nUUID=5c1e7a2d-boot      /boot   xfs     defaults        0 0\n/dev/mapper/rhel-swap   none    swap    defaults        0 0\n',
      '/etc/hosts': '127.0.0.1   localhost localhost.localdomain localhost4 localhost4.localdomain4\n::1         localhost localhost.localdomain localhost6 localhost6.localdomain6\n', '/etc/hostname': this.host + '\n', '/etc/resolv.conf': '# Generated by NetworkManager\nnameserver 192.168.100.10\n', '/etc/exports': '', '/etc/redhat-release': 'Red Hat Enterprise Linux release 9.4 (Plow)\n', '/etc/os-release': 'NAME="Red Hat Enterprise Linux"\nVERSION="9.4 (Plow)"\nID="rhel"\nVERSION_ID="9.4"\nPRETTY_NAME="Red Hat Enterprise Linux 9.4 (Plow)"\n',
      '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\nbin:x:1:1:bin:/bin:/sbin/nologin\ndaemon:x:2:2:daemon:/sbin:/sbin/nologin\nnobody:x:65534:65534:Kernel Overflow User:/:/sbin/nologin\nsshd:x:74:74:Privilege-separated SSH:/usr/share/empty.sshd:/sbin/nologin\nstudent:x:1000:1000::/home/student:/bin/bash\n', '/etc/group': 'root:x:0:\nbin:x:1:\ndaemon:x:2:\nwheel:x:10:student\nnobody:x:65534:\nsshd:x:74:\nstudent:x:1000:\n', '/etc/shadow': { m: 0, c: 'root:$6$x:20000:0:99999:7:::\nstudent:$6$y:20000:0:99999:7:::\n' },
      '/etc/selinux/config': '# This file controls the state of SELinux on the system.\nSELINUX=enforcing\nSELINUXTYPE=targeted\n', '/etc/dnf/dnf.conf': '[main]\ngpgcheck=1\ninstallonly_limit=3\nclean_requirements_on_remove=True\nbest=True\nskip_if_unavailable=False\n', '/etc/yum.repos.d': null, '/etc/pki/rpm-gpg/RPM-GPG-KEY-redhat-release': 'KEY redhat\n', '/etc/systemd/system': null, '/home/student': null, '/media': null, '/mnt': null, '/opt': null, '/proc': null, '/root/anaconda-ks.cfg': { m: 0o600, c: '# Generated by Anaconda\ntext\nreboot\n' }, '/run': null, '/srv': null, '/sys': null, '/tmp': null, '/usr/bin': null, '/usr/sbin': null, '/usr/local/bin': null, '/var/log/messages': { m: 0o600, c: '' }, '/var/log/secure': { m: 0o600, c: '' }, '/var/tmp': null, '/bin': { k: 'l', c: 'usr/bin' }, '/sbin': { k: 'l', c: 'usr/sbin' },
    });
    this.boot = mkfs({ '/vmlinuz-5.14.0-427.el9.x86_64': '', '/grub2/grub.cfg': '' });
    this.root.get('/root').m = 0o550; this.root.get('/tmp').m = 0o1777; for (const p of ['/home/student']) Object.assign(this.root.get(p), { u: 'student', g: 'student', m: 0o700 });
    this.dev = {};
    this.pkgs = new Set(); this.units = {}; this.keys = new Set(['redhat']); this.fw = { run: null, perm: { services: ['cockpit', 'dhcpv6-client', 'ssh'], ports: [] } }; this.ctx = []; this.ports = [];
    this.bool = {}; this.boolp = {}; for (const b of BOOLS) { const [n, v] = b.split(':'); this.bool[n] = this.boolp[n] = v === 'on' }
    this.net = { hosts: { files01: '192.168.100.20', 'repo.example.com': '192.168.100.30', 'repo.lab.local': '192.168.100.31' }, http: { 'http://repo.lab.local/BaseOS': 'BaseOS', 'http://repo.lab.local/AppStream': 'AppStream' }, files: {}, nfs: {} };
    this.exports = []; this.autofs = null; this.mounts = [];
    BASEPK.forEach(p => this.addPkg(p)); for (const u of ['chronyd', 'firewalld', 'sshd', 'crond', 'rsyslog', 'NetworkManager', 'tuned']) if (this.units[u]) this.units[u].enabled = true;
    lab.setup?.(this); for (const [p, n] of this.root) { if (!n.z) n.z = this.defLabel(p); n.t ||= Date.now() - 864e5 * 3 }
    this.bootUp(); lab.after?.(this);
  }
  // ---- boot
  bootUp() {
    this.user = 'root'; this.cwd = '/root'; this.stack = []; this.code = 0; this.env = { HOME: '/root', USER: 'root', SHELL: '/bin/bash', PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin' }; this.up = Date.now(); this.journal = []; this.emergency = null; this.autofs = null; this.exports = []; this.syncDisks();
    this.mounts = [{ src: '/dev/mapper/rhel-root', dir: '/', type: 'xfs', opts: ['rw', 'relatime'], fs: this.root }]; this.host = (this.read('/etc/hostname') || 'localhost').trim();
    for (const u of Object.values(this.units)) { u.active = false; u.failed = false } this.loadUnits?.(); this.nmBoot?.();
    this.bool = { ...this.boolp }; const sl = (this.read('/etc/selinux/config') || '').match(/^SELINUX=(\w+)/m); this.se = sl ? { enforcing: 'Enforcing', permissive: 'Permissive', disabled: 'Disabled' }[sl[1]] || 'Enforcing' : 'Enforcing';
    const fails = [], net = [];
    for (const e of this.fstab()) { if (e.bad || e.type === 'swap' || e.dir === '/' || e.opts.includes('noauto')) continue; if (/^nfs/.test(e.type) || e.opts.includes('_netdev')) { net.push(e); continue } if (!this.look(e.dir).node) this.mkdirp(e.dir); const r = this.mount(e.src, e.dir, e.type, e.opts); if (r && !e.opts.includes('nofail')) fails.push([e, r]) }
    this.fstabSeen = this.read('/etc/fstab');
    if (fails.length) { this.emergency = fails; for (const [e, r] of fails) this.jl('mount', r), this.jl('systemd', `Failed to mount ${e.dir}.`); this.jl('systemd', 'Dependency failed for Local File Systems.'); return }
    this.fw.run = null; for (const n in this.units) if (this.units[n].enabled && !this.units[n].masked) this.startUnit(n);
    for (const e of net) { if (!this.look(e.dir).node) this.mkdirp(e.dir); const r = this.mount(e.src, e.dir, e.type, e.opts); if (r) this.jl('mount', r), this.jl('systemd', `Failed to mount ${e.dir}.`) }
  }
  jl(who, msg) { this.journal.push({ t: Date.now(), who, msg }) }
  // ---- files
  norm(p, base = this.cwd) { if (p[0] !== '/') p = base + '/' + p; const r = []; for (const c of p.split('/')) { if (!c || c === '.') continue; if (c === '..') r.pop(); else r.push(c) } return '/' + r.join('/') }
  at(abs) { let b = null; for (const m of this.mounts) if (m.dir === '/' || abs === m.dir || abs.startsWith(m.dir + '/')) if (!b || m.dir.length >= b.dir.length) b = m; return { m: b, rel: b.dir === '/' ? abs : abs.slice(b.dir.length) || '/' } }
  raw(abs) { const { m, rel } = this.at(abs); return { m, rel, abs, node: m.fs.get(rel) } }
  look(p, follow = true, depth = 0) {
    const abs = this.norm(p), c = abs.split('/').filter(Boolean); let cur = '';
    if (!c.length) return this.raw('/');
    for (let i = 0; i < c.length; i++) {
      const next = cur + '/' + c[i]; this.trigger(next); const r = this.raw(next);
      if (!r.node) return { ...r, abs, node: undefined, parent: i === c.length - 1 ? this.raw(cur || '/') : null };
      if (r.node.k === 'l' && (follow || i < c.length - 1) && depth < 9) return this.look(this.norm(r.node.c, cur || '/') + '/' + c.slice(i + 1).join('/'), follow, depth + 1);
      if (r.node.k === 'f' && i < c.length - 1) return { ...r, abs, node: undefined, parent: null, notdir: true };
      cur = next;
    }
    const r = this.raw(cur); return { ...r, parent: this.raw(cur.replace(/\/[^/]*$/, '') || '/') };
  }
  read(p) { const n = this.look(p).node; return n && n.k === 'f' ? n.c : null }
  kids(abs) { const { m, rel } = this.at(abs), pre = rel === '/' ? '/' : rel + '/', r = []; for (const k of m.fs.keys()) if (k !== '/' && k.startsWith(pre) && !k.slice(pre.length).includes('/')) r.push(k.slice(pre.length)); return r.sort((a, b) => a.replace(/^\./, '').localeCompare(b.replace(/^\./, ''))) }
  can(n, bit) { if (this.user === 'root') return true; const g = this.groupsOf(this.user), s = n.u === this.user ? 6 : g.includes(n.g) ? 3 : 0; return !!((n.m >> s) & bit) }
  // Each of these returns an error text, or undefined.
  create(p, node) { const l = this.look(p); if (l.node) return 'File exists'; if (!l.parent?.node) return l.notdir ? 'Not a directory' : enoent; if (l.m.opts.includes('ro')) return 'Read-only file system'; if (l.m.type === 'autofs') return 'Permission denied'; if (!this.can(l.parent.node, 2)) return 'Permission denied'; if (this.noRoom?.(l.m, node.c?.length || 0)) return 'No space left on device'; const pn = l.parent.node; const n = { ...mkNode(node.k), ...node, u: node.u || this.user, g: node.g || (pn.m & 0o2000 ? pn.g : this.user), t: Date.now(), z: pn.z && !/_t$/.test(node.z || '') ? pn.z : node.z || 'unlabeled_t' }; if (n.k === 'd' && pn.m & 0o2000) n.m |= 0o2000; l.m.fs.set(l.rel, n) }
  mkdirp(p) { let c = ''; for (const x of this.norm(p).split('/').filter(Boolean)) { c += '/' + x; if (!this.look(c).node) { const e = this.create(c, { k: 'd' }); if (e) return e } } }
  write(p, text, append) { const l = this.look(p); if (!l.node) return this.create(p, { k: 'f', c: text }); if (l.node.k === 'd') return 'Is a directory'; if (l.m.opts.includes('ro')) return 'Read-only file system'; if (!this.can(l.node, 2)) return 'Permission denied'; if (this.noRoom?.(l.m, text.length) && text) return 'No space left on device'; if (!append) delete l.node.sz; l.node.c = append ? l.node.c + text : text; l.node.t = Date.now() }
  del(abs) { const { m, rel } = this.at(abs); for (const k of [...m.fs.keys()]) if (k === rel || k.startsWith(rel + '/')) m.fs.delete(k) }
  defLabel(p) { for (const c of [...this.ctx].reverse()) { try { if (new RegExp('^(?:' + c.re + ')$').test(p)) return c.t } catch { } } return LABELS.find(l => l[0].test(p))[1] }
  // ---- users
  users() { return (this.root.get('/etc/passwd')?.c || '').split('\n').filter(Boolean).map(l => { const f = l.split(':'); return { n: f[0], uid: +f[2], gid: +f[3], c: f[4], home: f[5], sh: f[6] } }) }
  groups() { return (this.root.get('/etc/group')?.c || '').split('\n').filter(Boolean).map(l => { const f = l.split(':'); return { n: f[0], gid: +f[2], m: (f[3] || '').split(',').filter(Boolean) } }) }
  setGroups(g) { this.root.get('/etc/group').c = g.map(x => `${x.n}:x:${x.gid}:${x.m.join(',')}`).join('\n') + '\n' }
  setUsers(u) { this.root.get('/etc/passwd').c = u.map(x => `${x.n}:x:${x.uid}:${x.gid}:${x.c || ''}:${x.home}:${x.sh}`).join('\n') + '\n' }
  groupsOf(u) { const x = this.users().find(y => y.n === u), g = this.groups(); return [g.find(y => y.gid === x?.gid)?.n, ...g.filter(y => y.m.includes(u)).map(y => y.n)].filter(Boolean) }
  // ---- mounts
  fstab() { return (this.read('/etc/fstab') || '').split('\n').map((l, i) => { const f = l.trim().split(/\s+/); if (!l.trim() || l.trim()[0] === '#') return null; return f.length < 3 || f.length > 6 || (f[4] && !/^\d+$/.test(f[4])) || (f[5] && !/^\d+$/.test(f[5])) ? { bad: true, line: i + 1 } : { src: f[0], dir: f[1], type: f[2], opts: (f[3] || 'defaults').split(','), line: i + 1 } }).filter(Boolean) }
  findDev(src) { const t = src.match(/^(UUID|LABEL)="?([^"]+)"?$/); if (t) return Object.entries(this.dev).find(([, d]) => d[t[1].toLowerCase()] === t[2]); if (this.dev[src]) return [src, this.dev[src]]; const p = /^\/dev\//.test(src) && this.look(src).abs; return p && this.dev[p] ? [p, this.dev[p]] : null }
  mount(src, dir, type, opts = [], auto) {
    dir = this.norm(dir); const d = this.look(dir), w = `mount: ${dir}: `, o = opts.flatMap(x => x.split(',')).filter(Boolean), ro = o.includes('ro'); let fs, ty = type, s = src, warn;
    if (!auto && !d.node) return w + 'mount point does not exist.'; if (!auto && d.node.k !== 'd') return w + 'mount point is not a directory.';
    const bad = o.find(x => !MOPTS.test(x)), nfs = src.match(/^([\w.-]+):(\/.*)$/), generic = x => w + `wrong fs type, bad option, bad superblock on ${x}, missing codepage or helper program, or other error.`;
    if (nfs || /^nfs/.test(type || '')) {
      if (type && !/^(nfs4?|auto)$/.test(type)) return this.look(src).node ? generic(src) : w + `special device ${src} does not exist.`;
      if (!this.pkgs.has('nfs-utils')) return w + 'bad option; for several filesystems (e.g. nfs, cifs) you might need a /sbin/mount.<type> helper program.';
      if (!nfs) return `mount.nfs: remote share not in 'host:dir' format`; if (bad) return 'mount.nfs: an incorrect mount option was specified';
      const srv = this.net.nfs[nfs[1]]; if (!this.resolve(nfs[1])) return `mount.nfs: Failed to resolve server ${nfs[1]}: Name or service not known`; if (this.reach?.(this.resolve(nfs[1]))) return 'mount.nfs: ' + NOROUTE[this.reach(this.resolve(nfs[1]))]; if (!srv) return 'mount.nfs: Connection refused';
      const p = nfs[2].replace(/(.)\/+$/, '$1'), ex = Object.keys(srv).filter(e => p === e || p.startsWith(e + '/')).sort((a, b) => b.length - a.length)[0]; if (!ex) return `mount.nfs: access denied by server while mounting ${src}`;
      const sub = p.slice(ex.length); if (sub && srv[ex].fs.get(sub)?.k !== 'd') return `mount.nfs: mounting ${src} failed, reason given by server: ${enoent}`;
      fs = sub ? subFs(srv[ex].fs, sub) : srv[ex].fs; ty = 'nfs4'; s = nfs[1] + ':' + p; if (srv[ex].ro && !ro) o.push('ro');
    } else {
      const dv = this.findDev(src), f = !dv && this.look(src);
      if (!dv && /^(UUID|LABEL)=/.test(src)) return w + `can't find ${src}.`; if (!dv && !f.node) return w + `special device ${src} does not exist.`;
      if (bad) return generic(dv ? src : '/dev/loop0');
      if (dv) { if (dv[1].pv) return w + `unknown filesystem type 'LVM2_member'.`; if (type && type !== 'auto' && type !== dv[1].type) return generic(dv[0]); fs = dv[1].fs; ty = dv[1].type; s = dv[0]; if (!fs) return generic(dv[0]) }
      else { if (f.node.iso === undefined) return f.node.k === 'd' ? w + `${src} is not a block device.` : generic('/dev/loop0'); if (type && !/^(iso9660|auto)$/.test(type)) return generic('/dev/loop0'); fs = f.node.iso; ty = 'iso9660'; s = f.abs; if (!ro) { warn = w + 'WARNING: source write-protected, mounted read-only.'; o.push('ro') } }
    }
    if (this.mounts.some(m => m.dir === dir && m.src === s)) return w + `${s} already mounted on ${dir}.`;
    this.mounts.push({ src: s, dir, type: ty, opts: [o.includes('ro') ? 'ro' : 'rw', 'relatime', ...o.filter(x => /^(no(suid|exec|dev)|sync)$/.test(x))], fs }); if (warn) this.warn = warn;
  }
  umount(dir, lazy) { const i = this.mounts.findLastIndex(m => m.dir === dir); if (i < 1) return 'not mounted.'; if (!lazy && (this.cwd === dir || this.cwd.startsWith(dir + '/') || this.mounts.some((m, j) => j > i && m.dir.startsWith(dir + '/')))) return 'target is busy.'; this.mounts.splice(i, 1) }
  resolve(h) { if (/^\d+(\.\d+){3}$/.test(h)) return h; if (h === this.host || h === 'localhost') return '127.0.0.1'; for (const l of (this.read('/etc/hosts') || '').split('\n')) { const f = l.replace(/#.*/, '').trim().split(/\s+/); if (f.slice(1).includes(h)) return f[0] } return this.net.hosts[h] || this.net.hosts[h.replace(/\.lab\.local$/, '')] }
  // ---- autofs
  mapLines(p) { const t = this.root.get(p)?.c; return t == null ? null : t.replace(/\\\n/g, ' ').split('\n').map(l => l.replace(/#.*/, '').trim()).filter(Boolean).map(l => l.split(/\s+/)) }
  startAutofs() {
    const ms = this.mapLines('/etc/auto.master') || []; let all = [];
    for (const l of ms) { if (l[0].startsWith('+dir:')) { const d = l[0].slice(5); for (const f of this.kids(d)) if (f.endsWith('.autofs')) all.push(...(this.mapLines(d + '/' + f) || [])) } else if (l[0][0] !== '+') all.push(l) }
    this.autofs = { direct: {}, ind: {} };
    for (const [pt, map] of all) {
      if (!map || map === '-hosts') continue; const f = map.replace(/^(file:)/, '');
      if (pt === '/-') { for (const k of this.mapLines(f) || []) if (k[0][0] === '/') { this.autofs.direct[k[0]] = { e: k, f }; if (!this.look(k[0]).node) this.mkdirp(k[0]) } }
      else if (pt[0] === '/') { const dir = pt.replace(/(.)\/+$/, '$1'); if (!this.root.get(f)) { this.jl('automount', `lookup_read_master: lookup(file): map ${f} missing or not readable`) } if (dir === '/misc') { this.autofs.ind[dir] = f; if (!this.look(dir).node) this.mkdirp(dir) } else { if (!this.look(dir).node) this.mkdirp(dir); this.autofs.ind[dir] = f } this.mounts.push({ src: f, dir, type: 'autofs', opts: ['rw', 'relatime', 'indirect'], fs: mkfs({}) }) }
    }
  }
  stopAutofs() { if (!this.autofs) return; const a = this.autofs; this.mounts = this.mounts.filter(m => !(m.auto || (m.type === 'autofs'))); this.autofs = null }
  trigger(abs) {
    const a = this.autofs; if (!a || this.busy) return; let key, e, dir = abs, ind;
    if (a.direct[abs]) e = a.direct[abs].e; else { const par = abs.replace(/\/[^/]*$/, ''); if (!a.ind[par]) return; key = abs.slice(par.length + 1); const L = this.mapLines(a.ind[par]) || []; e = L.find(l => l[0] === key) || L.find(l => l[0] === '*'); ind = par }
    if (!e || this.mounts.some(m => m.dir === dir && m.auto)) return; const o = e[1]?.[0] === '-' ? e[1].slice(1).split(',') : [], loc = (e[1]?.[0] === '-' ? e.slice(2) : e.slice(1)).join(' ').replace(/&/g, key ?? ''); if (!loc) return;
    const ty = o.find(x => x.startsWith('fstype='))?.slice(7); this.busy = true; let r; const at = ind && this.mounts.find(m => m.dir === ind && m.type === 'autofs');
    if (at) at.fs.set('/' + key, mkNode('d')); r = this.mount(loc.replace(/^:/, ''), dir, ty, o.filter(x => !x.startsWith('fstype=')), true); this.busy = false;
    if (r) { this.jl('automount', r); this.jl('automount', `key "${key ?? dir}" not found in map source(s) or mount failed.`); if (at) at.fs.delete('/' + key) } else this.mounts.at(-1).auto = true;
  }
  // ---- packages
  ini(t) { const r = {}; let s; for (const l of t.split('\n')) { const x = l.trim(); if (!x || /^[#;]/.test(x)) continue; const h = x.match(/^\[(.+)\]$/); if (h) { s = r[h[1].trim()] ??= {}; continue } const m = x.match(/^([^=\s]+)\s*=\s*(.*)$/); if (m && s) s[m[1]] = m[2]; else return { err: x } } return r }
  repos() { const out = [], yes = v => /^(1|true|yes|on)$/i.test(v), g = this.ini(this.read('/etc/dnf/dnf.conf') || '').main || {}; for (const f of this.kids('/etc/yum.repos.d')) { if (!f.endsWith('.repo')) continue; const i = this.ini(this.read('/etc/yum.repos.d/' + f) || ''); if (i.err) { out.bad = { f, l: i.err }; continue } for (const id in i) { const s = i[id]; out.push({ id, file: f, name: s.name, url: (s.baseurl || '').replace(/(.)\/+$/, '$1'), on: yes(s.enabled ?? '1'), gpg: yes(s.gpgcheck ?? g.gpgcheck ?? '0'), gpgx: s.gpgcheck, key: s.gpgkey }) } } return out }
  // Which package set a repository serves, or an error.
  serve(r) { if (!r.url) return { e: `Error: Cannot find a valid baseurl for repo: ${r.id}` }; const f = r.url.match(/^file:\/\/(\/.*)$/); if (f) { if (this.look(f[1] + '/repodata/repomd.xml').node) return { set: f[1].split('/').pop() }; return { c: `Curl error (37): Couldn't read a file:// file for ${r.url}/repodata/repomd.xml [Couldn't open file ${f[1]}/repodata/repomd.xml]` } } if (/^file:/.test(r.url)) return { c: `Curl error (3): URL using bad/illegal format or missing URL for ${r.url}/repodata/repomd.xml` }; const h = r.url.match(/^(https?|ftp):\/\/([^/]+)/); if (!h) return { c: `Curl error (1): Unsupported protocol for ${r.url}/repodata/repomd.xml` }; if (!this.resolve(h[2])) return { c: `Curl error (6): Couldn't resolve host name for ${r.url}/repodata/repomd.xml [Could not resolve host: ${h[2]}]` }; if (this.reach?.(this.resolve(h[2]))) return { c: `Curl error (7): Couldn't connect to server for ${r.url}/repodata/repomd.xml [Failed to connect to ${h[2]} port 80: ${NOROUTE[this.reach(this.resolve(h[2]))]}]` }; return this.net.http[r.url] ? { set: this.net.http[r.url] } : { c: `Status code: 404 for ${r.url}/repodata/repomd.xml (IP: ${this.resolve(h[2])})` } }
  addPkg(p) { this.pkgs.add(p); const k = PKG[p]; for (const u of k.s || []) this.units[u] ??= { enabled: false, active: false }; if (k.f) { const fs = mkfs(k.f); for (const [q, n] of fs) if (!this.root.has(q) && q !== '/') { n.z = this.defLabel(q); n.t = Date.now(); this.root.set(q, n) } } }
  delPkg(p) { this.pkgs.delete(p); for (const u of PKG[p].s || []) { this.stopUnit(u); delete this.units[u] } }
  nevra(p) { return `${p}-${PKG[p].v}.${PKG[p].a || 'x86_64'}` }
  // ---- services
  startUnit(n) {
    const u = this.units[n]; if (u.active) return;
    let e; if (n === 'firewalld') this.fw.run = structuredClone(this.fw.perm); if (n === 'autofs') this.startAutofs(); if (n === 'nfs-server') { if (this.units.rpcbind) this.units.rpcbind.active = true; this.reexport() }
    if (n === 'httpd') { const c = this.httpdConf(); if (c.err) e = c.err }
    u.failed = !!e; u.active = !e; u.since = Date.now(); if (e) { this.jl(n, e); this.jl('systemd', `Failed to start ${UNIT[n]}.`) } else this.jl('systemd', `Started ${UNIT[n]}.`); return e;
  }
  stopUnit(n) { const u = this.units[n]; if (!u?.active) return; u.active = false; if (n === 'firewalld') this.fw.run = null; if (n === 'autofs') this.stopAutofs(); if (n === 'nfs-server') this.exports = []; this.jl('systemd', `Stopped ${UNIT[n]}.`) }
  httpdConf() { const t = [this.read('/etc/httpd/conf/httpd.conf') || '', ...this.kids('/etc/httpd/conf.d').filter(f => f.endsWith('.conf')).map(f => this.read('/etc/httpd/conf.d/' + f) || '')].join('\n'), ls = [...t.matchAll(/^\s*Listen\s+(?:\S+:)?(\d+)/gmi)].map(m => +m[1]), root = [...t.matchAll(/^\s*DocumentRoot\s+"?([^"\s]+)"?/gmi)].map(m => m[1]).pop(), dirs = [...t.matchAll(/<Directory\s+"?([^">]+?)\/?"?>([\s\S]*?)<\/Directory>/gi)].map(m => [m[1], /Require all granted/i.test(m[2])]); const ok = [80, 81, 443, 488, 8008, 8009, 8443, 9000, 8080, ...this.ports.filter(p => p.t === 'http_port_t' && p.proto === 'tcp').map(p => p.port)], bad = this.se === 'Enforcing' && ls.find(p => !ok.includes(p)); return { ls, root, dirs, err: bad ? `(13)Permission denied: AH00072: make_sock: could not bind to address [::]:${bad}` : !ls.length ? 'no listening sockets available, shutting down' : '' } }
  // ---- NFS server
  parseExports() { const r = [], w = []; (this.read('/etc/exports') || '').split('\n').forEach((l, i) => { l = l.replace(/#.*/, '').trim(); if (!l) return; const f = l.match(/"[^"]+"|\S+/g), dir = f[0].replace(/"/g, ''); if (f.length < 2) { w.push(`exportfs: No host name given with ${dir}, suggest *(sync) to avoid warning`); f.push('*') } for (const c of f.slice(1)) { const m = c.match(/^([^()]*)(?:\(([^()]*)\))?$/); if (!m) { w.push(`exportfs: /etc/exports:${i + 1}: syntax error: bad option list`); continue } const opts = (m[2] || '').split(',').filter(Boolean), bad = opts.find(o => !/^(rw|ro|sync|async|(no_)?(root_squash|all_squash|subtree_check|wdelay)|(in)?secure|anon[ug]id=\d+|fsid=\S+|crossmnt|hide|nohide|sec=\S+)$/.test(o)); if (bad) { w.push(`exportfs: /etc/exports:${i + 1}: unknown keyword "${bad}"`); continue } if (!m[1]) w.push(`exportfs: No host name given with ${dir} (${m[2]}), suggest *(${m[2]}) to avoid warning`); else if (m[2] === undefined) w.push(`exportfs: No options for ${dir} ${m[1]}: suggest ${m[1]}(sync) to avoid warning`); r.push({ dir, who: m[1] || '*', opts, rw: opts.includes('rw') }) } }); return { r, w } }
  reexport() { const { r, w } = this.parseExports(); this.exports = r.filter(e => { const n = this.look(e.dir).node; if (!n) { w.push(`exportfs: Failed to stat ${e.dir}: ${enoent}`); return false } return true }); return w }
  // What a client with this address could do with a directory: 'rw', 'ro' or false.
  nfsFor(ip, dir) { if (!this.units['nfs-server']?.active) return false; const n = x => x.split('.').reduce((a, b) => a * 256 + +b, 0), hit = this.exports.filter(e => e.dir.replace(/(.)\/$/, '$1') === dir && (e.who === '*' || e.who === ip || (() => { const m = e.who.match(/^([\d.]+)\/(\d+|[\d.]+)$/); if (!m) return false; const s = /\./.test(m[2]) ? 2 ** 32 - n(m[2]) : 2 ** (32 - +m[2]); return Math.floor(n(m[1]) / s) === Math.floor(n(ip) / s) })())); if (!hit.length) return false; const b = hit.find(e => e.who !== '*') || hit[0]; return b.rw ? 'rw' : 'ro' }
  fwAllows(svc, ports = []) { return !this.fw.run || this.fw.run.services.includes(svc) || ports.some(p => this.fw.run.ports.includes(p)) }
  // ---- shell
  prompt() { if (this.pending) return this.pending.prompt; const u = this.user, h = this.users().find(x => x.n === u)?.home || '/', w = this.cwd === h ? '~' : this.cwd === '/' ? '/' : this.cwd.split('/').pop(); return `[${u}@${this.host.split('.')[0]} ${w}]${u === 'root' ? '#' : '$'} ` }
  save(path, text) { this.log.push({ w: path, c: text }); return this.write(path, text) }
  run(line) {
    this.log.push(line); this.out = []; this.act = null;
    if (this.pending) { const f = this.pending; this.pending = null; const io = this.term(); this.code = f.fn(line, io) ?? 0; if (f.rest && !this.pending) this.list(f.rest, this.code); return this.out }
    if (line.trim()) { let l = line; const last = this.hist.at(-1) || ''; if (/(^|\s)!(!|\$)/.test(l)) { l = l.replace(/!!/g, () => last).replace(/!\$/g, () => last.trim().split(/\s+/).pop() || ''); this.out.push(l + '\n') } this.hist.push(l); line = l }
    let t; try { t = lex(line) } catch (e) { this.out.push('-bash: ' + e.message + '\n'); this.code = 2; return this.out }
    if (t.length) { this.list(t, this.last ?? 0); this.last = this.code } return this.out;
  }
  term() { return { in: null, tty: true, out: s => this.out.push(s), err: s => this.out.push(s), p: s => this.out.push(s + '\n'), e: s => this.out.push(s + '\n') } }
  list(t, code) {
    let i = 0, op = ';'; this.code = code;
    while (i < t.length) {
      let j = i; while (j < t.length && !['&&', '||', ';', '&'].includes(t[j].op)) j++;
      this.bg = t[j]?.op === '&'; const pl = t.slice(i, j), go = op === '&&' ? this.code === 0 : op === '||' ? this.code !== 0 : true; op = t[j]?.op === '&' ? ';' : t[j]?.op; i = j + 1;
      if (go && pl.length) { this.code = this.pipe(pl); if (this.pending) { if (i < t.length) this.pending.rest = [{ op }, ...t.slice(i)].filter((x, k) => k || op !== ';'); if (this.pending.rest && op !== ';') { const r = t.slice(i), o = op; const f = this.pending.fn; this.pending.rest = null; this.pending.fn = (a, io) => { const c = f(a, io) ?? 0; if (!this.pending && (o === '&&' ? c === 0 : c !== 0)) { this.list(r, 0); return this.code } return c } } else if (this.pending.rest) this.pending.rest = t.slice(i); return } if (this.act) return }
    }
  }
  pipe(t) {
    const cs = [[]]; for (const x of t) x.op === '|' ? cs.push([]) : cs.at(-1).push(x); let inp = null, code = 0;
    cs.forEach((c, n) => { const last = n === cs.length - 1; if (!c.length) { this.out.push("-bash: syntax error near unexpected token `|'\n"); code = 2; return } const buf = []; code = this.simple(c, inp, last ? null : buf); inp = last ? null : stripAnsi(buf.join('')) }); return code;
  }
  simple(t, inp, buf) {
    const w = [], red = []; for (let i = 0; i < t.length; i++) { const x = t[i]; if (x.op) { if (x.here !== undefined) { inp = x.q ? x.here : this.hereExp(x.here); continue } const f = t[++i]; if (!f || f.op) { this.out.push("-bash: syntax error near unexpected token `newline'\n"); return 2 } red.push([x.op, this.expand(f.w).join(' ')]) } else w.push(...this.expand(x.w, !w.length)) }
    let o1 = s => buf ? buf.push(s) : this.out.push(s), o2 = s => { (this.errs ??= []).push(s); this.out.push(s) }, tty = !buf;
    const file = (p, app) => { if (p === '/dev/null') return () => { }; const e = this.write(p, app ? '' : '', app); if (e) { this.out.push(`-bash: ${p}: ${e}\n`); return null } return s => this.write(p, stripAnsi(s), true) };
    for (const [op, p] of red) { if (op === '<') { const c = this.read(p); if (c === null) { this.out.push(`-bash: ${p}: ${enoent}\n`); return 1 } inp = c; continue } if (op === '2>&1') { o2 = o1; continue } const f = file(p, op.endsWith('>>')); if (!f) return 1; if (op[0] === '2') o2 = f; else if (op[0] === '&') { o1 = o2 = f; tty = false } else { o1 = f; tty = false } }
    while (w.length && /^[A-Za-z_]\w*=/.test(w[0])) { const [k, ...v] = w.shift().split('='); this.env[k] = v.join('=') }
    if (!w.length) return 0; const io = { in: inp, tty, out: o1, err: o2, p: s => o1(s + '\n'), e: s => o2(s + '\n') }; return this.call(w, io);
  }
  call(w, io) {
    let [n, ...a] = w; if (n === 'yum') n = 'dnf'; const f = Object.hasOwn(CMD, n.replace(/^\/(usr\/)?(local\/)?s?bin\//, '')) && CMD[n.replace(/^\/(usr\/)?(local\/)?s?bin\//, '')];
    const need = { exportfs: 'nfs-utils', showmount: 'nfs-utils', automount: 'autofs', httpd: 'httpd', apachectl: 'httpd', tree: 'tree', stratis: 'stratis-cli', semanage: 'policycoreutils-python-utils', podman: 'podman' }[n];
    if (n[0] !== '/' && !n.includes('/') && (!f || (need && !this.pkgs.has(need)))) { if (/^(for|while|until|if|case|function)$/.test(n)) { io.e('(The simulated shell has no loops or if.)'); return 2 } if (!need && typeof MAN !== 'undefined' && Object.hasOwn(MAN, n)) { io.e(`${n}: this command is not in the simulator yet.`); return 127 } io.e(`bash: ${n}: command not found...`); return 127 }
    if (!f) { const l = this.look(n); if (!l.node) { io.e(`-bash: ${n}: ${enoent}`); return 127 } if (l.node.k === 'd') { io.e(`-bash: ${n}: Is a directory`); return 126 } if (!(l.node.m & 0o111)) { io.e(`-bash: ${n}: Permission denied`); return 126 } for (const x of l.node.c.split('\n')) if (x.trim() && x[0] !== '#') { const t = lex(x); for (const y of [t]) { const s = this.out; this.code = this.pipe(y.filter(z => !['&&', ';', '||', '&'].includes(z.op))) } } return this.code }
    try { return f.call(this, a, io, n) ?? 0 } catch (e) { if (e instanceof Usage) { io.e(e.message); return 2 } throw e }
  }
  expand(raw, cmd) {
    let words = ['']; let i = 0, q = '', any = false; const add = s => { words[words.length - 1] += s };
    const sub = s => { const keep = this.out, b = []; this.out = []; const t = lex(s); const o = this.out; this.pipeCapture(t, b); const e = this.out; this.out = keep; this.out.push(...e); return stripAnsi(b.join('')).replace(/\n+$/, '') };
    while (i < raw.length) {
      const c = raw[i];
      if (q === "'") { if (c === "'") q = ''; else add(c); i++; continue }
      if (c === '\\') { if (q === '"' && !/["\\$`]/.test(raw[i + 1] || '')) add(c); else { add(raw[++i] ?? ''); any = true } i++; continue }
      if (c === '"') { q = q ? '' : '"'; any = true; i++; continue } if (c === "'" && !q) { q = "'"; any = true; i++; continue }
      if (c === '$' || c === '`') {
        let v, m; if (c === '`') { const j = raw.indexOf('`', i + 1); v = sub(raw.slice(i + 1, j)); i = j + 1 }
        else if (raw[i + 1] === '(') { let d = 0, j = i + 1; for (; j < raw.length; j++) { if (raw[j] === '(') d++; if (raw[j] === ')' && !--d) break } v = sub(raw.slice(i + 2, j)); i = j + 1 }
        else if (m = raw.slice(i).match(/^\$(\{(\w+)\}|\w+|\?)/)) { const k = m[2] || m[1]; v = k === '?' ? String(this.code) : this.env[k] ?? ''; i += m[0].length } else { add(c); i++; continue }
        if (q) add(v); else { const p = v.split(/\s+/); p.forEach((x, k) => { if (k) words.push(''); add(x) }) } continue;
      }
      if (!q && c === '~' && !words.at(-1) && (i === 0 || raw[i - 1] === '=') && /^~(\/|$|\w)/.test(raw.slice(i))) { const m = raw.slice(i).match(/^~(\w*)/), h = m[1] ? this.users().find(u => u.n === m[1])?.home : this.env.HOME; if (h) { add(h); i += m[0].length; continue } }
      add(!q && c === '*' ? '\uE001' : !q && c === '?' ? '\uE002' : !q && c === '{' ? '\uE003' : !q && c === '}' ? '\uE004' : !q && c === ',' ? '\uE005' : c); i++;
    }
    const plain = s => s.replace(/[\uE001-\uE005]/g, x => '*?{},'['\uE001\uE002\uE003\uE004\uE005'.indexOf(x)]);
    const br = s => { const m = s.match(/^([^]*?)\uE003([^\uE003\uE004]*(?:\uE005[^\uE003\uE004]*|\.\.[^\uE003\uE004]*))\uE004([^]*)$/); if (!m) return [s]; const r = m[2].match(/^(\d+)\.\.(\d+)$/), l = r ? Array.from({ length: Math.abs(r[2] - r[1]) + 1 }, (_, k) => String(+r[1] + (r[2] > r[1] ? k : -k))) : m[2].includes('\uE005') ? m[2].split('\uE005') : null; return l ? l.flatMap(x => br(m[1] + x + m[3])) : [s] };
    const gl = s => { if (!/[\uE001\uE002]/.test(s)) return [plain(s)]; const parts = s.split('/'); let cur = [s[0] === '/' ? '/' : '']; for (const [k, p] of parts.entries()) { if (!p) continue; if (/[\uE001\uE002]/.test(p)) { const re = new RegExp('^' + p.replace(/[.+^$()|[\]\\]/g, '\\$&').replace(/\uE001/g, '.*').replace(/\uE002/g, '.') + '$'); cur = cur.flatMap(b => { const d = this.look(b || '.'); return d.node?.k === 'd' ? this.kids(d.abs).filter(x => re.test(x) && (x[0] !== '.' || p[0] === '.')).map(x => b + x + (k < parts.length - 1 ? '/' : '')) : [] }) } else cur = cur.map(b => b + plain(p) + (k < parts.length - 1 ? '/' : '')).filter(b => k < parts.length - 1 || this.look(b, false).node) } return cur.length ? cur : [plain(s)] };
    return words.flatMap(br).flatMap(gl).filter((x, k) => x || any);
  }
  // An unquoted heredoc (<<EOF, not <<'EOF') fills in $(...), `...` and $VAR, like bash.
  hereExp(s) {
    const sub = c => { const keep = this.out, b = []; this.out = []; try { this.pipeCapture(lex(c), b) } catch { } const e = this.out; this.out = keep; this.out.push(...e); return stripAnsi(b.join('')).replace(/\n+$/, '') };
    let o = '', i = 0; while (i < s.length) { const c = s[i];
      if (c === '\\' && /[$`\\]/.test(s[i + 1] || '')) { o += s[i + 1]; i += 2; continue }
      if (c === '$' && s[i + 1] === '(' && s[i + 2] !== '(') { let d = 0, j = i + 1; for (; j < s.length; j++) { if (s[j] === '(') d++; if (s[j] === ')' && !--d) break } o += sub(s.slice(i + 2, j)); i = j + 1; continue }
      if (c === '`') { const j = s.indexOf('`', i + 1); if (j > i) { o += sub(s.slice(i + 1, j)); i = j + 1; continue } }
      const m = c === '$' && s.slice(i).match(/^\$(\{(\w+)\}|[A-Za-z_]\w*|\?)/); if (m) { const k = m[2] || m[1]; o += k === '?' ? String(this.code) : this.env[k] ?? ''; i += m[0].length; continue }
      o += c; i++ }
    return o;
  }
  pipeCapture(t, b) { const cs = [[]]; for (const x of t) ['&&', ';'].includes(x.op) ? cs.push([]) : cs.at(-1).push(x); for (const c of cs) if (c.length) { const k = c.findLastIndex(x => x.op === '|'); let inp = null; const ps = [[]]; for (const x of c) x.op === '|' ? ps.push([]) : ps.at(-1).push(x); for (const [n, q] of ps.entries()) { const o = n === ps.length - 1 ? b : []; this.code = this.simple(q, inp, o); inp = stripAnsi(o.join('')) } } }
  ask(prompt, fn, hide) { this.pending = { prompt, fn, hide }; return 0 }
  complete(line) {
    const m = line.match(/(?:[^\s|;&<>="']|\\ )*$/), w = m[0], head = line.slice(0, line.length - w.length), first = /(^|[|;&]\s*|\bsudo\s+)$/.test(head), words = head.trim().split(/\s+/); let opt;
    if (first && !w.includes('/')) opt = Object.keys(CMD).filter(c => c.startsWith(w)).map(c => c + ' ');
    else {
      const cmd = words[0] === 'sudo' ? words[1] : words[0], n = words.length - (words[0] === 'sudo' ? 1 : 0); let l = null;
      if (cmd === 'systemctl') l = n === 1 ? ['start', 'stop', 'restart', 'reload', 'enable', 'disable', 'status', 'mask', 'unmask', 'is-active', 'is-enabled', 'daemon-reload', 'list-units', 'list-unit-files', 'reboot'] : Object.keys(this.units).map(u => u + '.service');
      if (/^(dnf|yum)$/.test(cmd) && n === 1) l = ['install', 'remove', 'repolist', 'search', 'info', 'list', 'provides', 'clean', 'makecache', 'config-manager', 'update'];
      if (/^(dnf|yum)$/.test(cmd) && n > 1 && words.includes('install') && w[0] !== '/') l = Object.keys(PKG); if (cmd === 'man') l = Object.keys(MAN);
      if (cmd === 'firewall-cmd' && w[0] === '-') l = ['--permanent', '--reload', '--add-service=', '--add-port=', '--remove-service=', '--remove-port=', '--list-all', '--list-services', '--list-ports', '--runtime-to-permanent', '--state', '--get-services'];
      if (cmd === 'firewall-cmd' && /--(add|remove)-service=$/.test(head)) l = FWSVC; if (cmd === 'setsebool' || cmd === 'getsebool') if (w[0] !== '-') l = Object.keys(this.bool);
      if (l && w[0] !== '-' || cmd === 'firewall-cmd' && l) opt = l.filter(x => x.startsWith(w)).map(x => x + (x.endsWith('=') ? '' : ' '));
      else { const k = w.lastIndexOf('/') + 1, d = w.slice(0, k), b = w.slice(k), dir = this.look((d || '.').replace(/^~/, this.env.HOME)); opt = dir.node?.k === 'd' ? this.kids(dir.abs).filter(x => x.startsWith(b) && (b[0] === '.' || x[0] !== '.')).map(x => d + x + (this.look(dir.abs + '/' + x).node?.k === 'd' ? '/' : ' ')) : [] }
    }
    if (!opt.length) return { line, list: [] }; let c = opt[0]; for (const o of opt) while (!o.startsWith(c)) c = c.slice(0, -1); return { line: head + (opt.length === 1 ? opt[0] : c), list: opt.length > 1 ? opt.map(x => x.trim().replace(/^.*\/(?=.)/, '')) : [] };
  }
}
const subFs = (fs, sub) => { const v = { get: k => fs.get(k === '/' ? sub : sub + k), has: k => fs.has(k === '/' ? sub : sub + k), set: (k, n) => fs.set(k === '/' ? sub : sub + k, n), delete: k => fs.delete(sub + k), keys: function* () { for (const k of fs.keys()) if (k === sub) yield '/'; else if (k.startsWith(sub + '/')) yield k.slice(sub.length) } }; return v };
class Usage extends Error { }
// Words keep their quotes here. They are expanded when the command runs.
function lex(s) {
  const t = []; let i = 0, w = null; const end = () => { if (w !== null) { t.push({ w }); w = null } }, here = [];
  while (i < s.length) {
    const c = s[i];
    if (c === '\n') { end(); if (here.length) { const h = here.shift(), L = s.slice(i + 1).split('\n'), k = L.findIndex(x => (h.dash ? x.trim() : x) === h.tag); h.tok.here = (k < 0 ? L : L.slice(0, k)).map(x => x + '\n').join(''); i += 1 + (k < 0 ? L : L.slice(0, k + 1)).join('\n').length; continue } if (t.length && !t.at(-1).op) t.push({ op: ';' }); i++; continue }
    if (/\s/.test(c)) { end(); i++; continue } if (c === '#' && w === null) { while (i < s.length && s[i] !== '\n') i++; continue }
    if (c === "'" || c === '"') { let j = i + 1; while (j < s.length && s[j] !== c) { if (c === '"' && s[j] === '\\') j++; j++ } if (j >= s.length) throw Error('unexpected EOF while looking for matching `' + c + "'"); w = (w ?? '') + s.slice(i, j + 1); i = j + 1; continue }
    if (c === '\\') { if (s[i + 1] === '\n') { i += 2; continue } w = (w ?? '') + s.slice(i, i + 2); i += 2; continue }
    if (c === '$' && s[i + 1] === '(') { let d = 0, j = i + 1; for (; j < s.length; j++) { if (s[j] === '(') d++; if (s[j] === ')' && !--d) break } w = (w ?? '') + s.slice(i, j + 1); i = j + 1; continue }
    if (c === '(' || c === ')') throw Error('syntax error near unexpected token `' + c + "'");
    const m = s.slice(i).match(/^(<<-?|2>&1|&>>?|&&|\|\||[12]?>>?|[;|&<])/);
    if (m && !(/^[12]/.test(m[0]) && w !== null)) { end(); let op = m[0]; i += op.length; if (op.startsWith('<<')) { const g = s.slice(i).match(/^\s*(['"]?)([\w.-]+)\1/); if (!g) throw Error("syntax error near unexpected token `newline'"); i += g[0].length; const tok = { op: '<<', here: '', q: !!g[1] }; here.push({ tag: g[2], dash: op === '<<-', tok }); t.push(tok); continue } if (/^1>/.test(op)) op = op.slice(1); if (op === ';' && (!t.length || t.at(-1).op)) throw Error("syntax error near unexpected token `;'"); t.push({ op }); continue }
    w = (w ?? '') + c; i++;
  }
  end(); if (['&&', '||', '|'].includes(t[0]?.op)) throw Error('syntax error near unexpected token `' + t[0].op + "'"); return t;
}
// Does the shell have to show "> " and wait for more?
function unfinished(s) {
  const h = [...s.matchAll(/<<-?\s*(['"]?)([\w.-]+)\1/g)]; if (h.length) return !s.split('\n').slice(1).some(l => l.trim() === h.at(-1)[2]);
  let q = ''; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '\\' && q !== "'") { if (i === s.length - 1) return true; i++; continue } if (q) { if (c === q) q = '' } else if (c === '"' || c === "'") q = c; else if (c === '#' && (!i || /\s/.test(s[i - 1]))) { while (i < s.length && s[i] !== '\n') i++ } } return !!q || /(&&|\|)\s*$/.test(s);
}
// getopt: s lists short options, with : after those that take a value. l maps long names to short ones.
function go(cmd, args, s, l = {}) {
  const o = {}, a = []; let end = false; for (let i = 0; i < args.length; i++) {
    const x = args[i]; if (end || x[0] !== '-' || x === '-') { a.push(x); continue } if (x === '--') { end = true; continue }
    if (x[1] === '-') { const [n, v] = [x.slice(2).split('=')[0], x.includes('=') ? x.slice(x.indexOf('=') + 1) : undefined], k = l[n]; if (!k) throw new Usage(`${cmd}: unrecognized option '${x}'\nTry '${cmd} --help' for more information.`); if (s.includes(k + ':')) o[k] = v ?? args[++i]; else o[k] = v ?? true; continue }
    for (let j = 1; j < x.length; j++) { const c = x[j], p = s.indexOf(c); if (p < 0 || c === ':') throw new Usage(`${cmd}: invalid option -- '${c}'\nTry '${cmd} --help' for more information.`); if (s[p + 1] === ':') { const v = x.slice(j + 1) || args[++i]; if (v === undefined) throw new Usage(`${cmd}: option requires an argument -- '${c}'`); o[c] = o[c] !== undefined && c === 'o' ? o[c] + ',' + v : v; break } o[c] = true }
  } return { o, a };
}
