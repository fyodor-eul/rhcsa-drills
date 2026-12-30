// Command parsing, tasks and manual pages for the RHCSA trainer.

// iPhone smart punctuation turns -- into a dash and ' into curly quotes: undo it.
const clean = s => s.replace(/[—–]/g, '--').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\u00a0/g, ' ').replace(/^\s*[#$]\s+/, '');

// Options that take a value (v), long names mapped to short ones (l), long options that take a value (lv).
const DEF = {
  useradd: { v: 'uGgdsce', l: { uid: 'u', groups: 'G', gid: 'g', 'home-dir': 'd', home: 'd', shell: 's', comment: 'c', expiredate: 'e', 'create-home': 'm', system: 'r', 'no-create-home': 'M' } },
  usermod: { v: 'uGgdslec', l: { append: 'a', groups: 'G', gid: 'g', lock: 'L', unlock: 'U', shell: 's', login: 'l' } },
  groupadd: { v: 'g', l: { gid: 'g' } },
  chage: { v: 'MmWdEI', l: { maxdays: 'M', mindays: 'm', warndays: 'W', lastday: 'd', expiredate: 'E', inactive: 'I', list: 'l' } },
  tar: { v: 'fC', l: { create: 'c', gzip: 'z', bzip2: 'j', xz: 'J', file: 'f', extract: 'x', get: 'x', directory: 'C', verbose: 'v', list: 't' } },
  lvcreate: { v: 'Lnl', l: { size: 'L', name: 'n', extents: 'l' } },
  lvextend: { v: 'Ll', l: { size: 'L', extents: 'l', resizefs: 'r' } },
  vgcreate: { v: 's', l: { physicalextentsize: 's' } },
  'mkfs.xfs': { v: 'L' }, 'mkfs.ext4': { v: 'L' }, mkfs: { v: 't', l: { type: 't' } },
  setfacl: { v: 'mx', l: { modify: 'm', remove: 'x', recursive: 'R', default: 'd' } },
  semanage: { v: 'tp', l: { type: 't', proto: 'p', add: 'a', delete: 'd', list: 'l' } },
  systemctl: {}, restorecon: {},
  'firewall-cmd': { lv: ['add-service', 'add-port', 'zone', 'remove-service'] },
  journalctl: { v: 'upn', l: { unit: 'u', priority: 'p', boot: 'b' } },
  crontab: { v: 'u' }, nice: { v: 'n', l: { adjustment: 'n' } },
  renice: { v: 'np', l: { priority: 'n', pid: 'p' } },
  'ssh-keygen': { v: 'tfCNb' }, 'ssh-copy-id': { v: 'ip' },
  grubby: { lv: ['update-kernel', 'args', 'remove-args', 'info'] },
  grep: { v: 'e', l: { 'ignore-case': 'i', recursive: 'r', 'line-number': 'n', 'invert-match': 'v' } },
  ln: { l: { symbolic: 's' } }, chown: { l: { recursive: 'R' } }, chmod: { l: { recursive: 'R' } }, mkdir: { v: 'm', l: { parents: 'p', mode: 'm' } },
  dnf: { l: { assumeyes: 'y' } }, rpm: { l: { query: 'q', file: 'f', configfiles: 'c' } }, mount: { v: 'to', l: { all: 'a' } }, setsebool: {},
};

// Split a line into commands, each a list of words plus redirections. Throws on what bash would reject.
function split(line) {
  const cmds = []; let w = [], r = {}, b = '', has = false, want = null, i = 0;
  const push = () => { if (!has) return; if (want) { r[want] = b; want = null } else w.push(b); b = ''; has = false };
  const end = () => { push(); if (want) throw "bash: syntax error near unexpected token `newline'"; if (w.length) cmds.push({ w, r }); w = []; r = {} };
  while (i < line.length) {
    const c = line[i];
    if (c === "'" || c === '"') { const j = line.indexOf(c, i + 1); if (j < 0) throw 'A quote is not closed.'; b += line.slice(i + 1, j); has = true; i = j + 1 }
    else if (c === '\\') { b += line[i + 1] || ''; has = true; i += 2 }
    else if (/\s/.test(c)) { push(); i++ }
    else if (c === '(' || c === ')') throw "bash: syntax error near unexpected token `('. Quote the pattern.";
    else if (c === '>') { let op = '>'; if (b === '2' || b === '&' || b === '1') { op = b === '1' ? '>' : b + '>'; b = ''; has = false } push(); if (line[i + 1] === '>') { op += '>'; i++ } want = op; i++ }
    else if (line.startsWith('&&', i)) { end(); i += 2 }
    else if (c === ';') { end(); i++ }
    else if (c === '|' || (c === '&' && line[i + 1] !== '>')) { push(); w.push(c); i++ }
    else { b += c; has = true; i++ }
  }
  end();
  // Expand sda{1,2}, as bash does.
  for (const c of cmds) c.w = c.w.flatMap(x => { const m = x.match(/^([^{}]*)\{([^{}\s]+,[^{}]*)\}([^{}]*)$/); return m ? m[2].split(',').map(v => m[1] + v + m[3]) : [x] });
  return cmds;
}
function parse({ w, r }) {
  w = [...w]; if (w[0] === 'sudo') w.shift();
  const cmd = (w.shift() || '').replace(/^(\/usr)?\/s?bin\//, '').replace(/^yum$/, 'dnf'), d = DEF[cmd + ' ' + w[0]] || DEF[cmd], o = {}, a = [];
  const set = (k, v) => { o[k] = typeof o[k] === 'string' && typeof v === 'string' ? [...o[k].split('\n'), v].sort().join('\n') : v };
  if (!d) return { cmd, o, a: w, r };
  if (cmd === 'tar' && w[0] && !w[0].startsWith('-')) w[0] = '-' + w[0];
  while (w.length) {
    const t = w.shift();
    if (t === '--') { a.push(...w); break }
    if (t.startsWith('--')) {
      const [, n, v] = t.match(/^--([^=]*)(?:=([\s\S]*))?$/), k = d.l?.[n] || n;
      set(k, v !== undefined ? v : (d.lv?.includes(n) || (k.length === 1 && d.v?.includes(k))) ? w.shift() ?? '' : true);
    } else if (/^-[A-Za-z]/.test(t)) {
      for (let j = 1; j < t.length; j++) { if (d.v?.includes(t[j])) { set(t[j], t.slice(j + 1) || w.shift() || ''); break } o[t[j]] = true }
    } else a.push(cmd === 'systemctl' ? t.replace(/\.service$/, '') : t);
  }
  return tidy({ cmd, o, a, r });
}
// Different spellings of the same thing become one.
function tidy(p) {
  const { cmd, o } = p;
  if (cmd === 'journalctl' && o.u) o.u = o.u.replace(/\.service$/, '');
  if (cmd === 'setfacl') for (const k of ['m', 'x']) if (o[k]) {
    let e = o[k].replace(/^(d|default):/, () => { o.d = true; return '' }).replace(/^user:/, 'u:').replace(/^group:/, 'g:').replace(/^mask:/, 'm:');
    if (k === 'm') e = e.replace(/:([rwxX-]+)$/, (_, b) => ':' + b.replace(/-/g, ''));
    o[k] = e;
  }
  if (/^(lv|vg)/.test(cmd)) {
    for (const k of ['L', 'V', 's']) if (typeof o[k] === 'string') o[k] = o[k].toUpperCase().replace(/IB$/, '');
    if (o.l) o.l = o.l.toUpperCase(); if (cmd === 'lvcreate' && o.l) o.l = o.l.replace(/^\+/, '');
    p.a = p.a.map(x => x.replace(/^\/dev\/(?=[^/]+\/[^/]+$)(?!mapper)/, ''));
  }
  return p;
}
// ./logs, logs/ and logs are the same name; so are /etc//fstab and /etc/fstab.
const bare = s => { if (typeof s !== 'string' || s.length < 2) return s; let t = s.replace(/\/{2,}/g, '/'); while (/^\.\/./.test(t)) t = t.slice(2); t = t.replace(/\/\.(?=\/|$)/g, '').replace(/(.)\/+$/, '$1'); return t === '' ? '.' : t };
const eq = (e, g) => e instanceof RegExp ? typeof g === 'string' && e.test(g) : bare(e) === bare(g);
// Returns 3 for a match, 2 for wrong arguments, 1 for wrong options, 0 for another command.
function fit(x, p) {
  if (x.line) return p.cmd === 'echo' && p.r['>>'] === x.file && x.line.test(p.a.join(' ').trim()) ? 3 : 0;
  if (x.cmd !== p.cmd) return 0;
  if (x.fn) return x.fn(p) ? 3 : 1;
  const o = x.o || {}, ok = x.ok || '';
  for (const k in o) if (!eq(o[k], p.o[k])) return 1;
  for (const k in p.o) if (!(k in o) && !ok.includes(k)) return 1;
  const a = x.a || [], g = x.any ? [...p.a].sort() : p.a, e = x.any ? [...a].sort() : a;
  if (g.length !== e.length || !e.every((v, i) => eq(v, g[i]))) return 2;
  const r = x.r || {};
  for (const k in r) if (r[k] !== p.r[k]) return 2;
  for (const k in p.r) if (!(k in r) && k !== '2>') return 2;
  return 3;
}
// Marks one typed line against a task, moving prog forward.
function mark(task, prog, line) {
  // A step may be a line of a file instead of a command.
  const step = () => task.a.map((q, i) => q[prog[i]]).find(x => x?.line);
  const now = step();
  if (now) {
    let hit = false;
    task.a.forEach((q, i) => { const x = q[prog[i]]; if (x?.line?.test(line.trim())) { prog[i]++; hit = true } });
    if (hit) { const n = step(); return task.a.some((q, i) => prog[i] === q.length) ? [] : [{ k: 'ok', m: n ? 'Good. Type the next line.' : 'Good. The file is done. Now the command.' }] }
    if (/^(vi|vim|nano|visudo|crontab|systemctl)\b/.test(line.trim()) && /^(vi|vim|nano|visudo)\b|\b(-e|edit)\b/.test(line.trim())) return [{ k: 'dim', m: 'Editing ' + now.file + '. Type one line at a time.' }];
    if (!/^(sudo )?echo\b/.test(line.trim())) return [{ k: 'bad', m: 'That is not the next line of ' + now.file + '. Check the spelling, the order and the separators. Try man or hint.' }];
  }
  if (task.run && typeof Sim !== 'undefined') { if (looks(line) && !looks(task.s) && !task.lookAns) return lookOn(task, line); const r = runSame(task, line); if (r.ok) prog[0] = task.a[0].length; return r }
  let cmds; try { cmds = split(line) } catch (e) { return [{ k: 'bad', m: String(e) }] }
  const out = [];
  for (const c of cmds) {
    const p = parse(c);
    if (p.cmd !== 'echo' && p.r['>'] === '/etc/fstab' || p.cmd === 'echo' && p.r['>'] === '/etc/fstab') { out.push({ k: 'bad', m: 'Careful: > would wipe the whole of /etc/fstab. Append with >> instead.' }); break }
    let best = 0, moved = false, later = false;
    task.a.forEach((q, i) => {
      if (prog[i] >= q.length) return;
      const f = fit(q[prog[i]], p); best = Math.max(best, f);
      if (f === 3) { prog[i]++; moved = true }
      else if (q.slice(prog[i] + 1).some(x => fit(x, p) === 3)) later = true;
    });
    if (task.a.some((q, i) => prog[i] === q.length)) return out;
    if (moved) { out.push({ k: 'ok', m: 'Good. There is another step.' }); continue }
    if (task.x?.some(x => fit(x, p) === 3)) { out.push({ k: 'dim', m: 'Fine, though not required here.' }); continue }
    const vi = /^(vi|vim|nano|visudo)$/.test(p.cmd);
    if (best === 0 && !later && !vi && typeof lookOn !== 'undefined' && looks(line)) return lookOn(task, line);
    out.push({ k: vi ? 'dim' : 'bad', m: vi ? 'There is no editor here. Use echo with >> to add the line.' : later ? 'Right command, but something has to come before it.' : best === 2 ? 'Right command and options. Check the arguments and their order.' : best === 1 ? 'Right command. Check the options: one is wrong, missing or extra.' : '' });
    break;
  }
  return out;
}

const C = (cmd, o, a, e) => ({ cmd, o, a, ...e });
const FW = f => [[C('firewall-cmd', { permanent: true, ...f }), C('firewall-cmd', { reload: true })], [C('firewall-cmd', { permanent: true, ...f }), C('firewall-cmd', f)], [C('firewall-cmd', f), C('firewall-cmd', { permanent: true, ...f })], [C('firewall-cmd', f), C('firewall-cmd', { 'runtime-to-permanent': true })]];
const LV = /^((\/dev\/)?vg_lab\/lv_data|\/dev\/mapper\/vg_lab-lv_data)$/, DLV = /^(\/dev\/vg_lab\/lv_data|\/dev\/mapper\/vg_lab-lv_data)$/;
const FS = { line: /^(\/dev\/vg_lab\/lv_data|\/dev\/mapper\/vg_lab-lv_data)\s+\/data\s+xfs\s+defaults(\s+0\s+0)?$/, file: '/etc/fstab', cmd: '(line)' };
const FIND = (path, pairs, redir) => ({ cmd: 'find', fn: p => { const s = ' ' + p.a.slice(1).join(' ') + ' '; return p.a[0]?.replace(/(.)\/$/, '$1') === path && pairs.every(x => s.includes(' ' + x + ' ')) && s.trim().split(' ').length === pairs.join(' ').split(' ').length && (!redir || p.r['>'] === redir) } });
const NM = re => ({ cmd: 'nmcli', fn: p => re.test(p.a.join(' ')) });

// id, c topic, t task, a accepted sequences, s shown answer, v check, w why, x optional commands, m hint page
const TASKS = [
  { id: 'u1', c: 'Users', t: 'Create user sara with UID 2005 and wheel as a supplementary group.', a: [[C('useradd', { u: '2005', G: 'wheel' }, ['sara'], { ok: 'm' })], [C('useradd', { u: '2005' }, ['sara'], { ok: 'm' }), C('usermod', { a: true, G: 'wheel' }, ['sara'])]], s: 'useradd -u 2005 -G wheel sara', v: 'id sara', w: '-G is for supplementary groups. Lowercase -g changes the primary group.' },
  { id: 'u2', c: 'Users', t: 'Add the existing user omar to the developers group without removing his other groups.', a: [[C('usermod', { a: true, G: 'developers' }, ['omar'])], [C('gpasswd', {}, ['-a', 'omar', 'developers'])]], s: 'usermod -aG developers omar', v: 'id omar', w: 'Without -a, -G replaces every supplementary group he has.' },
  { id: 'u3', c: 'Users', t: 'Create the group developers with GID 3000.', a: [[C('groupadd', { g: '3000' }, ['developers'])]], s: 'groupadd -g 3000 developers', v: 'getent group developers', w: '-g sets the group ID.' },
  { id: 'u4', c: 'Users', t: "Make sara's password expire every 30 days.", a: [[C('chage', { M: '30' }, ['sara'])], [C('passwd', {}, ['-x', '30', 'sara'])]], s: 'chage -M 30 sara', v: 'chage -l sara', w: '-M is the maximum age, -m the minimum, -W the warning period.' },
  { id: 'u5', c: 'Users', t: 'Force sara to change her password at next login.', a: [[C('chage', { d: '0' }, ['sara'])], [C('passwd', {}, ['-e', 'sara'])], [C('passwd', {}, ['--expire', 'sara'])]], s: 'chage -d 0 sara', v: 'chage -l sara', w: 'Setting the last change date to 0 marks the password as already expired.' },
  { id: 'u6', c: 'Users', t: 'Create user backup1 who cannot get an interactive shell. Use /sbin/nologin.', a: [[C('useradd', { s: /^(\/usr)?\/sbin\/nologin$/ }, ['backup1'], { ok: 'mMr' })]], s: 'useradd -s /sbin/nologin backup1', v: 'getent passwd backup1', w: '-s sets the login shell.' },
  { id: 'f1', c: 'Files', t: 'Find all regular files under /etc larger than 1 MB and save the list to /root/big.txt.', a: [[FIND('/etc', ['-type f', '-size +1M'], '/root/big.txt')]], s: 'find /etc -type f -size +1M > /root/big.txt', v: 'cat /root/big.txt', w: '-type f keeps only regular files, and the + means larger than.' },
  { id: 'f2', c: 'Files', t: 'Find every file under /home owned by user sara.', a: [[FIND('/home', ['-user sara'])], [FIND('/home', ['-user sara', '-type f'])]], s: 'find /home -user sara', w: '-user matches the owner. Add -type f if you want only regular files.' },
  { id: 'f3', c: 'Files', t: 'Save every line of /etc/passwd that starts with root to /root/lines.txt.', a: [[C('grep', {}, ['^root', '/etc/passwd'], { r: { '>': '/root/lines.txt' }, ok: 'E' })], [C('grep', { e: '^root' }, ['/etc/passwd'], { r: { '>': '/root/lines.txt' }, ok: 'E' })]], s: "grep '^root' /etc/passwd > /root/lines.txt", v: 'cat /root/lines.txt', w: '^ anchors the match to the start of the line.' },
  { id: 'f4', c: 'Files', t: 'Create a gzip-compressed archive /root/etc.tar.gz of the /etc directory.', a: [[C('tar', { c: true, z: true, f: '/root/etc.tar.gz' }, [/^\/etc\/?$/], { ok: 'vp' })]], s: 'tar -czf /root/etc.tar.gz /etc', v: 'tar -tf /root/etc.tar.gz', w: 'c creates, z is gzip, and f must be followed by the file name. j is bzip2 and J is xz.' },
  { id: 'f5', c: 'Files', t: 'Extract /root/etc.tar.gz into /tmp/restore, which already exists.', a: [[C('tar', { x: true, f: '/root/etc.tar.gz', C: /^\/tmp\/restore\/?$/ }, [], { ok: 'vzp' })]], s: 'tar -xf /root/etc.tar.gz -C /tmp/restore', w: 'Capital -C changes directory before extracting. tar detects the compression itself.' },
  { id: 'f6', c: 'Files', t: 'Create a symbolic link /root/hosts that points to /etc/hosts.', a: [[C('ln', { s: true }, ['/etc/hosts', '/root/hosts'], { ok: 'fv' })]], s: 'ln -s /etc/hosts /root/hosts', v: 'ls -l /root/hosts', w: 'The target comes first, then the link name.' },
  { id: 'p1', c: 'Permissions', t: 'Change owner to sara and group to developers on /srv/app and everything inside it.', a: [[C('chown', { R: true }, ['sara:developers', /^\/srv\/app\/?$/], { ok: 'v' })]], s: 'chown -R sara:developers /srv/app', v: 'ls -lR /srv/app', w: 'user:group sets both at once. -R is capital for chown.' },
  { id: 'p2', c: 'Permissions', t: 'Set /srv/share so new files inherit its group. Owner and group get full access, others get none. Use an octal mode.', a: [[C('chmod', {}, ['2770', /^\/srv\/share\/?$/], { ok: 'v' })], [C('chmod', {}, ['02770', /^\/srv\/share\/?$/], { ok: 'v' })]], s: 'chmod 2770 /srv/share', v: 'ls -ld /srv/share', w: 'The leading 2 is setgid. On a directory it passes the group to new files.' },
  { id: 'p3', c: 'Permissions', t: 'Use an ACL to give user omar read and write on /srv/report.txt.', a: [[C('setfacl', { m: /^u(ser)?:omar:rw-?$/ }, ['/srv/report.txt'])]], s: 'setfacl -m u:omar:rw /srv/report.txt', v: 'getfacl /srv/report.txt', w: '-m modifies the ACL and the entry is type:name:permissions.' },
  { id: 's1', c: 'Storage', t: 'Create volume group vg_lab from the partition /dev/vdb1.', a: [[C('vgcreate', {}, ['vg_lab', '/dev/vdb1'])]], x: [C('pvcreate', {}, ['/dev/vdb1'])], s: 'vgcreate vg_lab /dev/vdb1', v: 'vgs', w: 'vgcreate sets up the physical volume for you if pvcreate was not run.' },
  { id: 's2', c: 'Storage', t: 'Create a 500 MiB logical volume named lv_data in vg_lab.', a: [[C('lvcreate', { L: /^500(m|mib)?$/i, n: 'lv_data' }, ['vg_lab'], { ok: 'y' })]], s: 'lvcreate -L 500M -n lv_data vg_lab', v: 'lvs', w: 'Capital -L takes a size. Lowercase -l takes extents or a percentage.' },
  { id: 's3', c: 'Storage', t: 'Format the logical volume lv_data in vg_lab as XFS.', a: [[C('mkfs.xfs', {}, [DLV], { ok: 'f' })], [C('mkfs', { t: 'xfs' }, [DLV])]], s: 'mkfs.xfs /dev/vg_lab/lv_data', v: 'blkid', w: 'XFS can grow but cannot shrink.' },
  { id: 's4', c: 'Storage', t: 'Make /dev/vg_lab/lv_data (XFS) mount at /data on every boot with the default options and no dump or check, then mount it using that entry. /data already exists.', a: [[FS, C('mount', { a: true })], [FS, C('mount', {}, ['/data'])]], x: [C('systemctl', {}, ['daemon-reload'])], s: '/dev/vg_lab/lv_data /data xfs defaults 0 0\nmount -a', v: 'findmnt /data', w: 'mount -a tests fstab before you reboot. A bad entry can stop the machine booting.', m: 'fstab' },
  { id: 's5', c: 'Storage', t: 'Grow lv_data in vg_lab by 200 MiB and resize its filesystem in the same command.', a: [[C('lvextend', { r: true, L: /^\+200(m|mib)?$/i }, [LV])]], s: 'lvextend -r -L +200M /dev/vg_lab/lv_data', v: 'df -h /data', w: '+200M adds to the size. 200M would mean the total size.' },
  { id: 's6', c: 'Storage', t: 'Prepare /dev/vdb2 as swap and turn it on now.', a: [[C('mkswap', {}, ['/dev/vdb2']), C('swapon', {}, ['/dev/vdb2'])]], s: 'mkswap /dev/vdb2\nswapon /dev/vdb2', v: 'swapon --show', w: 'To keep it after a reboot you also need an fstab line.' },
  { id: 'v1', c: 'Services', t: 'Start httpd now and at every boot, in one command.', a: [[C('systemctl', { now: true }, ['enable', 'httpd'])]], s: 'systemctl enable --now httpd', v: 'systemctl status httpd', w: 'enable is for boot and --now also starts it.' },
  { id: 'v2', c: 'Services', t: 'Make the system boot to the text-only multi-user target by default.', a: [[C('systemctl', {}, ['set-default', 'multi-user.target'])]], s: 'systemctl set-default multi-user.target', v: 'systemctl get-default', w: 'isolate switches now. set-default is for the next boots.' },
  { id: 'v3', c: 'Services', t: 'Prevent the service cups from being started at all, even manually.', a: [[C('systemctl', {}, ['mask', 'cups'])], [C('systemctl', { now: true }, ['mask', 'cups'])]], s: 'systemctl mask cups', v: 'systemctl status cups', w: 'disable only stops it starting at boot. mask links the unit to /dev/null.' },
  { id: 'v4', c: 'Services', t: 'Show the sshd log entries from the current boot only.', a: [[C('journalctl', { u: /^sshd(\.service)?$/, b: true }, [])], [C('journalctl', { u: /^sshd(\.service)?$/, b: true }, ['0'])]], s: 'journalctl -u sshd -b', w: '-u picks the unit and -b limits it to this boot.' },
  { id: 'v5', c: 'Services', t: "As root, open sara's crontab for editing.", a: [[C('crontab', { u: 'sara', e: true })]], s: 'crontab -u sara -e', v: 'crontab -u sara -l', w: 'Without -u you would edit the root crontab.' },
  { id: 'v6', c: 'Services', t: 'Change the nice value of the running process 1234 to 5.', a: [[C('renice', { n: '5', p: '1234' })], [C('renice', { n: '5' }, ['1234'])], [C('renice', {}, ['5', '1234'])], [C('renice', { p: '1234' }, ['5'])]], s: 'renice -n 5 -p 1234', v: 'ps -o pid,ni -p 1234', w: 'nice starts a new process. renice changes a running one.' },
  { id: 'v7', c: 'Services', t: 'Switch tuned to the virtual-guest profile.', a: [[C('tuned-adm', {}, ['profile', 'virtual-guest'])]], s: 'tuned-adm profile virtual-guest', v: 'tuned-adm active', w: 'tuned-adm recommend shows the suggested profile.' },
  { id: 'v8', c: 'Services', t: 'Add the kernel argument quiet to all installed kernels, persistently.', a: [[C('grubby', { 'update-kernel': 'ALL', args: 'quiet' })]], s: 'grubby --update-kernel=ALL --args=quiet', v: 'grubby --info=ALL', w: 'ALL must be in capitals.' },
  { id: 'n1', c: 'Network', t: 'Permanently allow the https service through the firewall and apply it now.', a: FW({ 'add-service': 'https' }), s: 'firewall-cmd --permanent --add-service=https\nfirewall-cmd --reload', v: 'firewall-cmd --list-services', w: '--permanent only writes the saved rules, so a reload is needed.' },
  { id: 'n2', c: 'Network', t: 'Permanently open TCP port 8080 in the firewall and apply it now.', a: FW({ 'add-port': '8080/tcp' }), s: 'firewall-cmd --permanent --add-port=8080/tcp\nfirewall-cmd --reload', v: 'firewall-cmd --list-ports', w: 'A port always needs its protocol after a slash.' },
  { id: 'n3', c: 'Network', t: 'Set the hostname to server1.lab.local persistently.', a: [[C('hostnamectl', {}, ['set-hostname', 'server1.lab.local'])], [C('hostnamectl', {}, ['hostname', 'server1.lab.local'])]], s: 'hostnamectl set-hostname server1.lab.local', v: 'hostnamectl', w: 'This writes /etc/hostname. Newer versions also accept hostnamectl hostname.' },
  { id: 'n4', c: 'Network', t: 'Give the connection eth0 the static address 192.168.1.10/24 with gateway 192.168.1.1 and manual mode, then activate it.', a: [[NM(/^c(on(nection)?)? m(od(ify)?)? (id )?eth0 (?=.*\bipv4\.addr(esses)? 192\.168\.1\.10\/24(\s|$))(?=.*\bipv4\.gateway 192\.168\.1\.1(\s|$))(?=.*\bipv4\.method manual(\s|$))(\S+ \S+ ){2}\S+ \S+$/), NM(/^c(on(nection)?)? u(p)? (id )?eth0$/)]], s: 'nmcli connection modify eth0 ipv4.addresses 192.168.1.10/24 ipv4.gateway 192.168.1.1 ipv4.method manual\nnmcli connection up eth0', v: 'ip addr show eth0', w: 'modify saves the settings and up applies them.' },
  { id: 'n5', c: 'Network', t: 'Set the time zone to Asia/Singapore.', a: [[C('timedatectl', {}, ['set-timezone', 'Asia/Singapore'])]], s: 'timedatectl set-timezone Asia/Singapore', v: 'timedatectl', w: 'timedatectl list-timezones shows valid names.' },
  { id: 'n6', c: 'Network', t: 'Copy your SSH public key to user sara on server1.', a: [[C('ssh-copy-id', {}, ['sara@server1'])]], s: 'ssh-copy-id sara@server1', v: 'ssh sara@server1', w: "It appends your key to her authorized_keys file with the right permissions." },
  { id: 'e1', c: 'SELinux', t: 'Allow httpd to listen on TCP port 82 under SELinux.', a: [[C('semanage', { a: true, t: 'http_port_t', p: 'tcp' }, ['port', '82'])]], s: 'semanage port -a -t http_port_t -p tcp 82', v: 'semanage port -l | grep http', w: 'The firewall and SELinux are separate. A custom port often needs both.' },
  { id: 'e2', c: 'SELinux', t: 'Persistently label /web and everything in it as httpd_sys_content_t, then apply the label.', a: [[C('semanage', { a: true, t: 'httpd_sys_content_t' }, ['fcontext', '/web(/.*)?']), { cmd: 'restorecon', fn: p => (p.o.R || p.o.r) && Object.keys(p.o).every(k => 'RrvF'.includes(k)) && /^\/web\/?$/.test(p.a.join(' ')) }]], s: "semanage fcontext -a -t httpd_sys_content_t '/web(/.*)?'\nrestorecon -Rv /web", v: 'ls -dZ /web', w: 'semanage saves the rule and restorecon applies it. chcon changes are lost on a relabel.' },
  { id: 'e3', c: 'SELinux', t: 'Let httpd make network connections by turning on httpd_can_network_connect, persistently.', a: [[C('setsebool', { P: true }, ['httpd_can_network_connect', /^(on|1|true)$/])], [C('setsebool', { P: true }, [/^httpd_can_network_connect=(on|1|true)$/])]], s: 'setsebool -P httpd_can_network_connect on', v: 'getsebool httpd_can_network_connect', w: 'Without -P the change is gone after a reboot.' },
  { id: 'e4', c: 'SELinux', t: 'Switch SELinux to enforcing mode for the running system.', a: [[C('setenforce', {}, [/^(1|enforcing)$/i])]], s: 'setenforce 1', v: 'getenforce', w: 'For every boot, set SELINUX=enforcing in /etc/selinux/config.' },
  { id: 'k1', c: 'Software', t: 'Find which package provides the semanage command.', a: [[C('dnf', {}, [/^(provides|whatprovides)$/, /^(\*\/|(\/usr)?\/sbin\/|\*bin\/)?semanage$/])]], s: "dnf provides '*/semanage'", w: 'It is policycoreutils-python-utils. Quote the * so the shell leaves it alone.' },
  { id: 'k2', c: 'Software', t: 'Find which installed package owns the file /etc/ssh/sshd_config.', a: [[C('rpm', { q: true, f: true }, ['/etc/ssh/sshd_config'])]], s: 'rpm -qf /etc/ssh/sshd_config', w: 'rpm -qf is for files already on disk. dnf provides also searches the repositories.' },
  { id: 'k3', c: 'Software', t: 'Install httpd without being asked to confirm.', a: [[C('dnf', { y: true }, ['install', 'httpd'])]], s: 'dnf install -y httpd', v: 'rpm -q httpd', w: '-y answers yes to every question.' },
];

// name: [description, synopsis, options (flag :: text), examples, see also]
const MAN = {
  useradd: ['create a new user account', 'useradd [options] LOGIN', '-u, --uid UID :: numeric user ID\n-g, --gid GROUP :: primary group\n-G, --groups GROUP1,GROUP2 :: supplementary groups\n-s, --shell SHELL :: login shell\n-d, --home-dir DIR :: home directory path\n-m, --create-home :: create the home directory\n-e, --expiredate YYYY-MM-DD :: date the account is disabled', 'useradd -u 1500 -s /bin/bash anna', 'usermod, groupadd, chage'],
  usermod: ['modify a user account, its groups, shell or lock', 'usermod [options] LOGIN', '-a, --append :: add to supplementary groups, only with -G\n-G, --groups GROUPS :: supplementary group list\n-g, --gid GROUP :: new primary group\n-s, --shell SHELL :: new login shell\n-L, --lock :: lock the password\n-U, --unlock :: unlock the password', 'usermod -s /sbin/nologin anna', 'useradd, gpasswd'],
  groupadd: ['create a new group', 'groupadd [options] GROUP', '-g, --gid GID :: numeric group ID\n-r, --system :: create a system group', 'groupadd -g 4000 finance', 'useradd'],
  gpasswd: ['administer group membership', 'gpasswd [option] GROUP', '-a USER GROUP :: add a user to a group\n-d USER GROUP :: remove a user from a group', 'gpasswd -d anna finance', 'usermod'],
  chage: ['change user password expiry and ageing', 'chage [options] LOGIN', '-l, --list :: show ageing information\n-M, --maxdays N :: maximum days a password stays valid\n-m, --mindays N :: minimum days between changes\n-W, --warndays N :: days of warning before expiry\n-d, --lastday DATE :: date of last change, as YYYY-MM-DD or days since 1970. 0 forces a change\n-E, --expiredate DATE :: date the account expires\n-I, --inactive N :: days until lock after expiry', 'chage -W 14 anna', 'passwd'],
  passwd: ["update a user's password", 'passwd [options] [USER]', '-e, --expire :: force a change at next login\n-l :: lock the account password\n-u :: unlock it\n-x DAYS :: maximum password lifetime', 'passwd -l anna', 'chage'],
  find: ['search for files in a directory tree', 'find PATH [tests] [actions]', '-type f|d|l :: regular file, directory or link\n-name PATTERN :: match the file name\n-user NAME :: owned by this user\n-group NAME :: owned by this group\n-size [+-]N[kMG] :: + is larger, - is smaller\n-mtime [+-]N :: modified N days ago\n-perm MODE :: match permissions\n-exec CMD {} \\; :: run a command on each result', "find /var -type d -name 'log*'\nfind /tmp -mtime +7 -exec rm {} \\;", 'grep'],
  grep: ['print lines that match a pattern', 'grep [options] PATTERN FILE', '-i :: ignore case\n-v :: lines that do not match\n-r :: search directories recursively\n-n :: show line numbers\n-E :: extended regular expressions\n^text :: line starts with text\ntext$ :: line ends with text', "grep -v '^#' /etc/ssh/sshd_config", 'find'],
  tar: ['create and extract archive files, with compression', 'tar [options] -f ARCHIVE [FILE...]', '-c, --create :: create an archive\n-x, --extract :: extract an archive\n-t, --list :: list the contents\n-f, --file ARCHIVE :: archive file name\n-z, --gzip :: gzip compression\n-j, --bzip2 :: bzip2 compression\n-J, --xz :: xz compression\n-C, --directory DIR :: change to DIR first\n-v, --verbose :: list files as they are processed', 'tar -cJf /tmp/home.tar.xz /home'],
  ln: ['make hard and symbolic links between files', 'ln [options] TARGET LINK_NAME', '-s, --symbolic :: make a symbolic link instead of a hard one\n-f :: replace an existing destination', 'ln -s /var/log /root/logs'],
  chown: ['change file owner and group', 'chown [options] OWNER[:GROUP] FILE', '-R, --recursive :: include everything inside a directory', 'chown anna:finance /srv/a.txt', 'chmod'],
  chmod: ['change file mode bits and permissions', 'chmod [options] MODE FILE', '-R, --recursive :: include everything inside\n4, 2, 1 in each digit :: read, write, execute\nLeading 4 :: setuid\nLeading 2 :: setgid, new files in a directory inherit its group\nLeading 1 :: sticky bit\nu g o a with + - = :: symbolic form', 'chmod 1777 /srv/drop\nchmod g+w a.txt', 'chown, setfacl'],
  setfacl: ['set file access control lists (ACL)', 'setfacl [options] ENTRY FILE', '-m, --modify ENTRY :: add or change an entry\n-x, --remove ENTRY :: remove an entry\n-b :: remove all ACL entries\n-R :: recursive\n-d :: apply to the default ACL of a directory\nu:NAME:rwx :: entry for a user\ng:NAME:rwx :: entry for a group', 'setfacl -m g:finance:rx /srv/reports', 'chmod'],
  pvcreate: ['initialise a disk or partition as an LVM physical volume', 'pvcreate DEVICE...', '-f :: force', 'pvcreate /dev/sdc1', 'vgcreate'],
  vgcreate: ['create an LVM volume group', 'vgcreate [options] VG_NAME DEVICE...', '-s, --physicalextentsize SIZE :: physical extent size, 4 MiB by default', 'vgcreate -s 16M vg_web /dev/sdc1', 'pvcreate, lvcreate'],
  lvcreate: ['create an LVM logical volume', 'lvcreate [options] VG_NAME', '-L, --size SIZE :: size such as 2G\n-l, --extents N :: size in extents, or a share such as 100%FREE\n-n, --name NAME :: name of the logical volume', 'lvcreate -l 100%FREE -n lv_web vg_web', 'lvextend, mkfs'],
  lvextend: ['add space to an LVM logical volume', 'lvextend [options] LV_PATH', '-L, --size [+]SIZE :: with + adds, without + sets the total\n-l, --extents [+]N :: the same in extents\n-r, --resizefs :: grow the filesystem too', 'lvextend -r -l +100%FREE /dev/vg_web/lv_web', 'lvcreate'],
  mkfs: ['build a Linux filesystem, format a device', 'mkfs -t TYPE DEVICE\nmkfs.xfs DEVICE\nmkfs.ext4 DEVICE', '-t TYPE :: filesystem type\n-L LABEL :: filesystem label, for mkfs.xfs and mkfs.ext4', 'mkfs.ext4 -L backup /dev/sdc2', 'mount, fstab'],
  'mkfs.xfs': ['construct an XFS filesystem, format a device', 'mkfs.xfs [options] DEVICE', '-L LABEL :: filesystem label\n-f :: overwrite an existing filesystem', 'mkfs.xfs -L web /dev/sdc1', 'mkfs, fstab'],
  mount: ['mount a filesystem', 'mount [options] DEVICE DIR\nmount -a', '-a, --all :: mount everything listed in /etc/fstab\n-t TYPE :: filesystem type\n-o OPTIONS :: such as ro or remount', 'mount -o remount,ro /backup', 'fstab'],
  fstab: ['file listing filesystems to mount at boot, /etc/fstab', 'DEVICE  MOUNTPOINT  TYPE  OPTIONS  DUMP  PASS', 'DEVICE :: path, UUID=... or LABEL=...\nMOUNTPOINT :: directory, or none for swap\nTYPE :: xfs, ext4, vfat, nfs, swap\nOPTIONS :: usually defaults\nDUMP and PASS :: usually 0 0', 'LABEL=backup /backup ext4 defaults 0 0\n\nAppend a line from the shell:\necho "LINE" >> /etc/fstab', 'mount'],
  mkswap: ['set up a swap area', 'mkswap [options] DEVICE', '-L LABEL :: swap label', 'mkswap -L swap2 /dev/sdc3', 'swapon'],
  swapon: ['enable swap devices', 'swapon [options] [DEVICE]', '-a :: enable all swap in fstab\n--show :: list active swap', 'swapon --show', 'mkswap'],
  systemctl: ['control systemd services, units and boot targets', 'systemctl [options] COMMAND [UNIT]', 'start, stop, restart UNIT :: act now\nenable, disable UNIT :: control start at boot\n--now :: with enable or disable, also act now\nmask, unmask UNIT :: block or allow starting completely\nstatus UNIT :: current state\nget-default :: show the default target\nset-default TARGET :: target used at boot\nisolate TARGET :: switch target now\ndaemon-reload :: reload unit files', 'systemctl disable --now bluetooth\nsystemctl set-default graphical.target', 'journalctl'],
  journalctl: ['query the systemd journal, view logs', 'journalctl [options]', '-u, --unit UNIT :: only this unit\n-b, --boot [N] :: this boot, or -1 for the previous one\n-p, --priority LEVEL :: such as err or warning\n-f :: follow new entries\n-n N :: last N lines\n--since TIME :: entries after this time', 'journalctl -p err -b -1', 'systemctl'],
  crontab: ['maintain cron schedules for users', 'crontab [-u USER] [-e | -l | -r]', '-e :: edit\n-l :: list\n-r :: remove everything\n-u USER :: whose crontab, root only\nFields in the file :: minute hour day-of-month month day-of-week command', '30 2 * * 1 /root/backup.sh\nruns at 02:30 every Monday'],
  nice: ['run a new command with a changed priority', 'nice [-n N] COMMAND', '-n N :: niceness from -20 (highest priority) to 19', 'nice -n 10 tar -czf /tmp/a.tgz /home', 'renice'],
  renice: ['change the priority of running processes', 'renice [-n] N [-p PID | -u USER]', '-n N :: new nice value\n-p PID :: process ID\n-u USER :: all processes of a user', 'renice -n 10 -u anna', 'nice'],
  'tuned-adm': ['select a tuned performance profile', 'tuned-adm COMMAND', 'list :: available profiles\nactive :: current profile\nrecommend :: suggested profile\nprofile NAME :: switch to a profile', 'tuned-adm profile balanced'],
  grubby: ['configure kernel boot entries and arguments', 'grubby [options]', '--info=KERNEL|ALL :: show entries\n--update-kernel=KERNEL|ALL :: entries to change\n--args=ARGS :: add kernel arguments\n--remove-args=ARGS :: remove kernel arguments\n--default-kernel :: show the default', 'grubby --update-kernel=ALL --remove-args=rhgb'],
  'firewall-cmd': ['firewalld command line client', 'firewall-cmd [options]', '--permanent :: change the saved rules, not the running ones\n--reload :: load the saved rules now\n--add-service=NAME :: allow a service\n--add-port=PORT/PROTO :: allow a port\n--remove-service=NAME :: remove a service\n--list-all :: show the active rules\n--zone=ZONE :: act on this zone\n--runtime-to-permanent :: save the running rules', 'firewall-cmd --permanent --add-service=nfs\nfirewall-cmd --list-all'],
  hostnamectl: ['query and change the system hostname', 'hostnamectl [COMMAND]', 'status :: show the hostname\nset-hostname NAME :: set it persistently\nhostname NAME :: the same in newer versions', 'hostnamectl set-hostname web.example.com'],
  nmcli: ['command line tool for NetworkManager, network connections', 'nmcli connection {show | up | down | add | modify} ...', 'connection show :: list connections\nconnection modify NAME PROPERTY VALUE ... :: change saved settings\nconnection up NAME :: activate and apply settings\nipv4.addresses IP/PREFIX :: static address\nipv4.gateway IP :: default gateway\nipv4.dns IP :: DNS server\nipv4.method auto|manual :: DHCP or static', 'nmcli connection modify ens3 ipv4.dns 1.1.1.1\nnmcli connection up ens3'],
  timedatectl: ['control the system time, time zone and NTP', 'timedatectl [COMMAND]', 'status :: show the settings\nlist-timezones :: valid names\nset-timezone ZONE :: set the time zone\nset-ntp true|false :: turn time sync on or off', 'timedatectl set-timezone Europe/Paris'],
  'ssh-copy-id': ['install your SSH public key on a remote host', 'ssh-copy-id [-i KEY] [USER@]HOST', '-i FILE :: which public key to copy\n-p PORT :: remote port', 'ssh-copy-id -i ~/.ssh/lab.pub anna@web', 'ssh-keygen'],
  'ssh-keygen': ['generate SSH key pairs', 'ssh-keygen [options]', '-t TYPE :: such as ed25519 or rsa\n-f FILE :: output file\n-C TEXT :: comment', 'ssh-keygen -t ed25519 -C lab', 'ssh-copy-id'],
  semanage: ['manage SELinux policy: ports, file contexts, booleans', 'semanage {port | fcontext | boolean} [options]', '-a, --add :: add a rule\n-d, --delete :: delete a rule\n-l, --list :: list rules\n-t, --type TYPE :: SELinux type\n-p, --proto tcp|udp :: protocol, for ports', 'semanage port -l', 'semanage-port, semanage-fcontext'],
  'semanage-port': ['SELinux port label mapping tool', 'semanage port -a -t TYPE -p PROTO PORT', '-a :: add a port\n-d :: delete a port\n-l :: list ports and types\n-t TYPE :: port type\n-p tcp|udp :: protocol', 'semanage port -a -t ssh_port_t -p tcp 2222', 'semanage'],
  'semanage-fcontext': ['SELinux file context labelling tool', "semanage fcontext -a -t TYPE 'REGEX'", "-a :: add a rule\n-d :: delete a rule\n-l :: list rules\n-t TYPE :: file type\n'/dir(/.*)?' :: the directory and everything in it. Quote it", "semanage fcontext -a -t samba_share_t '/share(/.*)?'\nrestorecon -Rv /share", 'restorecon'],
  restorecon: ['restore default SELinux file labels', 'restorecon [options] PATH', '-R :: recursive\n-v :: show changes\n-F :: force a full reset', 'restorecon -Rv /share', 'semanage-fcontext'],
  setsebool: ['set an SELinux boolean value', 'setsebool [-P] BOOLEAN on|off', '-P :: make it persistent across reboots', 'setsebool -P ftpd_full_access on\ngetsebool -a lists them all'],
  setenforce: ['change the running SELinux mode', 'setenforce [Enforcing | Permissive | 1 | 0]', '1 or Enforcing :: enforce the policy\n0 or Permissive :: log only', 'setenforce 0'],
  dnf: ['package manager, install and search software', 'dnf [options] COMMAND', 'install PACKAGE :: install\nremove PACKAGE :: remove\nupdate :: upgrade packages\nsearch WORD :: search names and summaries\nprovides FILE :: which package has this file. Globs work\nrepolist :: list repositories\n-y :: assume yes', "dnf provides '*/nslookup'\ndnf remove -y telnet", 'rpm'],
  rpm: ['query and manage installed packages', 'rpm -q [options] [PACKAGE | FILE]', '-q PACKAGE :: is it installed\n-qa :: list all packages\n-qf FILE :: which package owns a file\n-ql PACKAGE :: files in a package\n-qc PACKAGE :: configuration files in a package', 'rpm -qc chrony', 'dnf'],
};
if (typeof module !== 'undefined') module.exports = { TASKS, MAN, mark, clean };
