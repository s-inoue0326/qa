// 点検用：地図を歩いて敵に会い、ふだんの戦いを自動で進める（pack_play.js・taiyo_look.js・yomu_play.js・bouken.js から使う）
//   ans(問い, 選べる物)＝選ぶ答え。戻り値＝分かっていることの記録
// にがての復習（fuku.js：ことば・九九）は、どの点検でも 正しい答えを入れて進む。問いの一覧（L.q）には入れない
var KY = require('../js/kyouka.js'), KT = null, sp = function (v) { return KY.plain(v).replace(/\s/g, ''); };
function nig(c) {
  if (!KT) { KT = []; ['kk01', 'kk02'].forEach(function (id) { for (var i = 0, x; (x = KY.again(id, id + ':' + i, Math.random)); i++) KT.push(x); }); } var z = sp(c.qz), m = /^([2-9])×([2-9])は/.exec(z); if (m && /ふくしゅう|もう一度/.test(c.hd)) return String(m[1] * m[2]);
  var x = KT.filter(function (v) { return z.indexOf(sp(v.q)) === 0 && c.l.indexOf(v.a) >= 0; })[0]; return x ? x.a : '';
}
module.exports = function (p, ans) {
  var K = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'], i = 0, L = { q: [], nobt: 0, write: 0, foes: 0, wide: 0 }, inB = false;
  var see = function () { return p.evaluate(function () {
    var v = function (q) { return [].some.call(document.querySelectorAll(q), function (e) { return e.offsetParent !== null; }); }, tx = function (q) { var e = document.querySelector(q); if (!e) return ''; e = e.cloneNode(true); e.querySelectorAll('rt').forEach(function (x) { x.remove(); }); return e.textContent; };
    return { ov: v('.ov button'), talk: !!document.querySelector('.talk'), ot: tx('.ov').replace(/\s/g, ''), end: !!document.querySelector('.yge'), ar: !!document.querySelector('.arena'), m: v('.cmd .g4 [data-m]:not([disabled])'), q: v('.cmd [data-q]:not([disabled])') || v('.cmd .kyp [data-y]:not([disabled])'), ky: v('.cmd .kyp [data-y]:not([disabled])'), h: v('.cmd [data-h]:not([disabled])'), b: v('.cmd [data-b]:not([disabled])'), n: v('.cmd [data-n]'), nx: v('#nx'), hold: !!document.querySelector('.cmd.hold'), wr: !!document.querySelector('.wr'), fd: !!document.querySelector('#fd'), bt: v('#bt'), hd: tx('.cmd .hd .grow'), qz: tx('.cmd .qz'), l: [].map.call(document.querySelectorAll('.cmd [data-q]:not([disabled])'), function (b) { return b.dataset.q; }), wide: document.documentElement.scrollWidth > innerWidth };
  }).catch(function () { return {}; }); };
  // 数字のボタンで答える（a＝答えの字。中の数を順に入れる）
  L.key = async function (a) { for (var n of String(a).match(/\d+(\.\d+)?/g) || []) { for (var d of (await p.locator('.cmd .hsn').count() ? n.split('').reverse() : n.split('')).concat('決定')) { await p.locator('.cmd [data-y="' + d + '"]').click({ timeout: 900 }).catch(function () {}); await p.waitForTimeout(80); } } };   // 間をあける：osu.js は、離れて0.05秒より前に同じボタンに触れ直した物を1回と見る（「66」が「6」になる）
  // 漢字を書く画面：選ぶ答え（ans）の漢字のうち、今の□の字を、お手本の線の通りに書いて「できた」を押す
  L.write1 = async function (c) {
    var nx = p.locator('.wr button:visible').filter({ hasText: 'つぎへ' }); if (await nx.count()) return nx.first().click({ timeout: 900 });   // 書いた後の結果
    if (!c.qz) {   // 受ける番の復習（fuku.js）：問いが無いので、画面が持つお手本（.mhn）の線の通りに書く
      var v = await p.locator('.wr .wb svg').boundingBox({ timeout: 900 }), S = await p.evaluate(function () { return [].map.call(document.querySelectorAll('.wr .mhn path'), function (e) { var n = e.getTotalLength(), o = []; for (var i = 0; i <= 12; i++) { var q = e.getPointAtLength(n * i / 12); o.push([q.x, q.y]); } return o; }); });
      for (var w of S) { for (var j = 0; j < w.length; j++) { await p.mouse.move(v.x + w[j][0] / 109 * v.width, v.y + w[j][1] / 109 * v.height); if (!j) await p.mouse.down(); } await p.mouse.up(); } await p.locator('.wr [data-w=ok]').click({ timeout: 900 }); return p.waitForTimeout(700);
    }
    if (L.wq !== c.qz) { L.wq = c.qz; L.q.push(c.qz); } var ks = String(ans(c.qz, c.l, c)).replace(/《.*?》/g, '').match(/[一-龠々]/g) || [], b = await p.locator('.wr .wb svg').boundingBox({ timeout: 900 });
    var l = await p.evaluate(async function (ks) { var b = [].slice.call(document.querySelectorAll('.wr .bx b')), i = Math.max(0, b.findIndex(function (e) { return e.classList.contains('on'); })), K = window.__K = window.__K || Kanji.load(await fetch('data/kanji.json').then(function (r) { return r.json(); })); return (K[ks[i]] || K[ks[0]]).s; }, ks);
    for (var s of l) { for (var i = 0; i < s.length; i++) { await p.mouse.move(b.x + s[i][0] / 109 * b.width, b.y + s[i][1] / 109 * b.height, { steps: i ? 3 : 1 }); if (!i) await p.mouse.down(); } await p.mouse.up(); } await p.locator('.wr [data-w=ok]').click({ timeout: 900 });
  };
  // stop(様子)＝true で止まる（'q' 問題が出た・'m' 技を選ぶ・'fd' 地図・'end' 終わりの画面 などを見る）
  L.run = async function (stop, ms) {
    for (var t = Date.now(); Date.now() - t < (ms || 60000);) {
      var c = await see(); if (c.ar && !inB) L.foes++; inB = !!c.ar; if (c.wide) L.wide++; if (c.wr) L.write++; if (stop(c)) return c;
      if (c.wr) { await L.write1(c).catch(function () {}); await p.waitForTimeout(150); continue; }
      if (c.ov && !c.talk) await p.locator('.ov button').filter({ hasNotText: '🔊' }).last().click({ timeout: 700 }).catch(function () {});
      else if (c.talk) await p.locator('.talk').click({ timeout: 700 }).catch(function () {});
      else if (c.nx) await p.click('#nx', { timeout: 700 }).catch(function () {});
      else if (c.m) { if (!c.bt) L.nobt++; await p.locator('.cmd .g4 [data-m]:not([disabled])').first().click({ timeout: 700 }).catch(function () {}); }
      else if (c.hold) await p.waitForTimeout(150);
      else if (c.n) await p.locator('.cmd [data-n]').first().click({ timeout: 700 }).catch(function () {});
      else if (c.h) await p.click('.cmd [data-h]', { timeout: 700 }).catch(function () {});
      else if (c.b) await p.locator('.cmd [data-b]:not([disabled])').first().click({ timeout: 700 }).catch(function () {});
      else if (c.q) { if (c.ar && !c.bt) L.nobt++; var fk = nig(c), a = fk || ans(c.qz, c.l, c); if (!fk) L.q.push(c.qz); await p.waitForTimeout(Math.min(2600, 700 + c.qz.length * 60)); if (c.ky) await L.key(a); else await p.locator('.cmd [data-q="' + a + '"]:not([disabled])').first().click({ timeout: 700 }).catch(function () {}); await p.waitForTimeout(150); }
      else if (c.ar) await p.locator('.arena').click({ position: { x: 150, y: 150 }, timeout: 700 }).catch(function () {});   // 演出を早送り
      else if (c.fd) { var k = K[i++ % 4]; await p.keyboard.down(k); await p.waitForTimeout(400); await p.keyboard.up(k); }
      await p.waitForTimeout(60);
    }
    throw new Error('自動の戦いが終わらない（最後の問題：' + L.q.slice(-3).join('／') + '） ' + JSON.stringify(await see()));
  };
  return L;
};
