// The practice server learns nginx, the RHEL way: dnf install nginx, /etc/nginx/nginx.conf and conf.d,
// nginx -t and -s reload, server and location blocks, proxy_pass, upstream, logs, SELinux.
// Small backend apps answer on their ports, so proxies and load balancing can be tested with curl.
(() => {
const P = Sim.prototype, VER = '1.20.1';
const NCONF = `# For more information on configuration, see:
#   * Official English Documentation: http://nginx.org/en/docs/
#   * Official Russian Documentation: http://nginx.org/ru/docs/

user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log;
pid /run/nginx.pid;

# Load dynamic modules. See /usr/share/doc/nginx/README.dynamic.
include /usr/share/nginx/modules/*.conf;

events {
    worker_connections 1024;
}

http {
    log_format  main  '$remote_addr - $remote_user [$time_local] "$request" '
                      '$status $body_bytes_sent "$http_referer" '
                      '"$http_user_agent" "$http_x_forwarded_for"';

    access_log  /var/log/nginx/access.log  main;

    sendfile            on;
    tcp_nopush          on;
    keepalive_timeout   65;
    types_hash_max_size 4096;

    include             /etc/nginx/mime.types;
    default_type        application/octet-stream;

    # Load modular configuration files from the /etc/nginx/conf.d directory.
    # See http://nginx.org/en/docs/ngx_core_module.html#include
    # for more information.
    include /etc/nginx/conf.d/*.conf;

    server {
        listen       80;
        listen       [::]:80;
        server_name  _;
        root         /usr/share/nginx/html;

        # Load configuration files for the default server block.
        include /etc/nginx/default.d/*.conf;

        error_page 404 /404.html;
        location = /404.html {
        }

        error_page 500 502 503 504 /50x.html;
        location = /50x.html {
        }
    }
}
`;
const WELCOME = '<!DOCTYPE html>\n<html>\n<head><title>Test Page for the HTTP Server on Red Hat Enterprise Linux</title></head>\n<body>\n<h1>Welcome to <strong>nginx</strong> on Red Hat Enterprise Linux!</h1>\n<p>This page is used to test the proper operation of the nginx HTTP server after it has been installed.</p>\n</body>\n</html>\n';
const MIME = 'types {\n    text/html                                        html htm shtml;\n    text/css                                         css;\n    application/javascript                           js;\n    application/json                                 json;\n    image/png                                        png;\n    image/jpeg                                       jpeg jpg;\n    text/plain                                       txt;\n}\n';
Object.assign(PKG, { nginx: { v: '1.20.1-16.el9_4.1', r: 'AppStream', d: ['nginx-core', 'nginx-filesystem'], s: ['nginx'], f: { '/etc/nginx/nginx.conf': NCONF, '/etc/nginx/mime.types': MIME, '/etc/nginx/conf.d': null, '/etc/nginx/default.d': null, '/usr/share/nginx/html/index.html': WELCOME, '/usr/share/nginx/html/404.html': '<h1>404 Not Found</h1>\n', '/usr/share/nginx/html/50x.html': '<h1>Sorry, the page you are looking for is currently unavailable.</h1>\n', '/usr/share/nginx/modules': null, '/var/log/nginx': null, '/usr/sbin/nginx': { m: 0o755 } }, x: 'A high performance web server and reverse proxy server' }, 'nginx-core': { v: '1.20.1-16.el9_4.1', r: 'AppStream', x: 'nginx minimal core' }, 'nginx-filesystem': { v: '1.20.1-16.el9_4.1', r: 'AppStream', x: 'The basic directory layout for the Nginx server' } });
UNIT.nginx = 'The nginx HTTP and reverse proxy server';
if (typeof LABELS !== 'undefined') LABELS.unshift([/^\/usr\/share\/nginx(\/|$)/, 'httpd_sys_content_t'], [/^\/var\/log\/nginx(\/|$)/, 'httpd_log_t'], [/^\/etc\/nginx(\/|$)/, 'httpd_config_t']);

// ---- the config file: tokens, then a tree of directives, with file:line for every error
const lex = (t, file) => { const T = []; let i = 0, line = 1; while (i < t.length) { const c = t[i]; if (c === '\n') { line++; i++; continue } if (/\s/.test(c)) { i++; continue } if (c === '#') { while (i < t.length && t[i] !== '\n') i++; continue } if ('{};'.includes(c)) { T.push({ t: c, line, file, p: 1 }); i++; continue } if (c === '"' || c === "'") { let j = i + 1, v = ''; while (j < t.length && t[j] !== c) { if (t[j] === '\\' && j + 1 < t.length) { v += t[j + 1]; j += 2; continue } if (t[j] === '\n') line++; v += t[j++] } T.push({ t: v, line, file, q: 1 }); i = j + 1; continue } let v = ''; while (i < t.length && !/[\s{};#]/.test(t[i])) v += t[i++]; T.push({ t: v, line, file }) } return T };
const E = (m, x) => ({ err: `${m} in ${x.file}:${x.line}` });
// name: [contexts, min args, max args, block]
const D = {
  user: ['main', 1, 2], worker_processes: ['main', 1, 1], error_log: ['main http server location', 1, 2], pid: ['main', 1, 1], include: ['any', 1, 1], events: ['main', 0, 0, 1], http: ['main', 0, 0, 1], load_module: ['main', 1, 1], worker_rlimit_nofile: ['main', 1, 1], pcre_jit: ['main', 1, 1],
  worker_connections: ['events', 1, 1], use: ['events', 1, 1], multi_accept: ['events', 1, 1],
  log_format: ['http', 2, 99], access_log: ['http server location', 1, 3], sendfile: ['http server location', 1, 1], tcp_nopush: ['http server location', 1, 1], tcp_nodelay: ['http server location', 1, 1], keepalive_timeout: ['http server location', 1, 2], types_hash_max_size: ['http server location', 1, 1], default_type: ['http server location', 1, 1], types: ['http server location', 0, 0, 1], server_tokens: ['http server location', 1, 1], client_max_body_size: ['http server location', 1, 1], server_names_hash_bucket_size: ['http', 1, 1],
  server: ['http', 0, 0, 1], upstream: ['http', 1, 1, 1], listen: ['server', 1, 12], server_name: ['server', 1, 99], root: ['http server location', 1, 1], alias: ['location', 1, 1], index: ['http server location', 1, 99], location: ['server location', 1, 2, 1], try_files: ['server location', 2, 99], return: ['server location', 1, 2], rewrite: ['server location', 2, 3], error_page: ['http server location', 2, 99], add_header: ['http server location', 2, 3], autoindex: ['http server location', 1, 1], expires: ['http server location', 1, 2], charset: ['http server location', 1, 1],
  proxy_pass: ['location', 1, 1], proxy_set_header: ['http server location', 2, 2], proxy_http_version: ['http server location', 1, 1], proxy_read_timeout: ['http server location', 1, 1], proxy_connect_timeout: ['http server location', 1, 1], proxy_send_timeout: ['http server location', 1, 1], proxy_buffering: ['http server location', 1, 1], proxy_redirect: ['http server location', 1, 2], proxy_next_upstream: ['http server location', 1, 9], proxy_hide_header: ['http server location', 1, 1],
  least_conn: ['upstream', 0, 0], ip_hash: ['upstream', 0, 0], hash: ['upstream', 1, 2], keepalive: ['upstream', 1, 1],
  allow: ['http server location', 1, 1], deny: ['http server location', 1, 1], limit_req_zone: ['http', 3, 4], limit_req: ['http server location', 1, 3], limit_conn_zone: ['http', 2, 2], limit_conn: ['http server location', 2, 2], stub_status: ['server location', 0, 1],
  gzip: ['http server location', 1, 1], gzip_types: ['http server location', 1, 99], gzip_min_length: ['http server location', 1, 1], gzip_comp_level: ['http server location', 1, 1], gzip_vary: ['http server location', 1, 1], gzip_proxied: ['http server location', 1, 9],
  ssl_certificate: ['http server', 1, 1], ssl_certificate_key: ['http server', 1, 1], ssl_protocols: ['http server', 1, 9], ssl_ciphers: ['http server', 1, 1], ssl_prefer_server_ciphers: ['http server', 1, 1], ssl_session_cache: ['http server', 1, 2], ssl_session_timeout: ['http server', 1, 1],
  proxy_cache_path: ['http', 2, 9], proxy_cache: ['http server location', 1, 1], proxy_cache_valid: ['http server location', 1, 9], proxy_cache_key: ['http server location', 1, 1], proxy_cache_use_stale: ['http server location', 1, 9]
};
function parse(S, file, depth = 0) {
  const txt = S.read(file); if (txt === null) return { err: `open() "${file}" failed (2: No such file or directory)` };
  const T = lex(txt, file); let i = 0;
  const block = (ctx, open) => { const out = []; for (;;) { const x = T[i]; if (!x) return open ? { err: `unexpected end of file, expecting "}" in ${file}:${(T.at(-1) || { line: 1 }).line}` } : { list: out }; if (x.p && x.t === '}') { if (!open) return E('unexpected "}"', x); i++; return { list: out } } if (x.p) return E(`unexpected "${x.t}"`, x); const name = x.t, args = []; i++; let end = null; while (T[i] && !(T[i].p)) args.push(T[i++].t); end = T[i]; if (!end) return { err: `unexpected end of file, expecting ";" or "}" in ${file}:${(T.at(-1) || x).line}` };
      const d = ctx === 'upstream' && name === 'server' ? ['upstream', 1, 9] : D[name]; if (!d) return E(`unknown directive "${name}"`, x);
      if (d[0] !== 'any' && !d[0].split(' ').includes(ctx === 'if' ? 'location' : ctx)) return E(`"${name}" directive is not allowed here`, x);
      const isBlock = !!d[3]; if (isBlock && end.t !== '{') return E(end.t === ';' ? `directive "${name}" has no opening "{"` : `unexpected "${end.t}"`, end); if (!isBlock && end.t === '{') return E(`directive "${name}" has no opening "{"`, end); if (!isBlock && end.t === '}') return E('unexpected "}"', end);
      if (args.length < d[1] || args.length > d[2]) return E(`invalid number of arguments in "${name}" directive`, x);
      i++; const node = { name, args, file, line: x.line };
      if (isBlock) { const r = block(name === 'location' ? 'location' : name, true); if (r.err) return r; node.block = r.list } else if (name === 'include') { if (depth > 8) return E('include nested too deep', x); const p = args[0][0] === '/' ? args[0] : '/etc/nginx/' + args[0], m = p.match(/^(.*)\/([^/]*\*[^/]*)$/); const files = m ? S.kids(m[1]).filter(f => new RegExp('^' + m[2].replace(/[.+^$()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(f)).sort().map(f => m[1] + '/' + f).filter(f => S.look(f).node?.k === 'f') : [p];
        for (const f of files) { if (!m && !S.look(f).node) return E(`open() "${f}" failed (2: No such file or directory)`, x); const sub = parseInc(S, f, ctx, depth + 1); if (sub.err) return sub; out.push(...sub.list) } continue }
      out.push(node) } };
  const r = block('main', false); return r;
}
// An included file is parsed in the context of its include line.
function parseInc(S, file, ctx, depth) {
  const txt = S.read(file); if (txt === null) return { err: `open() "${file}" failed (2: No such file or directory)` };
  if (file === '/etc/nginx/mime.types') return { list: [] };
  const wrap = `${ctx === 'main' ? '' : ''}`; const S2 = Object.create(S); S2.read = p => p === '\0inc' ? txt : S.read(p);
  // Reuse parse() by treating the included text as its own file with a given context.
  const T = lex(txt, file); let i = 0; const block = (c, open) => { const out = []; for (;;) { const x = T[i]; if (!x) return open ? { err: `unexpected end of file, expecting "}" in ${file}:${(T.at(-1) || { line: 1 }).line}` } : { list: out }; if (x.p && x.t === '}') { if (!open) return E('unexpected "}"', x); i++; return { list: out } } if (x.p) return E(`unexpected "${x.t}"`, x); const name = x.t, args = []; i++; while (T[i] && !T[i].p) args.push(T[i++].t); const end = T[i]; if (!end) return { err: `unexpected end of file, expecting ";" or "}" in ${file}:${(T.at(-1) || x).line}` };
      const d = c === 'upstream' && name === 'server' ? ['upstream', 1, 9] : D[name]; if (!d) return E(`unknown directive "${name}"`, x); if (d[0] !== 'any' && !d[0].split(' ').includes(c)) return E(`"${name}" directive is not allowed here`, x);
      const isBlock = !!d[3]; if (isBlock && end.t !== '{') return E(end.t === ';' ? `directive "${name}" has no opening "{"` : `unexpected "${end.t}"`, end); if (!isBlock && end.t === '{') return E(`directive "${name}" has no opening "{"`, end); if (!isBlock && end.t === '}') return E('unexpected "}"', end);
      if (args.length < d[1] || args.length > d[2]) return E(`invalid number of arguments in "${name}" directive`, x); i++; const node = { name, args, file, line: x.line };
      if (isBlock) { const r = block(name, true); if (r.err) return r; node.block = r.list } else if (name === 'include') { const p = args[0][0] === '/' ? args[0] : '/etc/nginx/' + args[0]; if (!S.look(p).node && !/\*/.test(p)) return E(`open() "${p}" failed (2: No such file or directory)`, x); const sub = parseInc(S, p, c, depth + 1); if (!sub.err) out.push(...sub.list); continue } out.push(node) } };
  return block(ctx, false);
}
// The tree becomes servers, locations and upstreams; here come the errors nginx finds after reading.
const get = (L, n) => L.filter(x => x.name === n), one = (L, n) => L.filter(x => x.name === n).at(-1);
const PORT = a => { const m = String(a).match(/^(?:\[[^\]]*\]:|[\d.*]+:|localhost:)?(\d+)$/) || String(a).match(/^(\d+)$/); return m ? +m[1] : (/^[\d.]+$|^\[.*\]$|^\*$/.test(a) ? 80 : null) };
function model(S) {
  const r = parse(S, '/etc/nginx/nginx.conf'); if (r.err) return { err: r.err };
  const http = one(r.list, 'http'); if (!http) return { servers: [], ups: {}, warn: [] };
  const H = http.block, ups = {}, servers = [], warn = [];
  for (const u of get(H, 'upstream')) { if (ups[u.args[0]]) return E(`duplicate upstream "${u.args[0]}"`, u); const L = get(u.block, 'server'); if (!L.length) return E('no servers are inside upstream', u);
    const srv = []; for (const s of L) { const [addr, ...pp] = s.args, m = addr.match(/^([^:]+)(?::(\d+))?$/), ip = m && S.resolve(m[1]); if (!ip) return E(`host not found in upstream "${addr}"`, s); const o = { addr, host: m[1], ip, port: +(m[2] || 80), weight: 1, backup: false, down: false, line: s.line }; for (const p of pp) { let k; if ((k = p.match(/^weight=(\d+)$/))) o.weight = +k[1]; else if (p === 'backup') o.backup = true; else if (p === 'down') o.down = true; else if (/^(max_fails|fail_timeout|max_conns)=\S+$/.test(p)) {} else return E(`invalid parameter "${p}"`, s) } srv.push(o) }
    ups[u.args[0]] = { name: u.args[0], srv, method: get(u.block, 'ip_hash').length ? 'ip_hash' : get(u.block, 'least_conn').length ? 'least_conn' : 'rr', line: u.line, file: u.file } }
  const inh = (L, base) => { const x = { ...base }; for (const k of ['root', 'index', 'server_tokens', 'autoindex']) { const d = one(L, k); if (d) x[k] = d.args } x.hdr = [...(base.hdr || []), ...get(L, 'add_header').map(d => d.args)]; x.psh = get(L, 'proxy_set_header').length ? get(L, 'proxy_set_header').map(d => d.args) : (base.psh || []); x.acl = [...(base.acl || []), ...L.filter(d => d.name === 'allow' || d.name === 'deny').map(d => [d.name, d.args[0]])]; return x };
  const top = inh(H, { root: ['html'], index: ['index.html'], server_tokens: ['on'] });
  for (const s of get(H, 'server')) { const L = s.block, lis = []; for (const l of get(L, 'listen')) { const [a, ...pp] = l.args, p = PORT(a); if (!p) return E(`invalid port in "${a}" of the "listen" directive`, l); for (const x of pp) if (!/^(default_server|default|ssl|http2|reuseport|ipv6only=\w+|backlog=\d+|so_keepalive=\S+)$/.test(x)) return E(`invalid parameter "${x}"`, l); lis.push({ port: p, def: pp.includes('default_server') || pp.includes('default'), ssl: pp.includes('ssl'), v6: /^\[/.test(a), line: l.line, file: l.file }) } if (!lis.length) lis.push({ port: 80, def: false });
    const names = get(L, 'server_name').flatMap(d => d.args), base = inh(L, top), locs = [];
    const mkLoc = (d, par) => { const [a, b] = d.args, mod = b !== undefined ? a : '', path = b !== undefined ? b : a; if (b !== undefined && !/^(=|~|~\*|\^~)$/.test(mod)) return E(`invalid location modifier "${mod}"`, d); const x = inh(d.block, par); x.mod = mod; x.path = path; x.line = d.line; x.file = d.file; const pp = one(d.block, 'proxy_pass'); if (pp) { const m = pp.args[0].match(/^(https?):\/\/([^/:]+)(?::(\d+))?(\/.*)?$/); if (!m) return E(`invalid URL prefix in "${pp.args[0]}"`, pp); if (!ups[m[2]] && !S.resolve(m[2])) return E(`host not found in upstream "${m[2]}${m[3] ? ':' + m[3] : ''}"`, pp); x.proxy = { scheme: m[1], host: m[2], port: +(m[3] || (m[1] === 'https' ? 443 : 80)), uri: m[4] ?? null, up: ups[m[2]] || null, raw: pp.args[0] } } const rt = one(d.block, 'return'); if (rt) x.ret = rt.args; const al = one(d.block, 'alias'); if (al) x.alias = al.args[0]; const tf = one(d.block, 'try_files'); if (tf) x.try = tf.args; if (get(d.block, 'stub_status').length) x.status = true; locs.push(x); for (const sub of get(d.block, 'location')) { const e = mkLoc(sub, x); if (e) return e } return null };
    for (const d of get(L, 'location')) { const e = mkLoc(d, base); if (e) return e }
    const rt = one(L, 'return'); servers.push({ lis, names, base, locs, ret: rt ? rt.args : null, line: s.line, file: s.file }) }
  // one default server per port; warn about a name used twice on a port
  const ports = [...new Set(servers.flatMap(s => s.lis.map(l => l.port)))];
  for (const p of ports) { const defs = servers.flatMap(s => s.lis.filter(l => l.port === p && l.def && !l.v6)); if (defs.length > 1) return E(`a duplicate default server for 0.0.0.0:${p}`, defs[1]); const seen = new Set(); for (const s of servers) if (s.lis.some(l => l.port === p && !l.v6)) for (const n of s.names) { if (n === '' || n === '_') continue; if (seen.has(n)) warn.push(`conflicting server name "${n}" on 0.0.0.0:${p}, ignored`); seen.add(n) } }
  return { servers, ups, warn, ports };
}
// Ports nginx may bind under SELinux (http_port_t), as for httpd.
const okPort = (S, p) => S.se !== 'Enforcing' || [80, 81, 443, 488, 8008, 8009, 8443, 9000, 8080].includes(p) || (S.ports || []).some(x => x.t === 'http_port_t' && x.proto === 'tcp' && x.port === p);
function check(S) { const m = model(S); if (m.err) return m; for (const p of m.ports) { const other = S.listens().find(x => +x[0] === p && x[1] !== 'nginx'); if (other) return { err: `bind() to 0.0.0.0:${p} failed (98: Address already in use)`, m }; if (!okPort(S, p)) return { err: `bind() to 0.0.0.0:${p} failed (13: Permission denied)`, m, avc: p } } return m }
const ok1 = 'the configuration file /etc/nginx/nginx.conf syntax is ok', ok2 = 'configuration file /etc/nginx/nginx.conf test is successful', bad1 = 'configuration file /etc/nginx/nginx.conf test failed';
P.ngTest = function (io, quiet) { const m = model(this); if (m.err) { io.e(`nginx: [emerg] ${m.err}`); io.e(`nginx: ${bad1}`); return 1 } for (const w of m.warn) io.e(`nginx: [warn] ${w}`); if (!quiet) { io.e(`nginx: ${ok1}`); io.e(`nginx: ${ok2}`) } return 0 };
const lg = (S, lvl, msg) => { const d = new Date(), p2 = n => String(n).padStart(2, '0'), t = `${d.getFullYear()}/${p2(d.getMonth() + 1)}/${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`; const f = '/var/log/nginx/error.log'; if (S.look('/var/log/nginx').node) S.write(f, (S.read(f) || '') + `${t} [${lvl}] 2841#2841: ${msg}\n`) };
const su = P.startUnit, sp = P.stopUnit;
P.startUnit = function (n) { if (n !== 'nginx') return su.call(this, n); const u = this.units.nginx; if (u.active) return su.call(this, n); const c = check(this); if (c.err) { u.failed = true; this.jl('nginx', `nginx: [emerg] ${c.err}`); this.jl('nginx', `nginx: ${bad1}`); this.jl('systemd', 'nginx.service: Control process exited, code=exited, status=1/FAILURE'); this.jl('systemd', `Failed to start ${UNIT.nginx}.`); if (c.avc) (this.avcs ??= []).push({ t: Date.now(), comm: 'nginx', perm: 'name_bind', src: c.avc, s: 'httpd_t', tc: 'unreserved_port_t', cls: 'tcp_socket' }); lg(this, 'emerg', c.err.replace(/ in \/\S+$/, '')); return c.err } this.jl('nginx', `nginx: ${ok1}`); this.jl('nginx', `nginx: ${ok2}`); u.conf = c; u.ports = c.ports.map(p => [p]); u.failed = false; return su.call(this, n) };
P.stopUnit = function (n) { const r = sp.call(this, n); if (n === 'nginx' && this.units.nginx) this.units.nginx.ports = []; return r };
P.ngReload = function (io) { const u = this.units.nginx; if (!u?.active) { io.e('nginx: [error] invalid PID number "" in "/run/nginx.pid"'); return 1 } const c = check(this); if (c.err) { io.e(`nginx: [emerg] ${c.err}`); this.jl('nginx', `nginx: [emerg] ${c.err}`); return 1 } for (const w of c.warn) io.e(`nginx: [warn] ${w}`); u.conf = c; u.ports = c.ports.map(p => [p]); this.jl('systemd', `Reloaded ${UNIT.nginx}.`); return 0 };
const bu = P.bootUp; P.bootUp = function () { if (this.units?.nginx) this.units.nginx.ports = []; this.ngRR = {}; bu.call(this) };
// After boot the generic code starts enabled units; give nginx its ports then.
const sys = CMD.systemctl;
CMD.systemctl = function (a, io) { const [c, ...u] = a.filter(x => x[0] !== '-'); if (c === 'reload' && u.some(x => /^nginx(\.service)?$/.test(x)) && this.units.nginx) { if (this.user !== 'root') { io.e('Failed to reload nginx.service: Access denied'); return 1 } const e = this.ngReload({ p: () => {}, e: () => {} }); if (e) { io.e('Job for nginx.service failed.\nSee "systemctl status nginx.service" and "journalctl -xeu nginx.service" for details.'); return 1 } return 0 } return sys.call(this, a, io) };

// ---- backends: small apps on this server or on other hosts, each with a port
const mine = (S, ip) => /^127\./.test(ip) || ip === '::1' || Object.values(S.ifc || {}).some(i => i.addr.some(x => x[0].split('/')[0] === ip));
const backend = (S, ip, port) => (S.backends || []).find(b => b.port === port && (b.ip === ip || (mine(S, ip) && mine(S, b.ip))));
// A local backend is a process (python3 app.py) that listens, so ss, lsof and ps show it.
const bu2 = P.bootUp; P.bootUp = function () { bu2.call(this); for (const b of this.backends || []) if (b.up && mine(this, b.ip)) (this.extra ??= []).push({ pid: this.newPid(), tty: '?', user: 'shop', cmd: `/usr/bin/python3 /opt/${b.name}/app.py --port ${b.port}`, mem: 42, want: 0, ports: [[b.port]] }) };
const reply = (b, req) => typeof b.body === 'function' ? b.body(req) : b.body;

// ---- one request to nginx: pick the server by port and Host, the location by path, then serve it
const esc2 = s => String(s).replace(/[.+^$()|[\]\\{}?*]/g, '\\$&');
const page = (code, T, tok) => `<html>\r\n<head><title>${code} ${T}</title></head>\r\n<body>\r\n<center><h1>${code} ${T}</h1></center>\r\n<hr><center>nginx${tok ? '/' + VER : ''}</center>\r\n</body>\r\n</html>\r\n`;
const TXT = { 200: 'OK', 301: 'Moved Permanently', 302: 'Moved Temporarily', 304: 'Not Modified', 400: 'Bad Request', 403: 'Forbidden', 404: 'Not Found', 444: '', 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Temporarily Unavailable', 504: 'Gateway Time-out' };
function pickServer(C, port, host) { const L = C.servers.filter(s => s.lis.some(l => l.port === port)); if (!L.length) return null; const h = (host || '').replace(/:\d+$/, '').toLowerCase(); return L.find(s => s.names.includes(h)) || L.find(s => s.names.some(n => n[0] === '*' && h.endsWith(n.slice(1)) || n[0] === '.' && (h === n.slice(1) || h.endsWith(n)))) || L.find(s => s.lis.some(l => l.port === port && l.def)) || L[0] }
function pickLoc(s, path) { const L = s.locs; const ex = L.find(l => l.mod === '=' && l.path === path); if (ex) return ex; const pre = L.filter(l => (l.mod === '' || l.mod === '^~') && path.startsWith(l.path)).sort((a, b) => b.path.length - a.path.length)[0]; if (pre?.mod === '^~') return pre; const rx = L.find(l => (l.mod === '~' || l.mod === '~*') && (() => { try { return new RegExp(l.path, l.mod === '~*' ? 'i' : '').test(path) } catch { return false } })()); return rx || pre || null }
const canRead = (S, n) => !!n && (S.se !== 'Enforcing' || /^(httpd_|public_content|usr_t)/.test(n.z || '')) && (n.u === 'nginx' ? !!(n.m & 0o400) : !!(n.m & (n.k === 'd' ? 0o001 : 0o004)));
function fileAt(S, x, path, L) { const root = (L.alias ? L.alias.replace(/\/$/, '') : (x.root?.[0] || 'html').replace(/\/$/, '')), base = root[0] === '/' ? root : '/usr/share/nginx/' + root, rel = L.alias ? path.slice(L.path.replace(/\/$/, '').length) : path, p = base + rel; const chain = p.split('/').slice(1, -1).map((_, i, a) => '/' + a.slice(0, i + 1).join('/')); for (const d of chain) { const n = S.look(d).node; if (!n) break; if (n.u !== 'nginx' && !(n.m & 0o001)) return { code: 403, file: d } } return { p } }
function serveStatic(S, s, L, path, req) { const x = L || s.base; const tries = L?.try || null;
  const one = u => { const r = fileAt(S, x, u, L || {}); if (r.code) return r; let n = S.look(r.p).node; if (n?.k === 'd') { if (!u.endsWith('/')) return { code: 301, loc: u + '/' }; for (const i of x.index || ['index.html']) { const q = r.p.replace(/\/$/, '') + '/' + i, m = S.look(q).node; if (m?.k === 'f') return canRead(S, m) && canRead(S, { ...n, k: 'd' }) ? { code: 200, body: m.c || '', file: q } : { code: 403, file: q } } return { code: 403, file: r.p, dir: 1 } } if (!n) return { code: 404, file: r.p }; return canRead(S, n) ? { code: 200, body: n.c || '', file: r.p } : { code: 403, file: r.p } };
  if (tries) { for (const t of tries.slice(0, -1)) { const u = t.replace(/\$uri/g, path); const r = one(u.endsWith('/') && u !== '/' ? u : u); if (r.code === 200) return r } const last = tries.at(-1); if (/^=\d+$/.test(last)) return { code: +last.slice(1) }; return one(last.replace(/\$uri/g, path)) }
  return one(path) }
const vars = (v, req) => String(v).replace(/\$host/g, req.host.replace(/:\d+$/, '')).replace(/\$http_host/g, req.host).replace(/\$remote_addr/g, req.client).replace(/\$proxy_add_x_forwarded_for/g, req.xff ? req.xff + ', ' + req.client : req.client).replace(/\$scheme/g, req.scheme).replace(/\$request_uri/g, req.uri).replace(/\$uri/g, req.path).replace(/\$server_port/g, String(req.port));
function proxy(S, s, L, req) { const p = L.proxy, R = L.psh.map(([k, v]) => [k, vars(v, req)]).filter(([, v]) => v !== ''), hdr = Object.fromEntries(R.map(([k, v]) => [k.toLowerCase(), v])); if (!('host' in hdr)) hdr.host = p.up ? p.host : p.host + (p.port === 80 ? '' : ':' + p.port);
  const uri = p.uri === null ? req.uri : p.uri.replace(/\/$/, '') + '/' + req.uri.slice(L.path.replace(/\/$/, '').length).replace(/^\//, ''); const list = p.up ? order(S, p.up, req) : [{ ip: S.resolve(p.host), port: p.port, addr: `${p.host}:${p.port}` }];
  for (const t of list) { const up = `http://${t.ip}:${t.port}${uri}`; if (S.se === 'Enforcing' && !S.bool?.httpd_can_network_connect) { lg(S, 'crit', `*1 connect() to ${t.ip}:${t.port} failed (13: Permission denied) while connecting to upstream, client: ${req.client}, server: ${s.names[0] || ''}, request: "${req.method} ${req.uri} HTTP/1.1", upstream: "${up}", host: "${req.host}"`); (S.avcs ??= []).push({ t: Date.now(), comm: 'nginx', perm: 'name_connect', src: t.port, s: 'httpd_t', tc: t.port === 8080 ? 'http_cache_port_t' : 'unreserved_port_t', cls: 'tcp_socket' }); return { code: 502, via: up } }
    const b = backend(S, t.ip, t.port); if (!b || !b.up) { lg(S, 'error', `*1 connect() failed (111: Connection refused) while connecting to upstream, client: ${req.client}, server: ${s.names[0] || ''}, request: "${req.method} ${req.uri} HTTP/1.1", upstream: "${up}", host: "${req.host}"`); continue }
    const r = reply(b, { ...req, uri, path: uri.split('?')[0], hdr, from: 'nginx' }); return { code: b.code || 200, body: r, bh: b.headers || {}, via: up, served: b.name } }
  if (p.up) lg(S, 'error', `*1 no live upstreams while connecting to upstream, client: ${req.client}, server: ${s.names[0] || ''}, request: "${req.method} ${req.uri} HTTP/1.1", upstream: "http://${p.host}${uri}", host: "${req.host}"`);
  return { code: 502 } }
// Round robin by weight; the backup only when every other server is down; ip_hash keeps a client on one server.
function order(S, U, req) { const live = U.srv.filter(x => !x.down && !x.backup), back = U.srv.filter(x => x.backup && !x.down); S.ngRR ??= {}; let first = []; if (U.method === 'ip_hash') { const h = [...req.client].reduce((a, c) => a + c.charCodeAt(0), 0); first = live.length ? [live[h % live.length]] : [] } else { const ring = live.flatMap(x => Array(x.weight).fill(x)); if (ring.length) { const k = (S.ngRR[U.name] = ((S.ngRR[U.name] ?? -1) + 1)) % ring.length; first = [ring[k]] } } const rest = live.filter(x => !first.includes(x)); return [...first, ...rest, ...back] }
P.ngServe = function (port, req) { const u = this.units.nginx, C = u?.active && u.conf; if (!C) return null; const s = pickServer(C, port, req.host); if (!s) return null; const tok = (s.base.server_tokens?.[0] || 'on') !== 'off'; let r;
  const L = pickLoc(s, req.path); const acl = (L || s.base).acl || []; const deny = (() => { for (const [k, v] of acl) { if (v === 'all' || v === req.client || (v.includes('/') && inNet(req.client, v))) return k === 'deny' } return false })();
  if (deny) r = { code: 403 }; else if (s.ret && !L) r = ret(s.ret, req); else if (L?.ret) r = ret(L.ret, req); else if (L?.status) r = { code: 200, body: 'Active connections: 1 \nserver accepts handled requests\n 7 7 9 \nReading: 0 Writing: 1 Waiting: 0 \n', ct: 'text/plain' }; else if (L?.proxy) r = proxy(this, s, L, req); else if (s.ret) r = ret(s.ret, req); else r = serveStatic(this, s, L, req.path, req);
  if (r.code === 403 && r.file && !r.dir) lg(this, 'error', `*1 open() "${r.file}" failed (13: Permission denied), client: ${req.client}, server: ${s.names[0] || ''}, request: "${req.method} ${req.uri} HTTP/1.1", host: "${req.host}"`); if (r.code === 403 && r.dir) lg(this, 'error', `*1 directory index of "${r.file.replace(/\/?$/, '/')}" is forbidden, client: ${req.client}, server: ${s.names[0] || ''}, request: "${req.method} ${req.uri} HTTP/1.1", host: "${req.host}"`); if (r.code === 404 && r.file) lg(this, 'error', `*1 open() "${r.file}" failed (2: No such file or directory), client: ${req.client}, server: ${s.names[0] || ''}, request: "${req.method} ${req.uri} HTTP/1.1", host: "${req.host}"`);
  const body = r.body ?? (r.code === 444 ? '' : page(r.code, TXT[r.code] || '', tok)), H = [['Server', tok ? 'nginx/' + VER : 'nginx'], ['Date', new Date().toUTCString()], ['Content-Type', r.ct || (r.bh?.['Content-Type']) || 'text/html'], ['Content-Length', String(body.length)], ['Connection', 'keep-alive']]; if (r.loc) H.push(['Location', r.loc.startsWith('http') ? r.loc : `${req.scheme}://${req.host}${r.loc}`]); for (const [k, v] of Object.entries(r.bh || {})) if (k !== 'Content-Type') H.push([k, v]); for (const [k, v, al] of ((L || s.base).hdr || [])) if (al === 'always' || [200, 201, 204, 206, 301, 302, 303, 304, 307, 308].includes(r.code)) H.push([k, vars(v.replace(/^"|"$/g, ''), req)]);
  const f = '/var/log/nginx/access.log'; if (this.look('/var/log/nginx').node) { const d = new Date(), M = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), p2 = n => String(n).padStart(2, '0'); this.write(f, (this.read(f) || '') + `${req.client} - - [${p2(d.getDate())}/${M[d.getMonth()]}/${d.getFullYear()}:${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())} +0000] "${req.method} ${req.uri} HTTP/1.1" ${r.code} ${body.length} "-" "curl/7.76.1" "-"\n`) }
  return { code: r.code, headers: H, body: req.method === 'HEAD' ? '' : body, served: r.served, via: r.via } };
const ret = (a, req) => { const [c, t] = a.length === 1 && !/^\d+$/.test(a[0]) ? ['302', a[0]] : a; const code = +c; if ([301, 302, 303, 307, 308].includes(code)) return { code, loc: vars(t || '', req) }; return { code, body: t !== undefined ? vars(t.replace(/^"|"$/g, ''), req).replace(/\\n/g, '\n') : undefined, ct: t !== undefined ? 'text/plain' : null } };
const inNet = (ip, cidr) => { const [n, b] = cidr.split('/'), v = x => x.split('.').reduce((a, y) => a * 256 + +y, 0), m = b ? (2 ** 32 - 2 ** (32 - +b)) : 2 ** 32 - 1; return (v(ip) & m) >>> 0 === (v(n) & m) >>> 0 };
const inNet2 = inNet;

// ---- curl: headers, Host, -I -i -s -o -w -L -v; nginx on this server, or a backend on its port
const cu = CMD.curl;
CMD.curl = function (a, io) {
  const o = { H: [], X: null }; let url = null; const rest = [...a];
  for (let i = 0; i < rest.length; i++) { const x = rest[i]; if (x === '-H' || x === '--header') o.H.push(rest[++i]); else if (x === '-o' || x === '--output') o.o = rest[++i]; else if (x === '-w' || x === '--write-out') o.w = rest[++i]; else if (x === '-X' || x === '--request') o.X = rest[++i]; else if (x === '-A' || x === '--user-agent' || x === '-d' || x === '--data' || x === '-u' || x === '--resolve') i++; else if (/^--(head|include|silent|show-error|location|insecure|verbose|fail)$/.test(x)) o[{ head: 'I', include: 'i', silent: 's', 'show-error': 'S', location: 'L', insecure: 'k', verbose: 'v', fail: 'f' }[x.slice(2)]] = 1; else if (/^-[a-zA-Z]+$/.test(x)) { for (const c of x.slice(1)) o[c] = 1 } else if (!url) url = x; else return cu.call(this, a, io) }
  const m = (url || '').match(/^(?:(https?):\/\/)?([^/:?#]+)(?::(\d+))?([^#]*)?$/); if (!m) return cu.call(this, a, io);
  const scheme = m[1] || 'http', hostName = m[2], port = +(m[3] || (scheme === 'https' ? 443 : 80)), uri = (m[4] || '/').replace(/^(?!\/)/, '/') || '/', ip = this.resolve(hostName);
  if (!ip) return cu.call(this, a, io);
  const ng = mine(this, ip) && this.units.nginx?.active && this.units.nginx.conf?.ports?.includes(port), be = backend(this, ip, port);
  if (!ng && !be) return cu.call(this, a, io);
  const hh = Object.fromEntries(o.H.map(h => h.split(/:\s*/)).map(([k, ...v]) => [k.toLowerCase(), v.join(':')]));
  let host = hh.host || (hostName + (m[3] ? ':' + m[3] : '')), method = o.X || (o.I ? 'HEAD' : 'GET'), u = uri, hops = 0, res;
  for (;;) { const path = u.split('?')[0]; const req = { method, host, uri: u, path, client: mine(this, ip) ? (/^127\./.test(ip) ? '127.0.0.1' : ip) : (Object.values(this.ifc || {})[0]?.addr?.[0]?.[0]?.split('/')[0] || '192.168.100.50'), scheme, port, hdr: hh };
    if (ng) { if (scheme === 'https' && !this.units.nginx.conf.servers.some(s => s.lis.some(l => l.port === port && l.ssl))) { io.e('curl: (35) error:0A00010B:SSL routines::wrong version number'); return 35 } res = this.ngServe(port, req) } else { if (!be.up) { if (!o.s || o.S) io.e(`curl: (7) Failed to connect to ${hostName} port ${port} after 0 ms: Couldn't connect to server`); return 7 } const b = reply(be, { ...req, hdr: hh, from: 'client' }), body = method === 'HEAD' ? '' : b; res = { code: be.code || 200, headers: [['Content-Type', (be.headers || {})['Content-Type'] || 'text/plain'], ['Content-Length', String(b.length)], ...Object.entries(be.headers || {}).filter(([k]) => k !== 'Content-Type')], body } }
    if (res.code === 444) { io.e('curl: (52) Empty reply from server'); return 52 }
    if (o.L && [301, 302, 303, 307, 308].includes(res.code) && hops++ < 5) { const loc = res.headers.find(h => h[0] === 'Location')?.[1] || ''; const q = loc.match(/^(https?):\/\/([^/:]+)(?::(\d+))?(\/.*)?$/); if (q && q[1] === 'https') { io.e('curl: (7) Failed to connect to ' + q[2] + ' port 443 after 0 ms: Couldn\'t connect to server'); return 7 } u = q ? q[4] || '/' : loc; continue } break }
  const st = `HTTP/1.1 ${res.code} ${TXT[res.code] || ''}`.trimEnd(), head = [st, ...res.headers.map(([k, v]) => `${k}: ${v}`)].join('\n') + '\n';
  if (o.v) { io.e(`*   Trying ${ip}:${port}...\n* Connected to ${hostName} (${ip}) port ${port} (#0)\n> ${method} ${uri} HTTP/1.1\n> Host: ${host}\n> User-Agent: curl/7.76.1\n> Accept: */*\n>\n` + head.split('\n').filter(Boolean).map(l => '< ' + l).join('\n') + '\n<') }
  let out = ''; if (o.I) out = head + '\n'; else { if (o.i) out = head + '\n'; out += res.body }
  if (o.f && res.code >= 400) { if (!o.s || o.S) io.e(`curl: (22) The requested URL returned error: ${res.code}`); return 22 }
  if (o.o) { this.write(o.o, res.body); if (!o.s) io.e(`  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current\n100  ${String(res.body.length).padStart(4)}  100  ${String(res.body.length).padStart(4)}    0     0   ${res.body.length}k      0 --:--:-- --:--:-- --:--:-- ${res.body.length}k`) } else if (out) io.out(out);
  if (o.w) io.out(o.w.replace(/%\{http_code\}/g, String(res.code)).replace(/%\{remote_ip\}/g, ip).replace(/\\n/g, '\n'));
  return 0 };

// ---- nginx itself
CMD.nginx = function (a, io) {
  if (!this.pkgs.has('nginx')) { io.e('bash: nginx: command not found...'); return 127 }
  if (a.includes('-v')) { io.e(`nginx version: nginx/${VER}`); return 0 }
  if (a.includes('-V')) { io.e(`nginx version: nginx/${VER}\nbuilt by gcc 11.4.1 20231218 (Red Hat 11.4.1-3) (GCC)\nbuilt with OpenSSL 3.0.7 1 Nov 2022\nTLS SNI support enabled\nconfigure arguments: --prefix=/usr/share/nginx --sbin-path=/usr/sbin/nginx --conf-path=/etc/nginx/nginx.conf --error-log-path=/var/log/nginx/error.log --http-log-path=/var/log/nginx/access.log --user=nginx --group=nginx --with-http_ssl_module --with-http_v2_module --with-http_realip_module --with-http_stub_status_module --with-http_gzip_static_module --with-stream=dynamic`); return 0 }
  if (a.includes('-h') || a.includes('-?')) { io.e(`nginx version: nginx/${VER}\nUsage: nginx [-?hvVtTq] [-s signal] [-p prefix]\n             [-e filename] [-c filename] [-g directives]\n\nOptions:\n  -?,-h         : this help\n  -v            : show version and exit\n  -V            : show version and configure options then exit\n  -t            : test configuration and exit\n  -T            : test configuration, dump it and exit\n  -q            : suppress non-error messages during configuration testing\n  -s signal     : send signal to a master process: stop, quit, reopen, reload\n  -c filename   : set configuration file (default: /etc/nginx/nginx.conf)`); return 0 }
  if (this.user !== 'root') { io.e('nginx: [alert] could not open error log file: open() "/var/log/nginx/error.log" failed (13: Permission denied)'); return 1 }
  if (a.includes('-t') || a.includes('-T')) { const r = this.ngTest(io, a.includes('-q')); if (!r && a.includes('-T')) { const seen = new Set(), dump = f => { if (seen.has(f)) return; seen.add(f); const t = this.read(f); if (t === null) return; io.p(`# configuration file ${f}:\n${t}`); for (const m of t.matchAll(/^\s*include\s+(\S+);/gm)) { const p = m[1][0] === '/' ? m[1] : '/etc/nginx/' + m[1], g = p.match(/^(.*)\/([^/]*\*[^/]*)$/); const L = g ? this.kids(g[1]).filter(x => new RegExp('^' + g[2].replace(/\./g, '\\.').replace(/\*/g, '.*') + '$').test(x)).sort().map(x => g[1] + '/' + x) : [p]; L.forEach(dump) } }; dump('/etc/nginx/nginx.conf') } return r }
  const s = a.indexOf('-s'); if (s >= 0) { const sig = a[s + 1]; if (sig === 'reload') return this.ngReload(io); if (sig === 'stop' || sig === 'quit') { if (!this.units.nginx?.active) { io.e('nginx: [error] open() "/run/nginx.pid" failed (2: No such file or directory)'); return 1 } this.stopUnit('nginx'); return 0 } if (sig === 'reopen') return 0; io.e(`nginx: invalid option: "-s ${sig || ''}"`); return 1 }
  if (this.units.nginx?.active) { io.e('nginx: [emerg] bind() to 0.0.0.0:80 failed (98: Address already in use)\nnginx: [emerg] still could not bind()'); return 1 }
  io.e('(Start nginx with systemctl so it also starts at boot: systemctl enable --now nginx)'); return 1 };

if (typeof MAN !== 'undefined') Object.assign(MAN, {
  nginx: ['HTTP and reverse proxy server', 'nginx [-t] [-T] [-s signal] [-v]', '-t :: test the config files and exit\n-T :: test, then print every config file\n-s reload :: load a changed config without stopping\n-s stop :: stop now\n-v :: show the version', 'nginx -t && systemctl reload nginx', 'curl'],
  'nginx.conf': ['nginx configuration', '/etc/nginx/nginx.conf, /etc/nginx/conf.d/*.conf', 'server { } :: one site: listen, server_name, root\nlocation /path { } :: rules for part of a site\nproxy_pass http://host:port; :: send the request on to an app\nupstream name { server a; server b; } :: a group of app servers\nreturn 301 https://$host$request_uri; :: send the browser elsewhere\ninclude file; :: read another file here', 'server {\n    listen 80;\n    server_name www.example.com;\n    root /srv/site;\n}', 'nginx']
});

// ---- labs
const put = (S, p, c, o = {}) => { const q = p.split('/'); for (let i = 2; i < q.length; i++) { const d = q.slice(0, i).join('/'); if (!S.root.get(d)) S.root.set(d, { ...mkNode('d'), z: S.defLabel?.(d) }) } S.root.set(p, { ...mkNode(o.k || 'f'), c: c || '', z: S.defLabel?.(p), ...o }) };
const REPOF = '[rhel-baseos]\nname=RHEL 9 BaseOS\nbaseurl=http://repo.lab.local/BaseOS\nenabled=1\ngpgcheck=1\ngpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-redhat-release\n\n[rhel-appstream]\nname=RHEL 9 AppStream\nbaseurl=http://repo.lab.local/AppStream\nenabled=1\ngpgcheck=1\ngpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-redhat-release\n';
const GRP = 'Web server (nginx)', lab = o => LABS.push({ host: 'web01', sim: true, goals: {}, req: [], d: GRP, ...o });
const up = (S, u) => !!S.units[u]?.active && !!S.units[u].enabled;
const fwSvc = (S, s) => (S.fw?.perm?.services || S.fw?.run?.services || []).includes(s);
const fwPerm = (S, s) => { const p = S.fw?.perm || S.fw?.cfg; return p ? (p.services || []).includes(s) : fwSvc(S, s) };
const GET = (S, host, path = '/') => { const C = S.units.nginx?.active && S.units.nginx.conf; if (!C) return null; const k0 = { ...(S.ngRR || {}) }, f = ['/var/log/nginx/access.log', '/var/log/nginx/error.log'].map(p => [p, S.read(p)]), av = (S.avcs || []).length; try { return S.ngServe(80, { method: 'GET', host, uri: path, path, client: '192.168.100.9', scheme: 'http', port: 80, hdr: {} }) } finally { S.ngRR = k0; for (const [p, t] of f) if (t !== null) S.write(p, t); if (S.avcs) S.avcs.length = av } };
const base = (S, inst) => { put(S, '/etc/yum.repos.d/rhel.repo', REPOF); S.net.hosts.web01 = S.net.hosts.web01 || '192.168.100.50'; if (inst) S.addPkg('nginx') };
const SITE = '<!DOCTYPE html>\n<html>\n<head><title>Acme Tools</title></head>\n<body>\n<h1>Acme Tools</h1>\n<p>Spanners, saws and hammers since 1952.</p>\n</body>\n</html>\n';
const app = (name, ip, port, extra = '') => ({ name, ip, port, up: true, headers: { 'X-App': name }, body: r => `${name} says hello\npath: ${r.path}\nhost: ${r.hdr?.host || '-'}\nx-real-ip: ${r.hdr?.['x-real-ip'] || '-'}\nx-forwarded-for: ${r.hdr?.['x-forwarded-for'] || '-'}\n${extra}` });

// 1: a website
lab({ id: 'n-web', t: 'nginx: serve a website', w: 'nginx on RHEL reads /etc/nginx/nginx.conf, which includes every conf.d/*.conf. A server block gives the site its name and root. SELinux only lets nginx read files labelled httpd_sys_content_t, so a site outside /usr/share/nginx needs semanage fcontext and restorecon.',
  text: 'web01 should serve the Acme Tools website with nginx. The files are ready in /srv/acme. Serve them for the name web01 on port 80, let people in through the firewall, and make nginx start at boot.',
  setup: S => { base(S); put(S, '/srv/acme', '', { k: 'd' }); put(S, '/srv/acme/index.html', SITE); put(S, '/srv/acme/about.html', '<h1>About Acme</h1>\n') },
  checks: [['nginx is installed', S => S.pkgs.has('nginx')], ['nginx runs and starts at boot', S => up(S, 'nginx')], ['http://web01/ shows the Acme Tools site', S => /Acme Tools/.test(GET(S, 'web01')?.body || '')], ['SELinux lets nginx read /srv/acme: httpd_sys_content_t, also after a relabel', S => S.defLabel('/srv/acme/index.html') === 'httpd_sys_content_t' && S.look('/srv/acme/index.html').node?.z === 'httpd_sys_content_t'], ['The firewall lets http in, permanently', S => fwPerm(S, 'http')]],
  steps: [[S => S.pkgs.has('nginx'), 'Install nginx from AppStream.', 'dnf install -y nginx'], [S => /\/srv\/acme/.test((S.kids('/etc/nginx/conf.d') || []).map(f => S.read('/etc/nginx/conf.d/' + f) || '').join('')), 'A server block in conf.d for the site: its port, its name and where the files are.', "cat > /etc/nginx/conf.d/acme.conf <<'EOF'\nserver {\n    listen 80;\n    server_name web01;\n    root /srv/acme;\n}\nEOF"], [S => S.defLabel('/srv/acme/index.html') === 'httpd_sys_content_t' && S.look('/srv/acme/index.html').node?.z === 'httpd_sys_content_t', 'SELinux: give /srv/acme the web content label, for good, then apply it.', "semanage fcontext -a -t httpd_sys_content_t '/srv/acme(/.*)?'\nrestorecon -Rv /srv/acme"], [S => up(S, 'nginx'), 'Test the config, then start nginx now and at boot.', 'nginx -t\nsystemctl enable --now nginx'], [S => fwPerm(S, 'http'), 'Open the firewall for http, for good.', 'firewall-cmd --permanent --add-service=http\nfirewall-cmd --reload']] });

// 2: a reverse proxy
lab({ id: 'n-proxy', t: 'nginx: reverse proxy for an app', w: 'proxy_pass sends each request on to the app; proxy_set_header passes the real name and client address, which the app would not see otherwise. On RHEL, SELinux stops nginx from connecting out until httpd_can_network_connect is on: without it, every request is 502 Bad Gateway.',
  text: 'The shop app runs on web01, on 127.0.0.1:8080 only. Put nginx in front of it: http://web01/ must reach the app. The app wants the real host name and the client address (X-Real-IP). Only http comes in through the firewall, never port 8080.',
  setup: S => { base(S, true); S.backends = [app('shop', '127.0.0.1', 8080)] },
  checks: [['nginx runs and starts at boot', S => up(S, 'nginx')], ['http://web01/ reaches the shop app through nginx', S => /shop says hello/.test(GET(S, 'web01')?.body || '')], ['The app gets the host name web01 and X-Real-IP', S => { const b = GET(S, 'web01')?.body || ''; return /host: web01\n/.test(b) && /x-real-ip: 192\.168\.100\.9/.test(b) }], ['SELinux lets nginx connect to the app, also after a reboot', S => !!S.boolp?.httpd_can_network_connect], ['The firewall lets http in, but not port 8080', S => fwPerm(S, 'http') && !((S.fw?.perm || S.fw?.run)?.ports || []).some(p => /^8080\//.test(p))]],
  steps: [[S => /proxy_pass\s+http:\/\/(127\.0\.0\.1|localhost):8080/.test((S.kids('/etc/nginx/conf.d') || []).map(f => S.read('/etc/nginx/conf.d/' + f) || '').join('')), 'A server block whose location / passes everything to the app, with the two headers.', "cat > /etc/nginx/conf.d/shop.conf <<'EOF'\nserver {\n    listen 80;\n    server_name web01;\n    location / {\n        proxy_pass http://127.0.0.1:8080;\n        proxy_set_header Host $host;\n        proxy_set_header X-Real-IP $remote_addr;\n    }\n}\nEOF"], [S => !!S.boolp?.httpd_can_network_connect, 'SELinux: let nginx connect out to the app, for good.', 'setsebool -P httpd_can_network_connect on'], [S => up(S, 'nginx'), 'Test the config, then start nginx now and at boot.', 'nginx -t\nsystemctl enable --now nginx'], [S => fwPerm(S, 'http'), 'Open the firewall for http only.', 'firewall-cmd --permanent --add-service=http\nfirewall-cmd --reload']] });

// 3: load balancing
const UPS = S => model(S).ups?.shop;
lab({ id: 'n-lb', t: 'nginx: load balancing', w: 'An upstream block is a group of app servers. nginx sends each request to the next one (round robin); weight=2 gives a server twice the share. If one server stops answering, nginx tries the next, so users never see it.',
  text: 'The shop now runs on three servers: app01, app02 and app03, each on port 8080. Share the traffic for http://web01/ between them with an upstream named shop. app03 is twice as big: it should get twice as many requests.',
  setup: S => { base(S, true); Object.assign(S.net.hosts, { app01: '192.168.100.41', app02: '192.168.100.42', app03: '192.168.100.43' }); S.backends = [app('app01', '192.168.100.41', 8080), app('app02', '192.168.100.42', 8080), app('app03', '192.168.100.43', 8080)] },
  checks: [['An upstream named shop has app01, app02 and app03 on port 8080', S => { const u = UPS(S); return !!u && ['192.168.100.41', '192.168.100.42', '192.168.100.43'].every(ip => u.srv.some(x => x.ip === ip && x.port === 8080 && !x.down && !x.backup)) }], ['app03 has weight 2, app01 and app02 weight 1', S => { const u = UPS(S); const w = ip => u?.srv.find(x => x.ip === ip)?.weight; return !!u && w('192.168.100.43') === 2 && w('192.168.100.41') === 1 && w('192.168.100.42') === 1 }], ['http://web01/ goes through the upstream to the apps', S => { const C = S.units.nginx?.active && S.units.nginx.conf; const s = C && pickServer(C, 80, 'web01'), L = s && pickLoc(s, '/'); return !!L?.proxy?.up && L.proxy.host === 'shop' && /app0\d says hello/.test(GET(S, 'web01')?.body || '') }], ['nginx runs and starts at boot', S => up(S, 'nginx')]],
  steps: [[S => !!UPS(S), 'An upstream block with the three servers, and a server block that passes to it by name.', "cat > /etc/nginx/conf.d/shop.conf <<'EOF'\nupstream shop {\n    server app01:8080;\n    server app02:8080;\n    server app03:8080 weight=2;\n}\nserver {\n    listen 80;\n    server_name web01;\n    location / {\n        proxy_pass http://shop;\n        proxy_set_header Host $host;\n        proxy_set_header X-Real-IP $remote_addr;\n    }\n}\nEOF"], [S => !!S.boolp?.httpd_can_network_connect, 'SELinux: let nginx connect out to the apps, for good.', 'setsebool -P httpd_can_network_connect on'], [S => up(S, 'nginx'), 'Test, then start nginx now and at boot.', 'nginx -t\nsystemctl enable --now nginx'], [S => up(S, 'nginx') && !!S.boolp?.httpd_can_network_connect, 'Watch it share: each curl goes to the next server.', 'for i in 1 2 3 4; do curl -s http://web01/ | head -1; done']] });

// 4: two sites on one server
const WWW = '<h1>Acme Tools</h1>\n', BLOG = '<h1>The Acme blog</h1>\n';
lab({ id: 'n-vhost', t: 'nginx: two sites on one server', w: 'nginx picks the server block by the name the browser asks for (the Host header). A name that matches no block goes to the default server: the first one for that port, or the one marked default_server. Make that one answer 404, so strangers do not see a real site.',
  text: 'web01 hosts two sites: www.acme.test from /srv/www/acme and blog.acme.test from /srv/www/blog (both already have the right SELinux label). Any other name must get 404 Not Found, not one of the sites.',
  setup: S => { base(S, true); put(S, '/etc/hosts', '127.0.0.1   localhost localhost.localdomain\n::1         localhost localhost.localdomain\n192.168.100.50 web01 www.acme.test blog.acme.test\n'); (S.ctx ??= []).push({ re: '/srv/www(/.*)?', t: 'httpd_sys_content_t' }); put(S, '/srv/www', '', { k: 'd' }); put(S, '/srv/www/acme', '', { k: 'd' }); put(S, '/srv/www/acme/index.html', WWW); put(S, '/srv/www/blog', '', { k: 'd' }); put(S, '/srv/www/blog/index.html', BLOG); for (const p of ['/srv/www', '/srv/www/acme', '/srv/www/acme/index.html', '/srv/www/blog', '/srv/www/blog/index.html']) S.root.get(p).z = 'httpd_sys_content_t' },
  checks: [['http://www.acme.test/ shows the Acme site', S => /Acme Tools/.test(GET(S, 'www.acme.test')?.body || '')], ['http://blog.acme.test/ shows the blog', S => /Acme blog/.test(GET(S, 'blog.acme.test')?.body || '')], ['Any other name gets 404 Not Found', S => { const r = GET(S, 'nothing.example'), r2 = GET(S, '192.168.100.50'); return r?.code === 404 && r2?.code === 404 }], ['nginx runs and starts at boot', S => up(S, 'nginx')]],
  steps: [[S => { const C = model(S); return !C.err && C.servers.some(s => s.names.includes('www.acme.test')) && C.servers.some(s => s.names.includes('blog.acme.test')) }, 'One server block per site, each with its own server_name and root.', "cat > /etc/nginx/conf.d/acme.conf <<'EOF'\nserver {\n    listen 80;\n    server_name www.acme.test;\n    root /srv/www/acme;\n}\nserver {\n    listen 80;\n    server_name blog.acme.test;\n    root /srv/www/blog;\n}\nEOF"], [S => { const C = model(S); return !C.err && C.servers.some(s => s.lis.some(l => l.port === 80 && l.def) && s.ret?.[0] === '404') }, 'A default server for every other name, which answers 404.', "cat > /etc/nginx/conf.d/00-default.conf <<'EOF'\nserver {\n    listen 80 default_server;\n    server_name _;\n    return 404;\n}\nEOF"], [S => up(S, 'nginx'), 'Test, then start nginx now and at boot.', 'nginx -t\nsystemctl enable --now nginx'], [S => up(S, 'nginx'), 'Check each name. -H sets the Host header, like a browser would.', 'curl -s http://www.acme.test/\ncurl -s http://blog.acme.test/\ncurl -sI -H "Host: nothing.example" http://web01/']] });
globalThis.NGINX = { model, parse };
})();
