// Labs: whole setups, with config files written in an editor. Loaded after incidents.js, whose helpers it uses.
// goals: a command (s, alt, re, need, early) or a file (path, any, init, valid, a). Order is free except for need.
// then: goals that come for free when this one is done at the right moment.
const rows = t => t.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(l => l && !l.startsWith('#'));
// INI files: want is {section: {key: [pattern, hint, optional]}}
const ini = want => t => {
  const got = {}, err = []; let s = null;
  for (const l of rows(t).filter(l => l[0] !== ';')) {
    const h = l.match(/^\[(.+)\]$/); if (h) { s = h[1].trim(); got[s] ??= {}; continue }
    const m = l.match(/^([^=\s]+) ?= ?(.*)$/); if (!m) { err.push('This is not KEY=VALUE: ' + l); continue }
    if (!s) { err.push('A [section] line must come first.'); break } got[s][m[1]] = m[2].replace(/^"(.*)"$/, '$1')
  }
  for (const k in want) {
    if (!got[k]) { err.push('The section [' + k + '] is missing.'); continue }
    for (const x in want[k]) { const [re, hint, opt] = want[k][x], v = got[k][x]; if (v === undefined) { if (!opt) err.push('[' + k + '] has no ' + x + '.') } else if (!re.test(v)) err.push('[' + k + '] ' + x + ' is not right. ' + hint) }
  }
  return err;
};
// Tables such as fstab: want is [[pattern, message]]. Lines that were there must stay.
const table = (want, init = '') => t => { const r = rows(t); return [...rows(init).filter(l => !r.includes(l)).map(l => 'You removed a line that was there: ' + l), ...want.filter(w => !r.some(l => w[0].test(l))).map(w => w[1])] };
const YES = [/^(1|true|yes|on)$/i, 'Use 1.', true], NO = [/^(0|false|no|off)$/i, 'Use 0.'], ANY = [/\S/, 'Give it a name.'];
const FSTAB = 'UUID=4f1c-root / xfs defaults 0 0\nUUID=91be-boot /boot xfs defaults 0 0\n';
const MASTER = '/misc /etc/auto.misc\n/net -hosts\n+dir:/etc/auto.master.d\n+auto.master\n';
const fstabLab = (re, msg, a) => ({ path: '/etc/fstab', init: FSTAB, valid: table([[re, msg]], FSTAB), a: FSTAB + a, m: '/etc/fstab is saved.', man: 'fstab' });
const fwGoals = (rule, what) => ({
  fw: { s: 'firewall-cmd --permanent ' + rule, m: 'success', h: 'The firewall must allow ' + what + ', also after a reboot.' },
  live: { s: 'firewall-cmd --reload', alt: ['systemctl restart firewalld'], free: ['firewall-cmd ' + rule], need: ['fw'], early: 'success\n(But no new rule was saved yet.)', m: 'success', h: 'Load the saved firewall rule.' } });
const pk = (...p) => new RegExp('^(dnf|yum) (-y )?install( -y)?' + p.map(x => `(?=.* ${x}( |$))`).join('') + '( \\S+)+$');

