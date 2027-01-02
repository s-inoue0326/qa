// 親のリモコンの「宿題」：お子さんを選んで、まとめたPDFを入れる（本人 2026-12-30「まとめた PDF をそのまま子供を選択して入れる方法」）
// ・読む・届ける仕組みは ../asobu/toru/（学年を選んで届ける道）と同じ。ここは、だれの分かを選ぶだけ
// ・5歳の子は y＝年。字の問題は出さず、紙と同じ種類の、絵と声の問題になる（../asobu/js/yomikomi.js の chii）。3・4歳は出さない
// ・名前と学年は、同じタブの中（sessionStorage）で渡す。アドレスには入れない。問題は、学校の学年が同じ子の iPad に出る。長い説明は「？」の中（rimo_e.js の HELP）
(function (root) {
  'use strict';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var box = null, O = null, was = '', HON = [], OKU = null, IF = null, sure = '';
  // 続いている本（1冊を少しずつ。../asobu/toru/hon.js）があれば、リモコンを開いている間に、見えない所で続きを読む。様子は、名前のボタンの下に出す
  function hon() { try { if (IF || localStorage.getItem('toru_hon') !== '1' && localStorage.getItem('toru_oku') == null) return; } catch (e) { return; } IF = document.createElement('iframe'); IF.src = '../asobu/toru/hon.html'; IF.title = '続きを読む'; IF.tabIndex = -1; IF.setAttribute('aria-hidden', 'true'); IF.style.cssText = 'position:fixed;left:0;bottom:0;width:2px;height:2px;border:0;opacity:0;pointer-events:none'; document.body.append(IF); }
  root.addEventListener('message', function (e) { if (IF && e.source === IF.contentWindow && e.origin === location.origin && e.data && Array.isArray(e.data.hon)) { HON = e.data.hon; OKU = e.data.oku || null; draw(); } });
  function rows() { return (OKU && OKU.mada ? '<div class="hon"><p><b>届けている紙</b>あと' + (+OKU.mada) + 'ページ。この端末に しまってあります。iPadで「モンタマ」を開くと、受け取ったのを確かめて、続きを届けます。</p></div>' : '') + HON.map(function (h) { return '<div class="hon"><p><b>' + esc(h.nm || h.g + '年生') + 'の本</b>' + esc(h.t) + (h.skip ? '<br>入れなかった：' + esc(h.skip) : '') + '</p>' + (h.end ? '' : '<button data-h="' + esc(h.id) + '">' + (sure === h.id ? 'もう一度押すと、やめます' : '残りを入れるのをやめる') + '</button>') + '</div>'; }).join(''); }
  function draw() {
    if (!box) return; var l = O.kids(), h = l.length ? '<div class="rg"><b>宿題・問題集を入れる（写真・PDF）</b><div class="r2">' + l.map(function (k) { return '<button data-p="' + esc(k.key) + '">' + (root.RimoE ? root.RimoE.I.pdf : '') + '<span>' + esc(k.label) + '<small>' + (k.y ? k.y + '歳' : k.g + '年生') + '</small></span></button>'; }).join('') + '</div><b style="margin-top:12px">まだ解いていない問題集を 登録する</b><p class="sub">「まだ」と登録した本は、お子さんが撮ると、OKなしで時間が付きます。</p><div class="r2">' + l.filter(function (k) { return !k.y; }).map(function (k) { return '<button data-t="' + esc(k.key) + '"><i aria-hidden="true">📚</i><span>' + esc(k.label) + '<small>の 本</small></span></button>'; }).join('') + '</div>' + rows() + '</div>' : ''; if (h !== was) box.innerHTML = was = h;
  }
  root.PdfOya = { draw: draw, start: function (el, o) {      // o＝{ kids(): [{ key, label, g: 学年, y: 5歳の子の年 }], say(字) }
    box = el; O = o; draw(); setTimeout(hon, 3000); el.addEventListener('click', function (e) {
      var b = e.target.closest('button'), i = b && b.dataset.h; if (i) { if (sure === i) { sure = ''; IF.contentWindow.postMessage({ honDrop: i }, location.origin); } else { sure = i; setTimeout(function () { if (sure === i) { sure = ''; draw(); } }, 6000); } return draw(); } var k = b && O.kids().filter(function (x) { return x.key === (b.dataset.p || b.dataset.t); })[0]; if (!k) return;
      try { sessionStorage.setItem('toru_oya', JSON.stringify({ g: k.y ? 1 : k.g, y: k.y ? 1 : 0, n: k.label, at: Date.now(), pj: k.pj || [] })); } catch (x) { console.error(x); return O.say('この画面では開けませんでした。ブラウザの「シークレット」や「プライベート」を使っていたら、ふつうの画面で開いてください。'); } location.href = b.dataset.t ? '../asobu/toru/touroku.html' : '../asobu/toru/#oya';
    });
  } };
})(window);
