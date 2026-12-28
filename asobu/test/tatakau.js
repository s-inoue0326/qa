// 点検用：地図を歩いて敵に会い、ふだんの戦いを自動で進める（pack_play.js・yagi_look.js・yomu_play.js・bouken.js から使う）
//   ans(問い, 選べる物)＝選ぶ答え。戻り値＝分かっていることの記録
module.exports = function (p, ans) {
  var K = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'], i = 0, L = { q: [], nobt: 0, write: 0, foes: 0, wide: 0 }, inB = false;
  var see = function () { return p.evaluate(function () {
    var v = function (q) { return [].some.call(document.querySelectorAll(q), function (e) { return e.offsetParent !== null; }); }, tx = function (q) { var e = document.querySelector(q); if (!e) return ''; e = e.cloneNode(true); e.querySelectorAll('rt').forEach(function (x) { x.remove(); }); return e.textContent; };
    return { ov: v('.ov button'), talk: !!document.querySelector('.talk'), ot: tx('.ov').replace(/\s/g, ''), end: !!document.querySelector('.yge'), ar: !!document.querySelector('.arena'), m: v('.cmd .g4 [data-m]:not([disabled])'), q: v('.cmd [data-q]:not([disabled])') || v('.cmd .kyp [data-y]:not([disabled])'), ky: v('.cmd .kyp [data-y]:not([disabled])'), h: v('.cmd [data-h]:not([disabled])'), b: v('.cmd [data-b]:not([disabled])'), n: v('.cmd [data-n]'), nx: v('#nx'), hold: !!document.querySelector('.cmd.hold'), wr: !!document.querySelector('.wr'), fd: !!document.querySelector('#fd'), bt: v('#bt'), hd: tx('.cmd .hd .grow'), qz: tx('.cmd .qz'), l: [].map.call(document.querySelectorAll('.cmd [data-q]:not([disabled])'), function (b) { return b.dataset.q; }), wide: document.documentElement.scrollWidth > innerWidth };
  }).catch(function () { return {}; }); };
  // 数字のボタンで答える（a＝答えの字。中の数を順に入れる）
  L.key = async function (a) { for (var n of String(a).match(/\d+(\.\d+)?/g) || []) { for (var d of n.split('').concat('決定')) await p.locator('.cmd [data-y="' + d + '"]').click({ timeout: 900 }).catch(function () {}); } };
  // stop(様子)＝true で止まる（'q' 問題が出た・'m' 技を選ぶ・'fd' 地図・'end' 終わりの画面 などを見る）
  L.run = async function (stop, ms) {
    for (var t = Date.now(); Date.now() - t < (ms || 60000);) {
      var c = await see(); if (c.ar && !inB) L.foes++; inB = !!c.ar; if (c.wide) L.wide++; if (c.wr) L.write++; if (stop(c)) return c;
      if (c.ov && !c.talk) await p.locator('.ov button').filter({ hasNotText: '🔊' }).last().click({ timeout: 700 }).catch(function () {});
      else if (c.talk) await p.locator('.talk').click({ timeout: 700 }).catch(function () {});
      else if (c.nx) await p.click('#nx', { timeout: 700 }).catch(function () {});
      else if (c.m) { if (!c.bt) L.nobt++; await p.locator('.cmd .g4 [data-m]:not([disabled])').first().click({ timeout: 700 }).catch(function () {}); }
      else if (c.hold) await p.waitForTimeout(150);
      else if (c.n) await p.locator('.cmd [data-n]').first().click({ timeout: 700 }).catch(function () {});
      else if (c.h) await p.click('.cmd [data-h]', { timeout: 700 }).catch(function () {});
      else if (c.b) await p.locator('.cmd [data-b]:not([disabled])').first().click({ timeout: 700 }).catch(function () {});
      else if (c.q) { if (c.ar && !c.bt) L.nobt++; var a = ans(c.qz, c.l, c); L.q.push(c.qz); await p.waitForTimeout(Math.min(2600, 700 + c.qz.length * 60)); if (c.ky) await L.key(a); else await p.locator('.cmd [data-q="' + a + '"]:not([disabled])').first().click({ timeout: 700 }).catch(function () {}); await p.waitForTimeout(150); }
      else if (c.ar) await p.locator('.arena').click({ position: { x: 150, y: 150 }, timeout: 700 }).catch(function () {});   // 演出を早送り
      else if (c.fd) { var k = K[i++ % 4]; await p.keyboard.down(k); await p.waitForTimeout(400); await p.keyboard.up(k); }
      await p.waitForTimeout(60);
    }
    throw new Error('自動の戦いが終わらない ' + JSON.stringify(await see()));
  };
  return L;
};