const LABS = [
{ id: 'b-local', t: 'Local repository from an ISO', d: 'Software', host: 'client1',
  text: 'This server has no internet. The RHEL 9 ISO is at /root/rhel9.iso. Use it as a local repository.',
  req: [['The ISO is mounted at /mnt/rhel, also after a reboot', ['dir', 'tab', 'mnt']], ['Repository local-baseos: files in /mnt/rhel/BaseOS, enabled, no GPG check', ['repo']], ['Repository local-appstream: files in /mnt/rhel/AppStream, enabled, no GPG check', ['repo']], ['The package httpd is installed from it', ['inst']]],
  look: [[/^mount -o/, 'Mounted, but only until the next reboot.'], [/^ls .*\/mnt\/rhel/, '(empty)', { mnt: 'AppStream  BaseOS  EFI  images  media.repo' }], [/^ls .*yum\.repos\.d/, 'redhat.repo'], [/^ls .*\/root/, 'rhel9.iso'], [/^dnf (clean|makecache)/, 'Done.'], [/^findmnt --verify/, 'Success, no errors or warnings detected']],
  goals: { dir: { s: 'mkdir -p /mnt/rhel', alt: ['mkdir /mnt/rhel'], m: '/mnt/rhel exists.', h: 'You need a directory to mount the ISO on.' },
    tab: { ...fstabLab(/^\/root\/rhel9\.iso \/mnt\/rhel iso9660 (loop|ro|defaults)(,(loop|ro|defaults))* 0 0$/, 'There is no correct line for the ISO. Order: device, directory, type, options, 0, 0. The type of an ISO is iso9660.', '/root/rhel9.iso /mnt/rhel iso9660 loop,ro 0 0'), h: 'It must survive a reboot, so the mount goes in /etc/fstab.' },
    mnt: { s: 'mount -a', alt: ['mount /mnt/rhel'], need: ['dir', 'tab'], early: 'Nothing was mounted at /mnt/rhel. You need the directory and the line in fstab.', m: '/mnt/rhel is mounted.', h: 'Mount everything that is in fstab.' },
    repo: { path: '/etc/yum.repos.d/local.repo', any: /^\/etc\/yum\.repos\.d\/[\w.-]+\.repo$/, init: '', valid: ini({ 'local-baseos': { name: ANY, baseurl: [/^file:\/\/\/mnt\/rhel\/BaseOS\/?$/, 'Use file:// and then the full path.'], enabled: YES, gpgcheck: NO }, 'local-appstream': { name: ANY, baseurl: [/^file:\/\/\/mnt\/rhel\/AppStream\/?$/, 'Use file:// and then the full path.'], enabled: YES, gpgcheck: NO } }), a: '[local-baseos]\nname=Local BaseOS\nbaseurl=file:///mnt/rhel/BaseOS\nenabled=1\ngpgcheck=0\n\n[local-appstream]\nname=Local AppStream\nbaseurl=file:///mnt/rhel/AppStream\nenabled=1\ngpgcheck=0', m: 'The repository file is saved.', h: 'Write one file that ends in .repo in /etc/yum.repos.d, with two sections.', man: 'yum.repos.d' },
    inst: { s: 'dnf install -y httpd', re: pk('httpd'), need: ['mnt', 'repo'], early: 'Error: There are no enabled repositories, or they cannot be read.', m: 'Installed: httpd', h: 'Install the package to test the repositories.' },
    check: { s: 'dnf repolist', re: /^(dnf|yum) repolist( --?(all|v|enabled))?( all)?$/, m: 'repo id            repo name\nlocal-appstream    Local AppStream\nlocal-baseos       Local BaseOS', h: 'List the repositories.' } },
  w: 'file:/// has three slashes: two from file:// and one from the path. RHEL always needs both BaseOS and AppStream.' },

{ id: 'b-remote', t: 'Remote repository with a GPG key', d: 'Software', host: 'client1',
  text: 'The company runs its own repository at http://repo.example.com/rhel9/BaseOS.\nPackages are signed. The key is at http://repo.example.com/RPM-GPG-KEY-example.',
  req: [['Repository example-baseos uses that address and is enabled', ['repo']], ['Signatures are checked with the company key', ['repo']], ['The repository old-repo is disabled, but not deleted', ['off']], ['The package tmux is installed', ['inst']]],
  look: [[/^ls .*yum\.repos\.d/, 'old.repo'], [/^(rpm|rpmkeys) --import/, 'Key imported. dnf can also import it itself when gpgkey is set.'], [/^curl\b/, 'HTTP/1.1 200 OK'], [/^cat .*old\.repo/, '[old-repo]\nname=Old\nbaseurl=http://old.example.com/repo\nenabled=1\ngpgcheck=0'], [/^dnf (clean|makecache)/, 'Done.']],
  goals: { repo: { path: '/etc/yum.repos.d/example.repo', any: /^\/etc\/yum\.repos\.d\/(?!old\.)[\w.-]+\.repo$/, init: '', valid: ini({ 'example-baseos': { name: ANY, baseurl: [/^http:\/\/repo\.example\.com\/rhel9\/BaseOS\/?$/, 'Compare it with the address in the task.'], enabled: YES, gpgcheck: [/^(1|true|yes|on)$/i, 'Signatures must be checked.'], gpgkey: [/^(http:\/\/repo\.example\.com|file:\/\/\/etc\/pki\/rpm-gpg)\/RPM-GPG-KEY-example$/, 'Give the address of the key.'] } }), a: '[example-baseos]\nname=Example BaseOS\nbaseurl=http://repo.example.com/rhel9/BaseOS\nenabled=1\ngpgcheck=1\ngpgkey=http://repo.example.com/RPM-GPG-KEY-example', m: 'The repository file is saved.', h: 'Write a .repo file in /etc/yum.repos.d. Two lines are about the signature.', man: 'yum.repos.d' },
    off: { s: 'dnf config-manager --set-disabled old-repo', alt: ['dnf config-manager --disable old-repo'], m: 'old-repo is disabled.', h: 'dnf can switch a repository off without an editor.', man: 'dnf' },
    inst: { s: 'dnf install -y tmux', re: pk('tmux'), need: ['repo'], early: 'No match for argument: tmux', m: 'Importing GPG key 0x8D3F1C22\nInstalled: tmux', h: 'Install the package to test it.' },
    check: { s: 'dnf repolist', re: /^(dnf|yum) repolist( --?(all|v|enabled))?( all)?$/, m: 'repo id           repo name\nexample-baseos    Example BaseOS', h: 'List the enabled repositories.' } },
  w: 'gpgcheck turns the check on and gpgkey says where the key is. Without the key, the first install fails.' },

{ id: 'b-nfs', t: 'NFS server', d: 'NFS and autofs', host: 'files01',
  text: 'Share a directory for the developers with every machine in 192.168.100.0/24.',
  req: [['The NFS server is installed, runs now and starts at boot', ['inst', 'svc']], ['The group devs exists with GID 5000', ['grp']], ['/srv/share belongs to root and devs, with mode 2775', ['dir', 'own', 'mode']], ['/srv/share is exported read-write with sync to 192.168.100.0/24 only', ['exp', 'apply']], ['The firewall allows NFS, also after a reboot', ['fw', 'live']]],
  look: [[/^systemctl status nfs/, 'Active: inactive (dead)', { svc: 'Active: active (exited)' }], [/^(ls|stat) .*\/srv/, 'drwxr-xr-x. root root /srv/share', { mode: 'drwxrwsr-x. root devs /srv/share' }], [/^firewall-cmd .*--list/, 'services: dhcpv6-client ssh', { live: 'services: dhcpv6-client nfs ssh' }], [/^firewall-cmd .*(mountd|rpc-bind)/, 'success\n(Only needed for showmount and NFSv3.)']],
  goals: { inst: { s: 'dnf install -y nfs-utils', re: pk('nfs-utils'), m: 'Installed: nfs-utils', h: 'The package is not named after the service.', man: 'dnf' },
    grp: { s: 'groupadd -g 5000 devs', m: 'Group devs (5000) created.', h: 'Create the group with a fixed number, because NFS compares numbers.' },
    dir: { s: 'mkdir -p /srv/share', alt: ['mkdir /srv/share'], m: '/srv/share exists.', h: 'Create the directory.' },
    own: { s: 'chown root:devs /srv/share', alt: ['chgrp devs /srv/share', 'chown :devs /srv/share'], ok: 'Rv', need: ['dir', 'grp'], early: 'The directory and the group have to exist first.', m: 'root:devs /srv/share', h: 'Set the owner and the group.' },
    mode: { s: 'chmod 2775 /srv/share', alt: ['chmod 02775 /srv/share'], ok: 'v', need: ['dir'], early: "chmod: cannot access '/srv/share': No such file or directory", m: 'drwxrwsr-x /srv/share', h: 'New files must get the group of the directory.' },
    svc: { s: 'systemctl enable --now nfs-server', need: ['inst'], early: 'Failed to enable unit: Unit file nfs-server.service does not exist.', then: S => S.done.has('exp') && S.done.has('dir') ? ['apply'] : [], m: 'nfs-server runs, now and at boot.', h: 'Start it now and at boot, in one command.' },
    exp: { path: '/etc/exports', init: '', valid: table([[/^\/srv\/share 192\.168\.100\.0\/24\((?=[^)]*\brw\b)(?=[^)]*\bsync\b)(?![^)]*\basync\b)[\w,]+\)$/, 'There is no correct line for /srv/share. Order: directory, network(options). No space before the bracket.']]), a: '/srv/share 192.168.100.0/24(rw,sync)', m: '/etc/exports is saved.', h: 'What is shared, and with whom, is in one file in /etc.', man: 'exports' },
    apply: { s: 'exportfs -r', alt: ['systemctl restart nfs-server', 'systemctl reload nfs-server'], ok: 'av', need: ['exp', 'dir', 'svc'], early: 'Nothing new was exported. You need the directory, the line in /etc/exports and the running service.', m: 'exporting 192.168.100.0/24:/srv/share', h: 'Make the server read /etc/exports again.' },
    ...fwGoals('--add-service=nfs', 'NFS'),
    check: { s: 'exportfs -v', re: /^(exportfs( -v| -s)?|showmount -e.*)$/, m: '/srv/share  192.168.100.0/24(sync,wdelay,rw,root_squash)', h: 'Show what is shared.' } },
  w: 'Five parts: package, directory, /etc/exports, service, firewall. The last two are easy to forget, because everything seems to work on the server itself.' },

