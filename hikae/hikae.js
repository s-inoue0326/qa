// 端末の控え（2026-12-25、本人依頼「最悪のケースに備えてバックアップ」）。
// この端末の中にしか無い記録（あそぶページ・模試の書き込み・勉強アプリの設定やゲーム）を、本人のGoogleドライブへ自動で送る。
// ・送り先と鍵：勉強アプリにつないだ端末は qa_ext をそのまま使う。つないでいない端末（お子さん用など）は「送るだけ」の鍵をつなぐリンクで受け取る。
// ・鍵は控えに入れない。この公開ファイルにも書かない。失敗しても画面には何も出さず、次の機会に送る（勉強やあそびを止めない）。
(function (root) {
  'use strict';
  var DB = 'qa_hikae', ST = 'k', MAX = 6e6;
  var SECRET = /^(qa_ext|qa_gl|qa_bk)$/;                     // 鍵は控えない
  var LIVE = /^(qa_failed|qa_dueQ|qa_dueS|qa_tmS|qa_zrS|qa_home|qa_reqQ|qa_reqL|qa_ideaQ|qa_ideaL|qa_verAt|qa_errLog|qa_recQ|qa_memoPend|qa_oldDraft|qa_gls|ichimon_draft_v2)$|^qa_(kzDirty|kizukiSync|kzDraft)/;   // 送りかけ・途中の位置。控えには入れるが、戻すときは書かない（古い答えを二重に送らないため）
  var MINE = /^(qa_|mgp_|ichimon_)/;                         // 同じ github.io の別のページの物は触らない
  function rq(q) { return new Promise(function (ok, ng) { q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ng(q.error); }; }); }
  // 無い入れ物は作らない（作りかけの空の入れ物ができると、元のページが壊れる）
  function openOld(name) {
    return new Promise(function (ok, ng) {
      var q = indexedDB.open(name), made = false;
      q.onupgradeneeded = function () { made = true; q.transaction.abort(); };
      q.onsuccess = function () { q.result.onversionchange = function () { q.result.close(); }; ok(q.result); };
      q.onerror = function (e) { if (made) { e.preventDefault(); ok(null); } else ng(q.error); };
    });
  }
  async function dump(name, store) {
    var db = await openOld(name); if (!db) return null;
    try {
      if (!db.objectStoreNames.contains(store)) return null;
      var s = db.transaction(store).objectStore(store), r = await Promise.all([rq(s.getAllKeys()), rq(s.getAll())]);
      return r[0].map(function (k, i) { return [k, r[1][i]]; });
    } finally { db.close(); }
  }
  function own() {
    return new Promise(function (ok, ng) { var q = indexedDB.open(DB, 1); q.onupgradeneeded = function () { q.result.createObjectStore(ST); }; q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ng(q.error); }; });
  }
  async function get(k) { var d = await own(); try { return await rq(d.transaction(ST).objectStore(ST).get(k)); } finally { d.close(); } }
  async function put(k, v) { var d = await own(); try { await new Promise(function (ok, ng) { var t = d.transaction(ST, 'readwrite'); t.objectStore(ST).put(v, k); t.oncomplete = ok; t.onerror = t.onabort = function () { ng(t.error); }; }); } finally { d.close(); } }
  async function collect() {
    var ls = {}, i, k;
    for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (MINE.test(k) && !SECRET.test(k)) ls[k] = localStorage.getItem(k); }
    k = localStorage.getItem('kids_kyoku'); if (k) ls.kids_kyoku = k;   // この端末だけに届いた教本の曲。親の「お試し」で、同じ曲を出すため（戻す時は書かない）
    k = localStorage.getItem('cam_log'); if (k) ls.cam_log = k;   // カメラが止まったわけ（asobu/js/cam.js。時こくと わけだけ）。戻す時は書かない
    // あそぶの1問ごとの記録（kids_kiroku、鍵は「番号|日付|時こく」）は、新しい120日分だけ入れる（送る量が大きくなりすぎないように）
    var kir = await dump('kids_kiroku', 'log'), t = new Date(Date.now() - 120 * 864e5), from = t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2);
    if (kir) kir = kir.filter(function (r) { return String(r[0]).split('|')[1] >= from; });
    return { v: 1, ls: ls, kids: await dump('kids_save', 'save'), kir: kir, moshi: await dump('qa_moshi3', 'att') };
  }
  function hash(s) { for (var h = 2166136261, i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36) + '-' + s.length; }
  function b64(u) { for (var s = '', i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }
  async function pack(t) {
    if (!root.CompressionStream) return { enc: 'text', z: b64(new TextEncoder().encode(t)) };
    return { enc: 'gzip', z: b64(new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())) };
  }
  async function unpack(o) {
    var u = Uint8Array.from(atob(o.z), function (c) { return c.charCodeAt(0); }), t;
    t = o.enc === 'gzip' ? await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : new TextDecoder().decode(u);
    if (o.sum && hash(t) !== o.sum) throw new Error('控えの中身が途中で欠けています');
    var d = JSON.parse(t); if (!d || d.v !== 1 || !d.ls) throw new Error('控えの形が違います'); return d;
  }
  var OKAPI = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/, LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  function okApi(u) { return OKAPI.test(u) || (LOCAL && /^http:\/\/(localhost|127\.0\.0\.1):\d+\//.test(u)); }
  function full() { try { var c = JSON.parse(localStorage.getItem('qa_ext') || 'null'); return c && c.key && okApi(c.api) ? c : null; } catch (e) { return null; } }
  // 親のリモコンだけの鍵を持つスマホ（家族のスマホ）か。読むだけ。鍵の中身は返さない（しまう・使うのは enkaku/rimo_page.js）
  function rimo() { try { var c = JSON.parse(localStorage.getItem('qa_rimo_k') || 'null'); return !!(c && okApi(c.api) && /^rm[0-9a-f]{64}$/.test(c.key)); } catch (e) { return false; } }
  async function cred() { return full() || (await get('link')) || null; }
  async function call(fn, args) {
    var c = await cred(); if (!c) throw new Error('つながっていません');
    var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 60000);
    try { var r = await fetch(c.api, { method: 'POST', body: JSON.stringify({ fn: fn, args: args, key: c.key }), signal: ac.signal }), j = JSON.parse(await r.text()); if (j.err) throw new Error(j.err); return j.res; } finally { clearTimeout(t); }
  }
  async function me() {
    var d = await get('dev'); if (d) return d;
    var a = navigator.userAgent, n = /iPhone/.test(a) ? 'iPhone' : /iPad/.test(a) || (/Macintosh/.test(a) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(a) ? 'Android' : /Windows/.test(a) ? 'Windows' : 'その他';
    if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) n += '（ホーム画面のアプリ）';
    d = { id: Array.from(crypto.getRandomValues(new Uint8Array(6)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''), name: n };
    await put('dev', d); return d;
  }
  // gap：前に送ってからこの分だけ空ける（分）。0なら、変わっていなくても今すぐ送る
  async function run(gap) {
    if (!(await cred())) return { no: 'link' };
    var last = (await get('last')) || {};
    if (gap && Date.now() - Math.max(last.at || 0, last.chk || 0, ((await get('err')) || {}).at || 0) < gap * 60000) return { no: 'wait' };   // 失敗した後も同じだけ空ける
    var d = await collect(), t = JSON.stringify(d), sum = hash(t);
    if (!Object.keys(d.ls).length && !(d.kids && d.kids.length) && !(d.moshi && d.moshi.length)) return { no: 'empty' };   // 記録が消えた端末の「空」を控えとして送らない
    if (gap && sum === last.sum) { last.chk = Date.now(); await put('last', last); return { no: 'same' }; }
    var p = await pack(t), m = await me(), s2 = sum; if (p.z.length > MAX && d.ls.kids_kyoku) { delete d.ls.kids_kyoku; t = JSON.stringify(d); s2 = hash(t); p = await pack(t); }   // 上限に近い時は、曲より記録を先に送る
    if (p.z.length > MAX) throw new Error('控えが大きすぎます');
    await call('bkPut', [{ dev: m.id, name: m.name, sum: s2, n: t.length, enc: p.enc, z: p.z }]);
    await put('last', { at: Date.now(), sum: sum }); return { ok: 1 };
  }
  // 失敗は残しておき、控えのページとあそぶページに出す
  async function safe(gap) { try { return await run(gap); } catch (e) { try { await put('err', { at: Date.now(), t: why(e) }); } catch (x) { } throw e; } }
  function why(e) { var t = String(e && e.message || e); return /KEY_NG/.test(t) ? 'つなぎ直しが必要です' : /abort|fetch|network|load failed/i.test(t) || (e && e.name === 'AbortError') ? '通信できませんでした' : t.slice(0, 80); }
  async function status() { var a = await Promise.all([cred(), get('last'), get('err')]), l = a[1], e = a[2]; return { link: !!a[0], at: l ? l.at : 0, err: e && e.at > Math.max(l ? l.at : 0, l && l.chk || 0) ? e : null }; }
  function lock(f) { return navigator.locks ? navigator.locks.request('qa_hikae', { ifAvailable: true }, function (l) { return l ? f() : { no: 'busy' }; }) : f(); }
  async function restore(d, part) {
    var done = [];
    async function into(name, store, rows, mk) {
      if (!rows || !rows.length) return 0;
      var db = await openOld(name);
      if (!db) db = await new Promise(function (ok, ng) { var q = indexedDB.open(name, 1); q.onupgradeneeded = function () { mk(q.result); }; q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ng(q.error); }; });
      try { await new Promise(function (ok, ng) { var t = db.transaction(store, 'readwrite'), s = t.objectStore(store); rows.forEach(function (r) { if (s.keyPath) s.put(r[1]); else s.put(r[1], r[0]); }); t.oncomplete = ok; t.onerror = t.onabort = function () { ng(t.error); }; }); } finally { db.close(); }
      return rows.length;
    }
    // 戻した記録が、開いたままの古い画面や起動の時の写し（asobu/js/save.js の newer・heal）に負けないよう、時こくを今にして印を付ける。遊んだ順は変えない
    var kids = (d.kids || []).map(function (r) { return [r[0], r[1] && typeof r[1] === 'object' ? Object.assign({}, r[1]) : r[1]]; }), now = Date.now(); kids.filter(function (r) { return r[1] && r[1].v; }).sort(function (a, b) { return (a[1].at || 0) - (b[1].at || 0); }).forEach(function (r, i) { r[1].at = now + i; r[1].sv = 1; });
    if (part.kids) done.push('あそぶ ' + await into('kids_save', 'save', kids, function (b) { b.createObjectStore('save'); }) + '人分');
    if (part.kids && d.kir) await into('kids_kiroku', 'log', d.kir, function (b) { b.createObjectStore('log'); });
    if (part.moshi) done.push('模試 ' + await into('qa_moshi3', 'att', d.moshi, function (b) { b.createObjectStore('packs', { keyPath: 'id' }); b.createObjectStore('meta', { keyPath: 'id' }); b.createObjectStore('att', { keyPath: 'key' }); }) + '回分');
    if (part.ls) { var n = 0; Object.keys(d.ls).forEach(function (k) { if (MINE.test(k) && !SECRET.test(k) && !LIVE.test(k)) { localStorage.setItem(k, d.ls[k]); n++; } }); done.push('勉強アプリの設定・ゲーム ' + n + '項目'); }
    return done;
  }
  // つなぐリンク #c=<送り先>&k=bk… を読む（鍵はアドレス欄と履歴に残さない）
  // QRコード用の短い形 #q=<送り先の番号>.<鍵を43文字にした物> も読む（QRが粗くなり、カメラで読みやすい）
  async function link(text) {
    var m = /#c=([^&\s]+)&k=(bk[0-9a-f]{64})/.exec(text || ''), a = '', k = m && m[2], q = !m && /#q=([\w-]+)\.([\w-]{43})(?![\w-])/.exec(text || ''); if (!m && !q) return false;
    try { if (q) { a = GAS + q[1] + '/exec'; k = 'bk' + Array.from(atob(q[2].replace(/-/g, '+').replace(/_/g, '/') + '='), function (c) { return ('0' + c.charCodeAt(0).toString(16)).slice(-2); }).join(''); } else a = decodeURIComponent(m[1]); } catch (e) { }
    if (!okApi(a) || !/^bk[0-9a-f]{64}$/.test(k)) return false; await put('link', { api: a, key: k }); return true;
  }
  var GAS = 'https://script.google.com/macros/s/';
  // つなぐリンクの、# より後ろを作る。short＝QRコード用（送り先がいつもの形でない時は、長い形のまま）
  function linkHash(api, key, short) {
    var m = short && /^https:\/\/script\.google\.com\/macros\/s\/([\w-]+)\/exec$/.exec(api), h = m && /^bk([0-9a-f]{64})$/.exec(key);
    return h ? '#q=' + m[1] + '.' + btoa(h[1].replace(/../g, function (x) { return String.fromCharCode(parseInt(x, 16)); })).replace(/\+/g, '-').replace(/\//g, '_').replace('=', '') : '#c=' + encodeURIComponent(api) + '&k=' + key;
  }
  var H = root.Hikae = { run: function (g) { return lock(function () { return safe(g); }); }, status: status, why: why, call: call, full: full, rimo: rimo, cred: cred, link: link, linkHash: linkHash, collect: collect, pack: pack, unpack: unpack, restore: restore, me: me, get: get, put: put, hash: hash };
  // <script src=…hikae.js data-gap="60"> と書いたページでは、開いて20秒後と、その後1分おきに「前から60分たったか」を見て、たっていれば送る。
  // window.HikaeGap() があれば、その数（分）を使う（あそぶページは、夜の自動印刷の前だけ短くする）
  // window.HikaeBusy() が true の間（問題を解いている・記録を送っている）は送らない
  var me0 = document.currentScript, gap = me0 && +me0.dataset.gap;
  if (gap) {
    var go = function () { try { if (root.HikaeBusy && root.HikaeBusy()) return; } catch (e) { return; } H.run(root.HikaeGap && root.HikaeGap() || gap).catch(function () { }); };
    setTimeout(function () { try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(function () { }); } catch (e) { } go(); }, 20000);
    setInterval(go, 60000);
  }
})(window);
