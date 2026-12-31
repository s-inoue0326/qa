// 点検用：「どの 本の ページかな？」（toru.js の kiku）が出たら、「本じゃない プリント」を自動で選ぶ。本の事は見ない点検が使う： await require('./_hon.js')(p または cx)
module.exports = p => p.addInitScript(() => { setInterval(() => { const s = document.getElementById('hyg'), b = s && !s.hidden && [...s.querySelectorAll('.hyn')].pop(); if (b) b.click(); }, 40); });
