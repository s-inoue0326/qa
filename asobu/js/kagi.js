// 大人の方の確認。「おうちの方へ」・夜の終わりの時刻・紙を通す時など、大人だけの所の入口は全部ここ（Kagi.ask）を通す。
// ・6けたの暗証番号。番号も、番号から作った字（ハッシュ）も、このファイル・GitHub には書かない。つないだ端末に、本人のドライブから届く（pack.js の sync）。
// ・届いた物は端末に残す（localStorage の kids_kagi）ので、電波が無い時も同じ番号で開く。まだ届いていない時：つないだ端末は、その場で番号を取りに行く。電波が無い・つなぐ設定が切れているなどで取れない時は、大人が締め出されないよう、4けた×3けた（スマホの電卓で計算する。小学生が紙で解くには大変な大きさ）で確かめる。つないでいない端末だけ、かけ算で確かめる。
// ・3回続けてまちがえたら1分待つ。その後もまちがえるたびに、2分・4分・8分・10分とのびる。閉じても、開き直しても、待つ時間は続く。
(function (root) {
  'use strict';
  var KEY = 'kids_kagi', NG = 'kids_kagi_ng', ID = 't991231a11c3a', FREE = 3, MAX = 600000, IDLE = 60000, HEX = /^[0-9a-f]{64}$/, open = null;   // ID＝ドライブの置き場での名前（問題のまとまりと同じ道で届く）
  function mem(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; }
  function good(k) { return !!k && typeof k.s === 'string' && /^[0-9a-f]{32}$/.test(k.s) && k.n >= 1000 && k.n <= 1000000 && k.n % 1 === 0 && HEX.test(k.h); }
  function hex(b) { return Array.from(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  // 番号を、もとに戻しにくい字に変える。わざと時間のかかる計算を n 回くり返す
  async function mix(pin, s, n) {
    var k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(s.match(/../g), function (x) { return parseInt(x, 16); }), iterations: n }, k, 256));
  }
  async function make(pin) { var s = hex(crypto.getRandomValues(new Uint8Array(16))), n = 150000; return { s: s, n: n, h: await mix(pin, s, n) }; }
  function mine() { var k = mem(KEY); return good(k) && root.crypto && crypto.subtle ? k : null; }
  function take(k) { if (!good(k)) return false; mem(KEY, { s: k.s, n: k.n, h: k.h, at: Date.now() }); return true; }
  // 待つ残り（ミリ秒）。端末の時計を動かしても、いちばん長い待ち時間より長くは待たせない
  function left() { var g = mem(NG); return g ? Math.max(0, Math.min(MAX, (g.to || 0) - Date.now())) : 0; }
  function miss() { var g = mem(NG) || { c: 0 }, c = (g.c || 0) + 1; mem(NG, { c: c, to: c < FREE ? 0 : Date.now() + Math.min(MAX, 60000 * Math.pow(2, c - FREE)) }); return c; }

  // つないだ端末か（控えのリンクを入れた iPad・親の鍵のある端末）。開いた時に1回調べ、部品の無いページのために覚えておく
  var CON = 'kids_kagi_con', con = !!mem(CON);
  function look() { var H = root.Hikae; if (!H || !H.cred) return; H.cred().then(function (c) { con = !!c; mem(CON, con ? 1 : null); }).catch(function () {}); }
  if (document.readyState === 'complete') look(); else addEventListener('load', look);
  // 番号を取りに行く。'ok' 届いた・'none' 置き場に番号が無い（かけ算へ）・'ng' 電波などで取れない
  function bring() {
    var H = root.Hikae; if (!H || !H.call) return Promise.resolve('ng');
    return Promise.race([H.call('toGet', [[ID]]).then(function (l) { return !Array.isArray(l) ? 'ng' : !l[0] ? 'none' : take(l[0].kagi) ? 'ok' : 'ng'; }), new Promise(function (ok) { setTimeout(ok, 6000, 'ng'); })]).catch(function () { return 'ng'; });
  }

  function css() {
    if (document.getElementById('kgic')) return; var s = document.createElement('style'); s.id = 'kgic';
    s.textContent = '.kgi{position:fixed;inset:0;z-index:2147483003;display:flex;align-items:center;justify-content:center;background:rgba(4,8,30,.66);padding:10px;box-sizing:border-box;font:700 18px/1.5 "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;visibility:visible}'
      + '.kgi>div{background:#fff8e6;color:#14285e;border:4px solid #14285e;border-radius:18px;padding:14px 18px;width:100%;max-width:440px;max-height:100%;overflow:auto;box-sizing:border-box;text-align:center}.kgi h2{display:block;text-align:center;font-size:22px;line-height:1.35;margin:0 0 4px}.kgi p{margin:0 0 6px;font-size:17px;min-height:1.5em}.kgi p.ng{color:#a3261c}'
      + '.kgv{display:flex;gap:8px;justify-content:center;align-items:center;min-height:46px;font-size:30px;font-weight:900}.kgv i{width:20px;height:20px;border:3px solid #14285e;border-radius:50%;box-sizing:border-box}.kgv i.on{background:#14285e}'
      + '.kgk{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}.kgi button{font:inherit;font-size:18px;min-height:52px;min-width:0;margin:0;padding:4px;white-space:nowrap;border:3px solid #14285e;border-radius:12px;background:#fff;color:#14285e;box-shadow:none}.kgi .kgk [data-d]{font-size:26px}.kgi button.go{background:#ffd84d;grid-column:1/4}.kgi button:disabled{opacity:.35}.kgi button:focus-visible{outline:4px solid #2a7de1}'
      + '@media(max-height:480px){.kgi>div{padding:8px 14px;max-width:600px}.kgk{grid-template-columns:repeat(6,1fr);gap:6px}.kgi button{min-height:46px;font-size:16px}.kgi button.go{grid-column:auto}.kgi h2{font-size:19px}}@media print{.kgi{display:none!important}}';
    document.head.appendChild(s);
  }
  // 大人の方だと確かめられたら true。もどる・1分さわらない・もう開いている時は false
  function ask() {
    if (open) return Promise.resolve(false); css();
    var K = mine(), need = !K && con, big = false, v = '', a = 0, b = 0, busy = false, end = false, say = '', was = left() > 0, touched = Date.now(), o = document.createElement('div'); o.className = 'kgi yrd ov novb noruby otn';   // yrd＝開いている間は、夜の終わりの開き直しを待つ（yoru.js）
    function next() { if (big) { a = 1000 + Math.floor(Math.random() * 9000); b = 100 + Math.floor(Math.random() * 900); return; } a = 12 + Math.floor(Math.random() * 7); b = 13 + Math.floor(Math.random() * 6); } next();
    o.innerHTML = '<div role="dialog" aria-label="大人の方の確認"><h2>' + (K ? '暗証番号を入れてください' : '大人の方の確認') + '</h2><p role="status"></p><div class="kgv"></div><div class="kgk">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button class="noic" data-d="' + n + '">' + n + '</button>'; }).join('') + '<button class="noic" data-a="no">もどる</button><button class="noic" data-d="0">0</button><button class="noic" data-a="bs">1つ消す</button>' + (K ? '' : '<button class="noic go" data-a="ok">決定</button>') + '</div></div>';
    function draw() {
      var w = left(), p = o.querySelector('p'), t = w ? 'まちがいが続いたので、あと ' + (w > 60000 ? Math.ceil(w / 60000) + '分' : Math.ceil(w / 1000) + '秒') + ' 待ってください' : say || (K ? '大人の方だけの番号です（6けた）' : need ? '暗証番号を受け取っています…' : (big ? '暗証番号を受け取れませんでした。スマホの電卓で計算してください　' : '') + a + ' × ' + b + ' は？');
      if (p.textContent !== t) p.textContent = t; p.className = w || say ? 'ng' : ''; o.querySelector('.kgv').innerHTML = K ? [0, 1, 2, 3, 4, 5].map(function (i) { return '<i' + (i < v.length ? ' class="on"' : '') + '></i>'; }).join('') : v || '　';
      o.querySelectorAll('[data-d],[data-a="bs"],[data-a="ok"]').forEach(function (x) { x.disabled = !!w || busy || need && !K; });
    }
    return new Promise(function (done) {
      if (need) bring().then(function (r) {   // 届いたら番号で、置き場に無ければ かけ算で、確かめ直す。取れない時は開けない
        if (end) return; if (r === 'ng') { need = false; big = true; next(); touched = Date.now(); return draw(); }
        if (r === 'none') { con = false; } shut(null); ask().then(done);
      });
      var tm = setInterval(function () { var w = left() > 0; if (was && !w) say = ''; if (was || w) draw(); was = w; if (Date.now() - touched > (big ? 3 * IDLE : IDLE) && !w || !o.isConnected) shut(false); }, 500);
      function shut(r) { if (end) return; end = true; clearInterval(tm); removeEventListener('keydown', key, true); open = null; if (o.isConnected) o.parentNode.removeChild(o); if (r !== null) done(r); }
      async function check() {
        if (busy || left() || !v || need) return; busy = true; draw(); var r = false; try { r = K ? await mix(v, K.s, K.n) === K.h : +v === a * b; } catch (e) { console.error(e); } busy = false; if (end) return; if (r) { mem(NG, null); return shut(true); }
        miss(); v = ''; next(); was = left() > 0; say = K ? '番号がちがいます。もう一度入れてください' : 'ちがいます。' + a + ' × ' + b + ' は？'; draw();
      }
      function put(d, c) { touched = Date.now(); if (c === 'no') return shut(false); if (busy || left() || need) return; if (c === 'ok') return check(); if (c === 'bs') v = v.slice(0, -1); else if (v.length < (K ? 6 : big ? 7 : 4)) { v += d; say = K ? '' : say; } draw(); if (K && v.length === 6) check(); }
      function key(e) { e.stopPropagation(); if (/^\d$/.test(e.key)) put(e.key); else if (e.key === 'Backspace') put('', 'bs'); else if (e.key === 'Escape') put('', 'no'); else if (e.key === 'Enter' && !K && !(e.target.closest && e.target.closest('.kgi button'))) put('', 'ok'); }
      ['pointerdown', 'touchstart', 'touchmove'].forEach(function (k) { o.addEventListener(k, function (e) { e.stopPropagation(); }, { passive: true }); });   // 下の画面の歩く・さわる を動かさない
      o.addEventListener('click', function (e) { e.stopPropagation(); var q = e.target.closest('button'); if (q && !q.disabled) put(q.dataset.d, q.dataset.a); });
      addEventListener('keydown', key, true); open = o; document.documentElement.appendChild(o); draw();
    });
  }
  root.Kagi = { ID: ID, ask: ask, make: make, take: take, has: function () { return !!mine(); }, old: function () { var k = mem(KEY); return !good(k) || !(Date.now() - k.at < 6 * 36e5); } };
})(window);
