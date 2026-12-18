// Tasks and manual pages from Fyodor's RHCSA notes. Loaded after core.js.
{
Object.assign(DEF, {
  pvs: {}, vgs: {}, vgextend: {}, vgreduce: {}, vgrename: {}, lvrename: {}, vgremove: { l: { yes: 'y' } }, lvremove: { l: { yes: 'y' } }, pvremove: {},
  pvmove: { v: 'n', l: { name: 'n' } }, lvs: { v: 'o', l: { options: 'o' } }, lvreduce: { v: 'Ll', l: { size: 'L', extents: 'l', resizefs: 'r' } }, lvchange: { lv: ['compression', 'deduplication'] },
  lvcreate: { v: 'LnlV', l: { size: 'L', name: 'n', extents: 'l', snapshot: 's', virtualsize: 'V', thin: 'T' }, lv: ['type', 'thinpool'] },
  e2fsck: {}, 'mkfs.vfat': { v: 'Fn' }, 'mkfs.ext4': { v: 'LE' }, xfs_admin: { v: 'L' }, wipefs: { l: { all: 'a' } }, fallocate: { v: 'l', l: { length: 'l' } }, mkswap: { v: 'L' }, swapon: {}, free: {},
  stratis: { lv: ['size'] }, vdostats: {}, mkdir: { v: 'm', l: { parents: 'p', mode: 'm' } }, umount: {},
  at: { v: 'f' }, crontab: { v: 'u' }, nice: { v: 'n', l: { adjustment: 'n' } }, pkill: { v: 'ut', l: { euid: 'u', terminal: 't' } }, top: { v: 'n' },
  ssh: { v: 'pi' }, scp: { v: 'Pi' }, sftp: { v: 'Pi' }, 'ssh-copy-id': { v: 'ip' }, 'ssh-keygen': { v: 'tfCNb' },
  gzip: { l: { decompress: 'd', keep: 'k' } }, bzip2: { l: { decompress: 'd', keep: 'k' } }, xz: { l: { decompress: 'd', keep: 'k' } },
  tar: { v: 'fC', l: { create: 'c', gzip: 'z', bzip2: 'j', xz: 'J', file: 'f', extract: 'x', get: 'x', directory: 'C', verbose: 'v', list: 't', append: 'r' } },
  usermod: { v: 'uGgdslec', l: { append: 'a', groups: 'G', gid: 'g', lock: 'L', unlock: 'U', shell: 's', login: 'l', home: 'd', 'move-home': 'm', expiredate: 'e' } },
  userdel: { l: { remove: 'r' } }, groupmod: { v: 'ng', l: { 'new-name': 'n', gid: 'g' } }, groupmems: { v: 'gad', l: { group: 'g', list: 'l', add: 'a', delete: 'd' } },
  setfacl: { v: 'mx', l: { modify: 'm', remove: 'x', recursive: 'R', default: 'd', 'remove-all': 'b', 'remove-default': 'k' } }, getfacl: { l: { recursive: 'R' } },
  semanage: { v: 'tp', l: { type: 't', proto: 'p', add: 'a', delete: 'd', list: 'l', modify: 'm', locallist: 'C', deleteall: 'D' } },
  chcon: { v: 't', l: { type: 't', recursive: 'R' } }, getsebool: {}, sealert: { v: 'al', l: { analyze: 'a', lookupid: 'l' } }, ausearch: {},
  journalctl: { v: 'upno', l: { unit: 'u', priority: 'p', boot: 'b', lines: 'n', follow: 'f', reverse: 'r', output: 'o', dmesg: 'k' }, lv: ['since', 'until', 'vacuum-time', 'vacuum-size', 'vacuum-files'] },
  logrotate: { l: { force: 'f' } }, exportfs: {}, showmount: { l: { exports: 'e' } },
  'subscription-manager': { lv: ['enable', 'disable'] }, rpm: { l: { query: 'q', file: 'f', configfiles: 'c', install: 'i', erase: 'e', all: 'a', info: 'i', docfiles: 'd', requires: 'R', list: 'l' } },
  ss: { l: { tcp: 't', udp: 'u', listening: 'l', numeric: 'n', processes: 'p', extended: 'e' } }, netstat: {}, lsof: {},
  'firewall-cmd': { lv: ['add-service', 'remove-service', 'add-port', 'remove-port', 'zone', 'add-source', 'remove-source', 'change-interface', 'set-default-zone', 'new-zone', 'add-icmp-block', 'remove-icmp-block'] },
  'podman run': { v: 'pevw', l: { name: 'name', detach: 'd', publish: 'p', volume: 'v', env: 'e', interactive: 'i', tty: 't' }, lv: ['name', 'env-file', 'pod'] },
  'podman build': { v: 'tf', l: { tag: 't', file: 'f' } }, 'podman generate': { v: 'n', l: { name: 'n', files: 'f' } },
  podman: { l: { all: 'a', force: 'f', interactive: 'i', tty: 't' }, lv: ['format', 'name'] }, chronyc: {}, touch: {},
});

// The accepted commands are read from the answer text itself. alt lists other complete answers, ok lists options that may be added.
const spec = (s, ok) => s.split('\n').flatMap(split).map(c => ({ ...parse(c), ok }));
const A = (id, c, t, s, w, e = {}) => TASKS.push({ id, c, t, s, w, v: e.v, m: e.m, x: e.x && spec(e.x), a: [s, ...(e.alt || [])].map(x => spec(x, e.ok || '')) });
// A task that writes lines of a file, then may run commands.
globalThis.SPEC = spec; // incidents.js uses it too
const rx = l => new RegExp('^' + l.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s*=\s*/g, '\\s*=\\s*').replace(/\s+/g, '\\s+') + '$');
const F = (id, c, t, file, lines, after, w, e = {}) => TASKS.push({ id, c, t, s: lines.concat(after || []).join('\n'), w, v: e.v, m: e.m, x: e.x && spec(e.x), a: [after || '', ...(e.alt || [])].map(z => [...lines.map(l => ({ line: rx(l), file, cmd: '(line)' })), ...(z ? spec(z, e.ok || '') : [])]) });
const reload = x => `firewall-cmd --permanent ${x}\nfirewall-cmd --reload`;
const W = x => ({ alt: [`firewall-cmd --permanent ${x}\nfirewall-cmd ${x}`, `firewall-cmd ${x}\nfirewall-cmd --permanent ${x}`, `firewall-cmd ${x}\nfirewall-cmd --runtime-to-permanent`] });

// ---------- Users
A('u7', 'Users', 'Delete user nick together with his home directory and mail.', 'userdel -r nick', '-r removes the home directory and mail spool. Without it the files stay behind.', { ok: 'f' });
A('u8', 'Users', 'Rename the login jon to john. Do not touch the home directory yet.', 'usermod -l john jon', 'The new name comes first, right after -l. The old name is last.');
A('u9', 'Users', 'Rename the group jon to john.', 'groupmod -n john jon', '-n sets the new name. The old name is last.');
A('u10', 'Users', "Change john's home directory to /home/john and move the old contents there.", 'usermod -d /home/john -m john', '-d only edits the path. -m is what moves the files.', { v: 'getent passwd john' });
A('u11', 'Users', 'List the members of the group sysgrp.', 'groupmems -g sysgrp -l', '-g picks the group and -l lists its members.', { alt: ['getent group sysgrp'] });
A('u12', 'Users', 'Disable the account jack right now by expiring it.', 'chage -E 0 jack', 'An expiry date of 0 means 1 January 1970, so the account is already expired. This also blocks SSH key logins.', { alt: ['usermod -e 1 jack'], v: 'chage -l jack' });
A('u13', 'Users', "Lock jack's password.", 'usermod -L jack', 'This is usermod -L, not chage -L. It only blocks password logins, so SSH keys still work.', { alt: ['passwd -l jack'], v: 'passwd -S jack' });
F('u14', 'Users', 'Let user analyst run any command as any user with sudo and no password.', '/etc/sudoers.d/analyst', ['analyst ALL=(ALL) NOPASSWD: ALL'], '', 'Use visudo -f /etc/sudoers.d/analyst, so mistakes are caught before they lock you out.', { m: 'sudoers', v: 'sudo -l -U analyst' });
F('u15', 'Users', 'Let user analyst run only /usr/bin/systemctl restart httpd, as root, with no password.', '/etc/sudoers.d/analyst', ['analyst ALL=(root) NOPASSWD: /usr/bin/systemctl restart httpd'], '', 'Commands in sudoers need their full path.', { m: 'sudoers', v: 'sudo -l -U analyst' });
A('u16', 'Users', 'Set the correct mode on /etc/sudoers.d/alice.', 'chmod 440 /etc/sudoers.d/alice', 'sudoers files should be readable by owner and group only, with no write.', { alt: ['chmod 0440 /etc/sudoers.d/alice'] });
A('u17', 'Users', 'List everyone who is logged in now.', 'who', 'w also shows what they are running.', { alt: ['w'] });
A('u18', 'Users', 'Show the history of failed logins.', 'lastb', 'last shows successful logins and lastb shows failed ones.');

// ---------- Permissions
A('p4', 'Permissions', 'Set the umask of the current shell so new files get 640 and new directories get 750.', 'umask 027', '666 without 027 is 640, and 777 without 027 is 750.', { alt: ['umask 0027'], v: 'umask' });
F('p5', 'Permissions', 'Make new files created by bob readable and writable only by him, every time he opens a shell.', '/home/bob/.bashrc', ['umask 077'], '', '~/.bashrc affects one user. /etc/profile and /etc/bashrc affect everyone, and /etc/skel only affects users created later.', { m: 'umask' });
A('p6', 'Permissions', 'Show the ACL of /srv/docs and everything inside it.', 'getfacl -R /srv/docs', 'A + at the end of the ls -l mode means an ACL exists.');
A('p7', 'Permissions', 'Give group devs read and write on the existing /srv/docs and everything in it, using an ACL.', 'setfacl -R -m g:devs:rw /srv/docs', 'Use rwX instead when directories must also be entered: X adds execute only to directories and to files that are already executable.', { alt: ['setfacl -R -m g:devs:rwX /srv/docs'], v: 'getfacl /srv/docs' });
A('p8', 'Permissions', 'Set a default ACL on /srv/docs so files created there later give group devs rwX.', 'setfacl -d -m g:devs:rwX /srv/docs', 'A default ACL only affects new files. You can also write it as -m d:g:devs:rwX.', { v: 'getfacl /srv/docs' });
A('p9', 'Permissions', 'Remove the ACL entry of user alice from /srv/file1.txt.', 'setfacl -x u:alice /srv/file1.txt', '-x takes no permissions, only the entry name.');
A('p10', 'Permissions', 'Remove every ACL entry from /srv/file1.txt.', 'setfacl -b /srv/file1.txt', '-b removes all entries. -k removes only the default ones.');
A('p11', 'Permissions', 'Remove only the default ACL from the directory /srv/docs.', 'setfacl -k /srv/docs', '-k is for default entries. Add -R for subdirectories.');
A('p12', 'Permissions', 'Set the ACL mask of /srv/file1.txt to read only.', 'setfacl -m m::r /srv/file1.txt', 'The mask caps what named users, named groups and the owning group can really do.', { alt: ['setfacl -m m:r /srv/file1.txt'] });
A('p13', 'Permissions', 'Add the setgid bit to /srv/nfs/fun with a symbolic mode.', 'chmod g+s /srv/nfs/fun', 'New files then belong to the group of the directory.', { v: 'ls -ld /srv/nfs/fun' });

// ---------- Files and archives
A('f7', 'Files', 'Find everything on the system smaller than 10 MB, but skip /proc.', 'find / -path /proc -prune -o -size -10M -print', '-prune stops find going into /proc. The final -print is needed, or /proc itself is listed too.');
A('a1', 'Archives', 'Compress file.log with gzip.', 'gzip file.log', 'The result is file.log.gz and the original is gone, unless you add -k.', { ok: 'kv' });
A('a2', 'Archives', 'Decompress file.log.gz.', 'gunzip file.log.gz', 'gunzip is the same as gzip -d.', { alt: ['gzip -d file.log.gz'], ok: 'kv' });
A('a3', 'Archives', 'Compress file.log with bzip2.', 'bzip2 file.log', 'The result is file.log.bz2.', { ok: 'kv' });
A('a4', 'Archives', 'Decompress file.log.bz2.', 'bunzip2 file.log.bz2', 'bunzip2 is the same as bzip2 -d.', { alt: ['bzip2 -d file.log.bz2'], ok: 'kv' });
A('a5', 'Archives', 'Compress file.log with xz.', 'xz file.log', 'xz usually gives the smallest file, but it is the slowest.', { ok: 'kv' });
A('a6', 'Archives', 'Decompress foo.xz but keep foo.xz.', 'xz -dk foo.xz', '-d decompresses and -k keeps the input. unxz -k does the same.', { alt: ['unxz -k foo.xz'], ok: 'v' });
A('a7', 'Archives', 'Create logs.tar from the directory logs, with no compression.', 'tar -cf logs.tar logs', 'tar alone only combines files. It does not make them smaller.', { ok: 'v' });
A('a8', 'Archives', 'Create logs.tar.bz2 from the directory logs, compressed with bzip2.', 'tar -cjf logs.tar.bz2 logs', 'j is bzip2, z is gzip and J is xz.', { ok: 'v' });
A('a9', 'Archives', 'Create logs.tar.xz from the directory logs, compressed with xz.', 'tar -cJf logs.tar.xz logs', 'Capital J is xz.', { ok: 'v' });
A('a10', 'Archives', 'List the contents of etc.tar.gz without extracting it.', 'tar -tf etc.tar.gz', '-t lists. Adding z is allowed but not needed.', { ok: 'vz' });
A('a11', 'Archives', 'Append file.txt to the existing archive.tar.', 'tar -rf archive.tar file.txt', '-r only works on an uncompressed tar.', { ok: 'v' });

