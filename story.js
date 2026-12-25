// The people behind the tickets. Each one answers when their ticket is closed.
const CAST = { Priya: 'Marketing', Sam: 'night shift', Jo: 'Support', Mei: 'developer', Omar: 'admin, until he leaves', Ravi: 'shop developer', Lena: 'storage team', Kim: 'security team', Dan: 'operations' };
const REPLIES = {
  i1: ['Priya', 'The site is back, thank you! We will ask you before we move files again.'],
  i2: ['Sam', 'db02 is up and the monitoring is green. I will look at fstab before the next reboot, promise.'],
  i3: ['Jo', 'Uploads work again, and nobody noticed anything. That is how I like it.'],
  i4: ['Mei', 'It works! I had no idea the folder modes mattered that much.'],
  i5: ['Priya', 'The project team says everyone can open the new site now. The firewall is on their checklist.'],
  i6: ['Omar', 'Thanks. I changed the port, but I forgot that SELinux keeps its own list of ports.'],
  i7: ['Jo', 'People can save again, and nobody had to log out. The VM team says thanks too.'],
  i8: ['Ravi', 'The new servers mount the share now. One wrong network in exports, and a whole morning gone.'],
  i9: ['Omar', 'The report arrived at 02:00. Finance stopped calling me. I owe you a coffee.'],
  i10: ['Ravi', 'shopdb stays up now. Next time I will read what the container prints before it stops.'],
  i11: ['Kim', 'Omar\'s access is closed, keys and jobs too. Thank you for being thorough. His report now runs under the team account.'],
  i12: ['Dan', 'batch01 is fast again, and the import finished on time. The test of his colleague will not come back.'],
  i13: ['Ravi', 'The shop talks to its database again. An SELinux boolean. I will remember that one.'],
  i14: ['Jo', 'Logins on app03 work again. We will watch the clocks on the other servers too.'],
  i15: ['Dan', 'db01 is clean, and the database never stopped. The old disk goes back to the vendor.'],
  i16: ['Dan', 'The logs survive a reboot now. If it happens again, we will know why.'],
  i17: ['Mei', 'I am in! The folder modes again... I wrote it on a sticky note this time.'],
  i18: ['Kim', 'The new scan shows keys only on web05. We are checking our other cloud images for the same drop-in.'],
  i19: ['Ravi', 'The new shop is live. The old one was my test from last week. Sorry about that.'],
  i20: ['Lena', 'The disk is swapped. That tail was mine. I will close my sessions before I go home.'] };
