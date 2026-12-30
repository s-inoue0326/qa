// この端末だけの歌（js/uta.js と、届いた荷物を渡す fukugen.js）。node asobu/test/uta.js . [本物の依頼.json。この置き場には入れない]
const fs = require('fs'), path = require('path'), http = require('http'), zlib = require('zlib'), root = path.resolve(process.argv[2] || '.'), U = require(root + '/asobu/js/uta.js');
let bad = 0; const ok = (n, v, x) => { if (!v) bad++; console.log((v ? 'ok ' : 'NG ') + n + (x === undefined ? '' : ' ' + x)); };
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36) + '-' + s.length; };
// 点検用の音ではない中身（頭だけ mp3 の形）
const raw = (n, k) => { const b = Buffer.alloc(n); for (let i = 0; i < n; i++) b[i] = (i * k + (i >> 7)) & 255; b[0] = 0xff; b[1] = 0xfb; return b; }, uta = (id, b, x) => ({ id, name: 'てすと', sec: 10, credit: 'てすと', kashi: ['あ', 'い'], n: b.length, z: b.toString('base64'), ...x });
const A = uta('a1', raw(2100000, 7)), B = uta('b2', raw(50000, 11));
ok('形の合う歌', U.good(U.make(A)));
for (const [n, x] of Object.entries({ 'タグ': { name: '<b>' }, '長さが変': { sec: 0 }, '途中で切れた': { z: A.z.slice(0, 1000000) }, 'base64 でない': { z: '%%%' }, 'mp3 でない': (b => ({ z: b.toString('base64'), n: b.length }))(Buffer.alloc(5000)), '歌詞が文字でない': { kashi: [1] }, '番号が無い': { id: undefined } })) ok('ことわる：' + n, U.make({ ...A, ...x }) === null);
ok('空はことわる', U.make(null) === null && U.make(3) === null);
(async () => {
  const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), sv = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end('<meta charset=utf-8><script src=/hikae/hikae.js></script><script src=/asobu/js/uta.js></script><script src=/asobu/js/fukugen.js></script>'); } fs.readFile(root + u, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': 'text/javascript' }); r.end(e ? '' : d); }); });
  await new Promise(r => sv.listen(0, r)); const br = await chromium.launch(), p = await (await br.newContext()).newPage(), err = []; p.on('pageerror', e => err.push(e.message)); await p.goto('http://localhost:' + sv.address().port + '/');
  await p.evaluate(() => { localStorage.kids_kyoku = 'mukashi'; window.H = { unpack: Hikae.unpack, me: async () => ({ id: DEV }), run: async () => {} }; window.DEV = 'aaaaaaaaaaaa'; window.see = async () => { const g = await Uta.get(); if (!g) return null; const u = new Uint8Array(await g.blob.arrayBuffer()), d = await crypto.subtle.digest('SHA-256', u); return { id: g.id, name: g.name, sec: g.sec, k: g.kashi.length, size: g.blob.size, type: g.blob.type, sha: Array.from(new Uint8Array(d), x => ('0' + x.toString(16)).slice(-2)).join('') }; }; });
  const sha = u => require('crypto').createHash('sha256').update(Buffer.from(u.z, 'base64')).digest('hex'), pack = (id, u, dev) => { const t = JSON.stringify({ v: 1, dev: dev || 'aaaaaaaaaaaa', ls: {}, uta: u }); return { id, who: 'p4', from: 1, to: 2, ls: [], enc: 'gzip', sum: hash(t), z: zlib.gzipSync(t).toString('base64') }; };
  const got = async b => p.evaluate(async b => { await Fukugen.got(b, H, () => true); return Fukugen.done; }, b), see = () => p.evaluate(() => see());
  ok('届く前は null', await see() === null);
  const pa = pack('bbbbbb1', A); ok('荷物が中継の上限の中', pa.z.length <= 3000000, pa.z.length); let d = await got(pa), g = await see(); ok('届いて、同じ中身が出る', d.ok === 1 && g && g.id === 'a1' && g.size === A.n && g.type === 'audio/mpeg' && g.sha === sha(A) && g.k === 2);
  await p.reload(); await p.evaluate(() => { window.DEV = 'aaaaaaaaaaaa'; }); ok('開き直しても残る', await p.evaluate(async () => (await Uta.get()).blob.size) === A.n);
  await p.evaluate(() => { window.H = { unpack: Hikae.unpack, me: async () => ({ id: DEV }), run: async () => {} }; window.see = async () => { const g = await Uta.get(); return g && { id: g.id, size: g.blob.size }; }; });
  d = await got(pack('bbbbbb2', B, 'cccccccccccc')); ok('ほかの端末あては入れない', d.ng === 'chigau' && (await see()).id === 'a1');
  d = await got(pack('bbbbbb3', { ...B, z: B.z.slice(0, 4000) })); ok('こわれた歌は入れず、前の歌を残す', d.ng === 'katachi' && (await see()).id === 'a1');
  { const x = pack('bbbbbb4', B); x.sum = 'zzz-1'; d = await got(x); ok('途中で欠けた荷物は入れない', d.id === 'bbbbbb3' && (await see()).id === 'a1'); }
  d = await got(pack('bbbbbb5', B)); g = await see(); ok('送り直すと入れかわる', d.ok === 1 && g.id === 'b2' && g.size === B.n);
  ok('遊びの記録と教本の曲には触らない', await p.evaluate(async () => localStorage.kids_kyoku === 'mukashi' && !(await indexedDB.databases()).some(x => x.name === 'kids_save')));
  await p.evaluate(() => new Promise(ok => { const q = indexedDB.open('kids_uta', 1); q.onsuccess = () => { const t = q.result.transaction('uta', 'readwrite'); t.objectStore('uta').put({ v: 1, id: 'x', n: 9, buf: new ArrayBuffer(5) }, 'ima'); t.oncomplete = () => { q.result.close(); ok(); }; }; })); ok('しまった物がこわれていたら null', await see() === null);
  ok('端末の置き場が使えなくても止まらない', await p.evaluate(async () => { const o = IDBFactory.prototype.open; IDBFactory.prototype.open = () => { throw new Error('x'); }; try { return await Uta.get() === null; } finally { IDBFactory.prototype.open = o; } }));
  if (process.argv[3]) { const m = JSON.parse(fs.readFileSync(process.argv[3], 'utf8')).modo; await p.evaluate(v => { window.DEV = v; }, m.dev); d = await got({ id: 'honmono1', ...m }); ok('本物の依頼が入る', d.ok === 1 && m.z.length <= 3000000, m.z.length);
    ok('本物の歌が鳴らせる', await p.evaluate(async () => { const g = await Uta.get(), c = new OfflineAudioContext(1, 1, 44100), b = await c.decodeAudioData(await g.blob.arrayBuffer()); return Math.abs(b.duration - g.sec) < 0.5; })); }
  ok('画面のまちがいが無い', !err.length, err.join('/')); await br.close(); sv.close(); console.log(bad ? 'NG ' + bad : '全部 ok'); process.exit(bad ? 1 : 0);
})();