// ---------- Filesystems
A('fs1', 'Filesystems', 'Format /dev/vdb1 as FAT32, setting the FAT size explicitly.', 'mkfs.vfat -F 32 /dev/vdb1', 'Capital -F is the FAT size. Lowercase -f is the number of FAT copies.', { v: 'blkid /dev/vdb1' });
A('fs2', 'Filesystems', 'Label the FAT filesystem on /dev/vdb1 as MYFAT.', 'fatlabel /dev/vdb1 MYFAT', 'The device comes first, then the label.', { v: 'blkid /dev/vdb1' });
A('fs3', 'Filesystems', 'Format /dev/vdb2 as ext4.', 'mkfs.ext4 /dev/vdb2', 'mkfs -t ext4 does the same.', { alt: ['mkfs -t ext4 /dev/vdb2'] });
A('fs4', 'Filesystems', 'Label the ext4 filesystem on /dev/vdb2 as MyExt4.', 'e2label /dev/vdb2 MyExt4', 'e2label is for ext2, ext3 and ext4. tune2fs -L also works.', { alt: ['tune2fs -L MyExt4 /dev/vdb2'], v: 'blkid /dev/vdb2' });
A('fs5', 'Filesystems', 'Format /dev/vdb3 as XFS even though it already holds a filesystem.', 'mkfs.xfs -f /dev/vdb3', 'mkfs.xfs refuses to overwrite a filesystem unless you add -f.', { alt: ['mkfs -t xfs -f /dev/vdb3'] });
A('fs6', 'Filesystems', 'Label the unmounted XFS filesystem on /dev/vdb3 as MyXFS.', 'xfs_admin -L MyXFS /dev/vdb3', 'The label comes before the device here. Unmount first.', { v: 'blkid /dev/vdb3' });
A('fs7', 'Filesystems', 'Erase all filesystem and partition table signatures on /dev/sdb.', 'wipefs -a /dev/sdb', 'Without -a, wipefs only lists the signatures.', { ok: 'f' });
F('fs8', 'Filesystems', 'Mount the filesystem with the label MyXFS at /data on every boot: XFS, default options, no dump or check. Then mount everything in the file.', '/etc/fstab', ['LABEL=MyXFS /data xfs defaults 0 0'], 'mount -a', 'A label or UUID survives a change of device name.', { m: 'fstab', v: 'findmnt /data', x: 'systemctl daemon-reload' });

// ---------- LVM
A('l1', 'LVM', 'Initialise /dev/sda1 and /dev/sda2 as physical volumes in one command.', 'pvcreate /dev/sda1 /dev/sda2', '/dev/sda{1,2} is expanded by the shell to both names.', { v: 'pvs' });
A('l2', 'LVM', 'Show a one-line summary of every physical volume.', 'pvs', 'pvs, vgs and lvs are short. pvdisplay, vgdisplay and lvdisplay give details.');
A('l3', 'LVM', 'Show the full details of every volume group.', 'vgdisplay', 'Look for PE Size, Total PE and Free PE.');
A('l4', 'LVM', 'Add /dev/sdb1 to the volume group TestVG.', 'vgextend TestVG /dev/sdb1', 'vgextend adds a disk to the group. lvextend grows a volume.', { v: 'vgs', x: 'pvcreate /dev/sdb1' });
A('l5', 'LVM', 'Remove the empty physical volume /dev/sdb1 from TestVG.', 'vgreduce TestVG /dev/sdb1', 'If it still holds data, run pvmove first.', { v: 'pvs' });
A('l6', 'LVM', 'Create volume group my-vg on /dev/sdb with 8 MiB physical extents.', 'vgcreate -s 8M my-vg /dev/sdb', '-s sets the extent size. The default is 4 MiB.', { v: 'vgdisplay my-vg', x: 'pvcreate /dev/sdb' });
A('l7', 'LVM', 'Create logical volume my-lv in my-vg with a size of exactly 10 extents.', 'lvcreate -n my-lv -l 10 my-vg', 'Lowercase -l counts extents. With 8 MiB extents this is 80 MiB.', { ok: 'y', v: 'lvs' });
A('l8', 'LVM', 'Grow mylv1 in myvg by all the free space in the group, and its filesystem too.', 'lvextend -r -l +100%FREE /dev/myvg/mylv1', 'The + matters: without it you set the total size.', { v: 'lvs' });
A('l9', 'LVM', 'You grew /dev/myvg/mylv1 but forgot -r. It is XFS, mounted at /data. Grow the filesystem.', 'xfs_growfs /data', 'XFS is grown while it is mounted.', { alt: ['xfs_growfs /dev/myvg/mylv1'], v: 'df -h /data' });
A('l10', 'LVM', 'You grew /dev/myvg/mylv1 but forgot -r. It is ext4. Grow the filesystem to fill the volume.', 'resize2fs /dev/myvg/mylv1', 'With no size, resize2fs fills the device.', { v: 'df -h' });
A('l11', 'LVM', 'Shrink the unmounted ext4 volume /dev/myvg/mylv1 to 2 GiB step by step: check it, shrink the filesystem, then shrink the volume. Do not use -r.', 'e2fsck -f /dev/myvg/mylv1\nresize2fs /dev/myvg/mylv1 2G\nlvreduce -L 2G /dev/myvg/mylv1', 'Filesystem first, volume second. The other way round destroys data. XFS cannot be shrunk.', { x: 'umount /dev/myvg/mylv1' });
A('l12', 'LVM', 'Shrink the ext4 volume /dev/myvg/mylv1 to 2 GiB together with its filesystem, in one command.', 'lvreduce -r -L 2G /dev/myvg/mylv1', '-r does the check and the filesystem resize in the safe order.', { ok: 'y' });
A('l13', 'LVM', 'Create a 200 MiB snapshot of /dev/vgdata/lvdata named backup_snap.', 'lvcreate -s -L 200M -n backup_snap /dev/vgdata/lvdata', 'The size only has to hold the data that changes after the snapshot.', { v: 'lvs' });
A('l14', 'LVM', 'Mount the snapshot /dev/vgdata/backup_snap of an XFS volume read-only at /backup. The original is still mounted.', 'mount -o ro,nouuid /dev/vgdata/backup_snap /backup', 'The snapshot has the same UUID as the original, and XFS refuses duplicates without nouuid.', { alt: ['mount -o nouuid,ro /dev/vgdata/backup_snap /backup'] });
A('l15', 'LVM', 'Move all data from the physical volume /dev/sdb1 to /dev/sdc1.', 'pvmove /dev/sdb1 /dev/sdc1', 'Source first, then destination. With no destination, LVM picks any free space in the group.', { ok: 'v' });
A('l16', 'LVM', 'Move only the volume mylv from /dev/sdb1 to /dev/sdc1.', 'pvmove -n mylv /dev/sdb1 /dev/sdc1', '-n limits the move to one logical volume.', { ok: 'v' });
A('l17', 'LVM', 'List logical volumes with the usual columns, plus the devices they sit on.', 'lvs -o +devices', 'The + adds a column instead of replacing the default ones.');
A('l18', 'LVM', 'Rename the volume group vg_general to vg_specific.', 'vgrename vg_general vg_specific', 'Old name first. Update /etc/fstab if it uses the old path.');
A('l19', 'LVM', 'Rename lv_archives in vg_specific to lv_chives.', 'lvrename vg_specific/lv_archives lv_chives', 'lvrename VG OLD NEW also works.', { alt: ['lvrename vg_specific lv_archives lv_chives', 'lvrename vg_specific/lv_archives vg_specific/lv_chives'] });
A('l20', 'LVM', 'Tear down LVM on /dev/sda1 in the right order: remove TestLV in TestVG, then the group, then the physical volume.', 'lvremove TestVG/TestLV\nvgremove TestVG\npvremove /dev/sda1', 'It is the reverse of creating it. Unmount and clean fstab first.', { ok: 'yf' });
A('l21', 'LVM', 'Create a 2 GiB thin pool named ThinPool in vg_general1.', 'lvcreate -L 2G --thinpool ThinPool vg_general1', 'A thin pool holds the real space.', { alt: ['lvcreate -L 2G --thinpool vg_general1/ThinPool', 'lvcreate --type thin-pool -n ThinPool -L 2G vg_general1', 'lvcreate -L 2G -T vg_general1/ThinPool'], v: 'lvs' });
A('l22', 'LVM', 'Create a thin volume ThinLV with a virtual size of 100 GiB in the pool ThinPool of vg_general1.', 'lvcreate -V 100G --thin -n ThinLV vg_general1/ThinPool', 'Capital -V is the virtual size, which can be larger than the pool.', { alt: ['lvcreate -V 100G --thinpool ThinPool -n ThinLV vg_general1', 'lvcreate --type thin --thinpool ThinPool -n ThinLV -V 100G vg_general1'], v: 'lvs' });

// ---------- VDO
A('d1', 'VDO and Stratis', 'Create the VDO volume vdo_lv in vdo_vg, using all free space and showing a virtual size of 100 GiB.', 'lvcreate --type vdo -n vdo_lv -l 100%FREE -V 100G vdo_vg', '-l is the real space and -V the size that users see.', { v: 'vdostats --human-readable' });
A('d2', 'VDO and Stratis', 'Format /dev/vdo_vg/vdo_lv as XFS without discarding blocks first.', 'mkfs.xfs -K /dev/vdo_vg/vdo_lv', '-K skips the discard, which is slow on a large thin device.');
A('d3', 'VDO and Stratis', 'Format /dev/vdo_vg/vdo_lv as ext4 without discarding blocks first.', 'mkfs.ext4 -E nodiscard /dev/vdo_vg/vdo_lv', 'ext4 uses -E nodiscard where XFS uses -K.');
A('d4', 'VDO and Stratis', 'Turn off compression on /dev/vdo_vg/vdo_lv.', 'lvchange --compression n /dev/vdo_vg/vdo_lv', '--deduplication n works the same way.');
A('d5', 'VDO and Stratis', 'Show the space use of VDO volumes in human-readable units.', 'vdostats --human-readable', 'The saving column shows what deduplication and compression gained.');
A('d6', 'VDO and Stratis', 'Grow the VDO pool vpool0 in my_vg by 10 GiB.', 'lvextend -L +10G my_vg/vpool0', 'No -r here: a pool has no filesystem. Extend the volume on top separately.');
A('d7', 'VDO and Stratis', 'Install the two Stratis packages without a prompt, then start the service now and at boot.', 'dnf install -y stratisd stratis-cli\nsystemctl enable --now stratisd', 'The package stratis-cli gives you the stratis command.', { alt: ['dnf install -y stratis-cli stratisd\nsystemctl enable --now stratisd'] });
A('d8', 'VDO and Stratis', 'Create the Stratis pool testpool1 from /dev/sdb and /dev/sdc.', 'stratis pool create testpool1 /dev/sdb /dev/sdc', 'Disks must have no old signatures. Use wipefs -a if it complains.', { v: 'stratis pool list' });
A('d9', 'VDO and Stratis', 'Add /dev/sdd to the Stratis pool testpool1 as data space.', 'stratis pool add-data testpool1 /dev/sdd', 'add-cache would add it as a cache instead.', { v: 'stratis blockdev list' });
A('d10', 'VDO and Stratis', 'Create a Stratis filesystem testfs in testpool1 with a size of 2 GiB.', 'stratis filesystem create --size 2GiB testpool1 testfs', '--size is optional. Stratis formats it as XFS, so do not run mkfs.', { alt: ['stratis fs create --size 2GiB testpool1 testfs'], v: 'stratis filesystem list' });
A('d11', 'VDO and Stratis', 'Take a Stratis snapshot of testfs in testpool1, named testsnap.', 'stratis filesystem snapshot testpool1 testfs testsnap', 'Order: pool, source, snapshot name.', { alt: ['stratis fs snapshot testpool1 testfs testsnap'] });
A('d12', 'VDO and Stratis', 'Delete the Stratis filesystem testfs, then the pool testpool1.', 'stratis filesystem destroy testpool1 testfs\nstratis pool destroy testpool1', 'A pool can only be destroyed when it has no filesystems.', { alt: ['stratis fs destroy testpool1 testfs\nstratis pool destroy testpool1'] });
F('d13', 'VDO and Stratis', 'Mount the Stratis filesystem with UUID=1234-abcd at /strat on every boot. Use default options plus the one that waits for stratisd.service.', '/etc/fstab', ['UUID=1234-abcd /strat xfs defaults,x-systemd.requires=stratisd.service 0 0'], '', 'Without x-systemd.requires the mount can run before stratisd, and the boot fails.', { m: 'stratis' });

// ---------- Swap
A('w1', 'Swap', 'Create a 745 MiB swap file /swapfile with fallocate, set its mode, prepare it and turn it on.', 'fallocate -l 745M /swapfile\nchmod 600 /swapfile\nmkswap /swapfile\nswapon /swapfile', 'Mode 600 stops other users reading memory contents.', { alt: ['fallocate -l 745M /swapfile\nchmod 0600 /swapfile\nmkswap /swapfile\nswapon /swapfile'], ok: 'v', v: 'swapon --show' });
A('w2', 'Swap', 'Create a 745 MiB file /swapfile filled with zeros, using dd and 1 MiB blocks.', 'dd if=/dev/zero of=/swapfile bs=1M count=745', 'dd works on every filesystem. fallocate is faster.', { alt: ['dd of=/swapfile if=/dev/zero bs=1M count=745'] });
F('w3', 'Swap', 'Make /swapfile active on every boot. Use none as the mount point.', '/etc/fstab', ['/swapfile none swap defaults 0 0'], 'swapon -a', 'swapon -a turns on everything listed as swap, so it tests the line.', { m: 'fstab', v: 'swapon --show' });

