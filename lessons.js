// Lessons. cards are Markdown pages. quiz: [question, [right answer, wrong, wrong], why]. type: ids of drill tasks to type.
const LESSONS = [
{ id: 'files', t: 'Finding files and text', d: 'Files', cards: [
`## Finding files
\`find\` walks through a directory and prints what matches your tests.
\`\`\`
find WHERE  TESTS         ACTION
find /etc   -name '*.conf'
find /var   -type f -size +100M
find /home  -user sara -exec ls -l {} \\;
\`\`\`
Several tests together mean **and**. With \`-exec\`, \`{}\` is the file found and \`\\;\` ends the command.`,
`## Sizes and times
A sign in front of the number changes the meaning.
| Test | Means |
| --- | --- |
| \`-size +10M\` | larger than 10 MiB |
| \`-size -10M\` | smaller |
| \`-mtime -1\` | changed in the last day |
| \`-mtime +7\` | not changed for over a week |`,
`## Finding text, and saving output
\`grep\` prints the lines that match. \`^\` is the start of a line and \`$\` is the end.
\`\`\`
grep '^root' /etc/passwd      # starts with root
grep -v '^#' /etc/fstab       # hide comments
grep -ri error /var/log       # all files, any case
\`\`\`
| Sign | Does |
| --- | --- |
| \`>\` | writes to a file and replaces it |
| \`>>\` | adds to the end of a file |
| \`2>\` | saves the error messages |`],
 quiz: [['Which test finds files larger than 50 MiB?', ['-size +50M', '-size 50M', '-size -50M'], 'The + means larger than. With no sign, the size has to match exactly.'],
  ['What does > do if the file already exists?', ['Replaces its contents', 'Adds to the end', 'Stops with an error'], 'Use >> to add. This mistake has emptied many fstab files.'],
  ['Which command hides the comment lines of a file?', ["grep -v '^#' file", "grep '^#' file", "grep -i '#' file"], '-v turns the match around, and ^# is a line starting with #.'],
  ['What does {} mean after -exec?', ['The file that was found', 'The end of the command', 'An empty list'], 'The end of the command is \\;']], type: ['f1', 'f3', 'f6'] },

{ id: 'users', t: 'Users and groups', d: 'Users', cards: [
`## Where accounts live
| File | Holds |
| --- | --- |
| \`/etc/passwd\` | name, UID, home, shell |
| \`/etc/shadow\` | password hash and ageing |
| \`/etc/group\` | groups and members |

Each user has one **primary** group, which owns the new files, and any number of **supplementary** groups.`,
`## Creating and changing
\`useradd\` creates and \`usermod\` changes. Many options are the same in both.
\`\`\`
useradd -u 2005 -G wheel sara
usermod -aG developers sara
usermod -s /sbin/nologin backup1
\`\`\`
> **Remember:** \`-g\` is the primary group and \`-G\` the supplementary ones. With \`usermod\`, always write \`-aG\`. Without \`-a\`, the other groups are removed.`,
`## Password ageing and locking
\`\`\`
chage -M 30 sara     # must change every 30 days
chage -d 0 sara      # must change at next login
chage -E 0 jack      # account expired now
usermod -L jack      # password locked
\`\`\`
Locking the password does **not** stop SSH keys. Expiring the account does.

Members of \`wheel\` may use \`sudo\`. Extra rules go in \`/etc/sudoers.d/\`, edited with \`visudo -f\`.`],
 quiz: [['sara is in wheel and devs. You run usermod -G qa sara. Which supplementary groups does she have now?', ['Only qa', 'wheel, devs and qa', 'wheel and devs'], 'Without -a, the list is replaced.'],
  ['Which one also blocks logins with an SSH key?', ['chage -E 0 jack', 'usermod -L jack', 'passwd -l jack'], 'The other two only lock the password.'],
  ['What does chage -d 0 sara do?', ['Forces a new password at next login', 'Deletes her password', 'Disables the account'], 'It sets the last change to day 0, so the password counts as expired.'],
  ['Why use visudo and not vim?', ['It checks the syntax before saving', 'It is faster', 'Only visudo can open the file'], 'A broken sudoers file can lock everyone out of sudo.']], type: ['u2', 'u4', 'u6'] },

{ id: 'perm', t: 'Permissions and ACLs', d: 'Permissions', cards: [
`## The three digits
Read is 4, write is 2 and execute is 1. Add them for owner, group and others.
| Mode | Means |
| --- | --- |
| \`640\` | owner rw, group r, others nothing |
| \`750\` | owner rwx, group r-x, others nothing |

On a **directory**, execute means you may enter it.`,
`## The fourth digit
| Digit | Name | Effect |
| --- | --- | --- |
| 4 | setuid | a program runs as its owner |
| 2 | setgid | new files in a directory get its group |
| 1 | sticky | only the owner of a file can delete it |

\`chmod 2770 /srv/share\` is the usual answer for a team folder.

**umask** takes bits away from new files. Files start at 666 and directories at 777, so a umask of 027 gives 640 and 750.`,
`## ACLs: one more user, or one more group
\`\`\`
setfacl -m u:omar:rw file       # add or change
setfacl -x u:omar file          # remove one entry
setfacl -b file                 # remove all
setfacl -d -m g:devs:rwX dir    # for files created later
getfacl file
\`\`\`
- A \`+\` after the mode in \`ls -l\` means there is an ACL.
- Capital \`X\` gives execute only to directories and to files that already have it.
- The **mask** is the most that named users and groups can get.`],
 quiz: [['New files must be 640. Which umask?', ['027', '640', '022'], '666 without 027 leaves 640.'],
  ['What does the 2 in chmod 2770 do on a directory?', ['New files get the group of the directory', 'Only owners can delete files', 'Files run as root'], '2 is setgid. The sticky bit, 1, protects files from being deleted by others.'],
  ['A default ACL on a directory applies to...', ['files created later', 'files that exist now', 'both'], 'For existing files, run setfacl -R -m as well.'],
  ['omar has rw in the ACL, but the mask is r--. What can he do?', ['Only read', 'Read and write', 'Nothing'], 'The mask limits named users, named groups and the owning group.']], type: ['p2', 'p3', 'p8'] },

{ id: 'archive', t: 'Archives and compression', d: 'Archives', cards: [
`## Two different jobs
**Archiving** puts many files into one. **Compressing** makes a file smaller. \`tar\` does the first and calls another program for the second.
| Letter | Program | Ending |
| --- | --- | --- |
| \`z\` | gzip, fast | .tar.gz |
| \`j\` | bzip2 | .tar.bz2 |
| \`J\` | xz, smallest | .tar.xz |`,
`## The three things you do
\`\`\`
tar -czf etc.tar.gz /etc          # c  create
tar -tf  etc.tar.gz               # t  list
tar -xf  etc.tar.gz -C /restore   # x  extract
\`\`\`
> **Remember:** \`f\` takes the file name, so it must be the last letter of the group. Write \`-czf\`, never \`-cfz\`.

When extracting, tar finds the compression by itself.`,
`## Compressing one file
\`\`\`
gzip file.log         # file.log.gz, the original is gone
gunzip file.log.gz
xz -k file.log        # -k keeps the original
\`\`\`
These work on single files. For a directory, use tar.`],
 quiz: [['What is wrong with tar -cfz etc.tar.gz /etc?', ['It creates an archive named z', 'Nothing', 'z is not a valid letter'], 'f takes the next thing as the file name, and that is z.'],
  ['Which letter means xz?', ['J', 'j', 'x'], 'Small j is bzip2, and x is extract.'],
  ['What does -C do when extracting?', ['Changes to a directory first', 'Compresses', 'Checks the archive'], 'The directory must already exist.'],
  ['You run gzip notes.txt. What is left?', ['Only notes.txt.gz', 'Both files', 'Only notes.txt'], 'Use -k to keep the original.']], type: ['f4', 'f5', 'a10'] },

{ id: 'proc', t: 'Processes and priority', d: 'Processes', cards: [
`## Looking
\`\`\`
ps aux                        # everything, once
ps -eo pid,ni,command         # only the columns you want
pgrep -l sshd                 # find by name
top                           # live. P sorts by CPU, M by memory
uptime                        # load average
\`\`\`
Compare the load average with the number of CPUs from \`nproc\`. A load of 4 is fine on 8 CPUs and too much on 2.`,
`## Signals
| Signal | Number | Means |
| --- | --- | --- |
| SIGTERM | 15 | please end, the default |
| SIGKILL | 9 | end at once, cannot be ignored |

\`\`\`
kill 4442             # by process ID
killall sleep         # by exact name
pkill -u boss         # by user
\`\`\`
Try 15 first. With 9 a program cannot save or clean up.`,
`## Nice values
Nice goes from **-20** (first in line) to **19** (last). Think of it as how nice a process is to the others.
\`\`\`
nice -n 10 ./backup.sh        # start with it
renice -n 10 -p 4442          # change it while running
\`\`\`
Normal users can only raise the value. Only root can lower it.

**Jobs:** \`command &\` starts in the background. Ctrl+Z pauses, \`bg\` continues it in the background and \`fg\` brings it back.`],
 quiz: [['Which nice value gets the most CPU time?', ['-20', '0', '19'], 'Lower is less nice to others, so it goes first.'],
  ['Which signal does plain kill send?', ['SIGTERM, 15', 'SIGKILL, 9', 'SIGHUP, 1'], 'The program gets a chance to end properly.'],
  ['The load average is 4 and nproc says 2. What does that mean?', ['More work than the CPUs can do', 'The machine is half idle', 'Four users are logged in'], 'On average, about two tasks are waiting.'],
  ['After Ctrl+Z, how does the job continue in the background?', ['bg', 'fg', '&'], '& is only for starting a new command.']], type: ['r8', 'r13', 'r10'] },

{ id: 'svc', t: 'Services with systemd', d: 'Services', cards: [
`## Now, or at boot
These are two separate questions.
| | Now | At boot |
| --- | --- | --- |
| Turn on | \`start\` | \`enable\` |
| Turn off | \`stop\` | \`disable\` |

\`systemctl enable --now httpd\` does both.

In the exam, the machine is rebooted before marking. A service that is only started gets no points.`,
`## Disable or mask
- **disable:** does not start at boot, but anyone can still start it.
- **mask:** cannot be started at all until you \`unmask\` it.

After a change to the configuration, \`reload\` reads it without stopping. \`restart\` always works.`,
`## Targets
A target is a group of units, like the old runlevels.
\`\`\`
systemctl get-default
systemctl set-default multi-user.target   # text, for the next boots
systemctl isolate multi-user.target       # switch now
\`\`\`
\`graphical.target\` is the one with a desktop.

When a service fails: \`systemctl status NAME\`, then \`journalctl -u NAME\`.`],
 quiz: [['You ran systemctl start httpd, then rebooted. Is it running?', ['No', 'Yes', 'Only if it was masked'], 'start is only for now. enable is for boot.'],
  ['cups must not be startable, even by hand. Which command?', ['systemctl mask cups', 'systemctl disable cups', 'systemctl stop cups'], 'disable only affects the boot.'],
  ['Which command changes the target for the next boots?', ['set-default', 'isolate', 'get-default'], 'isolate switches at once, but not for later boots.'],
  ['You created a new file in /etc/systemd/system. What comes first?', ['systemctl daemon-reload', 'reboot', 'systemctl unmask'], 'systemd must read the unit files again.']], type: ['v1', 'v2', 'v3'] },

{ id: 'sched', t: 'Scheduling jobs', d: 'Scheduling', cards: [
`## cron: again and again
\`\`\`
minute  hour  day  month  weekday  command
30      2     *    *      1        /root/backup.sh
\`\`\`
That is 02:30 every Monday. \`*\` is every, \`*/10\` is every tenth, \`1-5\` is a range.
\`\`\`
crontab -e            # edit your own
crontab -u sara -e    # as root, edit hers
crontab -l            # list
\`\`\``,
`## at: one time only
\`\`\`
at 4pm tomorrow               # type commands, then Ctrl+D
at -f job.sh now + 1 hour     # from a file
atq                           # list
atrm 2                        # delete job 2
\`\`\`
If \`/etc/at.allow\` or \`/etc/cron.allow\` exists, only the users in it may use the tool.`,
`## systemd timers
Two files with the same name: \`backup.service\` says **what** to do and \`backup.timer\` says **when**.
\`\`\`
[Timer]
OnCalendar=*-*-* 14:30:00
Persistent=true

[Install]
WantedBy=timers.target
\`\`\`
You enable the **timer**, not the service. \`Persistent=true\` runs a missed job after the machine comes back.`],
 quiz: [['When does 0 18 * * 1-5 run?', ['18:00 on weekdays', '18 minutes past every hour', 'At midnight on days 1 to 5'], 'Minute 0, hour 18, weekdays 1 to 5.'],
  ['A script works by hand but not from cron. What is the most likely reason?', ['cron has a very short PATH', 'cron only runs as root', 'cron needs a reboot'], 'Use full paths in the script and in the crontab.'],
  ['Which unit do you enable for a timer?', ['backup.timer', 'backup.service', 'both'], 'The timer starts the service.'],
  ['Which field is third in a crontab line?', ['Day of the month', 'Month', 'Weekday'], 'Minute, hour, day, month, weekday.']], type: ['v5', 'c6', 'c11'] },

{ id: 'logs', t: 'Reading logs', d: 'Logs', cards: [
`## The journal
\`journalctl\` alone prints everything, so always filter.
| Option | Shows |
| --- | --- |
| \`-u sshd\` | one unit |
| \`-p err\` | errors and worse |
| \`-b\` | this boot. \`-b -1\` is the previous one |
| \`--since today\` | from a time |
| \`-n 30\` | the last 30 lines |
| \`-f\` | new lines as they come |

Put them together: \`journalctl -u sshd -p err --since today\``,
`## Keeping the journal
By default it can be kept only in memory, and then a reboot deletes it. To keep it:
\`\`\`
# /etc/systemd/journald.conf
[Journal]
Storage=persistent
SystemMaxUse=500M
\`\`\`
Then \`systemctl restart systemd-journald\`. It is stored in \`/var/log/journal\`.`,
`## rsyslog
rsyslog writes the text files in \`/var/log\`. Rules are **facility.severity**, then where to send it.
\`\`\`
authpriv.*   /var/log/secure
*.info       @@192.168.1.100:514
\`\`\`
A severity includes everything worse than it. One \`@\` is UDP and two are TCP. Test with \`logger "hello"\`.`],
 quiz: [['What does -p err show?', ['Errors and everything worse', 'Only errors', 'Errors and warnings'], 'crit, alert and emerg are worse, so they are included. Warnings are not.'],
  ['journalctl -b -1 finds nothing from before the reboot. Why?', ['The journal was only in memory', 'sshd was stopped', 'You need -f'], 'Set Storage=persistent so it is kept next time.'],
  ['In an rsyslog rule, @@ means...', ['TCP', 'UDP', 'two servers'], 'One @ is UDP.'],
  ['Where do login messages go on RHEL?', ['/var/log/secure', '/var/log/messages', '/var/log/boot.log'], 'The rule for it is authpriv.*']], type: ['o1', 'o2', 'o9'] },

{ id: 'soft', t: 'Software and repositories', d: 'Software', cards: [
`## dnf or rpm
**dnf** works with repositories and finds dependencies. **rpm** asks questions about packages that are already installed.
\`\`\`
dnf install -y httpd
dnf provides '*/semanage'    # which package has this file?
rpm -qf /etc/ssh/sshd_config # which package owns it?
rpm -qc chrony               # its configuration files
\`\`\``,
`## A repository file
Any file that ends in \`.repo\` in \`/etc/yum.repos.d/\`:
\`\`\`
[local-baseos]
name=Local BaseOS
baseurl=file:///mnt/rhel/BaseOS
enabled=1
gpgcheck=0
\`\`\`
The ID in brackets must be unique and have no spaces. Check it with \`dnf repolist\`.

You need **two** repositories for a normal RHEL system: BaseOS and AppStream.`,
`## Signatures
With \`gpgcheck=1\`, dnf refuses packages that are not signed with a known key. Give the key with \`gpgkey=\` or import it:
\`\`\`
rpm --import /etc/pki/rpm-gpg/RPM-GPG-KEY-example
\`\`\`
Undo a bad update with \`dnf history undo last\`.`],
 quiz: [['"semanage: command not found". How do you find the package?', ["dnf provides '*/semanage'", 'rpm -qf semanage', 'dnf repolist'], 'rpm -qf only knows files that are already on the disk.'],
  ['How many slashes are in the baseurl of a local directory /mnt?', ['Three: file:///mnt', 'Two: file://mnt', 'One: file:/mnt'], 'file:// and then the path, which starts with its own slash.'],
  ['What does rpm -qc show?', ['Configuration files', 'Dependencies', 'The change log'], '-qd is documentation and -qR requirements.'],
  ['Which two repositories does a normal RHEL system need?', ['BaseOS and AppStream', 'EPEL and BaseOS', 'AppStream and Extras'], 'httpd, for example, is in AppStream.']], type: ['k1', 'k2', 'k9'] },

{ id: 'time', t: 'Time and tuning', d: 'Time and tuning', cards: [
`## Time zone and clock
These are two different things. The **zone** is how time is shown. The **clock** is the real time inside.
\`\`\`
timedatectl                              # shows both
timedatectl set-timezone Asia/Singapore
timedatectl set-ntp true                 # let chronyd keep it right
\`\`\``,
`## chrony
The service is \`chronyd\`, the file is \`/etc/chrony.conf\` and the tool is \`chronyc\`.
\`\`\`
server time.lab.local iburst
\`\`\`
\`iburst\` makes the first sync fast. After a change, restart \`chronyd\`. In \`chronyc sources\`, the line with \`^*\` is the one in use.`,
`## tuned profiles
A profile is a set of kernel and disk settings for one kind of work.
\`\`\`
tuned-adm recommend
tuned-adm profile virtual-guest
tuned-adm active
\`\`\``],
 quiz: [['What does iburst do?', ['Makes the first sync faster', 'Sends data in both directions', 'Encrypts the time'], 'It sends a few requests quickly at the start.'],
  ['timedatectl set-time is refused. Why?', ['NTP is on', 'You need a reboot', 'The time zone is wrong'], 'Turn it off first with timedatectl set-ntp false.'],
  ['What does ^* mean in chronyc sources?', ['The source in use', 'A source with errors', 'A local clock'], 'If no line has it, the clock is not synchronised.'],
  ['Which command names the best profile for this machine?', ['tuned-adm recommend', 'tuned-adm active', 'tuned-adm list'], 'It only prints a name. It does not change anything.']], type: ['n5', 't2', 'v7'] },

{ id: 'fs', t: 'Filesystems and fstab', d: 'Filesystems', cards: [
`## From disk to directory
1. **Partition** the disk: \`parted\` or \`fdisk\`
2. **Format** it: \`mkfs.xfs /dev/vdb1\`
3. **Mount** it: \`mount /dev/vdb1 /data\`
4. Make it **permanent** in \`/etc/fstab\`

| Type | Use |
| --- | --- |
| xfs | the RHEL default. Can grow, cannot shrink |
| ext4 | can grow and shrink |
| vfat | USB sticks, boot partitions |`,
`## A line in fstab
\`\`\`
device       directory  type  options   dump  check
LABEL=data   /data      xfs   defaults  0     0
\`\`\`
Use a label or a UUID, because names such as \`/dev/vdb\` can change. \`blkid\` shows both.`,
`## Test before you reboot
\`\`\`
systemctl daemon-reload
mount -a
findmnt /data
\`\`\`
> **Remember:** one wrong line can stop the machine from booting. \`mount -a\` finds the mistake while you can still fix it.

Labels: \`xfs_admin -L\` for XFS, \`e2label\` for ext4 and \`fatlabel\` for FAT.`],
 quiz: [['Why use a UUID in fstab and not /dev/vdb1?', ['Device names can change', 'It is faster', 'XFS needs it'], 'Add or remove a disk and vdb may become vdc.'],
  ['Which command tests fstab safely?', ['mount -a', 'reboot', 'mkfs -t xfs'], 'It mounts everything in the file that is not mounted yet.'],
  ['Which filesystem cannot be shrunk?', ['XFS', 'ext4', 'both can'], 'With XFS you back up, recreate and restore.'],
  ['What does wipefs -a do?', ['Erases filesystem signatures', 'Deletes all files one by one', 'Checks for errors'], 'Afterwards the disk looks empty to other tools.']], type: ['fs1', 'fs5', 'fs7'] },

{ id: 'lvm', t: 'LVM', d: 'LVM', cards: [
`## Three layers
\`\`\`
PV  /dev/vdb    /dev/vdc
         \\     /
VG        vg_lab
         /     \\
LV  lv_data     lv_home
\`\`\`
- **PV**, physical volume: a disk or partition
- **VG**, volume group: one pool of space
- **LV**, logical volume: what you format

You can add disks to the pool and grow volumes while people work. The tools are named after the layers: \`pvs\`, \`vgs\`, \`lvs\`.`,
`## Creating
\`\`\`
vgcreate vg_lab /dev/vdb
lvcreate -n lv_data -L 500M vg_lab
mkfs.xfs /dev/vg_lab/lv_data
\`\`\`
| Option | Takes |
| --- | --- |
| \`-L 500M\` | a size |
| \`-l 10\` | a number of extents |
| \`-l 100%FREE\` | a share of the group |

An **extent** is the smallest piece, 4 MiB by default. \`vgcreate -s 8M\` changes it.`,
`## Growing
\`\`\`
vgextend vg_lab /dev/vdc                     # more space in the pool
lvextend -r -L +200M /dev/vg_lab/lv_data     # more space in the volume
\`\`\`
> **Remember:** \`+200M\` adds. \`200M\` is the new total. \`-r\` also grows the filesystem, or \`df\` shows no change.

Shrinking works only with ext4, and the filesystem goes first. \`lvreduce -r\` keeps that order for you.`],
 quiz: [['Put them in order, from disk to filesystem.', ['PV, VG, LV', 'VG, PV, LV', 'LV, VG, PV'], 'Physical volumes form a group, and volumes are cut from it.'],
  ['The volume is 1 GiB. You run lvextend -L 1.5G. How big is it?', ['1.5 GiB', '2.5 GiB', '1 GiB'], 'Without +, it is the total.'],
  ['You extended the volume, but df shows the old size. What did you forget?', ['-r', '-n', 'vgextend'], 'Fix it now with xfs_growfs, or resize2fs for ext4.'],
  ['With 8 MiB extents, how big is lvcreate -l 10?', ['80 MiB', '10 MiB', '40 MiB'], '10 pieces of 8 MiB.']], type: ['s1', 's2', 's5'] },

{ id: 'swap', t: 'Swap', d: 'Swap', cards: [
`## What swap is
Swap is disk space that the kernel uses when memory is full. It is much slower than memory, but it can stop programs from being killed.

See it with \`free -h\` and \`swapon --show\`.`,
`## On a partition or volume
\`\`\`
mkswap /dev/vdb2
swapon /dev/vdb2
\`\`\`
\`mkswap\` prepares it, like mkfs for a filesystem. \`swapon\` turns it on.`,
`## In a file, and at boot
\`\`\`
fallocate -l 2G /swapfile
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
\`\`\`
In fstab, the mount point is \`none\` and the type is \`swap\`:
\`\`\`
/swapfile none swap defaults 0 0
\`\`\`
Test it with \`swapon -a\`.`],
 quiz: [['Which comes first?', ['mkswap', 'swapon', 'mount'], 'It has to be prepared before it can be used.'],
  ['Why chmod 600 on a swap file?', ['It can hold data from memory', 'swapon needs execute', 'To make it faster'], 'Passwords from memory could end up in it.'],
  ['What is the mount point of swap in fstab?', ['none', '/swap', '/'], 'Swap has no directory.'],
  ['mount -a gives no error, but the new swap is off. Why?', ['mount -a ignores swap', 'You need a reboot', 'The label is missing'], 'Use swapon -a for swap lines.']], type: ['s6', 'w2', 'w1'] },

{ id: 'strat', t: 'Thin volumes, VDO and Stratis', d: 'VDO and Stratis', cards: [
`## Thin volumes
A thin volume shows more space than it really has. Space is used only when data is written.
\`\`\`
lvcreate -L 2G --thinpool pool vg1
lvcreate -V 100G --thin -n big vg1/pool
\`\`\`
\`-L\` is real and \`-V\` is virtual. Watch the pool: if it fills up, every volume in it is in trouble.`,
`## VDO
VDO saves space by storing equal blocks once (**deduplication**) and by compressing them.
\`\`\`
lvcreate --type vdo -n lv -l 100%FREE -V 100G vg1
mkfs.xfs -K /dev/vg1/lv
vdostats --human-readable
\`\`\`
\`-K\` skips discarding blocks, which takes long on a big virtual volume. For ext4 it is \`-E nodiscard\`.`,
`## Stratis
Stratis manages a pool and its filesystems for you. They grow on their own and are always XFS.
\`\`\`
stratis pool create pool1 /dev/sdb
stratis filesystem create pool1 data
\`\`\`
In fstab, add \`x-systemd.requires=stratisd.service\`, so the mount waits for the Stratis service.`],
 quiz: [['In lvcreate, what is -V?', ['The virtual size', 'The volume group', 'The version'], 'It can be larger than the real space.'],
  ['What is deduplication?', ['Storing equal blocks only once', 'Making two copies', 'Deleting old files'], 'It helps most with many similar virtual machines or backups.'],
  ['After stratis filesystem create, do you run mkfs?', ['No, it is already XFS', 'Yes, mkfs.xfs', 'Yes, mkfs.ext4'], 'You only have to mount it.'],
  ['Why x-systemd.requires=stratisd.service?', ['The mount waits for Stratis', 'It makes it faster', 'It turns on snapshots'], 'Without it the boot can fail.']], type: ['l21', 'd2', 'd8'] },

{ id: 'net', t: 'Network configuration', d: 'Network', cards: [
`## Device and connection
- A **device** is the hardware, such as \`enp0s3\`.
- A **connection** is a saved set of settings for a device.

You change the connection, then bring it up.
\`\`\`
nmcli connection show
nmcli device status
\`\`\`

@img comms-cabinet`,
`## A static address
\`\`\`
nmcli connection modify MyNet \\
  ipv4.method manual \\
  ipv4.addresses 192.168.100.60/24 \\
  ipv4.gateway 192.168.100.1 \\
  ipv4.dns "8.8.8.8 8.8.4.4"
nmcli connection up MyNet
\`\`\`
> **Remember:** \`modify\` saves and \`up\` applies. With \`ipv4.method auto\` it would still ask DHCP.

In the exam, modify the connection that exists. Add a new one only if you are told to.`,
`## Names, and testing
\`\`\`
hostnamectl set-hostname server1.lab.local
getent hosts server1     # /etc/hosts first, then DNS
\`\`\`
Do not edit \`/etc/resolv.conf\`, because NetworkManager writes it.

Test from near to far: \`ip addr\`, the gateway, an outside address, then a name. Where it stops is where the problem is.`],
 quiz: [['You changed the address with nmcli modify, but ip addr shows the old one. Why?', ['You did not bring the connection up', 'nmcli needs a reboot', 'The gateway is wrong'], 'modify only saves the settings.'],
  ['Which method makes the address static?', ['ipv4.method manual', 'ipv4.method auto', 'ipv4.method static'], 'There is no method called static.'],
  ['ping 8.8.8.8 works, but ping redhat.com does not. What is broken?', ['DNS', 'The gateway', 'The cable'], 'The network is fine. Only the name cannot be found.'],
  ['Where do you set DNS servers?', ['In the connection, with nmcli', 'In /etc/resolv.conf', 'In /etc/hosts'], 'resolv.conf is written again by NetworkManager.']], type: ['n3', 'n10', 'n7'] },

{ id: 'fw', t: 'The firewall', d: 'Firewall', cards: [
`## Two sets of rules
firewalld has the **running** rules and the **saved** ones.
| Command | Changes |
| --- | --- |
| \`--add-service=http\` | running only, gone after a reload |
| \`--permanent --add-service=http\` | saved only, not active yet |
| \`--reload\` | loads the saved rules |

So the usual pair is \`--permanent\`, then \`--reload\`.`,
`## Services and ports
\`\`\`
firewall-cmd --permanent --add-service=https
firewall-cmd --permanent --add-port=8080/tcp
firewall-cmd --reload
firewall-cmd --list-all
\`\`\`
A service is a name for one or more ports. Use a port when there is no service for it, and always write the protocol.`,
`## Zones
A zone is a set of rules for one kind of traffic. Traffic goes to a zone by its **source address** first, then by its **interface**. The rest goes to the default zone.
\`\`\`
firewall-cmd --permanent --zone=home --add-source=192.168.100.0/24
firewall-cmd --get-active-zones
\`\`\`
\`drop\` ignores silently and \`block\` answers with a refusal.`],
 quiz: [['You ran --permanent --add-service=http and nothing else. Can users connect?', ['No, not until a reload', 'Yes', 'Only after a reboot of the clients'], '--permanent does not touch the running rules.'],
  ['Which is correct?', ['--add-port=8080/tcp', '--add-port=8080', '--add-port=tcp:8080'], 'The protocol is always needed.'],
  ['A packet matches a zone by source and another by interface. Which one is used?', ['The source', 'The interface', 'Both'], 'Sources are checked first.'],
  ['What is the difference between drop and block?', ['block sends a refusal', 'drop sends a refusal', 'There is none'], 'With drop, the other side waits for an answer that never comes.']], type: ['w11', 'w13', 'w22'] },

{ id: 'ssh', t: 'SSH and keys', d: 'SSH', cards: [
`## How keys work
You have a pair. The **private** key stays with you. The **public** key goes to every server, in \`~/.ssh/authorized_keys\`.
\`\`\`
ssh-keygen
ssh-copy-id sara@server1
ssh sara@server1
\`\`\`
Never copy the private key to a server.`,
`## Permissions matter
sshd ignores keys if other people could change them.
| Path | Mode |
| --- | --- |
| \`~/.ssh\` | 700 |
| \`~/.ssh/authorized_keys\` | 600 |
| private key | 600 |

The client only says "Permission denied". The reason is in the server log: \`journalctl -u sshd\`.`,
`## Server settings and copying files
In \`/etc/ssh/sshd_config\`:
\`\`\`
PermitRootLogin no
PasswordAuthentication no
\`\`\`
Check with \`sshd -t\`, then restart sshd. Keep one session open while you test.
\`\`\`
scp -P 2222 file.txt john@server:/home/john
sftp john@server      # put uploads, get downloads
\`\`\`
> **Remember:** \`ssh -p\` is small, \`scp -P\` is capital.`],
 quiz: [['Which key goes on the server?', ['The public key', 'The private key', 'Both'], 'It goes into authorized_keys.'],
  ['Which mode should ~/.ssh have?', ['700', '755', '777'], 'Only the owner may enter it.'],
  ['Your key is refused. Where is the reason?', ['In the log of the server', 'In the message of the client', 'In known_hosts'], 'Use journalctl -u sshd on the server.'],
  ['Which is right for port 2222?', ['scp -P 2222', 'scp -p 2222', 'ssh -P 2222'], 'For scp, small -p keeps the times and modes of files.']], type: ['n6', 'h8', 'h10'] },

{ id: 'nfs', t: 'NFS and autofs', d: 'NFS and autofs', cards: [
`## Sharing a directory
On the server, in \`/etc/exports\`:
\`\`\`
/srv/nfs/fun  10.0.0.0/24(rw,sync)
\`\`\`
Then:
\`\`\`
systemctl enable --now nfs-server
exportfs -rv
firewall-cmd --permanent --add-service=nfs
firewall-cmd --reload
\`\`\`
> **Remember:** no space before the bracket. With a space, the options apply to everyone.`,
`## Using it on a client
\`\`\`
mount -t nfs server:/srv/nfs/fun /mnt/fun
\`\`\`
In fstab, add \`_netdev\` so the mount waits for the network:
\`\`\`
server:/srv/nfs/fun /mnt/fun nfs defaults,_netdev 0 0
\`\`\`
- NFS compares user and group **numbers**, so they must be equal on both sides.
- \`root_squash\` is the default: root on the client becomes nobody.`,
`## autofs: mount when needed
The master file says where, and the map says what.
\`\`\`
# /etc/auto.master
/-        /etc/auto.direct      # direct: full paths in the map
/mnt/nfs  /etc/auto.indirect    # indirect: names under /mnt/nfs

# /etc/auto.direct
/data  -rw,sync  server:/srv/data

# /etc/auto.indirect
fun    -rw,sync  server:/srv/nfs/fun
*      -rw,sync  server:/srv/nfs/&
\`\`\`
\`*\` is any name and \`&\` repeats it. Restart autofs after a change.`],
 quiz: [['You edited /etc/exports. What makes it active?', ['exportfs -r', 'mount -a', 'nothing more'], 'Restarting nfs-server works too.'],
  ['What does /- mean in auto.master?', ['A direct map with full paths', 'The root directory', 'Mount nothing'], 'The map then has full paths like /data.'],
  ['root on a client cannot write to the share. Why?', ['root_squash', 'SELinux is off', 'The firewall'], 'root becomes nobody. This is on purpose.'],
  ['In a map, what does & stand for?', ['The name matched by *', 'The server', 'Run in the background'], '* with & gives every user their own directory.']], type: ['b3', 'b5', 'b6'] },

{ id: 'selinux', t: 'SELinux', d: 'SELinux', cards: [
`## Labels
Every process and file has a label, \`user:role:type:level\`. Mostly the **type** matters. A process of type \`httpd_t\` may read files of type \`httpd_sys_content_t\`, and not much more.

That is why a hacked web server cannot read home directories, even as root.
\`\`\`
ls -Z /var/www/html
ps -eZ | grep httpd
\`\`\``,
`## Modes
| Mode | Effect |
| --- | --- |
| enforcing | blocks and logs |
| permissive | only logs |
| disabled | off |

\`setenforce 0\` is until the next reboot. For every boot, edit \`/etc/selinux/config\`. In the exam it must be enforcing.

Permissive is for **finding** a problem. It is never the fix.`,
`## The three usual fixes
**1. Wrong file label**
\`\`\`
semanage fcontext -a -t httpd_sys_content_t '/web(/.*)?'
restorecon -Rv /web
\`\`\`
**2. New port**
\`\`\`
semanage port -a -t http_port_t -p tcp 8888
\`\`\`
**3. A switched-off feature**
\`\`\`
setsebool -P httpd_can_network_connect_db on
\`\`\`
See what was blocked: \`ausearch -m AVC -ts recent\`
> **Remember:** \`chcon\` is undone by a relabel. \`setsebool\` without \`-P\` is undone by a reboot.`],
 quiz: [['You ran semanage fcontext -a, but ls -Z shows the old label. What is missing?', ['restorecon', 'setenforce 1', 'a reboot'], 'semanage changes the policy and restorecon applies it to files.'],
  ['What is wrong with using chcon?', ['The next relabel undoes it', 'It needs a reboot', 'It only works on directories'], 'The policy does not know about the change.'],
  ['It works after setenforce 0. What now?', ['Set it back to 1 and find the right rule', 'Leave it like that', 'Disable SELinux'], 'You now know that SELinux blocks it. Look in the audit log for what.'],
  ['What does -P do in setsebool?', ['Keeps it after a reboot', 'Prints the value', 'Sets a port'], 'P is for persistent.']], type: ['e1', 'e3', 'e9'] },

{ id: 'cont', t: 'Containers', d: 'Containers', cards: [
`## Image and container
An **image** is a read-only template. A **container** is a running copy of it. Delete the container and its changes are gone, so data goes in a volume.
\`\`\`
podman pull docker.io/library/httpd
podman images
podman ps -a        # also the stopped ones
\`\`\`
podman has nearly the same commands as docker. It needs no background service, and normal users can run it.`,
`## Running one
\`\`\`
podman run -d --name web -p 8080:80 -v /srv/site:/usr/local/apache2/htdocs:Z httpd
\`\`\`
| Option | Means |
| --- | --- |
| \`-d\` | in the background |
| \`-p 8080:80\` | host port, then container port |
| \`-v HOST:CONTAINER\` | mount a directory |
| \`:Z\` | give it an SELinux label for this container |
| \`-e NAME=value\` | a variable |

If it stops at once, read \`podman logs web\`.`,
`## Starting at boot
With **Quadlet** you describe the container in a file, and systemd makes a service from it.
\`\`\`
# ~/.config/containers/systemd/web.container
[Container]
Image=docker.io/library/httpd
PublishPort=8080:80

[Install]
WantedBy=default.target
\`\`\`
\`\`\`
systemctl --user daemon-reload
systemctl --user start web
loginctl enable-linger $USER
\`\`\`
Without **linger**, services of a normal user stop when that user logs out. \`podman generate systemd\` is the older way.`],
 quiz: [['In -p 8080:80, which is the host port?', ['8080', '80', 'both'], 'Host first, then container. It is the same order with -v.'],
  ['A mounted directory gives "Permission denied" on RHEL. What do you try first?', ['Add :Z to the mount', 'Turn SELinux off', 'Use -p'], 'The container may only use files with a container label.'],
  ['A rootless service stops when the user logs out. What is missing?', ['loginctl enable-linger', 'podman pull', 'a firewall rule'], 'Linger keeps the services of the user running.'],
  ['Where do you look when a container stops at once?', ['podman logs', 'podman images', 'podman pull'], 'Use podman ps -a to see its exit code.']], type: ['q5', 'q9', 'q19'] },
];
