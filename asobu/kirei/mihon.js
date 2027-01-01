// 見本の入口。言葉と見る所。保存はしない
(async function () {
  'use strict';
  var WORDS = [
    { w: 'ろく', e: '6️⃣', m: '記録であやしい字', n: 0, t: 'おわりは おおきく まるく', p: [70, 76], r: 20 },
    { w: 'かぎ', e: '🔑', m: '濁音', n: 1, t: 'よこの 2ほんが さき', p: [45, 32], r: 17 },
    { w: 'ひつじ', e: '🐑', m: '記録であやしい字', n: 0, t: 'したを まあるく', p: [48, 82], r: 18 },
    { w: 'おちゃ', e: '🍵', m: '小さい字', n: 2, t: 'ちいさく、ひだりしたに', p: [36, 72], r: 31 },
    { w: 'らっぱ', e: '🎺', m: '小さい字・半濁音', n: 1, t: 'ちいさく、ひだりしたに', p: [36, 72], r: 31 },
    { w: 'パン', e: '🍞', m: 'カタカナ', n: 1, t: 'したから うえへ', p: [30, 84], r: 12 }];
  var T = Han.load(window.TEN || await (await fetch('ten.json')).json()), A = window.ART || { idle: '../../game/b_pet_phoenix_1_idle.webp', joy: '../../game/b_pet_phoenix_1_joy.webp' }, M = document.getElementById('menu'), B = M.querySelector('.ws');
  B.innerHTML = WORDS.map(function (w, i) { return '<button data-i="' + i + '"><b>' + w.e + ' ' + w.w + '</b><small>' + w.m + '</small></button>'; }).join('');
  B.addEventListener('click', async function (e) {
    var b = e.target.closest('button'); if (!b) return; M.hidden = true; M.style.display = 'none';
    var r = await Kirei.play({ el: document.body, T: T, w: WORDS[+b.dataset.i], pal: A }); window.__r = r; M.style.display = ''; M.scrollTop = 1e5;
    document.getElementById('out').innerHTML = '<b>大人用：今の点</b>（70点から合格。お子さんには数字を出しません）<table><tr><th>字</th><th>1回目</th><th>2回目</th><th>3回目（なぞり）</th><th>次の日</th></tr>' + r.list.map(function (v) { return '<tr><td>' + v.k + '</td>' + [0, 1, 2].map(function (i) { var z = v.t[i]; return '<td>' + (z ? z.p + '点' + (z.g === 'jun' ? '（書き順）' : z.g === 'yomenai' ? '（読みにくい）' : '') : '－') + '</td>'; }).join('') + '<td>' + (v.asu ? 'また出す' : '－') + '</td></tr>'; }).join('') + '</table>';
  });
})();
