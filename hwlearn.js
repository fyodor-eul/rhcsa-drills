// Hardware lessons, and the commands they let you try: smartctl, dmidecode -t memory, lsusb.
// A line "@art NAME" in a card shows a drawing from games.js.
{
 const P = Sim.prototype;
 const ser = d => d.serial || ('WD' + [...(d.name || 'x')].map(c => c.charCodeAt(0).toString(36).toUpperCase()).join('').slice(0, 6));
 const findDisk = (S, dev) => (S.disks || []).find(d => '/dev/' + d.name === dev);
 CMD.smartctl = function (a, io) {
  const dev = a.find(x => x.startsWith('/dev/')), opt = a.filter(x => x.startsWith('-')).join(' ');
  if (!dev) { io.e('smartctl: missing device. Try smartctl -H /dev/sda'); return 1; }
  const d = findDisk(this, dev); io.p('smartctl 7.2 2021-09-14 r5236 [x86_64-linux-5.14.0-427.el9.x86_64] (local build)');
  if (!d) { io.e(`Smartctl open device: ${dev} failed: No such device`); return 2; }
  if (d.tran === 'virtio') { io.e(`${dev}: Unable to detect device type`); io.e('Please specify device type with the -d option.'); return 1; }
  const bad = this.smartBad === d.name, gb = Math.round(d.sectors * 512 / 1e9);
  if (/-i|-a|-x/.test(opt)) { io.p('\n=== START OF INFORMATION SECTION ===\nDevice Model:     ' + (d.model || 'WDC WD40EFRX-68N') + '\nSerial Number:    ' + ser(d) + `\nUser Capacity:    ${(d.sectors * 512).toLocaleString('en-US')} bytes [${gb >= 1000 ? (gb / 1000).toFixed(2) + ' TB' : gb + ' GB'}]\nRotation Rate:    ${d.rota ? '5400 rpm' : 'Solid State Device'}\nSMART support is: Enabled`); }
  if (/-H|-a|-x/.test(opt) || !opt) { io.p('\n=== START OF READ SMART DATA SECTION ===\nSMART overall-health self-assessment test result: ' + (bad ? 'FAILED!\nDrive failure expected in less than 24 hours. SAVE ALL DATA.' : 'PASSED')); }
  if (/-a|-x/.test(opt)) { io.p(`\nID# ATTRIBUTE_NAME          VALUE WORST THRESH RAW_VALUE\n  5 Reallocated_Sector_Ct   ${bad ? '041   041   140' : '200   200   140'}    ${bad ? 1384 : 0}\n  9 Power_On_Hours          ${'071   071   000'}    21318\n197 Current_Pending_Sector  ${bad ? '190   190   000' : '200   200   000'}    ${bad ? 212 : 0}`); }
  return bad ? 8 : 0;
 };
 CMD.dmidecode = function (a, io) {
  const t = a[a.indexOf('-t') + 1]; io.p('# dmidecode 3.5\nGetting SMBIOS data from sysfs.\nSMBIOS 3.3.0 present.');
  if (t !== 'memory' && t !== '17') { if (t === 'system' || t === '1') { io.p('\nHandle 0x0001, DMI type 1, 27 bytes\nSystem Information\n\tManufacturer: Practice Servers Inc.\n\tProduct Name: PS-2U-R740\n\tSerial Number: PS7Q2K1'); return 0; } io.p('\nTry: dmidecode -t memory   or   dmidecode -t system'); return 0; }
  const S = ['A1', 'A2', 'B1', 'B2'], fill = { A1: 1, B1: 1 };
  for (const s of S) io.p(`\nHandle 0x00${S.indexOf(s) + 20}, DMI type 17, 92 bytes\nMemory Device\n\tTotal Width: 72 bits\n\tData Width: 64 bits\n\tSize: ${fill[s] ? '16 GB' : 'No Module Installed'}\n\tLocator: DIMM_${s}\n\tType: ${fill[s] ? 'DDR4' : 'Unknown'}${fill[s] ? '\n\tSpeed: 3200 MT/s\n\tManufacturer: Practice RAM\n\tPart Number: PR16G3200ECC' : ''}`);
  return 0;
 };
 CMD.lsusb = function (a, io) { io.p('Bus 002 Device 001: ID 1d6b:0003 Linux Foundation 3.0 root hub\nBus 001 Device 003: ID 0624:0249 Avocent Corp. Virtual Keyboard and Mouse\nBus 001 Device 002: ID 0781:5581 SanDisk Corp. Ultra USB stick\nBus 001 Device 001: ID 1d6b:0002 Linux Foundation 2.0 root hub'); return 0; };
 Object.assign(MAN, { smartctl: ['control and monitor disk health (SMART)', 'smartctl [options] DEVICE', '-H DEV :: overall health: PASSED or FAILED\n-i DEV :: model, serial number and size\n-a DEV :: everything, including the attributes', 'smartctl -H /dev/sdb', 'lsblk'], dmidecode: ['read hardware facts from the firmware (DMI/SMBIOS)', 'dmidecode -t TYPE', '-t memory :: every memory slot, filled or empty\n-t system :: maker, model and serial number', 'dmidecode -t memory', 'smartctl'], sleep: ['wait for a while', 'sleep NUMBER[smhd]', 'NUMBER :: seconds to wait\n5m :: minutes, also h for hours and d for days', 'sleep 30', 'bg'], bg: ['run a stopped job in the background', 'bg [%JOB]', '%1 :: job number 1 from the jobs list', 'sleep 600 then Ctrl+Z, then bg', 'fg'], fg: ['bring a job back to the foreground', 'fg [%JOB]', '%1 :: job number 1 from the jobs list', 'fg %1', 'bg'], head: ['print the first lines of a file', 'head [options] FILE', '-n N :: the first N lines (default 10)\n-c N :: the first N bytes', 'head -n 5 /etc/passwd', 'tail'], tail: ['print the last lines of a file', 'tail [options] FILE', '-n N :: the last N lines (default 10)\n-f :: keep printing new lines as they are added', 'tail -f /var/log/messages', 'head'], lsusb: ['list USB devices', 'lsusb [options]', '-t :: show them as a tree\n-v :: every detail', 'lsusb', 'lsblk'] });

 const L = [
  { id: 'hw1', t: 'Inside a server', d: 'Hardware', cards: [
`## The main parts
A server is a computer built to run all the time, be fixed quickly and be managed remotely.
| Part | Does |
| --- | --- |
| CPU | runs the programs |
| RAM (DIMMs) | short-term memory, lost at power off |
| Disks | keep data: SATA, SAS or NVMe |
| NIC | network card |
| HBA or RAID card | connects many disks |
| PSU | power supply, often two |
| BMC | a small computer inside for remote control |

@img cpu heatsink`,
`## The whole server
@img server
@srv
A 2U server from above, with the lid off. Cold air comes in at the **front** past the disks, the fans push it over the CPUs and memory, and it leaves at the **back** past the cards and PSUs. Tap a part.`,
`## Memory: the DIMM
@img dimm
A long stick with a row of chips. The notch in the gold edge is off-centre, so it only fits one way round. Server DIMMs usually have **ECC**, which fixes small memory errors on the fly.

@where dimm`,
`## Disks
@img ssd hdd m2
An **NVMe** drive sits in an M.2 slot or a U.2 bay and talks PCIe: the fastest. A **SATA** or **SAS** disk sits in a bay, with an L-shaped connector.

@where bays`,
`## Cards in the PCIe slots
@img nic hba
A **NIC** has network ports on its metal bracket. An **HBA** or RAID card has wide mini-SAS ports for disk cables, and often a heatsink.

@where pcie`,
`## Power and the BMC
@img psu
Most servers have **two PSUs**: if one fails, the other carries the load and you swap the broken one while the server runs. The **BMC** (iDRAC, iLO, IPMI) has its own network port: you can see the console, power cycle and mount an ISO from far away.

@where psu bmc`,
`## How they work together
@dg hw1/conn
Each CPU has its **own memory** and its **own PCIe lanes**. Cards and NVMe disks hang off those lanes; SATA and SAS disks go through the HBA. The two CPUs share data over a fast link. The PSUs feed everything, and the BMC watches it all from the side.`,
`## Follow a request
@steps req
Tap Next step to follow one web request through the server.`],
   quiz: [['Which part keeps working memory and loses it at power off?', ['RAM', 'A disk', 'The BMC'], 'RAM is fast but volatile. Disks keep data.'],
    ['Why do servers often have two PSUs?', ['So one can fail or be swapped while the server runs', 'To double the speed', 'One is for the BMC only'], 'Redundant PSUs share the load and cover for each other.'],
    ['What does the BMC let you do?', ['Use the console and power the server from far away', 'Speed up the CPU', 'Store backups'], 'The BMC is a small computer with its own network port, made for remote management.'],
    ['What is ECC memory for?', ['It detects and fixes small memory errors', 'It makes memory faster', 'It keeps data after power off'], 'Error-correcting code memory catches bit flips before they corrupt data.'],
    ['Which card has wide mini-SAS ports for disk cables?', ['An HBA or RAID card', 'A NIC', 'A GPU'], 'The NIC has network ports. The HBA connects disks.'],
    ['A SATA disk reaches the CPU through...', ['The HBA, a PCIe card', 'The BMC', 'A memory channel'], 'Disk cable to the HBA, the HBA on the PCIe lanes of a CPU.'],
    ['A file is already in RAM. Is the disk read?', ['No: the CPU reads it from RAM', 'Yes, every time', 'Only over the BMC'], 'Linux keeps recently read files in RAM, the page cache. That is why the second read is fast.'],
    ['Which way does the air go?', ['In at the front, out at the back', 'In at the back, out at the front', 'In at the top'], 'Front to back, past the disks first. Racks have a cold aisle at the front.']] },
  { id: 'hw2', t: 'Ports and cables', d: 'Hardware', cards: [
`## Network ports
@art RJ45 (Ethernet)
**RJ45** takes a copper cable (Cat6) with a clip. Common speeds are 1 and 10 Gb/s.
@art SFP+ cage (fibre or DAC)
An **SFP+** cage is empty: you plug in a fibre transceiver, or a **DAC** cable (copper with the ends built in) for short runs in the same rack.`,
`## Ports for people
@art Serial (DB9) console
@art VGA (video)
The **serial console** (9 pins in 2 rows) still works when the network does not. **VGA** (15 pins in 3 rows) is for a monitor in the server room.
@art USB-C
**USB** is for a keyboard or a boot stick.`,
`## The BMC port
On the back there is often one RJ45 marked **iDRAC**, **iLO** or **MGMT**. It belongs to the BMC, not to Linux, and is usually cabled to a separate management network.
> Plugging the data network into the BMC port is a classic mistake: Linux then sees no link.`],
   quiz: [['A short cable joins a server to a switch in the same rack, both with SFP+ cages. What do you use?', ['A DAC cable', 'A Cat6 cable', 'A serial cable'], 'A DAC is copper with SFP+ ends built in: cheap for short runs.'],
    ['How do you tell VGA from a serial port?', ['VGA has 15 pins in 3 rows, serial has 9 in 2', 'Serial is bigger', 'They look the same'], 'Both are trapezoids. Count the rows.'],
    ['Linux shows no link, but the cable is in the port marked MGMT. Why?', ['That port belongs to the BMC, not to Linux', 'The cable is broken', 'The NIC needs a driver'], 'The management port is the BMC\'s own network.'],
    ['Which port still works to reach the console if networking is broken?', ['The serial console', 'An SFP+ port', 'USB'], 'A serial console needs no network.']] },
  { id: 'hw3', t: 'Memory and channels', d: 'Hardware', cards: [
`## Channels
A CPU has several **memory channels**, and each channel has slots: A1, A2, B1, B2...
One DIMM per channel lets all channels work at once. Two DIMMs in the same channel share it.
\`\`\`
2 DIMMs:  A1 + B1      (dual channel)
4 DIMMs:  A1 + B1 + C1 + D1
\`\`\`
> The slot order differs between makers: always check the board manual or the label inside the lid.`,
`## Matching and ECC
Use the **same size and speed** in every slot of a set. Mixed DIMMs run at the speed of the slowest, and some boards stop at "Configuring memory".
Servers use **ECC** DIMMs: they fix single-bit errors and log them. Many corrected errors on one DIMM mean it is failing.`,
`## Checking from Linux
\`\`\`
free -h
dmidecode -t memory
\`\`\`
\`free\` shows how much. \`dmidecode -t memory\` lists every slot: filled or "No Module Installed", with size, speed and part number.`],
   quiz: [['You install 2 DIMMs. The manual says "slot 1 of each channel first". Where do they go?', ['A1 and B1', 'A1 and A2', 'B1 and B2'], 'One per channel, so both channels work at once.'],
    ['A new DIMM is slower than the old ones. What happens?', ['All of them run at the slower speed', 'Only the new one is slow', 'The server refuses to boot every time'], 'Memory runs at the speed of the slowest module.'],
    ['Which command lists every memory slot, even the empty ones?', ['dmidecode -t memory', 'free -h', 'lscpu'], 'dmidecode reads the firmware tables, slot by slot.'],
    ['What does ECC do with a single flipped bit?', ['Fixes it and logs it', 'Crashes the server', 'Nothing'], 'Single-bit errors are corrected. Many of them point to a failing DIMM.']] },
  { id: 'hw4', t: 'Disks and bays', d: 'Hardware', try: true, cards: [
`## SATA, SAS, NVMe
| Type | Speed | Where |
| --- | --- | --- |
| SATA | 6 Gb/s | cheap, big disks |
| SAS | 12 Gb/s, two paths | enterprise disks |
| NVMe | PCIe, ~32-64 Gb/s | fast flash |
SATA disks can sit on a SAS controller. SAS disks cannot sit on a plain SATA port.`,
`## Hot-swap bays
@art front-panel
Disks sit in **caddies** in the front bays and can be pulled while the server runs. An **amber** light marks a failed disk.

@img caddy`,
`## Which bay is sdc?
Bay numbers and \`sdX\` names do not line up, and names can change at boot. Match the **serial number** printed on the disk.
\`\`\`
lsblk -d -o NAME,SIZE,MODEL,SERIAL
smartctl -i /dev/sdc
\`\`\`
> Pulling the wrong disk from a degraded array loses data. Check the serial twice.`,
`## Is the disk healthy?
\`\`\`
smartctl -H /dev/sdc
smartctl -a /dev/sdc
\`\`\`
**SMART** is the disk's own health log. Watch for FAILED, and for growing \`Reallocated_Sector_Ct\` or \`Current_Pending_Sector\`. A virtual disk (virtio) has no SMART data.`],
   quiz: [['How do you find the bay of a failing disk?', ['Match its serial number from lsblk or smartctl', 'Count: sdc is bay 2', 'Pull disks until one is the right one'], 'Names and bays do not line up. The serial on the sticker does.'],
    ['Which is fastest?', ['NVMe', 'SAS', 'SATA'], 'NVMe talks PCIe directly.'],
    ['smartctl -H says FAILED. What now?', ['Replace the disk soon, after a backup', 'Run smartctl again until it passes', 'Ignore it if the disk still works'], 'FAILED means the drive itself expects to die.'],
    ['Can a SAS disk go on a plain SATA port?', ['No', 'Yes', 'Only with a USB adapter'], 'SATA disks work on SAS controllers, not the other way round.']] },
  { id: 'hw6', t: 'Power, cooling and racks', d: 'Hardware', cards: [
`## Power budget
Add up the watts of the parts, then keep about **25% headroom**:
\`\`\`
2 CPUs × 205 W    410 W
16 DIMMs × 5 W     80 W
8 disks × 10 W     80 W
fans, board       120 W
total             690 W  × 1.25 = 863 W  → 1000 W PSU
\`\`\`
With two PSUs, **each one** must carry the whole server alone.`,
`## Airflow
Cold air goes in at the **front**, hot air out the **back**. Racks face the same way, in rows of cold and hot aisles. Keep blanking panels in empty slots, or hot air comes round to the front.

@img cold-aisle hot-aisle`,
`## Racks
Height is counted in **U** (1.75 inch). A 1U server is thin, a 2U has more disks.
Put the **heaviest gear at the bottom**: UPS and storage first, switches near the top where cables come in. A rack full at the top can tip over when you pull a server out on its rails.

@img rack-front rack-back`],
   quiz: [['Parts use 640 W. Keeping 25% headroom, what PSU size do you pick?', ['1000 W', '750 W', '650 W'], '640 × 1.25 = 800 W, so the next size up: 1000 W.'],
    ['A server has two 800 W PSUs. Can it use 1400 W?', ['No: each PSU must carry the whole load alone', 'Yes, they add up', 'Only at night'], 'Redundant PSUs back each other up: either one alone must be enough.'],
    ['Where does the UPS go in a rack?', ['At the bottom', 'At the top', 'In the middle'], 'It is the heaviest. Low weight keeps the rack stable.'],
    ['Why fill empty rack slots with blanking panels?', ['So hot air does not flow back to the front', 'For looks only', 'To stop dust'], 'Gaps let hot exhaust mix with the cold intake air.']] },
  { id: 'hw7', t: 'Boot and firmware', d: 'Hardware', cards: [
`## From power on to Linux
\`\`\`
power on → POST → UEFI → GRUB → kernel → systemd → target
\`\`\`
**POST** checks the CPU, memory and devices. A beep code or a stop at "Configuring memory" means the hardware never got as far as Linux.`,
`## Boot order
The firmware tries the boot entries in order: the RHEL disk, PXE, USB, virtual CD. To install from an ISO:
- move the entry to the top, or
- use the **one-time boot menu** (often F11 or F12), so the next boot is normal again.`,
`## UEFI and BIOS
New servers boot in **UEFI** mode: there is an EFI system partition (\`/boot/efi\`) and boot entries are stored in the firmware.
\`\`\`
efibootmgr
\`\`\`
lists them. Old **BIOS** mode boots from the first sector of the disk.`,
`## The BMC saves trips
From the BMC web page you can see the console, change the boot order, **mount an ISO as a virtual CD** and power cycle. No one needs to drive to the data centre with a USB stick.

@img rack-console`],
   quiz: [['The server beeps and stops before anything shows on screen. Where is the problem?', ['Hardware, found during POST', 'GRUB', 'systemd'], 'POST runs before the bootloader.'],
    ['You want to boot the installer ISO once. What is easiest?', ['The one-time boot menu, or the BMC virtual CD', 'Delete the RHEL boot entry', 'Reinstall the firmware'], 'One-time boot leaves the normal order alone.'],
    ['Which command lists the UEFI boot entries?', ['efibootmgr', 'grub2-mkconfig', 'systemctl get-default'], 'efibootmgr reads and changes the firmware boot entries.'],
    ['What is the order at power on?', ['POST, UEFI, GRUB, kernel, systemd', 'GRUB, POST, kernel, systemd', 'kernel, POST, GRUB, systemd'], 'The firmware checks hardware first, then loads the bootloader.']] },
  { id: 'hw8', t: 'Checking hardware from Linux', d: 'Hardware', try: true, cards: [
`## What is in it?
\`\`\`
lscpu
lspci
lsblk -d -o NAME,SIZE,MODEL,SERIAL
dmidecode -t memory
lsusb
\`\`\`
CPU, cards on the PCIe bus, disks, memory slots and USB devices.`,
`## Is anything failing?
\`\`\`
smartctl -H /dev/sdb
journalctl -k -p err
\`\`\`
SMART for disks, and kernel errors in the journal: disk resets, ECC errors and link flaps all show up there.`,
`## The BMC event log
\`\`\`
ipmitool sel list
\`\`\`
lists what the BMC saw: PSU lost, fan failed, temperature too high, memory errors. Check it when an amber light is on.
> \`ipmitool\` needs the ipmitool package and a server with a BMC. The practice server has none.`,
`## Practise
@feed`],
   quiz: [['Which command shows the cards in the PCIe slots?', ['lspci', 'lsusb', 'lsblk'], 'lspci lists the devices on the PCI and PCIe bus.'],
    ['Where do you look for disk resets and ECC errors?', ['journalctl -k', 'lsblk', 'free -h'], 'They are kernel messages.'],
    ['An amber health light is on. What do you read first?', ['The BMC event log: ipmitool sel list', 'lscpu', '/etc/fstab'], 'The BMC logged why it turned the light on.'],
    ['Which shows disk serial numbers?', ['lsblk -d -o NAME,SERIAL', 'df -h', 'lscpu'], 'lsblk can print the SERIAL column.']] },
 ];
 const ready = S => { emptyDisks(S, 3, 4000, 'sd'); S.vdisks.forEach((d, i) => Object.assign(d, { tran: 'sata', rota: true, model: 'WDC WD40EFRX-68N', serial: ['WD-WX31K3Y8', 'WD-WX72K7Q2', 'WD-WX15K1M5'][i] })); S.syncDisks?.(); S.smartBad = 'sdc'; };
 for (const l of L) { l.type ??= []; if (l.try) Object.assign(l, { readyFn: ready, tryNote: 'This server has three 4 TB SATA disks, sdb to sdd. One of them is failing.' }); LESSONS.push(l); }
}