// ---------- Scheduling
A('c1', 'Scheduling', 'List your own cron jobs.', 'crontab -l', '-e edits, -l lists and -r removes all of them.');
A('c2', 'Scheduling', 'Remove your whole crontab.', 'crontab -r', '-r does not ask first. -i adds a prompt.', { ok: 'i' });
F('c3', 'Scheduling', 'Run /root/backup.sh at 02:30 every Monday.', 'the crontab', ['30 2 * * 1 /root/backup.sh'], '', 'Order: minute, hour, day of month, month, day of week.', { m: 'crontab' });
F('c4', 'Scheduling', 'Run /root/check.sh every 10 minutes.', 'the crontab', ['*/10 * * * * /root/check.sh'], '', '*/10 means every tenth minute.', { m: 'crontab' });
F('c5', 'Scheduling', 'Run /root/report.sh at midnight on the first day of every month.', 'the crontab', ['0 0 1 * * /root/report.sh'], '', 'The third field is the day of the month.', { m: 'crontab' });
A('c6', 'Scheduling', 'Run the script job.sh once, one hour from now, with at.', 'at -f job.sh now + 1 hour', '-f reads the commands from a file.', { alt: ['at -f job.sh now +1 hour', 'at -f job.sh now + 1 hours', 'at now + 1 hour -f job.sh'], v: 'atq' });
A('c7', 'Scheduling', 'Run the script job.sh once at 13:09 on Thursday.', 'at -f job.sh 13:09 thursday', 'The time comes before the day.', { alt: ['at -f job.sh 13:09 thu', 'at -f job.sh 13:09 Thursday', 'at -f job.sh 13:09 Thu'], v: 'atq' });
A('c8', 'Scheduling', 'Start typing a job for 4 pm tomorrow at the at prompt.', 'at 4pm tomorrow', 'Type the commands, then finish with Ctrl+D.', { v: 'atq' });
A('c9', 'Scheduling', 'List the waiting at jobs.', 'atq', 'at -l does the same.', { alt: ['at -l'] });
A('c10', 'Scheduling', 'Show the contents of at job 2.', 'at -c 2', '-c prints the environment and the commands.');
A('c11', 'Scheduling', 'Delete at job 2.', 'atrm 2', 'at -d 2 does the same.', { alt: ['at -d 2', 'at -r 2'], v: 'atq' });
F('c12', 'Scheduling', 'Allow only sara to use at. The allow file does not exist yet.', '/etc/at.allow', ['sara'], '', 'If at.allow exists, only the users in it may use at and at.deny is ignored. cron.allow works the same way.', { m: 'at' });
F('c13', 'Scheduling', 'Write a timer that runs every day at 14:30 and catches up if the machine was off. Lines in order: [Timer] section, schedule, catch-up option, [Install] section, target. Then reload systemd and enable it now.', '/etc/systemd/system/myjob.timer', ['[Timer]', 'OnCalendar=*-*-* 14:30:00', 'Persistent=true', '[Install]', 'WantedBy=timers.target'], 'systemctl daemon-reload\nsystemctl enable --now myjob.timer', 'Enable the .timer, not the .service. The timer starts the service with the same name.', { m: 'systemd.timer', v: 'systemctl list-timers' });
F('c14', 'Scheduling', 'Write a timer that first runs 1 minute after boot, then every 5 minutes. Lines in order: [Timer] section, boot delay, repeat interval, [Install] section, target.', '/etc/systemd/system/myjob.timer', ['[Timer]', 'OnBootSec=1min', 'OnUnitActiveSec=5min', '[Install]', 'WantedBy=timers.target'], '', 'OnBootSec and OnUnitActiveSec count from an event. OnCalendar uses the clock.', { m: 'systemd.timer' });
F('c15', 'Scheduling', 'Write a service that runs /usr/local/bin/myscript.sh once per start. Lines in order: [Service] section, type, command.', '/etc/systemd/system/myjob.service', ['[Service]', 'Type=oneshot', 'ExecStart=/usr/local/bin/myscript.sh'], '', 'oneshot suits a script that runs and ends. A service started by a timer needs no [Install].', { m: 'systemd.service' });
F('c16', 'Scheduling', 'Write only the schedule line for every Monday at 09:00, in the timer file.', '/etc/systemd/system/myjob.timer', ['OnCalendar=Mon *-*-* 09:00:00'], '', 'Format: weekday, date, time. Check one with systemd-analyze calendar.', { m: 'systemd.timer' });
A('c17', 'Scheduling', 'List all active systemd timers and when they run next.', 'systemctl list-timers', 'Add --all to include inactive ones.', { ok: 'all' });

// ---------- Processes
A('r1', 'Processes', 'List every process of every user, with owner, CPU and memory.', 'ps aux', 'ps -ef lists them all too, in another format.', { alt: ['ps -aux'] });
A('r2', 'Processes', 'List the command and nice value of every process, and show only the httpd lines.', 'ps -eo command,nice | grep httpd', '-e is every process and -o picks the columns.', { alt: ['ps -eo command,ni | grep httpd', 'ps -eo nice,command | grep httpd', 'ps -eo cmd,ni | grep httpd', 'ps -eo ni,cmd | grep httpd'] });
A('r3', 'Processes', 'Run sleep 40 in the background.', 'sleep 40 &', '& starts it in the background. Ctrl+Z stops a running one, then bg continues it.', { m: 'jobs', v: 'jobs' });
A('r4', 'Processes', 'List the background jobs of this shell.', 'jobs', 'jobs -l adds the process IDs.', { alt: ['jobs -l'] });
A('r5', 'Processes', 'You pressed Ctrl+Z on job 1. Continue it in the background.', 'bg %1', '% means a job number, not a process ID.', { m: 'jobs', alt: ['bg', 'bg 1'] });
A('r6', 'Processes', 'Bring job 1 to the foreground.', 'fg %1', 'With no number, fg takes the most recent job.', { m: 'jobs', alt: ['fg', 'fg 1'] });
A('r7', 'Processes', 'Print the process IDs of bash.', 'pgrep bash', 'pgrep -l also prints the name.', { alt: ['pgrep -l bash', 'pidof bash'] });
A('r8', 'Processes', 'Ask process 4442 to end, using the default signal.', 'kill 4442', 'The default is SIGTERM, 15. Use kill -9 only if that fails.', { alt: ['kill -15 4442', 'kill -TERM 4442', 'kill -SIGTERM 4442'] });
A('r9', 'Processes', 'End every process named sleep.', 'killall sleep', 'killall needs the exact name. pkill also matches part of a name.', { alt: ['pkill sleep', 'pkill -x sleep'] });
A('r10', 'Processes', 'Force-kill everything that user boss is running.', 'pkill -9 -u boss', '-9 is SIGKILL, which a process cannot ignore.', { alt: ['killall -9 -u boss'] });
A('r11', 'Processes', 'Force-kill everything on the terminal pts/1.', 'pkill -9 -t pts/1', 'who shows which terminal each login uses.');
A('r12', 'Processes', 'Start sleep 10 in the background with a nice value of 5.', 'nice -n 5 sleep 10 &', 'Higher nice means lower priority. Only root may use negative values.', { v: 'ps -o pid,ni,comm' });
A('r13', 'Processes', 'Raise the priority of process 2286 by setting its nice value to -4.', 'renice -n -4 -p 2286', 'Nice goes from -20, the highest priority, to 19.', { alt: ['renice -n -4 2286'] });
F('r14', 'Processes', 'Make httpd always start with a nice value of 10. You ran systemctl edit httpd: type the section, then the setting.', 'the httpd override', ['[Service]', 'Nice=10'], 'systemctl restart httpd', 'renice is lost on restart. An override file stays.', { m: 'systemd.service', x: 'systemctl daemon-reload' });
A('r15', 'Processes', 'Save one snapshot of top to results.txt.', 'top -b -n 1 > results.txt', '-b is batch mode. Without -n 1 it never ends.');
A('r16', 'Processes', 'Show how long the system has been up, with the load average.', 'uptime', 'The three loads are for 1, 5 and 15 minutes.');

// ---------- SSH
A('h1', 'SSH', 'Generate a 4096-bit RSA key at ~/.ssh/coolkey with an empty passphrase, without any prompts.', 'ssh-keygen -t rsa -b 4096 -N "" -f ~/.ssh/coolkey', '-N is the passphrase and -f the file. The public key gets .pub.', { ok: 'C' });
A('h2', 'SSH', 'Copy the key ~/.ssh/coolkey to the host node2.', 'ssh-copy-id -i ~/.ssh/coolkey node2', 'ssh-copy-id sends the .pub file even if you name the private one.', { alt: ['ssh-copy-id -i ~/.ssh/coolkey.pub node2'] });
A('h3', 'SSH', 'Set the correct modes on ~/.ssh, then on ~/.ssh/authorized_keys.', 'chmod 700 ~/.ssh\nchmod 600 ~/.ssh/authorized_keys', 'sshd ignores keys when these are open to others.', { alt: ['chmod 0700 ~/.ssh\nchmod 0600 ~/.ssh/authorized_keys'], v: 'ls -ld ~/.ssh' });
A('h4', 'SSH', 'Add your own public key ~/.ssh/id_rsa.pub to ~/.ssh/authorized_keys by hand, keeping what is there.', 'cat ~/.ssh/id_rsa.pub >> ~/.ssh/authorized_keys', '>> appends. A single > would delete the other keys.', { m: 'ssh-copy-id' });
F('h5', 'SSH', 'Create an SSH alias node1 for the host appserver1.labnet, user admin, port 2222. Lines in order: alias, host name, user, port. Then set the mode of the file.', '~/.ssh/config', ['Host node1', 'HostName appserver1.labnet', 'User admin', 'Port 2222'], 'chmod 600 ~/.ssh/config', 'Now ssh node1 is enough. IdentityFile adds a key.', { m: 'ssh_config', alt: ['chmod 0600 ~/.ssh/config'] });
F('h6', 'SSH', 'Stop root logging in over SSH and turn off password logins for everyone, in that order. Then restart the service.', '/etc/ssh/sshd_config', ['PermitRootLogin no', 'PasswordAuthentication no'], 'systemctl restart sshd', 'Test your key in a second session before you close this one.', { m: 'sshd_config', v: 'sshd -T | grep -i permitroot', alt: ['systemctl reload sshd'] });
F('h7', 'SSH', 'Only for user alice: forbid password login and allow public keys. Lines in order: match, password, public key.', '/etc/ssh/sshd_config', ['Match User alice', 'PasswordAuthentication no', 'PubkeyAuthentication yes'], '', 'A Match block goes at the end of the file, as it applies to everything below it.', { m: 'sshd_config' });
A('h8', 'SSH', 'Copy file.txt to /home/john on 192.168.100.3 as john, where SSH uses port 2222.', 'scp -P 2222 file.txt john@192.168.100.3:/home/john', 'scp uses capital -P. ssh uses lowercase -p.');
A('h9', 'SSH', 'Copy /home/john/reply.txt from 192.168.100.3 into the current directory, as john.', 'scp john@192.168.100.3:/home/john/reply.txt .', 'Source first, then destination. The dot is the current directory.', { alt: ['scp john@192.168.100.3:reply.txt .'] });
A('h10', 'SSH', 'Copy the directory mydir to /home/user on 192.168.100.32 as user.', 'scp -r mydir user@192.168.100.32:/home/user', '-r is needed for directories.');
A('h11', 'SSH', 'Copy file.txt to /home/john on 192.168.100.3 as john, using the key ~/.ssh/id_rsa.', 'scp -i ~/.ssh/id_rsa file.txt john@192.168.100.3:/home/john', '-i picks the private key.');
A('h12', 'SSH', 'Open an interactive file transfer session to 192.168.100.3 as john.', 'sftp john@192.168.100.3', 'Inside, put uploads and get downloads.');
A('h13', 'SSH', 'You are in an sftp session. Upload file.txt.', 'put file.txt', 'put sends to the server.', { m: 'sftp' });
A('h14', 'SSH', 'You are in an sftp session. Download file2.txt.', 'get file2.txt', 'get fetches from the server.', { m: 'sftp' });

// ---------- Logs
A('o1', 'Logs', 'Show the last 30 log lines of sshd.', 'journalctl -u sshd -n 30', '-n limits the number of lines.');
A('o2', 'Logs', 'Show messages of error level and above for chronyd, from today.', 'journalctl -u chronyd -p err --since today', '-p err includes crit, alert and emerg.', { alt: ['journalctl -u chronyd -p 3 --since today'] });
A('o3', 'Logs', 'Show critical messages and above from the previous boot.', 'journalctl -b -1 -p crit', '-b -1 is the previous boot. It needs a persistent journal.', { alt: ['journalctl -b -1 -p 2'], ok: 'k' });
A('o4', 'Logs', 'Show the boots the journal knows about.', 'journalctl --list-boots', 'Use the number or ID with -b.');
A('o5', 'Logs', 'Follow new journal messages as they arrive.', 'journalctl -f', 'Ctrl+C stops it.');
A('o6', 'Logs', 'Show the journal with the newest entries first.', 'journalctl -r', '-r means reverse.');
A('o7', 'Logs', 'Save all journal entries of process ID 1234 to /root/webapp-logs.txt.', 'journalctl _PID=1234 > /root/webapp-logs.txt', '_PID is a journal field, so it has no dashes.', { ok: 'o' });
A('o8', 'Logs', 'Show warnings and above for firewalld between 2026-04-08 09:00:00 and 2026-04-08 12:00:00.', 'journalctl -u firewalld -p warning --since "2026-04-08 09:00:00" --until "2026-04-08 12:00:00"', 'Quote the times, because they contain a space.', { alt: ['journalctl -u firewalld -p 4 --since "2026-04-08 09:00:00" --until "2026-04-08 12:00:00"', 'journalctl -u firewalld -p warning --since "2026-04-08 09:00" --until "2026-04-08 12:00"'] });
A('o9', 'Logs', 'Delete archived journal entries older than 7 days.', 'journalctl --vacuum-time=7d', '--vacuum-size and --vacuum-files limit by size or number.');
A('o10', 'Logs', 'Show how much disk space the journal uses.', 'journalctl --disk-usage', 'The limit is SystemMaxUse in journald.conf.');
F('o11', 'Logs', 'Make the journal survive reboots. Type the section, then the setting. Then restart the service.', '/etc/systemd/journald.conf', ['[Journal]', 'Storage=persistent'], 'systemctl restart systemd-journald', 'It is kept in /var/log/journal. journalctl --flush moves the current logs there.', { m: 'journald.conf', v: 'ls /var/log/journal', x: 'mkdir /var/log/journal\njournalctl --flush' });
F('o12', 'Logs', 'Limit the journal to 1G, always leave 2G free and keep at most 2 months. Type the section, then the settings in that order. Then restart the service.', '/etc/systemd/journald.conf', ['[Journal]', 'SystemMaxUse=1G', 'SystemKeepFree=2G', 'MaxRetentionSec=2month'], 'systemctl restart systemd-journald', 'All three limits apply together.', { m: 'journald.conf', v: 'journalctl --disk-usage' });
F('o13', 'Logs', 'Send every message of info level and above to /var/log/info.', '/etc/rsyslog.d/info.conf', ['*.info /var/log/info'], 'systemctl restart rsyslog', 'The format is facility.severity, then the destination.', { m: 'rsyslog.conf' });
F('o14', 'Logs', 'Forward every message of info level and above to 192.168.1.100 port 514 over TCP.', '/etc/rsyslog.d/remote.conf', ['*.info @@192.168.1.100:514'], 'systemctl restart rsyslog', '@@ is TCP and a single @ is UDP.', { m: 'rsyslog.conf' });
A('o15', 'Logs', 'Write the test message "Hello, World" to the system log.', 'logger "Hello, World"', 'It ends up in /var/log/messages. Use it to test rsyslog rules.', { v: 'tail /var/log/messages' });
A('o16', 'Logs', 'Force a log rotation now with the main configuration file.', 'logrotate -f /etc/logrotate.conf', 'Per-service rules are in /etc/logrotate.d.', { ok: 'v' });
A('o17', 'Logs', 'List the units that failed.', 'systemctl --failed', 'Then read the reason with journalctl -u UNIT.', { alt: ['systemctl list-units --failed', 'systemctl list-units --state=failed', 'systemctl --state=failed'] });
A('o18', 'Logs', 'Search the audit log for events from the executable passwd.', 'ausearch -x passwd', '-x matches the executable, -ua a user and -m a message type.');

