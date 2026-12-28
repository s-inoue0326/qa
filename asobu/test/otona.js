// 点検用：大人の方の確認に答える。番号がまだ届いていない端末では、かけ算。届いている時は番号 pin（点検用の作り物）。ng＝わざとまちがえる
module.exports = async function (p, ng, pin) {
  await p.waitForSelector('.otn'); await p.waitForFunction(function () { return !/受け取っています/.test((document.querySelector('.otn p') || {}).textContent); }); var m = /(\d+) × (\d+)/.exec(await p.textContent('.otn')), v = m ? String(m[1] * m[2] + (ng ? 1 : 0)) : pin;
  for (var d of v) await p.click('.otn [data-d="' + d + '"]'); if (m) await p.click('.otn [data-a="ok"]');
  if (!ng) { await p.waitForSelector('.oya', { timeout: 800 }).catch(function () {}); await p.evaluate(function () { var d = document.querySelector('.oya details'); if (d) d.open = true; }); }   // 「そのほか」も開いておく
};
