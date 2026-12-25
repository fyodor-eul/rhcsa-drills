// Who has it open: a lesson on lsof and fuser, drills on the practice server, and two incidents.
{
const A = (id, c, t, s, w) => { let a; try { a = [split(s).map(y => ({ ...parse(y), ok: '' }))] } catch { a = [[{ cmd: s.split(' ')[0], o: {}, a: [], ok: '' }]] } TASKS.push({ id, c, t, s, w, run: false, a }) };
const C = 'Performance', PID = '$(lsof -t -i :8080)';
A('lf1', C, 'Show which process uses port 8080.', 'lsof -i :8080', 'Use sudo on a real server: without it, lsof only sees your own processes.');
A('lf2', C, 'Show every network socket, with numbers instead of host and port names.', 'lsof -i -P -n', '-n skips name lookups and -P port names, which is faster on a busy server.');
A('lf3', C, 'Show only the TCP ports that are listening.', 'lsof -iTCP -sTCP:LISTEN', '-s filters by state. Without it you also get the open connections.');
A('lf4', C, 'Show the UDP sockets.', 'lsof -i UDP', 'UDP has no states, so there is no LISTEN.');
A('lf5', C, 'Show the connections with the host 10.0.0.5.', 'lsof -i @10.0.0.5', '@ picks a host. @10.0.0.5:8080 would also pick the port.');
A('lf6', C, 'umount /mnt/data says target is busy. Show what keeps it busy, with lsof.', 'lsof /mnt/data', 'For a mount point, lsof shows every file open on that filesystem, also folders used as a working directory.');
A('lf7', C, 'Show every file that the process on port 8080 has open. Get its PID from lsof too.', `lsof -p ${PID}`, 'cwd is its working folder, txt its program, 0 to 2 its input and output.');
A('lf8', C, 'Show the open files of the processes whose name starts with python.', 'lsof -c python', '-c matches the start of the name.');
A('lf9', C, 'Show the files that the user web has open.', 'lsof -u web', 'A list with commas works too: -u web,apache.');
A('lf10', C, 'Show the open files of everyone except root.', 'lsof -u ^root', '^ means not.');
A('lf11', C, 'Show the internet sockets of the user web, only those that match both.', 'lsof -a -u web -i', 'Without -a, lsof shows what matches either: every file of web and every socket of everyone.');
A('lf12', C, 'Print only the PIDs of the processes that use port 8080.', 'lsof -t -i :8080', '-t prints only PIDs, so the output can go straight to kill.');
A('lf13', C, 'Free port 8080 by stopping what holds it, in one line, with lsof.', `kill ${PID}`, 'kill sends TERM, so the program can close properly. If it belongs to a service, stop the service instead.');
A('lf14', C, 'Show who uses port 8080 without lsof, with the user and the command.', 'fuser -v 8080/tcp', 'fuser is in the package psmisc. F means the port is open for writing.');
A('lf15', C, 'Show who keeps the mount /mnt/data busy, without lsof.', 'fuser -vm /mnt/data', 'c in ACCESS means the process works in that folder. fuser -km would kill them, so look first.');
A('lf16', C, 'List the open file descriptors of the process on port 8080, from /proc.', `ls -l /proc/${PID}/fd`, 'Each number links to what is open. A deleted file shows (deleted).');
A('lf17', C, 'The deleted log of the web server still fills the disk. It is file descriptor 5. Empty it through /proc, without stopping anything.', `: > /proc/${PID}/fd/5`, 'The space is free at once. Restarting the service also frees it.');
A('lf18', C, 'Show the open-files limit of this shell.', 'ulimit -n', 'ulimit -Hn shows the hard limit. A user may raise the soft one up to it.');
A('lf19', C, 'Show the limits of the process on port 8080.', `cat /proc/${PID}/limits`, 'Max open files is the line to read when a program says Too many open files.');
A('lf20', C, 'Show how many files are open on the whole system.', 'cat /proc/sys/fs/file-nr', 'The first number is in use, the last one the system limit.');
const ALSO = { lf1: ['lsof -i TCP:8080', 'lsof -iTCP:8080'], lf2: ['lsof -i -n -P', 'lsof -nPi'], lf3: ['lsof -i TCP -s TCP:LISTEN'], lf4: ['lsof -iUDP'], lf6: ['lsof +D /mnt/data'], lf8: ['lsof -c python3'], lf11: ['lsof -u web -a -i'], lf12: ['lsof -ti :8080'], lf13: ['kill $(lsof -ti :8080)'], lf14: ['fuser -v -n tcp 8080'], lf17: [`> /proc/${PID}/fd/5`] };
const RUN = { n19: {}, pf12: { del: true }, lf17: { del: true } };
const M = (n, d, sy, o, x) => { if (Object.hasOwn(MAN, n)) { for (const l of o.split('\n')) if (!MAN[n][2].includes(l.split(' :: ')[0])) MAN[n][2] += '\n' + l } else MAN[n] = [d, sy, o, x] };
M('lsof', 'list open files', 'lsof [options] [names]', '-i [46][TCP|UDP][@host][:port] :: network sockets\n-s TCP:STATE :: with -i, only this state, such as LISTEN or ESTABLISHED\n-P :: port numbers, not names\n-n :: addresses, not host names\n-p PID :: files of a process\n-c NAME :: processes whose name starts with NAME\n-u USER :: files of a user, ^USER for everyone but\n-a :: all conditions must match, not any\n-t :: only the PIDs\n+D DIR :: everything open under a folder\n+L1 :: deleted files that are still open\n-r N :: repeat every N seconds', 'lsof -i :8080\nlsof -iTCP -sTCP:LISTEN\nkill $(lsof -t -i :8080)');
M('fuser', 'show which processes use files, mounts or ports', 'fuser [-v] [-m] [-k] NAME...', '-v :: a table with user, PID, access and command\n-m :: everything on the filesystem of NAME\n-k :: kill them\n-n tcp :: NAME is a port, the same as PORT/tcp', 'fuser -v 8080/tcp\nfuser -vm /mnt/data');
M('ulimit', 'show or set the limits of this shell', 'ulimit [-H|-S] [-n [N]] [-a]', '-n :: open files\n-H :: the hard limit\n-S :: the soft limit\n-a :: every limit', 'ulimit -n\nulimit -Hn');
for (const t of TASKS) if (t.id === 'lf17') t.m = 'lsof';
for (const t of TASKS) if (['lf7', 'lf16', 'lf19'].includes(t.id)) t.lookAns = true;
for (const t of TASKS) if (/^lf\d+$/.test(t.id) || RUN[t.id]) { const o = RUN[t.id] || {}; Object.assign(t, { run: true, disks: ['vd', 1], pre: [], fix: S => webApp(S, { del: !!o.del }) }); if (ALSO[t.id]) t.also = ALSO[t.id] }

LESSONS.push({ id: 'lsof', t: 'Who has it open? lsof and fuser', d: 'Performance', cards: [
`## Ports
Every process holds open files: its folder, its program, logs, and network sockets. \`lsof\` lists them.
\`\`\`
lsof -i :8080
lsof -i -P -n
lsof -iTCP -sTCP:LISTEN
lsof -i UDP
lsof -i @10.0.0.5
\`\`\`
-n skips name lookups and -P port names: use both on a busy server. Run lsof with sudo, or it only sees your own processes.
On the practice server, a web app runs as the user web on port 8080, and 10.0.0.5 is connected to it.`,
`## Files, and why umount is busy
\`\`\`
lsof /var/log/webapp/access.log
lsof +D /var/log
umount /mnt/data
lsof /mnt/data
lsof -t /mnt/data/notes.txt
\`\`\`
+D searches a whole folder, which is slow on big ones. For a mount point, lsof shows everything open on it, also a shell or program **working** in it (cwd). -t prints only the PIDs.`,
`## Processes, and combining options
\`\`\`
lsof -p ${PID}
lsof -c python
lsof -u web
lsof -u ^root
lsof -a -u web -i
lsof -i -sTCP:ESTABLISHED
lsof -p ${PID} | wc -l
\`\`\`
Options add up: \`-u web -i\` means files of web **or** any socket. -a makes it **and**. ^ means not. \`lsof -r 2 -i :8080\` repeats every 2 seconds until Ctrl+C.`,
`## Without lsof
\`\`\`
fuser -v 8080/tcp
fuser -vm /mnt/data
ss -tlnp
ls -l /proc/${PID}/fd
cat /proc/sys/fs/file-nr
\`\`\`
fuser is in the package psmisc. In ACCESS, F is a file open for writing and c a working folder. /proc/PID/fd has one link per open file.`,
`## Common fixes
A deleted log still fills the disk while a program holds it open:
\`\`\`
rm /var/log/webapp/access.log
df -h /
lsof +L1
: > /proc/${PID}/fd/5
df -h /
\`\`\`
Emptying it through /proc frees the space at once. \`systemctl restart\` of its service also does. For "Too many open files":
\`\`\`
ulimit -n
cat /proc/${PID}/limits
\`\`\`
And to free a port, stop what holds it. If it belongs to a service, stop the service instead.
\`\`\`
kill ${PID}
\`\`\``],
  quiz: [['lsof -u web -i shows sockets of other users too. Why?', ['Options add up unless you add -a', 'web owns every socket', '-i means ignore'], 'lsof -a -u web -i shows only what matches both.'],
    ['umount says target is busy, but no file is open there. What else keeps it busy?', ['A shell or program working in the folder', 'The fstab line', 'The disk label'], 'lsof and fuser -vm show it as cwd, or c.'],
    ['df shows a full disk, but du finds nothing big. What do you check?', ['lsof +L1, for deleted files still open', 'lsof -i', 'ulimit -n'], 'The space returns when the file is closed or emptied.'],
    ['Which prints only the PIDs on port 8080?', ['lsof -t -i :8080', 'lsof -p 8080', 'lsof -c 8080'], '-t is made for kill $(...).'],
    ['Why add -n -P on a busy server?', ['No name lookups, so it is faster', 'It shows more processes', 'It needs no sudo'], '-n skips DNS, -P port names.']], type: ['lf1', 'lf3', 'lf6', 'lf12', 'lf11', 'lf14'] });
const me = LESSONS.at(-1); Object.assign(me, { try: true, readyFn: S => webApp(S), tryNote: 'A web app runs as web on port 8080, with 10.0.0.5 connected, and something keeps /mnt/data busy.' });

const SS = 'State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process';
INCIDENTS.push(
{ id: 'i19', t: 'The new app will not start', host: 'app04', d: 'Performance', text: "From: Ravi (developer)\nI deployed the new version of the shop on app04, but shop.service fails with 'Address already in use' on port 8080. The old version was started by hand last week. Please get the new one running.",
  look: [[/^systemctl status shop/, 'shop.service - Shop\n   Active: failed (Result: exit-code)\nOSError: [Errno 98] Address already in use', { start: 'shop.service - Shop\n   Active: active (running)' }], [/^journalctl .*shop/, 'shop[3310]: OSError: [Errno 98] Address already in use\nsystemd[1]: shop.service: Failed with result \'exit-code\'.'],
    [/^lsof -t -i/, '2875', { kill: '' }], [/^lsof .*-i/, 'COMMAND  PID USER FD TYPE DEVICE SIZE/OFF NODE NAME\npython3 2875 ravi 3u IPv4  41822      0t0  TCP *:webcache (LISTEN)', { kill: '', start: 'COMMAND  PID USER FD TYPE DEVICE SIZE/OFF NODE NAME\npython3 3402 shop 3u IPv4  52211      0t0  TCP *:webcache (LISTEN)' }], [/^ss .*-[a-z]*l/, SS + '\nLISTEN 0      128          0.0.0.0:8080      0.0.0.0:*     users:(("python3",pid=2875,fd=3))', { kill: SS }],
    [/^fuser .*8080/, '                     USER        PID ACCESS COMMAND\n8080/tcp:            ravi       2875 F.... python3', { kill: '' }], [/^ps .*2875|^ps aux/, 'ravi      2875  0.1  0.4  python3 /home/ravi/shop-old/app.py --port 8080']],
  goals: { kill: { s: 'kill 2875', re: /^(kill\b.*\b2875$|kill\b.*\$\(lsof .*8080\)$|fuser .*-k.*8080(\/tcp)?$)/, m: 'The old version is gone. Port 8080 is free.', h: 'Something else already holds port 8080. Find out what, and who started it.' },
    start: { s: 'systemctl restart shop', alt: ['systemctl start shop', 'systemctl restart shop.service', 'systemctl start shop.service'], need: ['kill'], early: 'shop.service failed again: the port is still taken.', m: 'shop.service is active (running).', h: 'The port is free. Start the service.' },
    check: { s: 'lsof -i :8080', re: /^(lsof .*8080|ss -tlnp|systemctl status shop)/, m: 'python3 3402 shop 3u IPv4 TCP *:webcache (LISTEN)', h: 'Prove that the service holds the port now.' } },
  bad: [[/^reboot/, 'That works today, but the old app was started by hand and nobody knows why. Find it and stop it.'], [/^kill -9 1$|^kill .* 1$/, 'PID 1 is systemd. Never.'], [/^(sed|vim|vi).*8080/, 'Moving the shop to another port breaks every link to it. Free 8080 instead.']],
  w: 'Address already in use means another process holds the port. lsof -i :PORT, fuser PORT/tcp or ss -tlnp shows which.' },
{ id: 'i20', t: 'umount says target is busy', host: 'files02', d: 'Performance', text: 'From: Storage team\nWe need to replace the disk behind /mnt/archive on files02 tonight, but umount /mnt/archive says target is busy. Nothing should be using it. Please unmount it.',
  look: [[/^umount .*archive/, 'umount: /mnt/archive: target is busy.', { done: '' }], [/^lsof .*archive|^lsof \+D/, 'COMMAND  PID USER  FD  TYPE DEVICE SIZE/OFF NODE NAME\nbash    4120 lena  cwd  DIR  253,3     4096    2 /mnt/archive\ntail    4188 lena   3r  REG  253,3    81233   14 /mnt/archive/report.log', { stop: '' }], [/^fuser .*archive/, '                     USER        PID ACCESS COMMAND\n/mnt/archive:        root     kernel mount /mnt/archive\n                     lena       4120 ..c.. bash\n                     lena       4188 f.... tail', { stop: '/mnt/archive:        root     kernel mount /mnt/archive' }],
    [/^(who|w)\b/, 'lena     pts/3        Dec 24 16:02'], [/^ps .*(4120|4188|lena)|^ps aux/, 'lena  4120  bash\nlena  4188  tail -f /mnt/archive/report.log'], [/^findmnt .*archive|^mount \| grep|^df .*archive/, '/mnt/archive  /dev/sdc1  xfs  rw,relatime', { done: '' }]],
  goals: { stop: { s: 'fuser -km /mnt/archive', re: /^(kill\b.*\b(4120\b.*\b4188|4188\b.*\b4120)$|kill\b.*\$\(lsof .*\/mnt\/archive\/?\)$|fuser .*-[a-z]*k.*\/mnt\/archive\/?$|fuser .*-k.*-m.*archive\/?$|pkill -u lena$|killall -u lena$)/, m: 'lena\'s shell and her tail are gone. Nothing holds /mnt/archive.', h: 'A file there is open, and a shell works in it. Find both, and their owner.' },
    done: { s: 'umount /mnt/archive', need: ['stop'], early: 'umount: /mnt/archive: target is busy.', m: '/mnt/archive is unmounted.', h: 'Nothing holds it now. Unmount it.' },
    check: { s: 'findmnt /mnt/archive', re: /^(findmnt|mount|df)\b.*archive|^lsblk/, m: '(nothing: it is not mounted)', h: 'Prove that it is not mounted any more.' } },
  bad: [[/^umount -l/, 'Lazy unmount hides it, but lena\'s programs still write to the disk you are about to pull. Stop them first.'], [/^umount -f/, '-f is for unreachable NFS servers. A local disk in use stays busy.'], [/^reboot/, 'Rebooting the file server for one user is a lot. Find her programs.']],
  w: 'A filesystem is busy while any process has a file open on it or works in one of its folders. lsof MOUNT or fuser -vm MOUNT shows them.' });
}
