// node asobu/test/shots.js <qaフォルダ> <出力先> … 実際のブラウザで最初からボスまで遊び、iPad縦・横・スマホの写真を撮る。画面の崩れも調べる
var fs = require('fs'), path = require('path'), http = require('http');
var pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_shots'; fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function solve(q) { var m = (q.match(/\d+/g) || []).map(Number); return /いくつ/.test(q) ? String(10 - m[0]) : /＋/.test(q) ? String(m[0] + m[1]) : /−/.test(q) ? String(m[0] - m[1]) : /×/.test(q) ? String(m[0] * m[1]) : null; }
var A = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/town.json', 'utf8'));
var SIZES = [['iPad縦', 820, 1180], ['iPad横', 1180, 820], ['スマホ', 390, 844], ['スマホ横', 844, 390]], bad = 0;
function check() { // はみ出し・小さいボタン・ボタンどうしの重なり・見えている漢字
  var o = [], W = innerWidth, top = Array.prototype.slice.call(document.querySelectorAll('.ov')).pop() || document.getElementById('app');
  var bs = Array.prototype.slice.call(top.querySelectorAll('button')).map(function (b) { return [b, b.getBoundingClientRect()]; }).filter(function (x) { return x[1].width; });
  bs.forEach(function (x) { var r = x[1], n = x[0].textContent.trim() || x[0].getAttribute('aria-label'); if (r.left < -1 || r.right > W + 1) o.push('横はみ出し:' + n); if (r.width < 43.5 || r.height < 43.5) o.push('小さい:' + n + Math.round(r.width) + 'x' + Math.round(r.height)); if (!x[0].classList.contains('bdg') && (x[0].scrollWidth > x[0].clientWidth + 2 || x[0].scrollHeight > x[0].clientHeight + 3)) o.push('文字切れ:' + n); });
  for (var i = 0; i < bs.length; i++) for (var j = i + 1; j < bs.length; j++) { var a = bs[i][1], b = bs[j][1], w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (w > 3 && h > 3 && !bs[i][0].closest('.scr') === !bs[j][0].closest('.scr')) o.push('重なり:' + (bs[i][0].textContent || bs[i][0].dataset.n) + '×' + (bs[j][0].textContent || bs[j][0].dataset.n)); }
  document.querySelectorAll('.plate b').forEach(function (b) { var r = document.createRange(); r.selectNodeContents(b); if (r.getBoundingClientRect().width > b.getBoundingClientRect().width + 0.05) o.push('名前切れ:' + b.textContent); });
  if (!document.querySelector('.ad')) { var k = document.body.innerText.match(/[\u4e00-\u9fff]+/); if (k) o.push('漢字:' + k[0]); } return o;
}
var cur; (async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch({ executablePath: process.env.CHROME || undefined });
  var only = process.argv[4]; for (var z of SIZES.filter(function (x) { return !only || x[0] === only; })) {
    var cx = await br.newContext({ viewport: { width: z[1], height: z[2] }, deviceScaleFactor: 1, hasTouch: true }), p = await cx.newPage(), n = 0, T0 = Date.now(); p.setDefaultTimeout(8000); cur = p;
    p.on('pageerror', function (e) { bad++; console.log('ERR', z[0], e.message); }); p.on('response', function (r) { if (r.status() >= 400) { bad++; console.log('404', r.url()); } });
    var shot = async function (k) { var c = await p.evaluate(check); if (c.length) { bad++; console.log('?', z[0], k, c.join(' / ')); } await p.screenshot({ path: OUT + '/' + z[0] + '_' + ('0' + ++n).slice(-2) + k + '.jpg', type: 'jpeg', quality: 80 }); };
    var talkAll = async function () { while (await p.locator('.talk').count()) { await p.waitForTimeout(270); await p.locator('.talk').click({ timeout: 2000 }).catch(function () {}); } };
    await p.exposeFunction('bare', function (k) { bad++; console.log('? 見た目の指定がない:', z[0], k); });
    await p.addInitScript(function () { var seen = {}; new MutationObserver(function (l) { l.forEach(function (m) { if (!m.target.classList || !m.target.classList.contains('arena')) return; m.addedNodes.forEach(function (n) { if (n.nodeType !== 1 || !n.isConnected || seen[n.className]) return; if (getComputedStyle(n).position === 'static') { seen[n.className] = 1; window.bare(n.className + ' ' + n.textContent.slice(0, 12)); } }); }); }).observe(document, { childList: true, subtree: true }); });   // 戦いの画面に出す物（技名の帯など）が、飾りなしで出ていないか
    await p.goto(url); await p.waitForSelector('#go'); await p.waitForTimeout(400); await shot('はじめ'); await p.click('#go'); for (var sc = 0; sc < A.story.intro.length; sc++) { await p.waitForTimeout(700); await shot('おはなし' + (sc + 1)); await p.locator('.story .talk').click(); }
    await p.waitForSelector('#kok'); await shot('どっち'); if (process.env.GIRL) { await p.click('[data-w=girl]'); await p.waitForSelector('.dnc'); await shot('おんなのこ'); await p.click('[data-v=ballet]'); await p.click('[data-v=half]'); await p.waitForSelector('.dnc'); await p.locator('.scr').evaluate(function (e) { e.scrollTop = 99999; }); await shot('きせかえ'); await p.click('[data-v=y2k]'); await p.click('[data-v=twin5]'); } await p.click('#kok');
    await p.waitForSelector('.kana'); await shot('なまえ'); await p.click('[data-a=ok]'); await p.waitForSelector('[data-f]'); await p.click('[data-f=p1]'); await shot('なかまえらび'); await p.click('#ok');
    await p.waitForSelector('#fd'); await p.waitForTimeout(500); await shot('ちず');
    var seen = {}, once = async function (k) { if (!seen[k]) { seen[k] = 1; await shot(k); } };
    async function fight(node) {               // 1回の戦い。勝っても、負けて石へ戻っても、歩く画面に出たら終わり
      for (var g = 0; g < 600; g++) {
        if (await p.locator('#fd').count()) return;
        if (await p.locator('.talk').count()) { await once(await p.locator('.u.hero.out').count() ? 'まけた' : 'たたかいのはなし'); await talkAll(); continue; }
        if (await p.locator('#nx').count()) { await once(node === 7 ? 'ボスにかった' : 'かった'); await p.click('#nx').catch(function () {}); await p.waitForTimeout(150); continue; }
        if (await p.locator('.cmd [data-n]').count()) { await once('もんだいの こたえ'); await p.click('[data-n]').catch(function () {}); continue; }
        if (await p.locator('.cmd [data-q]:not([disabled])').count()) { await once('もんだい'); var qa = await p.textContent('.qz').catch(function () { return ''; }), qr = solve(qa); if (qr) await p.locator(seen['もんだいの こたえ'] ? '[data-q="' + qr + '"]' : '[data-q]:not([data-q="' + qr + '"])').first().click({ timeout: 800 }).catch(function () {}); continue; }
        if (await p.locator('.u.out').count()) await once('たおれた');
        var big = await p.locator('.say.big').count(), en = p.locator('.cmd [data-m]:not([disabled])');
        if (await p.locator('.cmd [data-g=guard]:not([disabled])').count()) {
          await once('うけるかよけるか'); var w = !seen['ガード'] ? 'guard' : !seen['よける'] ? 'dodge' : 'guard'; await p.evaluate(function (b) { Clock.boost = b; }, seen['よける'] ? 5 : 1); await p.click('[data-g=' + w + ']').catch(function () {});
          if (w === 'dodge') { var ok = await p.waitForSelector('.tim.hot', { timeout: 9000 }).catch(function () {}); if (ok) { await once('よける'); await p.evaluate(function () { new MutationObserver(function (l, o) { if (document.querySelector('.num.dg')) { o.disconnect(); setTimeout(function () { Clock.pause(true); }, 230); } }).observe(document.querySelector('.arena'), { childList: true }); }); await p.locator('.tim').dispatchEvent('pointerdown'); await p.waitForSelector('html.paused', { timeout: 3000 }).catch(function () {}); await once('よけた'); await p.evaluate(function () { Clock.pause(false); }); } }
          else if (!seen['ガード']) { await p.waitForSelector('.num.dn', { timeout: 4000 }).catch(function () {}); await once('ガード'); } continue;
        }
        if (await en.count()) {
          var hero = await p.locator('[data-m=sumidashi]').count(); await once((node === 7 ? 'ボス' : '') + (hero ? 'えらぶ主人公' : 'えらぶ仲間')); if (hero && big) await once('おおわざ予告'); await p.evaluate(function (b) { Clock.boost = b; }, seen['よける'] ? 5 : 1);
          var ids = await en.evaluateAll(function (b) { return b.map(function (x) { return x.dataset.m; }); }), best = ids.filter(function (i) { return i !== 'shitsujun'; }).pop(); await p.click('[data-m=' + best + ']').catch(function () {}); if (!hero) { if (!seen['こうげき']) { await p.waitForTimeout(420); await once('こうげき'); } }
        } else await p.waitForTimeout(60);
      }
      throw new Error('戦いが終わらない');
    }
    // 目的の画面 sel が出るまで歩く。とちゅうで急に出会ったら戦う
    var reach = async function (key, sel, node) { for (var g = 0; g < 30; g++) { await p.waitForSelector('#fd'); await talkAll(); await toNext(key); await p.waitForSelector(sel + ',.arena,#fd'); if (await p.locator(sel).count()) return; if (await p.locator('.arena').count()) await fight(node); } throw new Error('着かない ' + key); };
    var goal = function () { return p.waitForFunction(function () { return window.Walk && Walk.now && Walk.now.canvas === document.querySelector('#fd') && { id: Walk.now.goal && Walk.now.goal.id }; }).then(function (h) { return h.jsonValue(); }).then(function (x) { return x.id; }); };
    var toNext = async function (key) {
      var id = await p.evaluate(function () { return Walk.now && Walk.now.goal && Walk.now.goal.id; });
      for (var g = 0; g < 200; g++) {
        if (!await p.locator('#fd').count()) return; if (await p.locator('.talk').count()) { await once('はなし' + key); await talkAll(); continue; } if (/たたかう？/.test(await p.locator('.ov .ah').first().textContent({ timeout: 50 }).catch(function () { return ''; }))) { await once('つよいあいて'); await p.locator('.ov .go').click(); await p.waitForTimeout(150); continue; } if (await p.locator('.bang').count()) await once('びっくり'); if (await p.locator('.ov .go').count()) return;
        var q = await p.evaluate(function () { var w = Walk.now; if (!w || !w.idle()) return null; var h = w.hint(), b, r, m; for (var i = Math.min(h.length, 6) - 1; i >= 0; i--) { b = w.screen(h[i][0], h[i][1]); if (document.elementFromPoint(b[0], b[1]) === w.canvas) return b.slice(0, 2); } var e = w.goal; if (!e) return null; m = (e.block || [e.at])[0]; b = w.screen(m[0], m[1]); return document.elementFromPoint(b[0], b[1]) === w.canvas ? b.slice(0, 2) : 'pad' + (m[0] > w.pos()[0] ? 'right' : m[0] < w.pos()[0] ? 'left' : m[1] < w.pos()[1] ? 'up' : 'down'); });
        if (process.env.DBG) console.log(JSON.stringify(q), JSON.stringify(await p.evaluate(function () { var w = Walk.now; return w && [w.pos(), w.goal && w.goal.id, w.hint().slice(0, 3)]; })));
        if (typeof q === 'string') { var d = p.locator('[data-d=' + q.slice(3) + ']'); await d.dispatchEvent('pointerdown', {}, { timeout: 500 }).catch(function () {}); await p.waitForTimeout(120); await d.dispatchEvent('pointerup', {}, { timeout: 500 }).catch(function () {}); }
        else if (q) { await p.mouse.click(q[0], q[1]); if (key && !seen['あるく' + key]) { await p.waitForTimeout(170); await once('あるく' + key); } }
        await p.waitForTimeout(50);
      }
      throw new Error('たどりつけない ' + id);
    };
    for (var node = 0; node < 8; node++) {
      await p.waitForSelector('#fd'); await talkAll(); if (await p.locator('.ov .go').count()) { await once('10ぷん'); await p.locator('.ov button').nth(1).click(); }
      if (node === 7) { await toNext(8); await p.evaluate(function () { Clock.boost = 1; }); await p.waitForSelector('.tim img'); await p.waitForTimeout(400); await once('ボスとうじょう'); await p.waitForSelector('.cmd [data-q]'); await p.click('#ps'); await once('とめる'); await p.locator('.ov .go').click(); }
      else if (A.nodes[node].foes == null) await reach(node + 1, node === 3 ? '[data-b]' : '.wall', node);
      if (node === 1 || node === 5) { await p.waitForSelector('.wall'); await once('ほる'); for (var i = 0, k = 0; k < 6; i++) { var b = p.locator('.wall button[aria-label=クサ]:not([disabled])').first(); await b.dispatchEvent('pointerdown'); if (k === 2) await once('ほっている'); await b.dispatchEvent('pointerdown'); k++; if (k === 3 && node === 1) { await p.click('#bk'); await p.waitForSelector('#fd'); await reach('', '.wall', node); if (!/あと 3こ/.test(await p.textContent('#lf'))) { bad++; console.log('NG ほるの続き'); } } } await p.waitForSelector('.ov .go'); await once('ほった'); await p.locator('.ov .go').click(); }
      else if (node === 3) {
        await p.waitForSelector('[data-b]'); await shot('たてるまえ'); await p.locator('[data-b]:not([disabled])').first().click(); await p.waitForSelector('.plot'); await p.waitForSelector('.talk'); await talkAll(); await shot('たてるはじめ'); await p.click('#ok'); if (!await p.locator('.plot').count()) { bad++; console.log('NG たりないのに建った'); } var bx = await p.locator('.plot').boundingBox(); await p.mouse.click(bx.x + bx.width / 2, bx.y + bx.height * 0.6); await p.waitForTimeout(80); await shot('たてている'); await p.click('#tn'); await shot('まわした'); await p.click('#tp'); await shot('うえから'); await p.click('#tp'); await p.click('#sm'); await shot('おてほん'); await p.click('#ok'); await p.waitForSelector('#tg'); await p.waitForTimeout(300); await shot('なかまになった'); await p.click('#tg'); await p.waitForSelector('#fin'); await p.locator('.scr').evaluate(function (e) { e.scrollTop = 99999; }); await shot('しま'); await p.click('#fin'); await p.waitForTimeout(100); if (await p.locator('.ov button').count()) await p.locator('.ov button').nth(1).click();
      } else for (var fo = 0; fo < A.nodes[node].foes.length;) {      // 負けたときや、急に出会ったときは、同じ相手へもう一度
        if (await p.locator('.arena').count()) await fight(node); await p.waitForSelector('#fd'); await p.waitForTimeout(150); if (node === 7 && await p.locator('.talk').count() && !await p.locator('.toast').count()) break;
        await talkAll(); if (await goal() !== 'n' + (node + 1) + 'abc'[fo]) { fo++; if (fo >= A.nodes[node].foes.length) break; } await toNext((node + 1) + (fo ? 'の' + (fo + 1) : '')); await p.waitForSelector('.arena,#fd');
      }
      if (node === 7) { await p.waitForSelector('.talk', { timeout: 3000 }).then(function () { return shot('おわり'); }, function () { bad++; console.log('NG おわりの話'); }); await talkAll(); }
    }
    await p.waitForSelector('#fd'); await p.waitForTimeout(300); await shot('ちずクリア'); await p.evaluate(async function () { var s = await GameSave.load(); s.pos = [22, 32]; s.coin = 150; s.pot = 2; s.hurt = { hero: 9 }; await GameSave.put(s); }); await p.reload(); await p.click('#go'); await p.waitForSelector('#pt'); await p.waitForTimeout(400); await shot('まちのおみせ'); await p.click('#pt'); await shot('くすり'); await p.locator('.ov .go').click(); await p.keyboard.press('ArrowRight', { delay: 200 }); await p.waitForSelector('.talk,#bp'); await talkAll(); await p.waitForSelector('#bp'); await shot('おみせ'); await p.locator('[data-c]:not([disabled])').first().click().catch(function () {}); if (await p.locator('.ov .go').count()) await p.locator('.ov .go').click(); await p.waitForTimeout(300); await shot('かった そうび'); await p.click('#bk'); await p.waitForSelector('#fd'); await p.waitForTimeout(300); await talkAll(); await p.click('#ov'); await p.waitForTimeout(200); await shot('ちずぜんたい'); await p.locator('.ov .go').click(); await p.click('#dic'); await p.waitForTimeout(200); await shot('ずかん'); await p.click('[data-t=move]'); await shot('わざ'); await p.click('[data-t=type]'); await shot('いろ'); await p.click('#bk'); await p.click('#set'); await p.click('#ad'); await shot('せってい'); await p.locator('.adw').scrollIntoViewIfNeeded(); await shot('きろく');
    var info = await p.evaluate(async function () { var d = await indexedDB.databases(); return { ls: Object.keys(localStorage), db: d.map(function (x) { return x.name; }) }; }); await p.reload(); await p.waitForSelector('#go'); await p.waitForTimeout(300); await shot('はじめ記録あり'); var vis = await p.evaluate(function () { return Array.prototype.every.call(document.querySelectorAll('.title button'), function (b) { var r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; }); }); if (!vis) { bad++; console.log('NG はじめの画面のボタンが切れている'); } await p.click('#who'); await shot('だれ'); await p.locator('.ov .go').click(); var ct = await p.textContent('#go'); if (ct !== 'つづきから' || info.ls.length || info.db.join() !== 'kids_save') { bad++; console.log('NG 保存', ct, JSON.stringify(info)); }
    console.log(z[0], '通し', Math.round((Date.now() - T0) / 1000) + '秒', JSON.stringify(info)); await cx.close();
  }
  await br.close(); srv.close(); console.log(bad ? '要確認 ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(async function (e) { console.log('とまった', e.message.split('\n')[0], e.stack.split('\n').filter(function (l) { return /shots/.test(l); })[0]); if (cur) await cur.screenshot({ path: OUT + '/_とまった.jpg', type: 'jpeg' }).catch(function () {}); process.exit(1); });