// ---------- Network
A('n7', 'Network', 'Show listening TCP and UDP sockets with port numbers and process names.', 'ss -tulnp', 't TCP, u UDP, l listening, n numbers, p process.', { alt: ['netstat -tulnp'], ok: 'e' });
A('n8', 'Network', 'Show all settings of the connection MyNet.', 'nmcli connection show MyNet', 'Without a name it lists every connection.', { alt: ['nmcli con show MyNet', 'nmcli c show MyNet', 'nmcli c s MyNet', 'nmcli con s MyNet'] });
A('n9', 'Network', 'Show the current state of the device enp0s3.', 'nmcli device show enp0s3', 'A device is the hardware. A connection is the saved settings.', { alt: ['nmcli dev show enp0s3', 'nmcli d show enp0s3'] });
A('n10', 'Network', 'Rename the connection "Old Name" to MyNet.', 'nmcli connection modify "Old Name" connection.id MyNet', 'connection.id is the name property.', { alt: ['nmcli con mod "Old Name" connection.id MyNet', 'nmcli c m "Old Name" connection.id MyNet', 'nmcli con modify "Old Name" connection.id MyNet'] });
A('n11', 'Network', 'Delete the connection MyNet.', 'nmcli connection delete MyNet', 'In the exam, modify the existing connection unless you are asked for a new one.', { alt: ['nmcli con delete MyNet', 'nmcli con del MyNet', 'nmcli c delete MyNet', 'nmcli c d MyNet', 'nmcli c del MyNet'] });
A('n12', 'Network', 'Set the DNS servers of MyNet to 8.8.8.8 and 8.8.4.4 in one command.', 'nmcli connection modify MyNet ipv4.dns "8.8.8.8 8.8.4.4"', 'Quote the list. /etc/resolv.conf is generated, so do not edit it.', { alt: ['con mod', 'con modify', 'connection mod', 'c m', 'c mod'].flatMap(k => [`nmcli ${k} MyNet ipv4.dns "8.8.8.8 8.8.4.4"`, `nmcli ${k} MyNet ipv4.dns 8.8.8.8,8.8.4.4`]).concat('nmcli connection modify MyNet ipv4.dns 8.8.8.8,8.8.4.4') });
TASKS.push({ id: 'n13', c: 'Network', t: 'Give MyNet the static IPv6 address 2001:db8:100::60/64 with gateway 2001:db8:100::1 and manual mode.', s: 'nmcli connection modify MyNet ipv6.addresses 2001:db8:100::60/64 ipv6.gateway 2001:db8:100::1 ipv6.method manual', w: 'The properties are the same as for IPv4, with ipv6 in the name.', v: 'nmcli connection show MyNet', a: [[{ cmd: 'nmcli', fn: p => { const s = p.a.join(' '); return /^c(on(nection)?)? m(od(ify)?)? (id )?MyNet (\S+ \S+ ){2}\S+ \S+$/.test(s) && /ipv6\.addr(ess|esses)? 2001:db8:100::60\/64( |$)/.test(s) && / ipv6\.gateway 2001:db8:100::1( |$)/.test(s) && / ipv6\.method manual( |$)/.test(s) } }]] });
TASKS.push({ id: 'n14', c: 'Network', t: 'Add an Ethernet connection named MySecondaryLAN for the interface enp0s8. Set only the type, name and interface.', s: 'nmcli connection add type ethernet con-name MySecondaryLAN ifname enp0s8', w: 'With no IP settings it uses DHCP.', v: 'nmcli connection show', a: [[{ cmd: 'nmcli', fn: p => { const s = p.a.join(' ') + ' '; return /^c(on(nection)?)? a(dd)? (\S+ \S+ ){3}$/.test(s) && / type ethernet /.test(s) && / (con-name|connection\.id) MySecondaryLAN /.test(s) && / ifname enp0s8 /.test(s) } }]] });
TASKS.push({ id: 'n15', c: 'Network', t: 'Create a bond bond0: connection name and interface name both bond0, mode active-backup.', s: 'nmcli connection add type bond con-name bond0 ifname bond0 bond.options "mode=active-backup"', w: 'active-backup uses one port and keeps the other ready.', v: 'cat /proc/net/bonding/bond0', a: [[{ cmd: 'nmcli', fn: p => { const s = p.a.join(' ') + ' '; return /^c(on(nection)?)? a(dd)? (\S+ \S+ ){4}$/.test(s) && / type bond /.test(s) && / con-name bond0 /.test(s) && / ifname bond0 /.test(s) && / (bond\.options mode=active-backup|mode active-backup) /.test(s) } }]] });
TASKS.push({ id: 'n16', c: 'Network', t: 'Add the interface ens192 as a port of bond0, with the connection name bond0-p1.', s: 'nmcli connection add type ethernet con-name bond0-p1 ifname ens192 master bond0', w: 'Add each port this way, then bring bond0 up. Newer versions also call master controller.', v: 'cat /proc/net/bonding/bond0', a: [[{ cmd: 'nmcli', fn: p => { const s = p.a.join(' ') + ' '; return /^c(on(nection)?)? a(dd)? (\S+ \S+ ){4}$/.test(s) && / type ethernet /.test(s) && / con-name bond0-p1 /.test(s) && / ifname ens192 /.test(s) && / (master|controller) bond0 /.test(s) } }]] });
A('n17', 'Network', 'You edited a file in /etc/NetworkManager/system-connections by hand. Make NetworkManager read it again.', 'nmcli connection reload', 'Then bring the connection up to apply it.', { alt: ['nmcli con reload', 'nmcli c reload'] });
F('n18', 'Network', 'Make the name node2.lab.local, with the short name node2, resolve to 192.168.100.32 without DNS.', '/etc/hosts', ['192.168.100.32 node2.lab.local node2'], '', 'The hosts line in /etc/nsswitch.conf decides that files are checked before DNS.', { m: 'hosts', v: 'getent hosts node2' });

// ---------- Firewall
A('w10', 'Firewall', 'Check whether firewalld is running, with its own client.', 'firewall-cmd --state', 'systemctl status firewalld also tells you.');
A('w11', 'Firewall', 'Show every rule in the zone home.', 'firewall-cmd --zone=home --list-all', 'Without --zone you see the default zone.');
A('w12', 'Firewall', 'Show which zones are active and their interfaces.', 'firewall-cmd --get-active-zones', '--get-zones lists every zone, active or not.');
A('w13', 'Firewall', 'Make work the default zone.', 'firewall-cmd --set-default-zone=work', 'This one is permanent at once, with no reload.', { v: 'firewall-cmd --get-default-zone' });
A('w14', 'Firewall', 'Permanently remove the ssh service from the default zone and apply it now.', reload('--remove-service=ssh'), 'Be careful: you can cut off your own session.', W('--remove-service=ssh'));
A('w15', 'Firewall', 'Permanently put traffic from 192.168.100.0/24 in the zone home and apply it now.', reload('--zone=home --add-source=192.168.100.0/24'), 'A source match is checked before the interface.', W('--zone=home --add-source=192.168.100.0/24'));
A('w16', 'Firewall', 'Permanently drop everything from 10.0.0.13 without a reply, using a zone, and apply it now.', reload('--zone=drop --add-source=10.0.0.13'), 'drop is silent. block answers with a rejection.', W('--zone=drop --add-source=10.0.0.13'));
A('w17', 'Firewall', 'Permanently move the interface enp0s3 to the zone home and apply it now.', reload('--zone=home --change-interface=enp0s3'), 'If NetworkManager owns the interface, set connection.zone with nmcli instead.', W('--zone=home --change-interface=enp0s3'));
A('w18', 'Firewall', 'Set the firewall zone of the connection "Wired Connection 1" to public through NetworkManager.', 'nmcli connection modify "Wired Connection 1" connection.zone public', 'Use this when --change-interface conflicts with NetworkManager.', { alt: ['nmcli con mod "Wired Connection 1" connection.zone public', 'nmcli c m "Wired Connection 1" connection.zone public', 'nmcli con modify "Wired Connection 1" connection.zone public'] });
A('w19', 'Firewall', 'Create a new zone named custom and load it.', 'firewall-cmd --permanent --new-zone=custom\nfirewall-cmd --reload', 'A zone can only be created with --permanent.', { v: 'firewall-cmd --get-zones' });
A('w20', 'Firewall', 'Permanently block ping requests and apply it now.', reload('--add-icmp-block=echo-request'), '--get-icmptypes lists the names.', W('--add-icmp-block=echo-request'));
A('w21', 'Firewall', 'Cut all network traffic at once, as an emergency.', 'firewall-cmd --panic-on', '--panic-off ends it. Never do this over SSH.');
A('w22', 'Firewall', 'Save the current running rules as the permanent ones.', 'firewall-cmd --runtime-to-permanent', 'Useful after you tested rules without --permanent.');

// ---------- SELinux
A('e5', 'SELinux', 'Show the full SELinux status: mode, policy and config file mode.', 'sestatus', 'getenforce prints only the current mode.', { ok: 'v' });
F('e6', 'SELinux', 'Make SELinux permissive on every boot.', '/etc/selinux/config', ['SELINUX=permissive'], '', 'setenforce 0 is only until the reboot. Permissive logs but does not block.', { m: 'selinux', v: 'sestatus' });
A('e7', 'SELinux', 'Have the whole system relabelled at the next boot.', 'touch /.autorelabel', 'Then reboot. The kernel argument autorelabel=1 does the same.');
A('e8', 'SELinux', 'Add a kernel argument to all kernels so the system boots in permissive mode.', 'grubby --update-kernel=ALL --args=enforcing=0', 'enforcing=0 is permissive. selinux=0 turns SELinux off completely.', { alt: ['grubby --update-kernel=ALL --args="enforcing=0"'], v: 'grubby --info=ALL' });
A('e9', 'SELinux', 'Change the type of /var/webserver and its contents to httpd_sys_content_t temporarily.', 'chcon -R -t httpd_sys_content_t /var/webserver', 'restorecon undoes chcon, because the policy did not change.', { ok: 'v', v: 'ls -dZ /var/webserver' });
A('e10', 'SELinux', 'Remove the custom file context rule for /web and everything in it, then put the default labels back.', "semanage fcontext -d '/web(/.*)?'\nrestorecon -Rv /web", 'The pattern must be exactly the one you added.', { alt: ["semanage fcontext -d '/web(/.*)?'\nrestorecon -R /web"], ok: 'F' });
A('e11', 'SELinux', 'List only the file context rules added on this machine.', 'semanage fcontext -l -C', '-C shows local changes. Without it you see thousands of rules.');
A('e12', 'SELinux', 'Remove port 8888/tcp from the type http_port_t.', 'semanage port -d -t http_port_t -p tcp 8888', 'Same as adding it, with -d in place of -a.', { alt: ['semanage port -d -p tcp 8888'], v: 'semanage port -l | grep http' });
A('e13', 'SELinux', 'List all SELinux booleans and whether they are on.', 'getsebool -a', 'semanage boolean -l also shows a description.', { alt: ['semanage boolean -l'] });
A('e14', 'SELinux', 'Turn on the boolean nfs_export_all_rw permanently, with semanage.', 'semanage boolean -m --on nfs_export_all_rw', 'setsebool -P nfs_export_all_rw on does the same.', { v: 'getsebool nfs_export_all_rw' });
A('e15', 'SELinux', 'Make only the domain httpd_t permissive.', 'semanage permissive -a httpd_t', 'The rest stays enforcing. Undo it with -d.');
A('e16', 'SELinux', 'Analyse the audit log and print suggested fixes for denials.', 'sealert -a /var/log/audit/audit.log', 'It is in the package setroubleshoot-server.');
A('e17', 'SELinux', 'Show the SELinux label of the directory /web itself.', 'ls -dZ /web', '-Z shows labels, also for ps and id. -d shows the directory, not its contents.', { alt: ['ls -Zd /web', 'ls -ldZ /web', 'ls -lZd /web', 'ls -d -Z /web', 'ls -Z -d /web'] });

