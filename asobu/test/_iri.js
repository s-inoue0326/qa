// 点検用：取り込みページの入口（gakkou.js）が出たら、「ほかの勉強」を自動で選ぶ。入口より後ろだけを見る点検が使う： await require('./_iri.js')(p)
module.exports = p => p.addInitScript(() => { setInterval(() => { const b = document.querySelector('#s2:not([hidden]) .gkw[data-k="0"]'); if (b) b.click(); }, 40); });
