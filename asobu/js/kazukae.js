// やり直しの前の「考え方」を見た後、次の問題が出るまでに、前の数が新しい数へ入れかわる所を見せる（遊ぶ前の問題とレース）。
// わけ：考え方で見た答え（63×18＝1134）を、数字の変わった次の問題（42×19）にそのまま入れていた（2026-12-30 の記録、4問とも）。文でなく絵の動きで「別の問題」と分かるようにする
// Kazukae.pair(前の問題, 次の問題) … 見せる物。計算だけの問題で、数字が変わった時だけ（ほかは null）
// Kazukae.play(cmd, 前, 次, { T, KY, snd }) … 約3秒。終わったら Promise が解ける。押す物は出さない
// 点検は node asobu/test/kazukae.js
(function (root) {
  'use strict';
  var RE = /^\s*(\d+)\s*([＋−×÷])\s*(\d+)\s*(?:は？|＝\s*[□？])\s*$/;
  function pair(a, b) {
    var m = a && RE.exec(a.q), n = b && RE.exec(b.q); if (!m || !n || m[2] !== n[2] || m[1] === n[1] && m[3] === n[3] || !/^\d/.test(String(a.a))) return null;
    return { op: m[2], n: [[m[1], n[1]], [m[3], n[3]], [String(a.a).replace(/\s+/g, ''), '？']] };
  }
  async function play(cmd, a, b, o) {
    var p = pair(a, b), T = o.T, box, li; if (!p || !cmd) return;
    // 幅は、前と次の広い方で決めておく（入れかわる時に式が動かない）
    var sp = function (v, i) { return '<span class="kkn' + (i === 2 ? ' kka' : '') + '"><i>' + v[0] + '</i><b>' + v[1] + '</b></span>'; };
    var em = p.n.reduce(function (n, v) { return n + Math.max.apply(null, v.map(function (t) { return t.replace(/\d/g, '').length * 1.05 + (t.match(/\d/g) || []).length * 0.66; })) + 0.5; }, 3.4);   // 式の幅（文字の大きさの何倍か）。長い式は、文字を小さくして1行に入れる
    cmd.innerHTML = '<div class="hd"><span class="grow">' + o.KY('数字《すうじ》が 変《か》わるよ') + '</span></div><div class="qs kkw"><div class="kks" style="--w:' + em.toFixed(2) + '">' + sp(p.n[0], 0) + '<u>' + p.op + '</u>' + sp(p.n[1], 1) + '<u>＝</u>' + sp(p.n[2], 2) + '</div></div>';
    box = cmd.querySelector('.kks'); li = box.querySelectorAll('.kkn'); await T.wait(800);
    for (var i = 0; i < 3; i++) {                 // 左から1つずつ：前の数が上へぬけて、新しい数が下から入る
      if (!box.isConnected) return; if (p.n[i][0] === p.n[i][1]) continue; li[i].classList.add('on'); if (o.snd) o.snd();
      T.anim(li[i].children[0], [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-110%)', opacity: 0 }], 300);
      await T.anim(li[i].children[1], [{ transform: 'translateY(110%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 300); await T.wait(200);
    }
    await T.wait(900);
  }
  var K = { pair: pair, play: play };
  if (typeof module !== 'undefined' && module.exports) module.exports = K; else root.Kazukae = K;
})(this);
