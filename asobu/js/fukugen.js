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
    var o = JSON.parse(JSON.stringify(old)); if (now.hero && now.hero.name) o.hero.name = now.hero.name; ['en', 'oya'].forEach(function (k) { if (now[k] === undefined) delete o[k]; else o[k] = JSON.parse(JSON.stringify(now[k])); });
    if (now.hero && now.hero.lim != null) o.hero.lim = now.hero.lim; else delete o.hero.lim; o.at = now.at; return o;
  }
  // to より後に遊んだか。ks＝1問ごとの記録の鍵（番号|日付|時こく）
  function later(now, ks, to) { return ks.some(function (k) { return +k.split('|')[2] >= to; }) || (now.log || []).some(function (e) { return e.t >= to; }); }
  function inside(ks, from, to) { return ks.filter(function (k) { var t = +k.split('|')[2]; return t >= from && t < to; }); }
  function good(p) { return !!p && /^[0-9a-z]{6,20}$/.test(p.id) && /^(main|p\d)$/.test(p.who) && p.from > 0 && p.to > p.from && !!p.v && p.v.v === 1 && !!p.v.friend && !!p.v.hero; }
  var X = { merge: merge, later: later, inside: inside, good: good };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Fukugen = X;

  function open(name, st) { return new Promise(function (ok, ng) { var q = indexedDB.open(name, 1); q.onupgradeneeded = function () { q.result.createObjectStore(st); }; q.onsuccess = function () { q.result.onversionchange = function () { q.result.close(); }; ok(q.result); }; q.onerror = function () { ng(q.error); }; }); }
  async function tx(name, st, mode, f) { var d = await open(name, st); try { return await new Promise(function (ok, ng) { var t = d.transaction(st, mode), r = f(t.objectStore(st)); t.oncomplete = function () { ok(r && r.result); }; t.onerror = t.onabort = function () { ng(t.error); }; }); } finally { d.close(); } }
  function box(mode, f) { return tx(DB, ST, mode, f); }
  function kir(mode, f) { return tx('kids_kiroku', 'log', mode, f); }
  async function end(id, ng) { X.done = { id: id, ok: ng ? 0 : 1, ng: ng || '' }; await box('readwrite', function (s) { s.put(X.done, DONE); return s.delete(WAIT); }); }

  // 記録を読む前に呼ぶ。待っている控えがあれば入れかえる。できなくても、遊びは止めない（記録はそのまま）
  X.boot = async function () {
    var p; try { p = await Promise.race([box('readonly', function (s) { return s.get(WAIT); }), new Promise(function (ok) { setTimeout(ok, 3000); })]); } catch (e) { console.error(e); } if (!p) return;
    try {
      if (!good(p)) return await end(String(p.id || 'katachi'), 'katachi');
      var now = (await root.GameSave.all()).filter(function (k) { return k.id === p.who; })[0]; if (!now || now.v.v !== 1) return await end(p.id, 'nai');
      var ks = await kir('readonly', function (s) { return s.getAllKeys(IDBKeyRange.bound(p.who + '|', p.who + '|\uffff')); }); if (later(now.v, ks, p.to)) return await end(p.id, 'asonda');
      var cut = inside(ks, p.from, p.to), rows = []; await Promise.all(cut.map(function (k, i) { return kir('readonly', function (s) { return s.get(k); }).then(function (v) { rows[i] = v; }); }));
      // 先に写し。書けたことを確かめてから入れかえる
      var key = 'fukugen|' + p.id, old = await box('readonly', function (s) { return s.get(key); }); if (!old) { await box('readwrite', function (s) { return s.put({ who: p.who, v: now.v, kir: cut.map(function (k, i) { return [k, rows[i]]; }), at: Date.now() }, key); }); old = await box('readonly', function (s) { return s.get(key); }); }
      if (!old || !old.v) return; await root.GameSave.putOf(p.who, merge(now.v, p.v));
      if (cut.length) await kir('readwrite', function (s) { cut.forEach(function (k) { s.delete(k); }); });
      (p.ls || []).forEach(function (k) { var v = /^qa_piano$/.test(k) && localStorage.getItem(k); if (v) { localStorage.setItem(k + '_tameshi', v); localStorage.removeItem(k); } });   // お試しの分は名前を変えて残す（控えにも入る）
      await end(p.id);
    } catch (e) { console.error(e); }   // 待ちは残るので、次に開いた時にもう一度
  };
  // 中継から控えが届いた時。端末に置き、はじめの画面で手が止まるのを待って開き直す
  var H = null, going = false; X.done = null;
  X.ready = box('readonly', function (s) { return s.get(DONE); }).then(function (d) { X.done = X.done || d || null; }, function () {});
  X.got = async function (b, h, rest) {
    if (going || !b || !b.z || X.done && X.done.id === b.id) return; going = true; H = h;
    try { var d = await H.unpack(b), k = (d.kids || [])[0], p = { id: b.id, who: b.who, from: b.from, to: b.to, ls: b.ls, v: k && k[0] === b.who ? k[1] : null }; if (!good(p)) { await end(String(b.id), 'katachi'); going = false; return; } await box('readwrite', function (s) { return s.put(p, WAIT); }); }
    catch (e) { console.error(e); going = false; return; }
    H.run(0).catch(function () {});   // 替える前の記録を、ドライブの控えへ。すぐ閉じて開き直されても残るように
    var n = 0, t = setInterval(async function () { n = rest() && !document.hidden ? n + 1 : 0; if (n < 3) return; clearInterval(t); try { await Promise.race([H.run(0), new Promise(function (ok) { setTimeout(ok, 15000); })]); } catch (e) {} location.reload(); }, 1000);   // 替える前の記録も、ドライブの控えへ送っておく
  };
})(typeof window === 'undefined' ? globalThis : window);
