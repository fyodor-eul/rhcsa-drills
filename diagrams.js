// "What happened" diagrams for Feed cards, shown after answering.
// Renderers: chain (boxes joined left to right), lvm (stack, disk at the bottom), usage (bar),
// perm (rwx grid), se (SELinux labels), cron (when a job runs), cpu (load per core).
// A box label ending in ✗ is drawn as broken, ending in ✓ as fine. Links: '-' plain, 'x' blocked, '.' missing.
const DIAG = (() => {
 const E = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
 const T = (x, y, t, c = 'dt', a = 'middle', mw) => { const n = [...String(t)].length, f = mw ? Math.min(10, mw / (n * 0.61)) : 0; return `<text class="${c}" x="${x}" y="${y}" text-anchor="${a}"${f && f < 10 ? ` style="font-size:${f.toFixed(1)}px"` : ''}>${E(t)}</text>`; };
 const fits = (t, w) => [...String(t)].length * 0.61 * 7 <= w;
 const S = (h, b, note) => { const L = note ? wrap(note, 50) : []; return `<svg class="dsvg" viewBox="0 0 300 ${h + L.length * 13 + (L.length ? 5 : 0)}" role="img" aria-label="${E(note || 'diagram')}">${b}${L.map((l, i) => T(150, h + 12 + i * 13, l, 'dn')).join('')}</svg>`; };
 const st = t => /✗$/.test(t) ? 'bad' : /✓$/.test(t) ? 'ok' : '';
 const wrap = (t, n) => { const w = String(t).split(' '), L = ['']; for (const x of w) { if ((L[L.length - 1] + ' ' + x).trim().length > n && L[L.length - 1]) L.push(x); else L[L.length - 1] = (L[L.length - 1] + ' ' + x).trim(); } return L.slice(0, 3); };

 function chain(nodes, links = [], note) { const n = nodes.length, gap = 14, w = (300 - 8 - gap * (n - 1)) / n, h = 64;
  let b = '';
  nodes.forEach((t, i) => { const x = 4 + i * (w + gap), L = wrap(t, Math.max(6, Math.floor(w / 6.2))); b += `<rect class="db ${st(t)}" x="${x}" y="8" width="${w}" height="${h - 16}" rx="6"/>` + L.map((l, j) => T(x + w / 2, 8 + (h - 16) / 2 - (L.length - 1) * 6 + j * 12 + 4, l, 'dt ' + st(t), 'middle', w - 8)).join('');
   if (i < n - 1) { const k = links[i] || '-', x1 = x + w, x2 = x1 + gap; b += `<path class="dl ${k === 'x' ? 'bad' : k === '.' ? 'dash' : ''}" d="M${x1} ${h / 2}H${x2}"/>`; } });
  return S(h, b, note); }

 function lvm({ fs, lv, vg, pv, bad = '', extra, note }) { // each: [label, fraction 0..1, text]
  const rows = [['FS', fs], ['LV', lv], ['VG', vg], ['PV', pv]].filter(r => r[1]); let b = '', y = 6;
  for (const [k, r] of rows) { const [txt, f = 1, unused] = r, W = 206 * f; b += T(4, y + 13, k, 'dk', 'start') + `<rect class="db ${bad === k ? 'bad' : r[3] ? 'ok' : ''}" x="90" y="${y}" width="${W}" height="18" rx="3"/>` + (W < 206 ? `<rect class="db dash" x="${90 + W}" y="${y}" width="${206 - W}" height="18" rx="3"/>${unused && fits(unused, 206 - W) ? T(90 + W + (206 - W) / 2, y + 13, unused, 'dt dim', 'middle', 206 - W - 6) : ''}` : '') + (W > 0 ? T(90 + W / 2, y + 13, txt, 'dt ' + (bad === k ? 'bad' : r[3] ? 'ok' : ''), 'middle', Math.max(W - 6, 40)) : T(193, y + 13, txt, 'dt dim', 'middle', 200)); y += 26; }
  if (extra) { b += `<rect class="db dash" x="90" y="${y}" width="206" height="18" rx="3"/>` + T(193, y + 13, extra, 'dt dim'); y += 26; }
  return S(y, b, note); }

 function usage(label, parts, note) { // parts: [[fraction, text, kind]]
  let b = T(4, 18, label, 'dk', 'start'), x = 70; for (const [f, t, k] of parts) { const w = 226 * f; if (w <= 0) continue; b += `<rect class="db ${k || ''}" x="${x}" y="6" width="${w}" height="20" rx="3"/>` + (fits(t, w - 4) ? T(x + w / 2, 20, t, 'dt ' + (k || ''), 'middle', w - 6) : ''); x += w; }
  if (x < 296) b += `<rect class="db" x="${x}" y="6" width="${296 - x}" height="20" rx="3"/>`; return S(32, b, note); }

 function perm(mode, owner, group, mark, note) { // mode like rw-r--r-- ; mark: 'owner'|'group'|'others'
  const who = [['owner', owner], ['group', group], ['others', '']]; let b = ['r', 'w', 'x'].map((c, i) => T(128 + i * 50, 12, c, 'dk')).join('');
  who.forEach(([w, n], r) => { const y = 18 + r * 26; b += T(4, y + 14, w + (n ? ' ' + n : ''), 'dt', 'start'); for (let i = 0; i < 3; i++) { const c = mode[r * 3 + i], on = c !== '-'; const sp = /[sStT]/.test(c); b += `<rect class="db ${on ? 'ok' : ''} ${mark === w && i === 0 && !on ? 'bad' : ''}" x="${110 + i * 50}" y="${y}" width="36" height="20" rx="4"/>` + T(128 + i * 50, y + 14, sp ? c : on ? '✓' : (mark === w && i === 0 ? '✗' : ''), 'dt ' + (on ? 'ok' : 'bad')); } if (mark === w) b += T(266, y + 14, '←', 'dt bad', 'start'); });
  return S(98, b, note); }

 function se(proc, obj, ok, note) { const b = `<rect class="db" x="4" y="8" width="120" height="40" rx="6"/>${T(64, 25, 'process', 'dk')}${T(64, 40, proc, 'dt', 'middle', 112)}<path class="dl ${ok ? '' : 'bad'}" d="M124 28H176"/>${T(150, 22, ok ? 'allowed ✓' : 'denied ✗', 'dt ' + (ok ? 'ok' : 'bad'))}<rect class="db ${ok ? 'ok' : 'bad'}" x="176" y="8" width="120" height="40" rx="6"/>${T(236, 25, 'target', 'dk')}${T(236, 40, obj, 'dt ' + (ok ? 'ok' : 'bad'), 'middle', 112)}`; return S(56, b, note); }

 function cron(expr) { const [mi, ho, dom, mon, dow] = expr.split(/\s+/), D = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  let b = '', note;
  if (mi.startsWith('*/')) { const n = +mi.slice(2); for (let m = 0; m < 60; m++) b += `<rect class="db ${m % n === 0 ? 'ok' : ''}" x="${4 + m * 4.9}" y="8" width="4" height="22" rx="1"/>`; b += T(4, 44, ':00', 'dk', 'start') + T(150, 44, ':30', 'dk') + T(296, 44, ':59', 'dk', 'end'); note = `every ${n} minutes, every hour`; return S(50, b, note); }
  const at = `${String(ho).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
  if (dow !== '*') { D.forEach((d, i) => { const on = String(dow).split(',').map(Number).includes((i + 1) % 7); b += `<rect class="db ${on ? 'ok' : ''}" x="${4 + i * 42}" y="8" width="38" height="30" rx="4"/>` + T(23 + i * 42, 27, d, 'dt ' + (on ? 'ok' : '')); }); note = `at ${at} on the marked day`; return S(44, b, note); }
  if (dom !== '*') { for (let d = 1; d <= 31; d++) b += `<rect class="db ${d === +dom ? 'ok' : ''}" x="${4 + ((d - 1) % 16) * 18.5}" y="${8 + Math.floor((d - 1) / 16) * 22}" width="16" height="18" rx="2"/>` + (d === +dom ? T(12 + ((d - 1) % 16) * 18.5, 21 + Math.floor((d - 1) / 16) * 22, d, 'dt ok') : ''); note = `at ${at} on day ${dom} of every month`; return S(54, b, note); }
  for (let h = 0; h < 24; h++) b += `<rect class="db ${h === +ho ? 'ok' : ''}" x="${4 + h * 12.2}" y="8" width="11" height="22" rx="1"/>`; return S(36, b, `every day at ${at}`); }

 function cpu(cores, who, note) { let b = ''; cores.forEach((p, i) => { const y = 6 + i * 26; b += T(4, y + 14, 'CPU' + i, 'dk', 'start') + `<rect class="db" x="50" y="${y}" width="246" height="18" rx="3"/><rect class="db ${p > 90 ? 'bad' : 'ok'}" x="50" y="${y}" width="${2.46 * p}" height="18" rx="3"/>` + T(173, y + 13, `${p}% ${who || ''}`, 'dt ' + (p > 90 ? 'bad' : 'ok')); }); return S(6 + cores.length * 26, b, note); }

 // Hand-written cards
 const M = {
  o1: () => usage('/', [[1, '17G used, 20K free', 'bad']], 'nothing left for new writes'),
  o2: () => chain(['boot', 'systemd', 'httpd failed ✗'], ['-', 'x'], 'disabled: it will not start at the next boot either'),
  o3: () => chain(['server', 'enp1s0 UP ✓', 'no IP ✗', 'network'], ['-', 'x', '.'], 'the link works, but nothing to talk with'),
  o4: () => chain(['server', 'enp1s0 DOWN ✗', 'switch'], ['-', '.'], 'no link: check the cable, then the port'),
  o5: () => perm('rw-------', 'root', 'root', 'others', 'apache falls under others: chmod 644 lets it read'),
  o6: () => se('httpd_t', 'user_home_t', false, 'restorecon gives it httpd_sys_content_t'),
  o7: () => chain(['access', 'SELinux checks', 'logged ✓', 'allowed'], ['-', '-', '-'], 'Permissive logs denials but blocks nothing'),
  o8: () => usage('memory', [[0.96, '3.6Gi used', 'bad']], 'only 150Mi left and no swap: the OOM killer is next'),
  o9: () => cpu([100, 100], '', 'load 8 on 2 CPUs: about 4 tasks for each core'),
  o10: () => chain(['/dev/vdb1', 'mounted ro ✗', '/data'], ['-', 'x'], 'read-only: check fstab and the journal'),
  o11: () => chain(['mei\'s key', '~/.ssh too open ✗', 'sshd refuses'], ['-', 'x'], 'chmod 700 ~/.ssh, 600 authorized_keys'),
  o12: () => chain(['client', 'server2 ✓', ':22 nothing listens ✗'], ['-', 'x'], 'refused: the host answered, sshd did not'),
  o13: () => chain(['client', 'firewalld rejects ✗', 'sshd ✓'], ['x', '.'], 'host-prohibited shows up as No route to host'),
  o14: () => chain(['mei', 'not in wheel ✗', 'sudo'], ['x', '.'], 'usermod -aG wheel mei'),
  o15: () => chain(['password ✓', 'account expired ✗', 'login'], ['-', 'x'], 'the account and the password expire separately'),
  o16: () => chain(['other host', '127.0.0.1:80 only ✗', 'httpd'], ['x', '-'], 'Listen 80 listens on every address'),
  o17: () => lvm({ fs: ['XFS 507M', 0.5, 'unused'], lv: ['mylv 1 GiB', 1, '', 1], vg: ['myvg'], pv: ['/dev/vdb'], bad: 'FS', note: 'xfs_growfs /data fills the gap' }),
  o18: () => lvm({ lv: ['mylv'], vg: ['myvg: VFree 0 ✗'], pv: ['/dev/vdb'], bad: 'VG', extra: 'add a disk: pvcreate + vgextend', note: 'the VG is full' }),
  o19: () => cron('0 2 * * 1'), o20: () => cron('30 4 1 * *'), o21: () => cron('*/15 * * * *'),
  o22: () => perm('rwxrws---', 'root', 'devs', '', 's in the group x spot: new files get the group devs'),
  o23: () => perm('rwxrwxrwt', 'root', 'root', '', 't in the others x spot: only owners delete their files'),
  o24: () => chain(['firmware', 'GRUB', 'kernel', 'systemd', 'graphical ✓'], ['-', '-', '-', '-'], 'set-default multi-user.target for text mode'),
  o25: () => chain(['chronyd inactive ✗', 'clock drifts'], ['x'], 'timedatectl set-ntp true'),
  o26: () => chain(['profile enp1s0', 'no device ✗', 'network'], ['x', '.'], 'nmcli con up enp1s0'),
  o27: () => chain(['server', 'gateway ✓', '8.8.8.8 ✓', 'DNS names ✗'], ['-', '-', 'x'], 'routes work, names do not'),
  o28: () => chain(['server', 'local net ✓', 'no gateway ✗', 'internet'], ['-', 'x', '.'], 'add ipv4.gateway'),
  o29: () => usage('/var', [[0.21, 'files 2.1G', ''], [0.79, 'deleted, still open ✗', 'bad']], 'lsof +L1 finds who holds them'),
  o30: () => se('httpd_t', 'user_home_t', false, 'boolean httpd_enable_homedirs is off'),
  b1: () => chain(['rm -rf /*', 'every top folder ✗', 'system gone'], ['-', 'x'], 'the space turned it into two targets'),
  b3: () => chain(['sshd masked ✗', 'next reboot', 'no remote login'], ['x', '.']),
  b5: () => chain(['you, over SSH', 'port 22 closed ✗', 'sshd'], ['x', '.'], 'after the reload, you are locked out'),
  b6: () => chain(['fstab: all lines', '> replaces ✗', '1 line, no root'], ['-', 'x'], 'next boot fails: use >>'),
  b7: () => chain(['fstab: all lines', '>> appends ✓', 'all lines + /data'], ['-', '-']),
  b8: () => chain(['mei: devs, wheel?', '-G replaces ✗', 'mei: wheel only'], ['-', 'x'], 'use -aG to keep her groups'),
  b9: () => chain(['mei: devs', '-aG adds ✓', 'mei: devs, wheel'], ['-', '-']),
  b10: () => chain(['/dev/zero', 'first MB of vda ✗', 'no partition table'], ['-', 'x']),
  b18: () => lvm({ fs: ['XFS 2 GiB ✗', 1], lv: ['cut to 500M ✗', 0.25, 'gone'], vg: ['myvg'], pv: ['/dev/vdb'], bad: 'LV', note: 'XFS cannot shrink: the LV is cut under it' }),
  b19: () => lvm({ fs: ['XFS grows too ✓', 1, '', 1], lv: ['mylv +1G ✓', 1, '', 1], vg: ['myvg'], pv: ['/dev/vdb'], note: '-r grows the filesystem with the LV' }),
  b23: () => chain(['you, over SSH', 'rescue: no network ✗', 'console only'], ['x', '-']),
  b29: () => chain(['you, over SSH', 'enp1s0 down ✗', 'session lost'], ['x', '.']),
  b37: () => usage('memory', [[0.95, 'used', 'bad']], 'swap must come back into RAM: no room left'),
  b38: () => perm('rwsr-xr-x', 'root', 'root', '', 's on vim: anyone runs it as root'),
  b39: () => perm('rwxrws---', 'root', 'devs', '', 'new files get the group devs'),
  p1: () => se('httpd_t', 'port 8080 ✗', false, 'semanage port -a -t http_port_t -p tcp 8080'),
  p2: () => chain(['fstab: vdc1 ✗', 'data.mount failed', 'real disk: vdb1'], ['x', '.'], 'use the UUID from blkid'),
  p3: () => lvm({ lv: ['mylv'], vg: ['myvg: VFree 0 ✗'], pv: ['/dev/vdb'], bad: 'VG', extra: '/dev/vdc: pvcreate + vgextend', note: 'then lvextend -r works' }),
  p4: () => chain(['client key ✓', '~/.ssh 775 ✗', 'sshd refuses'], ['-', 'x'], 'chmod 700 /home/mei/.ssh'),
  p5: () => chain(['client', 'firewalld no http ✗', 'httpd *:80 ✓'], ['x', '.'], 'only the firewall is in the way'),
  p6: () => chain(['server', 'network ✓', 'DNS .99 ✗', 'should be .10'], ['-', 'x', '.']),
  p7: () => usage('/var', [[0.21, 'files 2.1G'], [0.79, 'debug.log deleted, java holds it ✗', 'bad']], 'restart java, or empty it via /proc'),
  p8: () => chain(['cron starts it ✓', 'short PATH ✗', 'command not found'], ['-', 'x'], 'use the full path in the crontab'),
  p9: () => se('httpd_t', 'admin_home_t', false, 'mv kept the /root label: restorecon'),
  p10: () => chain(['mei: devs', 'usermod -G wheel ✗', 'mei: wheel only'], ['-', 'x'], 'usermod -aG devs mei'),
  p11: () => chain(['chronyd', 'server .1 ✗', 'never answers'], ['x', '.'], 'point it at 192.168.100.10'),
  p12: () => chain(['fstab ro ✗', 'mounted ro', 'writes fail'], ['-', 'x']),
  p13: () => chain(['systemctl start', 'masked ✗', 'httpd'], ['x', '.'], 'unmask, then start'),
  p14: () => chain(['LV made ✓', 'fstab ✓', 'not turned on ✗'], ['-', '-'], 'swapon -a'),
  p15: () => chain(['server', 'local net ✓', 'no gateway ✗', 'internet'], ['-', 'x', '.']),
  p16: () => chain(['host :80 ✗', 'rootless: below 1024', 'container :8080'], ['x', '-'], 'use a port of 1024 or more'),
  p17: () => chain(['mei logs out', 'Linger=no ✗', 'user services stop'], ['-', 'x'], 'loginctl enable-linger mei'),
  p18: () => perm('rw-r--r--', 'mei', 'mei', 'group', 'group is mei, not devs: no setgid on the folder'),
  p19: () => chain(['journald', 'no /var/log/journal ✗', 'kept in RAM only'], ['-', 'x'], 'mkdir it: logs survive reboots'),
  p20: () => cpu([99, 98], 'compress.sh', 'renice -n 19 lets others go first'),
  p21: () => chain(['/etc', 'tar strips /', 'etc/ in the archive ✓'], ['-', '-'], 'extracts under -C, never over /etc by accident'),
  p22: () => chain(['root, password', 'passwords off ✗', 'key only for root'], ['x', '-']),
  p23: () => chain(['curl', ':80 refused', 'httpd failed', 'line 42 typo ✗'], ['x', '-', '-'], 'DocumentRot → DocumentRoot'),
  p24: () => chain(['/mnt/nfs/fun', 'map: funn ✗', 'export: fun ✓'], ['-', 'x'], 'fix the map, reload autofs'),
 };

 // Cards made from drills: read the command
 function fromCmd(s) { const k = s.trim().split(/\s+/), c = k[0];
  try {
   if (c === 'lvextend' || c === 'lvresize') { const r = k.includes('-r') || k.includes('--resizefs'), sz = (k[k.indexOf('-L') + 1] || k[k.indexOf('-l') + 1] || '').replace(/^\+/, '+'), dev = k[k.length - 1], lv = dev.split('/').pop(), vg = dev.split('/')[2];
    return lvm({ fs: [r ? 'filesystem grows ✓' : 'filesystem: not yet', r ? 1 : 0.55, r ? '' : 'grow it next', r], lv: [`${lv} ${sz} ✓`, 1, '', 1], vg: [vg || 'VG'], pv: ['PV / disk'], note: r ? '-r grows both in one step' : 'without -r, run xfs_growfs or resize2fs' }); }
   if (c === 'lvcreate') { const n = k[k.indexOf('-n') + 1], sz = k[k.indexOf('-L') + 1] || k[k.indexOf('-l') + 1], vg = k[k.length - 1]; return lvm({ fs: ['no filesystem yet', 0, 'mkfs next'], lv: [`${n} ${sz} ✓`, 0.5, 'free', 1], vg: [vg], pv: ['PV / disk'], note: 'next: mkfs, then mount' }); }
   if (c === 'vgcreate') return lvm({ vg: [`${k[1]} ✓`, 1, '', 1], pv: [k.slice(2).join(' ')], note: 'the PVs are pooled into one VG' });
   if (c === 'pvcreate') return lvm({ pv: [`${k.slice(1).join(' ')} ✓`, 1, '', 1], note: 'a PV is ready to join a VG' });
   if (c === 'tar' && /^-?[a-z]*c/.test(k[1] || '')) { const z = /z/.test(k[1]) ? 'gzip' : /j/.test(k[1]) ? 'bzip2' : /J/.test(k[1]) ? 'xz' : ''; return chain([k.slice(3).join(' ') || 'files', 'tar', ...(z ? [z] : []), k[2].split('/').pop() + ' ✓'], [], 'f names the archive: it comes right after the letters'); }
   if (c === 'tar' && /x/.test(k[1] || '')) { const C = k.indexOf('-C'); return chain([k[2] || 'archive', 'tar x', (C > 0 ? k[C + 1] : 'current folder') + ' ✓'], [], C > 0 ? '-C picks where it unpacks' : 'it unpacks into the current folder'); }
   if (c === 'chmod' && /^[0-7]{3,4}$/.test(k[1])) { const d = k[1].slice(-3), m = [...d].map(x => { x = +x; return (x & 4 ? 'r' : '-') + (x & 2 ? 'w' : '-') + (x & 1 ? 'x' : '-'); }).join(''); return perm(m, '', '', '', `chmod ${k[1]}: ${m}`); }
   if (c === 'podman' && k.includes('-p')) { const [h, ct] = (k[k.indexOf('-p') + 1] || ':').split(':'); return chain(['client', `host :${h}`, `container :${ct} ✓`], [], 'host port first, container port second'); }
   if (c === 'firewall-cmd') { const a = k.find(x => /^--add-(service|port)=/.test(x)); if (a) return chain(['client', `firewalld: ${a.split('=')[1]} ✓`, 'server'], [], k.includes('--permanent') ? '--permanent: reload to apply now' : 'runtime only: lost at reload unless made permanent'); }
   if (c === 'systemctl' && k[1] === 'enable') return chain(['boot', 'systemd', `${k[k.length - 1]} ✓`], [], k.includes('--now') ? '--now also starts it right away' : 'starts at the next boot; start it now too');
   if (c === 'systemctl' && k[1] === 'set-default') return chain(['firmware', 'kernel', 'systemd', `${k[2]} ✓`], [], 'used at every boot from now on');
   if (c === 'setsebool') return se('the service', `${k[k.length - 2]} ${k[k.length - 1]} ✓`, true, k.includes('-P') ? '-P keeps it after a reboot' : 'lost at reboot without -P');
   if (c === 'semanage' && k[1] === 'port') return se('the service', `port ${k[k.length - 1]} ✓`, true, 'the port now has the right type');
   if (c === 'restorecon') return se('the service', 'default label ✓', true, 'labels go back to what the policy expects');
  } catch (e) { }
  return ''; }

 return { R: { T, S, E, st, wrap, chain, lvm, usage, perm, se, cron, cpu }, forCard(k) { if (k.t === 'o' || k.t === 'x' || k.t === 'p') return M[k.v.id]?.() || ''; if (k.t === 'b' || k.t === 'f' || k.t === 'k') return fromCmd(k.v.s || ''); return ''; }, M, fromCmd };
})();
