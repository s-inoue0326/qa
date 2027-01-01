// 「まちがいになった問題」を親が見返して直す（seicho/mikaesu.js・oshi.js の nao・kiroku.js の nao）
//   node asobu/test/mikaesu.js … 計算／node asobu/test/mikaesu.js . [写真の置き場] … 画面も（親のスマホで押す → 中継の合図 → iPad の記録が直る → 元に戻す）
const M = require('../../seicho/mikaesu.js'), TS = require('../js/tsurai.js'), X = require('../js/oshi.js'), path = require('path');
let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
const D = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), T = Date.now() - 36e5, ago = n => new Date(Date.parse(D) - n * 864e5).toISOString().slice(0, 10);
const E = (o, t) => Object.assign({ t: T + (t || 0), b: 'pk', st: 'p1', k: 'p1:0', q: '43 × 26 は？', a: '1118', w: [], ok: 1 }, o);
const days = { [D]: [E({ w: ['1108', '1108', '1128'], h: 1, pt: 'かけ算', pg: '50' }), E({}, 1), E({ b: 'kj', q: undefined, a: undefined }, 2), E({ q: '《みかん》蜜柑は いくつ', a: '3こ', w: ['3'], k: 'p1:1', ok: 0 }, 3), E({ nao: 1, w0: ['5'], w: [], k: 'p1:2' }, 4)], [ago(6)]: [E({ w: ['1'] }, -6 * 864e5)], [ago(7)]: [E({ w: ['1'] }, -7 * 864e5)] };
let l = M.list(days, D, TS.clean); is('新しい順・7日分・書く字は入れない', l.map(e => [e.q, e.w, e.h, e.nao]), [['43 × 26 は？', ['5'], false, true], ['蜜柑は いくつ', ['3'], false, false], ['43 × 26 は？', ['1108', '1128'], true, false], ['43 × 26 は？', ['1'], false, false]]);
is('合図の形（中継の決まり）', Object.keys(M.sig('p4', T, true, 5).os).every(k => /^(main|p\d):\d{13}$/.test(k)) && Object.values(M.sig('p4', T, false, 5).os)[0], -5);
is('届いたら控えから消す', M.settle({ ['d|p4:' + (T + 4)]: 9, ['d|p4:' + T]: 9, ['d|p4:' + (T + 3)]: -9 }, 'd|p4', l), { ['d|p4:' + T]: 9 });
// 紙の印
const fs = require('fs'); global.GameRules = undefined; const O = X.make({ fk: null }, {}) || {}, k1 = String(T + M.NAO), s = { pack: { st: { p1: { 0: { r: 0, d: D, n: 2, w: 1, m: D, c: D, q: 0 } } } } }, z0 = JSON.stringify(s.pack.st.p1[0]), e = { id: 'p4|' + D + '|' + T, b: 'pk', k: 'p1:0' };
let m = { [k1]: 100, [String(T)]: 7 }, d = O.naoDue(s, m); is('「教えた」の印の番号とは混ざらない', d, [{ t: T, on: true, k: k1, v: 100 }]); O.naoDone(s, m, d[0], e); is('まちがいが消え、1回できた事になる', s.pack.st.p1[0], { r: 1, d: D, n: 2, w: 0, c: D, q: 0 }); is('2回は当てない', [O.naoDue(s, m), (O.naoDone(s, m, d[0], e), s.pack.st.p1[0].w)], [[], 0]);
m[k1] = -200; d = O.naoDue(s, m); O.naoDone(s, m, d[0], e); is('元に戻す', [JSON.stringify(s.pack.st.p1[0]) === z0, s.nab], [true, undefined]);
m[k1] = 300; O.naoDone(s, m, O.naoDue(s, m)[0], e); s.pack.st.p1[0].n++; m[k1] = -400; O.naoDone(s, m, O.naoDue(s, m)[0], e); is('その後に解いていたら、紙の印は戻さない', [s.pack.st.p1[0].r, s.nab], [1, undefined]);
O.naoDone(s, { }, { t: 1, on: true, k: '5000000000001', v: 1 }, null); is('覚えるのは、まだ届いている合図の分だけ', Object.keys(s.nar), ['5000000000001']);
is('「教えた」の印は、直した番号では動かない', O.far({ osh: [{ t: T }] }, { [k1]: 100 }), 0);
if (!process.argv[2]) { console.log(ng ? 'NG ' + ng : 'OK'); process.exit(ng ? 1 : 0); }

