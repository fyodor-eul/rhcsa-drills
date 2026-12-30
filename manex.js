// Man page examples: one for each option, then real world commands.
// MANEX[page] = { o: [[command, note], ...], r: [[command, note], ...], opts: 'options text that replaces the page\'s own' }
const MANEX = {};
const MX = (k, o, r, opts) => { MANEX[k] = { o, r, opts } };

// ---------------- Batch 1: storage ----------------
MX('blkid', [
  ['blkid', 'every filesystem with its UUID, label and type'],
  ['blkid /dev/sdb1', 'one device'],
  ['blkid -s UUID /dev/sdb1', 'only the UUID tag'],
  ['blkid -s UUID -o value /dev/sdb1', 'only the UUID itself, nothing around it'],
], [
  ['echo "UUID=$(blkid -s UUID -o value /dev/sdb1) /data xfs defaults 0 0" >> /etc/fstab', 'add an fstab line by UUID in one go'],
  ['blkid -s TYPE -o value /dev/sdc1', 'check what filesystem a partition has before mounting it'],
]);
MX('df', [
  ['df', 'free space on every filesystem, in 1K blocks'],
  ['df -h', 'readable units: G and M'],
  ['df -T', 'with the filesystem type'],
  ['df -i', 'inodes: full inodes stop new files even with free space'],
  ['df -h /srv', 'only the filesystem that holds /srv'],
], [
  ['df -hT /data', 'check a new mount: its size and that it is xfs'],
  ['df -h | sort -k5 -h | tail -5', 'the five fullest filesystems'],
  ['df -i /var', 'a disk says full but has space left: look at inodes'],
]);
MX('du', [
  ['du /var/log', 'the size of every directory under /var/log'],
  ['du -s /var/log', 'only the total'],
  ['du -sh /var/log', 'the total, in readable units'],
  ['du -xh /', 'stay on one filesystem, skipping other mounts'],
  ['du -h --max-depth=1 /var', 'one level deep: each directory in /var'],
  ['du -h -d 1 /var', 'the same, short form'],
], [
  ['du -xh --max-depth=1 / | sort -h', 'find what fills the root filesystem'],
  ['du -sh /home/* | sort -h | tail -3', 'the three biggest home directories'],
]);
MX('e2fsck', [
  ['e2fsck /dev/sdc2', 'check the filesystem, if it is marked as needing it'],
  ['e2fsck -f /dev/sdc2', 'check even if it looks clean'],
  ['e2fsck -y /dev/sdc2', 'fix everything without asking'],
], [
  ['umount /backup && e2fsck -f /dev/sdc2', 'unmount first: never check a mounted filesystem'],
  ['e2fsck -f /dev/vg_web/lv_old && resize2fs /dev/vg_web/lv_old 5G', 'the check resize2fs wants before shrinking'],
]);
MX('e2label', [
  ['e2label /dev/sdc2', 'show the label'],
  ['e2label /dev/sdc2 backup', 'set the label to backup'],
], [
  ['e2label /dev/sdc2 backup && echo "LABEL=backup /backup ext4 defaults 0 0" >> /etc/fstab', 'label it, then mount it by label at boot'],
]);
MX('fatlabel', [
  ['fatlabel /dev/sdc1', 'show the label'],
  ['fatlabel /dev/sdc1 USB', 'set the label to USB'],
], [
  ['fatlabel /dev/sdc1 EFI && blkid /dev/sdc1', 'set it, then check it'],
]);
MX('fdisk', [
  ['fdisk -l', 'list every disk and its partitions'],
  ['fdisk -l /dev/sdb', 'one disk'],
  ['fdisk /dev/sdb', 'start fdisk on a disk, then type the letters below'],
  ['g', 'new, empty GPT table'],
  ['n', 'new partition: number, first and last sector, such as +1G'],
  ['p', 'print the table'],
  ['d', 'delete a partition'],
  ['w', 'write the changes and exit'],
  ['q', 'exit without writing'],
], [
  ['fdisk /dev/sdb   then: g, n, Enter, Enter, +1G, w', 'a GPT disk with one 1 GiB partition'],
  ['udevadm settle && lsblk /dev/sdb', 'see the new partition'],
]);
MX('findmnt', [
  ['findmnt', 'everything mounted, as a tree'],
  ['findmnt /data', 'what is mounted on /data'],
  ['findmnt -t xfs', 'only xfs filesystems'],
  ['findmnt --verify', 'check /etc/fstab for mistakes, without mounting'],
], [
  ['findmnt --verify && mount -a', 'check fstab first, then mount what is new'],
  ['findmnt -t nfs,nfs4', 'all NFS mounts'],
]);
MX('fstab', [
  ['/dev/sdb1  /data  xfs  defaults  0 0', 'DEVICE as a path'],
  ['UUID=4e2c...  /data  xfs  defaults  0 0', 'DEVICE by UUID: survives disks being renamed'],
  ['LABEL=backup  /backup  ext4  defaults  0 0', 'DEVICE by label'],
  ['/dev/sdb5  none  swap  defaults  0 0', 'MOUNTPOINT none, TYPE swap'],
  ['/dev/vg_web/lv_web  /srv/web  xfs  defaults  0 0', 'TYPE xfs, OPTIONS defaults'],
  ['/dev/sdc1  /mnt/usb  vfat  defaults  0 0', 'TYPE vfat'],
  ['/dev/sdb1  /data  xfs  defaults  0 0', 'DUMP and PASS: 0 0'],
  ['server1:/home  /mnt/home  nfs  defaults,_netdev  0 0', '_netdev: wait for the network'],
  ['UUID=...  /data  xfs  defaults,x-systemd.requires=stratisd.service  0 0', 'x-systemd.requires: wait for stratisd'],
  ['/root/rhel.iso  /mnt/iso  iso9660  loop,ro  0 0', 'an ISO image, read only'],
], [
  ['echo "UUID=$(blkid -s UUID -o value /dev/sdb1) /data xfs defaults 0 0" >> /etc/fstab', 'add a line with the UUID filled in'],
  ['findmnt --verify', 'check the file before a reboot'],
  ['mount -a', 'mount everything new; an error here would also stop the boot'],
]);
MX('lsblk', [
  ['lsblk', 'disks, partitions and volumes, as a tree'],
  ['lsblk -f', 'with filesystem, label and UUID'],
  ['lsblk -d', 'only disks'],
  ['lsblk -o NAME,SIZE,TYPE,MOUNTPOINTS', 'choose the columns'],
  ['lsblk -p', 'full paths, such as /dev/sdb1'],
], [
  ['lsblk -d -o NAME,SIZE,ROTA,TRAN,MODEL', 'which disks are SSDs (ROTA 0) and how they connect'],
  ['lsblk -f /dev/sdb', 'is this disk empty before you use it?'],
]);
MX('lvchange', [
  ['lvchange --compression n vg_web/lv_vdo', 'turn VDO compression off'],
  ['lvchange --deduplication n vg_web/lv_vdo', 'turn VDO deduplication off'],
  ['lvchange -a n vg_web/lv_old', 'deactivate a volume'],
  ['lvchange -a y vg_web/lv_old', 'activate it again'],
], [
  ['umount /old && lvchange -a n vg_web/lv_old', 'take a volume offline'],
]);
MX('lvconvert', [
  ['lvconvert --merge /dev/vgdata/backup_snap', 'roll the volume back to the snapshot'],
  ['lvconvert --type raid1 -m 1 vgdata/lv_db', 'change the type: make it a mirror'],
], [
  ['umount /data && lvconvert --merge vgdata/snap1 && mount /data', 'undo changes since the snapshot'],
]);
MX('lvcreate', [
  ['lvcreate -L 2G -n lv_web vg_web', 'size 2 GiB, name lv_web'],
  ['lvcreate --size 2G --name lv_web vg_web', 'the same, long options'],
  ['lvcreate -l 50 -n lv_web vg_web', 'size in extents: 50 of them'],
  ['lvcreate -l 100%FREE -n lv_web vg_web', 'all the free space in the group'],
  ['lvcreate -s -L 1G -n snap /dev/vg_web/lv_web', 'a snapshot of lv_web'],
  ['lvcreate --type thin-pool -L 5G -n pool vg_web', 'a thin pool'],
  ['lvcreate --thinpool pool -V 10G -n thin1 vg_web', 'use that pool for a thin volume'],
  ['lvcreate -T -V 10G -n thin2 vg_web/pool', 'a thin volume, short form'],
  ['lvcreate -V 10G --thin -n thin3 vg_web/pool', 'the same, with --thin'],
  ['lvcreate --type vdo -L 5G -V 50G -n lv_vdo vg_web', 'a VDO volume: 5 GiB real, 50 GiB virtual'],
], [
  ['vgs vg_web && lvcreate -l 100%FREE -n lv_web vg_web && mkfs.xfs /dev/vg_web/lv_web', 'check the free space, make the volume, format it'],
  ['lvcreate -l 20 -n lv_db vg_db', 'the exam style: exactly 20 extents'],
]);
MX('lvextend', [
  ['lvextend -L 5G /dev/vg_web/lv_web', 'set the total size to 5 GiB'],
  ['lvextend -L +1G /dev/vg_web/lv_web', 'add 1 GiB'],
  ['lvextend --size +1G /dev/vg_web/lv_web', 'the same, long option'],
  ['lvextend -l +100%FREE /dev/vg_web/lv_web', 'add all the free extents'],
  ['lvextend --extents +20 /dev/vg_web/lv_web', 'add 20 extents'],
  ['lvextend -r -L +1G /dev/vg_web/lv_web', 'grow the filesystem too'],
  ['lvextend --resizefs -L +1G /dev/vg_web/lv_web', 'the same, long option'],
], [
  ['lvextend -r -l +100%FREE /dev/vg_web/lv_web && df -h /srv/web', 'use all free space and check'],
  ['vgextend vg_web /dev/sdd1 && lvextend -r -L +10G /dev/vg_web/lv_web', 'add a disk, then grow'],
]);
MX('lvreduce', [
  ['lvreduce -L 4G /dev/vg_web/lv_old', 'set the total size to 4 GiB'],
  ['lvreduce -L -1G /dev/vg_web/lv_old', 'take away 1 GiB'],
  ['lvreduce -r -L -1G /dev/vg_web/lv_old', 'shrink the ext4 filesystem first, safely'],
  ['lvreduce --resizefs -L 4G /dev/vg_web/lv_old', 'the same, long option'],
], [
  ['umount /old && lvreduce -r -L 4G /dev/vg_web/lv_old && mount /old', 'shrink ext4 safely. XFS can\'t shrink'],
]);
MX('lvremove', [
  ['lvremove vg_web/lv_old', 'remove a volume; it asks first'],
  ['lvremove -y vg_web/lv_old', 'don\'t ask'],
], [
  ['umount /old && lvremove -y vg_web/lv_old', 'unmount, then remove. Also take it out of /etc/fstab'],
]);
MX('lvrename', [
  ['lvrename vg_web lv_web lv_www', 'group, old name, new name'],
  ['lvrename vg_web/lv_web lv_www', 'the same, as one path'],
], [
  ['lvrename vg_web lv_web lv_www && sed -i "s#lv_web#lv_www#" /etc/fstab', 'rename it, and fix fstab'],
]);
MX('lvs', [
  ['lvs', 'every logical volume'],
  ['lvdisplay vg_web/lv_web', 'details of one'],
  ['lvs -o lv_name,lv_size', 'choose the columns'],
  ['lvs -o +devices', 'add a column: which disks it is on'],
  ['lvs -o help', 'list all columns'],
], [
  ['lvs -o +devices vg_web', 'which disks hold each volume, before removing a disk'],
  ['lvs -o lv_name,data_percent vg_web', 'how full snapshots and thin volumes are'],
]);
MX('mdadm', [
  ['mdadm --create /dev/md0 --level=1 --raid-devices=2 /dev/sdb /dev/sdc', 'build a mirror'],
  ['mdadm -C /dev/md0 -l 5 -n 3 -x 1 /dev/sdb /dev/sdc /dev/sdd /dev/sde', 'RAID 5 with a hot spare'],
  ['mdadm --create /dev/md0 --level=5 --raid-devices=3 --spare-devices=1 /dev/sd[b-e]', 'the same, long options'],
  ['mdadm --detail /dev/md0', 'state, size and every disk'],
  ['mdadm --detail --scan', 'one ARRAY line per array'],
  ['mdadm /dev/md0 --fail /dev/sdc', 'mark a disk as failed'],
  ['mdadm /dev/md0 --remove /dev/sdc', 'take it out'],
  ['mdadm /dev/md0 --add /dev/sdf', 'add a new disk: it rebuilds'],
  ['mdadm --stop /dev/md0', 'stop an array that is not mounted'],
  ['mdadm --assemble --scan', 'start the arrays again'],
  ['mdadm --examine /dev/sdb', 'the RAID superblock on one disk'],
  ['mdadm --zero-superblock /dev/sdc', 'wipe it from a disk that left the array'],
], [
  ['mdadm --detail --scan >> /etc/mdadm.conf', 'save the array so it comes back with the same name'],
  ['mdadm /dev/md0 --fail /dev/sdc --remove /dev/sdc && mdadm /dev/md0 --add /dev/sdf', 'replace a failing disk'],
  ['cat /proc/mdstat', 'watch the rebuild'],
]);
MX('mkfs', [
  ['mkfs -t xfs /dev/sdc1', 'TYPE xfs'],
  ['mkfs.xfs /dev/sdc1', 'the same, short form'],
  ['mkfs.ext4 /dev/sdc2', 'an ext4 filesystem'],
  ['mkfs.xfs -L web /dev/sdc1', 'with a label'],
], [
  ['mkfs.xfs -f -L data /dev/vg_web/lv_web', 'format a volume that had something else on it'],
]);
MX('mkfs.ext4', [
  ['mkfs.ext4 /dev/sdc2', 'format it'],
  ['mkfs.ext4 -L backup /dev/sdc2', 'with a label'],
  ['mkfs.ext4 -E nodiscard /dev/sdc2', 'don\'t discard blocks first: faster on big disks'],
], [
  ['mkfs.ext4 -L backup /dev/sdc2 && mkdir -p /backup && echo "LABEL=backup /backup ext4 defaults 0 0" >> /etc/fstab', 'format, then mount it by label at boot'],
]);
MX('mkfs.vfat', [
  ['mkfs.vfat /dev/sdc1', 'format it as FAT'],
  ['mkfs.vfat -F 32 /dev/sdc1', 'FAT32'],
  ['mkfs.vfat -n USB /dev/sdc1', 'with a label'],
], [
  ['mkfs.vfat -F 32 -n EFI /dev/sdc1', 'an EFI boot partition'],
]);
MX('mkfs.xfs', [
  ['mkfs.xfs /dev/sdc1', 'format it'],
  ['mkfs.xfs -L web /dev/sdc1', 'with a label'],
  ['mkfs.xfs -f /dev/sdc1', 'overwrite what is already there'],
  ['mkfs.xfs -K /dev/sdc1', 'don\'t discard blocks first'],
], [
  ['mkfs.xfs /dev/vg_web/lv_web && mkdir -p /srv/web && mount /dev/vg_web/lv_web /srv/web', 'format a volume and mount it'],
]);
MX('mkswap', [
  ['mkswap /dev/sdc3', 'make it a swap area'],
  ['mkswap -L swap2 /dev/sdc3', 'with a label'],
  ['dd if=/dev/zero of=/swapfile bs=1M count=512 && chmod 600 /swapfile && mkswap /swapfile', 'a swap file'],
], [
  ['mkswap /dev/sdb1 && swapon /dev/sdb1 && echo "UUID=$(blkid -s UUID -o value /dev/sdb1) none swap defaults 0 0" >> /etc/fstab', 'a swap partition, on now and at boot'],
]);
MX('swapon', [
  ['swapon /dev/sdb1', 'turn one on'],
  ['swapon -a', 'every swap line in fstab'],
  ['swapon --show', 'what is in use'],
  ['swapon -p 10 /swapfile', 'with priority 10: used before lower ones'],
], [
  ['swapoff /dev/sdb1 && swapon -a && swapon --show', 'test the fstab line without a reboot'],
], `DEVICE :: a swap partition, volume or file
-a :: turn on all swap in fstab
--show :: list active swap
-p N :: priority. Higher is used first`);
MX('swapoff', [
  ['swapoff /swapfile', 'turn one off'],
  ['swapoff -a', 'turn off all swap'],
], [
  ['swapoff /swapfile && rm /swapfile', 'remove a swap file. Take it out of fstab too'],
]);
MX('mount', [
  ['mount /dev/sdb1 /data', 'mount a device on a directory'],
  ['mount -a', 'mount everything in /etc/fstab not yet mounted'],
  ['mount --all', 'the same, long option'],
  ['mount -t ext4 /dev/sdc2 /backup', 'say the type'],
  ['mount -o ro /dev/sdc2 /backup', 'read only'],
  ['mount -o remount,rw /', 'change options while mounted'],
  ['mount -o loop /root/rhel.iso /mnt/iso', 'an image file'],
  ['mount -o nouuid /dev/vg/snap /mnt/snap', 'an XFS snapshot with the same UUID'],
  ['mount server1:/home /mnt/home', 'an NFS share'],
], [
  ['mount -a && findmnt /data', 'after editing fstab: mount and check'],
  ['mount -o remount,rw /sysroot', 'in rd.break: make the real root writable'],
]);
MX('umount', [
  ['umount /mnt', 'by directory'],
  ['umount /dev/sdb1', 'by device'],
  ['umount -l /mnt', 'lazy: detach now, finish when no longer busy'],
], [
  ['fuser -vm /data', 'target is busy? find who is using it first'],
  ['cd / && umount /data', 'your own shell inside it also keeps it busy'],
]);
MX('parted', [
  ['parted /dev/sdb print', 'show the table'],
  ['parted -s /dev/sdb mklabel gpt', 'a new, empty GPT table, without asking'],
  ['parted /dev/sdb mkpart data xfs 1MiB 1GiB', 'a partition from 1 MiB to 1 GiB'],
  ['parted /dev/sdb rm 2', 'delete partition 2'],
  ['parted /dev/sdb set 1 lvm on', 'mark partition 1 for LVM'],
], [
  ['parted -s /dev/sdb mklabel gpt mkpart data xfs 1MiB 100%', 'one partition over the whole disk'],
  ['parted -s /dev/sdb mkpart swap1 linux-swap 1GiB 1537MiB', 'a 512 MiB partition for swap'],
]);
MX('pvcreate', [
  ['pvcreate /dev/sdc1', 'make it a physical volume'],
  ['pvcreate /dev/sdc /dev/sdd', 'several at once'],
  ['pvcreate -f /dev/sdc1', 'force, over an old signature'],
], [
  ['pvcreate /dev/sdc1 && vgcreate vg_web /dev/sdc1', 'the start of every LVM setup'],
]);
MX('pvmove', [
  ['pvmove /dev/sdd1', 'move everything off sdd1, to free space anywhere in the group'],
  ['pvmove /dev/sdd1 /dev/sde1', 'to one disk'],
  ['pvmove -n lv_web /dev/sdd1', 'only lv_web'],
], [
  ['pvmove /dev/sdd1 && vgreduce vg_web /dev/sdd1 && pvremove /dev/sdd1', 'take a disk out of LVM while it is in use'],
]);
MX('pvremove', [
  ['pvremove /dev/sdd1', 'remove the LVM label'],
], [
  ['vgreduce vg_web /dev/sdd1 && pvremove /dev/sdd1', 'out of the group first, then the label'],
]);
MX('pvs', [
  ['pvs', 'one line per physical volume'],
  ['pvdisplay /dev/sdc1', 'details of one'],
], [
  ['pvs -o +pv_used', 'how much of each disk is used'],
]);
MX('resize2fs', [
  ['resize2fs /dev/vg_web/lv_web', 'fill the device, after growing it'],
  ['resize2fs /dev/vg_web/lv_old 5G', 'set the size'],
  ['umount /old && e2fsck -f /dev/vg_web/lv_old && resize2fs /dev/vg_web/lv_old 5G', 'shrinking: unmount and check first'],
], [
  ['lvextend -L +1G /dev/vg_web/lv_web && resize2fs /dev/vg_web/lv_web', 'grow an ext4 volume by hand. lvextend -r does both'],
]);
MX('stratis', [
  ['stratis pool create web /dev/sdb', 'make a pool'],
  ['stratis pool create web /dev/sdb /dev/sdc', 'from several disks'],
  ['stratis pool add-data web /dev/sdd', 'add a disk'],
  ['stratis pool list', 'list the pools'],
  ['stratis pool destroy web', 'destroy a pool; its filesystems must be gone'],
  ['stratis blockdev list', 'the disks in use'],
  ['stratis blockdev list web', 'the disks of one pool'],
  ['stratis filesystem create web data', 'make a filesystem, always XFS'],
  ['stratis filesystem create --size 5GiB web data', 'with a size'],
  ['stratis filesystem list web', 'filesystems and their UUID'],
  ['stratis filesystem snapshot web data data-snap', 'a snapshot'],
  ['stratis filesystem destroy web data-snap', 'destroy a filesystem'],
  ['mount /dev/stratis/web/data /data', 'the device path'],
  ['UUID=... /data xfs defaults,x-systemd.requires=stratisd.service 0 0', 'the fstab option'],
], [
  ['dnf install -y stratisd stratis-cli && systemctl enable --now stratisd', 'install and start it'],
  ['stratis pool create web /dev/sdb && stratis filesystem create web data && mkdir /data', 'pool, filesystem, mount point'],
  ['echo "UUID=$(blkid -s UUID -o value /dev/stratis/web/data) /data xfs defaults,x-systemd.requires=stratisd.service 0 0" >> /etc/fstab', 'mount it at boot'],
], `pool create POOL DISK... :: make a pool
pool add-data POOL DISK :: add a disk
pool list :: list the pools
pool destroy POOL :: destroy a pool
blockdev list [POOL] :: the disks in use, or of one pool
filesystem create [--size SIZE] POOL FS :: make a filesystem, always XFS
filesystem list POOL :: filesystems and their UUID
filesystem snapshot POOL FS SNAP :: snapshot
filesystem destroy POOL FS :: destroy
/dev/stratis/POOL/FS :: device path
fstab option :: x-systemd.requires=stratisd.service`);
MX('vdostats', [
  ['vdostats', 'every VDO volume'],
  ['vdostats --human-readable', 'readable units'],
], [
  ['vdostats --human-readable && lvs vg_web', 'real space used, next to the virtual size'],
]);
MX('vgcreate', [
  ['vgcreate vg_web /dev/sdc1', 'a group from one disk'],
  ['vgcreate vg_web /dev/sdc1 /dev/sdd1', 'from two'],
  ['vgcreate -s 16M vg_web /dev/sdc1', 'extents of 16 MiB'],
  ['vgcreate --physicalextentsize 16M vg_web /dev/sdc1', 'the same, long option'],
], [
  ['vgcreate -s 16M vg_db /dev/sdc1 && lvcreate -l 20 -n lv_db vg_db', 'the exam style: 20 extents of 16 MiB'],
]);
MX('vgdisplay', [
  ['vgs', 'one line per group'],
  ['vgdisplay', 'every group, detailed'],
  ['vgdisplay vg_web', 'one, with extent size and free extents'],
], [
  ['vgdisplay vg_web | grep -E "PE Size|Free"', 'extent size and free extents only'],
]);
MX('vgextend', [
  ['vgextend vg_web /dev/sdd1', 'add a disk'],
  ['vgextend vg_web /dev/sdd1 /dev/sde1', 'add two'],
], [
  ['vgextend vg_web /dev/sdd1 && lvextend -r -l +100%FREE /dev/vg_web/lv_web', 'more space for a full volume'],
]);
MX('vgreduce', [
  ['vgreduce vg_web /dev/sdd1', 'take an empty disk out'],
], [
  ['pvmove /dev/sdd1 && vgreduce vg_web /dev/sdd1', 'empty it first'],
]);
MX('vgremove', [
  ['vgremove vg_old', 'remove a group; it asks first'],
  ['vgremove -y vg_old', 'don\'t ask'],
], [
  ['lvremove -y vg_old && vgremove vg_old && pvremove /dev/sdd1', 'remove the whole LVM setup, top to bottom'],
]);
MX('vgrename', [
  ['vgrename vg_web vg_www', 'old name, new name'],
], [
  ['vgrename vg_web vg_www && sed -i "s#/vg_web/#/vg_www/#" /etc/fstab', 'rename it, and fix fstab'],
]);
MX('vgs', [
  ['vgs', 'one line per group'],
  ['vgdisplay vg_web', 'details, with extent size and free extents'],
], [
  ['vgs -o vg_name,vg_free', 'free space only'],
]);
MX('wipefs', [
  ['wipefs /dev/sdd', 'only list the signatures'],
  ['wipefs -a /dev/sdd', 'erase all of them'],
  ['wipefs --all /dev/sdd', 'the same, long option'],
  ['wipefs -a -f /dev/sdd', 'force'],
], [
  ['wipefs -a /dev/sdd && lsblk -f /dev/sdd', 'clean an old disk before reusing it'],
]);
MX('xfs_admin', [
  ['xfs_admin -l /dev/sdc3', 'show the label'],
  ['xfs_admin -u /dev/sdc3', 'show the UUID'],
  ['xfs_admin -L web /dev/sdc3', 'set the label. It must be unmounted'],
], [
  ['umount /web && xfs_admin -L web /dev/sdc3 && mount LABEL=web /web', 'label it, then mount it by label'],
]);
MX('xfs_growfs', [
  ['xfs_growfs /srv', 'grow the XFS filesystem mounted on /srv'],
], [
  ['lvextend -L +2G /dev/vg_web/lv_web && xfs_growfs /srv/web', 'grow by hand. lvextend -r does both'],
]);
MX('fallocate', [
  ['fallocate -l 512M /swapfile', 'a 512 MiB file'],
  ['fallocate -l 2G /var/tmp/big', 'a 2 GiB file'],
], [
  ['fallocate -l 1G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile', 'a swap file, quickly'],
]);
MX('dd', [
  ['dd if=/dev/zero of=/swapfile bs=1M count=512', 'read zeros, write them to a file'],
  ['dd if=/dev/zero of=/tmp/test bs=1M count=100', 'block size 1M, 100 blocks: 100 MiB'],
  ['dd if=/dev/zero of=/tmp/test bs=4K count=512', 'count blocks of 4K: 2 MiB'],
], [
  ['dd if=/dev/zero of=/swapfile bs=1M count=512 && chmod 600 /swapfile', 'the start of a swap file'],
]);
