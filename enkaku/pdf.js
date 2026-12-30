// 親のリモコンの「宿題」：お子さんを選んで、まとめたPDFを入れる（本人 2026-12-30「まとめた PDF をそのまま子供を選択して入れる方法」）
// ・読む・届ける仕組みは ../asobu/toru/（学年を選んで届ける道）と同じ。ここは、だれの分かを選ぶだけ
// ・5歳の子は y＝年。字の問題は出さず、紙と同じ種類の、絵と声の問題になる（../asobu/js/yomikomi.js の chii）。3・4歳は出さない
// ・名前と学年は、同じタブの中（sessionStorage）で渡す。アドレスには入れない。問題は、学校の学年が同じ子の iPad に出る。長い説明は「？」の中（rimo_e.js の HELP）
(function (root) {
  'use strict';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var box = null, O = null, was = '';
  function draw() {
    if (!box) return; var l = O.kids(), h = l.length ? '<div class="rg"><b>宿題のPDFを入れる</b><div class="r2">' + l.map(function (k) { return '<button data-p="' + esc(k.key) + '">' + (root.RimoE ? root.RimoE.I.pdf : '') + '<span>' + esc(k.label) + '<small>' + (k.y ? k.y + '歳' : k.g + '年生') + '</small></span></button>'; }).join('') + '</div></div>' : ''; if (h !== was) box.innerHTML = was = h;
  }
  root.PdfOya = { draw: draw, start: function (el, o) {      // o＝{ kids(): [{ key, label, g: 学年, y: 5歳の子の年 }], say(字) }
    box = el; O = o; draw(); el.addEventListener('click', function (e) {
      var b = e.target.closest('button'), k = b && O.kids().filter(function (x) { return x.key === b.dataset.p; })[0]; if (!k) return;
      try { sessionStorage.setItem('toru_oya', JSON.stringify({ g: k.y ? 1 : k.g, y: k.y ? 1 : 0, n: k.label, at: Date.now() })); } catch (x) { console.error(x); return O.say('この画面では開けませんでした。ブラウザの「シークレット」や「プライベート」を使っていたら、ふつうの画面で開いてください。'); } location.href = '../asobu/toru/#oya';
    });
  } };
})(window);