const { chromium } = require('playwright'), http = require('http'), R = path.resolve(process.argv[2]), OUT = process.argv[3]; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const sv = http.createServer((q, r) => { let g = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (g.endsWith('/')) g += 'index.html'; fs.readFile(g, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(g)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
sv.once('listening', async () => {
  const u = 'http://127.0.0.1:' + sv.address().port, br = await chromium.launch(), DEV = 'aaaaaaaaaaaa'; let g = { n: 0 }, sends = 0, fail = 0;
  const hook = (cx, dev, nm, bk) => cx.route('**/hikae/hikae.js*', async r => { const b = fs.readFileSync(path.join(R, 'hikae/hikae.js'), 'utf8'); await r.fulfill({ contentType: 'text/javascript', body: b + `;(function(){var H=Hikae;H.cred=async()=>({api:'x',key:'y'});H.full=()=>({api:'x',key:'y'});H.me=async()=>({id:'${dev}',name:'${nm}'});H.run=async()=>({});H.call=(f,a)=>window.__call(f,a);})();` }); });
  try {
    // iPad：今日 まちがえた紙の問題がある記録
    const ip = await br.newContext({ viewport: { width: 810, height: 1080 }, hasTouch: true, timezoneId: 'Asia/Tokyo' }), p = await ip.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', e => { ng++; console.log('ERR', e.message); });
    await p.exposeFunction('__call', async (f, a) => f === 'enSig' ? (a[0].n === g.n ? { n: g.n } : { n: g.n, g }) : f === 'enGet' ? { q: [] } : {}); await hook(ip, DEV, 'iPad');
    await ip.route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { v: 1, packs: [] }, headers: { 'Access-Control-Allow-Origin': '*' } })); await p.goto(u + '/asobu/'); await p.waitForSelector('#go', { state: 'attached' });
    const who = await p.evaluate(async D => { const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5); v.hero.name = 'アオ'; v.hero.grade = 3; v.friend = 'p1'; v.friends = ['p1']; v.pack = { g: 3, st: { p1: {} } }; for (let i = 0; i < 9; i++) v.pack.st.p1[i] = { r: 0, d: D, n: 1, w: 1, m: D, c: D, q: 0 }; C.quizDay(v, D).sn = 9; v.quiz.all = 9; await GameSave.put(v);
      const id = GameSave.id(), Q = ['43 × 26 は？', '706 × 61 は？', '3人で 12この あめを 同じ数ずつ 分けます。1人分は 何こですか。', '時計は 何時何分ですか。', '53 × 84 は？', '96 ÷ 4 は？', '304 × 28 は？', '1.2 ＋ 0.9 は？', '8 × 7 は？'], A = ['1118', '43066', '4こ', '3時15分', '4452', '24', '8512', '2.1', '56'], W = ['1108', '43060', '4', '3:15', '4852', '26', '8511', '2.2', '54'];
      for (let i = 0; i < 9; i++) { const o = { b: 'pk', st: 'p1', x: { k: 'p1:' + i, q: Q[i], a: A[i] }, pt: 'かけ算と わり算', pg: '50', h: i === 2 ? 1 : 0 }, e = Kiroku.ans(null, id, D, o, W[i]); if (i % 2) Kiroku.ans(e, id, D, o, null); } await new Promise(k => setTimeout(k, 400)); return id; }, D);
    const rec = () => p.evaluate(async D => { const l = await Kiroku.day(GameSave.id(), D), v = (await GameSave.all())[0].v; return { l: l.map(e => [e.w, e.ok, e.nao || 0, e.w0 || 0]), z: v.pack.st.p1, all: [(await GameSave.all()).map(k => [k.id, k.v]), l.map(e => [GameSave.id() + '|' + D + '|' + e.t, e])] }; }, D);
    // 親のスマホ：控えに届いた記録を見る
    const cx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, timezoneId: 'Asia/Tokyo', colorScheme: process.env.DARK ? 'dark' : 'light', deviceScaleFactor: 2 }), q = await cx.newPage(); q.setDefaultTimeout(20000); q.on('pageerror', e => { ng++; console.log('ERR', e.message); });
    let kv = 0, cur = await rec(); await q.exposeFunction('__call', async (f, a) => { if (f === 'bkList') return [{ id: 'b1', dev: DEV, name: 'iPad', at: '2027-01-01 08:4' + kv }]; if (f === 'bkGet') return { kids: cur.all[0], kir: cur.all[1] }; if (f === 'enSend') { if (fail) throw new Error('fetch'); sends++; g = { n: g.n + 1, id: a[0].id, os: Object.assign({}, g.os, a[0].l[0].sig.os) }; return { [DEV]: g.n }; } return null; }); await hook(cx, 'bbbbbbbbbbbb', 'Android');
    await cx.addInitScript(() => { const t = setInterval(() => { if (window.Hikae) { Hikae.unpack = async x => x; clearInterval(t); } }, 1); }); await q.goto(u + '/seicho/#mikaesu'); await q.waitForSelector('#mikaesu .mk li'); await q.waitForTimeout(500);
    is('一覧：6問と、ほか3問', [await q.locator('#mikaesu > .mk li').count(), await q.locator('#mikaesu details .mk li').count()], [6, 3]); is('横にはみ出さない', await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); if (OUT) await q.locator('#mikaesu').screenshot({ path: OUT + '/1一覧.png' });
    await q.click('#mikaesu summary'); const b = q.locator('#mikaesu details .mk li', { hasText: '3人で 12こ' }).locator('button'); fail = 1; await b.click(); await q.waitForSelector('#mikaesu li .er'); is('送れない時は、押す前のまま', await b.textContent(), '合っていた'); if (OUT) await q.locator('#mikaesu').screenshot({ path: OUT + '/2失敗.png' }); fail = 0;
    await b.click(); await q.waitForSelector('#mikaesu .wt .st:has-text("直ります")'); is('1回だけ送る・開いた所は閉じない', [sends, await q.locator('#mikaesu details').getAttribute('open') !== null], [1, true]); if (OUT) await q.locator('#mikaesu').screenshot({ path: OUT + '/3送った.png' });
    // iPad でゲームを開いている間に届く
    await p.reload(); await p.waitForTimeout(700); await p.evaluate(() => document.querySelector('#go').click()); const until = async f => { for (let i = 0; i < 60; i++) { cur = await rec(); if (f(cur)) return true; await p.waitForTimeout(500); } return false; };
    is('iPadの記録が直る（元の答えは残る）', [await until(r => r.l[2][2] && r.z[2].r === 1), cur.l[2], cur.z[2].w, cur.l[0]], [true, [[], 1, 1, ['4']], 0, [['1108'], 0, 0, 0]]);
    kv = 1; await q.click('#re'); await q.waitForSelector('#mikaesu .ok .st:has-text("直しました")'); if (OUT) await q.locator('#mikaesu').screenshot({ path: OUT + '/4直った.png' });
    await q.locator('#mikaesu li.ok button').click(); await q.waitForSelector('#mikaesu .st:has-text("元に戻ります")'); is('元に戻すも届く', [await until(r => !r.l[2][2] && r.z[2].w === 1), cur.l[2]], [true, [['4'], 0, 0, 0]]);
    await q.goto('about:blank'); await q.goto(u + '/enkaku/'); is('リモコンから行ける', await q.locator('a[href="../seicho/#mikaesu"]').count(), 1); if (OUT) { await q.waitForTimeout(800); await q.evaluate(() => { document.getElementById('top').hidden = true; document.getElementById('old').hidden = false; }); await q.screenshot({ path: OUT + '/5くわしい設定.png' }); }
  } catch (e) { ng++; console.log('NG', String(e).slice(0, 700)); }
  await br.close(); sv.close(); console.log(ng ? 'NG ' + ng : 'OK'); process.exit(ng ? 1 : 0);
});
