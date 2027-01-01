// 戦いの左上：「ホーム・ポーズ・メモ・太陽神のライオン・あと◯問」が、どの場面（技えらび・問題・ランプの後・受ける番・勝ち）でも重ならないか（本人 2027-01-01「隠れてます。」）
// 戦いを自動で進めながら、画面の中で0.1秒ごとに重なりを見る。[SIZES=768x954,1024x698] PLAYWRIGHT=… node asobu/test/memo_kasanari.js <qaフォルダ> <出力先> [boss,futsu]
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/memo_kasanari', only = (process.argv[4] || 'boss,futsu').split(','), bad = 0; fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' }, R = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/rules.json', 'utf8')), V = /V = '(\?v=\d+)'/.exec(fs.readFileSync(ROOT + '/asobu/js/ui.js', 'utf8'))[1], SIZES = (process.env.SIZES || '768x954,1024x698').split(',');
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
// 短い式・文章題・長い文章題（どれも選ぶ形）
var QS = [['8 ＋ 5 は？', '13', ['12', '13', '14']], ['132だい とまっています。47だい 出て いきました。のこりは 何だい？', '85だい', ['75だい', '85だい', '95だい']], ['3 × 6 は？', '18', ['15', '18', '21']]].map(function (a, i) { return [0, 0, { k: 'mk' + i, q: a[0], a: a[1], c: a[2], f: 'mk' + i, t: 'たし算' }]; });
function watch() {   // 画面の中で動く
  var S = window.__kasa = { ng: {}, seen: {}, memo: {}, far: {} }, nm = { 'ホーム': '#end', 'ポーズ': '#ps', 'メモ': '.mm.s:not(.op) [data-m=p]', 'ライオン': '.arena .ygi img', 'あと何問': '.arena .ygi b', 'HPの札': '.arena .plate', '答え': '.cmd .g4 button', '1行目': '.cmd .hd button' };
  setInterval(function () {
    var ar = document.querySelector('.arena'), cmd = document.querySelector('.cmd'), i, j, L = [], sc; if (!ar || !cmd || document.querySelector('.ov:not(.wr):not(:has(.wr)),.talk')) return;
    var tx = cmd.textContent; sc = document.querySelector('.wr') ? '受ける番' : cmd.querySelector('.qz .xp') ? '答えた後' : cmd.querySelector('.qz') ? /ついた！/.test((cmd.querySelector('.hd') || cmd).textContent) ? 'ランプの後の問題' : cmd.querySelector('.qn') ? '問題（一言あり）' : '問題' : cmd.querySelector('[data-m]') ? '技えらび' : /かった|勝/.test(tx) ? '勝ち' : 'そのほか'; S.seen[sc] = (S.seen[sc] || 0) + 1;
    Object.keys(nm).forEach(function (k) { [].forEach.call(document.querySelectorAll(nm[k]), function (e) { var r = e.getBoundingClientRect(), c = getComputedStyle(e); if (r.width < 4 || c.visibility === 'hidden' || +c.opacity < .1 || c.display === 'none') return; L.push([k, r]); }); });
    var m = L.filter(function (a) { return a[0] === 'メモ'; })[0], q = cmd.querySelector('.qz'); if (m) { S.memo[sc] = (S.memo[sc] || 0) + 1; if (q) { var b = cmd.getBoundingClientRect(); if (m[1].left < b.left || m[1].right > b.right || m[1].top < b.top || m[1].bottom > b.bottom || m[1].bottom > innerHeight) S.far[sc] = [m[1], b].map(function (x) { return [x.left, x.top, x.right, x.bottom].map(Math.round).join(','); }).join(' 箱 '); } }
    if (q) { var g = document.createRange(), M = m && m[1]; g.selectNodeContents(q); if (M) [].forEach.call(g.getClientRects(), function (r) { if (r.width > 2 && r.width < q.clientWidth && Math.min(r.right, M.right) - Math.max(r.left, M.left) > 2 && Math.min(r.bottom, M.bottom) - Math.max(r.top, M.top) > 4 && !(Math.abs(r.width - M.width) < 8 && Math.abs(r.left - M.left) < 8)) S.ng[sc + '：メモ と 問題の字'] = [r.left, r.top, r.right, r.bottom].map(Math.round).join(','); }); }
    for (i = 0; i < L.length; i++) for (j = i + 1; j < L.length; j++) { if (L[i][0] === L[j][0] || L[i][0] === 'ライオン' && L[j][0] === 'あと何問') continue; var a = L[i][1], c = L[j][1], w = Math.min(a.right, c.right) - Math.max(a.left, c.left), h = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top); if (w > 3 && h > (L[j][0] === 'ライオン' ? 10 : 3))   /* 喜んではねる時に、少しだけかするのは よい */ S.ng[sc + '：' + L[i][0] + ' と ' + L[j][0]] = Math.round(w) + 'x' + Math.round(h); }
  }, 100);
}
async function one(br, z, kind) {
  var T = z + ' ' + kind, vp = z.split('x').map(Number), cx = await br.newContext({ viewport: { width: vp[0], height: vp[1] }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', function (e) { bad++; console.log('NG', T, e.message); });
  var all = { ng: {}, seen: {}, memo: {}, far: {} }, shot = {}, pull = async function () { var S = await p.evaluate(function () { return window.__kasa; }).catch(function () {}); if (!S) return; for (var k in S) for (var n in S[k]) { var was = n in all[k]; all[k][n] = S[k][n]; if (!was) await p.screenshot({ path: OUT + '/' + z + '_' + kind + '_' + (k === 'ng' ? 'NG_' : k === 'far' ? 'far_' : k + '_') + n.replace(/[：（）\s]/g, '') + '.jpg', type: 'jpeg', quality: 80 }).catch(function () {}); } };
  try {
    var H = await require('./play.js')(p), L = require('./tatakau.js')(p, function () { return ''; }), id = kind === 'boss' ? R.boss.order[1] : 'e11'; await p.addInitScript(watch); await p.addInitScript(function (q) { window.__q = q; }, QS);
    await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.waitForSelector('#go');
    var put = function (lamp) { return p.evaluate(async function (a) {
      var g = function (f) { return fetch('data/' + f).then(function (r) { return r.json(); }); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = a.lamp ? await GameSave.load() : C.newSave(77);
      if (a.lamp) { s.live.B.lamp.ok = s.live.B.lamp.need; s.live.B.enemy.hp = Math.max(2, Math.round(s.live.B.enemy.hp / 6)); return GameSave.put(s); }
      C.setMath(s, 2, 1); C.setKanji(s, 3, 0); s.grade = { kanji: 3, from: 0 }; s.hero.kan = s.hero.kan || {}; C.initSub(s, 2); var t = Math.floor((Date.now() + 9 * 36e5) / 864e5); ['安', '意', '員', '医', '育'].forEach(function (k) { s.hero.kan[k] = { b: 1, due: t, day: '2026-12-01', n: 2, k: 2, t: 2, o: 2 }; });   // 受ける番に、漢字を書く画面を出す
      Object.assign(s.hero, { name: 'アオ', grade: 2, lv: 20, won: 1 }); s.friend = 'p3'; s.friends = ['p3']; s.ten = { 1: 1 }; s.clear = 8; s.told = 1; s.gate = 1; s.tale = { w: 1, i: 3, on: false, n: 0 }; s.ended = true; s.opt.nokami = 1; s.opt.mode = 'easy';
      s.seen = { intro: 1, craft: 1, walk: 1, adv: 1, quiz: 1, type: 1, fuse: 1, def: 1, cave: 1, home: 1, shop: 1 }; s.live = { k: 'battle', v: a.v, n: C.last, foes: [a.id], idx: 0, wild: a.k !== 'boss' }; await GameSave.put(s);
    }, { id: id, v: V, k: kind, lamp: lamp }); };
    var open = async function () { await p.reload(); await p.click('#go'); await p.waitForSelector('.arena'); };
    await put(); await open(); var n = 0, x, end = Date.now() + 200000, timer = true, loop = (async function () { while (timer) { await pull(); await new Promise(function (k) { setTimeout(k, 250); }); } })();
    while (Date.now() < end && n < 14) {
      x = await L.run(function (c) { return c.wr || c.q && !c.hold || c.fd || c.end; }, 60000); if (x.fd || x.end) break;
      if (x.wr) { await p.waitForTimeout(300); await H.write(); } else { await p.waitForTimeout(350); if (await p.locator('.mm.op').count()) await p.click('.mm [data-m=p]'); await p.waitForTimeout(350);   /* 紙が自分から開いたら、とじて見る */ n++; await H.quiz(n === 2 && kind !== 'boss'); } await p.waitForTimeout(150);
      if (n === 3 && kind === 'boss' && !x.wr) { await L.run(function (c) { return c.m || c.q || c.wr || c.fd; }, 60000); await put(true); await open(); }
    }
    await p.waitForTimeout(500); timer = false; await loop; await pull();
  } catch (e) { bad++; console.log('NG', T, String(e.message).slice(0, 500)); await p.screenshot({ path: OUT + '/' + z + '_' + kind + '_NG.jpg', type: 'jpeg' }).catch(function () {}); }
  var ng = Object.keys(all.ng).map(function (k) { return k + '（' + all.ng[k] + '）'; }), far = Object.keys(all.far).map(function (k) { return k + '：メモが問題の箱の外（' + all.far[k] + '）'; });
  if (!all.seen['受ける番']) ng.push('受ける番まで行っていない'); if (kind === 'boss' && !all.memo['ランプの後の問題']) ng.push('ランプの後の問題で、メモを見ていない'); if (!all.memo['問題']) ng.push('問題の場面でメモが出ていない');
  Object.keys(all.memo).forEach(function (k) { if (!/問題/.test(k)) ng.push(k + '：問題が無いのにメモが出ている'); });
  bad += ng.length + far.length; console.log(ng.length + far.length ? 'NG' : 'ok', T, '見た場面', Object.keys(all.seen).join('・'), ng.concat(far).length ? '\n   ' + ng.concat(far).join('\n   ') : ''); await cx.close();
}
srv.listen(0, async function () { var br = await pw.chromium.launch(), l = []; SIZES.forEach(function (z) { only.forEach(function (k) { l.push([z, k]); }); }); await Promise.all([1, 2, 3].map(async function () { for (var a; a = l.shift();) await one(br, a[0], a[1]); })); await br.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0); });
