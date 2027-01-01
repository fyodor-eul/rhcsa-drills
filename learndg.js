// Diagrams in Learn cards. LDG(key) draws one; key is "lessonId/Card heading".
// A card gets "@dg key" under its heading, unless it already has a drawing (@art).
// grid(rows): each row { k: label on the left, c: cells, join: arrows between cells, h: height }.
// A cell is text, or { t, s: 'ok'|'bad'|'dash'|'hl'|'lab', w: share of the row, f: fraction of the row, sub: caption under it }.
const LDG = (() => {
 const { T, S, st, chain, lvm, perm, se, cron } = DIAG.R;
 function grid(rows, note, kw0 = 64) {
  const kw = rows.some(r => r.k) ? kw0 : 0, X0 = 4 + kw, W = 296 - X0; let y = 6, b = '';
  for (const r of rows) {
   const cs = r.c.map(c => typeof c === 'string' ? { t: c } : c), h = r.h || 22, gap = r.join ? 14 : 4, fr = cs.some(c => c.f != null), sub = cs.some(c => c.sub);
   const tot = cs.reduce((a, c) => a + (c.w || 1), 0), tw = W - gap * (cs.length - 1);
   if (r.k) b += T(4, y + h / 2 + 4, r.k, 'dk', 'start', kw - 6);
   let x = X0;
   cs.forEach((c, i) => { const w = fr ? W * (c.f ?? 0) : tw * (c.w || 1) / tot, s = c.s || st(c.t || '');
    if (s !== 'lab') b += `<rect class="db ${s}" x="${x.toFixed(1)}" y="${y}" width="${Math.max(w, 0).toFixed(1)}" height="${h}" rx="4"/>`;
    if (w > 10 && c.t) b += T(x + w / 2, y + h / 2 + 4, c.t, 'dt ' + (s === 'lab' ? 'dim' : s === 'dash' ? 'dim' : s), 'middle', w - 6);
    if (c.sub) b += T(x + w / 2, y + h + 11, c.sub, 'dn', 'middle', w + gap - 2);
    x += w; if (!fr && i < cs.length - 1) { if (r.join) b += `<path class="dl" d="M${x.toFixed(1)} ${y + h / 2}h${gap}"/>`; x += gap } });
   if (fr && x < 295) b += `<rect class="db dash" x="${x.toFixed(1)}" y="${y}" width="${(296 - x).toFixed(1)}" height="${h}" rx="4"/>` + (r.rest && 296 - x > 30 ? T(x + (296 - x) / 2, y + h / 2 + 4, r.rest, 'dt dim', 'middle', 296 - x - 6) : '');
   y += h + (sub ? 14 : 0) + (r.sp ?? 6);
  }
  return S(y, b, note);
 }

 function conn() { const B = (x, y, w, h, t, c = '') => `<rect class="db ${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="5"/>` + T(x + w / 2, y + h / 2 + 4, t, 'dt ' + c, 'middle', w - 6), L = (d, c = '') => `<path class="dl ${c}" d="${d}" fill="none"/>`, K = (x, y, t) => T(x, y, t, 'dn');
  return S(200, L('M50 70H68') + L('M232 70H250') + L('M132 70H168') + L('M90 96L44 128') + L('M110 96L132 128') + L('M200 96L213 128') + L('M132 152V172') + L('M242 26V112H274V172', 'dash') + L('M74 26V44', 'dash') + L('M226 26V44', 'dash')
   + B(4, 4, 140, 22, 'PSU 1 + PSU 2: power') + B(156, 4, 140, 22, 'BMC + MGMT port', 'hl') + B(4, 48, 46, 44, 'RAM') + B(68, 44, 64, 52, 'CPU 1', 'ok') + B(168, 44, 64, 52, 'CPU 2', 'ok') + B(250, 48, 46, 44, 'RAM')
   + B(4, 128, 80, 24, 'NIC') + B(92, 128, 80, 24, 'HBA') + B(176, 128, 74, 24, 'NVMe') + B(92, 172, 80, 22, 'SATA/SAS disks') + B(216, 172, 80, 22, 'fans, sensors')
   + K(150, 64, 'link') + K(58, 112, 'PCIe') + K(196, 116, 'PCIe') + K(150, 166, 'cables'), 'each CPU has its own memory channels and PCIe lanes'); }
 const REQ = [['NIC', 'A web request arrives at the network card.'], ['CPU', 'The NIC hands it over PCIe to a CPU. The kernel passes it to nginx.'], ['RAM', 'nginx needs index.html. The CPU looks in RAM first: the page cache.'], ['HBA disk', 'Not in RAM? The CPU asks the HBA, and the disk reads the file.'], ['RAM CPU', 'The file is copied into RAM, so the next read is fast. The CPU builds the reply.'], ['NIC', 'The reply leaves through the NIC. A few milliseconds in all.']];
 function steps(i) { const P = { NIC: [4, 20], CPU: [80, 20], RAM: [156, 20], HBA: [80, 74], disk: [156, 74] }, on = new Set(REQ[i][0].split(' ')), seen = new Set(REQ.slice(0, i).flatMap(x => x[0].split(' ')));
  let b = `<path class="dl" d="M68 38H80M144 38H156M112 56V74M144 92H156" fill="none"/>`; for (const [k, [x, y]] of Object.entries(P)) { const c = on.has(k) ? 'hl' : seen.has(k) ? 'ok' : ''; b += `<rect class="db ${c}" x="${x}" y="${y}" width="64" height="36" rx="6"/>` + T(x + 32, y + 22, k, 'dt ' + c); }
  return S(116, b + T(264, 98, `${i + 1} of ${REQ.length}`, 'dk'), REQ[i][1]); }
 const ok = t => ({ t, s: 'ok' }), bad = t => ({ t, s: 'bad' }), hl = t => ({ t, s: 'hl' }), dash = t => ({ t, s: 'dash' }), lab = t => ({ t, s: 'lab' });
 const fstab = (what, sub) => grid([{ c: [{ t: what, w: 2.6, sub: 'what' }, { t: '/data', w: 1.3, sub: 'where' }, { t: 'xfs', sub: 'type' }, { t: 'defaults', w: 1.6, sub: 'options' }, { t: '0', w: .5, sub: 'dump' }, { t: '0', w: .5, sub: 'fsck' }] }], sub);
 const D = {
  'hw1/conn': conn,
  // ---- Files, users, permissions
  'files/Finding files': () => chain(['find /etc', '-name "*.conf"', '-mtime -1', 'list'], [], 'find walks the tree and keeps what matches every test'),
  'files/Finding text, and saving output': () => chain(['grep ERROR app.log', '> errors.txt'], ['-'], '> replaces the file, >> adds to it, 2> saves the errors'),
  'users/Where accounts live': () => grid([{ c: [{ t: 'mei', sub: 'name' }, { t: 'x', w: .5, sub: 'pw' }, { t: '1001', sub: 'UID' }, { t: '1001', sub: 'GID' }, { t: '/home/mei', w: 1.8, sub: 'home' }, { t: '/bin/bash', w: 1.8, sub: 'shell' }] }], 'one line of /etc/passwd. The password itself is in /etc/shadow'),
  'users2/Passwords have dates': () => chain(['changed', 'max 90 days', 'warn 7 days', 'expired ✗'], [], 'chage -l mei shows all the dates'),
  'perm/Three kinds of people': () => perm('rwxr-x---', 'mei', 'devs', '', 'r=4 w=2 x=1: rwx=7, r-x=5, ---=0, so 750'),
  'perm2/A shared directory': () => perm('rwxrws---', 'root', 'devs', '', 'setgid (2770): new files here get the group devs'),
  'perm3/One more user, or one more group': () => grid([{ k: 'owner', c: ['mei  rwx'] }, { k: 'group', c: ['devs  r-x'] }, { k: 'ACL', c: [hl('user:ana  rw-')] }, { k: 'others', c: ['---'] }], 'an ACL gives one more user or group its own rights. ls -l shows a + at the end'),
  'archive/Two different jobs': () => chain(['many files', 'tar: one .tar', 'gzip: .tar.gz ✓'], [], 'tar packs, gzip makes it smaller. tar -czf does both'),
  'archive2/Compressing one file': () => grid([{ k: 'gzip', c: [{ f: .35, t: '.gz' }], rest: 'fast' }, { k: 'bzip2', c: [{ f: .28, t: '.bz2' }], rest: 'slower' }, { k: 'xz', c: [{ f: .22, t: '.xz', s: 'ok' }], rest: 'slowest, smallest' }], 'the bar is the size left of the same file'),
  // ---- System
  'proc/Signals': () => grid([{ k: 'TERM 15', c: [ok('asks to stop: cleans up first ✓')] }, { k: 'HUP 1', c: ['reload the settings'] }, { k: 'KILL 9', c: [bad('stops at once, no clean-up ✗')] }], 'kill sends TERM unless you name another signal', 70),
  'proc/Nice values': () => grid([{ c: [hl('-20 first'), { t: '0 default', w: 1 }, { t: '19 last', w: 1 }], join: true }], 'lower nice gets the CPU first. Only root may go below 0'),
  'svc/Services are units': () => grid([{ c: [lab(''), lab('active (now)'), lab('inactive')], h: 14, sp: 2 }, { c: [lab('enabled'), ok('runs ✓ boot ✓'), 'boot ✓ only'] }, { c: [lab('disabled'), 'until reboot', bad('off ✗')] }], 'enable is for boot, start is for now. enable --now does both'),
  'svc2/Targets': () => chain(['sysinit', 'multi-user: text', 'graphical: desktop'], [], 'systemctl set-default multi-user.target'),
  'sched/cron: again and again': () => grid([{ c: [{ t: '30', sub: 'minute' }, { t: '2', sub: 'hour' }, { t: '*', sub: 'day' }, { t: '*', sub: 'month' }, { t: '1-5', sub: 'weekday' }, { t: '/usr/local/bin/backup', w: 3.4, sub: 'command' }] }], 'at 02:30, Monday to Friday'),
  'sched2/at: one time only': () => chain(['at 17:00', 'queued: atq', 'runs once ✓']),
  'sched2/systemd timers': () => chain(['backup.timer', 'backup.service', 'runs ✓'], [], 'the timer starts the service of the same name'),
  'logs/The journal': () => chain(['kernel, services', 'systemd-journald', 'journalctl'], [], 'journalctl -u sshd, -p err, -b, -f'),
  'logs2/Keeping the journal': () => grid([{ k: '/run/log/journal', c: [bad('lost at reboot ✗')] }, { k: '/var/log/journal', c: [ok('kept ✓')] }], 'mkdir /var/log/journal, then restart systemd-journald', 108),
  'logs2/rsyslog': () => chain(['journald', 'rsyslog', '/var/log/messages'], [], 'rsyslog writes the plain text files in /var/log'),
  'soft/Packages and dnf': () => chain(['dnf install httpd', 'repositories', 'rpm + dependencies ✓'], [], 'rpm alone installs one file and stops at a missing dependency'),
  'soft2/A .repo file, line by line': () => grid([{ c: [{ t: '[baseos]', sub: 'id' }, { t: 'baseurl=http://...', w: 3, sub: 'where' }, { t: 'gpgcheck=1', w: 2, sub: 'check signatures' }] }], 'one .repo file in /etc/yum.repos.d per source'),
  'time/chrony': () => chain(['NTP server', 'chronyd', 'system clock ✓'], [], 'chronyc sources shows which server it follows'),
  'perf/Four things can run out': () => grid([{ c: ['CPU', 'memory', 'disk', 'network'] }, { c: [lab('top'), lab('free -h'), lab('iostat'), lab('ss')], h: 14 }], 'find which one is full before you change anything'),
  'perf/Read the load': () => grid([{ k: 'CPUs', c: [{ f: .5, t: '2 CPUs' }] }, { k: 'load', c: [{ f: 1, t: '4.0: 2 processes waiting ✗', s: 'bad' }] }], 'load above the number of CPUs means work is waiting'),
  'lsof/Files, and why umount is busy': () => chain(['vim (PID 2210)', 'file in /data', 'umount: busy ✗'], [], 'lsof /data or fuser -vm /data shows who'),
  'text/One tool, one job': () => chain(['grep', 'cut -d: -f1', 'sort', 'uniq -c'], [], 'each one reads the output of the one before'),
  // ---- Storage
  'fs/From disk to directory': () => chain(['/dev/vdb', 'vdb1', 'XFS', '/data ✓'], [], 'disk, partition, filesystem, mount point'),
  'fs/A line in fstab': () => fstab('UUID=5c1e...', 'blkid shows the UUID'),
  'fs/Test before you reboot': () => chain(['edit fstab', 'mount -a ✓', 'findmnt', 'reboot'], [], 'a mistake found now is easy. At boot it means emergency mode'),
  'lvm/The problem with partitions': () => grid([{ k: 'vdb', c: [{ f: .7, t: 'vdb1 /data full ✗', s: 'bad' }, { f: .3, t: 'vdb2' }] }], 'a partition cannot grow past the one after it'),
  'lvm/Three layers': () => lvm({ fs: ['XFS /data'], lv: ['lv_data', .6, 'free'], vg: ['vg_lab'], pv: ['/dev/vdb + /dev/vdc'], note: 'disks join a group, volumes are cut from it' }),
  'lvm/Extents': () => grid([{ k: 'vg_lab', c: Array.from({ length: 12 }, (_, i) => i < 5 ? hl('') : i < 8 ? ok('') : dash('')), h: 18 }, { c: [hl('lv_data 5 PE'), ok('lv_logs 3 PE'), dash('free 4')], h: 18 }], 'a group is made of extents, 4 MiB each by default'),
  'lvm/Names of a volume': () => grid([{ c: ['/dev/vg_lab/lv_data'] }, { c: ['/dev/mapper/vg_lab-lv_data'] }], 'two names, the same volume'),
  'lvm2/The whole way': () => chain(['pvcreate', 'vgcreate', 'lvcreate', 'mkfs', 'fstab ✓']),
  'lvm3/Grow a volume': () => grid([{ k: 'LV', c: [{ f: .5, t: '1 GiB' }, { f: .25, t: '+1G', s: 'hl' }] }, { k: 'FS', c: [{ f: .5, t: 'XFS' }, { f: .25, t: '+1G', s: 'hl' }] }], '-r grows the filesystem with the volume'),
  'lvm3/Forgot -r?': () => lvm({ fs: ['XFS 1G', .5, 'not used'], lv: ['lv_data 2 GiB', 1, '', 1], vg: ['vg_lab'], pv: ['/dev/vdb'], bad: 'FS', note: 'xfs_growfs /data fills the gap' }),
  'lvm3/The group is full': () => lvm({ lv: ['lv_data'], vg: ['vg_lab: VFree 0 ✗'], pv: ['/dev/vdb'], bad: 'VG', extra: 'add a disk: pvcreate + vgextend', note: 'then lvextend works again' }),
  'lvm3/Shrink a volume': () => grid([{ k: 'ext4', c: [{ f: .5, t: 'can shrink', s: 'ok' }] }, { k: 'XFS', c: [{ f: 1, t: 'cannot shrink ✗', s: 'bad' }] }], 'lvreduce -r shrinks the ext4 filesystem first'),
  'lvm4/Snapshots': () => grid([{ k: 'lvdata', c: ['A', hl('B new'), 'C', 'D'] }, { k: 'snapshot', c: [dash(''), { t: 'B old', s: 'ok' }, dash(''), dash('')] }], 'the snapshot keeps only the blocks that changed after it'),
  'lvm4/Replace a disk while it runs': () => chain(['vdb: old', 'pvmove', 'vdc: new ✓'], [], 'then vgreduce and pvremove the old disk'),
  'lvm4/Take it all down': () => chain(['umount', 'lvremove', 'vgremove', 'pvremove'], [], 'the opposite order of building it. Remove the fstab line too'),
  'lvm5/Promise more than you have': () => grid([{ k: 'promised', c: ['thin1 10G', 'thin2 10G', 'thin3 10G'] }, { k: 'pool', c: [{ f: .5, t: 'real: 15 GiB', s: 'hl' }] }], 'thin volumes take space only when data is written'),
  'lvm5/The risk': () => grid([{ k: 'pool', c: [{ f: 1, t: 'Data% 100 ✗', s: 'bad' }] }], 'a full pool stops every thin volume in it. Watch lvs'),
  'swap/What swap is': () => grid([{ k: 'RAM', c: [{ f: 1, t: 'full', s: 'bad' }] }, { k: 'swap', c: [{ f: .3, t: 'idle pages', s: 'hl' }] }], 'swap is disk used as slow memory'),
  'vdo/What VDO does': () => grid([{ k: 'written', c: ['A', 'A', 'B', 'A'] }, { k: 'stored', c: [{ f: .5, t: 'A  B', s: 'ok' }] }], 'the same block is stored once, then compressed'),
  'vdo/Real and virtual size': () => grid([{ k: 'virtual', c: [{ f: 1, t: '50 GiB: the filesystem sees this' }] }, { k: 'real', c: [{ f: .2, t: '10G', s: 'hl' }], rest: 'on disk' }], 'virtual is a promise. Watch the real space'),
  'strat/What Stratis is': () => grid([{ k: 'fs', c: ['fs1', 'fs2', 'fs3'] }, { k: 'pool', c: [hl('pool1')] }, { k: 'disks', c: ['/dev/vdb', '/dev/vdc'] }], 'one pool, thin XFS filesystems in it'),
  'strat2/The pool is the real space': () => grid([{ k: 'df fs1', c: [{ f: 1, t: 'Size 1 TiB: looks huge' }] }, { k: 'pool', c: [{ f: .85, t: 'Used 85%', s: 'bad' }] }], 'stratis pool list shows the truth'),
  // ---- RAID
  'raid1/Many disks as one': () => grid([{ c: [lab('sdb'), lab('sdc'), lab('sdd')], h: 12, sp: 2 }, { k: 'RAID 0', c: ['A1', 'A2', 'A3'] }, { k: 'RAID 1', c: ['A', ok('A copy'), dash('')] }, { k: 'RAID 5', c: ['A1', 'A2', hl('parity')] }], 'parity moves from disk to disk, and rebuilds any one lost disk'),
  'raid1/How much space?': () => grid([{ k: 'RAID 1', c: [{ f: .25, t: '4 TB', s: 'ok' }] }, { k: 'RAID 5', c: [{ f: .75, t: '12 TB', s: 'ok' }] }, { k: 'RAID 6', c: [{ f: .5, t: '8 TB', s: 'ok' }] }, { k: 'RAID 10', c: [{ f: .5, t: '8 TB', s: 'ok' }] }], 'out of 16 TB: four disks of 4 TB (RAID 1: two)'),
  'raid1/Hardware or software RAID': () => grid([{ k: 'card', c: ['disks', 'RAID card', 'Linux: sda'], join: true }, { k: 'mdadm', c: ['disks', 'Linux', hl('/dev/md0')], join: true }], 'with a card, Linux sees one disk'),
  'raid2/The whole way': () => chain(['sdb sdc sdd', '/dev/md0', 'XFS', '/data ✓']),
  'raid2/Watch it build': () => grid([{ k: 'new RAID 5', c: [ok('sdb U'), ok('sdc U'), hl('sdd _')] }], '[UU_] at first: the parity is being written', 72),
  'raid2/A spare from the start': () => grid([{ k: 'md1', c: [ok('sde'), ok('sdf'), dash('spare (S)')] }], 'it waits until a disk fails'),
  'raid3/Spot it': () => grid([{ k: 'md0', c: [ok('sdb U'), bad('sdc (F) ✗'), ok('sdd U')] }, { c: [lab('[3/2] [U_U]: degraded, still working')], h: 14 }]),
  'raid3/Replace the disk': () => chain(['--remove sdc', 'swap the disk', '--add sde ✓']),
  'raid3/Watch the rebuild': () => grid([{ k: 'sdb', c: [{ f: 1, t: 'data', s: 'ok' }] }, { k: 'sdd', c: [{ f: 1, t: 'data', s: 'ok' }] }, { k: 'sde', c: [{ f: .4, t: 'rebuild 40%', s: 'hl' }] }], 'the new disk fills from the other two'),
  'raid3/Add a hot spare': () => chain(['sdb fails ✗', 'spare sdf', 'rebuild ✓'], [], 'no one has to be there'),
  'raid4/Save the array': () => grid([{ k: 'in conf', c: ['ARRAY line', 'boot', ok('/dev/md0 ✓')], join: true }, { k: 'not in it', c: [dash('nothing'), 'boot', bad('/dev/md127 ✗')], join: true }]),
  'raid4/Mount it at boot': () => fstab('UUID=f508...', 'the filesystem UUID, from blkid /dev/md0'),
  'raid4/Get told when a disk fails': () => chain(['disk fails', 'mdmonitor', 'mail to root ✓']),
  'raid4/Take an array apart': () => chain(['umount', '--stop', '--zero-superblock'], [], 'then the fstab and mdadm.conf lines'),
  // ---- Network, SSH, NFS, SELinux, containers
  'net/Device and connection': () => grid([{ k: 'connection', c: [hl('profile: IP, gateway, DNS')] }, { k: 'device', c: ['enp1s0: the card'] }], 'you change the profile with nmcli, then bring it up', 76),
  'net2/A static address': () => grid([{ c: [{ t: '10.0.0.5/24', w: 1.4, sub: 'ipv4.addresses' }, { t: '10.0.0.1', sub: 'ipv4.gateway' }, { t: '10.0.0.10', sub: 'ipv4.dns' }] }], 'and ipv4.method manual'),
  'fw/Two sets of rules': () => grid([{ k: 'runtime', c: ['now: lost at reload'] }, { k: 'permanent', c: [ok('saved: needs --reload')] }], '--permanent, then firewall-cmd --reload', 70),
  'fw2/Zones': () => chain(['packet', 'zone public', 'ssh http ✓'], [], 'each interface or source is in one zone'),
  'ssh/How keys work': () => grid([{ k: 'client', c: [hl('private key')] }, { k: 'server', c: [ok('public key in authorized_keys')] }], 'the private key never leaves the client'),
  'ssh/Permissions matter': () => perm('rwx------', 'mei', 'mei', '', '~/.ssh 700, authorized_keys 600, or the key is ignored'),
  'ssh2/Where settings live': () => grid([{ k: 'read 1st', c: [hl('sshd_config.d/01-mine.conf')] }, { k: '2nd', c: ['sshd_config.d/50-redhat.conf'] }, { k: 'last', c: ['sshd_config'] }], 'the first value sshd reads wins'),
  'ssh3/Reload safely': () => chain(['sshd -t ✓', 'reload', 'test a new login', 'close the old'], []),
  'nfs/Sharing a directory': () => chain(['server: /srv/share', 'network', 'client: /mnt/share']),
  'nfs3/autofs: mount when needed': () => chain(['cd /home/remote/mei', 'autofs', 'mounted ✓'], [], 'nothing is mounted until you open the name'),
  'selinux2/Every file has a label': () => se('httpd_t', 'httpd_sys_content_t', true, 'the policy says which process label may use which file label'),
  'selinux/Three modes': () => grid([{ k: 'enforcing', c: [ok('blocks and logs')] }, { k: 'permissive', c: ['only logs'] }, { k: 'disabled', c: [bad('off ✗')] }], 'setenforce 0 switches to permissive until reboot', 70),
  'selinux3/Which fix?': () => grid([{ k: 'file', c: ['restorecon: wrong label'] }, { k: 'port', c: ['semanage port: new port'] }, { k: 'feature', c: ['setsebool -P: allow it'] }]),
  'cont/Image and container': () => chain(['image: template', 'podman run', 'container: running ✓']),
  'cont4/A container as a service': () => chain(['.container file', 'systemd unit', 'starts at boot ✓'], [], 'Quadlet turns the file into a unit'),
  // ---- Hardware
  'hw3/Channels': () => grid([{ k: 'channel A', c: [ok('A1'), dash('A2')] }, { k: 'channel B', c: [ok('B1'), dash('B2')] }, { k: 'channel C', c: [hl('C1 next'), dash('C2')] }, { k: 'channel D', c: [hl('D1 next'), dash('D2')] }], 'fill slot 1 of every channel first'),
  'hw3/Matching and ECC': () => grid([{ k: 'DIMM 1', c: [{ f: 1, t: '3200 MT/s' }] }, { k: 'DIMM 2', c: [{ f: .83, t: '2666 MT/s' }] }, { k: 'both run', c: [{ f: .83, t: '2666 MT/s ✗', s: 'bad' }] }], 'mixed DIMMs run at the slowest speed'),
  'hw3/Checking from Linux': () => grid([{ c: [ok('A1 16G'), dash('A2 empty'), ok('B1 16G'), dash('B2 empty')] }], 'dmidecode -t memory, one block per slot'),
  'hw4/SATA, SAS, NVMe': () => grid([{ k: 'SATA HDD', c: [{ f: .04, t: '' }], rest: '~200 MB/s' }, { k: 'SATA SSD', c: [{ f: .08, t: '' }], rest: '~550 MB/s' }, { k: 'SAS SSD', c: [{ f: .17, t: '' }], rest: '~1.2 GB/s' }, { k: 'NVMe', c: [{ f: 1, t: '~7 GB/s', s: 'ok' }] }], 'NVMe sits on the PCIe bus, without a disk controller'),
  'hw4/Which bay is sdc?': () => grid([{ k: 'bays', c: ['0', hl('1 WX72K7Q2'), '2', '3'] }, { k: 'Linux', c: ['sdb', hl('sdc'), 'sdd', dash('')] }], 'match the serial, not the order'),
  'hw6/Power budget': () => grid([{ k: 'PSU 800W', c: [{ f: .51, t: 'CPUs 410W' }, { f: .25, t: 'rest 200W' }], rest: 'headroom' }], 'each PSU must carry the whole load alone'),
  'hw6/Airflow': () => chain(['cold aisle', 'front: disks', 'fans, CPUs', 'back: hot aisle']),
  'hw6/Racks': () => grid([{ k: 'U 40-41', c: [hl('2U server')], h: 32 }, { k: 'U 39', c: ['1U switch'], h: 16 }, { k: 'U 38', c: [dash('blank panel')], h: 16 }, { k: 'U 1-2', c: ['UPS'], h: 32 }], '1U is 4.45 cm. Blank panels keep the airflow right'),
  'hw7/From power on to Linux': () => chain(['POST', 'UEFI', 'GRUB', 'kernel', 'systemd ✓'], [], 'a fault at each step looks different'),
  'hw7/Boot order': () => grid([{ c: [ok('1 disk'), '2 network PXE', '3 USB'], join: true }], 'one-time boot (often F11) changes it once'),
  'hw7/The BMC saves trips': () => chain(['your laptop', 'MGMT port', 'BMC ✓', 'server, even off']),
  'fw3/Zone or policy': () => grid([{ k: 'zone', c: ['internet', ok('the server')], join: true }, { k: 'policy', c: ['zone A', hl('the server'), 'zone B'], join: true }], 'a zone: traffic to the server. A policy: traffic through it'),
  'fw3/The way of one packet': () => chain(['phone 10.66.0.2', 'awg0: wireguard', 'wgToWan ✓', 'NAT: 203.0.113.10', 'enp1s0: public'], [], 'masquerade lets the reply find its way back'),
  'fw3/Two things must be on': () => grid([{ c: [ok('ip_forward = 1'), ok('policy + masquerade')], join: true }], 'the kernel passes packets on; the firewall lets them out'),
  'hw8/What is in it?': () => grid([{ k: 'CPU', c: ['lscpu'], h: 18 }, { k: 'PCIe', c: ['lspci'], h: 18 }, { k: 'disks', c: ['lsblk'], h: 18 }, { k: 'memory', c: ['dmidecode -t memory'], h: 18 }, { k: 'USB', c: ['lsusb'], h: 18 }]),
 };
 const f = k => { try { return D[k]?.() || '' } catch (e) { return '' } };
 for (const l of typeof LESSONS !== 'undefined' ? LESSONS : []) l.cards = l.cards.map(c => { const n = c.indexOf('\n'), k = l.id + '/' + c.slice(3, n < 0 ? undefined : n).trim(); return D[k] && !c.includes('@art') && !c.includes('@dg') ? c.replace('\n', '\n@dg ' + k + '\n') : c });
 f.D = D; f.steps = steps; f.REQ = REQ; return f;
})();