// ---------- Time and tuning
A('t1', 'Time and tuning', 'List all valid time zone names.', 'timedatectl list-timezones', 'Pipe it to grep to find your city.');
A('t2', 'Time and tuning', 'Turn on time synchronisation.', 'timedatectl set-ntp true', 'This starts chronyd.', { alt: ['timedatectl set-ntp yes', 'timedatectl set-ntp 1', 'timedatectl set-ntp on'], v: 'timedatectl' });
A('t3', 'Time and tuning', 'Set the clock by hand to 2021-08-04 21:33:04. Time synchronisation is on, so turn it off first.', 'timedatectl set-ntp false\ntimedatectl set-time "2021-08-04 21:33:04"', 'set-time is refused while NTP is on.', { alt: ['timedatectl set-ntp no\ntimedatectl set-time "2021-08-04 21:33:04"', 'timedatectl set-ntp 0\ntimedatectl set-time "2021-08-04 21:33:04"'] });
F('t4', 'Time and tuning', 'Use the time server time.lab.local, with a fast first measurement. Then restart the service.', '/etc/chrony.conf', ['server time.lab.local iburst'], 'systemctl restart chronyd', 'iburst sends several requests at the start, so it syncs quickly.', { m: 'chrony.conf', v: 'chronyc sources -v' });
A('t5', 'Time and tuning', 'Show the chrony time sources with an explanation of each column.', 'chronyc sources -v', 'A line with ^* is the source in use.');
A('t6', 'Time and tuning', 'Show the active tuned profile.', 'tuned-adm active', 'It is also stored in /etc/tuned/active_profile.');
A('t7', 'Time and tuning', 'Show the tuned profile recommended for this machine.', 'tuned-adm recommend', 'It only prints the name. Set it with tuned-adm profile.');
A('t8', 'Time and tuning', 'Turn tuned profiles off.', 'tuned-adm off', 'Set any profile to turn tuning back on.');

// ---------- NFS
A('b1', 'NFS and autofs', 'Install the NFS package without a prompt, then start the NFS server now and at boot.', 'dnf install -y nfs-utils\nsystemctl enable --now nfs-server', 'The package is nfs-utils and the service is nfs-server.');
F('b2', 'NFS and autofs', 'Share /srv/nfs/fun read-write with 10.0.0.0/24, writing immediately. Options in the order rw, sync. Then apply the exports.', '/etc/exports', ['/srv/nfs/fun 10.0.0.0/24(rw,sync)'], 'exportfs -r', 'No space before the bracket. A space would share it with everyone.', { m: 'exports', ok: 'av', v: 'exportfs -v' });
A('b3', 'NFS and autofs', 'Apply changes in /etc/exports again and print what is shared.', 'exportfs -rv', '-r re-exports and -v shows the result. -a is also fine.', { ok: 'a' });
A('b4', 'NFS and autofs', 'Permanently allow NFS through the firewall and apply it now.', reload('--add-service=nfs'), 'NFSv4 needs only nfs. showmount also needs mountd and rpc-bind.', W('--add-service=nfs'));
A('b5', 'NFS and autofs', 'From the client, list what the server 192.168.1.10 shares.', 'showmount -e 192.168.1.10', 'It needs mountd and rpc-bind open on the server.');
A('b6', 'NFS and autofs', 'Mount /srv/nfs/fun from appserver2 at /mnt/nfs/fun now.', 'mount -t nfs appserver2:/srv/nfs/fun /mnt/nfs/fun', 'The source is server:path. -t nfs can be left out.', { alt: ['mount appserver2:/srv/nfs/fun /mnt/nfs/fun'], v: 'findmnt /mnt/nfs/fun' });
F('b7', 'NFS and autofs', 'Mount /data from 192.168.1.10 at /mnt/data on every boot. Use the default options plus the one that waits for the network. Then mount it using the file.', '/etc/fstab', ['192.168.1.10:/data /mnt/data nfs defaults,_netdev 0 0'], 'mount -a', '_netdev tells the system to wait for the network.', { m: 'fstab', alt: ['mount /mnt/data'], x: 'systemctl daemon-reload', v: 'findmnt /mnt/data' });
A('b8', 'NFS and autofs', 'Create the group devs, give the existing /shared/nfs to root and devs, and set mode 2775, in that order.', 'groupadd devs\nchown root:devs /shared/nfs\nchmod 2775 /shared/nfs', 'NFS compares group numbers, so the GID must be the same on server and client.', { v: 'ls -ld /shared/nfs' });
A('b9', 'NFS and autofs', 'Permanently label /shared/nfs and its contents public_content_rw_t, then apply the label.', "semanage fcontext -a -t public_content_rw_t '/shared/nfs(/.*)?'\nrestorecon -Rv /shared/nfs", 'public_content_rw_t lets several services share the same files.', { alt: ["semanage fcontext -a -t public_content_rw_t '/shared/nfs(/.*)?'\nrestorecon -R /shared/nfs"], ok: 'F' });
A('b10', 'NFS and autofs', 'Install autofs without a prompt, then start it now and at boot.', 'dnf install -y autofs\nsystemctl enable --now autofs', 'autofs mounts a share only when someone opens it.');
F('b11', 'NFS and autofs', 'Add the line for a direct map kept in /etc/auto.direct.', '/etc/auto.master', ['/- /etc/auto.direct'], '', '/- means the map itself holds full paths.', { m: 'auto.master' });
F('b12', 'NFS and autofs', 'In the direct map, mount /srv/nfs/fun from appserver2 at /mnt/nfs/fun, with the filesystem type nfs4. Then restart the service.', '/etc/auto.direct', ['/mnt/nfs/fun -fstype=nfs4 appserver2:/srv/nfs/fun'], 'systemctl restart autofs', 'A direct map uses the full mount path.', { m: 'autofs', v: 'ls /mnt/nfs/fun', alt: ['systemctl reload autofs'] });
F('b13', 'NFS and autofs', 'Add the line for an indirect map /etc/auto.indirect that manages /mnt/nfs.', '/etc/auto.master', ['/mnt/nfs /etc/auto.indirect'], '', 'The parent directory goes here and the names below it go in the map.', { m: 'auto.master' });
F('b14', 'NFS and autofs', 'In the indirect map for /mnt/nfs, make the name fun mount /srv/nfs/fun from appserver2, with the options rw, sync in that order. Then restart the service.', '/etc/auto.indirect', ['fun -rw,sync appserver2:/srv/nfs/fun'], 'systemctl restart autofs', 'An indirect map uses only the last part of the path.', { m: 'autofs', v: 'ls /mnt/nfs/fun', alt: ['systemctl reload autofs'] });
F('b15', 'NFS and autofs', 'In an indirect map, make any name mount the directory with the same name under /srv/nfs on appserver2, with the filesystem type nfs4.', '/etc/auto.indirect', ['* -fstype=nfs4 appserver2:/srv/nfs/&'], '', '* matches any name and & repeats it. This is how home directories are done.', { m: 'autofs' });

// ---------- Software and repositories
A('k4', 'Software', 'Register this RHEL system with Red Hat.', 'subscription-manager register', 'With Simple Content Access you no longer need to attach a subscription.', { v: 'subscription-manager identity' });
A('k5', 'Software', 'Remove the Red Hat registration, then clear the local subscription data.', 'subscription-manager unregister\nsubscription-manager clean', 'clean only deletes the local copy, so unregister first.');
A('k6', 'Software', 'List the enabled repositories with subscription-manager.', 'subscription-manager repos --list-enabled', '--list shows all of them.');
A('k7', 'Software', 'Enable rhel-9-for-x86_64-baseos-rpms with subscription-manager.', 'subscription-manager repos --enable=rhel-9-for-x86_64-baseos-rpms', '--disable works the same way.');
A('k8', 'Software', 'List all repositories, also the disabled ones, with dnf.', 'dnf repolist --all', 'Without --all you see only the enabled ones.', { alt: ['dnf repolist all'] });
A('k9', 'Software', 'Disable the repository local-baseos permanently with dnf.', 'dnf config-manager --set-disabled local-baseos', 'It is --set-enabled and --set-disabled, with a d at the end.', { v: 'dnf repolist --all' });
A('k10', 'Software', 'List the packages in the repository local-baseos.', 'dnf repository-packages local-baseos list', 'The repository ID comes before list.', { alt: ['dnf repo-pkgs local-baseos list'] });
F('k11', 'Software', 'Add a local repository with ID local-baseos, name Local BaseOS, files in /mnt/rhel/BaseOS, enabled and with no GPG check. Lines in that order.', '/etc/yum.repos.d/local.repo', ['[local-baseos]', 'name=Local BaseOS', 'baseurl=file:///mnt/rhel/BaseOS', 'enabled=1', 'gpgcheck=0'], '', 'file:// plus the path /mnt gives three slashes.', { m: 'yum.repos.d', v: 'dnf repolist' });
F('k12', 'Software', 'Add a repository with ID example-repo, name Example, address http://repo.example.com/rhel9/BaseOS, enabled, with GPG check and the key /etc/pki/rpm-gpg/RPM-GPG-KEY-example. Lines in that order.', '/etc/yum.repos.d/example.repo', ['[example-repo]', 'name=Example', 'baseurl=http://repo.example.com/rhel9/BaseOS', 'enabled=1', 'gpgcheck=1', 'gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-example'], '', 'gpgkey can be http:// or file://.', { m: 'yum.repos.d', v: 'dnf repolist' });
A('k13', 'Software', 'Import the GPG key /etc/pki/rpm-gpg/RPM-GPG-KEY-example.', 'rpm --import /etc/pki/rpm-gpg/RPM-GPG-KEY-example', 'rpmkeys --import does the same.', { alt: ['rpmkeys --import /etc/pki/rpm-gpg/RPM-GPG-KEY-example'], v: "rpm -qa 'gpg-pubkey*'" });
A('k14', 'Software', 'Mount the image /root/rhel9.iso at /mnt/rhel.', 'mount -o loop /root/rhel9.iso /mnt/rhel', 'loop lets a file act as a disk.', { alt: ['mount -o loop,ro /root/rhel9.iso /mnt/rhel', 'mount -o ro,loop /root/rhel9.iso /mnt/rhel', 'mount /root/rhel9.iso /mnt/rhel'] });
F('k15', 'Software', 'Mount /root/rhel9.iso at /mnt/rhel on every boot, with the options loop, ro in that order.', '/etc/fstab', ['/root/rhel9.iso /mnt/rhel iso9660 loop,ro 0 0'], 'mount -a', 'The filesystem type of an ISO is iso9660.', { m: 'fstab', x: 'umount /mnt/rhel\nsystemctl daemon-reload' });
A('k16', 'Software', 'Clear the dnf cache, then build it again.', 'dnf clean all\ndnf makecache', 'Do this after you change repository files.');
A('k17', 'Software', 'Download the httpd package file without installing it.', 'dnf download httpd', 'Add --resolve to get its dependencies too.');
A('k18', 'Software', 'Show information about the installed package httpd, with rpm.', 'rpm -qi httpd', '-qc shows config files, -qd documentation and -qR requirements.');
A('k19', 'Software', 'List the documentation files of the installed package httpd, with rpm.', 'rpm -qd httpd', 'Useful in the exam: many packages ship example files.');
A('k20', 'Software', 'List what the installed package httpd requires, with rpm.', 'rpm -qR httpd', 'Capital R is requires.');
A('k21', 'Software', 'List every installed package and keep only the lines with httpd, ignoring case.', 'rpm -qa | grep -i httpd', 'dnf list --installed shows the same list.', { alt: ['rpm -qa | grep -i "httpd"'] });
A('k22', 'Software', 'Install the local file httpd.rpm with rpm, with details and a progress bar.', 'rpm -ivh httpd.rpm', 'rpm does not fetch dependencies, so prefer dnf install ./httpd.rpm.');
A('k23', 'Software', 'List the module streams of postgresql.', 'dnf module list postgresql', 'Module streams are RHEL 8 and 9. RHEL 10 dropped them.');
A('k24', 'Software', 'Enable the stream 15 of the module postgresql without installing it. Another stream is enabled, so reset it first.', 'dnf module reset postgresql\ndnf module enable postgresql:15', 'You cannot switch streams without a reset.', { ok: 'y' });
A('k25', 'Software', 'Install only the client profile of the module postgresql.', 'dnf module install postgresql/client', ':stream picks the version and /profile picks the set of packages.', { ok: 'y' });
A('k26', 'Software', 'Upgrade all packages without a prompt.', 'dnf upgrade -y', 'update is the same command.', { alt: ['dnf update -y'] });

// ---------- Services
A('v9', 'Services', 'The firewalld service is masked. Make it possible to start again, then start it now and at boot.', 'systemctl unmask firewalld\nsystemctl enable --now firewalld', 'enable fails while a unit is masked.', { v: 'systemctl status firewalld' });
A('v10', 'Services', 'Open an override file for httpd in the editor, without touching the original unit.', 'systemctl edit httpd', 'It creates /etc/systemd/system/httpd.service.d/override.conf.', { v: 'systemctl cat httpd' });

