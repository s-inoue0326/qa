// 大人が届けた紙が、必ず全部届くか（中継の一覧は60こまで）：80ページ・途中で閉じる・iPadがしばらく開かれない・2人分・別の iPad・一覧から落ちる
// PLAYWRIGHT=… node asobu/test/todoke.js <qaフォルダ>　（中継・紙は作り物。中継の一覧は LIST こまで。並びは「番号の新しい順」と「送った順」の両方で見る）
const fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), LIST = 60;
let bad = 0, TAG = ''; const is = (k, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', TAG + k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); };
let dame = false, box = [], jun = 'id', seq = 0, cut = -1, FN = {}, most = 0;   // box＝中継の置き場
const why = x => !Array.isArray(x) || x.length !== 5 || x.some(t => typeof t !== 'string' || !t.trim() || /[<>]/.test(t)) ? '形' : new Set(x.slice(1, 4)).size < 3 ? '同じ選択肢' : x[0].length > 70 || x.slice(1, 4).some(t => t.length > 12) || x[4].length > 60 ? '長い' : '';
function api(m) {
  FN[m.fn] = (FN[m.fn] || 0) + 1;
  if (m.fn === 'toList') { const l = box.slice().sort(jun === 'id' ? (a, b) => a.p.id < b.p.id ? 1 : -1 : (a, b) => b.n - a.n); return { res: l.slice(0, LIST).map(x => x.p.id) }; }
  if (m.fn === 'toSave') { const p = m.args[0]; if (!/^t\d{6}[0-9a-f]{6}$/.test(p.id) || !/^\d{4}-\d\d-\d\d$/.test(p.d) || !(p.g >= 1 && p.g <= 6) || !p.t || p.t.length > 24 || p.q.some(why)) return { err: '問題の形が違います ' + JSON.stringify(p).slice(0, 300) }; if (dame && /^chi5:(uke|tano)/.test(p.t)) return { err: '問題の形が違います' }; if (cut === 0) { cut = -1; return { err: 'BUSY' }; } if (cut > 0) cut--; box = box.filter(x => x.p.id !== p.id).concat([{ p, n: ++seq }]); return { res: 1 }; }
  if (m.fn === 'toGet') return { res: m.args[0].map(i => (box.filter(x => x.p.id === i)[0] || {}).p).filter(Boolean) };
  return { err: '使えない操作 ' + m.fn };
}
const srv = http.createServer((q, r) => {
  if (q.url === '/api') { let b = ''; q.on('data', c => b += c).on('end', () => { const o = api(JSON.parse(b)); if (!o) return q.socket.destroy(); r.end(JSON.stringify(o)); }); return; }
  if (q.url === '/') return r.writeHead(200, { 'content-type': 'text/html' }) && r.end('<meta charset="utf-8"><script src="/asobu/js/kyouka.js"></script><script src="/asobu/js/quiz.js"></script><script src="/asobu/js/pack.js"></script>');
  fs.readFile(path.join(ROOT, q.url.split('?')[0]), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(b); });
});
(async () => {
  await new Promise(k => srv.listen(0, k)); const base = 'http://127.0.0.1:' + srv.address().port, br = await pw.chromium.launch();
  for (jun of ['id', 'okuri']) {
    TAG = (jun === 'id' ? '［番号の順］' : '［送った順］'); box = []; cut = -1; FN = {}; let T = 0;
    const dev = async (id, g) => { const cx = await br.newContext(); let p; const open = async () => { p = await cx.newPage(); p.on('pageerror', e => { bad++; console.log('ERR', e.message); }); await p.addInitScript(t => { const D = Date, N = D.now.bind(D); window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(N() + t); } static now() { return N() + t; } }; }, T); await p.goto(base + '/');
      await p.evaluate(([id, g]) => { window.Hikae = { cred: async () => ({}), me: async () => ({ id }), call: async (fn, args) => { const j = JSON.parse(await (await fetch('/api', { method: 'POST', body: JSON.stringify({ fn, args }) })).text()); if (j.err) throw new Error(j.err); return j.res; } }; if (g) Pack.dare = async () => g; }, [id, g]); };
      const o = { open, close: () => p.close(), sync: async () => { await open(); const r = await p.evaluate(() => Pack.sync().then(r => r, e => ({ err: String(e.message || e) }))); await p.close(); return r; },
        add: async (l) => { await open(); await p.evaluate(l => Pack.add(l), l); await p.close(); }, has: async g => { await open(); const r = await p.evaluate(async g => { await Pack.own(); return Pack.all().filter(x => x.g === g && /^p/.test(x.t)).map(x => x.t); }, g); await p.close(); return r; },
        raw: async () => { await open(); const r = await p.evaluate(async () => { const o = await Pack.own(); return { packs: o.packs.length, all: Pack.all().length, chi: Pack.chi().length, hon: Pack.hons().length, had: Object.keys(o.had || {}).length }; }); await p.close(); return r; } }; return o; };
    const hex = (a, i) => a + ('0000' + i.toString(16)).slice(-5), pk = (g, i, o) => Object.assign({ id: 't270102' + hex(String(g), i), d: '2027-01-02', g, t: 'p' + g + '-' + i, n: 1, q: [[(i + 20) + ' ＋ ' + g + ' は？', String(i + 20 + g), String(i + 30 + g), String(i + 11), '考える。']] }, o), rng = (n, f) => Array.from({ length: n }, (_, i) => f(i)), uniq = l => new Set(l).size;
    const oya = await dev('aaaaaaaaaa01', 0), A = await dev('bbbbbbbbbb02', 1 << 2), B = await dev('cccccccccc03', 1 << 3 | 1);
    // 1. 小2に80ページ。iPadは まだ開かない。途中で電波が切れて閉じる
    await oya.add(rng(80, i => pk(2, i))); cut = 10; is('途中で切れた', !!(await oya.sync()).err, true); let r = await oya.sync(); is('1度に送るのは32ページまで。残りは この端末に待つ', [r.mada, box.filter(x => /^p2/.test(x.p.t)).length], [48, 32]);
    for (let i = 0; i < 3; i++) { T += 6 * 36e5; r = await oya.sync(); } is('開かない間、何度見ても、ふえない・へらない', [r.mada, uniq(box.filter(x => /^p2/.test(x.p.t)).map(x => x.p.t))], [48, 32]); is('まだ一覧に全部ある（落ちていない）', box.length <= LIST, true); is('読み取りは使っていない', FN.toMake || 0, 0);
    // 2. iPadが開くたびに、続きが届く
    let n = 0; for (; n < 12; n++) { await A.sync(); T += 6e5; r = await oya.sync(); T += 6e5; if (!r.mada) break; } await A.sync(); const l = await A.has(2); is('80ページ 全部 届く・二重にならない', [l.length, uniq(l)], [80, 80]); is('開いた回数は4回まで', n < 4, true); is('あと0ページ', (await oya.sync()).mada, 0);
    const a0 = await A.raw(); is('受け取りのしるしは、宿題にも5歳の紙にも本にも出ない', [a0.all, a0.chi, a0.hon], [80, 0, 0]);
    // 3. 小3の別の iPad は、ずっと開いていない。小3に20ページ・5歳に5ページ。その後、ほかの紙が70こ増えて、一覧から落ちる
    T += 36e5; await oya.add(rng(20, i => pk(3, i, { d: '2027-01-02' })).concat(rng(5, i => pk(6, i, { t: 'chi5:ten:' + (i > 2 ? 2 : i), q: [['1と 2では、大きいのは どれ？', '2', '1', '0', '絵の 問題です。']] })))); await oya.sync(); await A.sync(); T += 864e5; box = box.concat(rng(70, i => ({ p: pk(2, 500 + i, { id: 't270104' + hex('7', i), d: '2027-01-04', w: 1, t: 'jibun' + i }), n: ++seq })));
    await B.sync(); is('一覧から落ちて、はじめは届かない（中継の限り）', (await B.has(3)).length < 20, true);
    for (n = 0; n < 8; n++) { T += 4 * 36e5; await oya.sync(); await B.sync(); } const b = await B.has(3), rb = await B.raw(); is('開いた後に、送り直しで 全部 届く・二重にならない', [b.length, uniq(b)], [20, 20]); is('5歳の紙も全部（中身が同じ2まいも）', rb.chi, 5);
    for (n = 0; n < 3; n++) { T += 6 * 36e5; await A.sync(); await oya.sync(); } is('5歳の紙も、前に受け取った iPad で二重にならない', (await A.raw()).chi, 5); const a = await A.has(3), a2 = await A.has(2); is('前に受け取った iPad では、送り直しが二重にならない', [a.length, uniq(a), a2.length], [20, 20, 80]);
    const sv = FN.toSave; for (n = 0; n < 5; n++) { T += 12 * 36e5; await A.sync(); await B.sync(); await oya.sync(); } is('全部届いた後は、送り続けない', FN.toSave - sv <= 3, true); console.log('   toSave', FN.toSave, '紙', 105, '置き場', box.length);
    // 5. 中継が「受け取り」の形を通さない時でも、毎日開く子には全部届く。受け取りの無いまま10日 開かない子にも、開いた後に全部届く
    for (const mode of ['通さない', '開かない']) {
      const keep = box; box = []; dame = mode === '通さない'; const o2 = await dev('dddddddddd0' + (dame ? 4 : 5), 0), E = await dev('eeeeeeeeee0' + (dame ? 6 : 7), 1 << 2); await o2.add(rng(80, i => pk(2, 3000 + i))); let d = 0;
      if (dame) for (; d < 6; d++) { await o2.sync(); await E.sync(); T += 25 * 36e5; } else { for (; d < 10; d++) { await o2.sync(); T += 25 * 36e5; } for (d = 0; d < 14; d++) { await E.sync(); T += 3 * 36e5; await o2.sync(); T += 3 * 36e5; } }
      await E.sync(); const z = await E.has(2); is(mode + '：全部届く・二重にならない', [z.length, uniq(z)], [80, 80]); dame = false; box = keep;
    }
    // 4. 2人に80ページと40ページを、同じ日に
    const T0 = T; await oya.add(rng(80, i => pk(2, 1000 + i)).concat(rng(40, i => pk(3, 1000 + i)))); r = await oya.sync(); const fly = box.filter(x => / ＋ /.test(x.p.q[0][0]) && /-10\d\d$/.test(x.p.t)).map(x => x.p.g); is('2人分：どちらの分も、はじめから届く', [fly.filter(g => g === 2).length, fly.filter(g => g === 3).length > 0], [32, true]);
    for (n = 0; n < 20; n++) { T += 12e5; if (n % 2) await A.sync(); else await B.sync(); r = await oya.sync(); if (!r.mada) break; } for (let i = 0; i < 20; i++) { T += 4 * 36e5; await A.sync(); await B.sync(); await oya.sync(); } const c = (await A.has(2)).filter(t => /-10\d\d$/.test(t)), e = (await B.has(3)).filter(t => /-10\d\d$/.test(t)); is('2人分：全部届く・二重にならない', [c.length, uniq(c), e.length, uniq(e)], [80, 80, 40, 40]); void T0;
  }
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
