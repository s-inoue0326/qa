// 変わった所のお知らせ（js/kawatta.js・data/kawatta.js）。 PLAYWRIGHT=… node asobu/test/kawatta.js <qaフォルダ> [写真の出力先]
// 一覧の書き方（文の長さ・ふりがな・絵の有無と重さ）→ 2日・3つまでの計算 → 本物の画面（出る・押すと進む・同じ日は1回・2日目・3日目・見直し・はみ出し）。画面を使わない時は ONLY=1
require('./tobasu.js');   // 始まりの物語は、全部とばす
process.env.KAWATTA = '1'; var fs = require('fs'), path = require('path'), http = require('http'), K = require('../js/kawatta.js'), L = require('../data/kawatta.js'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0, ids = {}; if (OUT) fs.mkdirSync(OUT, { recursive: true });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
function ng(s) { bad++; console.log('NG', s); }
function sec(s) { s = s.replace(/[一-龥々]+《([^》]+)》/g, '$1'); return s.replace(/[^ぁ-んァ-ヶー0-9]/g, '').replace(/[ゃゅょャュョ]/g, '').length / 6.5 + (s.match(/、/g) || []).length * 0.25 + (s.match(/[。！]/g) || []).length * 0.5; }   // densetsu.js と同じ見積もり
L.forEach(function (x) {
  if (!/^[a-z0-9_]+$/.test(x.id) || ids[x.id]) ng('id ' + x.id); ids[x.id] = 1; if (!/^\d{4}-\d\d-\d\d$/.test(x.d)) ng(x.id + ' 日付'); if (x.d > new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10)) ng(x.id + ' 先の日付（公開した日にする）'); if (x.who && !/^(big|small)$/.test(x.who)) ng(x.id + ' who');
  var t = x.t.replace(/[一-龥々]+《[ぁ-ん]+》/g, ''); if (/[一-龥々《》<>]/.test(t)) ng(x.id + ' ふりがな ' + t); if (/[一-龥々《》<>]/.test(x.s)) ng(x.id + ' 小さい子の文に漢字'); if (x.t.replace(/《[^》]*》|\s/g, '').length > 50) ng(x.id + ' 文が長い'); if (x.s.replace(/\s/g, '').length > 36) ng(x.id + ' 小さい子の文が長い');
  (x.la || []).forEach(function (s) { if (/[《》<>]/.test(s)) ng(x.id + ' la に《》は使えない ' + s); }); [].concat(x.wa || [], x.wa0 || []).forEach(function (b) { if (b.length !== 4 || b[0] < 0 || b[1] < 0 || b[0] + b[2] > 100 || b[1] + b[3] > 100) ng(x.id + ' 枠が絵の外 ' + b); }); if (!x.fin && !x.mae && !x.wa && !x.te && x.id !== 'issho') ng(x.id + ' 絵だけで伝わらない（mae か wa か te を付ける）');
  [x.t, x.s].forEach(function (s) { if (sec(s) > 9.5) ng(x.id + ' 声が長い ' + sec(s).toFixed(1) + '秒'); }); [x.ima].concat(x.mae || []).forEach(function (f) { var p = path.join(__dirname, '../img/kawatta', f); if (!fs.existsSync(p)) ng(x.id + ' 絵が無い ' + f); else if (fs.statSync(p).size > 61440) ng(x.id + ' 絵が重い ' + f); });
});
var A = ['a', 'b', 'c', 'd'].map(function (i) { return { id: i, d: '2026-12-29' }; }), s = {}, g = function (d) { var l = K.due(A, s, d); l.forEach(function (x) { K.saw(s, x, d); }); return l.map(function (x) { return x.id; }).join(''); };
is('1日目3つ・同じ日は1回・間があいても2日目は同じ3つ・残りは次の日・終わり', [g('2026-12-29'), g('2026-12-29'), g('2027-01-02'), g('2027-01-03'), g('2027-01-04'), g('2027-01-05')], ['abc', '', 'abc', 'd', 'd', '']);
is('公開の日の前・21日たった後・小学生だけ', [K.due(A, {}, '2026-12-28').length, K.due(A, {}, '2027-01-19').length, K.due([{ id: 'x', d: '2026-12-29', who: 'big' }], { small: {} }, '2026-12-29').length], [0, 0, 0]);
var u = {}; K.saw(u, A[0], '2026-12-29'); is('途中で閉じた日は、まだの物が次の日に出る', K.due(A, u, '2026-12-30').map(function (x) { return x.id; }), ['a', 'b', 'c']);
is('取り下げた物（fin）は、1日目を見た子の2日目だけ', [K.due([{ id: 'a', d: '2026-12-29', fin: 1 }], {}, '2026-12-30').length, K.due([{ id: 'a', d: '2026-12-29', fin: 1 }], u, '2026-12-30').length], [0, 1]);
// 本物の一覧で、いちばん新しい公開の日から毎日遊んだら、消える前に全部2日ずつ出るか。出し切る日数も書く（全部の端末の条件がそろった、いちばん多い子で見る）
(function () {
  var c0 = K.can, now = L.reduce(function (m, x) { return x.d > m ? x.d : m; }, ''); K.can = {}; L.forEach(function (x) { if (x.need) K.can[x.need] = function () { return true; }; });
  [false, true].forEach(function (sm) {
    var v = { small: sm }, n = 0, w = L.filter(function (x) { return !x.fin && x.who !== (sm ? 'big' : 'small'); }), first = {};
    for (var i = 0; i < 40; i++) { var day = new Date(Date.parse(now) + i * 864e5).toISOString().slice(0, 10), l = K.due(L, v, day); if (l.length) n = i + 1; l.forEach(function (x) { if (!first[x.id]) first[x.id] = i + 1; K.saw(v, x, day); }); }
    is((sm ? '小さい子' : '小学生') + '：消える前に全部2日ずつ出る（' + w.length + 'つ、' + n + '日で出し切る）', w.filter(function (x) { return (v.kw.m[x.id] || 0) !== K.DAYS; }).map(function (x) { return x.id; }), []); if (process.env.JUN) console.log(first);
  }); K.can = c0;
})();
if (process.env.ONLY) { console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0); }
var pw = require(process.env.PLAYWRIGHT || 'playwright'), MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
var srv = http.createServer(function (q, r) { var f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
srv.listen(0, async function () {
  br = await pw.chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', last = L.reduce(function (m, x) { return x.d > m ? x.d : m; }, ''), at = function (n) { return new Date(Date.parse(last + 'T10:00:00+09:00') + n * 864e5); };
  async function run(z, sm) {
    var v = z.split('x'), cx = await br.newContext({ viewport: { width: +v[0], height: +v[1] }, hasTouch: true, timezoneId: 'Asia/Tokyo' }), p = await cx.newPage(), k = z + (sm ? ' 小さい子' : ''), n = 0 ; if (process.env.HOU) K.can.houkoku = function () { return true; }; var want = K.due(L, sm ? { small: {} } : {}, last).length;
    p.setDefaultTimeout(15000); p.on('pageerror', function (e) { ng('ERR ' + k + ' ' + e.message); });
    var go = async function () { await p.reload(); await p.waitForSelector('#go'); await p.click('#go'); }, map = function () { return p.waitForSelector('#fd'); }, load = function () { return p.evaluate(function () { return GameSave.load(); }); };
    var look = async function (nm) {
      await p.waitForTimeout(1000); if (OUT) await p.screenshot({ path: OUT + '/' + z + (sm ? '_5' : '') + '_' + (++n) + '_' + nm + '.png' });
      var o = await p.evaluate(function () { var e = document.querySelector('.kw'), r = e.getBoundingClientRect(), b = e.querySelector('[data-nx]').getBoundingClientRect(), h = e.querySelector('.kw-t p'); return [e.scrollHeight - e.clientHeight > 1, e.scrollWidth - e.clientWidth > 1, r.top < 0 || r.bottom > innerHeight, b.bottom > innerHeight || b.right > innerWidth || b.height < 44, h.scrollWidth > h.clientWidth + 1, [].some.call(e.querySelectorAll('img'), function (i) { return !i.naturalWidth; })]; }); is(k + ' ' + nm + ' たて・横・外・ボタン・文のはみ出し、絵', o, [false, false, false, false, false, false]);
    };
    var see = async function (nm, m) { for (var i = 0; i < m; i++) { await p.waitForSelector('.kw'); await look(nm + (i + 1)); await p.click('.kw [data-nx]'); await p.waitForTimeout(150); } await map(); is(k + ' ' + nm + 'の後は、すぐ地図', await p.locator('.kw').count(), 0); };
    try {
      // HOU=1 … つないだ端末のまね（声で知らせるボタンのお知らせも出る）
      if (process.env.HOU) { K.can.houkoku = function () { return true; }; await p.addInitScript(function () { setInterval(function () { window.Houkoku = window.Houkoku || { start: function () {} }; window.Hikae = window.Hikae || {}; Hikae.cred = async function () { return { id: 'x' }; }; }, 20); }); }
      await p.addInitScript(function () { window.__say = []; if (window.speechSynthesis) speechSynthesis.speak = function (u) { __say.push(u.text); setTimeout(function () { if (u.onend) u.onend(); }, 60); }; });
      await require('./play.js')(p); await p.clock.install({ time: at(0) }); await p.clock.resume(); await p.goto(url); await p.waitForSelector('#go');
      var put = function (sec) { return p.evaluate(async function (a) {
        var j = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await j('rules.json'), GameRules, await j('town.json'), QuizKyouka), v = C.newSave(5); v.hero.name = 'アオ'; v.hero.grade = 3; v.hero.lv = 9; v.friend = 'p1'; v.friends = ['p1']; ['intro', 'walk', 'adv', 'craft', 'quiz', 'def'].forEach(function (q) { v.seen[q] = 1; }); v.pos = [21, 47]; v.playSec = a.sec; v.opt.nokami = true; if (a.sm) v.small = { age: 5, lv: {}, n: 0 }; await GameSave.put(v);
      }, { sm: sm, sec: sec }); };
      await put(30); await go(); await map(); await p.waitForTimeout(600); is(k + ' 始めたばかりの子には出ない', await p.locator('.kw').count(), 0);
      await put(5000); await go(); await p.waitForSelector('.kw'); await p.click('.kw [data-nx]', { delay: 0 }).catch(function () {}); await see('1日目', want).catch(async function (e) { throw e; });
      is(k + ' 声で読んだ', (await p.evaluate(function () { return __say.join(''); })).length > 20, true); is(k + ' 記録', Object.keys((await load()).kw.m).length, want);
      if (sm) { await put(5000); await p.reload(); await p.waitForSelector('#go'); await p.evaluate(function () { Object.defineProperty(navigator, 'userActivation', { configurable: true, value: { hasBeenActive: false } }); document.querySelector('#go').click(); }); await p.waitForSelector('.kw'); is(k + ' さわる前は、先に「みる」を押してもらう', await p.locator('.kw-0').count(), 1); await p.waitForTimeout(500); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_5_0_みる.png' }); await p.click('.kw-0 [data-nx]'); await see('みるの後', want); }
      await go(); await map(); await p.waitForTimeout(600); is(k + ' 同じ日は、もう出ない', await p.locator('.kw').count(), 0);
      await p.click('#set'); await p.click('#kwa'); await look('見直し'); for (var i = 0; i < want; i++) { await p.waitForTimeout(450); await p.click('.kw [data-nx]'); } await p.waitForTimeout(600); is(k + ' 見直しが終わる', await p.locator('.kw').count(), 0);
      await p.clock.setSystemTime(at(1)); await go(); OUT = OUT && ''; await see('2日目', want); var m3 = K.due(L, Object.assign(sm ? { small: {} } : {}, { kw: (await load()).kw }), at(2).toISOString().slice(0, 10)).length; await p.clock.setSystemTime(at(2)); await go(); if (m3) await see('3日目', m3); else { await map(); await p.waitForTimeout(500); is(k + ' 3日目は出ない', await p.locator('.kw').count(), 0); }
    } catch (e) { ng('とまった ' + k + ' ' + e.message.slice(0, 300)); await p.screenshot({ path: '/tmp/kawatta_x_' + z + '.png' }).catch(function () {}); } await cx.close();
  }
  var O0 = OUT, Z = (process.env.SIZES || '810x1010,1080x740,390x780,360x640,667x375').split(','); for (var z of Z) { OUT = O0; await run(z, false); OUT = O0; await run(z, true); }
  console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
});
