// 1冊を、少しずつ届ける（本人 2026-12-30「テキストを一冊丸々入れたい。一回で取り込めない場合は、順番に切り取って徐々に入れて」）
// 本（PDF1つ か、続けて撮った写真）を この端末の kids_pack に置き、1日に読める分だけ順番に読んで、家族の iPad へ届ける。続きは、親のリモコンを開いた時に、見えない所（hon.html）で自動で読む
//   hon＝[{ id, b 本の番号2けた, k 'pdf'|'img', g 学年, y 5歳, nm 名前（この端末だけ）, n 1日に出すページ, all 全部の数, todo: [まだのページ], p: { ページ: 読みかけの受付番号と返事 }, wa: [[ページ, まとまりの番号]] 問題になって、送るのを待っている, ok 問題になった数, skip: [[ページ, わけ]], at 始めた日, st 今の様子, why, end 終わり, stop やめた }]
//   honf:<id>＝PDF、honi:<id>:<ページ>＝写真（届いたら消す）
// 先に読むのは、お子さんに出す分の20ページ先まで（途中でやめた時に、使わない分の利用料をかけない・中継が1度に見せる60こを、ほかの宿題がはみ出さない）。家族みんなで1日80ページのうち10ページは、その日に撮る宿題のために残す
(function (root) {
  'use strict';
  var AHEAD = 20, KEEP = 10, STEP = 6, EDGE = 2200, now = null;
  function hex(n) { return Array.from(crypto.getRandomValues(new Uint8Array(n)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function z(n) { return ('0' + n).slice(-2); }
  function day0() { var d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; }
  function blob(c) { return new Promise(function (ok, ng) { c.toBlob(function (b) { c.width = c.height = 0; b ? ok(b) : ng(new Error('ページを開けませんでした。')); }, 'image/jpeg', 0.82); }); }
  // ---- PDF ----
  async function open(f) { var u = function (p) { return new URL(p, location.href.split(/[?#]/)[0]).href; }, L = await import('./lib/pdf.min.js'); L.GlobalWorkerOptions.workerSrc = u('lib/pdf.worker.min.js'); return L.getDocument({ data: new Uint8Array(await f.arrayBuffer()), cMapUrl: u('lib/cmaps/'), cMapPacked: true, isEvalSupported: false }).promise; }
  // intent: 'print'＝画面の更新を待たずに描く（見えない所で開いている時も止まらない）
  async function page(doc, n, edge) { var p = await doc.getPage(n), v = p.getViewport({ scale: 1 }), c = document.createElement('canvas'); v = p.getViewport({ scale: edge / Math.max(v.width, v.height) }); c.width = Math.round(v.width); c.height = Math.round(v.height); await p.render({ canvasContext: c.getContext('2d'), viewport: v, background: '#fff', intent: 'print' }).promise; p.cleanup(); return c; }
  async function sheet(doc, n) { var c = await page(doc, n, EDGE), o = { w: c.width, h: c.height }; o.b = await blob(c); return o; }

  async function list() { return await Pack.get('hon') || []; }
  async function get(id) { return (await list()).filter(function (x) { return x.id === id; })[0] || null; }
  function flag(l) { try { if (l.some(function (h) { return !h.end; })) localStorage.setItem('toru_hon', '1'); else localStorage.removeItem('toru_hon'); } catch (e) {} }   // リモコンが、続きがあるかを見る印
  // 本の記録を書くのは、この2つだけ。その時の一覧を読んで→変えて→書く、を1つの取引でする（2つの画面が重なっても、古い一覧で上書きしない）。終わっていない本は、何冊あっても落とさない
  async function fix(f) { var l = await Pack.mod('hon', function (l) { l = l || []; f(l); var e = l.filter(function (h) { return h.end; }).slice(-12); return l.filter(function (h) { return !h.end || e.indexOf(h) >= 0; }); }); flag(l); return l; }
  async function up(id, f) { var r = null; await fix(function (l) { var h = l.filter(function (x) { return x.id === id; })[0]; if (h) { f(h); r = h; } }); return r; }
  function img(id, n) { return Pack.del('honi:' + id + ':' + n).catch(function (e) { console.error(e); }); }
  // 新しい本。o＝{ g, y, nm, n, file, from, to } か { g, y, nm, n, imgs: 枚数, img(i) → {b,w,h} }。同じ子の、撮った本がまだ続いていれば、その後ろに足す
  async function add(o) {
    var id = hex(4), h = null, a = 0, i, last = await Pack.get('honb'), c = o.imgs || 0; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    if (last == null) last = crypto.getRandomValues(new Uint8Array(1))[0]; if (!c) await Pack.put('honf:' + id, new Blob([await o.file.arrayBuffer()], { type: 'application/pdf' }));
    await fix(function (l) {                        // 番号は使い回さず、次へ進めるだけ。写真は、先にページの番号だけを取っておく
      h = c ? tuzuki(l, o) : null; if (!h) { do last = (last + 1) % 100; while (l.some(function (x) { return +x.b === last; })); h = { id: id, b: z(last), k: c ? 'img' : 'pdf', g: o.g, y: o.y ? 1 : 0, nm: o.nm || '', all: 0, todo: [], wa: [], p: {}, ok: 0, skip: [], at: day0() }; l.push(h); }
      h.n = o.n; h.st = ''; a = h.all; if (c) h.all += c; else { for (i = o.from; i <= o.to; i++) h.todo.push(i); h.all = h.todo.length; }
    }); await Pack.put('honb', last); if (!c) return h; for (i = 1; i <= c; i++) await Pack.put('honi:' + h.id + ':' + (a + i), await o.img(i - 1));
    var no = false; h = await up(h.id, function (h) { no = !!h.stop; if (no) return; delete h.end; for (i = 1; i <= c; i++) h.todo.push(a + i); }); if (!h || no) { if (h) for (i = 1; i <= c; i++) await img(h.id, a + i); throw new Error('ほかの画面で、この本をやめました。もう一度押すと、新しい本として入ります。'); } return h;
  }
  function tuzuki(l, o) { return l.filter(function (x) { return !x.end && !x.stop && x.k === 'img' && x.g === o.g && !!x.y === !!o.y && x.nm === (o.nm || ''); })[0] || null; }
  // やめる：まだ読んでいないページだけを消す。もう問題になったページ（wa）は、届くまで残して送り直す（それまで end にしない＝続きの印も残る）
  async function drop(id) { var l = [], h = await up(id, function (h) { l = h.todo; h.stop = 1; h.todo = []; h.p = {}; if (!h.wa.length) h.end = 1; }); if (!h) return; if (now === id) await tome(); if (h.k === 'pdf') await Pack.del('honf:' + id); else for (var i = 0; i < l.length; i++) await img(id, l[i]); }
  async function tome() { var J = Yomu.job(); if (!J || !J.hon) return; J.p.forEach(function (x) { if (x.st === 'wait') Yomu.drop(x); }); await Yomu.end(); }   // 読んでいる途中の紙も、問題にしない（yomikomi.js は、入れる直前に st を見る）
  function left(h) { return h.y ? 2 : h.n; }

  // 1ページの道すじ：todo（まだ）→ wa（問題になった。まだ送れていない）→ 消える（中継に届いた）。だめだった物は skip
  // 元の写真・PDFは、中継に届いたと分かるまで消さない。読みかけのページは p に受付番号と返事を残し、どこで止まっても同じ番号で続ける（中継は同じ番号なら二重に作らない＝1日の枚数も二重に使わない）
  async function snap(id, J, was) {
    var o = {}, t; J.p.forEach(function (x) { if (x.st === 'wait' || x.st === 'ng' && (x.re || x.dead)) o[x.pp] = { id: x.id, rid: x.rid, raw: x.raw || null, ck: x.ck || {} }; }); t = JSON.stringify(o); if (t === was) return t;
    await up(id, function (h) { Object.keys(o).forEach(function (n) { if (h.todo.indexOf(+n) >= 0) h.p[n] = o[n]; }); }); return t;
  }
  // 送って、届いた物を片づける。返事：送れなかった時の error（送れたら null）
  async function okuru(id) {
    var er = null, own, l = []; try { await Pack.sync(); } catch (e) { console.error(e); er = e; } own = await Pack.own();
    await up(id, function (h) { l = []; h.wa = h.wa.filter(function (w) { if (own.sent[w[1]]) { l.push(w[0]); return false; } if (own.packs.some(function (p) { return p.id === w[1]; })) return true; if (h.stop) h.skip.push([w[0], '送る前に消えていました']); else h.todo.unshift(w[0]); h.ok--; return false; }); if (h.k !== 'img') l = []; }); for (var i = 0; i < l.length; i++) await img(id, l[i]); return er;
  }
  // 1冊を、今日の分まで進める。返事：'end' 終わり・'wait' お子さんに出す分は足りている・'day' 今日はここまで・'net' 電波・'busy' ほかの紙を読んでいる。やめた本（stop）は todo が空なので、残りを送るだけで終わる
  async function one(id, tell) {
    var doc = null; now = id; function whyto(t) { return up(id, function (h) { h.why = t; }); } try { for (;;) {
      var er = await okuru(id), h = await get(id), J, i, x, p, k, info, f, was = '', dead = '', net = false, own, del = [], sent = 0, susu = 0; if (!h) return 'end'; if (er && !NET(er)) await whyto(Yomu.why(er)); if (er) return 'net'; if (!h.todo.length) return h.wa.length ? 'uke' : 'end';   /* uke＝送る道は通じていて、iPadが受け取るのを待っている（pack.js の kime） */ J = await Yomu.load(id);
      if (J && J.hon && J.hon !== id) { await Yomu.end(); J = null; } if (J && !J.hon) { if (J.hold && J.p.some(function (x) { return x.st !== 'off'; }) || Yomu.left()) return 'busy'; await Yomu.end(); J = null; }
      if (!J) {                                      // 途中で閉じた続き（J）が無ければ、次の何ページかを始める
        k = AHEAD + left(h) * (day0() - h.at + 1) - h.ok; if (k <= 0) return 'wait'; info = await Hikae.call('toInfo', []); if (!info.ready) { await whyto(Yomu.why('NOKEY')); return 'day'; } i = info.left - KEEP; k = Math.min(k, i > 1 ? i >> 1 : i, STEP, h.todo.length); if (k <= 0) return 'day';   /* 返事がこわれた紙は1回読み直す（2枚分）ので、残りの半分ずつ進める */
        if (h.k === 'pdf' && !doc) { f = await Pack.get('honf:' + id); if (!f) { await whyto('本のPDFが、この端末から消えていました。もう一度入れてください。'); return 'lost'; } doc = await open(f); }
        var ps = h.todo.slice(0, k), no = [], hi = new Date(); hi = 't' + z(hi.getFullYear() % 100) + z(hi.getMonth() + 1) + z(hi.getDate()); h = await up(id, function (h) { ps.forEach(function (n) { if (h.todo.indexOf(n) >= 0 && !h.p[n]) h.p[n] = { id: hi + hex(3), rid: 'to' + hex(8) }; }); }); if (h.stop) continue; J = await Yomu.start({ all: 1, g: h.g, hon: id }); if (h.y) J.chi = 1;
        for (i = 0; i < ps.length; i++) { p = null; try { p = doc ? await sheet(doc, ps[i]) : await Pack.get('honi:' + id + ':' + ps[i]); } catch (e) { console.error(e); } if (!p) { no.push(ps[i]); continue; } if (Yomu.job() !== J) break; await Yomu.add(p.b.arrayBuffer ? p.b : new Blob([p.b], { type: 'image/jpeg' }), p.w, p.h, '', 0, Object.assign({ pp: ps[i], hd: '9' + h.n + h.b + '-' + z(Math.floor(ps[i] / 100)) + '-' + z(ps[i] % 100) }, h.p[ps[i]])); was = await snap(id, J, was); }
        if (no.length) await up(id, function (h) { no.forEach(function (n) { var at = h.todo.indexOf(n); if (at >= 0) { h.todo.splice(at, 1); h.skip.push([n, '開けませんでした']); } }); });
      }
      h = await up(id, function (h) { h.st = 'run'; h.why = ''; }); tell(h, J.p.length, 0);
      while (Yomu.job() === J && Yomu.left()) { await Yomu.next(); was = await snap(id, J, was); k = J.p.filter(function (x) { return x.st === 'ok'; }).length; h = await get(id); if (h.stop) await tome(); if (k > sent) { sent = k; await Pack.sync().catch(function (e) { console.error(e); }); } h = await get(id); if (h.stop) await tome(); tell(h, J.p.length, J.p.filter(function (x) { return x.st !== 'wait'; }).length); }
      await snap(id, J, was); own = await Pack.own(); h = await up(id, function (h) {
        del = []; J.p.forEach(function (x) {
          var at = h.todo.indexOf(x.pp), ari = own.packs.some(function (p) { return p.id === x.id; }); if (at < 0) { if (h.stop && ari && !own.sent[x.id] && !h.wa.some(function (w) { return w[1] === x.id; })) { h.ok++; h.wa.push([x.pp, x.id]); delete h.end; } return; } if (!ari && x.st === 'ng' && x.dead) { dead = x.why; return; } if (!ari && x.st === 'ng' && x.re) { net = true; return; } susu++; if (!ari && x.st === 'ng' && x.tb && /返事|JSON|Unexpected/.test(x.why) && !(h.re = h.re || {})[x.pp]) { h.re[x.pp] = 1; h.todo.splice(at, 1); h.todo.push(x.pp); delete h.p[x.pp]; return; }
          if (!ari && x.st === 'wait') return;
          h.todo.splice(at, 1); delete h.p[x.pp]; if (ari) { h.ok++; h.wa.push([x.pp, x.id]); return; }   // ari＝問題は端末に入っている（入れた直後に閉じた物も、ここで拾う）
          del.push(x.pp); h.skip.push([x.pp, x.st === 'had' || x.st === 'off' ? 'もう入れてある紙' : x.st === 'book' ? '表紙のページ' : x.st === 'ng' && x.why ? x.why.replace(/。.*/, '') : '問題のないページ']);
        });
      }); var kae = Yomu.job() !== J && !h.stop; if (!kae) await Yomu.end(); if (h.k === 'img') for (i = 0; i < del.length; i++) await img(id, del[i]); if (kae) return 'busy';
      if (dead) { await okuru(id); await whyto(dead); return 'day'; } if (net && !susu) { await okuru(id); return 'net'; }   // 電波・混み合いで読めなかったページは todo に残る。1枚でも進んでいれば、そのまま続ける（だめだったページだけ、同じ番号でやり直す）
    } } finally { if (doc) doc.destroy(); now = null; }
  }
  function NET(e) { return e instanceof TypeError || e instanceof SyntaxError || e.name === 'AbortError' || /BUSY|fetch|network|load failed/i.test(e.message); }
  // 続いている本を、始めた順に進める。tell(本, 今回のページ数, 読めた数)。2つの画面で同時には動かさない
  async function go(tell) {
    var l = (await list()).filter(function (h) { return !h.end; }), i, r = '', h, w; for (i = 0; i < l.length; i++) {
      await up(l[i].id, function (h) { h.why = ''; }); w = ''; try { r = await one(l[i].id, tell); } catch (e) { console.error(e); w = NET(e) ? '' : Yomu.why(e); r = 'net'; }
      h = await up(l[i].id, function (h) { h.st = r; if (w) h.why = w; if (r === 'end' && !h.todo.length && !h.wa.length) { h.end = 1; h.ea = Date.now(); } }); if (!h) continue; if (h.end && h.k === 'pdf') await Pack.del('honf:' + h.id).catch(function (e) { console.error(e); }); tell(h, 0, 0); if (r === 'busy' || r === 'net') break;
    } return r;
  }
  function run(tell) { var f = function () { return go(tell || function () {}); }; return navigator.locks ? navigator.locks.request('toru_hon', { ifAvailable: true }, function (k) { return k ? f() : 'busy'; }) : f(); }
  // 今の様子の文
  function kotoba(h) {
    if (h.stop) return 'やめました。'; if (h.end) return '全部おわりました（' + h.ok + 'ページ届けました）。'; var t = h.ok - h.wa.length + 'ページ届けました。のこり' + (h.todo.length + h.wa.length) + 'ページ。';
    return t + (h.why ? h.why : h.st === 'run' ? 'いま、続きを読んでいます。' : h.st === 'day' ? '続きは、明日リモコンを開いた時に、自動で読みます。' : h.st === 'wait' ? '今はここまでで足りています。続きは、明日からリモコンを開いた時に、自動で読みます。' : h.st === 'uke' ? 'この端末に しまってあります。iPadで「モンタマ」を開くと、受け取ったのを確かめて、残りを届けます。' : h.st === 'net' ? '電波がもどったら、続きを読みます。' : h.st === 'busy' ? 'ほかの紙を読んだ後に、続きを読みます。' : '');
  }
  root.Hon = { open: open, page: page, sheet: sheet, list: list, add: add, tuzuki: tuzuki, drop: drop, run: run, kotoba: kotoba, AHEAD: AHEAD };
})(window);