{ id: 'b-nfsc', t: 'NFS client, mounted at boot', d: 'NFS and autofs', host: 'client1',
  text: 'files01 shares /srv/share. Mount it on this client for good.',
  req: [['The share is mounted at /mnt/share', ['inst', 'dir', 'mnt']], ['It is mounted at every boot, after the network is up', ['tab']]],
  look: [[/^showmount -e/, 'Export list for files01:\n/srv/share 192.168.100.0/24'], [/^ping/, '0% packet loss'], [/^mount (-t nfs4? )?files01:/, 'Mounted, but only until the next reboot.'], [/^findmnt --verify/, 'Success, no errors or warnings detected']],
  goals: { inst: { s: 'dnf install -y nfs-utils', re: pk('nfs-utils'), m: 'Installed: nfs-utils', h: 'The client needs the NFS tools too.', man: 'dnf' },
    dir: { s: 'mkdir -p /mnt/share', alt: ['mkdir /mnt/share'], m: '/mnt/share exists.', h: 'Create the mount point.' },
    tab: { ...fstabLab(/^files01:\/srv\/share \/mnt\/share nfs4? (?=\S*\b_netdev\b)[\w,.=]+ 0 0$/, 'There is no correct line for the share. Order: server:/path, directory, type, options, 0, 0. One option makes it wait for the network.', 'files01:/srv/share /mnt/share nfs defaults,_netdev 0 0'), h: 'At every boot means /etc/fstab. The device is server:/path.' },
    mnt: { s: 'mount -a', alt: ['mount /mnt/share'], need: ['inst', 'dir', 'tab'], early: 'Nothing was mounted at /mnt/share. You need the package, the directory and the line in fstab.', m: '/mnt/share is mounted.', h: 'Test the line now, not at the next reboot.' },
    check: { s: 'findmnt /mnt/share', re: /^(findmnt|df|mount$|ls .*\/mnt\/share).*/, m: '/mnt/share  files01:/srv/share  nfs4  rw,relatime', h: 'Show the mount.' } },
  w: 'showmount -e SERVER tells you the exact path. _netdev stops the boot from waiting for a network that is not there yet.' },

{ id: 'b-auto', t: 'Autofs with an indirect map', d: 'NFS and autofs', host: 'client1',
  text: 'files01 shares /srv/projects/alpha. It should be mounted only when someone opens it.',
  req: [['autofs runs now and starts at boot', ['inst', 'svc']], ['Opening /mnt/projects/alpha mounts files01:/srv/projects/alpha read-write', ['master', 'map', 'load']], ['Use an indirect map in /etc/auto.projects', ['master', 'map']]],
  look: [[/^showmount -e/, 'Export list for files01:\n/srv/projects/alpha 192.168.100.0/24'], [/^systemctl status autofs/, 'Active: inactive (dead)', { svc: 'Active: active (running)' }], [/^mkdir .*\/mnt\/projects/, 'Fine, but not needed: autofs creates it.'], [/^automount -m/, 'Mount point: /mnt/projects\nsource(s): file /etc/auto.projects']],
  goals: { inst: { s: 'dnf install -y autofs nfs-utils', re: pk('autofs', 'nfs-utils'), m: 'Installed: autofs nfs-utils', h: 'Install the automounter and the NFS tools together.', man: 'dnf' },
    master: { path: '/etc/auto.master', any: /^\/etc\/auto\.master(\.d\/[\w-]+\.autofs)?$/, init: MASTER, valid: table([[/^\/mnt\/projects \/etc\/auto\.projects( --?\S+)*$/, 'There is no correct line. It has the parent directory, then the name of the map file.']]), a: MASTER + '/mnt/projects /etc/auto.projects', m: '/etc/auto.master is saved.', h: 'The master file connects the parent directory, /mnt/projects, with a map file.', man: 'auto.master' },
    map: { path: '/etc/auto.projects', init: '', valid: table([[/^alpha (-(?!\S*\bro\b)\S+ )?files01:\/srv\/projects\/alpha$/, 'There is no correct line. It has the name alpha, -options, then server:/path.']]), a: 'alpha -rw,sync files01:/srv/projects/alpha', m: '/etc/auto.projects is saved.', h: 'In an indirect map, the first word is only the last part of the path.', man: 'autofs' },
    svc: { s: 'systemctl enable --now autofs', need: ['inst'], early: 'Failed to enable unit: Unit file autofs.service does not exist.', then: S => S.done.has('master') && S.done.has('map') ? ['load'] : [], m: 'autofs runs, now and at boot.', h: 'Start it now and at boot.' },
    load: { s: 'systemctl restart autofs', alt: ['systemctl reload autofs'], need: ['svc', 'master', 'map'], early: 'autofs has nothing new to read yet.', m: 'autofs has read the maps.', h: 'autofs must read the changed files.' },
    check: { s: 'ls /mnt/projects/alpha', re: /^(ls|cd|findmnt|df)\b.*\/mnt\/projects\/alpha\/?$/, m: 'plan.txt  src\n(Mounted from files01:/srv/projects/alpha)', h: 'Open the directory by its full name.' } },
  w: 'Master: the parent directory and a map. Map: the name, the options and the source. ls /mnt/projects can look empty until you open alpha.' },

