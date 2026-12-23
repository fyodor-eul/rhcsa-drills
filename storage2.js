// LVM, VDO and Stratis, from the basics up: a series of lessons that replaces the short ones.
{
const A = (id, c, t, s, w, alt = []) => TASKS.push({ id, c, t, s, w, run: false, a: [s, ...alt].map(x => split(x).map(y => ({ ...parse(y), ok: '' }))) });
const L = 'LVM', V = 'VDO and Stratis';
A('l23', L, 'Show a one-line summary of every logical volume.', 'lvs', 'lvs, vgs and pvs show one line each. lvdisplay, vgdisplay and pvdisplay show everything.', ['lvs -a']);
A('l24', L, 'Show a one-line summary of every volume group, with its free space.', 'vgs', 'VFree is the space you can still give to volumes.');
A('l25', L, 'Mark partition 1 of /dev/vdb as an LVM partition, with parted.', 'parted /dev/vdb set 1 lvm on', 'The mark is a label for people and tools. pvcreate also works without it.', ['parted -s /dev/vdb set 1 lvm on']);
A('l26', L, 'Create the logical volume lv_data of 500 MiB in vg_lab.', 'lvcreate -n lv_data -L 500M vg_lab', '-n is the name, -L the size. The group comes last.', ['lvcreate -L 500M -n lv_data vg_lab', 'lvcreate --name lv_data --size 500M vg_lab']);
A('l27', L, 'Create the logical volume lv_all in vg_lab, using all the free space of the group.', 'lvcreate -n lv_all -l 100%FREE vg_lab', 'Small l counts extents, or a share: 100%FREE, 50%VG.', ['lvcreate -l 100%FREE -n lv_all vg_lab']);
A('l28', L, 'Format /dev/vg_lab/lv_data with XFS.', 'mkfs.xfs /dev/vg_lab/lv_data', 'A logical volume is formatted like a partition. /dev/mapper/vg_lab-lv_data is the same device.', ['mkfs -t xfs /dev/vg_lab/lv_data', 'mkfs.xfs /dev/mapper/vg_lab-lv_data']);
A('l29', L, 'Grow /dev/vg_lab/lv_data by 1 GiB, and its filesystem with it.', 'lvextend -r -L +1G /dev/vg_lab/lv_data', 'The plus adds. Without it, 1G would be the new total.', ['lvextend -L +1G -r /dev/vg_lab/lv_data', 'lvextend -rL +1G /dev/vg_lab/lv_data', 'lvresize -r -L +1G /dev/vg_lab/lv_data']);
A('l30', L, 'Undo every change made since the snapshot /dev/vgdata/backup_snap was taken.', 'lvconvert --merge /dev/vgdata/backup_snap', 'The snapshot is merged back into its origin and disappears. If the origin is in use, it happens at the next activation.');
A('d14', V, 'Create the VDO volume vdo_lv in vdo_vg with 10 GiB of real space and a virtual size of 50 GiB.', 'lvcreate --type vdo -n vdo_lv -L 10G -V 50G vdo_vg', '-L is the real space for the pool, -V the size the filesystem sees.', ['lvcreate --type vdo -L 10G -V 50G -n vdo_lv vdo_vg']);
A('d15', V, 'Give the VDO volume vdo_vg/vdo_lv 50 GiB more virtual size.', 'lvextend -L +50G vdo_vg/vdo_lv', 'On the volume itself, lvextend grows the virtual size. On the pool vpool0, it grows the real space.', ['lvextend -L +50G /dev/vdo_vg/vdo_lv']);
A('d16', V, 'List the Stratis pools, with their size and use.', 'stratis pool list', 'Watch Used here. The filesystems are thin, so df alone does not tell you when the pool runs out.', ['stratis pool']);
A('d17', V, 'List the filesystems in the Stratis pool testpool1.', 'stratis filesystem list testpool1', 'It also shows the UUID that you need for /etc/fstab.', ['stratis fs list testpool1']);
A('d18', V, 'Mount the Stratis filesystem testfs from testpool1 at /strat.', 'mount /dev/stratis/testpool1/testfs /strat', 'Stratis makes a link for each filesystem under /dev/stratis/POOL/.');
A('d19', V, 'List the block devices in the Stratis pool testpool1.', 'stratis blockdev list testpool1', 'Each disk you gave to the pool, with its size and tier.', ['stratis blockdev testpool1']);
const M = (n, d, s, o, x, e) => { if (Object.hasOwn(MAN, n)) { for (const l of o.split('\n')) if (!MAN[n][2].includes(l.split(' :: ')[0])) MAN[n][2] += '\n' + l } else MAN[n] = [d, s, o, x, e] };
M('lvconvert', 'change the type of a logical volume', 'lvconvert [options] VG/LV', '--merge SNAPSHOT :: undo the changes since the snapshot\n--type TYPE :: change the type', 'lvconvert --merge /dev/vgdata/backup_snap', 'lvcreate');
M('stratis', 'manage Stratis pools and filesystems', 'stratis pool|filesystem|blockdev COMMAND ...', 'pool create POOL DISK... :: make a pool\npool list :: pools, size and use\npool add-data POOL DISK :: add a disk\nfilesystem create POOL FS :: make a filesystem, always XFS\nfilesystem list POOL :: filesystems and their UUID\nfilesystem snapshot POOL FS SNAP :: copy a filesystem\nfilesystem destroy POOL FS :: delete one\nblockdev list POOL :: the disks of a pool', 'stratis pool create pool1 /dev/vdb\nstratis filesystem create pool1 fs1', 'lvm');
M('lvcreate', 'x', 'x', '--type vdo -L SIZE -V SIZE :: a VDO volume: real space and virtual size\n--thinpool NAME :: a thin pool\n-V SIZE --thin :: a thin volume\n-s :: a snapshot');
M('parted', 'x', 'x', 'set N lvm on :: mark partition N for LVM');

const sv = id => { const i = LESSONS.findIndex(l => l.id === id); return i < 0 ? LESSONS.length : i };
const lvm = [
{ id: 'lvm', t: 'LVM 1: Why, and how it is built', d: L, cards: [
`## The problem with partitions
A partition has a fixed size and sits in one place on one disk. When \`/var\` is full, you cannot simply make it bigger, and you cannot spread it over a second disk.

**LVM** puts a layer between the disks and the filesystems. You collect disks into one pool, and cut volumes from it. You can grow a volume later, add a disk, or move data to a new disk, often while people keep working.`,
`## Three layers
\`\`\`
PV   /dev/vdb    /dev/vdc
        \\        /
VG        vg_lab
        /        \\
LV   lv_data     lv_home
\`\`\`
- **PV**, physical volume: a disk or partition that LVM may use
- **VG**, volume group: all the PVs together, as one pool of space
- **LV**, logical volume: a piece of the pool, used like a partition`,
`## Extents
LVM cuts space into equal pieces, called **extents**. They are 4 MiB by default.

A volume is just a list of extents. They can come from any disk in the group, and they don't need to sit next to each other. That's why a volume can grow onto a new disk.

You set the size when you make the group: \`vgcreate -s 8M\`. Then \`lvcreate -l 10\` means 10 extents, so 80 MiB.`,
`## Names of a volume
The volume lv_data in vg_lab has two names that point to the same device:
\`\`\`
/dev/vg_lab/lv_data
/dev/mapper/vg_lab-lv_data
\`\`\`
Both stay the same after a reboot, so you can use them in \`/etc/fstab\`. In the second name, a dash that is part of a name is doubled: \`vg-01\` becomes \`vg--01\`.`,
`## Look before you change
| Short, one line each | Everything |
| --- | --- |
| \`pvs\` | \`pvdisplay\` |
| \`vgs\` | \`vgdisplay\` |
| \`lvs\` | \`lvdisplay\` |

\`vgs\` shows **VFree**, the space you can still give out. \`lsblk\` draws the whole tree, from disk to mount point.`],
 quiz: [['Put them in order, from disk to filesystem.', ['PV, VG, LV', 'VG, PV, LV', 'LV, VG, PV'], 'Physical volumes form a group, and volumes are cut from the group.'],
  ['Which layer do you format with mkfs?', ['The logical volume', 'The volume group', 'The physical volume'], 'The LV is used like a partition. The other two are only LVM.'],
  ['With 8 MiB extents, how big is lvcreate -l 10?', ['80 MiB', '10 MiB', '40 MiB'], '10 pieces of 8 MiB.'],
  ['Which command shows how much space the group still has?', ['vgs', 'pvs', 'df -h'], 'Look at VFree. df only knows mounted filesystems.'],
  ['What is /dev/mapper/vg_lab-lv_data?', ['The same device as /dev/vg_lab/lv_data', 'A copy of the volume', 'A snapshot'], 'Two names, one device.'],
  ['Why can a volume grow onto a new disk?', ['It is a list of extents from any disk in the group', 'LVM copies it to the new disk', 'The disks are joined by RAID'], 'New extents can come from the new disk.']], type: ['l2', 'l24', 'l23', 'l3'] },
{ id: 'lvm2', t: 'LVM 2: Build a volume, step by step', d: L, cards: [
`## The whole way
\`\`\`
pvcreate /dev/vdb
vgcreate vg_lab /dev/vdb
lvcreate -n lv_data -L 500M vg_lab
mkfs.xfs /dev/vg_lab/lv_data
mkdir /data; vim /etc/fstab
mount -a && findmnt /data
\`\`\`
1. the disk joins LVM
2. a group is made from it
3. a volume is cut from the group
4. a filesystem goes on the volume
5. it gets a mount point and a line in fstab
6. you test it before any reboot

The same six steps, every time. The next cards go through them.`,
`## 1 and 2: disks and a group
Use a whole disk, as in the first card, or a partition. Here the second disk gets one partition, marked for LVM, and a group of its own:
\`\`\`
parted /dev/vdc mklabel gpt mkpart data 1MiB 100%
parted /dev/vdc set 1 lvm on
pvcreate /dev/vdc1
vgcreate vg_part /dev/vdc1
\`\`\`
\`vgcreate\` can also run \`pvcreate\` for you. Give it more disks to make a bigger group, and \`-s 8M\` for another extent size.`,
`## 3: the volume
\`\`\`
# a size
lvcreate -n lv_a -L 500M vg_part
# a number of extents
lvcreate -n lv_b -l 125 vg_part
# all that is left
lvcreate -n lv_rest -l 100%FREE vg_part
\`\`\`
Big **L** takes a size, like 500M or 2G. Small **l** takes extents or a share: \`50%VG\`, \`100%FREE\`.

If the task says "exactly 10 extents", use small l. If it says 500 MiB, use big L.`,
`## 4 to 6: filesystem and boot
\`\`\`
mkfs.xfs /dev/vg_part/lv_a
mkdir /part
\`\`\`
The line in \`/etc/fstab\`:
\`\`\`
/dev/vg_part/lv_a  /part  xfs  defaults  0 0
\`\`\`
Then \`mount -a\`. No error, and \`findmnt /part\` shows it? Then it will mount at boot too. A mistake in fstab can stop the server from starting, so always test with \`mount -a\` before you reboot.`],
 quiz: [['What comes right after pvcreate?', ['vgcreate', 'lvcreate', 'mkfs.xfs'], 'First the group, then volumes in it.'],
  ['Which one makes a volume of exactly 10 extents?', ['lvcreate -n lv1 -l 10 vg_lab', 'lvcreate -n lv1 -L 10 vg_lab', 'lvcreate -n lv1 -L 10M vg_lab'], 'Small l counts extents.'],
  ['You want the volume to use all the space left. Which option?', ['-l 100%FREE', '-L 100%', '-l 100'], '100%FREE is all the free extents of the group.'],
  ['Which device name is right in /etc/fstab?', ['/dev/vg_lab/lv_data', '/dev/vdb', 'vg_lab/lv_data'], 'The volume, with its full path. Its UUID works too.'],
  ['You added the volume to /etc/fstab. What do you do before a reboot?', ['mount -a', 'vgchange -ay', 'systemctl restart lvm'], 'mount -a mounts everything in fstab and shows a mistake now, not at boot.']], type: ['l25', 'l1', 'l6', 'l26', 'l27', 'l7', 'l28'] },
{ id: 'lvm3', t: 'LVM 3: Grow and shrink', d: L, cards: [
`## Grow a volume
Check that the group has free space, grow, then check the result:
\`\`\`
vgs
lvextend -r -L +1G /dev/vg_lab/lv_data
df -h /data
\`\`\`
| You write | It means |
| --- | --- |
| \`-L +1G\` | 1 GiB more |
| \`-L 5G\` | 5 GiB in total |
| \`-l +100%FREE\` | everything that is left |

**-r** grows the filesystem too. Without it, the volume is bigger but \`df\` shows the old size.`,
`## Forgot -r?
The volume is bigger, but the filesystem doesn't know. Grow it now, while it is mounted:
\`\`\`
# XFS: give the mount point
xfs_growfs /data
# ext4: give the device
resize2fs /dev/vg_lab/lv_data
\`\`\`
Both fill the whole volume when you give no size.`,
`## The group is full
When \`vgs\` shows no VFree, give the group a new disk first:
\`\`\`
pvcreate /dev/vdc
vgextend vg_lab /dev/vdc
lvextend -r -l +100%FREE /dev/vg_lab/lv_data
\`\`\`
The volume now spreads over both disks. \`lvs -o +devices\` shows where it sits.`,
`## Shrink a volume
**XFS cannot shrink.** The only way is a new, smaller volume, a backup and a restore.

**ext4 can**, but only when it is not mounted, and the filesystem must shrink first. \`-r\` keeps that order for you:
\`\`\`
umount /data
lvreduce -r -L 2G /dev/vg_lab/lv_data
mount /data
\`\`\`
By hand it is three steps: \`e2fsck -f\`, then \`resize2fs\` to the new size, then \`lvreduce\`. If you shrink the volume first, you cut off the end of the filesystem.`],
 quiz: [['The volume is 1 GiB. You run lvextend -L 1.5G. How big is it?', ['1.5 GiB', '2.5 GiB', '1 GiB'], 'Without +, it is the total.'],
  ['You extended an XFS volume, but df shows the old size. What fixes it?', ['xfs_growfs /data', 'resize2fs /data', 'mount -o remount /data'], 'Next time, add -r to lvextend.'],
  ['vgs shows no free space. What comes first?', ['vgextend with a new disk', 'lvextend -r', 'xfs_growfs'], 'The group needs space before a volume can grow.'],
  ['Which filesystem can you shrink?', ['ext4, when it is not mounted', 'XFS, when it is not mounted', 'Both, while mounted'], 'XFS can only grow.'],
  ['You shrink an ext4 volume by hand. What must come first?', ['The filesystem, with resize2fs', 'The volume, with lvreduce', 'mkfs'], 'Shrinking the volume first cuts off the end of the filesystem. lvreduce -r does it in the right order.']], type: ['l29', 'l4', 'l8', 'l9', 'l10', 'l12', 'l11'] },
{ id: 'lvm4', t: 'LVM 4: Snapshots, new disks, cleaning up', d: L, cards: [
`## Snapshots
A snapshot keeps the volume as it was at one moment. It only stores what changes afterwards, so it can be small.
\`\`\`
lvcreate -s -L 200M -n backup_snap /dev/vg_lab/lv_data
mount -o ro,nouuid /dev/vg_lab/backup_snap /backup
\`\`\`
XFS needs \`nouuid\`, because the copy has the same UUID as the original. When the changes fill the 200M, the snapshot **breaks**, so watch Data% in \`lvs\`.

To go back to how it was: \`lvconvert --merge /dev/vg_lab/backup_snap\`.`,
`## Replace a disk while it runs
The old disk /dev/vdb is failing. Move its data to the new disk /dev/vdc, then take the old one out:
\`\`\`
pvcreate /dev/vdc
vgextend vg_lab /dev/vdc
pvmove /dev/vdb
vgreduce vg_lab /dev/vdb
pvremove /dev/vdb
\`\`\`
\`pvmove\` takes all data off the old disk, \`vgreduce\` takes it out of the group, and \`pvremove\` makes it a plain disk again. \`pvmove\` needs enough free space on the other disks of the group. The volumes stay mounted the whole time.`,
`## Rename and inspect
\`\`\`
vgrename vg_lab vg_store
lvrename vg_store/lv_data lv_files
lvs -o +devices
\`\`\`
After a rename, also change the name in \`/etc/fstab\`, or the next boot will not find the volume.`,
`## Take it all down
Unmount everything and remove the line from /etc/fstab. Then go in the reverse order of building it:
\`\`\`
umount /backup /data
lvremove vg_store/backup_snap
lvremove vg_store/lv_files
vgremove vg_store
pvremove /dev/vdc
\`\`\`
LVM refuses to remove a group that still holds volumes, and a PV that is still in a group.`],
 quiz: [['A 200M snapshot gets more than 200M of changes. What happens?', ['The snapshot breaks', 'It grows by itself', 'The original volume stops'], 'Make it big enough, or grow it with lvextend.'],
  ['Why does an XFS snapshot need -o nouuid?', ['It has the same UUID as the original', 'Snapshots have no UUID', 'XFS needs it for read-only'], 'XFS refuses to mount two filesystems with the same UUID.'],
  ['You want the data off /dev/vdb. Which command moves it?', ['pvmove /dev/vdb', 'vgreduce vg_lab /dev/vdb', 'pvremove /dev/vdb'], 'vgreduce only works on an empty PV.'],
  ['What is the right order to tear down LVM?', ['lvremove, vgremove, pvremove', 'pvremove, vgremove, lvremove', 'vgremove, lvremove, pvremove'], 'The reverse of building it.'],
  ['You renamed a volume group. What else must change?', ['The device names in /etc/fstab', 'Nothing', 'The UUID of the disk'], 'The path /dev/OLDNAME/... does not exist any more.']], type: ['l13', 'l14', 'l30', 'l15', 'l5', 'l18', 'l19', 'l20'] },
{ id: 'lvm5', t: 'LVM 5: Thin provisioning', d: L, cards: [
`## Promise more than you have
A normal volume takes all its space at once. A **thin** volume takes space only when data is written.

So a 2 GiB pool can hold volumes of 100 GiB each. That's useful when most volumes never fill up, like home directories or test machines.
\`\`\`
lvcreate -L 2G --thinpool ThinPool vg_general1
lvcreate -V 100G --thin -n ThinLV vg_general1/ThinPool
\`\`\``,
`## The risk
You have promised more than you have. If the real space in the pool runs out, writes fail, and the filesystems on it can be damaged.

Watch the pool:
\`\`\`
lvs vg_general1
\`\`\`
**Data%** is how full the pool really is. Before it gets near 100, grow the pool with \`lvextend -L +1G vg_general1/ThinPool\`, after adding a disk if needed.`,
`## Thin is everywhere
The same idea comes back in the next lessons:
- **VDO** is a thin pool that also saves space by removing duplicates
- **Stratis** builds every filesystem as a thin volume

In all three, the size you see and the space really used are two different numbers. Learn to check both.`],
 quiz: [['A thin volume of 100 GiB sits in a 2 GiB pool. How much can it hold for real?', ['At most 2 GiB, shared with other volumes in the pool', '100 GiB', 'Nothing until the pool grows'], 'The size is a promise. The pool is the real space.'],
  ['Which column tells you how full a thin pool really is?', ['Data%', 'LSize', 'VFree'], 'Watch Data% in lvs.'],
  ['What happens when a thin pool is full?', ['Writes fail and filesystems can be damaged', 'The pool grows by itself', 'Old files are deleted'], 'Grow the pool before it gets there.']], type: ['l21', 'l22', 'l17'] }];
const st = [
{ id: 'vdo', t: 'VDO: save space with dedupe and compression', d: V, cards: [
`## What VDO does
VDO sits under the filesystem and makes data smaller before it reaches the disk:
- **Deduplication**: a block that already exists is stored only once
- **Compression**: the rest is packed smaller

It saves the most with many copies of the same data, like virtual machine images, containers and backups. It saves nothing with data that is already compressed or encrypted.`,
`## Real and virtual size
Because data shrinks, VDO lets the filesystem see more space than the disk has.
\`\`\`
lvcreate --type vdo -n vdo_lv -L 10G -V 50G vdo_vg
\`\`\`
- **-L 10G**: real space, taken from the group for the pool
- **-V 50G**: the size that the filesystem sees

LVM also creates a pool volume for it, named \`vpool0\` if you don't name one. In RHEL 9, VDO is part of LVM. The old \`vdo\` command from RHEL 8 is gone.`,
`## Format and mount
\`\`\`
mkfs.xfs -K /dev/vdo_vg/vdo_lv
mkdir /vdo
echo '/dev/vdo_vg/vdo_lv /vdo xfs defaults 0 0' >> /etc/fstab
mount -a
\`\`\`
**-K** skips discarding the whole device first. On a large virtual size, that would take a long time and gain nothing. For ext4, it's \`-E nodiscard\`.`,
`## Watch the real space
\`df\` shows the virtual size, so it can look half empty while the real space is full. Check the real use:
\`\`\`
vdostats --human-readable
lvs vdo_vg
\`\`\`
| To grow | Command |
| --- | --- |
| real space | \`lvextend -L +10G vdo_vg/vpool0\` |
| virtual size | \`lvextend -L +50G vdo_vg/vdo_lv\` |

\`lvchange --compression n\` or \`--deduplication n\` turns a feature off, to save CPU.`],
 quiz: [['Which data does VDO save the most space on?', ['Many copies of the same VM image', 'Encrypted backups', 'Compressed videos'], 'Duplicates are stored once.'],
  ['In lvcreate --type vdo -L 10G -V 50G, what is 50G?', ['The size the filesystem sees', 'The real space on disk', 'The pool for compression'], '-L is real, -V is virtual.'],
  ['Why mkfs.xfs -K on a VDO volume?', ['It skips discarding the whole device', 'It turns on compression', 'It makes the filesystem thin'], 'Discarding a large virtual size takes long and gains nothing.'],
  ['df shows the VDO filesystem 40% full. Is there space?', ['Check vdostats, df shows the virtual size', 'Yes, 60% is free', 'No, VDO is always full'], 'The real space can run out first.'],
  ['How do you give the VDO volume more real space?', ['lvextend on the pool, vpool0', 'lvextend on vdo_lv', 'vdo grow'], 'On the volume itself, lvextend grows the virtual size.']], type: ['d14', 'd1', 'd2', 'd3', 'd5', 'd6', 'd15', 'd4'] },
{ id: 'strat', t: 'Stratis 1: pools and filesystems', d: V, cards: [
`## What Stratis is
Stratis builds a pool from disks and makes filesystems in it, with one simple command line. Underneath, it uses the same parts you know: thin volumes and XFS.
- every filesystem is **XFS**, and you never run mkfs
- every filesystem is **thin**: it grows by itself as you write, up to its size limit
- a service, **stratisd**, does the work, so it must run`,
`## Install and start
\`\`\`
dnf install -y stratisd stratis-cli
systemctl enable --now stratisd
\`\`\`
\`stratisd\` is the service, and \`stratis-cli\` is the \`stratis\` command. Without the service running, the command cannot do anything.`,
`## A pool and a filesystem
\`\`\`
stratis pool create pool1 /dev/vdb
stratis filesystem create pool1 fs1
stratis filesystem list pool1
\`\`\`
The disk must be empty. If it holds an old signature, clear it first with \`wipefs -a /dev/vdb\`.

The filesystem appears as a device:
\`\`\`
/dev/stratis/pool1/fs1
\`\`\``,
`## Mount at boot
Get the UUID from \`stratis filesystem list\` or \`lsblk -o +UUID\`. Then in \`/etc/fstab\`:
\`\`\`
UUID=1234-abcd  /fs1  xfs  defaults,x-systemd.requires=stratisd.service  0 0
\`\`\`
The device only exists after stratisd has started. Without **x-systemd.requires**, the boot tries to mount it too early and stops. Test with \`mount -a\`.`],
 quiz: [['Which filesystem does Stratis use?', ['XFS, always', 'ext4', 'You choose with mkfs'], 'You never run mkfs on a Stratis filesystem.'],
  ['The stratis command gives an error about the daemon. What is wrong?', ['stratisd is not running', 'The pool is full', 'The disk is not formatted'], 'systemctl enable --now stratisd.'],
  ['Where is the device of filesystem fs1 in pool1?', ['/dev/stratis/pool1/fs1', '/dev/pool1/fs1', '/dev/mapper/fs1'], 'Stratis makes a link for each filesystem.'],
  ['What must the fstab line of a Stratis filesystem have?', ['x-systemd.requires=stratisd.service', 'nouuid', 'noauto'], 'Or the boot tries to mount it before the device exists.'],
  ['stratis pool create says the disk is in use. What do you try?', ['wipefs -a on the disk, if its data is not needed', 'mkfs.xfs on the disk', 'pvcreate on the disk'], 'Stratis wants an empty disk.']], type: ['d7', 'd8', 'd10', 'd17', 'd18'] },
{ id: 'strat2', t: 'Stratis 2: grow, snapshot, clean up', d: V, cards: [
`## The pool is the real space
Filesystems grow by themselves, but the pool does not. \`df\` shows a large size, so check the pool:
\`\`\`
stratis pool list
\`\`\`
When **Used** gets close to Total, add a disk:
\`\`\`
stratis pool add-data pool1 /dev/vdc
stratis blockdev list pool1
\`\`\``,
`## Snapshots
\`\`\`
stratis filesystem snapshot pool1 fs1 fs1-snap
mount /dev/stratis/pool1/fs1-snap /mnt
\`\`\`
A Stratis snapshot is a full filesystem of its own, with its own UUID. Deleting the original does not delete the snapshot, so you can keep it as a copy from that moment.`,
`## Clean up
Unmount both and remove the line from /etc/fstab first.
\`\`\`
umount /mnt /fs1
stratis filesystem destroy pool1 fs1 fs1-snap
stratis pool destroy pool1
\`\`\`
A pool with filesystems in it cannot be destroyed. As with LVM: first what is inside, then the pool.`],
 quiz: [['df shows lots of space, but writes fail. What do you check?', ['stratis pool list', 'df -i', 'stratis filesystem list'], 'The pool is the real space.'],
  ['How do you give a Stratis pool more space?', ['stratis pool add-data', 'lvextend', 'xfs_growfs'], 'The filesystems then grow into it by themselves.'],
  ['You destroy fs1. What happens to its snapshot fs1-snap?', ['It stays, as a filesystem of its own', 'It is destroyed too', 'It becomes read-only'], 'A Stratis snapshot is independent.'],
  ['stratis pool destroy says no. Why?', ['It still holds filesystems', 'stratisd is running', 'The disk is mounted read-only'], 'Destroy the filesystems first.']], type: ['d16', 'd9', 'd19', 'd11', 'd12'] }];
LESSONS.splice(sv('lvm'), 1, ...lvm);
const i = sv('strat'); LESSONS.splice(i, 1, ...st);
// What the practice server of a lesson already has, so its cards can be tried in order.
const fsOn = (t, size) => ['pvcreate /dev/vdb', 'vgcreate vg_lab /dev/vdb', `lvcreate -n lv_data -L ${size} vg_lab`, `mkfs.${t} /dev/vg_lab/lv_data`, 'mkdir /data /backup', `echo '/dev/vg_lab/lv_data /data ${t} defaults 0 0' >> /etc/fstab`, 'mount -a', 'cp /etc/hosts /etc/fstab /data/'];
const READY = { lvm3: fsOn('ext4', '3G'), lvm4: fsOn('xfs', '1G'), lvm5: ['pvcreate /dev/vdb', 'vgcreate vg_general1 /dev/vdb'], vdo: ['pvcreate /dev/vdb /dev/vdc', 'vgcreate vdo_vg /dev/vdb /dev/vdc'],
  strat2: ['dnf install -y stratisd stratis-cli', 'systemctl enable --now stratisd', 'stratis pool create pool1 /dev/vdb', 'stratis filesystem create pool1 fs1', 'mkdir /fs1', "echo '/dev/stratis/pool1/fs1 /fs1 xfs defaults,x-systemd.requires=stratisd.service 0 0' >> /etc/fstab", 'mount -a', 'cp /etc/hosts /fs1/'] };
for (const l of LESSONS) if (READY[l.id]) l.ready = READY[l.id];
}
// These drills run on a practice server with empty disks and are marked by their result.
{
const vg = (n, d = '/dev/vdb') => ['pvcreate ' + d, `vgcreate ${n} ${d}`], fsLv = (v, l, size, t, dir) => [`lvcreate -n ${l} -L ${size} ${v}`, `mkfs.${t} /dev/${v}/${l}`, ...(dir ? [`mkdir -p ${dir}`, `mount /dev/${v}/${l} ${dir}`] : [])];
const part = d => [`parted -s ${d} mklabel gpt mkpart p1 1MiB 100%`, `parted ${d} set 1 lvm on`];
const strat = (more = []) => ['dnf install -y stratisd stratis-cli', 'systemctl enable --now stratisd', ...more];
const vdo = v => [...vg(v), `lvcreate --type vdo -n vdo_lv -L 10G -V 50G ${v}`];
const SD = ['sd', 4], RUN = {
  l2: { pre: vg('vg_lab') }, l3: { pre: vg('vg_lab') }, l4: { disks: SD, pre: [...part('/dev/sdb'), 'vgcreate TestVG /dev/sdc'] }, l5: { disks: SD, pre: [...part('/dev/sdb'), 'vgcreate TestVG /dev/sdc /dev/sdb1'] }, l6: { disks: SD },
  l7: { pre: vg('my-vg') }, l8: { pre: [...vg('myvg'), ...fsLv('myvg', 'mylv1', '2G', 'xfs', '/data')] }, l9: { pre: [...vg('myvg'), ...fsLv('myvg', 'mylv1', '2G', 'xfs', '/data'), 'lvextend -L +1G /dev/myvg/mylv1'] }, l10: { pre: [...vg('myvg'), ...fsLv('myvg', 'mylv1', '2G', 'ext4', '/data'), 'lvextend -L +1G /dev/myvg/mylv1'] },
  l12: { pre: [...vg('myvg'), ...fsLv('myvg', 'mylv1', '4G', 'ext4')] }, l13: { pre: [...vg('vgdata'), ...fsLv('vgdata', 'lvdata', '1G', 'xfs', '/data')] }, l14: { pre: [...vg('vgdata'), ...fsLv('vgdata', 'lvdata', '1G', 'xfs', '/data'), 'lvcreate -s -L 200M -n backup_snap /dev/vgdata/lvdata'] },
  l15: { disks: SD, pre: [...part('/dev/sdb'), ...part('/dev/sdc'), 'vgcreate vgdata /dev/sdb1 /dev/sdc1', 'lvcreate -n lvdata -L 1G vgdata'] }, l17: { pre: [...vg('vg_lab'), 'lvcreate -n lv_data -L 1G vg_lab'] }, l18: { pre: vg('vg_general') }, l19: { pre: [...vg('vg_specific'), 'lvcreate -n lv_archives -L 100M vg_specific'] },
  l21: { pre: vg('vg_general1') }, l22: { pre: [...vg('vg_general1'), 'lvcreate -L 2G --thinpool ThinPool vg_general1'] }, l23: { pre: [...vg('vg_lab'), 'lvcreate -n lv_data -L 1G vg_lab'] }, l24: { pre: vg('vg_lab') }, l25: { pre: ['parted -s /dev/vdb mklabel gpt mkpart p1 1MiB 100%'] },
  l26: { pre: vg('vg_lab') }, l27: { pre: [...vg('vg_lab'), 'lvcreate -n lv_data -L 1G vg_lab'] }, l28: { pre: [...vg('vg_lab'), 'lvcreate -n lv_data -L 1G vg_lab'] }, l29: { pre: [...vg('vg_lab'), ...fsLv('vg_lab', 'lv_data', '1G', 'xfs', '/data')] }, l30: { pre: [...vg('vgdata'), ...fsLv('vgdata', 'lvdata', '1G', 'xfs'), 'lvcreate -s -L 200M -n backup_snap /dev/vgdata/lvdata'] },
  d1: { pre: vg('vdo_vg') }, d2: { pre: vdo('vdo_vg') }, d3: { pre: vdo('vdo_vg') }, d4: { pre: vdo('vdo_vg') }, d5: { pre: [...vdo('vdo_vg'), 'mkfs.xfs -K /dev/vdo_vg/vdo_lv', 'mkdir /vdo', 'mount /dev/vdo_vg/vdo_lv /vdo'] }, d6: { pre: ['pvcreate /dev/vdb /dev/vdc', 'vgcreate my_vg /dev/vdb /dev/vdc', 'lvcreate --type vdo -n vdo_lv -L 10G -V 50G my_vg'] },
  d8: { disks: SD, pre: strat() }, d9: { disks: SD, pre: strat(['stratis pool create testpool1 /dev/sdb /dev/sdc']) }, d10: { pre: strat(['stratis pool create testpool1 /dev/vdb']) }, d11: { pre: strat(['stratis pool create testpool1 /dev/vdb', 'stratis filesystem create testpool1 testfs']) },
  d14: { pre: vg('vdo_vg') }, d15: { pre: vdo('vdo_vg') }, d16: { pre: strat(['stratis pool create testpool1 /dev/vdb', 'stratis filesystem create testpool1 testfs']) }, d17: { pre: strat(['stratis pool create testpool1 /dev/vdb', 'stratis filesystem create testpool1 testfs', 'stratis filesystem create testpool1 logs']) }, d18: { pre: strat(['stratis pool create testpool1 /dev/vdb', 'stratis filesystem create testpool1 testfs']) }, d19: { pre: strat(['stratis pool create testpool1 /dev/vdb /dev/vdc']) } };
for (const t of TASKS) if (RUN[t.id]) Object.assign(t, { run: true, disks: RUN[t.id].disks || ['vd', 2], pre: RUN[t.id].pre || [] });
for (const l of LESSONS) if (['fs', 'lvm2', 'lvm3', 'lvm4', 'lvm5', 'vdo', 'strat', 'strat2', 'net', 'svc', 'text', 'time'].includes(l.id)) l.try = true;
}
// Other correct ways to do a drill, shown once it is done. Each one is checked by the tests to pass the drill.
{
const ALSO = {
  l6: ['vgcreate --physicalextentsize 8M my-vg /dev/sdb'], l7: ['lvcreate -l 10 -n my-lv my-vg', 'lvcreate --name my-lv --extents 10 my-vg'], l8: ['lvextend --resizefs -l +100%FREE myvg/mylv1', 'lvresize -r -l +100%FREE /dev/myvg/mylv1'], l9: ['xfs_growfs /dev/myvg/mylv1'],
  l12: ['lvresize -r -L 2G /dev/myvg/mylv1', 'lvreduce --resizefs -L 2G myvg/mylv1'], l13: ['lvcreate --snapshot --size 200M --name backup_snap vgdata/lvdata'], l14: ['mount -o nouuid,ro /dev/vgdata/backup_snap /backup', 'mount -o ro,nouuid /dev/mapper/vgdata-backup_snap /backup'], l15: ['pvmove /dev/sdb1'],
  l18: ['vgrename /dev/vg_general /dev/vg_specific'], l19: ['lvrename vg_specific lv_archives lv_chives', 'lvrename /dev/vg_specific/lv_archives lv_chives'], l21: ['lvcreate -L 2G -T vg_general1/ThinPool', 'lvcreate --type thin-pool -L 2G -n ThinPool vg_general1'], l22: ['lvcreate -V 100G -T vg_general1/ThinPool -n ThinLV'],
  d1: ['lvcreate --type vdo --name vdo_lv --extents 100%FREE --virtualsize 100G vdo_vg'], d2: ['mkfs.xfs -K /dev/mapper/vdo_vg-vdo_lv'], d3: ['mkfs -t ext4 -E nodiscard /dev/vdo_vg/vdo_lv'], d6: ['lvextend -L +10G /dev/my_vg/vpool0', 'lvresize -L +10G my_vg/vpool0'],
  d8: ['stratis pool create testpool1 /dev/sdc /dev/sdb'], d10: ['stratis fs create --size 2GiB testpool1 testfs', 'stratis filesystem create testpool1 testfs --size 2GiB'], d11: ['stratis fs snapshot testpool1 testfs testsnap'],
  l26: ['lvcreate -L 500M -n lv_data vg_lab', 'lvcreate --size 500M --name lv_data vg_lab'], l27: ['lvcreate -l 100%FREE -n lv_all vg_lab'], l28: ['mkfs -t xfs /dev/vg_lab/lv_data'], l29: ['lvextend --resizefs -L +1G /dev/vg_lab/lv_data', 'lvresize -r -L +1G vg_lab/lv_data'], l30: ['lvconvert --merge vgdata/backup_snap'],
  d14: ['lvcreate --type vdo -L 10G -V 50G -n vdo_lv vdo_vg'], d15: ['lvextend -L +50G /dev/vdo_vg/vdo_lv', 'lvresize -L +50G vdo_vg/vdo_lv'],
  tx1: ['grep --line-number ERROR app.log'], tx2: ['grep -i ERROR app.log', 'grep --ignore-case error app.log'], tx3: ['grep -A 1 ERROR app.log', 'grep --after-context=1 ERROR app.log'], tx4: ["grep -v -e '^#' -e '^$' app.conf", "grep -Ev '^#|^$' app.conf"], tx5: ['grep INFO app.log | wc -l'],
  tx6: ['grep -lr TODO /srv/www', 'grep -Rl TODO /srv/www'], tx7: ["grep -Eo '^[0-9.]+' access.log", "awk '{print $1}' access.log", "cut -d' ' -f1 access.log"], tx8: ['cut -f1,3 -d, staff.csv', `awk -F, '{print $1","$3}' staff.csv`], tx9: [`awk -F: '{print $1":"$7}' /etc/passwd`],
  tx10: ['sort -nr sizes.txt', 'sort -n -r sizes.txt'], tx11: ['sort names.txt | uniq'], tx12: ['sort names.txt | uniq -c | sort -nr'], tx13: ['sort -t , -k 3 -n staff.csv', 'sort -t, -k3n staff.csv'], tx14: ["tr '[:lower:]' '[:upper:]' < names.txt", 'cat names.txt | tr a-z A-Z'], tx15: ['cat access.log | wc -l'],
  tx16: ["sed '2,4!d' app.log", 'head -4 app.log | tail -3', "awk 'NR>=2 && NR<=4' app.log"], tx17: ["sed -i 's|old.lab.local|new.lab.local|g' app.conf"], tx18: ['sed -i.bak "s/^port = .*/port = 9090/" app.conf'], tx19: ["sed -i '/^#/ d' app.conf"],
  tx21: [`awk '{print $1 " " $NF}' access.log`], tx22: ["awk -F: '$3>=1000{print $1}' /etc/passwd"], tx23: ["awk -F, '{sum+=$3} END {print sum}' staff.csv"], tx24: ['tail -n +2 staff.csv | cut -d, -f2', "awk -F, 'NR>1{print $2}' staff.csv"], tx25: ["awk '$(NF-1)>=400' access.log"],
  tx26: ["awk '{print $1}' access.log | sort | uniq -c | sort -nr | head -n 2", "cut -d' ' -f1 access.log | sort | uniq -c | sort -rn | head -2"],
  f20: ['find /srv/www -iname "*.png"', 'find /srv/www -iname \\*.png'], f9: ['find /srv/www -mtime -1 -type f'], f10: ["find /srv/www -type f -name '*.tmp' -mtime +7 -exec rm {} \\;", "find /srv/www -type f -name '*.tmp' -mtime +7 -exec rm -f {} +"], f11: ['find /usr -perm -4000 -type f', 'find /usr -type f -perm -u+s'],
  f12: ['find /srv/www -empty -type f', 'find /srv/www -type f -size 0'], f13: ['find /srv/www -user sara -type f -exec cp {} /backup \\;'], f14: ['find /srv/www -type f -perm -002', 'find /srv/www -type f -perm -o+w'], f15: ['find /srv/www -not -user root -not -user sara'],
  f17: ['cp --archive /srv/www /backup'], f18: ['cp --preserve /srv/www/conf/site.conf /backup', 'cp --preserve=mode,ownership,timestamps /srv/www/conf/site.conf /backup'], f19: ['touch -t 202601010800 /srv/www/about.html'],
  a12: ['tar --exclude=docs/tmp -czf docs.tar.gz docs', 'tar -zcf docs.tar.gz --exclude docs/tmp docs'], a13: ['tar xzf /backup/docs.tar.gz docs/a.txt', 'tar -xf /backup/docs.tar.gz docs/a.txt'], a14: ['tar -xf /backup/docs.tar.gz -C /srv', 'tar -C /srv -xzf /backup/docs.tar.gz'], a15: ['zip -r docs.zip docs/'],
  a18: ['zcat old.log.gz | grep ERROR'], a19: ['gzip --keep big.log', 'gzip -c big.log > big.log.gz'], a20: ['zip -r app.zip app -x "app/node_modules/*"', "zip -r app.zip app -x '*/node_modules/*'"], a21: ["zip -r app.zip app -x '*/node_modules/*' -x '*/.git/*'"], a22: ['tar --exclude=node_modules --exclude=.git -czf app.tar.gz app'],
  a23: ["tar --exclude='*.log' -cJf app.tar.xz app"], a24: ['rsync -a --exclude node_modules app /backup'], a25: ['tar -xJf /backup/docs.tar.xz -C /srv'], a26: ['bzcat db.log.bz2 | grep ERROR'], a27: ['xz -dc mail.log.xz | tail -1', 'xzcat mail.log.xz | tail -n 1'], a28: ['tar -xzf /backup/docs.tar.gz --strip-components=1 -C /srv'],
  a29: ['tar -acf docs.tar.zst docs'], tx29: ['grep -rl TODO app --exclude-dir=node_modules'], f21: ["find app -name '*.js' -not -path 'app/node_modules/*'"], f25: ["find . -name '*.js' ! -path './node_modules/*'"], a30: ["zip -r project.zip ./app -x '*/node_modules/*' '*/.env'"],
  tx30: ['grep -nr "function myFunc" .'], tx31: ["grep -rnE 'function myFunc| myFunc =' ."], pf13: ['> /srv/app/debug.log', ': > /srv/app/debug.log', "echo -n '' > /srv/app/debug.log"] };
for (const t of TASKS) if (ALSO[t.id]) t.also = ALSO[t.id];
}
