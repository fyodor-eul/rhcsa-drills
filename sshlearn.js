// SSH from keys to a locked-down server: a series of lessons, drills on the practice server, and two incidents.
{
const A = (id, c, t, s, w, alt = []) => TASKS.push({ id, c, t, s, w, run: false, a: [s, ...alt].map(x => split(x).map(y => ({ ...parse(y), ok: '' }))) });
const C = 'SSH', spec = (s, ok) => s.split('\n').flatMap(split).map(c => ({ ...parse(c), ok })), rx = l => new RegExp('^' + l.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s*=\s*/g, '\\s*=\\s*').replace(/\s+/g, '\\s+') + '$');
const F = (id, c, t, file, lines, after, w, e = {}) => TASKS.push({ id, c, t, s: lines.concat(after || []).join('\n'), w, m: e.m, a: [after || '', ...(e.alt || [])].map(z => [...lines.map(l => ({ line: rx(l), file, cmd: '(line)' })), ...(z ? spec(z, e.ok || '') : [])]) });
A('sk1', C, 'Make an ed25519 key pair in the default place, with no passphrase and no questions.', "ssh-keygen -t ed25519 -N '' -f ~/.ssh/id_ed25519", 'ed25519 is the modern type: short keys, fast, and safe. -N sets the passphrase, -f the file.');
A('sk2', C, 'Show the fingerprint of the public key ~/.ssh/id_ed25519.pub.', 'ssh-keygen -lf ~/.ssh/id_ed25519.pub', 'The fingerprint is a short ID of the key. The server log shows the same SHA256 value when the key is used.');
A('sk3', C, 'Log in to server2 as ops with the key ~/.ssh/deploy.', 'ssh -i ~/.ssh/deploy ops@server2', 'Without -i, ssh only tries the default names, like ~/.ssh/id_ed25519.');
A('sk4', C, 'Make every file in ~/.ssh readable and writable only by you.', 'chmod 600 ~/.ssh/*', 'ssh refuses a private key that others can read. The folder itself needs 700.');
A('sk5', C, 'Show the value sshd really uses for PasswordAuthentication, only that line.', 'sshd -T | grep -i passwordauthentication', 'sshd -T reads every file the way sshd does, drop-ins included, and prints what wins.');
A('sk6', C, 'Find every line under /etc/ssh that sets PasswordAuthentication, in any case.', 'grep -ri passwordauthentication /etc/ssh', 'A file in sshd_config.d, such as 50-cloud-init.conf, is read before the main file. Its value wins.');
A('sk7', C, 'Check the sshd settings for mistakes, without restarting anything.', 'sshd -t', 'No output means the files are fine. A mistake is printed with its file and line.');
A('sk8', C, 'Check the sshd settings, and reload sshd only if they are fine.', 'sshd -t && systemctl reload sshd', '&& runs the reload only if the check passed. A reload with a broken file stops sshd.');
A('sk9', C, 'Log in to server2 as ops, and show each step of the login.', 'ssh -v ops@server2', '-v shows which keys are offered and which methods the server allows. -vv shows more.');
A('sk10', C, 'Add the ed25519 host key of server2 to ~/.ssh/known_hosts, without logging in.', 'ssh-keyscan -t ed25519 server2 >> ~/.ssh/known_hosts', 'Compare the key with the one on the server first: ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub.');
A('sk11', C, 'Show the TCP connections that are open now, with numbers and the process of each.', 'ss -tnp', 'Without -l, ss shows connections, not listening ports. The SSH ones have :22 on one side.');
A('sk12', C, 'Show the recent logins with their IP addresses, only the first 10 lines.', 'last -i | head', 'last reads /var/log/wtmp. -i shows the address instead of a name.');
A('sk13', C, 'Show the last 20 log lines of sshd.', 'journalctl -u sshd -n 20', 'The reason for a refused login is here, not on the client.');
F('sk14', C, 'In a new file /etc/ssh/sshd_config.d/01-hardening.conf: no root login, no passwords, no empty passwords, at most 3 tries. Lines in that order.', '/etc/ssh/sshd_config.d/01-hardening.conf', ['PermitRootLogin no', 'PasswordAuthentication no', 'PermitEmptyPasswords no', 'MaxAuthTries 3'], '', 'The file is read before 50-redhat.conf and before the main file, so its values win.', { m: 'sshd_config' });
F('sk15', C, 'In /etc/ssh/sshd_config.d/01-hardening.conf: only the group sshusers may log in, no X11 forwarding and no tunnels. Lines in that order.', '/etc/ssh/sshd_config.d/01-hardening.conf', ['AllowGroups sshusers', 'X11Forwarding no', 'AllowTcpForwarding no'], '', 'With AllowGroups set, everyone outside the group is refused, root too.', { m: 'sshd_config' });
F('sk16', C, 'Allow only the users deploy and ops to log in over SSH. One line in sshd_config.', '/etc/ssh/sshd_config', ['AllowUsers deploy ops'], '', 'Names are separated by spaces. user@host also works, such as deploy@10.0.0.*.', { m: 'sshd_config' });
F('sk17', C, 'Make sshd check every 5 minutes that the other side of a session is still there. One line in sshd_config.', '/etc/ssh/sshd_config', ['ClientAliveInterval 300'], '', 'The value is in seconds. After ClientAliveCountMax missed answers (3), the session is closed.', { m: 'sshd_config' });

