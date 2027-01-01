// ボスとの戦いを、章ごとのボス10体×いろいろな大きさで写し、ボスの頭・体が、名前の札・ポーズ・にげる・問題の場所と重ならないかを見る
// [IDS=d1,d2] [SIZES=412x780,…] [ALL=1 書く画面まで進む] node asobu/test/boss_look.js . <出力先>
require('./tobasu.js');   // 始まりの物語は、全部とばす
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/boss_look', bad = 0; fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' }, V = /V = '(\?v=\d+)'/.exec(fs.readFileSync(ROOT + '/asobu/js/ui.js', 'utf8'))[1];
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { console.log('404', q.url); r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
var IDS = (process.env.IDS || 'd1,d2,d3,d4,d5,d6,d7,d8,d9,d10').split(','), SZ = (process.env.SIZES || '810x1080,1080x810,412x780,360x640,844x390').split(',').map(function (x) { return x.split('x').map(Number); });
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch();
  await Promise.all(SZ.map(async function (z) {
    for (var id of IDS) {   // 1体ごとに新しい入れ物で開く。使い回すと、前の戦いの記録の方が新しいため、save.js の歯止め（古い画面は書かずに開き直す）が働いて止まる
      var cx = await br.newContext({ viewport: { width: z[0], height: z[1] }, hasTouch: true, deviceScaleFactor: +process.env.DPR || 1 }), p = await cx.newPage(), T = z.join('x'); p.setDefaultTimeout(15000); p.on('pageerror', function (e) { bad++; console.log('ERR', T, e.message); });
      await p.goto(url); await p.waitForSelector('#go');
      await p.evaluate(async function (a) {
        var g = function (f) { return fetch('data/' + f).then(function (r) { return r.json(); }); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(77);
        s.hero.name = 'アオ'; s.hero.lv = 30; s.hero.w = 'w4'; s.friend = 'p3'; s.friends = ['p3']; s.hero.grade = 2; s.grade.kanji = 2; s.seen = { intro: 1, craft: 1, walk: 1, adv: 1, quiz: 1, type: 1, fuse: 1, def: 1 }; s.opt.nokami = 1; C.setMath(s, 2, 1); C.setKanji(s, 2, 0);
        s.live = { k: 'battle', v: a.v, n: 8, foes: [a.id], idx: 0, wild: false }; GameSave.use('main'); await GameSave.put(s);
      }, { id: id, v: V });
      await p.reload(); await p.click('#go'); await p.waitForSelector('.arena .tim', { timeout: 15000 }).catch(function () {}); await p.waitForTimeout(900); if (id === IDS[0]) await p.screenshot({ path: OUT + '/' + T + '_' + id + '_0.jpg', type: 'jpeg', quality: 85 });
      await p.waitForSelector('.cmd [data-m]'); await p.waitForTimeout(500); await p.screenshot({ path: OUT + '/' + T + '_' + id + '.jpg', type: 'jpeg', quality: 85 });
      var r = await p.evaluate(async function () {
        var im = document.querySelector('.u.foe img.on'), b = im.getBoundingClientRect(), c = document.createElement('canvas'), n = c.width = c.height = 100, x = c.getContext('2d'); x.drawImage(im, 0, 0, n, n); var d = x.getImageData(0, 0, n, n).data, l = n, t = n, R = 0, B = 0;
        for (var i = 0; i < n * n; i++) if (d[i * 4 + 3] > 128) { l = Math.min(l, i % n); R = Math.max(R, i % n); t = Math.min(t, i / n | 0); B = Math.max(B, i / n | 0); }
        var k = b.width / n, q = { l: b.left + l * k, r: b.left + (R + 1) * k, t: b.top + t * k, b: b.top + (B + 1) * k }, a = document.querySelector('.arena').getBoundingClientRect(), o = [], U = function (s) { return document.querySelector(s).getBoundingClientRect(); };
        ['#ps', '#bt', '#pE'].forEach(function (s) { var e = U(s), w = Math.min(e.right, q.r) - Math.max(e.left, q.l), h = Math.min(e.bottom, q.b) - Math.max(e.top, q.t); if (w > 3 && h > 3) o.push(s + ' ' + Math.round(w) + 'x' + Math.round(h)); });
        if (q.l < a.left - 1 || q.r > a.right + 1 || q.t < a.top - 1) o.push('はみ出し'); var f = U('.u.friend');
        return { t: Math.round((q.b - q.t) / a.height * 100), w: Math.round((q.r - q.l) / a.width * 100), o: o, h: Math.round(q.b - q.t), f: Math.round(f.height) };
      });
      console.log(T, id, '高さ', r.h, '画面の', r.t + '%', '幅', r.w + '%', '仲間の枠', r.f, r.o.join(' / ')); await cx.close();
    }
  }));
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('NG', e.message); process.exit(1); });
