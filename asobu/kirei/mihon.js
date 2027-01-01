// 見本の入口。言葉と見る所。保存はしない
(async function () {
  'use strict';
  var KIND = { ろく: '記録であやしい字', ひつじ: '記録であやしい字', かぎ: '濁音', おちゃ: '小さい字', らっぱ: '小さい字・半濁音', パン: 'カタカナ' };
  var T = Han.load(window.TEN || await (await fetch('ten.json')).json()), A = window.ART || { idle: '../../game/b_pet_phoenix_1_idle.webp', joy: '../../game/b_pet_phoenix_1_joy.webp' }, M = document.getElementById('menu'), B = M.querySelector('.ws');
  var WORDS = KireiE.L.filter(function (x) { return KIND[x[0]]; }).map(function (x) { return Object.assign({ w: x[0], e: x[1], m: KIND[x[0]], n: x[2] }, KireiE.miru(x[0][x[2]], T[x[0][x[2]]].s)); });
  B.innerHTML = WORDS.map(function (w, i) { return '<button data-i="' + i + '"><b>' + w.e + ' ' + w.w + '</b><small>' + w.m + '</small></button>'; }).join('');
  B.addEventListener('click', async function (e) {
    var b = e.target.closest('button'); if (!b) return; M.hidden = true; M.style.display = 'none';
    var r = await Kirei.play({ el: document.body, T: T, w: WORDS[+b.dataset.i], pal: A }); window.__r = r; M.style.display = ''; M.scrollTop = 1e5;
    document.getElementById('out').innerHTML = '<b>大人用：今の点</b>（70点から合格。お子さんには数字を出しません）<table><tr><th>字</th><th>1回目</th><th>2回目</th><th>3回目（なぞり）</th><th>次の日</th></tr>' + r.list.map(function (v) { return '<tr><td>' + v.k + '</td>' + [0, 1, 2].map(function (i) { var z = v.t[i]; return '<td>' + (z ? z.p + '点' + (z.g === 'jun' ? '（書き順）' : z.g === 'yomenai' ? '（読みにくい）' : '') : '－') + '</td>'; }).join('') + '<td>' + (v.asu ? 'また出す' : '－') + '</td></tr>'; }).join('') + '</table>';
  });
})();