// The practice servers of these drills. server2 is the same machine under a second name.
const M = (n, d, sy, o, x) => { if (Object.hasOwn(MAN, n)) { for (const l of o.split('\n')) if (!MAN[n][2].includes(l.split(' :: ')[0])) MAN[n][2] += '\n' + l } else MAN[n] = [d, sy, o, x] };
M('sshd', 'the OpenSSH server', 'sshd [-t | -T] [-f config_file]', '-t :: test the settings and stop: no output means they are fine\n-T :: print every setting with the value that wins, drop-ins included\n-f FILE :: another settings file', 'sshd -t && systemctl reload sshd\nsshd -T | grep -i passwordauthentication');
M('ssh-keyscan', 'get the public host keys of servers', 'ssh-keyscan [-t type] [-p port] host ...', '-t TYPE :: ed25519, rsa or ecdsa, or a list with commas\n-p PORT :: port', 'ssh-keyscan -t ed25519 server2 >> ~/.ssh/known_hosts');
M('last', 'show the last logins', 'last [options] [user|tty]', '-i :: show IP addresses instead of names\n-n N :: only N lines\n-x :: also shutdowns and run level changes', 'last -i | head\nlast reboot');
M('chpasswd', 'set passwords from lines user:password', 'chpasswd < file', '(no options needed) :: reads lines like ops:redhat from the input', "echo 'ops:redhat' | chpasswd");
M('ssh-keygen', 'generate SSH key pairs', 'ssh-keygen [options]', '-l :: show the fingerprint of a key, with -f FILE\n-N PASS :: passphrase, \'\' for none', 'ssh-keygen -lf ~/.ssh/id_ed25519.pub');
M('ssh', 'log in to a remote machine', 'ssh [options] [USER@]HOST', '-v :: show each step of the login, -vv for more\n-X :: forward X11 programs\n-L PORT:HOST:PORT :: a tunnel to a port behind the server', 'ssh -v ops@server2');
M('ss', 'show sockets', 'ss [options]', '-t :: TCP\n-u :: UDP\n-l :: listening ports only\n-a :: listening and connected\n-n :: numbers, not names\n-p :: the process of each', 'ss -tnp\nss -tlnp');
const base = ['useradd ops', "echo 'ops:redhat' | chpasswd", "echo '127.0.0.1 server2' >> /etc/hosts"], key = (f = 'id_ed25519', u = 'ops') => [`ssh-keygen -t ed25519 -N '' -f ~/.ssh/${f}`, `mkdir -p /home/${u}/.ssh`, `cat ~/.ssh/${f}.pub >> /home/${u}/.ssh/authorized_keys`, `chown -R ${u}:${u} /home/${u}/.ssh`, `chmod 700 /home/${u}/.ssh`, `chmod 600 /home/${u}/.ssh/authorized_keys`], known = ['ssh-keyscan -t ed25519 server2 >> ~/.ssh/known_hosts'];
const RUN = { h1: {}, sk1: {}, sk2: { pre: ["ssh-keygen -t ed25519 -N '' -f ~/.ssh/id_ed25519"] }, sk3: { pre: [...base, ...key('deploy'), ...known] }, sk4: { pre: [...base, ...key(), ...known, 'chmod 644 ~/.ssh/*'] },
  sk5: { pre: ["echo 'PasswordAuthentication yes' > /etc/ssh/sshd_config.d/50-cloud-init.conf"] }, sk6: { pre: ["echo 'PasswordAuthentication yes' > /etc/ssh/sshd_config.d/50-cloud-init.conf", "echo 'PasswordAuthentication no' >> /etc/ssh/sshd_config"] }, sk7: {}, sk8: { pre: ["echo 'MaxAuthTries 3' > /etc/ssh/sshd_config.d/01-hardening.conf"] },
  sk9: { pre: [...base, ...key(), ...known] }, sk10: { pre: [...base, 'mkdir -m 700 ~/.ssh'] }, sk11: { pre: [...base, ...key('id_ed25519', 'root'), ...known, 'ssh root@server2'] }, sk12: { pre: [...base, ...key(), ...known, 'ssh ops@server2', 'exit', 'ssh ops@server2'] }, sk13: { pre: [...base, ...known, 'ssh ops@server2', 'wrong', 'redhat', 'exit'] } };
