// 親のリモコンの「宿題が少ない日・ない日」（2026-12-28、本人依頼「印刷は妻がやるので、リモコンに宿題の少ない日やない日の項目を出しておいてください。出すときに事前にチェックして」）
// ・紙の一覧は kami.json（順に出す）。少ない日は次の1枚、ない日は次の2枚。中身（PDF）を開いて確かめてから印刷し、「印刷した」を押すと、次の日は次の紙になる
// ・「たしかめ」の紙（after・gap）は、前の「たしかめ」を印刷した日から gap 日たつまで出さない
// ・印刷した日は qa_kami＝{ 端末: { 紙の id: 印刷した時刻 } }。家族のスマホとは onaji.js がそろえる
(function (root) {
  'use strict';
  var KEY = 'qa_kami', N = { few: 1, none: 2 }, L = null, mode = '', box = null, O = null, was = '';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function read() { try { var o = JSON.parse(localStorage.getItem(KEY)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function day(t) { var d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  // その学年で今日出す紙。今日もう印刷した紙を先に、足りない分を、まだ印刷していない紙から順に。l＝一覧、g＝学年、m＝{ id: 印刷した時刻 }、n＝枚数、t＝今
  function pick(l, g, m, n, t) {
    var a = l.filter(function (k) { return k.g === g; }), done = a.filter(function (k) { return m[k.id] && day(m[k.id]) === day(t); });
    var next = a.filter(function (k) { return !m[k.id] && (!k.after || m[k.after] && day(t) - day(m[k.after]) >= (k.gap || 0)); });
    return done.concat(next.slice(0, Math.max(0, n - done.length)));
  }
  function draw() {
    if (!box) return; var kids = O.kids().filter(function (k) { return k.g === 2 || k.g === 3; }), t = Date.now(), m = read(), h = ''; if (!kids.length) { if (was) box.innerHTML = was = ''; return; }
    h = '<div class="rg"><b>宿題の紙（印刷用）</b><div class="r2">' + [['few', '宿題が少ない日'], ['none', '宿題がない日']].map(function (x) { return '<button data-d="' + x[0] + '" aria-pressed="' + (mode === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (mode && !L) h += '<p class="sub">読みこんでいます…</p>';
    if (mode && L) h += kids.map(function (k) {
      var p = pick(L, k.g, m[k.key] || {}, N[mode], t);
      return '<div class="kc"><b>' + esc(k.label) + '<small>（' + k.g + '年生）</small></b>' + (p.length ? p.map(function (x) { var d = !!(m[k.key] || {})[x.id]; return '<div class="kp' + (d ? ' ok' : '') + '"><span>' + esc(x.title) + '<small>' + (x.test ? '力がついたかを見る紙です。' : '') + '問題1枚と答え1枚</small></span><a href="' + esc(x.file) + '" target="_blank" rel="noopener">中身を見る</a><button data-k="' + esc(k.key) + '" data-i="' + esc(x.id) + '" aria-pressed="' + d + '">' + (d ? '✓ 印刷した' : '印刷した') + '</button></div>'; }).join('') : '<p class="sub">用意した紙は、全部印刷しました。</p>') + '</div>';
    }).join('') + '<p class="sub">中身を見て、よければ印刷してください。「印刷した」を押すと、明日は次の紙になります。</p>';
    h += '</div>'; if (h !== was) box.innerHTML = was = h;
  }
  function tap(e) {
    var b = e.target.closest('button'), s = b && b.dataset; if (!s) return;
    if (s.d) { mode = mode === s.d ? '' : s.d; if (!L) fetch('kami.json?t=' + day(Date.now())).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (l) { L = l; draw(); }, function (x) { console.error(x); mode = ''; draw(); O.say('宿題の紙を読めませんでした。スマホの電波を確かめて、もう一度押してください。'); }); }
    if (s.i) { var m = read(), c = m[s.k] = m[s.k] || {}; if (c[s.i]) delete c[s.i]; else c[s.i] = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (x) { } if (O.mark) { var y = {}; y[s.i] = c[s.i] || 0; O.mark(s.k, y); } }
    draw();
  }
  // 家族のスマホとそろえる（onaji.js）。0＝印を消した紙
  function mine(k) { return read()[k] || {}; }
  function put(k, o) { var m = read(), c = {}; Object.keys(o).forEach(function (i) { if (o[i]) c[i] = o[i]; }); if (JSON.stringify(m[k] || {}) === JSON.stringify(c)) return; m[k] = c; try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { } draw(); }
  var X = { pick: pick, mine: mine, put: put, start: function (el, o) { box = el; O = o; el.addEventListener('click', tap); draw(); }, draw: draw };   // o＝{ kids(): [{ key, label, g: 学年 }], say(字), mark(端末, { 紙の id: 時刻か 0 }) }
  if (typeof module !== 'undefined') module.exports = X; else root.Kami = X;
})(typeof window === 'undefined' ? globalThis : window);
