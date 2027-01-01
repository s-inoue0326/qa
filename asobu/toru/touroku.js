// 問題集の登録（本人 2027-01-01）。並ぶ本＝この端末に届いている宿題に付いた本・ここで表紙を撮った本（Pack.books）・前に登録した本（Pack.hons）
// 印は、題が chi5:hon: の1問のまとまりにして、宿題の紙と同じ道（pack.js の sync → 中継の toSave）で、学年の同じ子の iPad へ届く。表紙の写真は、題名を読む時に中継へ送るだけで、残さない
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, KID = null, L = [], busy = false, open = '';
  try { KID = JSON.parse(sessionStorage.getItem('toru_oya')); } catch (e) { console.error(e); } if (!KID || !(KID.g >= 1) || KID.y) { location.replace('../../enkaku/'); return; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function say(t, ng) { $('st').textContent = t; $('st').className = ng ? 'ng' : ''; }
  function hex(n) { return Array.from(crypto.getRandomValues(new Uint8Array(n)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function z(n) { return ('0' + n).slice(-2); }
  $('hd').textContent = (KID.n || KID.g + '年生') + 'の 問題集';
  // 今の印：同じ本の、いちばん新しい物
  function now() { var o = {}; Pack.hons().map(Kyoka.read).forEach(function (x) { if (x && x.g === KID.g && !(o[x.id] && o[x.id].a >= x.a)) o[x.id] = x; }); return o; }
  async function list() {
    var l = (await Pack.books()).slice(), o = now(), own = await Pack.own(); Pack.hons().forEach(function (p) { if (p.g === KID.g && p.bk && !l.some(function (b) { return b.id === p.bk.id; })) l.push(p.bk); });
    Object.keys(NEW).forEach(function (i) { if (!l.some(function (b) { return b.id === i; })) l.unshift(NEW[i]); });
    var g = {}; Pack.all().forEach(function (p) { if (p.bk) (g[p.bk.id] = g[p.bk.id] || []).push(p.g); });   // ほかの学年の子だけが使っている本は、出さない
    L = l.filter(function (b) { return o[b.id] ? o[b.id].m !== 'x' : NEW[b.id] || !g[b.id] || g[b.id].indexOf(KID.g) >= 0; }); return own;
  }
  var NEW = {}, W = [['m', 'まだ'], ['p', '途中'], ['o', '終わった']];
  async function draw() {
    var own = await list(), o = now(); $('l').innerHTML = L.map(function (b) {
      var x = o[b.id], m = open === b.id ? 'p' : x && x.m, p = x && Pack.hons().filter(function (q) { var r = Kyoka.read(q); return r && r.id === b.id && r.a === x.a; })[0], sent = p && own.sent[p.id];
      return '<div class="hn" data-b="' + b.id + '"><h2><i style="background:' + esc(b.c) + '"></i><span>' + esc(b.t) + '</span></h2><p class="sub">この本は、どこまで やりましたか？</p><div class="op">' + W.map(function (w) { return '<button data-m="' + w[0] + '" aria-pressed="' + (m === w[0]) + '">' + w[1] + '</button>'; }).join('') + '</div>'
        + (m === 'p' ? '<div class="pg"><input type="number" inputmode="numeric" min="1" max="999" aria-label="終わったページ" value="' + (x && x.m === 'p' ? x.n : '') + '"><span>ページまで 終わり</span><button data-pg>決定</button></div>' : '')
        + (x && open !== b.id ? '<p class="ok">' + (sent ? '✓ 届けました' : 'まだ送れていません。電波のよい所で、この画面をもう一度開いてください。') + '</p>' : '') + '</div>';
    }).join('') || '<p class="sub">まだ本がありません。上のボタンで、表紙を撮ってください。</p>';
  }
  async function put(b, m, n) {
    if (busy) return; busy = true; open = ''; say('送っています…'); var d = new Date(), y = d.getFullYear(), M = z(d.getMonth() + 1), D = z(d.getDate());
    try { await Pack.add({ id: 't' + z(y % 100) + M + D + hex(3), d: y + '-' + M + '-' + D, g: KID.g, t: Kyoka.dai(m, n, Date.now()), n: 1, q: [['1と 2では、大きいのは どれ？', '2', '1', '0', '本の 登録です。']], bk: b }); if (!await Pack.sync()) throw new Error('つながっていません'); say('届けました。iPadのはじめの画面を開いた時に入ります。'); }
    catch (e) { console.error(e); say('送れませんでした。電波のよい所で、この画面をもう一度開いてください。', true); } busy = false; draw();
  }
  $('l').addEventListener('click', function (e) {
    var t = e.target.closest('button'), c = t && t.closest('.hn'), b = c && L.filter(function (x) { return x.id === c.dataset.b; })[0], n; if (!b || busy) return;
    if (t.dataset.m === 'p') { open = b.id; return void draw().then(function () { var i = document.querySelector('[data-b="' + b.id + '"] input'); if (i) i.focus(); }); } if (t.dataset.m) return void put(b, t.dataset.m, 0);
    n = Math.round(+c.querySelector('input').value); if (!(n >= 1 && n <= 999)) return say('終わったページの数字を入れてください。', true); put(b, 'p', n);
  });
  $('bk').onclick = function () { location.href = '../../enkaku/'; };
  async function jpg(f) { var b = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 1500 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close(); return c.toDataURL('image/jpeg', 0.82).split(',')[1]; }
  $('f').addEventListener('change', async function () {
    var f = this.files[0], r, b; this.value = ''; if (!f || busy) return; busy = true; $('f').disabled = true; say('表紙を読んでいます…（20秒くらい）');
    try { r = await Hikae.call('toMake', [{ img: [await jpg(f)], g: KID.g, same: false, sk: 0, mk: 0, books: (await Pack.books()).map(function (x) { return { id: x.id, t: x.t }; }) }]);
      if (!r || r.kind !== 'cover') say('表紙ではないようです。表紙を、まっすぐ撮ってください。', true); else { b = await Pack.addBook(Object.assign({}, r.book, { id: r.bk || 'b' + hex(4) })); if (!b) say('題名を読めませんでした。もう一度撮ってください。', true); else { NEW[b.id] = b; say('「' + b.t + '」を足しました。下で「まだ」「途中」「終わった」を選んでください。'); } }
    } catch (e) { console.error(e); say(/LIMIT/.test(e.message) ? '今日使える分を使い切りました。明日また使えます。' : '読めませんでした。電波のよい所で、もう一度撮ってください。', true); } busy = false; $('f').disabled = false; draw();
  });
  (async function () { await draw(); for (var i = 0; i < 20 && !window.Hikae; i++) await new Promise(function (ok) { setTimeout(ok, 200); }); try { await Pack.sync(); } catch (e) { console.error(e); say('電波が届かないため、前に見た時の本を出しています。', true); } draw(); })();
})();
