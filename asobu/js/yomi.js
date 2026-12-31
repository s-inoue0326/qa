// 読み上げ（全部の画面で共通）。🔊 を押すと、その箱の文と選ぶ物を順に読み、読んでいる所を光らせる。端末の声だけを使い、声や文を保存・送信しない。
// 使い方：
//   Yomi.ok()              … この端末で声が出せるか（false なら 🔊 も出ない）
//   Yomi.say('8 ＋ 5 は？')  … 文を1回読む（前の声は止まる）。並びなら順に読む：Yomi.say([{ t: 文, el: 光らせる所 }, …])。終わると true、止まると false
//   Yomi.read(箱)           … 箱の中の見えている文とボタンを順に読む
//   Yomi.say(文, true)     … 画面をさわっても切れない（終わりの知らせなど、聞きのがすと困る声だけ。次の声と Yomi.stop() では止まる）
//   Yomi.busy()            … 読んでいる最中か
//   Yomi.stop()            … 止める（画面をさわった時・光らせる所が消えた時は、自動で止まる）
//   Yomi.text(文)           … 読む形に直した文（式・分数・単位・《よみ》）
// 🔊 は、下の SPOT の箱に自動で付く。自分で置く時は <button class="vb" data-vb="箱のセレクタ">🔊</button>。読ませたくない所には class="novb"、ちがう文を読ませたい所には data-yo="文"
(function (root) {
  'use strict';
  var HAN = /[\u4e00-\u9fff々]/, UNIT = { 'km': 'キロメートル', 'cm': 'センチメートル', 'mm': 'ミリメートル', 'm': 'メートル', 'kg': 'キログラム', 'mg': 'ミリグラム', 'g': 'グラム', 'dL': 'デシリットル', 'mL': 'ミリリットル', 'kL': 'キロリットル', 'L': 'リットル' };
  function text(t) {
    t = String(t).replace(/([\u4e00-\u9fff々]+)《([^》]*)》/g, function (_, k, y) { return y || k; });
    if (root.Ruby && HAN.test(t) && t.trim().length <= 2) t = root.Ruby.parse(t.trim()).map(function (p) { return p[1] || p[0]; }).join('');   // 前後の文が無い短い言葉は、声が読みをまちがえやすいので、ふりがなで読む
    return t.replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\uFE0F▶▼▲◀]/gu, ' ')
      .replace(/(\d+)と(\d+)\/(\d+)/g, '$1と$3ぶんの$2').replace(/(\d+)\/(\d+)/g, '$2ぶんの$1')
      .replace(/([\d□）)])\s*[＋+]\s*(?=[\d□（(])/g, '$1 たす ').replace(/([\d□）)のん])\s*[−－-]\s*(?=[\d□（(])/g, '$1 ひく ').replace(/([\d□）)])\s*[×x]\s*(?=[\d□（(])/g, '$1 かける ').replace(/([\d□）)])\s*÷\s*(?=[\d□（(])/g, '$1 わる ')
      .replace(/＋/g, 'プラス ').replace(/−/g, 'マイナス ').replace(/×/g, 'ばつ').replace(/\s*[＝=]\s*/g, ' は ').replace(/□/g, 'しかく').replace(/[（(）)]/g, '、')
      .replace(/㎠/g, 'へいほうセンチメートル').replace(/㎡/g, 'へいほうメートル').replace(/(\d)\s*(km|cm|mm|kg|mg|dL|mL|kL|m|g|L)(?![A-Za-z])/g, function (_, n, u) { return n + UNIT[u]; })
      .replace(/(\d)\s*[〜~]\s*(?=\d)/g, '$1から').replace(/／/g, '、').replace(/[・…]+/g, '、').replace(/\s+/g, ' ').trim();
  }
  // 書き方をくらべるための形：小さい字・のばす音・じ／ぢ・は／わ などのちがいを消す。これが同じなら「書き方だけがちがう」
  var DAN = ['あかさたなはまやらわぁゃ', 'いきしちにひみりぃ', 'うくすつぬふむゆるぅゅ', 'えけせてねへめれぇ', 'おこそとのほもよろをぉょ'], ROW = {}; DAN.forEach(function (l, i) { l.split('').forEach(function (c) { ROW[c] = i; }); });
  'がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ'.split('').forEach(function (c) { ROW[c] = ROW[c.normalize('NFD')[0]]; });
  function same(t) {
    t = String(t).replace(/《[^》]*》/g, '').replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 96); }).replace(/ぢ/g, 'じ').replace(/づ/g, 'ず').replace(/[\s。、・「」]/g, '')
      .replace(/[ぁぃぅぇぉゃゅょゎ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 1); }).replace(/[っつ]/g, 'つ').replace(/を/g, 'お').replace(/は/g, 'わ').replace(/へ/g, 'え');
    var o = ''; t.split('').forEach(function (c, i) { var b = t[i - 1], v = ROW[b]; if (i && (c === 'ー' || 'あいうえお'[v] === c || v === 3 && c === 'い' || v === 4 && c === 'う') || c === 'つ' && i && i < t.length - 1) return; o += c; }); return o;
  }
  var LOOK = 'かきかたの もんだいだよ。よく みて えらぼう。', KANA = /^[ぁ-んァ-ヶー\s。、・]+$/;
  // 答えを声で教えてしまう所を伏せる。漢字やローマ字の読みを聞く問題は、その字を「この字」と言う。書き方を選ぶ問題（漢字・ローマ字・カタカナで書く、小さい字、のばす音、は・を・へ）は、選ぶ物を読まない。c＝選ぶ物
  function guard(q, c) {
    var m = /(読|よむ|よみ|よみかた)/.test(q), w = /(漢字|かんじ|ローマ字|カタカナ|かたかな|ひらがな)(で|に|を)/.test(q) || /(どう|正しく|ただしく)\s*(書|か)(く|け|い)|書き方|かきかた|字の\s*(つか|使)い(方|かた)/.test(q), l = (c || []).map(function (x) { return String(x).trim(); }), k = l.length && l.every(function (x) { return KANA.test(x); });
    if (k && l.every(function (x) { return x.length === 1; }) && l.some(function (x) { return 'はをへ'.indexOf(x) >= 0; })) w = true;
    if (l.some(function (x) { return /[ぁ-んァ-ヶ]/.test(x); })) { var f = l.map(same); if (f.some(function (x, i) { return f.indexOf(x) !== i; })) w = true; }
    return { q: m ? q.replace(/「[^」]*[\u4e00-\u9fffA-Za-z][^」]*」/g, 'この字') : q, mute: w };
  }
  function ok() {
    if (!root.speechSynthesis || !root.SpeechSynthesisUtterance) return false;
    try { var v = speechSynthesis.getVoices(); return !v.length || v.some(function (x) { return /^ja/i.test(x.lang); }); } catch (e) { return false; }   // 空＝まだ読みこみ中かもしれないので、出せるとみなす
  }
  function sure() { try { return ok() && speechSynthesis.getVoices().some(function (x) { return /^ja/i.test(x.lang); }); } catch (e) { return false; } }   // 日本語の声が、確かにある。声が無いと答えられない問題を、小さい子に出してよいか
  var no = 0, lit = null, keep = null;
  function light(e) { if (lit) lit.classList.remove('von'); lit = e || null; if (lit) lit.classList.add('von'); }
  var low = false; function duck(v) { if (low === v) return; low = v; if (root.Bgm && Bgm.talk) Bgm.talk(v); if (!v && root.Sound && Sound.ctx && Sound.ctx() && Sound.unlock) Sound.unlock(); }   // 読み終わったら音楽をもどす。iPad では、声の後に音の口が止まることがあるので、起こす
  function stop() { no++; firm = 0; light(null); keep = null; duck(false); try { root.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} }
  function one(t, me) {                          // 1つ読む。終わりの知らせが来ない端末のために、長さから見た時間でも進む
    return new Promise(function (done) {
      var en = /[A-Za-z]{2}/.test(t) && !/[ぁ-んァ-ヶ\u4e00-\u9fff]/.test(t), u = new SpeechSynthesisUtterance(t), end = false, f = function () { if (!end) { end = true; clearInterval(tm); done(); } }, t0 = Date.now(), max = 2500 + t.length * 420;
      u.lang = en ? 'en-US' : 'ja-JP'; u.rate = Yomi.rate; u.volume = !root.Sound ? 0.5 : Sound.low ? 0.8 : 1;   /* Sound があれば、clock.js が全体の声の割合をかける */ u.onend = u.onerror = f; keep = u;   // keep＝読んでいる間に片づけられて止まるのを防ぐ
      var tm = setInterval(function () { if (me !== no || Date.now() - t0 > max) f(); }, 120); if (speechSynthesis.paused) speechSynthesis.resume(); speechSynthesis.speak(u);
    });
  }
  var firm = 0;   // さわっても切らない声の番号
  async function say(l, hold) { if (root.Yoru && root.Yoru.on() && !root.Yoru.talk) return false;   // 夜の画面の間は、下の画面の声を出さない
    stop(); if (!ok() || root.document && document.hidden) return false; var me = no; if (hold) firm = me; duck(true); l = [].concat(l);
    try {
      for (var i = 0; i < l.length; i++) {
        var x = typeof l[i] === 'string' ? { t: l[i] } : l[i], t = text(x.t); if (x.el && !x.el.isConnected) break; if (x.el) { light(x.el); if (x.el.scrollIntoView) x.el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
        if (/[0-9A-Za-zぁ-んァ-ヶ\u4e00-\u9fff]/.test(t)) await one(t, me); else if (x.el) await new Promise(function (r) { setTimeout(r, 500); }); if (me !== no) return false;
      }
    } catch (e) { console.error(e); }
    if (me !== no) return false; firm = 0; light(null); keep = null; duck(false); return true;
  }

  // ---- 箱の中を、読む順の並びにする ----
  var SKIP = 'svg,canvas,script,style,rt,select,.vb,.novb,.nx,.kana,.kb,.kyp,.pad,.abxy,.wk,.wb,.wl,.wlh,.mpn,[hidden],[aria-hidden=true]', BLOCK = /^(DIV|P|H1|H2|H3|LI|TR|TABLE|OL|UL|SECTION)$/;
  function seen(e) { var r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.opacity !== '0'; }
  function plain(n) {                            // 文だけを取り出す。《よみ》から作ったふりがなは、よみの方を使う（ruby.js が自動で付けた物は、漢字のまま読む方が自然）
    if (n.nodeType === 3) return n.nodeValue; if (n.nodeType !== 1 || n.matches(SKIP)) return ''; if (n.dataset.yo != null) return n.dataset.yo; if (n.tagName === 'BR') return '。';
    if (n.matches('span.noruby') && n.closest('.qz,.g4')) return n.closest('.qz') ? 'この字' : '';   // 《》が空の字＝読みが答えになる字（kyouka.js の ruby）。問いでは言いかえ、選ぶ物では読まない
    if (n.tagName === 'RUBY' && !n.closest('r-b')) { var y = n.querySelector('rt'); if (y) return y.textContent; }
    if (n.matches('.ws')) return n.textContent.replace(/\s+/g, '');   // 漢字を書く文は、1字ずつ箱に分かれている
    var o = ''; n.childNodes.forEach(function (c) { var b = c.nodeType === 1 && BLOCK.test(c.tagName), t = plain(c); o += t + (b && t.trim() ? '。' : c.nodeType === 1 && t.trim() && /^(SMALL|B|I|SPAN)$/.test(c.tagName) && !(/^[BI]$/.test(c.tagName) && /\d$/.test(t) && c.nextSibling && /^[^\s\d]/.test(c.nextSibling.textContent)) ? ' ' : ''); }); return o;
  }
  // 絵文字がならぶ問題は、1つずつ読まずに「りんごの絵」と言う
  var PIC = { '🍎': 'りんご', '🍪': 'クッキー', '🍓': 'いちご', '🍩': 'ドーナツ' };
  function pics(t) { return t.replace(/((?:🍎|🍪|🍓|🍩)(?:[ 　]*(?:🍎|🍪|🍓|🍩))+)/g, function (m) { return PIC[m.slice(0, 2)] + 'の絵。'; }).replace(/🍎|🍪|🍓|🍩/g, function (m) { return PIC[m] + '1この絵。'; }); }
  function tidy(t) { return pics(t).replace(/\s+/g, ' ').replace(/([。、？！])[\s。]+/g, '$1').replace(/^[\s。]+/, '').trim(); }
  function units(box) {
    var L = [], B = [];
    (function walk(n) {
      if (n.matches(SKIP) || !seen(n)) return; var btn = n.matches('button,a,[role=button]');
      if (btn) { if (n.disabled && !n.closest('.g4') || n.closest('.cmd.yom .g4')) return; return void (n.closest('.hd,.top') ? B : L).push({ t: tidy(plain(n)) || n.getAttribute('aria-label') || '', el: n, b: true }); }
      if (!n.querySelector('button,a,[role=button]') && !Array.prototype.some.call(n.children, function (c) { return BLOCK.test(c.tagName) && c.textContent.length > 40; }) || n.dataset.yo != null) { var t = tidy(plain(n)); if (t) L.push({ t: t, el: n }); return; }
      n.childNodes.forEach(function (c) { if (c.nodeType === 1) walk(c); else if (c.nodeType === 3 && c.nodeValue.trim()) L.push({ t: c.nodeValue }); });
    })(box);
    var q = box.querySelector('.qz'); if (q) { var hq = L.filter(function (x) { return !x.b && x.el && x.el.closest('.hd .qn'); }); L = L.filter(function (x) { return x.b || !x.el || !x.el.closest('.hd'); }); if (hq.length) L.splice.apply(L, [L.map(function (x) { return x.el === q || x.el && q.contains(x.el); }).lastIndexOf(true) + 1, 0].concat(hq));   // 横向きの一言は上の段（.hd）の中にある（ui.js の narabe）。縦向きと同じく、問題の次に読む
    var g = guard(tidy(plain(q)), [].map.call(box.querySelectorAll('.g4 [data-q]'), function (b) { var d = b.cloneNode(true); d.querySelectorAll('rt').forEach(function (r) { r.remove(); }); return d.textContent; })); L.forEach(function (x) { if (x.el === q) x.t = g.q; else if (g.mute && x.b && x.el.closest('.g4')) x.t = ''; }); if (g.mute) { for (var i = L.length - 1; i >= 0; i--) if (L[i].b && L[i].el.closest('.g4')) L.splice(i, 1); L.push({ t: LOOK }); } }
    if (box.querySelector('.kyp')) L.push({ t: 'すうじを おして、こたえてね。', el: box.querySelector('.kyd') });
    if (box.matches('.wp')) L.push({ t: 'ゆびで かいて、できた を おしてね。', el: box.querySelector('.wb') });
    return L.concat(B).filter(function (x) { return x.t || x.b; });
  }
  async function read(box) { var y = box.scrollTop, r = await say(units(box)); if (r) box.scrollTop = y; return r; }   // 読み終わったら、はじめの所へ戻す

  // ---- 🔊 を自動で付ける ----
  // [付ける所, 読む箱, 付けてよいか]。ボタンの順番を変えないよう、いつも最後に付ける
  var SPOT = [
    ['.ov>.panel', function (e) { return e; }],
    ['.cmd>.hd', function (e) { return e.parentNode; }, function (e) { return e.parentNode.querySelector('button:not(.vb)') && !document.querySelector('.tim'); }],
    ['#app>.top', function (e) { return document.querySelector('#app>.shw,#app>.scr,#app>.kise,#app>.dojo') || e; }, function (e) { return !document.querySelector('#fd,.cmd'); }],
    ['#hpx', function (e) { return document.querySelector('.fld .kan.on') || document.querySelector('.fld .todo') || e; }],
    ['.title .gos', function (e) { return e; }]
  ];
  function put() {
    if (!Yomi.on || !ok()) return;
    SPOT.forEach(function (S) { document.querySelectorAll(S[0]).forEach(function (e) {
      if (e.closest('.novb') || Array.prototype.some.call(e.children, function (c) { return c.classList.contains('vb'); }) || S[2] && !S[2](e)) return;
      var b = document.createElement('button'); b.className = 'vb'; b.type = 'button'; b.textContent = '🔊'; b.setAttribute('aria-label', '読み上げる'); b.box = S[1]; e.appendChild(b);
    }); });
  }
  var Yomi = { on: true, auto: false, rate: 0.9, ok: ok, sure: sure, text: text, guard: guard, same: same, say: say, read: read, stop: stop, busy: function () { return low; }, units: units, put: put };
  if (typeof module !== 'undefined') { module.exports = Yomi; return; }
  root.Yomi = Yomi; if (!root.document) return;
  function boxOf(b) { return b.dataset.vb ? b.closest(b.dataset.vb) || document.querySelector(b.dataset.vb) : b.box(b.parentNode); }
  // 🔊 以外をさわったら声を止める。🔊 は、下にある「さわると次へ」に伝えない
  ['pointerdown', 'mousedown', 'touchstart'].forEach(function (k) { document.addEventListener(k, function (e) { if (e.target.closest && e.target.closest('.vb')) e.stopPropagation(); }, { capture: true, passive: true }); });
  // iPad は、開いてから1度も「さわった時の声」が無いと、さわらずに出す声（「もうすぐ おしまい」など）が出ないことがある。はじめにさわった時に、音の無い声を1回だけ出しておく
  // 十字キーやレースのように click が出ない遊びもあるので、指を離した時（touchend）にも試す
  var woke = false; function wake() { if (woke || !ok()) return; try { if (speechSynthesis.speaking || speechSynthesis.pending) return; woke = true; var u = new SpeechSynthesisUtterance('あ'); u.volume = 0; u.rate = 2; u.lang = 'ja-JP'; speechSynthesis.speak(u); } catch (e) {} }
  ['click', 'touchend'].forEach(function (k) { root.addEventListener(k, wake, { capture: true, passive: true }); });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.vb'); if (!b && e.target.closest && e.target.closest('.cmd.yom,.rc-pn.yom,.mi-pn.yom,.szl')) return;   /* 答えの札を出す前に問題を読んでいる間（ui.js の fuse、race.js の veil。「わかった！」で止まる）と、気持ちをしずめる画面（shizu.js）は、さわっても止めない */ if (!b) return firm && firm === no ? undefined : stop(); e.stopPropagation(); e.preventDefault(); if (root.Sound) Sound.unlock(); var x = boxOf(b); if (x) read(x); }, true);
  // 「出たら すぐ読む」：新しい箱が出て、落ち着いたら読む。同じ文は くり返さない
  var last = '', tm = 0;
  function auto() { tm = 0; if (!Yomi.auto || document.hidden) return; var o = [].slice.call(document.querySelectorAll('.ov>.panel')).pop() || document.querySelector('.cmd:has(>.hd>.vb)'); if (!o || o.closest('.novb') || o.querySelector('.chb')) { last = ''; return; } var l = units(o), k = l.map(function (x) { return x.t; }).join('|'); if (k === last) return; last = k; say(l); }
  new MutationObserver(function (l) { if (!l.some(function (m) { return [].some.call(m.addedNodes, function (n) { return n.nodeType === 1 && !n.matches('.vb,r-b,ruby,rt'); }); })) return; put(); if (lit && !lit.isConnected) stop(); if (Yomi.auto) { clearTimeout(tm); tm = setTimeout(auto, 350); } }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); }); root.addEventListener('pagehide', stop);
  if (root.speechSynthesis && speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', put);
})(typeof window === 'undefined' ? globalThis : window);
