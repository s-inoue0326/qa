// 歩いて解く町。勉強アプリの問題画面の上に、枠（iframe）で開く。
// 学習の記録・今の位置・保存は勉強アプリ（親）が持つ。ここは「今の問題はどれか」を親に聞き、「答えを見た」「○△×」を親に渡すだけ。
// 親との約束は index.html の「町で解く」の所（window.__machi）。端末に残すのは、町の立ち位置・思い出した数・音の設定だけ（KEY）。
(function () {
  'use strict';
  var KEY = 'machi_se9b_v1', $ = function (q) { return document.querySelector(q); }, main = $('#main'), W = null, IM = {}, PIC = {}, art, FM, busy = false, quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var H = null; try { H = window.parent !== window && window.parent.__machi || null; } catch (e) {}
  function fresh() { return { auto: false, snd: true, recall: [], pos: TOWN.start.slice(), rc: [0, 0], wait: null, seen: 0 }; }
  var s = fresh(); try { s = Object.assign(s, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  // 二度押し：画面が替わった直後の0.45秒は、同じ所にある次のボタンを受け付けない
  var hot = 0; document.addEventListener('click', function (e) { var b = e.target.closest('#sh button,#card button,#ov button'); if (!b || b.closest('.set')) return; if (performance.now() - hot < 450) { e.stopPropagation(); e.preventDefault(); } else hot = performance.now(); }, true);
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function isDone(i) { return !!H.done(QS[i].id); }
  function sec(i) { return i < 5 ? 0 : 1; }
  function nextQ() { var id = H.cur(); for (var i = 0; i < QS.length; i++) if (QS[i].id === id && !isDone(i)) return i; return -1; }   // 今の問題は親（勉強アプリ）が決める
  function built(n) { return QS.filter(function (q, i) { return sec(i) === n && isDone(i); }).length; }
  function allDone() { return QS.every(function (q, i) { return isDone(i); }); }
  function seen() { return ['はじめて', '']; }
  function prop(i, lit) { var k = i + (lit ? 'L' : ''); return PIC[k] || (PIC[k] = propArt(QS[i].k, lit)); }
  function house(n) { return PIC['h' + n] || (PIC['h' + n] = lotArt(n)); }
  // ---- 町 ----
  var EV = QS.map(function (q, i) { return { id: 'q' + i, node: i, i: 0, at: q.at, after: q.after, block: [q.gate] }; }); TOWN.ev = EV;
  var WALL = []; TOWN.rows.forEach(function (r, y) { for (var x = 0; x < r.length; x++) if (r[x] !== ':' && r[x] !== '=') WALL.push([x, y]); });
  for (var hx = 5; hx < 11; hx++) LOTS.forEach(function (l) { for (var hy = l.y - 3; hy <= l.y; hy++) WALL.push([hx, hy]); });
  function state() { return { done: function (e) { return isDone(e.node); }, extra: built(0) < 5 ? WALL.concat([LINK]) : WALL }; }
  var GATE = { img: FieldArt.prop('gate'), pixel: true }; GATE.gate = GATE;   // 柵には▼を出さない
  function endWalk() { if (W) { W.stop(); W = null; } }
  function field() {
    endWalk(); main.className = ''; busy = false; 
    main.innerHTML = '<div id="fld"><canvas id="cv"></canvas><div id="tags"></div><div class="chip" id="todo"></div><div class="chip" id="bag"></div><div class="chip" id="ins" hidden></div><button id="nx" class="go" hidden>町の終わりへ</button><button id="fix" hidden>↩ 今の○△×を直す</button><div class="pad">' + ['up', 'left', 'right', 'down'].map(function (d) { return '<button data-d="' + d + '" aria-label="' + { up: '上', left: '左', right: '右', down: '下' }[d] + '"><svg viewBox="0 0 24 24"><path d="M12 4l9 14H3z" fill="currentColor"/></svg></button>'; }).join('') + '</div><div id="toast" hidden></div></div><div id="sh" hidden></div>';
    var sol = FM.solids(state()); if (!FM.free(s.pos[0], s.pos[1], sol)) s.pos = TOWN.start.slice();
    W = Walk.start({ canvas: $('#cv'), map: FM, art: art, pos: s.pos, state: state, speed: 5.5, hero: { img: IM.hero_1_idle, leg: [0.578, 0.835, 0] }, friend: { img: IM.pet_phoenix_1_idle },
      extras: function () {
        var o = QS.map(function (q, i) { return { img: prop(i, isDone(i)), x: q.prop[0] + 0.5, y: q.prop[1], pixel: true }; });
        LOTS.forEach(function (l, i) { o.push({ img: house(built(i)), x: l.x, y: l.y, pixel: true }); }); if (built(0) < 5) o.push({ img: FieldArt.prop('gate'), x: LINK[0], y: LINK[1], pixel: true }); return o;
      },
      actor: function (e, hx) { var d = isDone(e.node); return { img: IM[QS[e.node].mon + (d ? '_smile_joy' : '_wild_idle')], size: 2, live: true, flip: hx > (d ? e.after : e.at)[0] + 0.5, gate: GATE }; },
      busy: function () { return busy; }, onMove: function (p) { s.pos = p; },
      onEvent: function (e) { Sound.unlock(); var n = nextQ(); if (isDone(e.node)) return toast(QS[e.node].name + '「ここは終わったよ」'); if (e.node !== n) return toast('先に ▼ の敵へ行こう'); quiz(n); } });
    main.querySelectorAll('[data-d]').forEach(function (b) { var d = b.dataset.d; b.addEventListener('pointerdown', function (e) { e.preventDefault(); b.classList.add('on'); if (!busy) W.press(d); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (k) { b.addEventListener(k, function () { b.classList.remove('on'); if (W) W.release(d); }); }); });
    $('#fix').addEventListener('click', function () { H.back(); }); $('#nx').addEventListener('click', end); fixBtn(); hud(); resume();
  }
  function resume() { if (s.auto && W && nextQ() >= 0) setTimeout(function () { var n = nextQ(); if (W && !busy && s.auto && n >= 0 && W.idle()) W.go(QS[n].at[0], QS[n].at[1], EV[n]); }, 700); }
  function left() { var n = nextQ(); if (n < 0) return 0; return QS.filter(function (q, i) { return sec(i) === sec(n) && !isDone(i); }).length; }
  function hud() { if (!$('#todo')) return; var n = nextQ(); $('#todo').textContent = n < 0 ? (allDone() ? 'この町は終わり' : 'この続きは普段の形で') : (sec(n) + 1) + '区画め あと' + left() + '問'; $('#bag').innerHTML = '<span class="bk"></span>' + (built(0) + built(1)); $('#nx').hidden = n >= 0; }
  function toast(t, ms) { var e = $('#toast'); if (!e) return; e.hidden = false; e.innerHTML = t; clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, ms || 1700); }
  (function tags() {                      // 敵の上の札（はじめて／復習）
    requestAnimationFrame(tags); var b = $('#tags'); if (!b || !W) return; if (busy) { b.hidden = true; return; } b.hidden = false; var n = nextQ(), h = '', r = $('#fld').getBoundingClientRect(), a = W.screen(0, 0), u = W.screen(1, 0)[0] - a[0];
    if (!b.firstChild) { QS.forEach(function () { var d = document.createElement('div'); d.className = 'tag'; b.appendChild(d); }); }
    QS.forEach(function (q, i) { var d = b.children[i], p = W.screen(q.at[0], q.at[1]), x = p[0] - r.left, y = p[1] - r.top - u * (i === n ? 2.25 : 1.45), pd = $('.pad'), v = !isDone(i) && !(x < pd.offsetLeft + pd.offsetWidth + 30 && y > pd.offsetTop - 4) && x > -20 && x < r.width + 20 && y > 40 && y < r.height; d.hidden = !v; if (!v) return; if (d.offsetWidth) x = Math.max(d.offsetWidth / 2 + 4, Math.min(r.width - d.offsetWidth / 2 - 4, x)); var t = seen(i); d.textContent = t[0]; d.className = 'tag ' + t[1]; d.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-100%)'; });
  })();

  // ---- 問題 ----
  var key = null;
  function qHtml(i) { var q = QS[i]; return '<p class="sub">' + q.name + 'の問題　' + q.id + '</p><p class="q l">Q. ' + esc(H.text(q.id).q) + '</p>'; }
  function figHtml(i) { return FIG[QS[i].k] ? '<button class="fig" data-f="' + i + '" aria-label="図を大きく見る">' + figSvg(QS[i].k) + '</button>' : ''; }   // 答えの図。答えを見た後だけ出す。押すと大きくなる
  // 答え：短い答え→図→本人のメモパレ（ある問題だけ）→目印→答え＋根拠
  function aHtml(i) { var q = QS[i], x = H.text(q.id); return '<p class="q a">A. ' + esc(x.s || q.s) + '</p>' + (x.m ? '<div class="mp"><small>メモパレ</small>' + esc(x.m) + '</div>' : '') + figHtml(i) + '<div class="mp k"><small>この場所の目印</small>' + esc(q.mark) + '</div><p class="sa">' + esc(x.a) + '</p>' + (x.n ? '<p class="note">' + esc(x.n) + '</p>' : ''); }
  var shown = null;   // 開いている問題の「答えを見る」。親のタイマーが答えを開いたとき、こちらも開く
  function fixBtn() { var b = $('#fix'); b.hidden = !H.canBack(); clearTimeout(fixBtn.t); fixBtn.t = setTimeout(function () { b.hidden = true; }, 8000); }   // 押しまちがい防止：8秒で消す
  function quiz(i) {
    if (!H.open()) return; busy = true; Clock.still = true; var once = false, box = $('#sh'); main.className = 'quiz'; box.hidden = false; $('.pad').hidden = true; $('#fix').hidden = true; $('#nx').hidden = true; $('#ins').hidden = true; $('#toast').hidden = true; box.scrollTop = 0;
    hot = performance.now(); var seen1 = false, stop = ANSWER.self(box, { q: QS[i], head: qHtml(i), answer: aHtml(i), foot: '学習の記録に入ります。どれを押しても、ブロックは1個', wait: '読んでいる間、町は止まっています',
      opened: function () { if (!seen1) { seen1 = true; H.reveal(); } PIC[i] = prop(i, true); }, keys: function (f) { key = f; }, done: grade });
    shown = function () { var b = $('#see'); if (b && !seen1) { hot = 0; b.click(); hot = 0; } };
    function grade(g) {
      if (once) return; if (!H.grade(QS[i].id, g)) return toast('まだ記録できません。もう一度押してください'); once = true; key = null; shown = null; if (stop) stop(); delete PIC[i];
      if (built(sec(i)) === 5 && !s.rc[sec(i)]) s.wait = sec(i); save(); done(i);
    }
  }
  document.addEventListener('keydown', function (e) { if ($('#zoom')) { $('#zoom').remove(); e.preventDefault(); return; } if (key && !e.repeat && !$('#ov') && (e.key === ' ' || e.key === 'Enter' || /^[123]$/.test(e.key))) { if (e.target.tagName === 'BUTTON' && !/^[123]$/.test(e.key)) return; e.preventDefault(); key(e.key); } });
  function closeQ() { busy = false; Clock.still = quiet; main.className = ''; $('#sh').hidden = true; $('.pad').hidden = false; W.refresh(); hud(); fixBtn(); H.walk(); resume(); }
  function done(i) {
    var S2 = sec(i), n = built(S2), end = n === 5; Sound.play('put'); closeQ(); toast('<span class="bk"></span>ブロック＋1　' + (end ? '家が建った' : '柵が開いた'), 1900);
    var c = $('#ins'); c.hidden = false; c.innerHTML = ''; c.appendChild(ghost(n)); c.appendChild(document.createTextNode(n < 5 ? '家まで あと' + (5 - n) + '個' : '家が建った')); clearTimeout(done.t); done.t = setTimeout(function () { c.hidden = true; }, 3800);
    if (end && s.wait == null) { if (nextQ() < 0) end1(); return; }   // 直しただけ（この区画はもう思い出した）
    if (end) { busy = true; $('.pad').hidden = true; $('#fix').hidden = true; clearTimeout(recall.t); recall.t = setTimeout(function () { recall(S2); }, 1500); }
  }
  function ghost(n) { var c = cv(96, 72), g = c.getContext('2d'); g.globalAlpha = 0.25; g.drawImage(house(5), 0, 0); g.globalAlpha = 1; g.drawImage(house(n), 0, 0); return c; }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('.fig'), z = $('#zoom'); if (z) { if (performance.now() - z.t0 > 300) z.remove(); return; } if (!b) return; hot = 0;
    z = document.createElement('div'); z.id = 'zoom'; z.t0 = performance.now(); z.innerHTML = figSvg(QS[b.dataset.f].k) + '<p>押すと戻ります</p>'; $('#app').appendChild(z);
  });
  // ---- 地図だけで思い出す ----
  function over(cls) { var o = $('#ov'); if (o) o.remove(); o = document.createElement('div'); o.id = 'ov'; o.className = cls || ''; main.style.position = 'relative'; main.appendChild(o); return o; }
  function mapPic(n) {
    var y0 = AREA[n][0], h = 17, c = cv(16 * 32, h * 32), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.scale(2, 2); g.translate(0, -y0 * 16); g.drawImage(art.ground, 0, 0); var L = QS.map(function (q, i) { return { y: q.prop[1], x: q.prop[0] + 1, img: prop(i, false), i: i }; }).filter(function (q) { return sec(q.i) === n; }).concat([{ y: LOTS[n].y, x: 8, img: house(built(n)) }]);
    for (var y = 0; y < TOWN.rows.length; y++) { if (art.rows[y]) g.drawImage(art.rows[y], 0, (y + 1) * 16 - art.TALL); L.forEach(function (p) { if (p.y === y) g.drawImage(p.img, p.x * 16 - p.img.width / 2, (y + 1) * 16 - p.img.height); }); } return c;
  }
  function recall(n) {
    clearTimeout(recall.t); if ($('#ov')) return; H.recall(true); hot = performance.now();
    key = null; busy = true; var ids = QS.map(function (q, i) { return i; }).filter(function (i) { return sec(i) === n; }), j = -1, res = []; Sound.play('win');
    var o = over('r'); o.innerHTML = '<div class="map"><div></div></div><div class="box"><div class="w"></div></div>'; var m = o.querySelector('.map div'), b = o.querySelector('.box .w'); m.appendChild(mapPic(n));
    var pins = ids.map(function (i, k) { var p = document.createElement('span'), q = QS[i]; p.className = 'pin'; p.textContent = k + 1; p.style.left = (q.prop[0] + 1) / 16 * 100 + '%'; p.style.top = (q.prop[1] + 1.15 - AREA[n][0]) / 17 * 100 + '%'; m.appendChild(p); return p; });
    function step() {
      j++; if (j >= ids.length) { s.recall.push({ d: Date.now(), n: n, ok: res.filter(Boolean).length }); s.rc[n]++; s.wait = null; save(); return fin(); } pins[j].className = 'pin now'; var q = QS[ids[j]];
      b.innerHTML = '<p class="q">' + (j + 1) + '番の場所の問いと答えは？</p><p class="sub">敵と、答えの印は消してあります。歩いた道を思い浮かべて、頭の中で答えます</p><button class="go" style="margin-top:12px">答え合わせ</button>';
      b.querySelector('.go').addEventListener('click', function () { b.innerHTML = '<p class="sub">Q. ' + esc(H.text(q.id).q) + '</p><p class="q a">A. ' + esc(H.text(q.id).s || q.s) + '</p>' + figHtml(ids[j]) + '<div class="mp k"><small>この場所の目印</small>' + esc(q.mark) + '</div><div class="two"><button data-r="1">思い出せた</button><button data-r="0">出てこなかった</button></div>'; b.querySelectorAll('[data-r]').forEach(function (x) { x.addEventListener('click', function () { var ok = x.dataset.r === '1'; res.push(ok); pins[j].className = 'pin ' + (ok ? 'ok' : 'ng'); pins[j].textContent = ok ? '✓' : '–'; step(); }); }); });
    }
    function fin() { var last = nextQ() < 0; b.innerHTML = '<p class="q">5か所のうち、' + res.filter(Boolean).length + 'か所を思い出せた</p><p class="sub">' + (last ? '町の問題はここまでです' : '柵が開いて、次の5問へ行けます') + '</p><button class="go" style="margin-top:12px">' + (last ? 'つぎへ' : '次の区画へ') + '</button>'; b.querySelector('.go').addEventListener('click', out); }
    function out() { s.wait = null; save(); $('#ov').remove(); view(); }
    b.innerHTML = '<p class="q">' + '5問で、家が1軒建った' + '</p><p class="sub">最後に、地図だけを見て5か所を思い出します</p><button class="go" style="margin-top:12px">思い出す</button><p class="c"><button id="skip">今はとばす</button></p>'; b.querySelector('.go').addEventListener('click', step); $('#skip').addEventListener('click', out);
  }

  function view() { key = null; shown = null; clearTimeout(recall.t); QS.forEach(function (q, i) { delete PIC[i]; }); Clock.still = quiet; Sound.on = s.snd; H.walk(); field(); if (s.wait != null && built(s.wait) === 5) recall(s.wait); else { s.wait = null; if (nextQ() < 0) end(); } }
  function panel(t, h) { busy = true; var o = over(); o.style.background = '#f4f1ea'; o.innerHTML = '<div class="full"><div class="w card"><p class="q">' + t + '</p>' + h + '</div></div>'; return o; }
  function end1() { end(); }
  function end() {
    if ($('#ov')) return; var n = H.left(), all = allDone(); H.recall(true); panel(all ? '町の10問が終わりました' : 'ここからは普段の形で', (n > 0 ? '<p>この章の残りは' + n + '問です。</p><p class="note" style="margin-top:8px">' + (all ? '残りの10問は、普段の形で解いてください。明日、ホームに「覚えているかの確かめ」が出ます。町と普段の形で、どちらが時間あたりよく覚えられたかを比べます。' : '今の問題は、この町に場所がない問題です。') + '</p>' : '<p>この章の初回は全部終わりました。</p>') + '<button class="go" id="fin" style="margin-top:10px">普段の形へ戻る</button>'); $('#fin').addEventListener('click', function () { H.close(true); });
  }
  // 親から：設定を開く・答えを開く・問題が変わった
  window.MACHI = {
    show: function () { if (shown) shown(); },
    menu: function () { if (busy && !$('#ov')) return; if ($('#set')) { $('#ov').remove(); busy = false; return; } if ($('#ov')) return; panel('町の設定', '<div class="set" id="set"><button id="au"></button><button id="sn"></button><button class="go" id="cl">町へ戻る</button></div>'); function lb() { $('#au').textContent = '次の敵まで自動で歩く：' + (s.auto ? 'オン' : 'オフ'); $('#sn').textContent = '音：' + (s.snd ? 'オン' : 'オフ'); } lb(); $('#au').addEventListener('click', function () { s.auto = !s.auto; save(); lb(); }); $('#sn').addEventListener('click', function () { s.snd = Sound.on = !s.snd; save(); lb(); }); $('#cl').addEventListener('click', function () { $('#ov').remove(); busy = false; resume(); }); },
    // 「直す」で前の問題に戻ったとき：歩かせずに、その問題をすぐ開く
    redo: function () { var n = nextQ(); if (n < 0) return; clearTimeout(recall.t); s.wait = null; var o = $('#ov'); if (o) o.remove(); view(); quiz(n); }, busy: function () { return busy; }
  };

  // ---- はじめ ----
  if (!H) { main.innerHTML = '<div class="full"><div class="w card"><p class="q">ここは勉強アプリの中の町です</p><p class="note">勉強アプリで施工9章の「新しい問題」を開くと、問題の上に「町で解く」のボタンが出ます。</p><p><a href="../">勉強アプリを開く</a></p></div></div>'; return; }
  document.addEventListener('pointerdown', function () { H.touch(); }, true); document.addEventListener('keydown', function () { H.touch(); }, true);
  if (/[?&]check/.test(location.search)) return check();
  main.innerHTML = '<p style="color:#fff;margin:auto">町を用意しています…</p>';
  var fo = document.createElement('link'); fo.rel = 'stylesheet'; fo.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@500;700;900&display=swap'; document.head.appendChild(fo);   // 文字の読み込みを待たずに始める
  var names = ['hero_1_idle', 'pet_phoenix_1_idle']; QS.forEach(function (q) { names.push(q.mon + '_wild_idle', q.mon + '_smile_joy'); });
  Promise.all(names.map(function (n) { return new Promise(function (ok) { var i = new Image(); i.onload = i.onerror = ok; i.src = 'img/' + n + '.webp'; IM[n] = i; }); })).then(function () {
    art = FieldArt.build(TOWN); FM = GameField.make(TOWN); view();
    if (!s.seen && nextQ() >= 0 && !$('#ov')) { var o = over(); o.style.background = 'rgba(30,50,25,.55)'; o.innerHTML = '<div style="margin:auto;padding:16px;width:100%"><div class="w card"><p class="q">歩いて、10問を解く町</p><p>黄色い点をたどって敵に会うと、問題が出ます。行きたい所をさわるか、矢印で歩きます。1問でブロックが1個、5個で家が建ちます。</p><p class="note" style="margin-top:8px">○△×は、いつもの学習記録に入ります。歩く間と地図で思い出す間、周回タイマーは止まります（比べるための合計時間には入れます）。</p><button class="go">はじめる</button></div></div>'; busy = true; o.querySelector('.go').addEventListener('click', function () { Sound.unlock(); s.seen = 1; save(); o.remove(); busy = false; resume(); }); }
    window.ARUKU = { s: function () { return s; }, W: function () { return W; }, next: nextQ, busy: function () { return busy; } };   // 点検用
    document.documentElement.dataset.ready = 1;
  });

  // ---- 翌日の確かめ：町で解いた問題も普段の形で解いた問題も、同じ出し方で1回ずつ ----
  function check() {
    var L = H.checkList(), j = 0, ok = 0; document.documentElement.dataset.ready = 1;
    function step() {
      if (j >= L.length) return fin(); var x = L[j], b;
      main.innerHTML = '<div class="full"><div class="w"><p class="sub" style="margin:0 0 8px">覚えているかの確かめ　' + (j + 1) + ' / ' + L.length + '</p><div class="card"><p class="q l">Q. ' + esc(x.q) + '</p><button class="go">答えを見る</button><p class="note" style="margin:10px 0 0">学習の記録（連続正解・次の予定日）には入りません</p></div></div></div>'; b = main.querySelector('.card'); hot = performance.now();
      b.querySelector('.go').addEventListener('click', function () { if (performance.now() - hot < 450) return; hot = performance.now(); b.innerHTML = '<p class="q l">Q. ' + esc(x.q) + '</p><p class="q a">A. ' + esc(x.s || x.a) + '</p>' + (x.s ? '<p class="sa">' + esc(x.a) + '</p>' : '') + '<div class="two" style="margin-top:12px"><button data-r="1">思い出せた</button><button data-r="0">出てこなかった</button></div>'; b.querySelectorAll('[data-r]').forEach(function (e) { e.addEventListener('click', function () { if (performance.now() - hot < 450) return; H.check(x.id, e.dataset.r === '1'); j++; step(); }); }); });
    }
    function fin() { var r = H.result(); function m(v) { return v == null ? 'まだ' : v; }
      main.innerHTML = '<div class="full"><div class="w card"><p class="q">町と普段の形のちがい</p><table class="cmp"><tr><th></th><th>町</th><th>普段の形</th></tr><tr><td>1問あたりの時間</td><td>' + m(r.t.per) + '</td><td>' + m(r.n.per) + '</td></tr><tr><td>別の日に思い出せた</td><td>' + r.t.ok + ' / ' + r.t.chk + '</td><td>' + r.n.ok + ' / ' + r.n.chk + '</td></tr></table><p class="note">時間には、解き直し・歩き・地図で思い出す時間も入ります。比べたのは各' + r.t.n + '問と' + r.n.n + '問です（試作の町で先に見た4問は除く）。町と普段の形では問題がちがい、数も少ないので目安です。差が1〜2問なら「同じくらい」と見てください。</p><button class="go" id="fin">ホームへ</button></div></div>'; $('#fin').addEventListener('click', function () { H.close(true); }); }
    if (L.length) step(); else fin();
  }
})();