{ id: 'b-direct', t: 'Autofs with a direct map', d: 'NFS and autofs', host: 'client1',
  text: 'files01 shares /srv/docs. It should appear as /docs when someone opens it, and nobody may change it from here.\nautofs and nfs-utils are installed, but autofs is not running.',
  req: [['autofs runs now and starts at boot', ['svc']], ['Opening /docs mounts files01:/srv/docs read-only', ['master', 'map', 'load']], ['Use a direct map in /etc/auto.direct', ['master', 'map']]],
  look: [[/^showmount -e/, 'Export list for files01:\n/srv/docs 192.168.100.0/24'], [/^systemctl status autofs/, 'Active: inactive (dead)', { svc: 'Active: active (running)' }], [/^rpm -q/, 'autofs and nfs-utils are installed']],
  goals: { master: { path: '/etc/auto.master', any: /^\/etc\/auto\.master(\.d\/[\w-]+\.autofs)?$/, init: MASTER, valid: table([[/^\/- \/etc\/auto\.direct( --?\S+)*$/, 'There is no correct line. A direct map has a special first word instead of a directory.']]), a: MASTER + '/- /etc/auto.direct', m: '/etc/auto.master is saved.', h: 'The master file must say that full paths are in the map.', man: 'auto.master' },
    map: { path: '/etc/auto.direct', init: '', valid: table([[/^\/docs -(?=\S*\bro\b)\S+ files01:\/srv\/docs$/, 'There is no correct line. It has the full path, -options with read-only, then server:/path.']]), a: '/docs -ro,sync files01:/srv/docs', m: '/etc/auto.direct is saved.', h: 'In a direct map, the first word is the full path.', man: 'autofs' },
    svc: { s: 'systemctl enable --now autofs', then: S => S.done.has('master') && S.done.has('map') ? ['load'] : [], m: 'autofs runs, now and at boot.', h: 'Start it now and at boot.' },
    load: { s: 'systemctl restart autofs', need: ['svc', 'master', 'map'], early: 'autofs has nothing new to read yet.', m: 'autofs has read the maps.', h: 'autofs must read the changed files.' },
    check: { s: 'ls /docs', re: /^(ls|cd|findmnt|df)\b.*\/docs\/?$/, m: 'handbook.pdf\n(Mounted read-only from files01:/srv/docs)', h: 'Open the directory.' } },
  w: 'Direct: /- in the master file and full paths in the map. Indirect: a parent directory in the master file and names in the map.' },

{ id: 'b-home', t: 'Home directories with autofs', d: 'NFS and autofs', host: 'client1',
  text: 'Every user has a home on files01, such as files01:/home/remote/mei. On this client it must appear under the same path, for any user, without listing the names.\nautofs and nfs-utils are installed.',
  req: [['One line in /etc/auto.home works for every user, read-write', ['map']], ['The homes appear under /home/remote', ['master', 'load']], ['SELinux allows home directories on NFS, also after a reboot', ['bool']], ['autofs runs now and starts at boot', ['svc']]],
  look: [[/^showmount -e/, 'Export list for files01:\n/home/remote 192.168.100.0/24'], [/^getsebool/, 'use_nfs_home_dirs --> off', { bool: 'use_nfs_home_dirs --> on' }], [/^systemctl status autofs/, 'Active: inactive (dead)', { svc: 'Active: active (running)' }], [/^(id|getent)/, 'mei: home directory /home/remote/mei'], [/^setsebool use/, 'On, but only until the next reboot.']],
  goals: { master: { path: '/etc/auto.master', any: /^\/etc\/auto\.master(\.d\/[\w-]+\.autofs)?$/, init: MASTER, valid: table([[/^\/home\/remote \/etc\/auto\.home( --?\S+)*$/, 'There is no correct line. It has the parent directory of the homes, then the map file.']]), a: MASTER + '/home/remote /etc/auto.home', m: '/etc/auto.master is saved.', h: 'Which directory is the parent of all these homes?', man: 'auto.master' },
    map: { path: '/etc/auto.home', init: '', valid: table([[/^\* (-(?!\S*\bro\b)\S+ )?files01:\/home\/remote\/&$/, 'There is no correct line. One sign matches any name, and another sign repeats that name in the source.']]), a: '* -rw,sync files01:/home/remote/&', m: '/etc/auto.home is saved.', h: 'Use a wildcard for the name.', man: 'autofs' },
    bool: { s: 'setsebool -P use_nfs_home_dirs on', alt: ['setsebool -P use_nfs_home_dirs 1', 'setsebool -P use_nfs_home_dirs=1', 'setsebool -P use_nfs_home_dirs=on', 'semanage boolean -m --on use_nfs_home_dirs'], m: 'The boolean is on, also after a reboot.', h: 'Find the boolean with: getsebool -a | grep nfs_home' },
    svc: { s: 'systemctl enable --now autofs', then: S => S.done.has('master') && S.done.has('map') ? ['load'] : [], m: 'autofs runs, now and at boot.', h: 'Start it now and at boot.' },
    load: { s: 'systemctl restart autofs', alt: ['systemctl reload autofs'], need: ['svc', 'master', 'map'], early: 'autofs has nothing new to read yet.', m: 'autofs has read the maps.', h: 'autofs must read the changed files.' },
    check: { s: 'ls /home/remote/mei', re: /^((ls|cd|findmnt|df)\b.*\/home\/remote\/\w+\/?|su - \w+)$/, m: 'Documents  notes.txt\n(Mounted from files01:/home/remote/mei)', h: 'Open the home of mei.' } },
  w: '* is any name and & is that name again. This line is worth learning by heart.' },

