// 記録を、前の控えの時点へ戻す（2026-12-28、本人依頼「13時から16時は私のお試しなので、子供のその間のデータはなしにして、元に戻して」）。
// ・戻す控えは、本人のドライブから中継の enGet（enkaku.js と同じ道）で届く。この公開ファイルにも、公開の場所にも、記録は置かない。
// ・受け取ったら端末に置いておき、はじめの画面にいる時に開き直して、記録を読む前（boot）に入れかえる。遊んでいる途中には入れない。
// ・消さない：今の記録は kids_save_en に写しを残し、外す間（from〜to）の1問ごとの記録もそこへ移す。
// ・to より後に、その子が遊んでいたら入れない（ng: 'asonda'）。後から遊んだ分を消さないため。
(function (root) {
  'use strict';
  var DB = 'kids_save_en', ST = 'save', WAIT = 'fukugen|wait', DONE = 'fukugen|done';
  // now＝今の記録、old＝控えの記録。名前・大人の記録の印・遠隔の控え（同じ依頼を2回入れないため）・追い越さない数字は、今のまま
  function merge(now, old) {
    var o = JSON.parse(JSON.stringify(old)); if (now.hero && now.hero.name) o.hero.name = now.hero.name; ['en', 'oya'].forEach(function (k) { if (now[k] === undefined) { if (k !== 'en') delete o[k]; } else o[k] = JSON.parse(JSON.stringify(now[k])); });
    if (now.hero && now.hero.lim != null) o.hero.lim = now.hero.lim; else delete o.hero.lim; if (o.hero) ['mat', 'ake', 'limd', 'hz'].forEach(function (k) { delete o.hero[k]; }); o.at = (now.at || 0) + 1; o.sv = 1; return o;   // at を1つ進める＝開いたままの古い画面が、戻した記録を上書きしないため（save.js の newer）
  }
  // to より後に遊んだか。ks＝1問ごとの記録の鍵（番号|日付|時こく）
  function later(now, ks, to) { return ks.some(function (k) { return +k.split('|')[2] >= to; }) || (now.log || []).some(function (e) { return e.t >= to; }); }
  function inside(ks, from, to) { return ks.filter(function (k) { var t = +k.split('|')[2]; return t >= from && t < to; }); }
  function good(p) { return !!p && /^[0-9a-z]{6,20}$/.test(p.id) && /^(main|p\d)$/.test(p.who) && p.from > 0 && p.to > p.from && !!p.v && p.v.v === 1 && !!p.v.friend && !!p.v.hero; }
  // 「教えた」の印の設定。o＝{ who, u: { 単元: 1 }（空なら、教わりながらの単元を無しにする。無ければ今のまま）, keys: [くわしい記録の鍵]（無くてよい）, on: 1＝印を付ける・0＝外す }
  function osiOk(o) {
    return !!o && typeof o === 'object' && /^(main|p\d)$/.test(o.who) && (o.u !== undefined || o.keys !== undefined) && (o.u === undefined || !!o.u && typeof o.u === 'object' && !Array.isArray(o.u) && Object.keys(o.u).length <= 30 && Object.keys(o.u).every(function (k) { return /^([a-z][a-z0-9]{1,5}|[a-z]{2}:[a-z0-9]{1,5})$/.test(k) && o.u[k] === 1; }))
      && (o.keys === undefined || Array.isArray(o.keys) && o.keys.length <= 400 && (o.on === 0 || o.on === 1) && o.keys.every(function (k, i) { return typeof k === 'string' && k.split('|').length === 3 && k.split('|')[0] === o.who && /^[a-z0-9]+\|\d{4}-\d\d-\d\d\|\d{13}$/.test(k) && o.keys.indexOf(k) === i; }));
  }
  var X = { osiOk: osiOk, merge: merge, later: later, inside: inside, good: good };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Fukugen = X;

  function open(name, st) { return new Promise(function (ok, ng) { var q = indexedDB.open(name, 1); q.onupgradeneeded = function () { q.result.createObjectStore(st); }; q.onsuccess = function () { q.result.onversionchange = function () { q.result.close(); }; ok(q.result); }; q.onerror = function () { ng(q.error); }; }); }
  async function tx(name, st, mode, f) { var d = await open(name, st); try { return await new Promise(function (ok, ng) { var t = d.transaction(st, mode), r = f(t.objectStore(st)); t.oncomplete = function () { ok(r && r.result); }; t.onerror = t.onabort = function () { ng(t.error); }; }); } finally { d.close(); } }
  function box(mode, f) { return tx(DB, ST, mode, f); }
  function kir(mode, f) { return tx('kids_kiroku', 'log', mode, f); }
  async function end(id, ng) { X.done = { id: id, ok: ng ? 0 : 1, ng: ng || '' }; await box('readwrite', function (s) { s.put(X.done, DONE); return s.delete(WAIT); }); }

  // 届いた荷物をことわる時。先に待っている控え（WAIT）は消さない
  async function no(id, ng) { X.done = { id: id, ok: 0, ng: ng }; await box('readwrite', function (s) { return s.put(X.done, DONE); }); }

  // 記録を読む前に呼ぶ。待っている控えがあれば入れかえる。できなくても、遊びは止めない（記録はそのまま）
  // 端末が返事をしない時は8秒であきらめて遊びを始める（LATE）。同じ依頼を試すのは3回まで（開き直しをくり返さないため）
  var TRY = 3, LATE = false;
  X.boot = function () { return Promise.race([swap().catch(function (e) { console.error(e); }), new Promise(function (ok) { setTimeout(function () { LATE = true; ok(); }, 8000); })]); };
  async function swap() {
    var p = await box('readonly', function (s) { return s.get(WAIT); }); if (!p) return;
    if (!good(p)) return await end(String(p.id || 'katachi'), 'katachi');
    if ((p.n || 0) >= TRY) return await end(p.id, 'dame'); p.n = (p.n || 0) + 1; await box('readwrite', function (s) { return s.put(p, WAIT); });
    var now = (await root.GameSave.all()).filter(function (k) { return k.id === p.who; })[0]; if (!now || now.v.v !== 1) return await end(p.id, 'nai');
    var R = IDBKeyRange.bound(p.who + '|', p.who + '|\uffff'), vs, ks = await kir('readonly', function (s) { s.getAll(R).onsuccess = function (e) { vs = e.target.result; }; return s.getAllKeys(R); }); if (later(now.v, ks, p.to)) return await end(p.id, 'asonda');
    var cut = inside(ks, p.from, p.to);
    // 先に写し。書けたことを確かめてから入れかえる
    var key = 'fukugen|' + p.id, old = await box('readonly', function (s) { return s.get(key); }); if (!old) { await box('readwrite', function (s) { return s.put({ who: p.who, v: now.v, kir: cut.map(function (k) { return [k, vs[ks.indexOf(k)]]; }), at: Date.now() }, key); }); old = await box('readonly', function (s) { return s.get(key); }); }
    if (!old || !old.v || LATE) return; var nv = merge(now.v, p.v); await root.GameSave.shade(p.who, nv); if (LATE) return; await root.GameSave.putOf(p.who, nv);
    if (cut.length) await kir('readwrite', function (s) { cut.forEach(function (k) { s.delete(k); }); });
    (p.ls || []).forEach(function (k) { var v = /^qa_piano$/.test(k) && localStorage.getItem(k); if (v) { localStorage.setItem(k + '_tameshi', v); localStorage.removeItem(k); } });   // お試しの分は名前を変えて残す（控えにも入る）
    await end(p.id);
  }
  // 中継から控えが届いた時。端末に置き、はじめの画面で手が止まるのを待って開き直す
  var H = null, going = false; X.done = null;
  X.ready = box('readonly', function (s) { return s.get(DONE); }).then(function (d) { X.done = X.done || d || null; }, function () {});
  // 端末に置いてある「教えた」の設定（その子の分）。oshi.js の O.us が読む
  X.osi = function (who) { try { return JSON.parse(localStorage.getItem('kids_osi_' + who)); } catch (e) { return null; } };
  // 端末に書いてから、くわしい記録に印を付ける。途中で閉じても、同じ依頼がもう一度届いて、同じ結果になる（何度付けても同じ）
  async function osi(id, o) {
    var who = 'kids_osi_' + o.who, was = X.osi(o.who) || {}, l = was.l || [], i = l.map(function (x) { return x.id; }).indexOf(id), ks = o.keys || [], f = was.f || [], v; if (f.indexOf(id) >= 0) return;   // f＝終わった依頼。送り直しでは何も変えない（後から人が直した印を戻さないため）
    if (i < 0) localStorage.setItem(who, JSON.stringify({ u: o.u || was.u || {}, f: f, l: l.concat({ id: id, keys: ks, on: o.on ? 1 : 0 }).slice(-5) }));
    else ks = ks.filter(function (k) { return !l.slice(i + 1).some(function (x) { return x.keys.indexOf(k) >= 0; }); });   // 途中で止まった依頼の続き：設定も順番も変えない。後の依頼が決めた印にも触らない
    if (ks.length) await root.Kiroku.marks(ks, o.on); v = X.osi(o.who); v.f = (v.f || []).concat(id).slice(-100); localStorage.setItem(who, JSON.stringify(v));
  }
  X.got = async function (b, h, rest, osiNow) {
    if (going || !b || !b.z || X.done && X.done.id === b.id) return; going = true; H = h;
    try { var d = await H.unpack(b), k = (d.kids || [])[0]; if (d.dev !== (await H.me()).id) { await no(String(b.id), 'chigau'); going = false; return; }   // ほかの端末の控えは入れない（中身に書いてある端末の番号で見る）
      // 控えではなく、ピアノの曲（公開の場所に置けない教本の曲）。端末に置くだけで、記録には触らず、開き直さない。待っている控えがあっても消さない。形は使う時に piano/kyoku.js がたしかめる
      if (d.kyoku) { var ks = JSON.stringify(d.kyoku), fit = Array.isArray(d.kyoku.list) && ks.length < 40000; if (fit) localStorage.setItem('kids_kyoku', ks); X.done = { id: String(b.id), ok: fit ? 1 : 0, ng: fit ? '' : 'katachi' }; await box('readwrite', function (s) { return s.put(X.done, DONE); }); going = false; return; }
      // 「教えた」の印の設定。くわしい記録に印を付け、単元を端末に置くだけ。記録は戻さず、開き直さない。遊んでいる子の記録には osiNow（ui.js）が すぐ写す。ほかの子の分は、その子が次に問題を解く時に写る
      if (d.osi) { var fine = osiOk(d.osi); if (fine) await osi(String(b.id), d.osi); X.done = { id: String(b.id), ok: fine ? 1 : 0, ng: fine ? '' : 'katachi' }; await box('readwrite', function (s) { return s.put(X.done, DONE); }); going = false; if (fine && osiNow) osiNow(); return; }
      // この端末だけの歌（uta.js）。曲と同じで、記録には触らず、開き直さない
      if (d.uta) { var un = root.Uta ? await root.Uta.put(d.uta) : 'nai'; X.done = { id: String(b.id), ok: un ? 0 : 1, ng: un }; await box('readwrite', function (s) { return s.put(X.done, DONE); }); going = false; return; }
      var p = { id: b.id, who: b.who, from: b.from, to: b.to, ls: b.ls, v: k && k[0] === b.who ? k[1] : null }; if (!good(p)) { await no(String(b.id), 'katachi'); going = false; return; } var w0 = await box('readonly', function (s) { return s.get(WAIT); }); if (w0 && w0.id === p.id) p.n = w0.n || 0;   // 同じ依頼なら、試した回数を引きつぐ（3回まで）
      await box('readwrite', function (s) { return s.put(p, WAIT); }); }
    catch (e) { console.error(e); going = false; return; }
    H.run(0).catch(function () {});   // 替える前の記録を、ドライブの控えへ。すぐ閉じて開き直されても残るように
    var n = 0, wait = false; setInterval(async function () {
      if (wait) return; n = rest() && !document.hidden ? n + 1 : 0; if (n < 3) return; wait = true;
      try { await Promise.race([H.run(0), new Promise(function (ok) { setTimeout(ok, 15000); })]); } catch (e) {}   // 替える前の記録も、ドライブの控えへ送っておく
      if (rest() && !document.hidden) location.reload(); else { n = 0; wait = false; }   // 送る間に遊び始めていたら、開き直さず、次にはじめの画面へ戻るのを待つ
    }, 1000);
  };
})(typeof window === 'undefined' ? globalThis : window);
