// この端末だけに届いた歌（2026-12-30）。公開の場所に置けない歌を、おうちの人のドライブから1台だけに届ける。この置き場・枝・コミットの文に、歌も歌詞も題名も書かない。
// ・届く道は教本の曲と同じ（fukugen.js の X.got）。遊びの記録には触らず、開き直さない。
// ・使う側は Uta.get() だけ。届いていない・こわれている・3秒たっても読めない時は null。例外は投げない。
// ・1曲だけ。送り直すと、まるごと入れかわる。形が合わない物が届いた時は、前の歌を残す。
(function (root) {
  'use strict';
  var DB = 'kids_uta', ST = 'uta', KEY = 'ima', MAX = 6e6;
  function mp3(u) { return u.length > 1000 && (u[0] === 0x49 && u[1] === 0x44 && u[2] === 0x33 || u[0] === 0xff && (u[1] & 0xe0) === 0xe0); }
  function moji(s, n) { return typeof s === 'string' && s.length > 0 && s.length <= n && !/[<>]/.test(s); }
  // 届いた中身 → しまう形。合わなければ null。d＝{ id, name, sec, credit, kashi:[行], n: 元の大きさ, z: base64 }
  function make(d) {
    if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !/^[0-9a-z]{1,20}$/.test(d.id) || !moji(d.name, 40) || !(d.sec > 0 && d.sec <= 600) || !(d.n > 0 && d.n <= MAX) || typeof d.z !== 'string') return null;
    if (d.credit !== undefined && !moji(d.credit, 60) || d.kashi !== undefined && !(Array.isArray(d.kashi) && d.kashi.length <= 80 && d.kashi.every(function (s) { return moji(s, 60); }))) return null;
    var u; try { u = Uint8Array.from(atob(d.z), function (c) { return c.charCodeAt(0); }); } catch (e) { return null; }
    if (u.length !== d.n || !mp3(u)) return null;
    return { v: 1, id: d.id, name: d.name, sec: d.sec, credit: d.credit || '', kashi: d.kashi || [], n: d.n, buf: u.buffer };
  }
  function good(r) { return !!r && r.v === 1 && !!r.buf && r.buf.byteLength === r.n && mp3(new Uint8Array(r.buf)); }
  var X = { make: make, good: good };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Uta = X;

  function open() { return new Promise(function (ok, ng) { var q = indexedDB.open(DB, 1); q.onupgradeneeded = function () { q.result.createObjectStore(ST); }; q.onsuccess = function () { q.result.onversionchange = function () { q.result.close(); }; ok(q.result); }; q.onerror = function () { ng(q.error); }; }); }
  async function tx(mode, f) { var d = await open(); try { return await new Promise(function (ok, ng) { var t = d.transaction(ST, mode), r = f(t.objectStore(ST)); t.oncomplete = function () { ok(r.result); }; t.onerror = t.onabort = function () { ng(t.error); }; }); } finally { d.close(); } }
  // しまう。返すのは '' か、できなかったわけ（中継へ知らせる英字）
  X.put = async function (d) {
    var r = make(d); if (!r) return 'katachi';
    try { await tx('readwrite', function (s) { return s.put(r, KEY); }); return good(await tx('readonly', function (s) { return s.get(KEY); })) ? '' : 'dame'; } catch (e) { console.error(e); return 'dame'; }
  };
  // → { id, name, sec, credit, kashi, blob } か null
  X.get = function () {
    var a = (async function () { try { var r = await tx('readonly', function (s) { return s.get(KEY); }); return good(r) ? { id: r.id, name: r.name, sec: r.sec, credit: r.credit, kashi: r.kashi, blob: new Blob([r.buf], { type: 'audio/mpeg' }) } : null; } catch (e) { return null; } })();
    return Promise.race([a, new Promise(function (ok) { setTimeout(function () { ok(null); }, 3000); })]);
  };
})(typeof window === 'undefined' ? globalThis : window);