{ id: 'b-lvm', t: 'New disk with LVM, mounted at boot', d: 'Storage', host: 'db01',
  text: 'A new empty disk /dev/vdb is installed. Prepare it for the web files.',
  req: [['Volume group vg_data on /dev/vdb with 8 MiB extents', ['vg']], ['Logical volume lv_web with 50 extents', ['lv']], ['It is formatted as XFS', ['fs']], ['It is mounted at /web, also after a reboot', ['dir', 'tab', 'mnt']]],
  look: [[/^pvcreate \/dev\/vdb$/, 'Physical volume "/dev/vdb" successfully created.'], [/^(vgs|vgdisplay)/, 'No volume groups with free space.', { vg: 'vg_data  PE Size 8.00 MiB' }], [/^(lvs|lvdisplay)/, '(no new volumes)', { lv: 'lv_web  vg_data  400.00m' }], [/^(pvs|lsblk|fdisk)/, 'vdb   20G disk', { lv: 'vdb                20G disk\n└─vg_data-lv_web  400M lvm' }], [/^blkid/, '(no filesystem on the new volume)', { fs: '/dev/mapper/vg_data-lv_web: UUID="b7e2-web" TYPE="xfs"' }], [/^findmnt --verify/, 'Success, no errors or warnings detected']],
  goals: { vg: { s: 'vgcreate -s 8M vg_data /dev/vdb', m: 'Volume group "vg_data" successfully created', h: 'The extent size can only be chosen easily when the group is created.' },
    lv: { s: 'lvcreate -l 50 -n lv_web vg_data', ok: 'y', need: ['vg'], early: 'Volume group "vg_data" not found', m: 'Logical volume "lv_web" created.', h: '50 is a number of extents, not a size.' },
    fs: { s: 'mkfs.xfs /dev/vg_data/lv_web', alt: ['mkfs.xfs /dev/mapper/vg_data-lv_web', 'mkfs -t xfs /dev/vg_data/lv_web', 'mkfs -t xfs /dev/mapper/vg_data-lv_web'], ok: 'f', need: ['lv'], early: 'No such file or directory', m: 'The volume is formatted as XFS.', h: 'Put a filesystem on the volume.' },
    dir: { s: 'mkdir -p /web', alt: ['mkdir /web'], m: '/web exists.', h: 'Create the mount point.' },
    tab: { ...fstabLab(/^(\/dev\/vg_data\/lv_web|\/dev\/mapper\/vg_data-lv_web|UUID=b7e2-web) \/web xfs defaults 0 0$/, 'There is no correct line for /web. Order: device, directory, type, options, 0, 0. Use the default options.', '/dev/vg_data/lv_web /web xfs defaults 0 0'), h: 'It must survive a reboot.' },
    mnt: { s: 'mount -a', alt: ['mount /web'], need: ['fs', 'dir', 'tab'], early: 'Nothing was mounted at /web. You need the filesystem, the directory and the line in fstab.', m: '/web is mounted.', h: 'Test fstab now.' },
    check: { s: 'df -h /web', re: /^(df|findmnt|lsblk|mount$)/, m: '/dev/mapper/vg_data-lv_web  395M   24M  372M   7% /web', h: 'Show the mounted filesystem.' } },
  w: 'Practise this until you can do it from memory. 50 extents of 8 MiB are 400 MiB.' },

