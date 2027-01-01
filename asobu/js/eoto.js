// ボタンの絵のしるし（アイコン）。字が読めない子でも、絵で意味が分かるようにする。
// ここの表が、あそぶページ全体（ミニゲーム・レース・家・島・お店・宿題の取り込みも）で1つだけの決まり。同じ意味のボタンには、同じ絵が付く。
//
// 使い方：何もしなくてよい。画面に出たボタンの言葉を見て、表にあれば自動で絵を付ける（文字は変えない。data-ic を付けるだけで、絵は CSS が出す）。
//   ・新しい言葉のボタンを作ったら、下の LIST に言葉を足す（同じ意味の行があれば、その行に足す）
//   ・表に無い言葉で、その場だけ付けたい時：<button data-ic="🎁">
//   ・付けたくない所：<button data-ic=""> か、親に class="noic"
//   ・もう絵（svg・img・canvas・絵文字）が入っているボタンと、問題の答えを選ぶボタン（NOT）には付けない
//   ・点検：Eoto.miss() ＝いま出ているのに、絵が付いていないボタンの言葉
(function (root) {
  'use strict';
  // [しるし, 言葉（全体が合う時だけ。( ) や | は正規表現）]。上から順に見る。back と end は、下の PIC の絵
  var LIST = [
    ['back', 'もどる|前へ|前|もどって選ぶ|人を選ぶ|問題へもどる'],
    ['end', 'おわる|はじめの画面へ|おしまい'],
    ['▶️', '先に あそぶ|あそぶ|はじめる|始める|スタート|つづける|続ける|続きから|つづきから|つづきから遊ぶ|まだ遊ぶ|もう少し遊ぶ|ここから始める|いどむ|3問だけ ?やる|もう\\d+問.*'],
    ['👉', '次はどこ？'],
    ['➡️', '次へ|つぎへ|次|進む|次へ進む|通りすぎる|レースへ|次のコースへ|A ?次へ|次は.*'],
    ['🔄', 'もう一度|もう1回|はじめから|最初から|作り直す|やりなおす|元の名前|もう一度残す'],
    ['⭕', '決定|これで決定|このまま決定|このまま使う|このまま|今のまま|できた！?|わかった|はい|する|今やる|これにする'],
    ['✋', 'やめる|やめておく|対戦をやめる|いいえ|出さない|はずす'],
    ['🤝', '助けに行く'],
    ['⏳', 'みんなを まつ'],
    ['🚶', '行く'],
    ['🌙', '明日にする'], ['⏰', 'また後で|後でやる|あとで|また今度|まだ|あと5分'],
    ['🎉', 'やったー！|やったね！?'],
    ['🖨️', '問題を出す|印刷する'],
    ['📷', '宿題を食べさせる|(次の)?写真をとる|次のページを撮る'],
    ['📝', '宿題を始める|(前の)?宿題の続き|次の宿題もやる|ほかの宿題.*|宿題'],
    ['🎮', '宿題がない日|町に出て遊ぶ|冒険へもどる|冒険に出る|冒険'],
    ['⚔️', '戦う！?|たたかう|勝負！|攻撃'],
    ['💬', '話す'],
    ['👟', '走る'],
    ['🧪', '薬'],
    ['🔍', '調べる'],
    ['🏃', 'にげる'],
    ['⚡', '技|技を選ぶ|戦いで使う技を選ぶ'],
    ['🎒', '道具'],
    ['🌀', '合体！?'],
    ['🤖', 'オート|オートにする|おまかせ'],
    ['🙋', '自分でやる|自分で考える|自分で答える|1人で聞く'],
    ['🗺️', '地図'],
    ['🍙', 'ごはん'],
    ['🛡️', '装備'],
    ['🐾', '仲間'],
    ['📖', '図鑑|読む'],
    ['⚙️', '設定'],
    ['💪', 'ステータス|特訓をする'],
    ['🏘️', '町へ行く'],
    ['🏠', '家に帰る'],
    ['🛏️', '泊まる|休む'],
    ['🚪', '入る|出る|外へ出る'],
    ['🤝', '連れて行く|いっしょに行く|いっしょに解く'],
    ['🏷️', '名前を変える|名前をつける'],
    ['👕', '着がえ'],
    ['🧒', '主人公|だれが遊ぶ？|1人増やす'],
    ['🧱', '家と石'],
    ['🔨', '建てる！?'],
    ['💡', 'ヒント'],
    ['❓', '問題|答えを選ぶ|解く'],
    ['🔀', 'べつの ?もんだい|変える|変える（おすすめ）'],
    ['✏️', '字の練習'],
    ['👀', 'みる|見る|図を見る|物語を見る|操作と技'],
    ['🔊', 'きく|聞く|英語を聞く|もう ?いちど ?きく|あそびかた|遊び方'],
    ['🎵', '鳴らす|音を直す|聞こえた'],
    ['🔇', 'まだ聞こえない'],
    ['↩️', '1つ ?(もど|戻)す|1文字消す|前の設定にもどす'],
    ['🧹', '消す|ぜんぶ ?けす|全部 ?消す|全部もどす|消して始める|ぜんぶ ?もどす'],
    ['🔃', '回す|見本を回す'],
    ['🛒', '(\\d+こ)?買う|買ってあげる'],
    ['🪙', 'はらう|これで払う'],
    ['🎁', 'はい ?どうぞ'],
    ['🔧', '車に付ける'],
    ['🏁', 'コースを選ぶ'],
    ['👥', 'みんなで対戦|家の人といっしょに'],
    ['⏭️', '(1つ |ぜんぶ )?とばす'],
    ['➕', 'もう1つ'],
    ['🌱', 'やさしい'],
    ['🙂', 'ふつう'],
    ['🔥', 'むずかしい'],
    ['🐢', 'ゆっくり'],
    ['🐇', '速い'],
    ['🐲', 'モンスター'],
    ['⛳', 'うつ！'],
    ['🚃', '出発'],
    ['🧑‍🏫', '算数の じゅぎょう'],
    ['💡', 'おぼえて いるかな 1もん'],
    ['🔒', 'おうちの方へ']
  ].map(function (x) { return [x[0], new RegExp('^(?:' + x[1] + ')$')]; });
  // 答えを選ぶ所。絵が付くと、答えの手がかりや、じゃまになる
  var NOT = '.noic,.g4,.kyp,.kana,.cho,.kvq,.abxy,.pad,.wk,.vb,.mi-ans,[data-q],[data-k]';
  var EMO = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF▶◀❚♪↻]/u;
  function find(t) { t = String(t).replace(/《[^》]*》/g, '').replace(/[\s　]+/g, ' ').trim(); for (var i = 0; i < LIST.length; i++) if (LIST[i][1].test(t)) return LIST[i][0]; return ''; }
  if (typeof module !== 'undefined') { module.exports = { find: find, LIST: LIST }; return; }
  var D = root.document, PIC = {
    back: '<path d="M11 4 3 12l8 8v-5h10V9H11z" fill="#12406b"/>',
    end: '<path d="M4 2h10v5h-2V4H6v16h6v-3h2v5H4z" fill="#8a2f12"/><path d="M10 10h6V6l6 6-6 6v-4h-6z" fill="#d3222f"/>' };
  function words(b) { var o = ''; (function w(n) { if (n.nodeType === 3) o += n.nodeValue; else if (n.nodeType === 1 && !/^(RT|RP|STYLE)$/.test(n.tagName)) n.childNodes.forEach(w); })(b); return o; }
  function put(b) {
    var own = b.dataset.ic; if (own != null && b.__ic !== own) return;   // 自分で書いた data-ic は、そのまま
    var t = b.closest(NOT) || b.querySelector('svg,img,canvas') ? '' : words(b), k = t && !EMO.test(t) ? find(t) || find((root.Ruby && Ruby.moto || {})[t.trim()] || '') : '';   // かなにしたボタンは、元の言葉でも探す
    if (k === (own || '')) return; if (k) { b.__ic = k; b.dataset.ic = k; } else { delete b.__ic; b.removeAttribute('data-ic'); }
  }
  function all(e) { if (e.matches('button')) put(e); else { var p = e.closest('button'); if (p) put(p); } e.querySelectorAll('button').forEach(put); }
  root.Eoto = { find: find, put: put, miss: function () { return [].filter.call(D.querySelectorAll('button'), function (b) { return b.offsetWidth && !b.dataset.ic && !b.closest(NOT) && !b.querySelector('svg,img,canvas') && !EMO.test(words(b)); }).map(function (b) { return words(b).replace(/\s+/g, ' ').trim(); }); } };
  var c = D.createElement('style'); c.textContent = 'button[data-ic]:not([data-ic=""])::before{content:attr(data-ic);display:inline-block;margin-right:.28em;font-style:normal;font-weight:400;line-height:1;letter-spacing:0;text-shadow:none;vertical-align:-.06em}'
    + Object.keys(PIC).map(function (k) { return 'button[data-ic=' + k + ']:not([data-ic=""])::before{content:"";width:1.1em;height:1.1em;vertical-align:-.18em;background:center/contain no-repeat url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' + PIC[k] + '</svg>') + '")}'; }).join('')
    // 上の帯（地図・仲間・図鑑・設定）は、絵を上に大きく
    + '.top button[data-ic]:not(.mbt):not([data-ic=""])::before{display:block;margin:0 auto 1px;font-size:1.35em}';
  (D.head || D.documentElement).appendChild(c);
  new MutationObserver(function (l) { l.forEach(function (m) { var t = m.target.nodeType === 1 ? m.target : m.target.parentElement, b = t && t.closest('button'); if (b) return put(b); m.addedNodes.forEach(function (n) { if (n.nodeType === 1 && n.isConnected) all(n); }); }); }).observe(D.documentElement, { childList: true, subtree: true, characterData: true });
  if (D.body) all(D.body);
})(typeof window === 'undefined' ? globalThis : window);
