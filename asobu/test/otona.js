// 点検用：大人の方の確認（かけ算）に答える。ng＝わざとまちがえる
module.exports = async function (p, ng) {
  await p.waitForSelector('.otn'); var m = /(\d+) × (\d+)/.exec(await p.textContent('.otn')); for (var d of String(m[1] * m[2] + (ng ? 1 : 0))) await p.click('.otn [data-d="' + d + '"]'); await p.click('.otn [data-a="ok"]');
};