{ id: 'b-web', t: 'Web server on another port', d: 'Services', host: 'web01',
  text: 'Set up Apache for a test site on port 82. The files live in /srv/www, not in the usual place. SELinux stays enforcing.',
  req: [['httpd is installed, runs now and starts at boot', ['inst', 'svc']], ['/srv/www/index.html contains: Hello lab', ['dir', 'page']], ['Apache listens on port 82 and serves /srv/www. Put this in a file in /etc/httpd/conf.d', ['conf']], ['SELinux allows the port and the files, for good', ['port', 'rule', 'label']], ['The firewall allows port 82, also after a reboot', ['fw', 'live']]],
  look: [[/^systemctl status httpd/, 'Active: inactive (dead)', { svc: 'Active: active (running)' }], [/^(apachectl|httpd) /, 'Syntax OK'], [/^ls .*Z/, 'var_t  /srv/www', { label: 'httpd_sys_content_t  /srv/www' }], [/^semanage port -l/, 'http_port_t  tcp  80, 81, 443, 488, 8008, 8009, 8443, 9000'], [/^ss\b/, '*:22  sshd', { svc: '*:22  sshd\n*:82  httpd' }]],
  bad: [[/^setenforce (0|permissive)/i, 'The task says SELinux stays enforcing.'], [/^chcon /, 'That is undone by the next relabel. Save a rule in the policy.']],
  goals: { inst: { s: 'dnf install -y httpd', re: pk('httpd'), m: 'Installed: httpd', h: 'Install Apache.', man: 'dnf' },
    dir: { s: 'mkdir -p /srv/www', alt: ['mkdir /srv/www'], m: '/srv/www exists.', h: 'Create the directory.' },
    page: { path: '/srv/www/index.html', init: '', need: ['dir'], early: "No such directory: /srv/www", valid: t => /Hello lab/.test(t) ? [] : ['The page must contain: Hello lab'], a: 'Hello lab', m: 'The page is saved.', h: 'Write the page, with an editor or with echo.', man: 'ls' },
    conf: { path: '/etc/httpd/conf.d/lab.conf', any: /^\/etc\/httpd\/conf\.d\/[\w.-]+\.conf$/, init: '', need: ['inst'], early: 'No such directory: /etc/httpd/conf.d. Install httpd first.', a: 'Listen 82\nDocumentRoot "/srv/www"\n<Directory "/srv/www">\n    Require all granted\n</Directory>', valid: t => { const s = rows(t).join('\n').replace(/"/g, ''); return [[/^Listen (\S+:)?82$/m, 'The line that opens port 82 is missing.'], [/^DocumentRoot \/srv\/www\/?$/m, 'DocumentRoot must be /srv/www.'], [/^<Directory \/srv\/www\/?>\n[\s\S]*?^Require all granted$[\s\S]*?^<\/Directory>$/m, 'A <Directory "/srv/www"> block with "Require all granted" is missing or not closed.']].filter(x => !x[0].test(s)).map(x => x[1]) }, m: 'The configuration is saved.', h: 'Three things: the port, the directory of the files, and permission to read it.', man: 'httpd.conf' },
    port: { s: 'semanage port -a -t http_port_t -p tcp 82', alt: ['semanage port -m -t http_port_t -p tcp 82'], m: 'Port 82 now belongs to http_port_t.', h: 'SELinux decides which ports Apache may use.' },
    rule: { s: "semanage fcontext -a -t httpd_sys_content_t '/srv/www(/.*)?'", m: 'The rule is saved in the policy.', h: 'SELinux needs a rule for the new directory.' },
    label: { s: 'restorecon -Rv /srv/www', alt: ['restorecon -R /srv/www'], ok: 'F', need: ['rule', 'dir', 'page'], early: 'Nothing was relabelled yet. You need the rule, the directory and the page first.', m: 'Relabeled /srv/www to httpd_sys_content_t', h: 'Apply the rule to the files.' },
    svc: { s: 'systemctl enable --now httpd', need: ['inst', 'conf', 'port'], early: 'httpd cannot serve port 82 yet. It needs the package, your configuration and the SELinux port.', m: 'httpd runs, now and at boot.', h: 'Start it now and at boot, after the configuration and the port are ready.' },
    ...fwGoals('--add-port=82/tcp', 'port 82'),
    check: { s: 'curl http://localhost:82', re: /^curl\b.*:82\/?(index\.html)?$/, m: 'Hello lab', h: 'Open the page on port 82.' } },
  w: 'Six parts: package, files, configuration, SELinux port, SELinux label, firewall. If a page fails, go through them in this order.' },

{ id: 'b-timer', t: 'Nightly job with a systemd timer', d: 'Scheduling', host: 'app01',
  text: 'The script /usr/local/bin/cleanup.sh exists and can be run. Run it every night with a timer, not with cron.',
  req: [['cleanup.service runs the script once each time', ['service']], ['cleanup.timer starts it every day at 02:30', ['timer']], ['A run that was missed because the machine was off is made up', ['timer']], ['The timer is active now and after a reboot', ['reload', 'on']]],
  look: [[/^ls .*cleanup/, '-rwxr-xr-x. root root /usr/local/bin/cleanup.sh'], [/^systemctl (start|status) cleanup(\.service)?$/, 'cleanup.service: Deactivated successfully.'], [/^systemd-analyze/, 'Normalized form: *-*-* 02:30:00'], [/^systemctl (enable|start) .*cleanup\.service|^systemctl (enable|start)( --now)? cleanup$/, 'That is the service. The timer is what you need to enable.']],
  goals: { service: { path: '/etc/systemd/system/cleanup.service', init: '', valid: ini({ Service: { Type: [/^oneshot$/, 'It runs once and ends.'], ExecStart: [/^\/usr\/local\/bin\/cleanup\.sh$/, 'Use the full path of the script.'] } }), a: '[Unit]\nDescription=Nightly cleanup\n\n[Service]\nType=oneshot\nExecStart=/usr/local/bin/cleanup.sh', m: 'cleanup.service is saved.', h: 'The service says what to run. Your own units go in /etc/systemd/system.', man: 'systemd.service' },
    timer: { path: '/etc/systemd/system/cleanup.timer', init: '', valid: ini({ Timer: { OnCalendar: [/^((\*-)?\*-\* )?0?2:30(:00)?$/, 'Format: *-*-* HH:MM:SS'], Persistent: [/^(true|yes|1|on)$/i, 'Use true.'] }, Install: { WantedBy: [/^timers\.target$/, 'Timers have their own target.'] } }), a: '[Unit]\nDescription=Run the cleanup every night\n\n[Timer]\nOnCalendar=*-*-* 02:30:00\nPersistent=true\n\n[Install]\nWantedBy=timers.target', m: 'cleanup.timer is saved.', h: 'The timer says when, and has the same name as the service.', man: 'systemd.timer' },
    reload: { s: 'systemctl daemon-reload', need: ['service', 'timer'], early: 'Reloaded, but both files have to be ready first.', m: 'systemd has read the new units.', h: 'systemd does not see new files by itself.' },
    on: { s: 'systemctl enable --now cleanup.timer', need: ['reload'], early: 'Unit cleanup.timer could not be found. Are both files saved, and has systemd read them?', m: 'Created symlink /etc/systemd/system/timers.target.wants/cleanup.timer', h: 'Enable the timer, not the service.' },
    check: { s: 'systemctl list-timers', re: /^systemctl (list-timers.*|status cleanup\.timer)$/, m: 'NEXT                     UNIT           ACTIVATES\nSun 2026-12-20 02:30:00  cleanup.timer  cleanup.service', h: 'List the timers.' } },
  w: 'Two files with the same name: .service is what, .timer is when. Only the timer is enabled.' },

{ id: 'b-ssh', t: 'Key-only SSH login', d: 'SSH', host: 'srv1',
  text: 'You log in to srv1 as the user ops with a password. Change it to keys only. ssh-keygen and ssh-copy-id run on your laptop, the rest on srv1.',
  req: [['You have a key pair, and ops can log in to srv1 with it', ['key', 'copy']], ['root cannot log in over SSH', ['conf', 'restart']], ['Nobody can log in with a password', ['conf', 'restart']]],
  look: [[/^sshd -t$/, '(no errors)'], [/^sshd -T/, 'permitrootlogin yes\npasswordauthentication yes', { restart: 'permitrootlogin no\npasswordauthentication no' }], [/^ssh\b/, "ops@srv1's password:"], [/^ls .*\.ssh/, '(no keys)', { key: 'id_ed25519  id_ed25519.pub' }]],
  goals: { key: { s: 'ssh-keygen -t ed25519', re: /^ssh-keygen\b(?!.* -R)/, m: 'Your public key has been saved.', h: 'Create a key pair on your laptop.' },
    copy: { s: 'ssh-copy-id ops@srv1', re: /^ssh-copy-id( -i \S+)? ops@srv1$/, need: ['key'], early: 'ERROR: No identities found', m: 'Number of key(s) added: 1', h: 'Send the public key to the server.' },
    conf: { path: '/etc/ssh/sshd_config.d/10-keys.conf', any: /^\/etc\/ssh\/sshd_config(\.d\/[\w.-]+\.conf)?$/, init: '', valid: t => { const r = rows(t).map(l => l.replace(/ ?= ?/, ' ')); return [['PermitRootLogin', 'root login'], ['PasswordAuthentication', 'password login']].flatMap(([k, n]) => { const v = r.find(l => l.toLowerCase().startsWith(k.toLowerCase() + ' ')); return !v ? ['The line for ' + n + ' is missing.'] : / no$/i.test(v) ? [] : ['The line for ' + n + ' must turn it off. The first one counts.'] }) }, a: 'PermitRootLogin no\nPasswordAuthentication no', m: 'The sshd settings are saved.', h: 'Two lines in /etc/ssh/sshd_config, or in a file in /etc/ssh/sshd_config.d.', man: 'sshd_config' },
    restart: { s: 'systemctl restart sshd', alt: ['systemctl reload sshd'], need: ['conf', 'copy'], early: 'Not yet. Save the settings first, and copy your key, or you lock yourself out.', m: 'sshd uses the new settings.', h: 'sshd must read the new settings, but only after your key works.' },
    check: { s: 'ssh ops@srv1', re: /^ssh( -i \S+)? ops@srv1$/, m: 'Welcome to srv1. (No password was asked.)', h: 'Log in again to prove it.' } },
  w: 'The order protects you: key first, then turn passwords off. Keep one session open while you test.' },

{ id: 'b-net', t: 'Static network settings', d: 'Network', host: 'new01',
  text: 'This server gets its address by DHCP. The connection is called "Wired connection 1". You may set everything in one command or in several.',
  req: [['IPv4 address 192.168.100.60/24, gateway 192.168.100.1', ['ip', 'gw']], ['DNS server 192.168.100.10', ['dns']], ['The address is static, and all this is active', ['man', 'up']], ['The hostname is new01.lab.local', ['host']], ['The name files01 resolves to 192.168.100.20 without DNS', ['hosts']]],
  look: [[/^nmcli (c|con|connection)( show| s)?$/, 'NAME                TYPE      DEVICE\nWired connection 1  ethernet  enp1s0'], [/^ip (a|addr)/, 'enp1s0: 192.168.100.143/24 (dynamic)', { up: 'enp1s0: 192.168.100.60/24' }], [/^ip r/, 'default via 192.168.100.1'], [/^getent hosts files01/, '(nothing found)', { hosts: '192.168.100.20  files01' }], [/^nmcli (c|con|connection) reload/, '(no output)']],
  // One nmcli command may set several properties.
  hook: cmd => { const p = split(cmd)[0]?.w || []; if (p[0] !== 'nmcli' || !/^c/.test(p[1]) || !/^m/.test(p[2])) return null; let a = p.slice(3); if (a[0] === 'id') a.shift(); if (a[0] !== 'Wired connection 1') return { err: 'Error: unknown connection "' + (a[0] || '') + '". The name has spaces, so quote it.' };
    const k = []; for (let i = 1; i < a.length; i += 2) { const n = a[i], v = a[i + 1] || ''; const g = /^\+?ipv4\.addr/.test(n) ? ['ip', v === '192.168.100.60/24'] : /^ipv4\.gate/.test(n) ? ['gw', v === '192.168.100.1'] : /^\+?ipv4\.dns$/.test(n) ? ['dns', v === '192.168.100.10'] : /^ipv4\.meth/.test(n) ? ['man', v === 'manual'] : /^connection\.autoconnect$/.test(n) ? [null, true] : null; if (!g) return { err: 'Error: ' + n + ' is not a property you need here.' }; if (!g[1]) return { err: n + ' has the wrong value.' }; if (g[0]) k.push(g[0]) } return { k } },
  goals: { ip: { s: 'nmcli connection modify "Wired connection 1" ipv4.addresses 192.168.100.60/24', m: 'Address saved.', h: 'nmcli connection modify NAME PROPERTY VALUE. The name has spaces.' },
    gw: { s: 'nmcli connection modify "Wired connection 1" ipv4.gateway 192.168.100.1', m: 'Gateway saved.', h: 'Set the gateway in the same way.' },
    dns: { s: 'nmcli connection modify "Wired connection 1" ipv4.dns 192.168.100.10', m: 'DNS saved.', h: 'DNS is also a property of the connection.' },
    man: { s: 'nmcli connection modify "Wired connection 1" ipv4.method manual', m: 'The method is manual now.', h: 'It still asks DHCP. Which property decides that?' },
    up: { s: 'nmcli connection up "Wired connection 1"', re: /^nmcli c(on(nection)?)? u(p)? (id )?"Wired connection 1"$|^nmcli c(on(nection)?)? u(p)? (id )?'Wired connection 1'$/, need: ['ip', 'gw', 'dns', 'man'], early: 'Connection activated, but some settings are still missing.', m: 'Connection successfully activated.', h: 'modify only saves. Apply it.' },
    host: { s: 'hostnamectl set-hostname new01.lab.local', alt: ['hostnamectl hostname new01.lab.local'], m: 'The hostname is set.', h: 'Set it so that it stays after a reboot.' },
    hosts: { path: '/etc/hosts', init: '127.0.0.1 localhost localhost.localdomain\n::1 localhost localhost.localdomain\n', valid: table([[/^192\.168\.100\.20 (\S+ )*files01( \S+)*$/, 'There is no correct line for files01. The address comes first.']], '127.0.0.1 localhost localhost.localdomain\n::1 localhost localhost.localdomain\n'), a: '127.0.0.1 localhost localhost.localdomain\n::1 localhost localhost.localdomain\n192.168.100.20 files01', m: '/etc/hosts is saved.', h: 'A file in /etc lists names without DNS.', man: 'hosts' },
    check: { s: 'ip addr', re: /^(ip (a|addr).*|ping .*|nmcli d.*)$/, m: 'enp1s0: 192.168.100.60/24', h: 'Show the active address.' } },
  w: 'Four properties, then up. If you forget ipv4.method manual, DHCP still gives a second address.' },

{ id: 'b-quad', t: 'Container that starts at boot', d: 'Containers', host: 'ct01',
  text: 'You are the normal user webuser. The page is in /home/webuser/site. Run it in a container with Quadlet.',
  req: [['Unit web.container uses the image docker.io/library/httpd', ['dir', 'unit']], ['Host port 8080 goes to container port 80', ['unit']], ['/home/webuser/site is mounted at /usr/local/apache2/htdocs, with a private SELinux label', ['unit']], ['It runs now, and at boot without a login', ['reload', 'start', 'linger']]],
  look: [[/^podman ps/, '(no containers)', { start: 'docker.io/library/httpd  Up 10 seconds  0.0.0.0:8080->80/tcp  systemd-web' }], [/^podman pull/, 'Image downloaded.'], [/^systemctl --user enable/, 'Failed: the unit is generated. [Install] in the file already does this.'], [/^systemctl --user status/, 'Unit web.service could not be found.', { reload: 'Active: inactive (dead)', start: 'Active: active (running)' }], [/^(ls|id|whoami|loginctl show)/, 'webuser']],
  bad: [[/^systemctl (?!.*--user)(daemon-reload|start|enable|restart)/, 'That is the system instance. You are a normal user, so add --user.']],
  goals: { dir: { s: 'mkdir -p ~/.config/containers/systemd', alt: ['mkdir -p /home/webuser/.config/containers/systemd'], m: 'The directory exists.', h: 'Quadlet files of a user live in ~/.config/containers/systemd.', man: 'quadlet' },
    unit: { path: '~/.config/containers/systemd/web.container', any: /^(~|\/home\/webuser)\/\.config\/containers\/systemd\/web\.container$/, init: '', need: ['dir'], early: 'No such directory: ~/.config/containers/systemd', valid: ini({ Container: { Image: [/^docker\.io\/library\/httpd(:latest)?$/, 'Use the full name from the task.'], PublishPort: [/^8080:80(\/tcp)?$/, 'Host port first, then container port.'], Volume: [/^(\/home\/webuser|%h|~)\/site\/?:\/usr\/local\/apache2\/htdocs\/?:Z$/, 'HOST:CONTAINER:Z'] }, Install: { WantedBy: [/^(default|multi-user)\.target( default\.target)?$/, 'A user service starts with default.target.'] } }), a: '[Container]\nImage=docker.io/library/httpd\nPublishPort=8080:80\nVolume=/home/webuser/site:/usr/local/apache2/htdocs:Z\n\n[Install]\nWantedBy=default.target', m: 'web.container is saved.', h: 'Two sections: [Container] with three keys, and [Install].', man: 'quadlet' },
    reload: { s: 'systemctl --user daemon-reload', need: ['unit'], early: 'Reloaded, but there is no valid web.container yet.', m: 'web.service was generated.', h: 'systemd creates the service when it reads the file.' },
    start: { s: 'systemctl --user start web', alt: ['systemctl --user restart web'], need: ['reload'], early: 'Failed to start web.service: Unit web.service not found.', m: 'web.service is running.', h: 'Start the generated service.' },
    linger: { s: 'loginctl enable-linger', alt: ['loginctl enable-linger webuser', 'loginctl enable-linger $USER'], m: 'Services of webuser now run without a login.', h: 'Without this, everything stops when webuser logs out.' },
    check: { s: 'curl http://localhost:8080', re: /^curl\b.*:8080/, m: 'HTTP/1.1 200 OK. The site is online.', h: 'Open the page.' } },
  w: 'web.container becomes web.service after a daemon-reload. You never enable it, because [Install] does that.' },
];

const labStart = () => ({ done: new Set(), files: {}, bad: 0, edit: null });
const labGoalText = g => g.path ? 'vim ' + g.path + '\n' + g.a : g.s;
const isFile = (g, f) => g.path && (f === g.path || g.any?.test(f));
const missing = (g, S) => (g.need || []).filter(n => !S.done.has(n));
const labText = (g, S, k) => S.files[k] ?? g.init;
function labDone(lab, S, k, out) { S.done.add(k); const g = lab.goals[k]; out.push({ m: g.m, k: 'ok' }); for (const x of g.then?.(S) || []) S.done.add(x) }
// Saves a file. Returns the list of problems, empty when it is right.
function labSave(lab, S, k, text, out = []) {
  const g = lab.goals[k], err = g.valid(text); S.files[k] = text;
  if (err.length) S.done.delete(k); else labDone(lab, S, k, out);
  return err;
}
function labRun(lab, S, line) {
  const out = [], say = (m, k = 'out') => m && out.push({ m, k }), G = Object.entries(lab.goals), others = G.filter(([k]) => k !== 'check'), c = lab.goals.check;
  for (const cmd of parts(line)) {
    const left = others.filter(([k]) => !S.done.has(k));
    if (c.re.test(cmd) && !left.length) { S.done.add('check'); S.solved = true; say(c.m, 'ok'); return out }
    const ed = cmd.match(/^(?:vi|vim|nano|visudo -f) (\S+)$/), ct = cmd.match(/^(?:cat|less|more|head|tail) (\S+)$/), ec = cmd.match(/^echo (?:-e )?(["']?)(.*)\1 ?(>>?) ?(\S+)$/);
    const path = (ed || ct)?.[1] || ec?.[4];
    if (path) {
      const f = others.find(([, g]) => isFile(g, path));
      if (f) {
        const [k, g] = f;
        if (missing(g, S).length) { say(g.early); continue }
        if (ct) { say(labText(g, S, k) || '(empty)'); continue }
        if (ed) { S.edit = { k, path }; return out }
        const t = ec[3] === '>' ? ec[2] : (labText(g, S, k).replace(/\n*$/, '\n') + ec[2]).replace(/^\n/, '');
        if (labSave(lab, S, k, t, out).length) say('Saved, but the file is not right yet. Look at it with cat, or open it with vim.', 'dim');
        continue;
      }
      if (ed || ec) { const l = lab.look.find(l => l[0].test(cmd)); say(l ? l[1] : 'This lab does not need that file. Check the path in the task.', l ? 'out' : 'dim'); continue }
    }
    const h = lab.hook?.(cmd);
    if (h) { if (h.err) say(h.err, 'bad'); else if (h.k.length) h.k.forEach(k => labDone(lab, S, k, out)); continue }
    let hit = false, early = null, close = 0;
    for (const [k, g] of left) {
      if (g.path) continue;
      if (g.free && tryFit(g.free, '', cmd) === 3) { say('success\n(Only for the running firewall.)'); S.run = true; hit = true; if (S.done.has(g.need[0])) labDone(lab, S, k, out); break }
      const f = tryFit([g.s, ...(g.alt || [])], g.ok, cmd);
      if (f === 3 || g.re?.test(cmd)) { if (missing(g, S).length) { early ??= g.early; continue } labDone(lab, S, k, out); if (k === 'fw' && S.run) labDone(lab, S, 'live', out); hit = true; break }
      close = Math.max(close, f);
    }
    if (hit) continue;
    const bad = lab.bad?.find(b => b[0].test(cmd)); if (bad) { S.bad++; say(bad[1], 'bad'); continue }
    if (early) { say(early); continue }
    if (c.re.test(cmd)) { const l = lab.look.find(l => l[0].test(cmd)); if (!l) { say('Not finished yet. ' + left.length + (left.length === 1 ? ' step is' : ' steps are') + ' missing. Look at the list above.', 'dim'); continue } }
    const look = lab.look.find(l => l[0].test(cmd));
    if (look) { let o = look[1]; for (const k in look[2] || {}) if (S.done.has(k)) o = look[2][k]; say(o); continue }
    if (/^systemctl daemon-reload$/.test(cmd)) { say('(no output)'); continue }
    if (close) { say('Right command for this lab, but ' + (close === 2 ? 'check the arguments and their order.' : 'check the options.'), 'dim'); continue }
    if (others.some(([k, g]) => S.done.has(k) && g.s && tryFit([g.s, ...(g.alt || [])], g.ok, cmd) === 3)) { say('That is already done.', 'dim'); continue }
    const n = cmd.replace(/^sudo /, '').split(' ')[0];
    if (/^(getenforce|whoami|hostname|uptime|free)$/.test(cmd)) { say(cmd === 'hostname' ? lab.host : COMMON.find(x => x[0].test(cmd))[1]); continue }
    say(Object.hasOwn(MAN, n) || /^(echo|cd|ls|cat)$/.test(n) ? 'That does not change anything for this lab.' : 'bash: ' + n + ': command not found', 'dim');
  }
  return out;
}
MAN['httpd.conf'] = ['Apache configuration, /etc/httpd/conf/httpd.conf and /etc/httpd/conf.d/*.conf', 'DIRECTIVE VALUE', 'Listen PORT :: port to open\nDocumentRoot "/DIR" :: where the files are\n<Directory "/DIR"> ... </Directory> :: settings for one directory\nRequire all granted :: everyone may read it\napachectl configtest :: checks the syntax', 'Listen 8081\nDocumentRoot "/web"\n<Directory "/web">\n    Require all granted\n</Directory>', 'semanage-port, semanage-fcontext'];
