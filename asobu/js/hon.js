// 本だな（読んだ本を、表紙の写真でしまう）。本人の依頼 2026-12-27「文字の本を毎日かなり読む子の読書を取り込みたい」
// 決まり：
//   ・好きで読んでいるので、ごほうび（コイン・経験値）、冊数の目標、続けた日数、きょうだいとの比べ、内容のテストは付けない
//   ・こちらから誘わない（本人 12-28「毎日何冊も読む習慣の邪魔をしない」）。しまった後に本の話へ誘う・何日か後に聞く、はしない。話すのは、本人が本のページを開いて選んだ時だけ
//   ・小学生は、文字が中心の本（児童書・小説・伝記・読み物）だけしまえる（本人 12-28）。絵本・まんが・図鑑は止め、迷う時と調べられない時は、おうちの人が決める。前からある本は消さない。小さい子（s.small）は絵本でよく、写真を送らない
//   ・背表紙が並んだ1枚・表紙を並べた1枚でも、まとめてしまえる。何冊写っているかは中継（hoShelf）が見る。題名を読むために写真を送るが、中継には残らない
//   ・表紙の写真と書いた言葉は、この端末の IndexedDB（kids_hon）だけに置く。公開の場所に置かない。送るのは、しまう時に題名を読む写真（hoShelf）と、本人が「本の話」を始めた時の表紙と答えだけ（honmon.js）
// 記録：s.hon = { k: 本だなの番号, l: [[番号, 日, 気持ち, 背の色, 読んだ回数, 話した日（今は使わない）, 題名, ページ数], …] }（控えにも入る。題名とページ数は無いことがある）。写真 { img } と言葉 { w: 線 } は kids_hon の「本だなの番号:本の番号」
(function (root) {
  'use strict';
  var MOOD = [['🤩', 'わくわく'], ['😆', '笑った'], ['😢', '泣いた'], ['😱', 'ドキドキ'], ['💡', 'なるほど'], ['🤔', 'ふしぎ']];
  var Hon = { MOOD: MOOD };
  function id() { return Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  Hon.of = function (s) { var h = s.hon; if (!h || !h.k) h = s.hon = { k: id(), l: h && h.l || [] }; return h; };
  Hon.add = function (s, day, color, title) { var b = [id(), day, -1, color, 1, '', title || '', 0]; Hon.of(s).l.push(b); return b; };
  Hon.del = function (s, b) { var h = Hon.of(s); h.l = h.l.filter(function (x) { return x[0] !== b[0]; }); };
  // 同じ題名の本（空白・記号のちがいは見ない）
  function bare(t) { return String(t || '').normalize('NFKC').replace(/[\s・･:：\-－ー〜~。、!！?？「」『』()（）\[\]【】]/g, '').toLowerCase(); }
  Hon.same = function (s, t) { t = bare(t); if (!t) return null; return Hon.of(s).l.filter(function (b) { return bare(b[6]) === t; })[0] || null; };
  // しまってよい本か：1 よい、-1 止める（絵本・まんが・図鑑・本でない物）、0 おうちの人に聞く
  Hon.may = function (kind) { return kind === 'moji' ? 1 : /^(ehon|manga|zukan|hoka)$/.test(kind || '') ? -1 : 0; };
  // 写真の点（RGBA の並び）から、背の色と、何も写っていない写真（真っ白・真っ黒・一色）かを出す
  Hon.look = function (d) {
    var n = 0, m = [0, 0, 0], s = 0, q = 0, i, y; for (i = 0; i < d.length; i += 4) { n++; m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; y = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; s += y; q += y * y; }
    m = m.map(function (x) { return x / n; }); var a = (m[0] + m[1] + m[2]) / 3, k = Math.min(1.9, a > 5 ? 118 / a : 1);   // 色は少し強く、明るさはそろえる（上に白い線を引くため）
    return { blank: Math.sqrt(Math.max(0, q / n - s / n * (s / n))) < 6, color: '#' + m.map(function (x) { return ('0' + Math.round(Math.max(30, Math.min(205, (a + (x - a) * 1.7) * k))).toString(16)).slice(-2); }).join('') };
  };
  if (typeof module !== 'undefined') { module.exports = Hon; return; }

  var DB = 'kids_hon', ST = 'hon';
  function db(mode, f) {
    return new Promise(function (ok, ng) {
      var q = indexedDB.open(DB, 1); q.onupgradeneeded = function () { q.result.createObjectStore(ST); }; q.onerror = function () { ng(q.error); };
      q.onsuccess = function () { var d = q.result, t, r; try { t = d.transaction(ST, mode); r = f(t.objectStore(ST)); } catch (e) { d.close(); return ng(e); } t.oncomplete = function () { d.close(); ok(r.result); }; t.onerror = t.onabort = function () { d.close(); ng(t.error); }; };
    });
  }
  function draw(w, W, H) { return '<svg class="hon-w" viewBox="0 0 ' + (W || 300) + ' ' + (H || 200) + '" aria-hidden="true">' + w.map(function (l) { return '<path d="M' + l.map(function (p) { return p[0] + ' ' + p[1]; }).join('L') + (l.length < 2 ? 'h.1' : '') + '"/>'; }).join('') + '</svg>'; }
  // 広さの決まっていない板に書いた字：書いた所だけを見せる
  function draws(w) { var x0 = 1e9, y0 = 1e9, x = 0, y = 0; w.forEach(function (l) { l.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x = Math.max(x, p[0]); y = Math.max(y, p[1]); }); }); return draw(w.map(function (l) { return l.map(function (p) { return [p[0] - x0 + 6, p[1] - y0 + 6]; }); }), x - x0 + 12, Math.max(30, y - y0 + 12)); }
  // 指かペンで書く板。change(線) は、線が変わるたびに呼ぶ。大きさは 300×200 の決まり
  // free＝入れ物いっぱいの板（本の話）。1目もりは画面の2点。more() で下へ広がり、down()・up() で送れる。書いた字は、広げても消えない
  Hon.pad = function (d, change, free) {
    var L = [], cur = null, pen = false, W = free ? Math.max(120, Math.round(d.clientWidth / 2)) : 300, H = free ? Math.max(50, Math.round(d.clientHeight / 2) - 2) : 200;
    function at(e) { var r = d.querySelector('svg').getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * W), Math.round((e.clientY - r.top) / r.height * H)]; }
    function re() { var y = d.scrollTop; d.innerHTML = draw(L, W, H); d.scrollTop = y; change(L); } re();
    d.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
    d.addEventListener('pointerdown', function (e) { if (e.pointerType === 'pen') { if (!pen && cur) L.pop(); pen = true; } else if (pen || cur && !e.isPrimary) return; cur = { id: e.pointerId, l: [at(e)] }; try { d.setPointerCapture(e.pointerId); } catch (x) {} L.push(cur.l); re(); });   // ペンで書く時は、画面についた手を無視する
    d.addEventListener('pointermove', function (e) { if (!cur || cur.id !== e.pointerId) return; var p = at(e), z = cur.l[cur.l.length - 1]; if (Math.hypot(p[0] - z[0], p[1] - z[1]) < 2) return; cur.l.push(p); re(); });
    ['pointerup', 'pointercancel'].forEach(function (k) { d.addEventListener(k, function (e) { if (cur && cur.id === e.pointerId) cur = null; }); });
    return { lines: L, undo: function () { L.pop(); cur = null; re(); }, clear: function () { L.length = 0; cur = null; re(); },
      fill: function () { var k = d.clientWidth / 2 / W, h = Math.round(d.clientHeight / 2 / k) - 2; if (h > H) { H = h; re(); } },   // 入れ物が大きくなった時に、下まで書けるようにする
      more: function () { var h = Math.round(d.clientHeight * 0.6 * W / Math.max(1, d.clientWidth)); if (d.scrollTop + d.clientHeight * 1.5 >= d.scrollHeight) { H += h; re(); } d.scrollTop += d.clientHeight * 0.6; }, up: function () { d.scrollTop = 0; } };
  };
  // E＝画面の道具（ui.js が渡す）：{ s(), $, $$, on, el, show, ask, BK, save, today, friendArt, home, at, grown, reach, call }
  Hon.make = function (E) {
    var $ = E.$, on = E.on, el = E.el, urls = [], P = root.HonSha, note = '', mon = E.farm ? E.farm({ data: get, put: put, url: url, date: date, of: Hon.of, pad: Hon.pad, shelf: open, cover: cover, fill: fill }) : null;   // mon＝本スターファーム（honmon.js）
    function key(b) { return Hon.of(E.s()).k + ':' + b[0]; }
    function get(b) { return db('readonly', function (o) { return o.get(key(b)); }).catch(function (e) { console.error(e); return { err: 1 }; }); }   // err＝読めなかった（無い本とはちがう。空と思って上書きしない）
    function put(b, f) { return db('readwrite', function (o) { var r = o.get(key(b)); r.onsuccess = function () { o.put(Object.assign({}, r.result, f), key(b)); }; return r; }); }   // 読むのと書くのを1回で。読めなければ書かない
    function url(a) { var u = URL.createObjectURL(new Blob([a], { type: 'image/jpeg' })); urls.push(u); return u; }
    function free() { urls.forEach(function (u) { URL.revokeObjectURL(u); }); urls = []; }
    // 表紙。写真が無い本（背表紙だけ撮った本）は、題名と背の色で作った表紙にする
    function cover(b, u) { if (u) return '<img class="hon-c" src="' + u + '" alt="本の表紙">'; var c = b[3] || '#7a5a3a', y = parseInt(c.slice(1, 3), 16) * 0.3 + parseInt(c.slice(3, 5), 16) * 0.59 + parseInt(c.slice(5, 7), 16) * 0.11; return '<span class="hon-c no" style="background:' + c + ';color:' + (y > 150 ? '#221a10' : '#fff') + '">' + (b[6] ? '<b class="noruby">' + E.esc(b[6]) + '</b>' : '📖') + '</span>'; }
    // 並んだ表紙の写真は、画面に見えた分から1枚ずつ読む（古い iPad を重くしない）。box＝入れ物、of(要素)＝その本
    function fill(box, of, then) {
      var me = E.at(), q = [], run = false, io = new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); q.push(e.target); } }); go(); }, { root: null, rootMargin: '300px' });
      async function go() { if (run) return; run = true; while (q.length && me === E.at()) { var t = q.shift(), b = of(t), v = await get(b); if (me !== E.at()) break; if (v && v.img) { var c = t.querySelector('.hon-c'); if (c) c.outerHTML = cover(b, url(v.img)); } if (then) then(t, b, v); } run = false; if (me !== E.at()) io.disconnect(); }
      [].forEach.call(box.children, function (c) { io.observe(c); });
    }
    function pop(html, c) { var o = el('<div class="ov mid"><div class="panel hon-p ' + (c || '') + '">' + html + '</div></div>'); document.body.appendChild(o); return o; }
    function date(d) { return +d.slice(5, 7) + '月' + +d.slice(8) + '日'; }
    function when(o, q, f) { on(q, function () { f(); }, o); }
    function small() { return !!E.s().small; }

    // ---- 本だな ---- 表紙が並ぶ
    function open() {
      free(); var s = E.s(), l = Hon.of(s).l.slice().reverse(), fa = E.friendArt(s.friend), t = note; note = '';
      E.show('<div class="top"><div class="me" style="font-size:22px">わたしの本だな</div>' + E.BK + '</div><div class="scr hon-s"><div class="in2">'
        + '<div class="hon-h"><img class="' + (fa.flip ? 'fl' : '') + '" src="' + (l.length ? fa.joy || fa.idle : fa.idle) + '" alt=""><div class="hon-t"><b>' + (t || (l.length ? 'どんな本を読んだの？' : '読んだ本を写すと、ここに並ぶよ。')) + '</b></div></div>'
        + '<label class="hon-add" id="hal" role="button">📷 読んだ本をしまう<input id="ha" type="file" accept="image/*" capture="environment"></label>' + (small() ? '' : '<p class="hon-n">何冊かを並べて、1枚で撮ってもいいよ。背表紙でもいいよ。</p>')
        + (mon ? '<div class="row c" style="margin-bottom:14px"><button id="hfm" data-ic="🐾">本スターファーム</button></div>' : '')
        + '<div class="hon-k">' + l.map(function (b, i) { return '<button class="noic" data-hb="' + i + '" aria-label="' + (b[6] ? E.esc(b[6]) : date(b[1]) + 'の本') + '">' + cover(b) + (mon && mon.has(b) ? '<em class="' + (mon.has(b).off ? 'off' : '') + '">🐾</em>' : '') + '</button>'; }).join('') + '</div></div></div>');
      on('#bk', function () { free(); E.home(); }); on('[data-hb]', function (b) { book(l[+b.dataset.hb]); }); on('#hfm', function () { var D = window.Densetsu; (D ? D.start('honster', { img: 'img/bg/honfarm.webp' }) : Promise.resolve()).then(function () { if ($('#hfm')) mon.farm(); }); });
      fill($('.hon-k'), function (t) { return l[+t.dataset.hb]; }); shoot($('#hal'), small() ? '本の表紙を、写してね' : '本を写してね。何冊かいっしょでもいいよ', take);
    }
    // 撮るボタン（label と input）。使える端末では、四角の出るカメラを開く。f(canvas か、だめだった理由の文字)
    function shoot(lab, t, f) {
      var i = $('input', lab); i.addEventListener('click', async function (e) { if (!P.live()) return; e.preventDefault(); var me = E.at(), c = await P.camera({ t: t }); if (me !== E.at()) return; if (c === 'ng') return E.ask('カメラを開けなかったよ。<br>もう一度押すと、いつものカメラで撮れるよ。', ['わかった']); if (c) f(c); });
      i.addEventListener('change', async function () { var g = i.files[0], me = E.at(), c; i.value = ''; if (!g) return; try { c = await P.load(g); } catch (x) { console.error(x); c = x.message === 'blank' ? 'blank' : 'photo'; } if (me === E.at()) f(c); });
    }
    function bad(w, again) { var o = pop('<h2>' + (w === 'blank' ? '何も写っていないみたい' : w === 'none' ? '本が見つからなかったよ' : '写真を読めなかったよ') + '</h2><div class="row c"><label class="hon-re" role="button">📷 もう一度撮る<input type="file" accept="image/*" capture="environment"></label><button data-no data-ic="✋">やめる</button></div>'); when(o, '[data-no]', function () { o.remove(); }); shoot($('.hon-re', o), '本を写してね', function (c) { o.remove(); again(c); }); }

    // ---- 撮った後 ---- 1冊なら角を見せて確かめる。何冊か写っていれば一覧にする
    var line = Promise.resolve();   // まとめてしまう順番。前の分が終わってから、同じ題名があるかを見る
    var busy = -1;   // 今、写真を見ている画面の番号（E.at）。途中でホームへもどっても、次の画面ではまた撮れる
    async function take(c) {
      if (typeof c === 'string') return bad(c, take); var me = E.at(); if (busy === me) return; busy = me; try { await took(c); } catch (e) { console.error(e); if (me === E.at()) E.ask('できなかったよ<br>もう一度撮ってね', ['わかった']); } if (busy === me) busy = -1;
    }
    // 中継に写真を見てもらう。使えない時は null（おうちの人が決める）
    function see(c) { return Promise.resolve(E.reach()).then(function (y) { return y ? Promise.race([E.call('hoShelf', [{ img: P.jpg(c, 1500) }]), new Promise(function (ok) { setTimeout(ok, 45000); })]) : null; }).then(function (r) { return r && Array.isArray(r.l) ? r : null; }).catch(function (e) { console.error(e); return null; }); }
    async function took(c) {
      var me = E.at(), y = small(), f = root.Scan.cover(c, c.width, c.height), r = null, got = y, R = y ? null : see(c).then(function (z) { r = z; got = true; if (on1 && many() && me === E.at() && P.close) P.close(); }), on1 = false, a;
      function many() { return !!r && (r.l.length > 1 || r.l.length === 1 && r.face === 'se'); }
      async function look() { if (got) return true; var w = pop('<h2>本を見ているよ</h2><div class="hm-th"><i></i><i></i><i></i></div><div class="row c"><button data-no data-ic="✋">やめる</button></div>'), z = await Promise.race([R, new Promise(function (ok) { when(w, '[data-no]', function () { ok('no'); }); })]); w.remove(); return z !== 'no' && me === E.at(); }
      // 四角が見つからない時は、何が写っているかを先に見てもらう。見つかった時は、角を確かめている間に見てもらう
      if (!f) { if (!await look()) return; if (many()) return list(c, r); if (r && !r.face && !r.l.length) return bad('none', take); }
      on1 = true; a = await P.adjust(c, { q: f ? f.q : r && r.l[0] ? boxq(r.l[0].box) : null, live: function () { return me === E.at(); } }); on1 = false; if (me !== E.at() || !a) return;
      if (a === 're') { if (!P.live()) return $('#ha').click(); var c2 = await P.camera({ t: '本を写してね' }); if (me === E.at() && c2 && c2 !== 'ng') await took(c2); return; }
      if (!await look()) return; if (many()) return list(c, r);
      var x = await P.cut(c, a.q), z = r && r.l[0]; c.width = 0; if (me !== E.at() || !y && !await allow(z) || me !== E.at()) return;
      var old = z && Hon.same(E.s(), z.t); if (old && await E.ask('前にしまった本だね。<br>また読んだの？', ['また読んだ', 'べつの本']) === 0) { old[4]++; note = 'また読んだんだね！'; await E.save(); if (me === E.at()) open(); return; }
      var b = await keep(x, z); if (!b || me !== E.at()) return; note = '本だなにしまったよ！'; open(); var now = E.at(); setTimeout(function () { if (now === E.at() && !document.querySelector('.ov')) mood(b); }, 1300);   // しまった知らせを見せてから、気持ちを聞く
    }
    function boxq(b) { return [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].map(function (p) { return [p[0] / 1000, p[1] / 1000]; }); }
    function wipe(b) { return db('readwrite', function (t) { return t.delete(key(b)); }).catch(function (e) { console.error(e); }); }   // この端末の写真と言葉を消す
    async function keep(x, z) {
      var s = E.s(), b = Hon.add(s, E.today(), x.color, z && z.t), ok = false; try { await put(b, { img: x.img, title: z && z.t || '', by: z && z.by || '' }); ok = await E.save() !== false; } catch (e) { console.error(e); } if (ok) return b; Hon.del(s, b); wipe(b); E.ask('しまえなかったよ<br>もう一度やってね', ['わかった']); return null;
    }
    // 小学生は、文字が中心の本だけ
    var KIND = { ehon: '絵本', manga: 'まんが', zukan: '写真や絵が多い図鑑', hoka: '読み物ではない本' };
    async function allow(z) {
      var m = Hon.may(z && z.kind); if (m > 0) return true; var i = await E.ask(m < 0 ? (z.t ? '<span class="noruby">『' + E.esc(z.t) + '』</span>は、<br>' : '') + KIND[z.kind] + 'みたい。<div class="sub">この本だなは、字がたくさんの本をしまう所だよ。</div>' : 'おうちの人に見てもらってね。<div class="sub">字がたくさんの本か、おうちの人が決めます。</div>', ['やめる', '👪 おうちの人']); if (i !== 1 || !await E.grown()) return false;
      return await E.ask('この本を本だなにしまいますか？<div class="sub">決まり：児童書・小説・伝記・読み物など、字が中心の本。</div>', ['やめる', 'しまう']) === 1;
    }
    // 何冊か写っていた時：一覧でちがう本を外して、まとめてしまう
    function list(c, r) {
      var l = r.l.map(function (z) { var m = Hon.may(z.kind), old = Hon.same(E.s(), z.t); return { z: z, m: m, old: old, on: m > 0, p: r.face === 'hyo' ? P.part(c, z.box) : null }; }), ok1 = false, run = false, o = pop('<h2>' + l.length + '冊見つけたよ</h2><p class="sub">ちがう本は、押すと外れるよ。</p><div class="hon-l"></div><div class="row c"><button class="go" data-ok data-ic="📚"></button><button data-no data-ic="✋">やめる</button></div>', 'wide'), bx = $('.hon-l', o);
      c.width = 0;
      function put1() {
        bx.innerHTML = l.map(function (q, i) { return '<button class="noic' + (q.on ? ' on' : '') + '" data-l="' + i + '"><u>' + (q.on ? '✓' : '') + '</u><i style="background:' + (q.z.c || '#8a5a2b') + '"></i><span><b class="noruby">' + (E.esc(q.z.t) || '題名が読めない本') + '</b><small>' + (q.m < 0 && !q.on ? KIND[q.z.kind] + 'は、しまえないよ' : !q.m && !q.on ? 'おうちの人に見てもらってね' : q.old ? 'また読んだ本' : '') + '</small></span></button>'; }).join('');
        var n = l.filter(function (q) { return q.on; }).length; $('[data-ok]', o).textContent = n + '冊をしまう'; $('[data-ok]', o).disabled = !n;
        on('[data-l]', async function (t) { if (run) return; var q = l[+t.dataset.l]; if (!q.on && q.m <= 0 && !ok1) { if (await E.ask((q.m < 0 ? KIND[q.z.kind] + 'みたい。<br>' : '') + 'おうちの人に見てもらってね。', ['とじる', '👪 おうちの人']) !== 1 || !await E.grown()) return; ok1 = true; } if (run) return; q.on = !q.on; put1(); }, bx);
      } put1();
      return new Promise(function (done) {
        when(o, '[data-no]', function () { if (run) return; o.remove(); done(); });
        when(o, '[data-ok]', async function () {
          if (run) return; run = true; $('[data-no]', o).disabled = true;
          var me = E.at(), s = E.s(), g = l.filter(function (q) { return q.on; }), n = 0, undo = [], seen = [], dup = 0, go, was = line; $('[data-ok]', o).disabled = true; line = new Promise(function (k) { go = k; }); await was; try {
          for (var i = 0; i < g.length; i++) { var q = g[i]; var same = q.old || Hon.same(s, q.z.t); if (same) { if (q.old && seen.indexOf(same) < 0) { same[4]++; undo.push(['r', same]); n++; } else dup++; seen.push(same); continue; } var b = null; try { var x = q.p ? await P.cut(q.p.c, q.p.q) : null; b = Hon.add(s, E.today(), q.z.c || x && x.color || '#7a5a3a', q.z.t); await put(b, x ? { img: x.img, title: q.z.t, by: q.z.by } : { title: q.z.t, by: q.z.by }); undo.push(['d', b]); seen.push(b); n++; } catch (e) { console.error(e); if (b) { Hon.del(s, b); wipe(b); } } }
          if (!n && dup < g.length || await E.save() === false) {   // 残せなかった時は、数えた分を元にもどして、一覧のまま もう一度押せるようにする
            undo.forEach(function (x) { if (x[0] === 'r') x[1][4]--; else { Hon.del(s, x[1]); wipe(x[1]); } }); run = false; if (me !== E.at()) return done(); $('[data-no]', o).disabled = false; put1(); return E.ask('しまえなかったよ<br>もう一度やってね', ['わかった']);
          }
          o.remove(); var ng = g.length - n - dup; if (me === E.at()) { note = (n ? n + '冊しまったよ！' : 'もう、本だなにあるよ。') + (ng ? ' ' + ng + '冊は、しまえなかったよ。' : ''); open(); } done();
          } finally { go(); }
        });
      });
    }
    function mood(b, back) {
      var o = pop('<h2 class="hon-q">この本を読んで、<br>どんな気持ち？</h2><div class="hon-m">' + MOOD.map(function (m, i) { return '<button class="noic" data-mo="' + i + '"><i>' + m[0] + '</i>' + m[1] + '</button>'; }).join('') + '</div><div class="row c"><button data-no data-ic="⏭️">とばす</button></div>');
      on('[data-mo]', function (t) { b[2] = +t.dataset.mo; E.save(); o.remove(); if (back) back(); }, o); when(o, '[data-no]', function () { o.remove(); if (back) back(); }); if (small() && root.Yomi && root.Yomi.ok()) root.Yomi.say('ほんを よんで、どんな きもち？');
    }

    // ---- 1冊を開く ---- 大きいボタンは1つ。ほかは小さい絵にまとめる
    async function book(b) {
      var me = E.at(), v = await get(b), m = mon && mon.has(b), y = small(); if (me !== E.at() || document.querySelector('.hon-p')) return; var t = b[6] || v && v.title || '';
      function ic(k, i, n) { return '<button class="noic" data-' + k + '><i>' + i + '</i>' + n + '</button>'; }
      var o = pop('<button class="noic hon-x" data-no aria-label="とじる">✕</button><div class="hon-b one">' + cover([0, 0, 0, b[3], 0, 0, t], v && v.img && url(v.img)) + '<div>' + (t ? '<p class="noruby hon-tt">' + E.esc(t) + '</p>' : '') + '<p class="sub">' + date(b[1]) + (b[4] > 1 ? '・' + b[4] + '回読んだ' : '') + (b[7] ? '・' + b[7] + 'ページ' : '') + (b[2] >= 0 ? '<br>' + MOOD[b[2]][0] + ' ' + MOOD[b[2]][1] : '') + '</p>' + (v && v.huh ? '<p class="sub">🤔 まだふしぎな所</p>' + (v.huh.t ? '<p class="noruby">' + E.esc(v.huh.t) + '</p>' : draws(v.huh.w)) : '') + (v && v.w ? draw(v.w) : '') + (m && m.off ? '<p class="sub">🌫️ 本スターは、この本に帰っているよ。</p>' : '') + '</div></div>'
        + (mon ? '<div class="row c"><button class="go hon-go" data-mn data-ic="' + (m ? '🐾' : '💬') + '">' + (m ? m.off ? 'おうちの人と見る' : E.esc(m.n) + 'に会う' : y ? 'よみきかせ できたよ' : 'この本の話をする') + '</button></div>' : '')
        + '<div class="hon-i">' + ic('m', '🙂', '気持ち') + ic('r', '🔄', 'また読んだ') + (y ? '' : ic('w', '✏️', '好きな言葉') + ic('pg', '🔢', 'ページ数')) + '<label class="hon-il" role="button"><i>📷</i>表紙<input type="file" accept="image/*" capture="environment"></label>' + (v && v.talk && v.talk.length ? ic('tk', '💬', '話したこと') : '') + ic('d', '🧹', '出す') + '</div>', 'hon-o');
      function shut() { o.remove(); } when(o, '[data-no]', shut); when(o, '[data-m]', function () { shut(); mood(b, function () { book(b); }); }); when(o, '[data-w]', function () { shut(); word(b); }); when(o, '[data-pg]', function () { shut(); pages(b); });
      when(o, '[data-mn]', function () { shut(); mon.meet(b, open); }); when(o, '[data-tk]', function () { shut(); talked(v); });
      when(o, '[data-r]', function () { b[4]++; E.save(); shut(); book(b); });
      shoot($('.hon-il', o), '表紙を写してね', async function retake(c) {
        if (typeof c === 'string') { shut(); return bad(c, retake); } var a = await P.adjust(c, { live: function () { return me === E.at(); } }); if (me !== E.at() || !a) return; if (a === 're') return $('.hon-il input', o) && $('.hon-il input', o).click(); var x = await P.cut(c, a.q); try { await put(b, { img: x.img }); b[3] = x.color; await E.save(); } catch (e) { console.error(e); return E.ask('残せなかったよ<br>もう一度やってね', ['わかった']); } if (me !== E.at()) return; shut(); open();
      });
      when(o, '[data-d]', async function () { shut(); if (await E.ask('この本を本だなから出す？', ['やめる', '出す']) !== 1 || me !== E.at()) return; var l = E.s().hon.l, at = l.indexOf(b); Hon.del(E.s(), b); if (await E.save() === false) { l = E.s().hon.l; if (at >= 0) l.splice(at, 0, b); return E.ask('出せなかったよ<br>もう一度やってね', ['わかった']); } wipe(b); if (me === E.at()) open(); });   // 残せたと分かってから、写真と言葉を消す
    }
    // ページ数：最後のページを撮るか、数字を入れる。記録に残すだけで、強さには使わない（本人 12-28）
    function pages(b) {
      var me = E.at(), o = pop('<h2>何ページの本？</h2><p class="sub" style="text-align:center">最後のページの、数字の所を写してね。<br>数字を入れてもいいよ。</p><div class="hon-pg"><input type="number" inputmode="numeric" min="1" max="2999" aria-label="ページ数" value="' + (b[7] || '') + '"> ページ</div><p class="sub hon-pm" aria-live="polite" style="text-align:center"></p><div class="row c"><label class="hon-re" role="button">📷 数字を撮る<input type="file" accept="image/*" capture="environment"></label><button data-no data-ic="✋">やめる</button><button class="go" data-ok data-ic="⭕">決定</button></div>'), i = $('.hon-pg input', o), t = $('.hon-pm', o);
      when(o, '[data-no]', function () { o.remove(); book(b); }); when(o, '[data-ok]', function () { var n = Math.round(+i.value); if (!(n > 0 && n < 3000)) { t.textContent = '数字を入れてから、押してね。'; return i.focus(); } b[7] = n; E.save(); o.remove(); book(b); });
      $('.hon-re input', o).addEventListener('change', async function (e) {
        var f = e.target.files[0], r = null; e.target.value = ''; if (!f) return; t.textContent = '数字を読んでいるよ…'; try { if (await E.reach()) r = await E.call('hoPage', [{ img: P.jpg(await P.load(f), 1400) }]); } catch (x) { console.error(x); } if (me !== E.at() || !o.isConnected) return;
        if (r && r.n) { i.value = r.n; t.textContent = '合っていたら「決定」を押してね。'; } else { t.textContent = '読めなかったよ。数字を入れてね。'; i.focus(); }
      });
    }
    // 本の中の声（AI）と話したこと。大人も、ここで読める
    // 大人が見る1行。ネットで見つけた中身そのものは、まだ読んでいない子のために出さない（出どころだけ）
    function known(v) {
      var i = v.info; if (v.par) return '<p class="sub">おうちの人が確かめて、モンスターを出しました。</p>'; var l = i && i.found ? (i.src || []).slice(0, 3) : []; if (!i) return '';
      return '<p class="sub">おうちの人へ：' + (!i.found ? '本の情報は見つかりませんでした。話のすじ道だけで聞いています。' : v.fit === 'yes' ? 'ネットで見つけた本の情報と、合う話でした。' : v.fit === 'none' || !v.fit ? 'ネットで見つけた本の情報を手がかりに、聞いています。' : 'ネットで見つけた本の情報と合うか、はっきりしない所があります。話を聞いてあげてください。') + (l.length ? '<br>出どころ：' + l.map(function (u) { return '<a class="noruby" href="' + E.esc(u) + '" target="_blank" rel="noopener noreferrer">' + E.esc(u.split('/')[2]) + '</a>'; }).join('、') : '') + '</p>';
    }
    function talked(v) { var o = pop('<h2>前に話したこと</h2><div class="hm-log">' + v.talk.map(function (q) { return '<p><small>AI：' + E.kana(E.esc(q.q || '')) + '</small><br>' + (q.f ? E.kana(E.esc(q.f[0])) : '') + '<span class="noruby hm-an">' + E.esc(q.a) + '</span>' + (q.f ? E.kana(E.esc(q.f[1])) : '') + '</p>'; }).join('') + '</div>' + known(v) + '<div class="row c"><button class="go" data-no data-ic="⭕">とじる</button></div>'); when(o, '[data-no]', function () { o.remove(); }); }
    // 言葉を1つ、自分の字で書いておく。判定はしない
    function word(b) {
      var P, o = pop('<h2>心に残った言葉を1つ書こう</h2><div class="hon-d">' + draw([]) + '</div><div class="row c"><button data-u data-ic="↩️">1つ戻す</button><button data-no data-ic="✋">やめる</button><button class="go" data-ok data-ic="⭕">できた</button></div>');
      P = Hon.pad($('.hon-d', o), function (l) { $('[data-ok]', o).disabled = $('[data-u]', o).disabled = !l.length; });
      when(o, '[data-u]', P.undo); when(o, '[data-no]', function () { o.remove(); book(b); });
      when(o, '[data-ok]', async function () { try { await put(b, { w: P.lines }); } catch (e) { console.error(e); return E.ask('言葉を残せなかったよ。もう一度押してね。', ['わかった']); } o.remove(); book(b); });
    }
    return { open: open };
  };
  root.Hon = Hon;
})(this);
