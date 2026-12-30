// 1冊を、少しずつ届ける（本人 2026-12-30「テキストを一冊丸々入れたい。一回で取り込めない場合は、順番に切り取って徐々に入れて」）
// 本（PDF1つ か、続けて撮った写真）を この端末の kids_pack に置き、1日に読める分だけ順番に読んで、家族の iPad へ届ける。続きは、親のリモコンを開いた時に、見えない所（hon.html）で自動で読む
//   hon＝[{ id, b 本の番号2けた, k 'pdf'|'img', g 学年, y 5歳, nm 名前（この端末だけ）, n 1日に出すページ, all 全部の数, todo: [まだのページ], ok 届いた数, skip: [[ページ, わけ]], at 始めた日, st 今の様子, why, end }]
//   honf:<id>＝PDF、honi:<id>:<ページ>＝写真（届いたら消す）
// 先に読むのは、お子さんに出す分の20ページ先まで（途中でやめた時に、使わない分の利用料をかけない・中継が1度に見せる60こを、ほかの宿題がはみ出さない）。1日の40ページのうち10ページは、その日に撮る宿題のために残す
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
  function flag(l) { try { if (l.some(function (h) { return !h.end; })) localStorage.setItem('toru_hon', '1'); else localStorage.removeItem('toru_hon'); } catch (e) {} }   // リモコンが、続きがあるかを見る印
  async function save(h) { var l = await list(), i = l.findIndex(function (x) { return x.id === h.id; }); if (i < 0) l.push(h); else if (l[i].stop) return false; else l[i] = h; l = l.slice(-12); await Pack.put('hon', l); flag(l); return true; }
  async function wipe(h) { if (h.k === 'pdf') await Pack.del('honf:' + h.id); else for (var i = 1; i <= h.all; i++) await Pack.del('honi:' + h.id + ':' + i); }
  // 新しい本。o＝{ g, y, nm, n, file, from, to } か { g, y, nm, n, imgs: 枚数, img(i) → {b,w,h} }。同じ子の、撮った本がまだ続いていれば、その後ろに足す
  async function add(o) {
    var l = await list(), h = o.imgs ? tuzuki(l, o) : null, i, used = l.map(function (x) { return x.b; }), b; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    if (!h) { do b = z(crypto.getRandomValues(new Uint8Array(1))[0] % 100); while (used.indexOf(b) >= 0); h = { id: hex(4), b: b, k: o.imgs ? 'img' : 'pdf', g: o.g, y: o.y ? 1 : 0, nm: o.nm || '', n: o.n, all: 0, todo: [], ok: 0, skip: [], at: day0() }; }
    h.n = o.n; h.st = ''; if (o.imgs) for (i = 0; i < o.imgs; i++) { await Pack.put('honi:' + h.id + ':' + (h.all + 1), await o.img(i)); h.all++; h.todo.push(h.all); }
    else { await Pack.put('honf:' + h.id, new Blob([await o.file.arrayBuffer()], { type: 'application/pdf' })); for (i = o.from; i <= o.to; i++) h.todo.push(i); h.all = h.todo.length; }
    await save(h); return h;
  }
  function tuzuki(l, o) { return l.filter(function (x) { return !x.end && x.k === 'img' && x.g === o.g && !!x.y === !!o.y && x.nm === (o.nm || ''); })[0] || null; }
  async function drop(id) { var l = await list(), h = l.filter(function (x) { return x.id === id; })[0]; if (!h) return; h.stop = h.end = 1; h.todo = []; await Pack.put('hon', l); flag(l); if (now && now.id === id) await Yomu.end(); await wipe(h); }
  function left(h) { return h.y ? 2 : h.n; }

  // 1冊を、今日の分まで進める。返事：'end' 終わり・'wait' お子さんに出す分は足りている・'day' 今日はここまで・'net' 電波・'busy' ほかの紙を読んでいる
  async function one(h, tell) {
    var doc = null; now = h; try { for (;;) {
      var J = await Yomu.load(), i, p, k, info, dead = '', net = false, f; if (J && J.hon && J.hon !== h.id) { await Yomu.end(); J = null; } if (J && !J.hon) { if (J.hold && J.p.some(function (x) { return x.st !== 'off'; }) || Yomu.left()) return 'busy'; await Yomu.end(); J = null; }
      if (!J) {                                      // 途中で閉じた続き（J）が無ければ、次の何ページかを始める
        if (!h.todo.length) return 'end'; k = AHEAD + left(h) * (day0() - h.at + 1) - h.ok; if (k <= 0) return 'wait'; info = await Hikae.call('toInfo', []); if (!info.ready) return h.why = Yomu.why('NOKEY'), 'day'; k = Math.min(k, info.left - KEEP, STEP, h.todo.length); if (k <= 0) return 'day';
        if (h.k === 'pdf' && !doc) { f = await Pack.get('honf:' + h.id); if (!f) return h.why = '本のPDFが、この端末から消えていました。もう一度入れてください。', 'lost'; doc = await open(f); }
        var ps = h.todo.slice(0, k), no = []; J = await Yomu.start({ all: 1, g: h.g, hon: h.id }); if (h.y) J.chi = 1;
        for (i = 0; i < ps.length; i++) { p = null; try { p = doc ? await sheet(doc, ps[i]) : await Pack.get('honi:' + h.id + ':' + ps[i]); } catch (e) { console.error(e); } if (!p) { no.push(ps[i]); continue; } await Yomu.add(p.b.arrayBuffer ? p.b : new Blob([p.b], { type: 'image/jpeg' }), p.w, p.h, '', 0, { pp: ps[i], hd: '9' + h.n + h.b + '-' + z(Math.floor(ps[i] / 100)) + '-' + z(ps[i] % 100) }); }
        no.forEach(function (n) { h.todo.splice(h.todo.indexOf(n), 1); h.skip.push([n, '開けませんでした']); });
      }
      h.st = 'run'; h.why = ''; if (!await save(h)) return 'busy'; tell(h, J.p.length, 0); while (Yomu.job() === J && Yomu.left()) { await Yomu.next(); tell(h, J.p.length, J.p.filter(function (x) { return x.st !== 'wait'; }).length); } if (Yomu.job() !== J) return 'busy';
      J.p.forEach(function (x) {
        var at = h.todo.indexOf(x.pp); if (at < 0) return; if (x.st === 'ng' && x.dead) { dead = x.why; return; } if (x.st === 'ng' && x.re) { net = true; return; }
        h.todo.splice(at, 1); if (x.st === 'ok') h.ok++; else h.skip.push([x.pp, x.st === 'had' || x.st === 'off' ? 'もう入れてある紙' : x.st === 'book' ? '表紙のページ' : x.st === 'ng' && x.why ? x.why.replace(/。.*/, '') : '問題のないページ']); if (h.k === 'img') Pack.del('honi:' + h.id + ':' + x.pp).catch(function () {});
      }); if (!await save(h)) return 'busy'; await Yomu.end(); try { await Pack.sync(); } catch (e) { console.error(e); net = true; } if (dead) return h.why = dead, 'day'; if (net) return 'net';
    } } finally { if (doc) doc.destroy(); now = null; }
  }
  // 続いている本を、始めた順に進める。tell(本, 今回のページ数, 読めた数)。2つの画面で同時には動かさない
  async function go(tell) {
    var l = (await list()).filter(function (h) { return !h.end; }), i, r = '', h; if (!l.length) return ''; try { await Pack.sync(); } catch (e) { console.error(e); }
    for (i = 0; i < l.length; i++) { h = l[i]; h.why = ''; try { r = await one(h, tell); } catch (e) { console.error(e); h.why = Yomu.why(e); r = 'net'; } if ((await list()).some(function (x) { return x.id === h.id && x.stop; })) continue; h.st = r; if (r === 'end') { h.end = 1; h.ea = Date.now(); await wipe(h).catch(function (e) { console.error(e); }); } await save(h); tell(h, 0, 0); if (r === 'busy' || r === 'net') break; }
    return r;
  }
  function run(tell) { var f = function () { return go(tell || function () {}); }; return navigator.locks ? navigator.locks.request('toru_hon', { ifAvailable: true }, function (k) { return k ? f() : 'busy'; }) : f(); }
  // 今の様子の文
  function kotoba(h) {
    if (h.stop) return 'やめました。'; if (h.end) return '全部おわりました（' + h.ok + 'ページ届けました）。'; var t = h.ok + 'ページ届けました。のこり' + h.todo.length + 'ページ。';
    return t + (h.why ? h.why : h.st === 'run' ? 'いま、続きを読んでいます。' : h.st === 'day' ? '続きは、明日リモコンを開いた時に、自動で読みます。' : h.st === 'wait' ? '今はここまでで足りています。続きは、明日からリモコンを開いた時に、自動で読みます。' : h.st === 'net' ? '電波がもどったら、続きを読みます。' : h.st === 'busy' ? 'ほかの紙を読んだ後に、続きを読みます。' : '');
  }
  root.Hon = { open: open, page: page, sheet: sheet, list: list, add: add, tuzuki: tuzuki, drop: drop, run: run, kotoba: kotoba, AHEAD: AHEAD };
})(window);