// ---------- Containers
const IMG = 'registry.lab.example.com/ubi9/httpd-24';
A('q1', 'Containers', 'Log in to registry.redhat.io with podman.', 'podman login registry.redhat.io', 'podman logout ends the session.');
A('q2', 'Containers', 'Search the registries for images named ubi.', 'podman search ubi', 'The registries are listed in /etc/containers/registries.conf.');
A('q3', 'Containers', 'Download the image docker.io/library/httpd.', 'podman pull docker.io/library/httpd', 'Add :tag for a version. The default is latest.', { v: 'podman images' });
A('q4', 'Containers', 'Inspect the image docker.io/library/httpd on the registry, without downloading it.', 'skopeo inspect docker://docker.io/library/httpd', 'skopeo works remotely. podman inspect needs the image locally.');
A('q5', 'Containers', 'List all containers, also the stopped ones.', 'podman ps -a', 'Without -a you only see running ones.');
A('q6', 'Containers', 'Run ubi9/httpd-24 in the background, named web, with host port 8080 going to container port 8080.', 'podman run -d --name web -p 8080:8080 ubi9/httpd-24', '-p is host:container. The Red Hat httpd image listens on 8080, but the Docker Hub one on 80.', { alt: ['podman run -d --name web -p 8080:8080/tcp ubi9/httpd-24'], v: 'podman ps' });
A('q7', 'Containers', `Run ${IMG} in the background, named webserver, host port 8080 to container port 8080. Serve /home/contsvc/webfiles at /var/www/html with a private SELinux label.`, `podman run -d --name webserver -p 8080:8080 -v /home/contsvc/webfiles:/var/www/html:Z ${IMG}`, ':Z labels it for this container only. :z shares it between containers.', { v: 'curl http://localhost:8080' });
A('q8', 'Containers', 'Run mariadb in the background, named db, with MYSQL_ROOT_PASSWORD set to secret and MYSQL_DATABASE set to myapp.', 'podman run -d --name db -e MYSQL_ROOT_PASSWORD=secret -e MYSQL_DATABASE=myapp mariadb', 'Use one -e for each variable. The container stops if no root password is set.', { v: 'podman logs db' });
A('q9', 'Containers', 'Open an interactive bash in the running container web.', 'podman exec -it web /bin/bash', 'exec enters a running container. run starts a new one.', { alt: ['podman exec -it web bash'] });
A('q10', 'Containers', 'Show the output of the container web.', 'podman logs web', 'Look here first when a container stops at once.', { ok: 'f' });
A('q11', 'Containers', 'Remove the container web even though it is running.', 'podman rm -f web', 'Without -f you have to stop it first.');
A('q12', 'Containers', 'Remove the image httpd.', 'podman rmi httpd', 'rm is for containers and rmi for images.');
A('q13', 'Containers', 'Build an image named myweb with the tag testing from the Containerfile in the current directory.', 'podman build -t myweb:testing .', 'The dot is the build directory. Use -f for another file name.', { v: 'podman images' });
F('q14', 'Containers', 'Write a Containerfile: base registry.redhat.io/ubi9/ubi, install httpd without a prompt, copy index.html to /var/www/html/index.html. Lines in that order.', 'Containerfile', ['FROM registry.redhat.io/ubi9/ubi', 'RUN dnf -y install httpd', 'COPY index.html /var/www/html/index.html'], '', 'Add CMD to say what runs at the start, such as ["/usr/sbin/httpd", "-D", "FOREGROUND"].', { m: 'Containerfile' });
A('q15', 'Containers', 'Copy file.txt from here to /tmp in the container web.', 'podman cp file.txt web:/tmp', 'The container side is name:path.', { alt: ['podman cp file.txt web:/tmp/file.txt'] });
A('q16', 'Containers', 'Create the named volume mydata.', 'podman volume create mydata', 'podman volume inspect shows where it is on the host.');
A('q17', 'Containers', 'As a normal user, generate a systemd unit file for the container webserver that creates a new container each time.', 'podman generate systemd --name webserver --files --new', 'This is the old way. Quadlet files replace it on newer systems.', { v: 'ls container-webserver.service' });
A('q18', 'Containers', 'As a normal user, make systemd read your new unit files, then start container-webserver now and at login.', 'systemctl --user daemon-reload\nsystemctl --user enable --now container-webserver', 'User units go in ~/.config/systemd/user.', { v: 'systemctl --user status container-webserver' });
A('q19', 'Containers', 'Let the services of user contsvc run at boot without a login.', 'loginctl enable-linger contsvc', 'Without lingering, user services stop at logout.', { v: 'loginctl show-user contsvc | grep Linger' });
F('q20', 'Containers', 'Write a Quadlet file: [Container] section, image httpd, host port 8080 to container port 80, /home/user/data at /var/data with a private label, [Install] section, start with default.target. Lines in that order.', '~/.config/containers/systemd/web.container', ['[Container]', 'Image=httpd', 'PublishPort=8080:80', 'Volume=/home/user/data:/var/data:Z', '[Install]', 'WantedBy=default.target'], 'systemctl --user daemon-reload\nsystemctl --user start web', 'After the reload, web.container becomes web.service. It cannot be enabled: [Install] does that.', { m: 'quadlet' });
A('q21', 'Containers', 'Create an empty pod named web.', 'podman pod create --name web', 'Containers in one pod share their network. Join with run --pod.', { alt: ['podman pod create web'], v: 'podman pod ps' });
A('q22', 'Containers', 'Print only the exposed ports of the local image httpd.', "podman inspect httpd --format '{{.Config.ExposedPorts}}'", 'Use .Config.Volumes to find the data directory.', { alt: ["podman image inspect httpd --format '{{.Config.ExposedPorts}}'"] });

// ================= Manual pages
const M = (n, d, s, o, x, e) => { MAN[n] = [d, s, o, x, e] };
const add = (n, o, x) => { MAN[n][2] += '\n' + o; if (x) MAN[n][3] += '\n' + x };

add('usermod', '-l NEWNAME :: change the login name, old name last\n-d DIR :: new home directory path\n-m :: move the old home to the new path, with -d\n-e DATE :: account expiry date');
add('passwd', '-S USER :: show whether the password is locked');
add('find', '-path PATH -prune -o TESTS -print :: skip a directory');
add('tar', '-r, --append :: add files to an uncompressed archive');
add('setfacl', 'd:u:NAME:rwx :: default entry, the same as -d\nm::PERMS :: the mask, the most that named entries can have\nX :: execute only for directories and files already executable\n-k :: remove the default ACL');
add('lvcreate', '-s, --snapshot :: create a snapshot of the given volume\n-V, --virtualsize SIZE :: virtual size for thin and VDO\n--thinpool NAME :: create or use a thin pool\n-T, --thin :: create a thin volume\n--type vdo|thin|thin-pool :: kind of volume', 'lvcreate -s -L 1G -n snap /dev/vg_web/lv_web');
add('mkfs.xfs', '-K :: do not discard blocks first');
add('mount', '-o loop :: mount an image file\n-o nouuid :: allow an XFS snapshot with the same UUID\nSERVER:/PATH :: an NFS share as the device');
add('fstab', '_netdev :: wait for the network\nx-systemd.requires=UNIT :: wait for a unit\nloop,ro with iso9660 :: an ISO image', 'server1:/home /mnt/home nfs defaults,_netdev 0 0\n/dev/vdb5 none swap defaults 0 0');
add('mkswap', 'A swap file :: create it, chmod 600, then mkswap');
add('systemctl', '--failed :: list failed units\n--user :: manage the units of the current user\nedit UNIT :: create an override file\ncat UNIT :: show the unit files\nlist-timers :: active timers');
add('journalctl', '--until TIME :: entries before this time\n-r :: newest first\n-k :: kernel messages only\n-o FORMAT :: output format, such as verbose\n_PID=N :: entries of one process\n--list-boots :: known boots\n--disk-usage :: space used\n--vacuum-time=, --vacuum-size= :: delete old entries\n--flush :: move logs from memory to disk', 'journalctl --since "2026-01-31 08:00" --until "2026-01-31 09:00"');
add('nice', 'COMMAND & :: run it in the background');
add('grubby', 'enforcing=0 :: kernel argument for SELinux permissive\nselinux=0 :: kernel argument to turn SELinux off');
add('firewall-cmd', '--state :: is it running\n--get-default-zone, --set-default-zone=ZONE :: default zone\n--get-zones, --get-active-zones :: list zones\n--new-zone=NAME :: create a zone, with --permanent\n--add-source=NET :: match traffic from an address\n--change-interface=IF :: move an interface to a zone\n--get-icmptypes :: ICMP type names\n--add-icmp-block=TYPE :: block an ICMP type\n--add-icmp-block-inversion :: block all except the listed types\n--panic-on, --panic-off :: cut or restore all traffic\nzones drop and block :: ignore silently, or reject');
add('nmcli', 'connection delete NAME :: delete\nconnection reload :: read files from disk again\ndevice show IF :: state of a device\nconnection add type TYPE con-name NAME ifname IF :: create\nconnection.id NAME :: the connection name\nconnection.autoconnect yes|no :: start at boot\nconnection.zone ZONE :: firewall zone\nipv6.addresses, ipv6.gateway, ipv6.method :: the same for IPv6\ntype bond, bond.options "mode=..." :: create a bond\nmaster BOND :: make this a port of a bond', 'nmcli connection add type ethernet con-name office ifname ens9\nnmtui is the menu version');
add('timedatectl', 'set-time "YYYY-MM-DD HH:MM:SS" :: set the clock, with NTP off');
add('ssh-keygen', '-b BITS :: key size, for RSA\n-N PASSPHRASE :: passphrase, "" for none');
add('semanage', '-C, --locallist :: with -l, only local changes\n-D, --deleteall :: delete all local changes\n-m, --modify :: change a rule\nboolean -m --on NAME :: turn a boolean on\npermissive -a DOMAIN :: make one domain permissive');
add('semanage-fcontext', '-C :: with -l, only rules added locally\n-D :: delete all local rules');
add('setsebool', 'getsebool -a :: list all booleans');
add('dnf', 'repolist --all :: include disabled repositories\nupgrade :: same as update\nlist --installed :: installed packages\ninfo PACKAGE :: details\nclean all, makecache :: clear and rebuild the cache\ndownload PACKAGE :: save the rpm file\nconfig-manager --set-enabled|--set-disabled ID :: switch a repository\nrepository-packages ID list :: packages in a repository\ngrouplist :: package groups\nmodule list|info|enable|disable|reset|install NAME :: module streams\nNAME:STREAM/PROFILE :: how a module is written', 'dnf module enable nodejs:20');
add('rpm', '-qi PACKAGE :: information\n-qd PACKAGE :: documentation files\n-qR PACKAGE :: requirements\n-ivh FILE :: install a file, with details and progress\n-e PACKAGE :: remove\n--nodeps :: ignore dependencies\n--import KEY :: import a GPG key');
add('chmod', 'g+s :: add setgid, symbolic');