for (const t of TASKS) if (RUN[t.id]) Object.assign(t, { run: true, disks: ['vd', 1], pre: RUN[t.id].pre || [] });
const ALSO = { sk1: ['ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""'], sk2: ['ssh-keygen -l -f ~/.ssh/id_ed25519.pub', 'ssh-keygen -lf ~/.ssh/id_ed25519'], sk3: ['ssh -i ~/.ssh/deploy -l ops server2'], sk4: ['chmod u=rw,go= ~/.ssh/*'], sk5: ['sshd -T | grep passwordauthentication', 'sshd -T | grep -i passwordauth'], sk6: ['grep -ir PasswordAuthentication /etc/ssh', 'grep -Rie passwordauthentication /etc/ssh'],
  sk8: ['sshd -t && systemctl reload sshd.service'], sk12: ['last -i | head -n 10', 'last -i | head -10'], sk13: ['journalctl -n 20 -u sshd', 'journalctl -u sshd.service -n 20'] };
for (const t of TASKS) if (ALSO[t.id]) t.also = ALSO[t.id];

// ---- the series
const old = LESSONS.findIndex(l => l.id === 'ssh'), L = [
{ id: 'ssh', t: 'SSH 1: Keys', d: 'SSH', cards: [
`## How keys work
You have a pair. The **private** key stays with you. The **public** key goes to every server you log in to, into \`~/.ssh/authorized_keys\` of that user.
\`\`\`
ssh-keygen -t ed25519
ssh-copy-id ops@server2
ssh ops@server2
\`\`\`
ed25519 is the modern type: short, fast and safe. ssh-copy-id logs in once with the password and adds your public key. Then the key logs you in. Type \`exit\` to come back.
On the practice server, server2 is the same machine under a second name, and ops has the password redhat.`,
`## Test a key, and know it
\`\`\`
ssh -i ~/.ssh/id_ed25519 ops@server2
ssh-keygen -lf ~/.ssh/id_ed25519.pub
\`\`\`
Without -i, ssh only tries the default names, such as \`~/.ssh/id_ed25519\` and \`~/.ssh/id_rsa\`. A key with another name needs -i, or an IdentityFile line in \`~/.ssh/config\`.
The fingerprint (SHA256:...) is a short ID of a key. The server log shows the same value when the key is used.`,
`## Permissions matter
| Path | Mode |
| --- | --- |
| \`~/.ssh\` | 700 |
| \`~/.ssh/authorized_keys\` | 600 |
| private key | 600 |
\`\`\`
chmod 700 ~/.ssh
chmod 600 ~/.ssh/*
\`\`\`
Too open on the server: sshd ignores the key and writes "bad ownership or modes" in its log. Too open on your side: ssh says **UNPROTECTED PRIVATE KEY FILE** and skips the key.`,
`## Copying files
\`\`\`
scp -P 2222 file.txt john@server:/home/john
sftp john@server      # put uploads, get downloads
\`\`\`
> **Remember:** \`ssh -p\` is small, \`scp -P\` is capital. For scp, small -p keeps the times and modes.`],
 quiz: [['Which key goes on the server?', ['The public key', 'The private key', 'Both'], 'It goes into authorized_keys.'], ['Which mode should ~/.ssh have?', ['700', '755', '777'], 'Only the owner may enter it.'],
  ['Your key is ~/.ssh/deploy. ssh ops@server2 still asks for a password. Why?', ['ssh only tries default key names, so use -i ~/.ssh/deploy', 'The key is too new', 'The password is wrong'], 'A key with another name needs -i or an IdentityFile line.'],
  ['ssh says UNPROTECTED PRIVATE KEY FILE. What do you do?', ['chmod 600 on the private key', 'chmod 644 on the private key', 'Make a new key'], 'Others must not be able to read it.'],
  ['Which is right for port 2222?', ['scp -P 2222', 'scp -p 2222', 'ssh -P 2222'], 'scp uses a capital P for the port.']], type: ['sk1', 'sk3', 'sk4', 'sk2'] },
{ id: 'ssh2', t: 'SSH 2: Lock it down', d: 'SSH', cards: [
`## Close the doors
| Setting | What it does |
| --- | --- |
| \`PermitRootLogin no\` | no root over SSH |
| \`PasswordAuthentication no\` | keys only |
| \`PermitEmptyPasswords no\` | never an empty password |
| \`PubkeyAuthentication yes\` | keys allowed |
| \`MaxAuthTries 3\` | fewer guesses per connection |

Turn passwords off **only after** your key works, or you lock yourself out. Each key that ssh offers counts as a try too.`,
`## Who and how
| Setting | What it does |
| --- | --- |
| \`AllowUsers deploy ops\` | only these users |
| \`AllowGroups sshusers\` | or only one group |
| \`X11Forwarding no\` | no windows of programs sent over |
| \`AllowTcpForwarding no\` | no tunnels with -L or -R |
| \`ClientAliveInterval 300\` | check every 5 minutes that the other side is there |

Once AllowUsers or AllowGroups is set, everyone else is refused, root too. The client only says "Permission denied"; the log says "not allowed because not listed in AllowUsers".`,
`## Where settings live
The main file \`/etc/ssh/sshd_config\` starts with:
\`\`\`
Include /etc/ssh/sshd_config.d/*.conf
\`\`\`
For each setting, **the first value read counts**. The drop-ins are read first, in name order, so they beat the main file. RHEL ships \`50-redhat.conf\`, which sets X11Forwarding yes. Cloud images often add \`50-cloud-init.conf\` with PasswordAuthentication yes.
\`\`\`
ls /etc/ssh/sshd_config.d
grep -ri passwordauthentication /etc/ssh
sshd -T | grep -i -e passwordauth -e x11forw
\`\`\`
On this practice server, 50-cloud-init.conf is there. sshd -T shows the value that wins.`,
`## Write your own drop-in
Give it a low number, so it is read first:
\`\`\`
vim /etc/ssh/sshd_config.d/01-hardening.conf
\`\`\`
\`\`\`
PermitRootLogin no
PasswordAuthentication no
PermitEmptyPasswords no
MaxAuthTries 3
AllowGroups sshusers
X11Forwarding no
\`\`\`
Then check what wins, before you reload anything:
\`\`\`
sshd -T | grep -i -e permitroot -e passwordauth -e x11forw -e allowgroups
\`\`\`
Here, ops has a key and deploy is in sshusers. Reloading safely is the next lesson.`],
 quiz: [['The main file says PasswordAuthentication no, but passwords still work. What is the likely cause?', ['A file in sshd_config.d sets it to yes, and it is read first', 'sshd ignores the main file', 'The setting needs a capital NO'], 'The first value read wins, and the drop-ins come first.'],
  ['Which shows the values sshd really uses?', ['sshd -T', 'sshd -t', 'cat /etc/ssh/sshd_config'], 'Small -t only checks for mistakes.'],
  ['AllowGroups sshusers is set. Who can log in?', ['Only members of sshusers', 'Everyone, sshusers first', 'Everyone except sshusers'], 'Everyone else is refused, root too.'],
  ['When do you turn off PasswordAuthentication?', ['After a key login works', 'Before you copy the key', 'Never'], 'Otherwise ssh-copy-id cannot log in, and nor can you.'],
  ['Which file name is read before 50-redhat.conf?', ['01-hardening.conf', 'hardening.conf', '99-hardening.conf'], 'The files are read in name order.']], type: ['sk5', 'sk6'] },
{ id: 'ssh3', t: 'SSH 3: Change it safely, and check it', d: 'SSH', cards: [
`## Reload safely
1. Keep session 1 open. It is your way back in.
2. Check the files, then reload:
\`\`\`
sshd -t && systemctl reload sshd
\`\`\`
3. Test in a **new** session, and only then close the old one:
\`\`\`
ssh -v ops@server2
\`\`\`
A reload with a broken file stops sshd, but the sessions that are open stay. On RHEL the service is sshd; on Ubuntu it is ssh.`,
`## Why was I refused?
The client only says "Permission denied". The server says why:
\`\`\`
journalctl -u sshd -n 20
\`\`\`
| Log line | Meaning |
| --- | --- |
| not listed in AllowUsers | AllowUsers or AllowGroups |
| bad ownership or modes | chmod 700 ~/.ssh, 600 the keys |
| Failed password | wrong password |
| maximum authentication attempts | MaxAuthTries reached |`,
`## Who is here?
\`\`\`
ss -tnp
ss -tlnp
last -i | head
\`\`\`
ss -tnp shows open connections; the SSH ones have :22 on one side. -l shows the listening ports instead. last lists the logins with their addresses.`,
`## Know the host
The first login asks you to trust the host key. Get it before, and compare it with the one on the server:
\`\`\`
ssh-keyscan -t ed25519 server2
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
\`\`\`
If the key changes later, ssh warns loudly. That means a new server, or someone in between.
Weak algorithms are set for the whole system by the crypto policy on RHEL. The tool ssh-audit checks a server from outside, but it is not part of RHEL.`],
 quiz: [['Why keep one session open while you change sshd?', ['If the new settings lock you out, it still works', 'sshd needs two sessions', 'It makes the reload faster'], 'Open sessions survive a reload.'],
  ['What happens if you reload sshd with a broken file?', ['sshd stops, open sessions stay', 'Nothing, the old settings stay', 'Every session is closed'], 'Check with sshd -t first.'],
  ['A login is refused. Where is the reason?', ['journalctl -u sshd on the server', 'The message of the client', '~/.ssh/known_hosts'], 'The client only says Permission denied.'],
  ['Which shows the open SSH connections?', ['ss -tnp', 'ss -tlnp', 'last -x'], 'Without -l, ss shows connections.'],
  ['Which shows logins with their IP addresses?', ['last -i', 'who -b', 'lastlog -u'], 'last reads /var/log/wtmp.']], type: ['sk7', 'sk8', 'sk13', 'sk11', 'sk12'] }];
