// LVM labs on the Storage card: grow, add a disk, shrink, snapshot, exact sizes. Each one uses both XFS and ext4.
{
const GB = 2 ** 30, MB = 2 ** 20;
const lab = o => LABS.push({ sim: true, goals: {}, req: [], d: 'Storage', ...o });
const V = (S, vg, lv) => { const g = S.vgs?.[vg], l = g?.lvs.find(x => x.name === lv); return l ? { g, l, gib: l.n * g.ext / GB, fs: l.fs } : null };
const dm = (vg, lv) => '/dev/mapper/' + vg.replace(/-/g, '--') + '-' + lv.replace(/-/g, '--');
const on = (S, dir, vg, lv) => S.mounts.some(m => m.dir === dir && m.src === dm(vg, lv));
const near = (x, a, b) => x >= a - .05 && x <= b + .05;
const saw = (S, re) => (S.hist || []).some(c => re.test(c));
// Build the starting server with real commands, then forget them, so the history and the clock start clean.
const build = (S, cmds, files = []) => { for (const c of cmds) { S.run(c); if (S.pending) S.run('y') } S.run('systemctl daemon-reload'); for (const [p, c, sz] of files) { S.write(p, c); if (sz) S.look(p).node.sz = sz } S.hist = []; S.umHit = new Set(); S.watchUm = true };
const same = (S, files) => files.every(([p, c]) => S.read(p) === c);
// Remember every filesystem that was unmounted, for the labs that must stay online.
const um0 = CMD.umount; CMD.umount = function (a, io, n) { const before = this.watchUm ? this.mounts.map(m => m.dir) : null, r = um0.call(this, a, io, n); if (before) for (const d of before) if (!this.mounts.some(m => m.dir === d)) this.umHit.add(d); return r };

// ---- 1: grow two full filesystems while they are in use
{
  const F = [['/data/README', 'Customer database. Do not delete.\n'], ['/logs/notes.txt', 'Logs of the app. Kept for 90 days.\n']];
  lab({ id: 'l-grow', host: 'files01', t: 'LVM: grow /data and /logs online', w: 'lvextend -r grows the volume and its filesystem in one step, while it stays mounted. It works for XFS and ext4 alike. By hand, XFS grows with xfs_growfs MOUNTPOINT, ext4 with resize2fs DEVICE.',
    text: '/data (XFS) and /logs (ext4) are almost full. Their volume group, vgdata, still has free space.\nGrow /data by 2 GiB and /logs by 1 GiB, without unmounting them. Every file must stay.',
    setup: S => emptyDisks(S, 1, 10),
    after: S => build(S, ['pvcreate /dev/vdb', 'vgcreate vgdata /dev/vdb', 'lvcreate -n data -L 3G vgdata', 'lvcreate -n logs -L 2G vgdata', 'mkfs.xfs /dev/vgdata/data', 'mkfs.ext4 /dev/vgdata/logs', 'mkdir -p /data /logs', "echo '/dev/vgdata/data /data xfs defaults 0 0' >> /etc/fstab", "echo '/dev/vgdata/logs /logs ext4 defaults 0 0' >> /etc/fstab", 'mount -a'], [...F, ['/data/app.db', 'db\n', 2.85 * GB], ['/logs/app.log', 'log\n', 1.82 * GB]]),
    checks: [
      ['vgdata/data is 5 GiB, and /data (XFS) grew with it', S => { const v = V(S, 'vgdata', 'data'); return !!v && near(v.gib, 5, 5) && v.fs?.type === 'xfs' && near(v.fs.sz, 5, 5) }],
      ['vgdata/logs is 3 GiB, and /logs (ext4) grew with it', S => { const v = V(S, 'vgdata', 'logs'); return !!v && near(v.gib, 3, 3) && v.fs?.type === 'ext4' && near(v.fs.sz, 3, 3) }],
      ['Both stayed mounted the whole time', S => on(S, '/data', 'vgdata', 'data') && on(S, '/logs', 'vgdata', 'logs') && !S.umHit?.has('/data') && !S.umHit?.has('/logs')],
      ['Every file is still there', S => same(S, F)]],
    steps: [[S => saw(S, /^\s*(df|vgs|vgdisplay|lvs|lsblk)\b/), 'Look first: how full are they, what filesystem is each, and how much room is left in vgdata?', 'df -Th /data /logs\nvgs vgdata'],
      [S => { const v = V(S, 'vgdata', 'data'); return !!v && near(v.fs?.sz || 0, 5, 9) }, '-r resizes the filesystem too. Without it, the volume grows but df still shows the old size: then run xfs_growfs /data.', 'lvextend -r -L +2G vgdata/data'],
      [S => { const v = V(S, 'vgdata', 'logs'); return !!v && near(v.fs?.sz || 0, 3, 9) }, 'The same command works for ext4. By hand it would be resize2fs /dev/vgdata/logs: the device, not the mount point.', 'lvextend -r -L +1G vgdata/logs'],
      [S => saw(S, /^\s*df\b/) && near(V(S, 'vgdata', 'logs')?.fs?.sz || 0, 3, 9) && near(V(S, 'vgdata', 'data')?.fs?.sz || 0, 5, 9), 'Check that both filesystems show the new size.', 'df -h /data /logs']] });
}

// ---- 2: the group is full too: add a disk first
{
  const F = [['/srv/app/config.yml', 'port: 8080\nworkers: 4\n']];
  lab({ id: 'l-vgfull', host: 'app01', t: 'LVM: the group is full, add a disk', w: 'When the volume group has no free extents, lvextend fails. Make the new disk a physical volume, add it to the group with vgextend, then grow the volume.',
    text: '/srv/app (ext4) is almost full, and its volume group vgapp has no free space left. A new empty disk, /dev/vdc, is installed.\nGrow /srv/app by 8 GiB, without unmounting it. Every file must stay.',
    setup: S => emptyDisks(S, 2, 10),
    after: S => build(S, ['pvcreate /dev/vdb', 'vgcreate vgapp /dev/vdb', 'lvcreate -n app -l 100%FREE vgapp', 'mkfs.ext4 /dev/vgapp/app', 'mkdir -p /srv/app', "echo '/dev/vgapp/app /srv/app ext4 defaults 0 0' >> /etc/fstab", 'mount -a'], [...F, ['/srv/app/data.bin', 'bin\n', 9.4 * GB]]),
    checks: [
      ['/dev/vdc is a physical volume in vgapp', S => { const g = S.vgs?.vgapp; return !!g && S.pvs().some(p => p.path === '/dev/vdc' && g.pvs.includes(p.pv.uuid)) }],
      ['vgapp/app grew by 8 GiB, and /srv/app (ext4) with it', S => { const v = V(S, 'vgapp', 'app'); return !!v && v.gib >= 17.9 && v.fs?.type === 'ext4' && v.fs.sz >= 17.9 }],
      ['/srv/app stayed mounted, and mounts at boot', S => on(S, '/srv/app', 'vgapp', 'app') && !S.umHit?.has('/srv/app')],
      ['Every file is still there', S => same(S, F)]],
    steps: [[S => saw(S, /^\s*(vgs|vgdisplay|pvs|lsblk|df)\b/), 'Look first: VFree 0 means there is no room in the group.', 'vgs vgapp\nlsblk'],
      [S => S.pvs().some(p => p.path === '/dev/vdc'), 'Make the new disk a physical volume.', 'pvcreate /dev/vdc'],
      [S => { const g = S.vgs?.vgapp; return !!g && S.pvs().some(p => p.path === '/dev/vdc' && g.pvs.includes(p.pv.uuid)) }, 'Add it to the group. lvextend before this fails: insufficient free space.', 'vgextend vgapp /dev/vdc'],
      [S => (V(S, 'vgapp', 'app')?.fs?.sz || 0) >= 17.9, 'Grow the volume and its ext4 filesystem in one step.', 'lvextend -r -L +8G vgapp/app\ndf -h /srv/app']] });
}

// ---- 3: no free space and no new disk: shrink one volume to grow the other
{
  const A = [['/archive/2025/report.pdf', 'pdf\n', 0.6 * GB], ['/archive/index.txt', 'Old reports, one folder a year.\n']], D = [['/db/orders.db', 'db\n', 3.5 * GB], ['/db/README', 'Orders database.\n']];
  lab({ id: 'l-shrink', host: 'db02', t: 'LVM: shrink ext4 to grow XFS', w: 'ext4 can shrink, but only when it is unmounted: lvreduce -r checks it, shrinks the filesystem, then the volume. XFS cannot shrink at all: lvreduce refuses. Free the space on ext4, then give it to XFS with lvextend -r.',
    text: '/db (XFS) is almost full. Its volume group vgsrv has no free space, and there is no new disk. /archive (ext4) is mostly empty.\nShrink /archive to 2 GiB, and give all the space that frees to /db. Every file must stay, and both must mount at boot.',
    setup: S => emptyDisks(S, 1, 10),
    after: S => build(S, ['pvcreate /dev/vdb', 'vgcreate vgsrv /dev/vdb', 'lvcreate -n archive -L 6G vgsrv', 'lvcreate -n db -l 100%FREE vgsrv', 'mkfs.ext4 /dev/vgsrv/archive', 'mkfs.xfs /dev/vgsrv/db', 'mkdir -p /archive /db', "echo '/dev/vgsrv/archive /archive ext4 defaults 0 0' >> /etc/fstab", "echo '/dev/vgsrv/db /db xfs defaults 0 0' >> /etc/fstab", 'mount -a', 'mkdir -p /archive/2025'], [...A, ...D]),
    checks: [
      ['vgsrv/archive is 2 GiB, still ext4, with its files', S => { const v = V(S, 'vgsrv', 'archive'); return !!v && near(v.gib, 2, 2) && v.fs?.type === 'ext4' && v.fs.sz <= v.gib + .01 && same(S, A) }],
      ['vgsrv/db has all the freed space, and /db (XFS) grew with it', S => { const v = V(S, 'vgsrv', 'db'); return !!v && v.gib >= 7.9 && v.fs?.type === 'xfs' && v.fs.sz >= 7.9 && S.vgInfo(v.g).free === 0 }],
      ['/db still has its files', S => same(S, D)],
      ['Both are mounted, also after a reboot', S => on(S, '/archive', 'vgsrv', 'archive') && on(S, '/db', 'vgsrv', 'db')]],
    steps: [[S => saw(S, /^\s*(df|vgs|vgdisplay|lvs|lsblk)\b/), 'Look first: which one is XFS, which is ext4, and is there free space in vgsrv?', 'df -Th /db /archive\nvgs vgsrv'],
      [S => !on(S, '/archive', 'vgsrv', 'archive') || near(V(S, 'vgsrv', 'archive')?.gib || 0, 0, 2), 'ext4 shrinks only while it is unmounted. (lvreduce on /db, the XFS one, would fail: XFS cannot shrink.)', 'umount /archive'],
      [S => near(V(S, 'vgsrv', 'archive')?.gib || 9, 0, 2) && (V(S, 'vgsrv', 'archive')?.fs?.sz || 9) <= 2.01, 'Shrink the filesystem and the volume together. Without -r the volume shrinks under the filesystem and cuts off data.', 'lvreduce -r -L 2G vgsrv/archive'],
      [S => on(S, '/archive', 'vgsrv', 'archive') && near(V(S, 'vgsrv', 'archive')?.gib || 9, 0, 2), 'Mount it again.', 'mount /archive'],
      [S => (V(S, 'vgsrv', 'db')?.fs?.sz || 0) >= 7.9, 'Give all the free space to /db. -l +100%FREE means every free extent.', 'lvextend -r -l +100%FREE vgsrv/db\ndf -h /db /archive']] });
}

// ---- 4: snapshot before a risky change, then roll back
{
  const OLD = '<h1>Shop</h1>\n<p>Open 9 to 18.</p>\n', CONF = 'theme=classic\n';
  const lc0 = CMD.lvcreate; CMD.lvcreate = function (a, io, n) { const r = lc0.call(this, a, io, n); if (this.snapLab && !r && (a.includes('-s') || a.includes('--snapshot')) && V(this, 'vgweb', 'site_pre')?.l.snap && this.snapAt == null) this.snapAt = this.read('/srv/site/index.html') === OLD; return r };
  lab({ id: 'l-snap', host: 'web02', t: 'LVM: snapshot, break, roll back', w: 'A snapshot keeps the volume as it was. To look inside an XFS snapshot, mount it read-only with nouuid: it has the same UUID as the original. lvconvert --merge rolls the volume back; with the volume in use, the merge happens at its next activation.',
    text: 'An upgrade will change the web site in /srv/site (XFS). First take a snapshot of vgweb/site named site_pre, 500 MiB.\nThen play the bad upgrade: echo broken > /srv/site/index.html\nLook at the old page in the snapshot (read-only, at /mnt/pre), then roll /srv/site back to the snapshot.',
    setup: S => { emptyDisks(S, 1, 10); S.snapLab = true },
    after: S => build(S, ['pvcreate /dev/vdb', 'vgcreate vgweb /dev/vdb', 'lvcreate -n site -L 2G vgweb', 'mkfs.xfs /dev/vgweb/site', 'mkdir -p /srv/site', "echo '/dev/vgweb/site /srv/site xfs defaults 0 0' >> /etc/fstab", 'mount -a'], [['/srv/site/index.html', OLD], ['/srv/site/app.conf', CONF]]),
    checks: [
      ['site_pre was taken while the page was still good', S => S.snapAt === true],
      ['index.html is the old page again', S => S.read('/srv/site/index.html') === OLD && S.read('/srv/site/app.conf') === CONF && saw(S, /lvconvert\s+(.*\s)?(--merge|-M)\b/)],
      ['The snapshot is merged and gone', S => !!S.vgs?.vgweb && !V(S, 'vgweb', 'site_pre') && saw(S, /lvconvert\s+(.*\s)?(--merge|-M)\b/)],
      ['/srv/site is mounted, also after a reboot', S => on(S, '/srv/site', 'vgweb', 'site')]],
    steps: [[S => saw(S, /^\s*(lvs|vgs|vgdisplay|df)\b/), 'Look first: a snapshot needs free space in the group.', 'lvs vgweb\nvgs vgweb'],
      [S => S.snapAt != null, '-s makes a snapshot of vgweb/site. -L is room for the changes made after it.', 'lvcreate -s -n site_pre -L 500M vgweb/site'],
      [S => S.read('/srv/site/index.html') !== OLD || saw(S, /lvconvert/), 'Now the bad upgrade.', 'echo broken > /srv/site/index.html'],
      [S => saw(S, /^\s*mount\s+.*nouuid/) || saw(S, /lvconvert/), 'XFS refuses a second filesystem with the same UUID: nouuid allows it, ro keeps the snapshot as it is.', 'mkdir -p /mnt/pre\nmount -o ro,nouuid /dev/vgweb/site_pre /mnt/pre\ncat /mnt/pre/index.html\numount /mnt/pre'],
      [S => saw(S, /lvconvert\s+(.*\s)?(--merge|-M)\b/), 'Roll back. /srv/site is in use, so the merge waits for the next activation.', 'lvconvert --merge vgweb/site_pre'],
      [S => !V(S, 'vgweb', 'site_pre') && S.read('/srv/site/index.html') === OLD, 'Close and reopen the volume, so the merge happens now (a reboot does it too).', 'umount /srv/site\nlvchange -an vgweb/site\nlvchange -ay vgweb/site\nmount /srv/site\ncat /srv/site/index.html']] });
}

// ---- 5: exact sizes, the RHCSA way
{
  const E = 16 * MB, uuidAt = (S, dir, vg, lv) => { const u = V(S, vg, lv)?.fs?.uuid; return !!u && S.fstab().some(e => e && !e.bad && e.dir === dir && (e.src === 'UUID=' + u || e.src === 'UUID="' + u + '"')) };
  lab({ id: 'l-exact', host: 'stor01', t: 'LVM: exact sizes, by UUID', w: 'vgcreate -s sets the extent size. lvcreate -l counts extents, -L takes a size, and -l 100%FREE takes what is left. blkid gives the UUID for fstab.',
    text: 'A new empty disk, /dev/vdb, is installed.\nMake the volume group vgexact on it, with 16 MiB extents. In it make db, exactly 20 extents, formatted ext4, mounted at /srv/db, and files, all the space that is left, formatted XFS, mounted at /srv/files.\nMount both by UUID, also after a reboot.',
    setup: S => emptyDisks(S, 1, 10),
    checks: [
      ['vgexact is on /dev/vdb with 16 MiB extents', S => { const g = S.vgs?.vgexact; return !!g && g.ext === E && S.pvs().some(p => p.path === '/dev/vdb' && g.pvs.includes(p.pv.uuid)) }],
      ['db: 20 extents, ext4, at /srv/db', S => { const v = V(S, 'vgexact', 'db'); return !!v && v.l.n === 20 && v.fs?.type === 'ext4' && on(S, '/srv/db', 'vgexact', 'db') }],
      ['files: all the rest, XFS, at /srv/files', S => { const v = V(S, 'vgexact', 'files'); return !!v && S.vgInfo(v.g).free === 0 && v.fs?.type === 'xfs' && on(S, '/srv/files', 'vgexact', 'files') }],
      ['/etc/fstab mounts both by UUID', S => uuidAt(S, '/srv/db', 'vgexact', 'db') && uuidAt(S, '/srv/files', 'vgexact', 'files')]],
    steps: [[S => !!S.vgs?.vgexact, '-s 16M sets the extent size. It cannot easily change later.', 'pvcreate /dev/vdb\nvgcreate -s 16M vgexact /dev/vdb'],
      [S => V(S, 'vgexact', 'db')?.l.n === 20, '-l 20 is 20 extents: 320 MiB here. -L 20 would be 20 MiB.', 'lvcreate -n db -l 20 vgexact'],
      [S => !!V(S, 'vgexact', 'files') && S.vgInfo(S.vgs.vgexact).free === 0, '100%FREE takes every extent that is left.', 'lvcreate -n files -l 100%FREE vgexact'],
      [S => V(S, 'vgexact', 'db')?.fs?.type === 'ext4' && V(S, 'vgexact', 'files')?.fs?.type === 'xfs', 'One of each.', 'mkfs.ext4 /dev/vgexact/db\nmkfs.xfs /dev/vgexact/files'],
      [S => saw(S, /^\s*(blkid|lsblk\s+.*-\w*f)/), 'The UUIDs, for fstab.', 'blkid /dev/vgexact/db /dev/vgexact/files'],
      [S => uuidAt(S, '/srv/db', 'vgexact', 'db') && uuidAt(S, '/srv/files', 'vgexact', 'files'), 'Each line: UUID=..., the mount point, the type, defaults 0 0. blkid -s UUID -o value prints only the UUID, so the shell can put it in the line for you. Typing it by hand works too.', 'mkdir -p /srv/db /srv/files\necho "UUID=$(blkid -s UUID -o value /dev/vgexact/db) /srv/db ext4 defaults 0 0" >> /etc/fstab\necho "UUID=$(blkid -s UUID -o value /dev/vgexact/files) /srv/files xfs defaults 0 0" >> /etc/fstab'],
      [S => on(S, '/srv/db', 'vgexact', 'db') && on(S, '/srv/files', 'vgexact', 'files'), 'Mount them from fstab, as at boot.', 'systemctl daemon-reload\nmount -a\ndf -Th /srv/db /srv/files']] });
}

// ---- 6: move a whole volume group to a new disk, while it is in use
{
  const M = [['/srv/mail/inbox/1.eml', 'From: boss\nSubject: hi\n'], ['/srv/mail/store.db', 'db\n', 2.2 * GB]], H = [['/srv/shared/plan.txt', 'Q1 plan\n'], ['/srv/shared/video.mp4', 'mp4\n', 1.3 * GB]];
  const pvsOf = (S, vg) => { const g = S.vgs?.[vg]; return g ? S.pvs().filter(p => g.pvs.includes(p.pv.uuid)).map(p => p.path).sort() : [] };
  lab({ id: 'l-move', host: 'mail01', t: 'Move a VG to a new disk, online', w: 'pvmove copies every extent off a disk while the volumes stay mounted and in use. Then vgreduce takes the empty disk out of the group, and pvremove wipes its LVM label.',
    text: 'The disk /dev/vdb is old and must go. It holds the volume group vgdata, with /srv/mail (XFS) and /srv/shared (ext4), which people use all day. A new disk, /dev/vdc, is installed.\nMove vgdata to /dev/vdc without unmounting anything, then take /dev/vdb out of LVM completely.',
    setup: S => emptyDisks(S, 2, 10),
    after: S => build(S, ['pvcreate /dev/vdb', 'vgcreate vgdata /dev/vdb', 'lvcreate -n mail -L 4G vgdata', 'lvcreate -n shared -L 3G vgdata', 'mkfs.xfs /dev/vgdata/mail', 'mkfs.ext4 /dev/vgdata/shared', 'mkdir -p /srv/mail /srv/shared', "echo '/dev/vgdata/mail /srv/mail xfs defaults 0 0' >> /etc/fstab", "echo '/dev/vgdata/shared /srv/shared ext4 defaults 0 0' >> /etc/fstab", 'mount -a', 'mkdir -p /srv/mail/inbox'], [...M, ...H]),
    checks: [
      ['/dev/vdb is no longer used by LVM', S => !S.pvs().some(p => p.path === '/dev/vdb')],
      ['vgdata is on /dev/vdc only', S => pvsOf(S, 'vgdata').join() === '/dev/vdc'],
      ['/srv/mail (XFS) and /srv/shared (ext4) kept their size and files', S => { const a = V(S, 'vgdata', 'mail'), b = V(S, 'vgdata', 'shared'); return !!a && !!b && near(a.gib, 4, 4) && near(b.gib, 3, 3) && a.fs?.type === 'xfs' && b.fs?.type === 'ext4' && same(S, M) && same(S, H) }],
      ['Both stayed mounted the whole time', S => on(S, '/srv/mail', 'vgdata', 'mail') && on(S, '/srv/shared', 'vgdata', 'shared') && !S.umHit?.has('/srv/mail') && !S.umHit?.has('/srv/shared')]],
    steps: [[S => saw(S, /^\s*(pvs|lvs|lsblk|vgs)\b/), 'Look first: which disk is vgdata on, and where do its volumes lie?', 'pvs\nlvs -o +devices vgdata'],
      [S => S.pvs().some(p => p.path === '/dev/vdc'), 'Make the new disk a physical volume.', 'pvcreate /dev/vdc'],
      [S => pvsOf(S, 'vgdata').includes('/dev/vdc'), 'Add it to the group, so the data has somewhere to go.', 'vgextend vgdata /dev/vdc'],
      [S => saw(S, /^\s*pvmove\b/) || !pvsOf(S, 'vgdata').includes('/dev/vdb'), 'Move every extent off /dev/vdb. The volumes stay mounted; it only takes time.', 'pvmove /dev/vdb /dev/vdc'],
      [S => !pvsOf(S, 'vgdata').includes('/dev/vdb'), 'The old disk is empty now. Take it out of the group.', 'vgreduce vgdata /dev/vdb'],
      [S => !S.pvs().some(p => p.path === '/dev/vdb'), 'Wipe its LVM label, so nothing thinks it still belongs somewhere.', 'pvremove /dev/vdb\npvs']] });
}

// ---- 7: move /var/www to its own disk, keeping owners, modes and SELinux labels
{
  const F = [['/var/www/html/index.html', '<h1>Shop</h1>\n<p>Open 9 to 18.</p>\n', 'root', 'root', 0o644], ['/var/www/html/css/site.css', 'h1 { color: teal }\n', 'root', 'root', 0o644], ['/var/www/html/uploads/photo.jpg', 'jpg\n', 'webdev', 'webdev', 0o640]];
  const mt = S => S.mounts.find(m => m.dir === '/var/www'), uuidOf = (S, src) => { const t = S.blk?.(src); return (t?.part || t?.d)?.fs?.uuid || (S.lvAt?.(src) && (() => { for (const g of Object.values(S.vgs || {})) for (const l of g.lvs) if ('/dev/mapper/' + g.name.replace(/-/g, '--') + '-' + l.name.replace(/-/g, '--') === src) return l.fs?.uuid })()) };
  const page = S => { const h = (S.hist || []).length, j = (S.journal || []).length; let o = ''; try { o = stripAnsi(S.run('curl -s http://localhost/').join('')) } catch {} S.hist.length = h; if (S.journal) S.journal.length = j; return /<h1>Shop<\/h1>/.test(o) };
  const walk = (S, p, f) => { const n = S.look(p).node; if (!n) return; f(p, n); if (n.k === 'd') for (const k of S.kids(p)) walk(S, p + '/' + k, f) };
  lab({ id: 'l-www', host: 'web03', t: 'Move /var/www to its own disk', w: 'Copy with rsync -aAX: -a keeps owners, modes and times, -A the ACLs, -X the SELinux labels. cp -r makes every file root-owned and unlabeled_t, and Apache answers 403. restorecon -R puts the right labels back either way.',
    text: 'The web site in /var/www fills the system disk. A new empty disk, /dev/vdb, is installed.\nMove /var/www onto it, formatted XFS and mounted at /var/www by UUID at every boot. Every file must keep its owner and mode, and the site must still work with SELinux enforcing.',
    setup: S => { emptyDisks(S, 1, 10); S.addPkg('httpd') },
    after: S => build(S, ['useradd webdev', 'mkdir -p /var/www/html/css /var/www/html/uploads', 'systemctl enable --now httpd'], F.map(f => f.slice(0, 2))) || (() => { for (const [p, , u, g, m] of F) { const n = S.look(p).node; n.u = u; n.g = g; n.m = m } const d = S.look('/var/www/html/uploads').node; d.u = 'webdev'; d.g = 'webdev'; d.m = 0o2775 })(),
    checks: [
      ['/var/www is its own XFS disk, mounted by UUID at boot', S => { const m = mt(S); if (!m || m.type !== 'xfs' || m.fs === S.root) return false; const u = uuidOf(S, m.src); return !!u && S.fstab().some(e => e && !e.bad && e.dir.replace(/\/$/, '') === '/var/www' && (e.src === 'UUID=' + u || e.src === 'UUID="' + u + '"')) }],
      ['Every file is there, with its owner and mode', S => !!mt(S) && F.every(([p, c, u, g, m]) => { const n = S.look(p).node; return n && S.read(p) === c && n.u === u && n.g === g && (n.m & 0o7777) === m }) && ((S.look('/var/www/html/uploads').node?.m || 0) & 0o7777) === 0o2775],
      ['The SELinux labels are right', S => { if (!mt(S)) return false; let ok = true; walk(S, '/var/www/html', (p, n) => { if (n.z !== 'httpd_sys_content_t') ok = false }); return ok }],
      ['The site works, with SELinux enforcing', S => !!mt(S) && S.se === 'Enforcing' && page(S)]],
    steps: [[S => saw(S, /^\s*(ls\s+-\w*Z|ls\s+-\w*l|df|lsblk)\b/), 'Look first: owners, modes and labels, so you can compare them later.', 'ls -lZ /var/www/html\nlsblk'],
      [S => { const t = S.blk?.('/dev/vdb'); return !!(t?.part || t?.d)?.fs }, 'One filesystem on the whole disk. A partition, or LVM, works too.', 'mkfs.xfs /dev/vdb'],
      [S => S.mounts.some(m => m.dir === '/mnt/new') || !!mt(S), 'Mount it somewhere else first, to copy onto it.', 'mkdir -p /mnt/new\nmount /dev/vdb /mnt/new'],
      [S => !!mt(S) || S.look('/mnt/new/html/index.html').node?.z === 'httpd_sys_content_t', 'Copy everything, keeping owners, modes, ACLs and labels. The slash after /var/www/ copies what is inside, not the directory itself.', 'rsync -aAXv /var/www/ /mnt/new/'],
      [S => !!mt(S), 'Swap the disks: unmount the copy, mount it at /var/www. The old files stay underneath, hidden.', 'umount /mnt/new\nmount /dev/vdb /var/www'],
      [S => { const m = mt(S), u = m && uuidOf(S, m.src); return !!u && S.fstab().some(e => e && e.dir === '/var/www' && e.src.includes(u)) }, 'Mount it at every boot, by UUID.', 'echo "UUID=$(blkid -s UUID -o value /dev/vdb) /var/www xfs defaults 0 0" >> /etc/fstab\nsystemctl daemon-reload'],
      [S => !!mt(S) && page(S), 'Make sure every label is right, then test the site.', 'restorecon -Rv /var/www\ncurl http://localhost/']] });
}
}
