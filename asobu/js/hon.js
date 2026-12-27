// 本だな（読んだ本を、表紙の写真でしまう）。本人の依頼 2026-12-27「文字の本を毎日かなり読む子の読書を取り込みたい」
// 決まり：
//   ・好きで読んでいるので、ごほうび（コイン・経験値）、冊数の目標、続けた日数、きょうだいとの比べ、内容のテストは付けない
//   ・必ず通るのは「撮る → これでいい」だけ。気持ち・言葉・思い出して話すのは、どれもとばせる
//   ・表紙の写真と書いた言葉は、この端末の IndexedDB（kids_hon）だけに置く。公開の場所に置かない。送るのは、本人が「本の話」を始めた時の表紙と答えだけ（honmon.js）
// 記録：s.hon = { k: 本だなの番号, l: [[番号, 日, 気持ち, 背の色, 読んだ回数, 話した日], …] }（控えにも入る）。写真 { img } と言葉 { w: 線 } は kids_hon の「本だなの番号:本の番号」
(function (root) {
  'use strict';
  var MOOD = [['🤩', 'わくわく'], ['😆', '笑った'], ['😢', '泣いた'], ['😱', 'ドキドキ'], ['💡', 'なるほど'], ['🤔', 'ふしぎ']];
  var Hon = { MOOD: MOOD, WAIT: 3 };
  function days(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
  function id() { return Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  Hon.of = function (s) { var h = s.hon; if (!h || !h.k) h = s.hon = { k: id(), l: h && h.l || [] }; return h; };
  Hon.add = function (s, day, color) { var b = [id(), day, -1, color, 1, '']; Hon.of(s).l.push(b); return b; };
  Hon.del = function (s, b) { var h = Hon.of(s); h.l = h.l.filter(function (x) { return x[0] !== b[0]; }); };
  // 「どんなお話だった？」と聞く本。3日以上前にしまって、まだ話していない本を、新しい順に1冊。1日に1回だけ
  Hon.ask = function (s, day) { var h = s.hon; if (!h || !h.l || h.a === day) return null; for (var i = h.l.length - 1; i >= 0; i--) if (!h.l[i][5] && days(h.l[i][1], day) >= Hon.WAIT) return h.l[i]; return null; };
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
      q.onsuccess = function () { var d = q.result, t = d.transaction(ST, mode), r = f(t.objectStore(ST)); t.oncomplete = function () { d.close(); ok(r.result); }; t.onerror = t.onabort = function () { d.close(); ng(t.error); }; };
    });
  }
  function draw(w) { return '<svg class="hon-w" viewBox="0 0 300 200" aria-hidden="true">' + w.map(function (l) { return '<path d="M' + l.map(function (p) { return p[0] + ' ' + p[1]; }).join('L') + (l.length < 2 ? 'h.1' : '') + '"/>'; }).join('') + '</svg>'; }
  // 指かペンで書く板。change(線) は、線が変わるたびに呼ぶ
  Hon.pad = function (d, change) {
    var L = [], cur = null, pen = false;
    function at(e) { var r = d.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 300), Math.round((e.clientY - r.top) / r.height * 200)]; }
    function re() { d.innerHTML = draw(L); change(L); } re();
    d.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
    d.addEventListener('pointerdown', function (e) { if (e.pointerType === 'pen') { if (!pen && cur) L.pop(); pen = true; } else if (pen || cur && !e.isPrimary) return; cur = { id: e.pointerId, l: [at(e)] }; try { d.setPointerCapture(e.pointerId); } catch (x) {} L.push(cur.l); re(); });   // ペンで書く時は、画面についた手を無視する
    d.addEventListener('pointermove', function (e) { if (!cur || cur.id !== e.pointerId) return; var p = at(e), z = cur.l[cur.l.length - 1]; if (Math.hypot(p[0] - z[0], p[1] - z[1]) < 2) return; cur.l.push(p); re(); });
    ['pointerup', 'pointercancel'].forEach(function (k) { d.addEventListener(k, function (e) { if (cur && cur.id === e.pointerId) cur = null; }); });
    return { lines: L, undo: function () { L.pop(); cur = null; re(); } };
  };
  // 写真を小さくする。大きい写真を2度広げないよう、読み終わったらすぐ片づける（古い iPad のため）
  function small(file) {
    return new Promise(function (ok, ng) {
      var u = URL.createObjectURL(file), i = new Image(); i.onerror = function () { URL.revokeObjectURL(u); ng(new Error('photo')); };
      i.onload = function () {
        try {
          var k = Math.min(1, 480 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k)); x.drawImage(i, 0, 0, c.width, c.height);
          var L = Hon.look(x.getImageData(0, 0, c.width, c.height).data); URL.revokeObjectURL(u); i.onload = i.onerror = null; i.src = ''; if (L.blank) return ng(new Error('blank'));
          c.toBlob(function (b) { c.width = c.height = 0; if (!b) return ng(new Error('photo')); b.arrayBuffer().then(function (a) { ok({ img: a, color: L.color }); }, ng); }, 'image/jpeg', 0.8);
        } catch (e) { URL.revokeObjectURL(u); ng(e); }
      }; i.src = u;
    });
  }

  // E＝画面の道具（ui.js が渡す）：{ s(), $, $$, on, el, show, ask, BK, save, today, friendArt, home, at }
  Hon.make = function (E) {
    var $ = E.$, on = E.on, el = E.el, urls = [], mon = E.farm ? E.farm({ data: get, put: put, url: url, date: date, of: Hon.of, pad: Hon.pad, shelf: open }) : null;   // mon＝本スターファーム（honmon.js。小さい子の記録には無い）
    function key(b) { return Hon.of(E.s()).k + ':' + b[0]; }
    function get(b) { return db('readonly', function (o) { return o.get(key(b)); }).catch(function (e) { console.error(e); }); }
    function put(b, f) { return get(b).then(function (v) { return db('readwrite', function (o) { return o.put(Object.assign({}, v, f), key(b)); }); }); }
    function url(a) { var u = URL.createObjectURL(new Blob([a], { type: 'image/jpeg' })); urls.push(u); return u; }
    function free() { urls.forEach(function (u) { URL.revokeObjectURL(u); }); urls = []; }
    function cover(b, u) { return u ? '<img class="hon-c" src="' + u + '" alt="本の表紙">' : '<span class="hon-c no" style="background:' + b[3] + '">📖</span>'; }
    function pop(html) { var o = el('<div class="ov mid"><div class="panel hon-p">' + html + '</div></div>'); document.body.appendChild(o); return o; }
    function date(d) { return +d.slice(5, 7) + '月' + +d.slice(8) + '日'; }
    function when(o, q, f) { on(q, function () { f(); }, o); }

    // ---- 本だな ----
    function open() {
      free(); var s = E.s(), l = Hon.of(s).l.slice().reverse(), q = Hon.ask(s, E.today()), fa = E.friendArt(s.friend);
      E.show('<div class="top"><div class="me" style="font-size:22px">わたしの本だな</div>' + E.BK + '</div><div class="scr hon-s"><div class="in2">'
        + '<div class="hon-h"><img class="' + (fa.flip ? 'fl' : '') + '" src="' + (l.length ? fa.joy || fa.idle : fa.idle) + '" alt=""><div class="hon-t">' + (q ? '<b>前に読んだ本のお話、聞きたいな！</b><button id="hq" data-ic="💬">話してあげる</button>' : '<b>' + (l.length ? 'どんな本を読んだの？' : '読んだ本の表紙を写すと、ここに並ぶよ。') + '</b>') + '</div></div>'
        + (mon ? '<div class="row c" style="margin-bottom:14px"><button id="hfm" data-ic="🐾">本スターファーム</button></div>' : '')
        + '<label class="hon-add" id="hal" role="button">📷 読んだ本をしまう<input id="ha" type="file" accept="image/*" capture="environment"></label>'
        + '<div class="hon-k">' + l.map(function (b, i) { var z = parseInt(b[0].slice(-3), 36) || 0; return '<button class="noic" data-hb="' + i + '" aria-label="' + date(b[1]) + 'の本" style="background-color:' + b[3] + ';height:' + (96 + z % 5 * 8) + 'px;margin-top:' + (36 - z % 5 * 8) + 'px;width:' + (46 + z % 3 * 5) + 'px"><i>' + (b[2] >= 0 ? MOOD[b[2]][0] : '📖') + '</i></button>'; }).join('') + '</div></div></div>');
      on('#bk', function () { free(); E.home(); }); on('[data-hb]', function (b) { book(l[+b.dataset.hb]); }); on('#hq', function () { told(q); }); on('#hfm', function () { var D = window.Densetsu; (D ? D.start('honster', { img: 'img/bg/honfarm.webp' }) : Promise.resolve()).then(function () { if ($('#hfm')) mon.farm(); }); });
      $('#ha').addEventListener('change', function (e) { var f = e.target.files[0]; e.target.value = ''; if (f) take(f); });
    }

    // ---- 撮った後：大きく見せて、選ぶまで進まない ----
    var busy = false;
    async function take(f) {
      if (busy) return; busy = true; var me = E.at(), x = null, why = ''; try { x = await small(f); } catch (e) { console.error(e); why = e.message; } busy = false; if (me !== E.at()) return;
      var o = pop((x ? '<h2>これでいい？</h2>' + cover([], url(x.img)) : '<h2>' + (why === 'blank' ? '何も写っていないみたい' : '写真を読めなかったよ') + '</h2>') + '<div class="row c">' + (x ? '<button class="go" data-ok data-ic="⭕">これでいい</button>' : '') + '<label class="hon-re" role="button">📷 ' + (x ? '撮り直す' : 'もう一度撮る') + '<input type="file" accept="image/*" capture="environment"></label><button data-no data-ic="✋">やめる</button></div>');
      $('input', o).addEventListener('change', function (e) { var g = e.target.files[0]; if (g) { o.remove(); take(g); } }); when(o, '[data-no]', function () { o.remove(); });
      when(o, '[data-ok]', async function () {
        if (busy) return; busy = true; var s = E.s(), b = Hon.add(s, E.today(), x.color), ok = false;
        try { await put(b, { img: x.img }); ok = await E.save() !== false; } catch (e) { console.error(e); } busy = false; if (!ok) { Hon.del(s, b); o.remove(); return E.ask('本をしまえなかったよ。もう一度やってみてね。', ['わかった']); }
        o.remove(); if (me === E.at()) mood(b, true);
      });
    }
    function mood(b, fresh) {
      var o = pop('<h2>' + (fresh ? '本だなにしまったよ！<br>' : '') + 'どんな気持ちになった？</h2><div class="hon-m">' + MOOD.map(function (m, i) { return '<button class="noic" data-mo="' + i + '"><i>' + m[0] + '</i>' + m[1] + '</button>'; }).join('') + '</div><div class="row c"><button data-no data-ic="⏭️">とばす</button></div>');
      on('[data-mo]', function (t) { b[2] = +t.dataset.mo; E.save(); o.remove(); next(); }, o); when(o, '[data-no]', function () { o.remove(); next(); });
      async function next() { open(); if (!fresh || !mon) return; var me = E.at(); if (await E.ask('本の中から、声がするよ。<br>本の話をしに行く？', ['話をする', 'また今度']) === 0 && me === E.at()) mon.meet(b, open); }
    }

    // ---- 1冊を開く ----
    async function book(b) {
      var me = E.at(), v = await get(b); if (me !== E.at() || document.querySelector('.hon-p')) return;
      var o = pop('<div class="hon-b one">' + cover(b, v && v.img && url(v.img)) + '<div><p><b>' + date(b[1]) + '</b>にしまった本' + (b[4] > 1 ? '<br>' + b[4] + '回読んだ' : '') + '</p>' + (b[2] >= 0 ? '<p>' + MOOD[b[2]][0] + ' ' + MOOD[b[2]][1] + '</p>' : '') + (v && v.w ? '<p class="sub">心に残った言葉</p>' + draw(v.w) : '') + '</div></div>'
        + '<div class="row c">' + (mon ? '<button class="go" data-mn data-ic="🐾">' + (mon.has(b) ? mon.has(b).n + 'に会う' : '話をしてよび出す') + '</button>' : '') + '<button data-w data-ic="✏️">' + (v && v.w ? '言葉を書き直す' : '心に残った言葉を書く') + '</button>' + (v && v.talk && v.talk.length ? '<button data-tk data-ic="💬">前に話したこと</button>' : '') + '<button data-m data-ic="🙂">気持ちを選ぶ</button><button data-r data-ic="🔄">また読んだ</button><button data-d data-ic="🧹">本だなから出す</button><button class="go" data-no data-ic="⭕">とじる</button></div>');
      when(o, '[data-no]', function () { o.remove(); }); when(o, '[data-m]', function () { o.remove(); mood(b); }); when(o, '[data-w]', function () { o.remove(); word(b); });
      when(o, '[data-mn]', function () { o.remove(); mon.meet(b, open); }); when(o, '[data-tk]', function () { o.remove(); talked(v); });
      when(o, '[data-r]', function () { b[4]++; E.save(); o.remove(); book(b); });
      when(o, '[data-d]', async function () { o.remove(); if (await E.ask('この本を本だなから出す？', ['やめる', '出す']) !== 1 || me !== E.at()) return; Hon.del(E.s(), b); await E.save(); db('readwrite', function (t) { return t.delete(key(b)); }).catch(function (e) { console.error(e); }); if (me === E.at()) open(); });
    }
    // 本の中の声（AI）と話したこと。大人も、ここで読める
    // 大人が見る1行。ネットで見つけた中身そのものは、まだ読んでいない子のために出さない（出どころだけ）
    function known(v) {
      var i = v.info; if (v.par) return '<p class="sub">おうちの人が確かめて、モンスターを出しました。</p>'; var l = i && i.found ? (i.src || []).slice(0, 3) : []; if (!i) return '';
      return '<p class="sub">おうちの人へ：' + (!i.found ? '本の情報は見つかりませんでした。話のすじ道だけで聞いています。' : v.fit === 'yes' ? 'ネットで見つけた本の情報と、合う話でした。' : v.fit === 'none' || !v.fit ? 'ネットで見つけた本の情報を手がかりに、聞いています。' : 'ネットで見つけた本の情報と合うか、はっきりしない所があります。話を聞いてあげてください。') + (l.length ? '<br>出どころ：' + l.map(function (u) { return '<a class="noruby" href="' + E.esc(u) + '" target="_blank" rel="noopener noreferrer">' + E.esc(u.split('/')[2]) + '</a>'; }).join('、') : '') + '</p>';
    }
    function talked(v) { var o = pop('<h2>前に話したこと</h2><div class="hm-log">' + v.talk.map(function (q) { return '<p><small>AI：' + E.kana(E.esc(q.q || '')) + '</small><br><span class="noruby">' + E.esc(q.a) + '</span></p>'; }).join('') + '</div>' + known(v) + '<div class="row c"><button class="go" data-no data-ic="⭕">とじる</button></div>'); when(o, '[data-no]', function () { o.remove(); }); }
    // 言葉を1つ、自分の字で書いておく。判定はしない
    function word(b) {
      var P, o = pop('<h2>心に残った言葉を1つ書こう</h2><div class="hon-d">' + draw([]) + '</div><div class="row c"><button data-u data-ic="↩️">1つ戻す</button><button data-no data-ic="✋">やめる</button><button class="go" data-ok data-ic="⭕">できた</button></div>');
      P = Hon.pad($('.hon-d', o), function (l) { $('[data-ok]', o).disabled = $('[data-u]', o).disabled = !l.length; });
      when(o, '[data-u]', P.undo); when(o, '[data-no]', function () { o.remove(); book(b); });
      when(o, '[data-ok]', async function () { try { await put(b, { w: P.lines }); } catch (e) { console.error(e); return E.ask('言葉を残せなかったよ。もう一度押してね。', ['わかった']); } o.remove(); book(b); });
    }
    // 前に読んだ本を思い出して、声に出して仲間に話す。聞き取り・採点はしない
    async function told(b) {
      var me = E.at(), v = await get(b); if (me !== E.at() || document.querySelector('.hon-p')) return; var h = Hon.of(E.s()), fa = E.friendArt(E.s().friend);
      var o = pop('<h2>どんなお話だった？</h2><div class="hon-b">' + cover(b, v && v.img && url(v.img)) + '<img class="hon-f' + (fa.flip ? ' fl' : '') + '" src="' + fa.idle + '" alt=""></div><p style="text-align:center">思い出して、声に出して教えてね。</p><div class="row c"><button class="go" data-ok data-ic="💬">話したよ</button><button data-no data-ic="⏰">また今度</button></div>');
      when(o, '[data-ok]', async function () { b[5] = h.a = E.today(); E.save(); o.remove(); await E.ask('教えてくれて、ありがとう！', ['とじる']); if (me === E.at()) open(); }); when(o, '[data-no]', function () { h.a = E.today(); E.save(); o.remove(); open(); });
    }
    return { open: open };
  };
  root.Hon = Hon;
})(this);
