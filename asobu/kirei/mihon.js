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
  var GN = { kirei: 'きれい', jun: '形はきれい、書き順がちがう', ato: '読めるが、もう少し', yomenai: '読みにくい' };
  var T = Han.load(window.TEN || await (await fetch('ten.json')).json()), A = window.ART || { idle: '../../game/b_pet_phoenix_1_idle.webp', joy: '../../game/b_pet_phoenix_1_joy.webp' }, M = document.getElementById('menu'), B = M.querySelector('.ws');
  B.innerHTML = WORDS.map(function (w, i) { return '<button data-i="' + i + '"><b>' + w.e + ' ' + w.w + '</b><small>' + w.m + '</small></button>'; }).join('');
  B.addEventListener('click', async function (e) {
    var b = e.target.closest('button'); if (!b) return; M.hidden = true; M.style.display = 'none';
    var r = await Kirei.play({ el: document.body, T: T, w: WORDS[+b.dataset.i], pal: A }); window.__r = r; M.style.display = ''; M.scrollTop = 1e5;
    document.getElementById('out').innerHTML = '<b>大人用：今の判定</b>（数は お手本とのずれ。' + Han.KIREI + 'まで、小さい字は20までを「きれい」にしています）<table><tr><th>字</th><th>1回目</th><th>直した後</th></tr>' + r.list.map(function (v) { return '<tr><td>' + v.k + '</td><td>' + GN[v.g] + '（' + v.d + '）</td><td>' + (v.g2 ? GN[v.g2] + '（' + v.d2 + '）' + (v.nazo ? 'なぞり' : '') : '－') + '</td></tr>'; }).join('') + '</table>';
  });
})();