M('userdel', 'delete a user account', 'userdel [options] LOGIN', '-r, --remove :: also delete the home directory and mail\n-f :: force, even when logged in', 'userdel -r anna', 'useradd');
M('groupmod', 'modify a group, rename it', 'groupmod [options] GROUP', '-n, --new-name NAME :: new name\n-g, --gid GID :: new group ID', 'groupmod -n sales finance', 'groupadd');
M('groupmems', "administer members of a user's primary group", 'groupmems -g GROUP [option]', '-g GROUP :: which group\n-l :: list members\n-a USER :: add\n-d USER :: delete', 'groupmems -g finance -a anna', 'gpasswd');
M('getent', 'get entries from databases such as passwd, group and hosts', 'getent DATABASE [KEY]', 'passwd, group, hosts :: databases', 'getent group wheel');
M('sudoers', 'sudo rules file format, edited with visudo', 'USER HOST=(RUNAS) [NOPASSWD:] COMMANDS', 'visudo -f FILE :: edit safely, with a syntax check\n%GROUP :: a rule for a group\n(ALL) :: run as any user\n(root) :: run only as root\nNOPASSWD: :: do not ask for a password\nCOMMANDS :: full paths separated by commas, or ALL\n/etc/sudoers.d/ :: extra files, mode 440', '%finance ALL=(root) NOPASSWD: /usr/bin/dnf update', 'chmod');
M('who', 'show who is logged in', 'who', 'who :: logins, terminals and times\nw :: also shows what they run\nlast :: login history\nlastb :: failed login history', 'last -n 5', 'pkill');
M('lastb', 'show failed login attempts', 'lastb [USER]', '-n N :: only N lines', 'lastb -n 10', 'who');
M('umask', 'set the default permission mask for new files', 'umask [MASK]', '(none) :: show the mask\nMASK :: bits to remove from 666 for files and 777 for directories\n~/.bashrc :: one user\n/etc/profile, /etc/bashrc :: all users\n/etc/skel/.bashrc :: users created later\n/etc/login.defs :: defaults for new users', 'umask 022\ngives files 644 and directories 755', 'chmod');
M('getfacl', 'show file access control lists (ACL)', 'getfacl [options] FILE', '-R, --recursive :: include everything inside', 'getfacl /srv/reports', 'setfacl');
M('gzip', 'compress or decompress files with gzip', 'gzip [options] FILE\ngunzip FILE.gz', '-d :: decompress\n-k :: keep the original\n-v :: show details', 'gzip -k notes.txt', 'bzip2, xz, tar'); MAN.gunzip = MAN.gzip;
M('bzip2', 'compress or decompress files with bzip2', 'bzip2 [options] FILE\nbunzip2 FILE.bz2', '-d :: decompress\n-k :: keep the original', 'bzip2 -k notes.txt', 'gzip, xz'); MAN.bunzip2 = MAN.bzip2;
M('xz', 'compress or decompress files with xz', 'xz [options] FILE\nunxz FILE.xz', '-d :: decompress\n-k :: keep the original', 'xz -k notes.txt', 'gzip, bzip2'); MAN.unxz = MAN.xz;
M('mkfs.vfat', 'create a FAT filesystem, format a device', 'mkfs.vfat [options] DEVICE', '-F 12|16|32 :: FAT size\n-n NAME :: label', 'mkfs.vfat -n USB /dev/sdc1', 'fatlabel');
M('mkfs.ext4', 'create an ext4 filesystem, format a device', 'mkfs.ext4 [options] DEVICE', '-L LABEL :: label\n-E nodiscard :: do not discard blocks first', 'mkfs.ext4 -L backup /dev/sdc2', 'e2label, resize2fs');
M('fatlabel', 'set or show the label of a FAT filesystem', 'fatlabel DEVICE [LABEL]', 'LABEL :: new label, up to 11 characters', 'fatlabel /dev/sdc1 USB');
M('e2label', 'change the label of an ext2, ext3 or ext4 filesystem', 'e2label DEVICE [LABEL]', 'LABEL :: new label, up to 16 characters', 'e2label /dev/sdc2 backup');
M('xfs_admin', 'change parameters of an XFS filesystem, such as its label', 'xfs_admin [options] DEVICE', '-L LABEL :: set the label\n-l :: show the label\n-u :: show the UUID', 'xfs_admin -L web /dev/sdc3', 'mkfs.xfs');
M('wipefs', 'wipe filesystem and partition signatures from a device', 'wipefs [options] DEVICE', '(none) :: only list signatures\n-a, --all :: erase all of them\n-f :: force', 'wipefs -a /dev/sdd');
M('pvs', 'show information about physical volumes', 'pvs\npvdisplay', 'pvs :: short\npvdisplay :: detailed', 'pvs', 'vgs, lvs');
M('vgs', 'show information about volume groups', 'vgs\nvgdisplay [VG]', 'vgs :: short\nvgdisplay :: detailed, with extent size and free extents', 'vgdisplay vg_web', 'pvs, lvs'); MAN.vgdisplay = MAN.vgs;
M('lvs', 'show information about logical volumes', 'lvs [-o COLUMNS]\nlvdisplay', '-o COLUMNS :: choose columns\n-o +COLUMN :: add a column to the default ones\n-o help :: list all columns', 'lvs -o lv_name,lv_size', 'pvs, vgs');
M('vgextend', 'add a physical volume to a volume group', 'vgextend VG DEVICE...', 'DEVICE :: made into a physical volume if needed', 'vgextend vg_web /dev/sdd1', 'vgreduce');
M('vgreduce', 'remove a physical volume from a volume group', 'vgreduce VG DEVICE', 'DEVICE :: must be empty, see pvmove', 'vgreduce vg_web /dev/sdd1', 'pvmove');
M('pvmove', 'move extents from one physical volume to another', 'pvmove [-n LV] SOURCE [DEST]', '-n, --name LV :: move only this volume\nDEST :: left out, any free space in the group', 'pvmove /dev/sdd1', 'vgreduce');
M('vgrename', 'rename a volume group', 'vgrename OLD NEW', 'OLD NEW :: the names', 'vgrename vg_web vg_www');
M('lvrename', 'rename a logical volume', 'lvrename VG OLD NEW\nlvrename VG/OLD NEW', 'OLD NEW :: the names', 'lvrename vg_web lv_web lv_www');
M('lvremove', 'remove a logical volume', 'lvremove VG/LV', '-y :: do not ask', 'lvremove vg_web/lv_old', 'vgremove, pvremove');
M('vgremove', 'remove a volume group', 'vgremove VG', '-y :: do not ask', 'vgremove vg_old', 'lvremove');
M('pvremove', 'remove LVM labels from a physical volume', 'pvremove DEVICE', 'DEVICE :: must not be in a group', 'pvremove /dev/sdd1', 'vgremove');
M('lvreduce', 'reduce the size of a logical volume, shrink', 'lvreduce [options] LV', '-L SIZE :: new total size, or -SIZE to take away\n-r, --resizefs :: shrink the filesystem safely first', 'lvreduce -r -L -1G /dev/vg_web/lv_old', 'resize2fs');
M('lvchange', 'change attributes of a logical volume', 'lvchange [options] LV', '--compression y|n :: VDO compression\n--deduplication y|n :: VDO deduplication\n-a y|n :: activate or not', 'lvchange --deduplication n vg_web/lv_vdo', 'vdostats');
M('xfs_growfs', 'expand an XFS filesystem', 'xfs_growfs MOUNTPOINT', 'MOUNTPOINT :: it must be mounted', 'xfs_growfs /srv', 'lvextend');
M('resize2fs', 'resize an ext2, ext3 or ext4 filesystem', 'resize2fs DEVICE [SIZE]', 'SIZE :: left out, fills the device\nShrinking :: unmount and run e2fsck -f first', 'resize2fs /dev/vg_web/lv_old 5G', 'e2fsck, lvreduce');
M('e2fsck', 'check an ext2, ext3 or ext4 filesystem', 'e2fsck [options] DEVICE', '-f :: check even if it looks clean\n-y :: answer yes to everything', 'e2fsck -f /dev/sdc2', 'resize2fs');
M('vdostats', 'show usage statistics of VDO volumes', 'vdostats [options]', '--human-readable :: readable units', 'vdostats', 'lvcreate, lvchange');
M('stratis', 'manage Stratis storage pools and filesystems', 'stratis {pool | filesystem | blockdev} COMMAND', 'pool create POOL DEVICE... :: create a pool\npool add-data POOL DEVICE :: add a disk\npool list, pool destroy POOL :: list or destroy\nblockdev list :: disks in use\nfilesystem create [--size SIZE] POOL FS :: create\nfilesystem snapshot POOL FS SNAP :: snapshot\nfilesystem destroy POOL FS :: destroy\n/dev/stratis/POOL/FS :: device path\nfstab option :: x-systemd.requires=stratisd.service', 'stratis pool create web /dev/sdd', 'fstab');
M('dd', 'convert and copy a file, block by block', 'dd if=INPUT of=OUTPUT [bs=SIZE] [count=N]', 'if= :: input, such as /dev/zero\nof= :: output\nbs= :: block size\ncount= :: number of blocks', 'dd if=/dev/zero of=/tmp/test bs=1M count=10');
M('fallocate', 'reserve space for a file', 'fallocate -l SIZE FILE', '-l, --length SIZE :: size, such as 1G', 'fallocate -l 1G /srv/big.img', 'dd, mkswap');
M('at', 'run commands once at a later time', 'at [-f FILE] TIME', '-f FILE :: read the commands from a file\n-l, or atq :: list jobs\n-c JOB :: show a job\n-d JOB, or atrm JOB :: delete a job\nTIME :: 13:09, noon, midnight, 4pm tomorrow, now + 2 days\n/etc/at.allow :: only these users may use at, one per line\n/etc/at.deny :: these may not, if at.allow is missing', 'at -f clean.sh noon friday', 'crontab'); MAN.atq = MAN.atrm = MAN.at;
M('systemd.timer', 'timer unit configuration, scheduling with systemd', '/etc/systemd/system/NAME.timer', '[Timer] :: the section\nOnCalendar=DOW YYYY-MM-DD HH:MM:SS :: clock time, * for any\nOnBootSec=TIME :: time after boot\nOnUnitActiveSec=TIME :: time after the last run\nPersistent=true :: run a missed job after boot\n[Install] with WantedBy=timers.target :: so it can be enabled\nComments :: on their own line, starting with #', 'OnCalendar=*-*-01 00:00:00\nis the first of every month\n\nsystemctl enable --now backup.timer', 'systemd.service');
M('systemd.service', 'service unit configuration', '/etc/systemd/system/NAME.service', '[Unit] Description= :: a short text\n[Service] :: the section\nType=oneshot :: runs once and ends\nExecStart=PATH :: command, full path\nNice=N :: nice value\n[Install] WantedBy= :: target that starts it', '[Service]\nType=oneshot\nExecStart=/usr/bin/touch /tmp/ran', 'systemd.timer, systemctl');
M('ps', 'report a snapshot of current processes', 'ps [options]', 'aux :: every process, with user, CPU and memory\nlax :: every process, with nice values\n-e :: every process\n-o COLUMNS :: choose columns, such as pid,ni,nice,command\n-p PID :: one process', 'ps -eo pid,user,command', 'top, pgrep');
M('jobs', 'list and control background jobs of the shell', 'jobs\nbg [%N]\nfg [%N]\nCOMMAND &', '& :: start in the background\nCtrl+Z :: stop the running job\nbg %N :: continue job N in the background\nfg %N :: bring job N to the foreground\njobs -l :: show process IDs', 'dnf update -y &\njobs', 'ps');
M('pgrep', 'look up processes by name', 'pgrep [options] PATTERN', '-l :: also show the name\n-u USER :: only this user', 'pgrep -l sshd', 'pkill');
M('pkill', 'send a signal to processes by name, user or terminal', 'pkill [-SIGNAL] [options] [PATTERN]', '-9 :: SIGKILL, cannot be ignored\n-u USER :: processes of this user\n-t TERMINAL :: processes on this terminal, such as pts/0', 'pkill -u anna', 'kill, killall');
M('kill', 'send a signal to a process by ID', 'kill [-SIGNAL] PID', '(none) :: SIGTERM, 15\n-9 :: SIGKILL\n-l :: list all signals', 'kill -9 1200', 'pkill, killall');
M('killall', 'end processes by exact name', 'killall [-SIGNAL] NAME', '-u USER :: only this user', 'killall firefox', 'kill, pkill');
M('top', 'show processes live', 'top [options]', '-b :: batch mode, for saving to a file\n-n N :: stop after N updates\nu :: key to show one user\nShift+P :: key to sort by CPU\nShift+M :: key to sort by memory', 'top -b -n 3 > /tmp/top.txt', 'ps');
M('uptime', 'show how long the system has been running and its load', 'uptime', '-p :: only the uptime, in words', 'uptime');
M('scp', 'copy files securely over SSH', 'scp [options] SOURCE DEST', 'USER@HOST:PATH :: the remote side\n-r :: copy a directory\n-P PORT :: port, capital P\n-i KEY :: private key file', 'scp -r site anna@web:/srv', 'sftp');
M('sftp', 'interactive secure file transfer', 'sftp [options] USER@HOST', 'put FILE :: upload\nget FILE :: download\nls, rm :: list or remove on the server\nlls :: list locally\n-P PORT :: port', 'sftp anna@web', 'scp');
M('ssh_config', 'SSH client configuration and aliases, ~/.ssh/config', 'Host ALIAS\n  KEYWORD VALUE', 'Host :: the alias\nHostName :: real name or address\nUser :: login name\nPort :: port\nIdentityFile :: private key\nMode of the file :: 600, and 700 for ~/.ssh', 'Host web\n  HostName web.example.com\n  User anna', 'sshd_config');
M('sshd_config', 'SSH server configuration, /etc/ssh/sshd_config', 'KEYWORD VALUE', 'PermitRootLogin yes|no :: root login\nPasswordAuthentication yes|no :: password login\nPubkeyAuthentication yes|no :: key login\nPort N :: port, also needs SELinux and the firewall\nMatch User NAME :: the lines below only apply to this user', 'Match User anna\n  PasswordAuthentication yes\n\nsystemctl restart sshd', 'ssh_config');
M('journald.conf', 'journal service configuration, /etc/systemd/journald.conf', '[Journal]\nKEY=VALUE', 'Storage=persistent :: keep logs in /var/log/journal\nSystemMaxUse=SIZE :: the most space to use\nSystemKeepFree=SIZE :: space to leave free\nMaxRetentionSec=TIME :: the longest to keep entries, such as 1week', '[Journal]\nSystemMaxUse=200M', 'journalctl');
M('rsyslog.conf', 'system logging rules, /etc/rsyslog.conf and /etc/rsyslog.d', 'FACILITY.SEVERITY  DESTINATION', '* :: any facility or severity\nauthpriv, mail, cron :: facilities\ndebug, info, warning, err, crit :: severities, with everything above\nnone :: leave this facility out\n/path/file :: write to a file\n@HOST:PORT :: forward over UDP\n@@HOST:PORT :: forward over TCP', 'cron.* /var/log/cron\n*.err @192.168.1.5:514', 'logger');
M('logger', 'write a message to the system log', 'logger [options] MESSAGE', '-p FACILITY.SEVERITY :: such as mail.err\n-t TAG :: mark the line', 'logger -p local0.err test', 'rsyslog.conf');
M('logrotate', 'rotate and compress log files', 'logrotate [options] CONFIG', '-f :: force a rotation now\n-d :: only show what would happen', 'logrotate -d /etc/logrotate.conf');
M('ausearch', 'search the audit log', 'ausearch [options]', '-x NAME :: by executable\n-ua USER :: by user\n-m TYPE :: by type, such as AVC\n-ts TIME :: from this time', 'ausearch -m AVC -ts recent', 'sealert');
M('ss', 'show network sockets and open ports', 'ss [options]', '-t :: TCP\n-u :: UDP\n-l :: listening only\n-n :: numbers, not names\n-p :: show the process\n-e :: more details\nnetstat :: the older tool, same letters\nlsof -i -P -n :: the same from the process side', 'ss -tn');
M('hosts', 'static table of host names, /etc/hosts', 'ADDRESS  NAME  [ALIAS...]', 'ADDRESS :: IP address\nNAME :: full name\nALIAS :: short names\n/etc/nsswitch.conf :: sets the order of files and DNS\n/etc/resolv.conf :: DNS servers, written by NetworkManager', '10.0.0.5 web.example.com web', 'nmcli');
M('selinux', 'SELinux modes and configuration, /etc/selinux/config', 'SELINUX=MODE', 'enforcing :: block and log\npermissive :: only log\ndisabled :: off\nSELINUXTYPE=targeted :: the policy\nLabel format :: user:role:type:level\n/.autorelabel :: relabel everything at the next boot\n/var/log/audit/audit.log :: where denials go', 'SELINUX=enforcing', 'sestatus, setenforce, semanage');
M('sestatus', 'show the SELinux status', 'sestatus [-v]', 'Current mode :: now\nMode from config file :: at the next boot\ngetenforce :: prints only the current mode', 'sestatus', 'setenforce, selinux');
M('touch', 'create an empty file or update its time', 'touch FILE', '/.autorelabel :: makes SELinux relabel at the next boot', 'touch notes.txt', 'selinux');
M('chcon', 'change the SELinux context of a file temporarily', 'chcon [options] FILE', '-t TYPE :: new type\n-R :: recursive\n--reference=FILE :: copy the label of another file', 'chcon -t samba_share_t /srv/a.txt', 'semanage-fcontext, restorecon');
M('getsebool', 'get SELinux boolean values', 'getsebool [-a] [BOOLEAN]', '-a :: show all', 'getsebool httpd_enable_homedirs', 'setsebool');
M('sealert', 'explain SELinux denials', 'sealert [options]', '-a FILE :: analyse a log file\n-l ID :: show one alert, the ID is in /var/log/messages\nPackage :: setroubleshoot-server', 'sealert -l "*"', 'ausearch');
M('ls', 'list directory contents', 'ls [options] [FILE]', '-l :: details\n-d :: the directory itself, not its contents\n-Z :: SELinux label\n-R :: recursive', 'ls -lZ /srv');
M('chrony.conf', 'chrony time service configuration, /etc/chrony.conf', 'server HOST [options]\npool HOST [options]', 'server HOST :: one time server\npool HOST :: a name with many servers\niburst :: fast first measurement\nService :: chronyd', 'pool 2.rhel.pool.ntp.org iburst', 'chronyc, timedatectl');
M('chronyc', 'client for the chrony time service', 'chronyc COMMAND', 'sources [-v] :: time sources, with explanations\ntracking :: how close the clock is', 'chronyc tracking', 'chrony.conf');
add('tuned-adm', 'off :: turn tuning off');
M('exports', 'NFS server export table, /etc/exports', 'DIRECTORY CLIENT(OPTIONS)', 'CLIENT :: host, network such as 10.1.0.0/16, or *\nrw, ro :: read-write or read-only\nsync :: write before replying\nroot_squash :: client root becomes nobody, default\nno_root_squash :: client root stays root\nexportfs -r :: apply changes', '/srv/iso 192.168.5.0/24(ro,sync)', 'exportfs, showmount');
M('exportfs', 'maintain the table of exported NFS filesystems', 'exportfs [options]', '-r :: export everything in /etc/exports again\n-a :: all directories\n-v :: show details', 'exportfs -v', 'exports');
M('showmount', 'show mount information of an NFS server', 'showmount -e HOST', '-e, --exports :: the export list', 'showmount -e server1', 'exports');
M('auto.master', 'master map for autofs, /etc/auto.master', 'MOUNTPOINT MAP [OPTIONS]', '/- MAP :: a direct map, with full paths in the map\n/DIR MAP :: an indirect map, names appear under /DIR\n--timeout=N :: unmount after N idle seconds', '/home/remote /etc/auto.home --timeout=60', 'autofs');
M('autofs', 'format of the automounter maps', 'KEY [-OPTIONS] LOCATION', 'KEY :: full path in a direct map, a name in an indirect map\n-fstype=nfs4 :: filesystem type\n-rw,sync :: mount options\nSERVER:/PATH :: location\n* and & :: any name, and that name again', 'docs -ro server1:/srv/docs\n/mnt/iso -fstype=nfs4 server1:/srv/iso', 'auto.master');
M('subscription-manager', 'register RHEL systems and manage Red Hat repositories', 'subscription-manager COMMAND', 'register, unregister :: join or leave\nidentity, status :: current state\nrefresh :: get the latest data\nclean :: remove local data\nattach --auto :: deprecated\nrepos --list, --list-enabled :: show repositories\nrepos --enable=ID, --disable=ID :: switch one', 'subscription-manager repos --list', 'dnf');
M('yum.repos.d', 'repository files for dnf, /etc/yum.repos.d/NAME.repo', '[ID]\nname=TEXT\nbaseurl=URL\nenabled=1\ngpgcheck=0|1\ngpgkey=URL', '[ID] :: unique, no spaces\nbaseurl :: http://, ftp:// or file:///path\nenabled :: 1 or 0\ngpgcheck :: 1 checks signatures\ngpgkey :: where the key is', '[tools]\nname=Tools\nbaseurl=https://repo.example.org/tools\nenabled=1\ngpgcheck=0', 'dnf'); MAN['dnf.conf'] = MAN['yum.repos.d'];
M('podman', 'manage containers, images, pods and volumes', 'podman COMMAND [options]', 'login, logout REGISTRY :: registry account\nsearch, pull, images, rmi :: images\nps -a :: containers, also stopped\nstart, stop, restart, rm -f NAME :: control\nlogs NAME :: output\nexec -it NAME CMD :: run inside a running container\ncp SRC NAME:DEST :: copy files\ninspect NAME [--format TEMPLATE] :: details\nvolume create NAME :: named volume\npod create --name NAME :: pod', 'podman stop db', 'podman-run, podman-build, quadlet');
M('podman-run', 'run a command in a new container', 'podman run [options] IMAGE [COMMAND]', '-d :: in the background\n--name NAME :: container name\n-p HOST:CONTAINER :: publish a port\n-v HOST:CONTAINER:Z :: mount a directory. Z is a private label, z a shared one\n-e NAME=VALUE :: environment variable\n--env-file FILE :: variables from a file\n-it :: interactive terminal\n--pod POD :: join a pod', 'podman run -d --name cache -p 6379:6379 redis', 'podman');
M('podman-build', 'build an image from a Containerfile', 'podman build [options] DIRECTORY', '-t NAME:TAG :: image name\n-f FILE :: another file name', 'podman build -t app:1 -f Web.file .', 'Containerfile');
M('podman-generate', 'generate systemd unit files for containers', 'podman generate systemd [options]', '--name NAME :: which container\n--files :: write to a file\n--new :: create a new container on each start\nStatus :: deprecated, see quadlet', 'podman generate systemd --name cache --files', 'quadlet, loginctl');
M('Containerfile', 'build instructions for a container image', 'INSTRUCTION ARGUMENTS', 'FROM IMAGE :: base image\nRUN COMMAND :: run while building\nCOPY SRC DEST :: copy files in\nEXPOSE PORT :: document a port\nCMD ["PROGRAM","ARG"] :: what runs at the start', 'FROM ubi9/ubi\nRUN dnf -y install nginx\nCMD ["nginx", "-g", "daemon off;"]', 'podman-build');
M('quadlet', 'run containers as systemd services with .container files', '~/.config/containers/systemd/NAME.container\n/etc/containers/systemd/NAME.container', '[Container] :: the section\nImage= :: image\nPublishPort=HOST:CONTAINER :: port\nVolume=HOST:CONTAINER:Z :: mount\nEnvironment=NAME=VALUE :: variable\n[Install] WantedBy=default.target :: start at boot\nsystemctl --user daemon-reload :: creates NAME.service', '[Container]\nImage=redis\nPublishPort=6379:6379', 'podman, loginctl'); MAN['podman-systemd.unit'] = MAN.quadlet;
M('skopeo', 'inspect and copy images on remote registries', 'skopeo COMMAND', 'inspect docker://IMAGE :: details without a download\nlogin REGISTRY :: registry account\ncopy SRC DEST :: copy between registries', 'skopeo inspect docker://quay.io/podman/hello', 'podman');
M('loginctl', 'control the systemd login manager', 'loginctl COMMAND', 'enable-linger USER :: keep user services running without a login\nshow-user USER :: details, such as Linger\nlist-users :: logged-in users\nterminate-user USER :: end all sessions', 'loginctl list-users', 'systemctl');
M('cat', 'print files', 'cat FILE...', '>> FILE :: append the output to a file', 'cat a.txt >> b.txt');
M('umount', 'unmount a filesystem', 'umount DEVICE|DIR', '-l :: lazy, when it is busy', 'umount /mnt', 'mount');
M('free', 'show memory and swap use', 'free [options]', '-h :: readable units\n-m :: MiB', 'free -h', 'swapon');

