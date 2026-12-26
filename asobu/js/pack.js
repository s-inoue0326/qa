// 写真から作った問題（宿題・課題・問題集）。別の枝 claude/asobu-packs の packs.json を読む。画面・記録には触らない（記録は core.js の C.pack…）。
// 読んだ物は端末に残し（IndexedDB の kids_pack）、通信が無い日も使う。形のおかしい問題は、ここで落とす
// packs.json = { v: 1, packs: [{ id: 'p261226a', d: '2026-12-26', g: 学年, t: '題名', q: [[問い, 答え, ちがう答え, ちがう答え, 考え方], …] }] }  漢字には《よみ》を付ける
(function (root) {
  'use strict';
  var URL = 'https://raw.githubusercontent.com/s-inoue0326/qa/claude/asobu-packs/packs.json', DB = 'kids_pack', LONG = { q: 70, a: 12, how: 60, t: 24 }, L = [], raw = '', at = 0;
  function len(t) { return String(t).replace(/《[^》]*》/g, '').length; }
  // 1問の形を見る。だめな理由（文）か '' を返す
  function why(x) {
    if (!Array.isArray(x) || x.length !== 5 || x.some(function (t) { return typeof t !== 'string' || !t.trim() || /[<>]/.test(t); })) return '形がちがう';
    var c = x.slice(1, 4); if (c.some(function (t, i) { return c.indexOf(t) !== i; })) return '同じ選択肢がある';
    if (len(x[0]) > LONG.q) return '問いが長い'; if (c.some(function (t) { return len(t) > LONG.a; })) return '選択肢が長い'; return len(x[4]) > LONG.how ? '考え方が長い' : '';
  }
  // 読んだ物から、使える問題だけを残す。問題の番号 i は、もとの並びのまま（記録とずれないように）
  function clean(j) {
    var seen = {}; if (!j || j.v !== 1 || !Array.isArray(j.packs)) return null;
    return j.packs.filter(function (p) { var ok = p && /^p\d{6}[a-z]$/.test(p.id) && !seen[p.id] && /^\d{4}-\d\d-\d\d$/.test(p.d) && p.g >= 1 && p.g <= 6 && typeof p.t === 'string' && p.t && !/[<>]/.test(p.t) && Array.isArray(p.q); if (ok) seen[p.id] = 1; return ok; })
      .map(function (p) { return { id: p.id, d: p.d, g: p.g, t: p.t, q: p.q.map(function (x) { return why(x) ? null : x; }) }; }).filter(function (p) { return p.q.some(Boolean); });
  }
  function make(p, i, r) { var x = p && p.q[i]; if (!x) return null; var c = x.slice(1, 4); for (var n = 2; n > 0; n--) { var j = Math.floor(r() * (n + 1)), t = c[n]; c[n] = c[j]; c[j] = t; } return { k: p.id + ':' + i, q: x[0], a: x[1], c: c, see: { t: 'how', lines: [x[4]] } }; }

  function db(mode, f) {
    return new Promise(function (ok, ng) {
      var q = indexedDB.open(DB, 1); q.onupgradeneeded = function () { q.result.createObjectStore('p'); }; q.onerror = function () { ng(q.error); };
      q.onsuccess = function () { var d = q.result, t = d.transaction('p', mode), r = f(t.objectStore('p')); t.oncomplete = function () { d.close(); ok(r.result); }; t.onerror = t.onabort = function () { d.close(); ng(t.error); }; };
    });
  }
  function take(t) { var l = null; try { l = clean(JSON.parse(t)); } catch (e) {} if (!l) return false; L = l; raw = t; return true; }
  // 端末の写し→ネットの順に読む。ページは待たない。中身が変わったら tell を呼ぶ。5分以内は読み直さない
  function load(tell) {
    if (Date.now() - at < 300000) return Promise.resolve(); at = Date.now();
    return (raw ? Promise.resolve() : db('readonly', function (s) { return s.get('main'); }).then(function (t) { if (t && !raw && take(t)) tell(); }).catch(function () {})).then(function () { return fetch(URL, { cache: 'no-cache' }); })
      .then(function (r) { if (!r.ok) throw new Error('packs ' + r.status); return r.text(); }).then(function (t) { if (t !== raw && take(t)) { tell(); return db('readwrite', function (s) { return s.put(t, 'main'); }); } }).catch(function () { at = 0; });
  }
  var Pack = { load: load, clean: clean, why: why, make: make, all: function () { return L; }, set: function (j) { L = clean(j) || []; }, len: len, LONG: LONG };
  if (typeof module !== 'undefined') module.exports = Pack; else root.Pack = Pack;
})(this);
