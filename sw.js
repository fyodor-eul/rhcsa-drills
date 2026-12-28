// Change V whenever any file changes, so phones fetch the new version.
const V = 'rhcsa-71';
const FILES = ['./', 'core.js', 'notes.js', 'guide.js', 'incidents.js', 'labs.js', 'lessons.js', 'sim.js', 'cmds.js', 'disks.js', 'svc.js', 'text.js', 'perf.js', 'storage3.js','ssh2.js','lsof2.js', 'simlabs.js', 'labs2.js', 'drills2.js', 'storage2.js','sshlearn.js','lsoflearn.js','story.js','hwlearn.js','feeddata.js','raid.js','games.js','diagrams.js','learndg.js', 'hw.js', 'vim.js', 'term.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'font-400.woff2', 'font-500.woff2', 'font-700.woff2'];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))) });
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('rhcsa-') && x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => { if (e.request.method === 'GET') e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))) });
