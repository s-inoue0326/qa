// 始めたばかりの子で、紙の決まり（食べさせるまで遊べない）を大人が開けてから、地図へ出る。紙と関係の無い点検で使う：await require('./kamio.js')(p)
module.exports = async function (p) {
  await p.waitForSelector('#fd, .kmn'); if (await p.locator('#fd').count()) return; await p.click('#ot'); await require('./otona.js')(p); await p.waitForSelector('.ov .list button');
  var i = await p.evaluate(function () { return [].findIndex.call(document.querySelectorAll('.ov .list button'), function (b) { b = b.cloneNode(true); b.querySelectorAll('rt').forEach(function (e) { e.remove(); }); return /紙なしで始める/.test(b.textContent); }); });
  await p.locator('.ov .list button').nth(i).click(); await p.waitForSelector('#go:not([hidden])'); await p.click('#go'); await p.waitForSelector('#fd');
};