// ---------- Smaller items from the notes
Object.assign(DEF, { curl: { v: 'o', l: { output: 'o' } }, su: {}, ip: {} });
A('w23', 'Firewall', 'List only the services allowed in the default zone.', 'firewall-cmd --list-services', '--list-ports shows opened ports. --get-services lists every service name firewalld knows.');
A('w24', 'Firewall', 'List only the ports opened in the default zone.', 'firewall-cmd --list-ports', 'A port allowed through a service does not appear here.');
A('w25', 'Firewall', 'Permanently stop blocking ping requests (echo-request) and apply it now.', reload('--remove-icmp-block=echo-request'), 'It is the reverse of --add-icmp-block.', W('--remove-icmp-block=echo-request'));
A('w26', 'Firewall', 'Show which zone is the default.', 'firewall-cmd --get-default-zone', 'Commands without --zone act on this zone.');
A('n19', 'Network', 'Show which process listens on which port, starting from open files: network files, ports as numbers, addresses as numbers. Keep only listening ones.', 'lsof -i -P -n | grep LISTEN', '-i is network files, -P keeps port numbers and -n keeps addresses.');
A('n20', 'Network', 'Show the IP addresses of the interface bond0.', 'ip addr show bond0', 'ip a lists every interface.', { alt: ['ip a show bond0', 'ip address show bond0', 'ip a s bond0', 'ip addr show dev bond0'] });
A('f8', 'Files', 'Create /srv/nfs/fun along with any missing parent directories.', 'mkdir -p /srv/nfs/fun', '-p also gives no error if the directory exists.', { ok: 'v' });
A('u19', 'Users', 'Switch to the user alice with a full login shell.', 'su - alice', 'The dash loads her environment and home directory.', { alt: ['su -l alice', 'su --login alice'] });
A('u20', 'Users', 'Open /etc/sudoers.d/analyst in the safe sudo editor.', 'visudo -f /etc/sudoers.d/analyst', 'visudo checks the syntax before it saves.');
A('e18', 'SELinux', 'Turn off the boolean nfs_export_all_rw permanently, with semanage.', 'semanage boolean -m --off nfs_export_all_rw', 'setsebool -P nfs_export_all_rw off does the same.', { v: 'getsebool nfs_export_all_rw' });
A('e19', 'SELinux', 'Delete every local file context rule you added.', 'semanage fcontext -D', 'Run restorecon afterwards to apply the default labels.');
A('k27', 'Software', 'Download http://repo.example.com/RPM-GPG-KEY-example and save it as /etc/pki/rpm-gpg/RPM-GPG-KEY-example.', 'curl -o /etc/pki/rpm-gpg/RPM-GPG-KEY-example http://repo.example.com/RPM-GPG-KEY-example', '-o sets the output file. Then import the key with rpm --import.', { alt: ['curl http://repo.example.com/RPM-GPG-KEY-example -o /etc/pki/rpm-gpg/RPM-GPG-KEY-example'] });
A('k28', 'Software', 'Search package names and summaries for httpd with dnf.', 'dnf search httpd', 'Use dnf provides when you know a file or command instead.');
A('k29', 'Software', 'Show the details of the package httpd with dnf, whether or not it is installed.', 'dnf info httpd', 'rpm -qi only works for installed packages.');
A('k30', 'Software', 'Remove the package httpd without a prompt.', 'dnf remove -y httpd', 'It also removes packages that depend on it, so read the list first.');
A('o19', 'Logs', 'Delete old journal entries until the journal uses at most 100 MB.', 'journalctl --vacuum-size=100M', '--vacuum-files=10 keeps only ten archived files.');
A('q23', 'Containers', 'Stop the container web, then start it again, with two commands.', 'podman stop web\npodman start web', 'podman restart does both.');
A('q24', 'Containers', 'Run mariadb in the background, taking its variables from /home/user/myapp.env.', 'podman run -d --env-file /home/user/myapp.env mariadb', 'One NAME=VALUE per line. It keeps passwords out of your history.');
A('q25', 'Containers', 'Run myimage in the background, named myapp, with the named volume mydata at /var/data.', 'podman run -d --name myapp -v mydata:/var/data myimage', 'A name with no slash is a named volume. A path is a bind mount.', { v: 'podman volume inspect mydata' });
A('q26', 'Containers', 'Remove all local images.', 'podman rmi -a', 'Images used by a container are refused unless you add -f.', { ok: 'f' });
add('firewall-cmd', '--list-services, --list-ports :: only services or only ports\n--get-services :: every known service name\n--remove-icmp-block=TYPE :: allow the type again');
add('semanage', 'boolean -m --off NAME :: turn a boolean off');
add('journalctl', '--vacuum-files=N :: keep only N archived files\n--no-pager :: print without a pager');
add('rpm', '-q NAME --qf FORMAT :: choose what to print');
add('subscription-manager', 'list --consumed, --available :: attached or available subscriptions');
add('dnf', 'module list --enabled, --installed :: only these streams\nmodule info --profile NAME :: packages in each profile');
add('timedatectl', 'tzselect :: a separate command with a menu to find your zone');
M('curl', 'download or send data with URLs', 'curl [options] URL', '-o FILE :: save to this file\n-O :: save under the remote name\n-I :: headers only', 'curl -o page.html https://example.com');
M('su', 'switch user', 'su [-] [USER]', '-, -l :: start a full login shell\n-c COMMAND :: run one command', 'su - anna');
M('visudo', 'edit sudoers files safely', 'visudo [-f FILE]', '-f FILE :: edit this file\n-c :: only check the syntax', 'visudo -c', 'sudoers');
M('mkdir', 'make directories', 'mkdir [options] DIR', '-p :: create missing parents\n-m MODE :: set the mode', 'mkdir -p /srv/web/html');
M('lsof', 'list open files and network connections', 'lsof [options]', '-i :: network files\n-P :: port numbers\n-n :: addresses as numbers\n-u USER :: files of a user', 'lsof -u anna', 'ss');
M('ip', 'show and change addresses, routes and devices', 'ip {addr | route | link} [show]', 'addr show IF :: addresses\nroute :: routing table\nlink :: interfaces', 'ip route', 'nmcli');
M('truncate', 'shrink or extend a file to a given size', 'truncate -s SIZE FILE', '-s SIZE :: the new size, 0 empties the file', 'truncate -s 0 old.log');
M('df', 'show free space on filesystems', 'df [options] [PATH]', '-h :: readable units\n-T :: filesystem type\n-i :: inodes instead of space', 'df -hT /srv', 'mount');
M('reboot', 'restart the machine', 'reboot', 'systemctl reboot :: the same\nsystemctl default :: leave emergency mode and go on with the boot', 'systemctl reboot', 'systemctl');
M('ssh', 'log in to a remote machine', 'ssh [options] [USER@]HOST', '-p PORT :: port\n-i KEY :: private key file\n-v :: show what happens, for finding errors', 'ssh -p 2222 anna@web', 'ssh_config, sshd_config');
}
