// Incident mode: tickets on a simulated server.
// look: [pattern, output, {goal: output once that goal is done}]. These never cost anything.
// goals: s is the command, alt other ways, need the goals that must come first, early what you see if you are too soon.
//        A goal with file is an edit: open starts the editor, lines are typed in any order.
// bad: [pattern, why it is a poor fix]. check: the proof that closes the ticket.
const HTTPD = 'httpd.service - The Apache HTTP Server\n   Active: ', OKWEB = 'HTTP/1.1 200 OK';
const INCIDENTS = [
{ id: 'i1', t: 'Every page says Forbidden', host: 'web01', d: 'SELinux', text: 'From: Marketing\nThe website files were moved to /srv/web last night. Since then every page says Forbidden.',
  look: [[/^curl\b/, 'HTTP/1.1 403 Forbidden', { apply: OKWEB }], [/^systemctl status httpd/, HTTPD + 'active (running)'], [/error_log/, "AH00035: access to /index.html denied (filesystem path '/srv/web/index.html')\n(13)Permission denied"], [/^journalctl .*httpd/, 'httpd[1201]: Server configured, listening on: port 80'],
    [/^ls .*Z.*\/srv/, 'system_u:object_r:var_t:s0 /srv/web', { apply: 'system_u:object_r:httpd_sys_content_t:s0 /srv/web' }], [/^ls .*Z.*\/var\/www/, 'system_u:object_r:httpd_sys_content_t:s0 /var/www/html'], [/^ls .*\/srv/, 'drwxr-xr-x. 2 root root 4096 Dec 18 01:10 /srv/web\n-rw-r--r--. 1 root root  812 Dec 18 01:10 index.html'],
    [/^(ausearch|sealert)\b|audit\.log/, 'avc: denied { getattr } comm="httpd" path="/srv/web/index.html"\n  scontext=system_u:system_r:httpd_t:s0\n  tcontext=system_u:object_r:var_t:s0 tclass=file'], [/httpd\.conf/, 'DocumentRoot "/srv/web"\n<Directory "/srv/web">\n    Require all granted']],
  goals: { rule: { s: "semanage fcontext -a -t httpd_sys_content_t '/srv/web(/.*)?'", m: 'The rule is saved in the policy. The files still have the old label.', h: 'The file modes are fine. Compare the label of /srv/web with the one of /var/www/html.' },
    apply: { s: 'restorecon -Rv /srv/web', alt: ['restorecon -R /srv/web'], ok: 'F', need: ['rule'], early: 'Nothing was relabelled. The policy has no rule for /srv/web yet.', m: 'Relabeled /srv/web from var_t to httpd_sys_content_t', h: 'The policy knows the right label now. Apply it to the files.' },
    check: { s: 'curl -I http://localhost', re: /^curl\b/, m: OKWEB, h: 'Open the page again to prove it works.' } },
  bad: [[/^setenforce (0|permissive)/i, 'The page opens, but now nothing on this server is protected. It has been switched back: fix the label instead.'], [/^chmod .*777/, 'Still Forbidden, and now anyone can change the website. The modes were never the problem.'], [/^chcon /, 'The page opens, but the next relabel undoes it. Make the rule permanent.']],
  w: 'Files that Apache serves need a type it may read. New directories get the type of their parent.' },

{ id: 'i2', t: 'Server did not come back after a reboot', host: 'db02', d: 'Filesystems', text: 'From: Night shift\ndb02 was rebooted for updates and is not online. The console shows "You are in emergency mode".\nYou are at that prompt now, logged in as root.',
  look: [[/^systemctl (--failed|list-units --failed)/, 'data.mount    loaded failed failed  /data'], [/^systemctl status data\.mount/, "Active: failed\nmount: /data: can't find LABEL=dta."], [/^journalctl\b/, "mount[712]: mount: /data: can't find LABEL=dta.\nsystemd[1]: Failed to mount /data.\nsystemd[1]: Dependency failed for Local File Systems."],
    [/^(cat|less|tail|grep).*fstab/, 'UUID=7c1e-root  /      xfs  defaults 0 0\nLABEL=dta       /data  xfs  defaults 0 0', { edit: 'UUID=7c1e-root  /      xfs  defaults 0 0\nLABEL=data      /data  xfs  defaults 0 0' }], [/^(blkid|lsblk|e2label|xfs_admin)\b/, '/dev/vda2: UUID="7c1e-root" TYPE="xfs"\n/dev/vdb1: LABEL="data" UUID="91ab-data" TYPE="xfs"'],
    [/^findmnt --verify/, '/data\n   [E] unreachable: LABEL=dta', { edit: 'Success, no errors or warnings detected' }], [/^(mount|findmnt)( \/)?$/, '/dev/vda2 on / type xfs (ro,relatime)', { rw: '/dev/vda2 on / type xfs (rw,relatime)' }], [/^systemctl daemon-reload/, ''], [/^mount -a/, "mount: /data: can't find LABEL=dta."]],
  goals: { rw: { s: 'mount -o remount,rw /', alt: ['mount -o rw,remount /'], m: 'The root filesystem is writable now.', h: 'Find the mount that failed. Then check whether the root filesystem can be written.' },
    edit: { s: 'vim /etc/fstab', file: '/etc/fstab', open: /^(vi|vim|nano) \/etc\/fstab$/, show: 'LABEL=dta       /data  xfs  defaults 0 0', ask: 'Type the corrected line.', lines: [/^(LABEL=data|UUID=91ab-data|\/dev\/vdb1)\s+\/data\s+xfs\s+defaults(,nofail)?\s+0\s+0$/], a: 'LABEL=data /data xfs defaults 0 0', re: /^sed -i ['"]?s\/(LABEL=)?dta\/(LABEL=)?data\/g?['"]? \/etc\/fstab$/, need: ['rw'], early: 'E45: the file is read-only. The root filesystem is mounted ro.', m: 'fstab is saved.', h: 'Compare the label in /etc/fstab with the real one from blkid.' },
    test: { s: 'mount -a', need: ['edit'], early: "mount: /data: can't find LABEL=dta.", m: 'No errors. /data is mounted.', h: 'Test fstab before you reboot.' },
    check: { s: 'reboot', re: /^(reboot|systemctl reboot|systemctl default|exit)$/, m: 'db02 login:', h: 'Boot the server normally.' } },
  bad: [[/^(reboot|systemctl (reboot|default)|exit)$/, 'The server stops at the same emergency prompt. Test with mount -a first.'], [/^mkfs/, 'Stopped you there. That would erase the data.']],
  w: 'One wrong label stopped the whole boot. For disks that are not essential, add nofail.' },

{ id: 'i3', t: 'Uploads fail', host: 'app01', d: 'Files', text: 'From: Support\nUsers cannot upload anything. The app says "No space left on device". The app must keep running.',
  look: [[/^df -i/, '/dev/mapper/rhel-var   12% /var'], [/^df\b/, 'Filesystem             Size  Used Avail Use% Mounted on\n/dev/mapper/rhel-root   20G  6.1G   14G  31% /\n/dev/mapper/rhel-var    40G   40G   20K 100% /var', { free: 'Filesystem             Size  Used Avail Use% Mounted on\n/dev/mapper/rhel-root   20G  6.1G   14G  31% /\n/dev/mapper/rhel-var    40G  4.0G   36G  10% /var' }],
    [/^(du|find|ls)\b.*\/var\/log/, '36G  /var/log/app/debug.log\n40M  /var/log/messages', { free: '0    /var/log/app/debug.log\n40M  /var/log/messages' }], [/^(du|find|ls)\b.*\/var/, '37G  /var/log\n1.2G /var/cache\n600M /var/lib'], [/^(du|find)\b/, '40G  /var\n4.8G /usr\n1.1G /home'], [/^(lsof|fuser)\b/, 'java  2211 app  w  /var/log/app/debug.log'],
    [/logrotate/, '/var/log/app/*.log {\n    monthly\n    rotate 12\n    copytruncate\n}', { rotate: '/var/log/app/*.log {\n    daily\n    rotate 7\n    copytruncate\n}' }], [/^journalctl --(vacuum|disk)/, 'Archived and active journals take up 180.0M.']],
  goals: { free: { s: 'truncate -s 0 /var/log/app/debug.log', re: /^((:|cat \/dev\/null|true)? ?> ?\/var\/log\/app\/debug\.log|cp \/dev\/null \/var\/log\/app\/debug\.log)$/, m: 'The log is empty and the app keeps writing to it.', h: 'Find the full filesystem, then follow the biggest directory down to one file. Empty that file without deleting it.' },
    rotate: { s: 'vim /etc/logrotate.d/app', file: '/etc/logrotate.d/app', open: /^(vi|vim|nano) \/etc\/logrotate\.d\/app$/, show: '    monthly\n    rotate 12', ask: 'Rotate every day and keep 7 copies. Type the two new lines.', lines: [/^daily$/, /^rotate 7$/], a: 'daily\nrotate 7', m: 'It will not fill up again.', h: 'It will fill again. Look at the rules for this log in /etc/logrotate.d/app.' },
    check: { s: 'df -h', re: /^df\b(?!.* -i)/, m: '/dev/mapper/rhel-var    40G  4.0G   36G  10% /var', h: 'Show the free space.' } },
  bad: [[/^rm .*debug\.log/, 'df still shows 100%. The app holds the deleted file open, so no space came back. The file has been put back: empty it instead.'], [/^(kill|pkill|killall|systemctl (stop|restart))\b/, 'The ticket says the app must keep running.']],
  w: 'A deleted file keeps its space while a process has it open. Emptying it frees the space at once.' },

{ id: 'i4', t: 'Mei cannot log in with her key', host: 'dev01', d: 'SSH', text: 'From: Mei\nI copied my SSH key to dev01 yesterday. It still says Permission denied (publickey). My colleagues have no problem.',
  look: [[/^(journalctl|tail|grep|cat|less)\b.*(sshd|secure)/, 'sshd[3312]: Authentication refused: bad ownership or modes for directory /home/mei/.ssh', { dir: 'sshd[3330]: Authentication refused: bad ownership or modes for file /home/mei/.ssh/authorized_keys', file: 'sshd[3341]: Accepted publickey for mei' }], [/^systemctl status sshd/, 'Active: active (running)'],
    [/^(ls|stat)\b.*mei/, 'drwx------. mei mei /home/mei\ndrwxrwxrwx. mei mei /home/mei/.ssh\n-rw-rw-rw-. mei mei /home/mei/.ssh/authorized_keys'], [/^cat .*authorized_keys/, 'ssh-ed25519 AAAAC3Nz... mei@laptop'], [/^ssh\b/, 'mei@localhost: Permission denied (publickey).'], [/^(sshd -T|cat .*sshd_config|grep .*sshd_config)/, 'PubkeyAuthentication yes\nStrictModes yes'], [/^(id|getent|chage -l)\b/, 'mei: the account is active']],
  goals: { dir: { s: 'chmod 700 /home/mei/.ssh', alt: ['chmod 0700 /home/mei/.ssh', 'chmod 700 ~mei/.ssh'], m: 'The directory is private now.', h: 'The client never says why. Read the sshd log on the server.' },
    file: { s: 'chmod 600 /home/mei/.ssh/authorized_keys', alt: ['chmod 0600 /home/mei/.ssh/authorized_keys', 'chmod 600 ~mei/.ssh/authorized_keys'], m: 'The key file is private now.', h: 'Look at the mode of the key file too.' },
    check: { s: 'ssh mei@localhost', re: /^(ssh .*mei@|journalctl .*sshd)/, m: 'Accepted publickey for mei', h: 'Try the login again, or read the sshd log.' } },
  bad: [[/^chmod .*777/, 'That is what broke it. sshd refuses keys that others could change.']],
  w: 'With StrictModes on, sshd ignores keys if others can write to them or to the directory.' },

{ id: 'i5', t: 'Only the server itself can open the site', host: 'web03', d: 'Firewall', text: 'From: Project team\nThe new web server is installed. It works when we test it on the server, but nobody else can open it. It uses plain http.',
  look: [[/^curl\b/, OKWEB], [/^systemctl status httpd/, HTTPD + 'active (running)'], [/^(ss|netstat|lsof)\b/, 'LISTEN  *:80   users:(("httpd",pid=1180))\nLISTEN  *:22   users:(("sshd",pid=902))'], [/^firewall-cmd .*--list/, 'public (active)\n  services: cockpit dhcpv6-client ssh\n  ports:'], [/^systemctl status firewalld/, 'Active: active (running)'], [/^(ausearch|sealert)\b/, '<no matches>']],
  goals: { perm: { s: 'firewall-cmd --permanent --add-service=http', alt: ['firewall-cmd --permanent --add-port=80/tcp'], m: 'success', h: 'The service runs and listens on every address. What stands between it and the users?' },
    live: { s: 'firewall-cmd --reload', free: ['firewall-cmd --add-service=http', 'firewall-cmd --add-port=80/tcp'], alt: ['systemctl restart firewalld'], need: ['perm'], early: 'success\n(But no new rule was saved yet.)', m: 'success', h: '--permanent does not change the running firewall.' },
    check: { s: 'firewall-cmd --list-all', re: /^firewall-cmd (--list-all|--list-services|--list-ports)/, m: 'services: cockpit dhcpv6-client http ssh', h: 'Show the running rules.' } },
  bad: [[/^systemctl .*(stop|disable|mask).*firewalld/, 'The site opens, and so does everything else on this server. Open one service instead.']],
  w: 'Works locally but not from outside: check the listening address first, then the firewall.' },

{ id: 'i6', t: 'Apache will not start', host: 'web04', d: 'SELinux', text: 'From: Omar\nI changed Apache to port 8888 as requested. Now it does not start. Users must reach it on 8888.',
  look: [[/^systemctl status httpd/, HTTPD + 'failed (Result: exit-code)', { start: HTTPD + 'active (running)' }], [/^(journalctl|tail|cat)\b.*(httpd|messages)/, '(13)Permission denied: AH00072: make_sock: could not bind to address [::]:8888'], [/^(apachectl|httpd) /, 'Syntax OK'], [/^(ss|netstat|lsof)\b/, 'LISTEN  *:22   users:(("sshd",pid=902))\n(nothing on 8888)', { start: 'LISTEN  *:22    sshd\nLISTEN  *:8888  httpd' }],
    [/^semanage port -l/, 'http_port_t   tcp   80, 81, 443, 488, 8008, 8009, 8443, 9000', { port: 'http_port_t   tcp   8888, 80, 81, 443, 488, 8008, 8009, 8443, 9000' }], [/^(ausearch|sealert)\b|audit\.log/, 'avc: denied { name_bind } comm="httpd" src=8888\n  tcontext=system_u:object_r:unreserved_port_t:s0 tclass=tcp_socket'], [/httpd\.conf/, 'Listen 8888'], [/^firewall-cmd .*--list/, 'services: dhcpv6-client http ssh\nports:', { live: 'services: dhcpv6-client http ssh\nports: 8888/tcp' }], [/^curl\b/, 'curl: (7) Failed to connect to localhost port 8888']],
  goals: { port: { s: 'semanage port -a -t http_port_t -p tcp 8888', alt: ['semanage port -m -t http_port_t -p tcp 8888'], m: 'Port 8888 now belongs to http_port_t.', h: 'The port is free and the configuration is fine, yet binding is denied. Who decides which ports Apache may use?' },
    start: { s: 'systemctl start httpd', alt: ['systemctl restart httpd', 'systemctl enable --now httpd'], need: ['port'], early: 'Job for httpd.service failed because the control process exited with error code.', m: 'httpd is running.', h: 'Try the service again.' },
    perm: { s: 'firewall-cmd --permanent --add-port=8888/tcp', m: 'success', h: 'Users must reach it from outside too.' },
    live: { s: 'firewall-cmd --reload', free: ['firewall-cmd --add-port=8888/tcp'], alt: ['systemctl restart firewalld'], need: ['perm'], early: 'success\n(But no new rule was saved yet.)', m: 'success', h: 'Load the saved firewall rule.' },
    check: { s: 'curl -I http://localhost:8888', re: /^curl .*8888/, m: OKWEB, h: 'Open the page on the new port.' } },
  bad: [[/^setenforce (0|permissive)/i, 'Apache starts, but the whole server lost its protection, and it fails again after a reboot.'], [/^systemctl .*(stop|disable|mask).*firewalld/, 'Open one port, not all of them.']],
  w: 'A new port needs three things: the service, SELinux and the firewall must agree.' },

{ id: 'i7', t: 'Nobody can save files', host: 'files02', d: 'LVM', text: 'From: Helpdesk\nUsers cannot save in their home directories. The VM team added an empty disk this morning. Nobody may be logged out.',
  look: [[/^df\b/, 'Filesystem            Type  Size  Used Avail Use% Mounted on\n/dev/mapper/rhel-home xfs    30G   30G   64K 100% /home', { fs: 'Filesystem            Type  Size  Used Avail Use% Mounted on\n/dev/mapper/rhel-home xfs    50G   30G   20G  60% /home' }], [/^(lsblk|blkid|fdisk -l)/, 'vda             50G disk\n├─rhel-root     15G lvm  /\n└─rhel-home     30G lvm  /home\nvdb             20G disk'],
    [/^(vgs|vgdisplay)/, 'VG    #PV #LV  VSize   VFree\nrhel    1   2  <50.00g     0', { vg: 'VG    #PV #LV  VSize   VFree\nrhel    2   2   69.99g <20.00g', lv: 'VG    #PV #LV  VSize   VFree\nrhel    2   2   69.99g     0' }], [/^(lvs|lvdisplay)/, 'LV    VG    LSize\nhome  rhel  30.00g\nroot  rhel  15.00g', { lv: 'LV    VG    LSize\nhome  rhel  <50.00g\nroot  rhel  15.00g' }], [/^(pvs|pvdisplay)/, 'PV         VG    PSize   PFree\n/dev/vda3  rhel  <50.00g    0', { vg: 'PV         VG    PSize   PFree\n/dev/vda3  rhel  <50.00g       0\n/dev/vdb   rhel  <20.00g <20.00g' }], [/^pvcreate \/dev\/vdb$/, 'Physical volume "/dev/vdb" successfully created.'], [/^(du|find)\b/, 'Many users, nothing unusual. They simply need more space.']],
  goals: { vg: { s: 'vgextend rhel /dev/vdb', m: 'Volume group "rhel" successfully extended', h: 'Which volume is /home on, and does its group have free space? Use the new disk.' },
    lv: { s: 'lvextend -r -l +100%FREE /dev/rhel/home', alt: ['lvextend -l +100%FREE /dev/rhel/home', 'lvextend -r -l +100%FREE /dev/mapper/rhel-home', 'lvextend -l +100%FREE /dev/mapper/rhel-home'], need: ['vg'], early: 'No free extents in the volume group rhel.', also: [/ -\w*r|--resizefs/, 'fs'], m: 'Logical volume rhel/home successfully resized.', h: 'The group has space now. Give it to the volume, and grow the filesystem with it.' },
    fs: { s: 'xfs_growfs /home', alt: ['xfs_growfs /dev/rhel/home', 'xfs_growfs /dev/mapper/rhel-home'], need: ['lv'], early: 'data size unchanged, skipping', m: 'data blocks changed', h: 'The volume is bigger but df shows no change. The filesystem is XFS.' },
    check: { s: 'df -h /home', re: /^df\b/, m: '/dev/mapper/rhel-home xfs    50G   30G   20G  60% /home', h: 'Show the free space.' } },
  bad: [[/^mkfs/, 'Stopped you there. Formatting would erase data.'], [/^umount/, 'Users are working. XFS grows while it is mounted.'], [/^resize2fs/, 'resize2fs: Bad magic number in super-block. This filesystem is XFS.']],
  w: 'Disk, group, volume, filesystem: the space must pass through all four. -r does the last two together.' },

{ id: 'i8', t: 'One server cannot mount the share', host: 'files01', d: 'NFS and autofs', text: 'From: App team\nOur new servers in 10.0.20.0/24 get "access denied by server" when they mount files01:/srv/uploads. The old servers in 10.0.10.0/24 are fine.\nThe new network needs the same access. You are on files01.',
  look: [[/^(exportfs( -v)?|exportfs -s)$/, '/srv/uploads  10.0.10.0/24(sync,wdelay,rw,root_squash)', { apply: '/srv/uploads  10.0.10.0/24(sync,wdelay,rw,root_squash)\n/srv/uploads  10.0.20.0/24(sync,wdelay,rw,root_squash)' }], [/^showmount -e/, 'Export list for files01:\n/srv/uploads 10.0.10.0/24', { apply: 'Export list for files01:\n/srv/uploads 10.0.10.0/24,10.0.20.0/24' }], [/^(cat|less|grep).*exports/, '/srv/uploads 10.0.10.0/24(rw,sync)'], [/^systemctl status nfs/, 'Active: active (exited)'], [/^firewall-cmd .*--list/, 'services: dhcpv6-client mountd nfs rpc-bind ssh'], [/^journalctl\b/, 'rpc.mountd[1402]: refused mount request from 10.0.20.7 for /srv/uploads: unmatched host'], [/^ls .*\/srv/, 'drwxrwsr-x. root webteam /srv/uploads']],
  goals: { edit: { s: 'vim /etc/exports', file: '/etc/exports', append: true, open: /^(vi|vim|nano) \/etc\/exports$/, show: '/srv/uploads 10.0.10.0/24(rw,sync)', ask: 'Type a line that gives 10.0.20.0/24 the same access.', lines: [/^\/srv\/uploads\s+(10\.0\.10\.0\/24\((rw,sync|sync,rw)\)\s+)?10\.0\.20\.0\/24\((rw,sync|sync,rw)\)$/], a: '/srv/uploads 10.0.20.0/24(rw,sync)', m: 'exports is saved.', h: 'Who may use the share now? Compare with the network in the ticket.' },
    apply: { s: 'exportfs -r', ok: 'av', alt: ['systemctl restart nfs-server', 'systemctl reload nfs-server'], need: ['edit'], early: 'Exported again, with the same clients as before.', m: 'The new table is active.', h: 'A saved file is not active yet.' },
    check: { s: 'exportfs -v', re: /^(exportfs( -v| -s)?|showmount -e.*)$/, m: '/srv/uploads  10.0.20.0/24(sync,wdelay,rw,root_squash)', h: 'Show what is shared now.' } },
  bad: [[/^systemctl .*(stop|disable|mask).*firewalld/, 'The request reached the server, so the firewall is not the cause.']],
  w: '"Access denied by server" means the server was reached and said no, so look in /etc/exports.' },

{ id: 'i9', t: 'The nightly report is missing', host: 'app02', d: 'Scheduling', text: 'From: Finance\nThe 02:00 report has not arrived since Monday. Omar says the script works when he runs it.\nThe job belongs to user omar. Do not change the time or the log file.',
  look: [[/^crontab .*-l/, '0 2 * * * report.sh >> /home/omar/report.log 2>&1', { edit: '0 2 * * * /home/omar/bin/report.sh >> /home/omar/report.log 2>&1' }], [/^cat .*(spool\/cron)/, '0 2 * * * report.sh >> /home/omar/report.log 2>&1'], [/report\.log/, '/bin/sh: line 1: report.sh: command not found\n/bin/sh: line 1: report.sh: command not found'], [/^(journalctl|grep|tail|cat)\b.*cron/, 'CROND[5521]: (omar) CMD (report.sh >> /home/omar/report.log 2>&1)'], [/^systemctl status crond/, 'Active: active (running)'], [/^(ls|find|which|stat|locate)\b/, '-rwxr-xr-x. omar omar /home/omar/bin/report.sh'], [/\/home\/omar\/bin\/report\.sh$/, 'Report written. It works by hand.'], [/cron\.(allow|deny)/, 'omar is allowed']],
  goals: { edit: { s: 'crontab -u omar -e', file: "omar's crontab", open: /^(crontab (-u omar -e|-e -u omar|-eu omar))$/, show: '0 2 * * * report.sh >> /home/omar/report.log 2>&1', ask: 'Type the corrected line.', lines: [/^0 2 \* \* \* \/home\/omar\/bin\/report\.sh >> ?\/home\/omar\/report\.log 2>&1$/], a: '0 2 * * * /home/omar/bin/report.sh >> /home/omar/report.log 2>&1', m: 'crontab: installing new crontab', h: 'cron did start the job. Read the log file that the job writes to.' },
    check: { s: 'crontab -u omar -l', re: /^crontab .*-l/, m: '0 2 * * * /home/omar/bin/report.sh >> /home/omar/report.log 2>&1', h: 'Show his crontab.' } },
  bad: [[/^crontab .*-r/, 'That deletes all of his jobs. They have been restored.'], [/^crontab -e$/, 'That is the crontab of root. The job belongs to omar.']],
  w: 'cron has a very short PATH. Use full paths, and send output to a log so you can see the error.' },

{ id: 'i10', t: 'The shop database keeps stopping', host: 'ct01', d: 'Containers', text: 'From: Shop team\nThe container shopdb stops right after it starts. It is new, so it can be recreated.\nImage: docker.io/library/mariadb. Root password: shop123. Keep the data in the volume shopdata at /var/lib/mysql.',
  look: [[/^podman ps$/, 'CONTAINER ID  IMAGE  COMMAND  STATUS  NAMES'], [/^podman (ps|container ls|container list) (-a|--all)/, 'CONTAINER ID  IMAGE                      STATUS                    NAMES\n4be2a1c90d11  docker.io/library/mariadb  Exited (1) 2 minutes ago  shopdb', { rm: 'CONTAINER ID  IMAGE  COMMAND  STATUS  NAMES' }], [/^podman (container )?logs/, '[ERROR] [Entrypoint]: Database is uninitialized and password option is not specified\n  You need to specify one of MARIADB_ROOT_PASSWORD, MARIADB_ALLOW_EMPTY_ROOT_PASSWORD'], [/^podman (container )?inspect/, '"ExitCode": 1\n"Env": [ "PATH=/usr/local/sbin:/usr/bin" ]\n"Mounts": []'], [/^podman (start|restart)/, 'shopdb\n(It stops again after a second.)'], [/^podman (images|volume)/, 'docker.io/library/mariadb  latest']],
  goals: { rm: { s: 'podman rm shopdb', alt: ['podman rm -f shopdb', 'podman container rm shopdb'], m: 'shopdb', h: 'Ask the container why it stopped. You cannot add a variable to an existing container, so remove it.' },
    run: { s: 'podman run -d --name shopdb -e MARIADB_ROOT_PASSWORD=shop123 -v shopdata:/var/lib/mysql docker.io/library/mariadb', alt: ['docker.io/library/mariadb:latest', 'mariadb', 'docker.io/library/mariadb'].flatMap(i => ['MARIADB', 'MYSQL'].flatMap(m => ['', ':Z'].map(z => `podman run -d --name shopdb -e ${m}_ROOT_PASSWORD=shop123 -v shopdata:/var/lib/mysql${z} ${i}`))), need: ['rm'], early: 'Error: the container name "shopdb" is already in use.', m: '9c01fe7ab2d4', h: 'Run it again in the background with the name, the missing variable and the volume.' },
    check: { s: 'podman ps', re: /^podman ps/, m: 'docker.io/library/mariadb  Up 20 seconds  shopdb', h: 'Is it still running?' } },
  bad: [[/^podman volume (rm|prune)/, 'Careful: that is where the data goes.']],
  w: 'When a container stops at once, podman logs nearly always has the reason.' },

{ id: 'i11', t: 'Omar leaves today', host: 'dev01', d: 'Users', text: 'From: HR\nOmar left the company an hour ago. Stop all his access now, including SSH keys, and end what he still has running. Remove his scheduled jobs.\nSave /home/omar as /root/omar-home.tar.gz. Keep the account itself for now.',
  look: [[/^(who|w|last)\b/, 'root   pts/0  10.0.0.4\nomar   pts/1  10.0.0.77', { kill: 'root   pts/0  10.0.0.4' }], [/^(ps|pgrep|top)\b/, 'omar  7001  sshd: omar@pts/1\nomar  7022  -bash\nomar  7100  python3 sync.py', { kill: '(no processes of omar)' }], [/^crontab .*-l/, '*/5 * * * * /home/omar/sync.py', { cron: 'no crontab for omar' }], [/^chage -l/, 'Account expires : never', { expire: 'Account expires : Jan 01, 1970' }], [/^passwd -S/, 'omar PS 2026-05-02'], [/^(id|getent)/, 'uid=1004(omar) gid=1004(omar) groups=1004(omar),3000(developers)'], [/^(ls|cat) .*omar/, 'bin  notes.txt  sync.py  .ssh/authorized_keys']],
  goals: { expire: { s: 'chage -E 0 omar', alt: ['usermod -e 1 omar', 'usermod -e 1970-01-01 omar', 'chage -E 1970-01-01 omar'], m: 'The account is expired. Keys do not work either.', h: 'Locking the password leaves his SSH key working. Which date would stop both?' },
    kill: { s: 'pkill -9 -u omar', alt: ['pkill -u omar', 'killall -u omar', 'killall -9 -u omar', 'loginctl terminate-user omar'], need: ['expire'], early: 'His session ended, and he logged in again ten seconds later.', m: 'All his processes ended.', h: 'He cannot log in again, but he is still logged in.' },
    cron: { s: 'crontab -u omar -r', alt: ['crontab -r -u omar'], m: 'His scheduled jobs are gone.', h: 'Does he have scheduled jobs?' },
    save: { s: 'tar -czf /root/omar-home.tar.gz /home/omar', ok: 'vp', m: 'The archive is written.', h: 'Archive his home directory under the name in the ticket.' },
    check: { s: 'chage -l omar', re: /^(chage -l omar|who|w|passwd -S omar)$/, m: 'Account expires : Jan 01, 1970', h: 'Show that the account is expired.' } },
  bad: [[/^userdel/, 'HR wants to keep the account for now.'], [/^rm .*omar/, 'HR wants his files.']],
  w: 'Close the door first, then end the sessions. Otherwise he can come straight back.' },

{ id: 'i12', t: 'Everything is slow', host: 'batch01', d: 'Processes', text: 'From: Operations\nbatch01 has been very slow since 14:00. The import must keep running, but give it a nice value of 15. A colleague says a test of his may still be running, and it can go.',
  look: [[/^uptime/, 'up 41 days,  load average: 4.12, 4.05, 3.80', { stop: 'up 41 days,  load average: 1.40, 2.90, 3.40' }], [/^nproc/, '2'], [/^(top|ps|pgrep|pidof)\b/, 'PID   USER    NI  %CPU  COMMAND\n5120  root     0  99.0  yes TEST\n4442  batch    0  96.5  /opt/import/import.sh\n 902  root     0   0.1  sshd', { stop: 'PID   USER    NI  %CPU  COMMAND\n4442  batch    0  97.0  /opt/import/import.sh\n 902  root     0   0.1  sshd', nice: 'PID   USER    NI  %CPU  COMMAND\n4442  batch   15  88.0  /opt/import/import.sh\n 902  root     0   0.1  sshd' }], [/^free/, 'Mem: 7.6Gi total, 5.1Gi free. Memory is fine.'], [/^(df|iostat|vmstat)/, 'Nothing unusual here.']],
  goals: { stop: { s: 'kill 5120', alt: ['kill -15 5120', 'kill -9 5120', 'kill -TERM 5120', 'killall yes', 'pkill yes', 'pkill -x yes', 'pkill -9 yes'], m: 'The test process ended.', h: 'List processes by CPU use. Which one is the forgotten test?' },
    nice: { s: 'renice -n 15 -p 4442', alt: ['renice -n 15 4442', 'renice 15 4442', 'renice 15 -p 4442'], m: '4442 (process ID) old priority 0, new priority 15', h: 'Lower the priority of the import while it runs.' },
    check: { s: 'uptime', re: /^(uptime|top|ps)\b/, m: 'load average: 1.40, 2.90, 3.40', h: 'Look at the load again.' } },
  bad: [[/^kill.* 4442|^(pkill|killall).*import/, 'The ticket says the import must keep running.'], [/^(reboot|systemctl reboot)/, 'A reboot would stop the import.']],
  w: 'Compare the load with the number of CPUs. Here it was 4 on a machine with 2.' },

{ id: 'i13', t: 'The shop cannot reach its database', host: 'shop01', d: 'SELinux', text: 'From: Shop team\nThe shop page says "Error establishing a database connection". The DBA says db01 is fine, and logging in to it from the shell of shop01 works. It must also work after a reboot.',
  look: [[/^curl\b/, 'Error establishing a database connection'], [/^(mysql|mariadb|nc|telnet|ping)\b/, 'Connected to db01 on port 3306.'], [/^systemctl status/, 'Active: active (running)'], [/^(ausearch|sealert)\b|audit\.log/, 'avc: denied { name_connect } comm="php-fpm" dest=3306\n  scontext=system_u:system_r:httpd_t:s0\n  tcontext=system_u:object_r:mysqld_port_t:s0'], [/^(getsebool|semanage boolean -l)/, 'httpd_can_network_connect --> off\nhttpd_can_network_connect_db --> off\nhttpd_can_sendmail --> off', { bool: 'httpd_can_network_connect_db --> on' }], [/^firewall-cmd .*--list/, 'services: dhcpv6-client http https ssh'], [/^(journalctl|tail|cat)\b/, 'php-fpm: mysqli_connect(): (HY000/2002): Permission denied']],
  goals: { bool: { s: 'setsebool -P httpd_can_network_connect_db on', alt: ['setsebool -P httpd_can_network_connect_db 1', 'setsebool -P httpd_can_network_connect_db=1', 'setsebool -P httpd_can_network_connect_db=on', 'semanage boolean -m --on httpd_can_network_connect_db'], m: 'The boolean is on, also after a reboot.', h: 'It works from your shell but not from the web server. What treats those two differently?' },
    check: { s: 'curl http://localhost', re: /^curl\b/, m: 'HTTP/1.1 200 OK. The shop is open.', h: 'Open the page again.' } },
  bad: [[/^setsebool (?!-P)httpd/, 'It works, until the next reboot. The ticket says it must last.'], [/^setsebool -P httpd_can_network_connect[ =]/, 'It works, but now the web server may connect to anything. There is a smaller boolean, only for databases.'], [/^setenforce (0|permissive)/i, 'It works, but nothing on this server is protected any more.']],
  w: 'Your shell is not confined by SELinux, but services are. Pick the smallest boolean that is enough.' },

{ id: 'i14', t: 'Logins fail with a clock error', host: 'app03', d: 'Time and tuning', text: 'From: Helpdesk\nCompany logins on app03 fail with "Clock skew too great". Other servers are fine.',
  look: [[/^timedatectl( status)?$/, 'Time zone: Asia/Singapore (+08, +0800)\nSystem clock synchronized: no\nNTP service: inactive\n(The clock is 12 minutes behind.)', { step: 'Time zone: Asia/Singapore (+08, +0800)\nSystem clock synchronized: yes\nNTP service: active' }], [/^date/, '12 minutes behind the other servers', { step: 'The same as the other servers' }], [/^systemctl status chronyd/, 'Active: inactive (dead)', { ntp: 'Active: active (running)' }], [/^chronyc/, '506 Cannot talk to daemon', { ntp: '^* time.lab.local   2   6   17   3   +720s' }], [/chrony\.conf/, 'server time.lab.local iburst\nmakestep 1.0 3'], [/^journalctl\b/, 'systemd[1]: Stopped NTP client/server.']],
  goals: { ntp: { s: 'timedatectl set-ntp true', alt: ['timedatectl set-ntp yes', 'timedatectl set-ntp 1', 'timedatectl set-ntp on', 'systemctl enable --now chronyd'], m: 'chronyd is running, now and at every boot.', h: 'Is anything keeping the clock right on this server?' },
    step: { s: 'chronyc makestep', need: ['ntp'], early: '506 Cannot talk to daemon', m: '200 OK', h: 'Correct the difference now instead of slowly.' },
    check: { s: 'timedatectl', re: /^(timedatectl( status)?|chronyc (tracking|sources.*)|date)$/, m: 'System clock synchronized: yes', h: 'Show the state of the clock.' } },
  bad: [[/^timedatectl set-time|^date -s/, 'Right for a moment, then it drifts away again. Let a service keep it right.'], [/^timedatectl set-timezone/, 'The time zone is right. The clock itself is wrong.'], [/^systemctl start chronyd/, 'It runs now, but not after a reboot. Make it permanent.']],
  w: 'Kerberos logins allow only about 5 minutes of difference.' },

{ id: 'i15', t: 'A disk is about to fail', host: 'db01', d: 'LVM', text: 'From: Monitoring\nDisk errors on db01. A new disk of the same size is installed as /dev/vdc. The database must stay online.\nTake the bad disk out of LVM completely.',
  look: [[/^(journalctl|dmesg|smartctl|tail|grep)\b/, 'kernel: I/O error, dev vdb, sector 884736\nkernel: I/O error, dev vdb, sector 884744'], [/^(pvs|pvdisplay)/, 'PV         VG      PSize    PFree\n/dev/vdb   vgdata  <40.00g  4.00g', { add: 'PV         VG      PSize    PFree\n/dev/vdb   vgdata  <40.00g  4.00g\n/dev/vdc   vgdata  <40.00g <40.00g', move: 'PV         VG      PSize    PFree\n/dev/vdb   vgdata  <40.00g <40.00g\n/dev/vdc   vgdata  <40.00g  4.00g', cut: 'PV         VG      PSize    PFree\n/dev/vdb           40.00g   40.00g\n/dev/vdc   vgdata  <40.00g  4.00g' }], [/^(lvs|lvdisplay)/, 'LV      VG      LSize   Devices\nlvdata  vgdata  <36.00g /dev/vdb(0)', { move: 'LV      VG      LSize   Devices\nlvdata  vgdata  <36.00g /dev/vdc(0)' }], [/^(vgs|vgdisplay)/, 'VG      #PV #LV\nvgdata    1   1'], [/^(lsblk|df|findmnt|blkid)/, 'vdb               40G disk\n└─vgdata-lvdata   36G lvm  /var/lib/mysql\nvdc               40G disk'], [/^pvcreate \/dev\/vdc$/, 'Physical volume "/dev/vdc" successfully created.']],
  goals: { add: { s: 'vgextend vgdata /dev/vdc', m: 'Volume group "vgdata" successfully extended', h: 'Which disk has the errors, and which group uses it? Give that group the new disk.' },
    move: { s: 'pvmove /dev/vdb /dev/vdc', alt: ['pvmove /dev/vdb'], ok: 'v', need: ['add'], early: 'No extents available for allocation.', m: '/dev/vdb: Moved: 100.00%', h: 'Move the data while it is in use.' },
    cut: { s: 'vgreduce vgdata /dev/vdb', need: ['move'], early: 'Physical volume "/dev/vdb" still in use.', m: 'Removed "/dev/vdb" from volume group "vgdata"', h: 'The bad disk is empty. Take it out of the group.' },
    wipe: { s: 'pvremove /dev/vdb', need: ['cut'], early: 'PV /dev/vdb is used by VG vgdata.', m: 'Labels on physical volume "/dev/vdb" successfully wiped.', h: 'It is out of the group but still a physical volume.' },
    check: { s: 'pvs', re: /^(pvs|pvdisplay|lvs .*devices.*|lsblk)$/, m: '/dev/vdc   vgdata  <40.00g  4.00g', h: 'Show which disks LVM uses now.' } },
  bad: [[/^(umount|systemctl stop)/, 'The database must stay online. LVM can move data while it is in use.'], [/^(mkfs|dd |wipefs)/, 'Stopped you there. That could destroy the database.']],
  w: 'Add, move, reduce, remove. Nothing has to stop.' },

{ id: 'i16', t: 'Why did it reboot?', host: 'web02', d: 'Logs', text: 'From: Operations\nweb02 rebooted at 03:12 and nobody knows why. There are no logs from before the reboot. We cannot fix the past, but make sure the logs are kept next time.',
  look: [[/^journalctl --list-boots/, ' 0  6f1c...  Fri 03:13:05 - now'], [/^journalctl .*-b -1/, 'Specifying boot ID or boot offset has no effect, no persistent journal was found.'], [/^journalctl --(flush|disk-usage)/, 'Archived and active journals take up 24.0M in /run/log/journal.', { restart: 'Archived and active journals take up 24.0M in /var/log/journal.' }], [/^journalctl\b/, 'Logs begin at Fri 03:13:05, after the reboot.'], [/^last\b/, 'reboot   system boot  Fri 03:13\nroot     pts/0        Thu 22:40 - crash'], [/^ls .*\/var\/log/, "ls: cannot access '/var/log/journal': No such file or directory", { restart: '/var/log/journal' }], [/^(cat|less|grep).*journald/, '[Journal]\n#Storage=auto', { keep: '[Journal]\nStorage=persistent' }], [/^uptime/, 'up 5:48']],
  goals: { keep: { s: 'vim /etc/systemd/journald.conf', file: '/etc/systemd/journald.conf', open: /^(vi|vim|nano) \/etc\/systemd\/journald\.conf$/, show: '[Journal]\n#Storage=auto', ask: 'Type the line that replaces #Storage=auto.', lines: [/^Storage ?= ?persistent$/], a: 'Storage=persistent', re: /^mkdir (-p )?\/var\/log\/journal\/?$/, m: 'The journal may be kept on disk now.', h: 'The journal is only in memory. Where is that set?' },
    restart: { s: 'systemctl restart systemd-journald', need: ['keep'], early: 'The service restarted with the same settings.', m: 'systemd-journald is running with the new setting.', h: 'The service has to read the change.' },
    check: { s: 'ls /var/log/journal', re: /^(ls .*\/var\/log\/journal\/?|journalctl --(flush|disk-usage))$/, m: 'The journal is in /var/log/journal.', h: 'Prove that the logs are on disk.' } },
  bad: [],
  w: 'Without /var/log/journal the logs live in memory and vanish at every reboot.' },
];

// What any server answers when the ticket has nothing special to show.
const COMMON = [[/^getenforce/, 'Enforcing'], [/^sestatus/, 'Current mode: enforcing'], [/^whoami/, 'root'], [/^hostname$/, (i) => i.host], [/^systemctl status (\S+)/, 'Active: active (running)'], [/^systemctl (--failed|list-units --failed)/, '0 loaded units listed.'], [/^uptime/, 'up 41 days,  load average: 0.10, 0.08, 0.05'], [/^df\b/, '/dev/mapper/rhel-root   20G  6.1G   14G  31% /'], [/^free/, 'Plenty of memory is free.'], [/^(ping|ip |nmcli)/, 'The network is fine.'], [/^firewall-cmd .*--list/, 'services: dhcpv6-client ssh'], [/^(ausearch|sealert)/, '<no matches>'], [/^journalctl/, 'Nothing stands out. Try one unit with -u.'], [/^(top|ps)\b/, 'No process uses much CPU.'], [/^(ls|cat|cd|pwd|tail|head|less|grep|find|which|lsblk|blkid|date)\b/, 'Nothing useful for this ticket.']];

const incStart = inc => ({ done: new Set(), edit: null, left: [], bad: 0 });
// Splits on && and ; outside quotes.
const parts = l => { const r = ['']; let q = ''; for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === q) q = '' } else if (c === '"' || c === "'") q = c; else if (c === ';' || (c === '&' && l[i + 1] === '&')) { if (c === '&') i++; r.push(''); continue } r[r.length - 1] += c } return r.map(x => x.trim().replace(/^sudo /, '')).filter(Boolean) };
const tryFit = (list, ok, cmd) => { let b = 0; try { const c = split(cmd); if (c.length !== 1) return 0; const p = parse(c[0]); for (const s of list) b = Math.max(b, fit(SPEC(s, ok || '')[0], p)) } catch { } return b };
const nextGoal = (inc, S) => Object.entries(inc.goals).find(([k, g]) => !S.done.has(k) && (g.need || []).every(n => S.done.has(n)));
// Runs one typed line. Returns what to print. solved is set on S when the ticket is closed.
function incRun(inc, S, line) {
  const out = [], say = (m, k = 'out') => m && out.push({ m, k }), G = Object.entries(inc.goals), others = G.filter(([k]) => k !== 'check');
  const finish = (k, g, cmd) => { S.done.add(k); if (g.also && g.also[0].test(cmd)) S.done.add(g.also[1]); say(g.m, 'ok'); if (k === 'check') S.solved = true };
  if (S.edit) {
    const g = inc.goals[S.edit], t = line.trim();
    if (/^:(q!?|wq?!?|x)$/.test(t) || t === 'exit') { S.edit = null; say('Closed without saving.', 'dim'); return out }
    const i = S.left.findIndex(r => r.test(t));
    if (i < 0) { say('Not that line. Check the spelling and the order of the fields. :q leaves the editor.', 'bad'); return out }
    S.left.splice(i, 1); if (S.left.length) { say('Good. One more line.', 'ok'); return out }
    const k = S.edit; S.edit = null; finish(k, g, t); return out;
  }
  for (const cmd of parts(line)) {
    const ready = others.every(([k]) => S.done.has(k)), c = inc.goals.check;
    if (ready && c.re.test(cmd)) { finish('check', c, cmd); return out }
    const bad = inc.bad.find(b => b[0].test(cmd));
    let hit = false, early = null, close = 0;
    for (const [k, g] of others) {
      if (S.done.has(k)) continue;
      const met = (g.need || []).every(n => S.done.has(n)), opens = g.open?.test(cmd);
      const app = g.append && cmd.match(/^echo (["']?)(.*)\1 ?>> ?(\S+)$/), added = app && app[3] === g.file && g.lines.some(r => r.test(app[2].trim()));
      const f = opens ? 0 : g.file ? 0 : tryFit([g.s, ...(g.alt || [])], g.ok, cmd), yes = f === 3 || (g.re && g.re.test(cmd)) || added;
      if (g.free && tryFit(g.free, '', cmd) === 3) { finish(k, g, cmd); hit = true; break }
      if (opens || yes) {
        if (!met) { early = g.early; continue }
        if (opens) { S.edit = k; S.left = [...g.lines]; say(g.show); say(g.ask, 'dim') } else finish(k, g, cmd);
        hit = true; break;
      }
      close = Math.max(close, f);
    }
    if (hit) continue;
    if (bad) { S.bad++; say(bad[1], 'bad'); continue }
    if (early) { say(early); continue }
    const look = inc.look.find(l => l[0].test(cmd));
    if (look) { let o = look[1]; for (const k in look[2] || {}) if (S.done.has(k)) o = look[2][k]; say(o || '(no output)'); continue }
    if (close) { say('Right command for this ticket, but ' + (close === 2 ? 'check the arguments and their order.' : 'check the options.'), 'dim'); continue }
    if (others.some(([k, g]) => S.done.has(k) && tryFit([g.s, ...(g.alt || [])], g.ok, cmd) === 3)) { say('That is already done.', 'dim'); continue }
    const com = COMMON.find(l => l[0].test(cmd));
    if (com) { say(typeof com[1] === 'function' ? com[1](inc) : com[1]); continue }
    const n = cmd.split(' ')[0]; say(Object.hasOwn(MAN, n) || /^(echo|vi|vim|nano|sed|awk)$/.test(n) ? 'That changes nothing for this ticket.' : 'bash: ' + n + ': command not found', 'dim');
  }
  return out;
}
const goalText = g => g.file ? g.s + '\n' + g.a : g.s;
const incSolution = inc => Object.values(inc.goals).map(goalText).join('\n');