LESSONS.splice(old, 1, ...L);
const READY = { ssh: base, ssh2: [...base, 'groupadd sshusers', 'useradd -G sshusers deploy', "echo 'deploy:redhat' | chpasswd", ...key(), 'mkdir -p /home/deploy/.ssh', 'cp /home/ops/.ssh/authorized_keys /home/deploy/.ssh/', 'chown -R deploy:deploy /home/deploy/.ssh', 'chmod 700 /home/deploy/.ssh', ...known, "echo 'PasswordAuthentication yes' > /etc/ssh/sshd_config.d/50-cloud-init.conf"], ssh3: [...base, ...key(), ...known] };
for (const l of L) Object.assign(l, { ready: READY[l.id], try: true, tryNote: 'server2 is this same machine under a second name, and ops has the password redhat.' + (l.id === 'ssh' ? '' : ' ops already has your key.') });

// ---- incidents. Their output is written out, like the others.
const ST = 'sshd.service - OpenSSH server daemon\n   Active: active (running)';
INCIDENTS.push(
{ id: 'i17', t: 'Permission denied (publickey)', host: 'app02', d: 'SSH', text: "From: Mei (developer)\nI added my key to deploy on app02 yesterday. Today it says Permission denied (publickey). Passwords are off, so I can't get in at all. Can you look? You have a root console.",
  look: [[/^ls .*-l.*\/home\/deploy\/\.ssh/, '-rw-rw-r--. 1 deploy deploy 98 Dec 24 17:02 authorized_keys', { keys: '-rw-------. 1 deploy deploy 98 Dec 24 17:02 authorized_keys' }], [/^ls .*-l.*d.*\/home\/deploy/, 'drwxrwxr-x. 2 deploy deploy 29 Dec 24 17:02 /home/deploy/.ssh', { dir: 'drwx------. 2 deploy deploy 29 Dec 24 17:02 /home/deploy/.ssh' }],
    [/^journalctl\b.*sshd|\/var\/log\/secure/, 'sshd[2210]: Authentication refused: bad ownership or modes for directory /home/deploy/.ssh\nsshd[2210]: Connection closed by authenticating user deploy 10.0.0.41 port 50122 [preauth]', { keys: 'sshd[2290]: Accepted publickey for deploy from 10.0.0.41 port 50131 ssh2: ED25519 SHA256:pQ2mV8xr' }],
    [/^sshd -T/, 'pubkeyauthentication yes\npasswordauthentication no\nstrictmodes yes'], [/^systemctl status sshd/, ST], [/^cat .*authorized_keys/, 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIMei mei@laptop'], [/^stat .*\.ssh/, '  File: /home/deploy/.ssh\nAccess: (0775/drwxrwxr-x)  Uid: ( 1003/  deploy)']],
  goals: { dir: { s: 'chmod 700 /home/deploy/.ssh', alt: ['chmod 0700 /home/deploy/.ssh', 'chmod go-w /home/deploy/.ssh', 'chmod g-w /home/deploy/.ssh'], m: 'Only deploy can change the folder now.', h: 'The key is right and the settings allow keys. Ask the server why it refused: its log names a path.' },
    keys: { s: 'chmod 600 /home/deploy/.ssh/authorized_keys', alt: ['chmod 0600 /home/deploy/.ssh/authorized_keys', 'chmod go-w /home/deploy/.ssh/authorized_keys', 'chmod g-w /home/deploy/.ssh/authorized_keys'], need: ['dir'], early: 'The file is fine for now, but the folder above it is still open to the group.', m: 'The key file can only be changed by deploy now.', h: 'The folder is done. The file inside is just as open.' },
    check: { s: 'journalctl -u sshd -n 5', re: /^journalctl\b.*sshd/, m: 'Accepted publickey for deploy from 10.0.0.41', h: 'Ask Mei to try again, then read the log to prove the key works.' } },
  bad: [[/^sed .*PasswordAuthentication yes|PasswordAuthentication yes/i, 'That opens the server to password guessing. The key is fine: sshd refuses it because of the modes.'], [/^chmod .*777/, 'Now anyone can add a key for deploy, and sshd refuses it even more firmly.'], [/StrictModes no/i, 'That hides the problem: then anyone in the group can add their own key. Fix the modes.']],
  w: 'sshd ignores authorized_keys when the file, its folder or the home folder can be changed by others. The reason is only in its log.' },
{ id: 'i18', t: 'Passwords still work', host: 'web05', d: 'SSH', text: 'From: Security team\nThe scan says web05 still accepts SSH passwords. The admin set PasswordAuthentication no in /etc/ssh/sshd_config last week and reloaded. Please make it keys only.',
  look: [[/^grep .*-i.*\/etc\/ssh|^grep -r/i, "/etc/ssh/sshd_config:PasswordAuthentication no\n/etc/ssh/sshd_config.d/50-cloud-init.conf:PasswordAuthentication yes", { fix: '/etc/ssh/sshd_config:PasswordAuthentication no' }], [/^ls .*sshd_config\.d/, '50-cloud-init.conf  50-redhat.conf', { fix: '50-redhat.conf' }], [/^cat .*50-cloud-init/, 'PasswordAuthentication yes', { fix: "cat: /etc/ssh/sshd_config.d/50-cloud-init.conf: No such file or directory" }],
    [/^sshd -T/, 'passwordauthentication yes', { reload: 'passwordauthentication no' }], [/^grep .*sshd_config$/i, 'Include /etc/ssh/sshd_config.d/*.conf\nPasswordAuthentication no'], [/^systemctl status sshd/, ST], [/^cat .*sshd_config$/, 'Include /etc/ssh/sshd_config.d/*.conf\n...\nPasswordAuthentication no']],
  goals: { fix: { s: 'rm /etc/ssh/sshd_config.d/50-cloud-init.conf', alt: ['rm -f /etc/ssh/sshd_config.d/50-cloud-init.conf', "sed -i 's/yes/no/' /etc/ssh/sshd_config.d/50-cloud-init.conf", "sed -i 's/^PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config.d/50-cloud-init.conf", "echo 'PasswordAuthentication no' > /etc/ssh/sshd_config.d/50-cloud-init.conf"], m: 'No file turns passwords back on now.', h: 'The main file is right. Find every place under /etc/ssh that sets it, and remember which one is read first.' },
    reload: { s: 'sshd -t && systemctl reload sshd', alt: ['systemctl reload sshd', 'systemctl restart sshd', 'sshd -t; systemctl reload sshd'], need: ['fix'], early: 'sshd read the same files again: passwords still win.', m: 'sshd runs with the new settings. Your session stayed open.', h: 'sshd still has the old settings in memory.' },
    check: { s: 'sshd -T | grep -i passwordauth', re: /^sshd -T/, m: 'passwordauthentication no', h: 'Prove which value sshd uses now.' } },
  bad: [[/^(vi|vim|nano|sed).*\/etc\/ssh\/sshd_config$/, 'The main file already says no. Something read before it says yes.'], [/^systemctl (stop|disable) sshd/, 'Now nobody can log in, keys included, and your next session will not open.']],
  w: 'For each setting, sshd uses the first value it reads. The drop-ins in sshd_config.d are read before the rest of the main file.' });
}
