// 見守り（2026-12-27、本人依頼「プレイ内容や状況の監視ができるようにしてください」）。
// この端末で今日あそんだ様子を、数分おきに、本人のドライブ（中継の 見守り.gs の mmPut）へ送る。見るのは /qa/seicho/ だけ。
// ・つないでいない端末では何もしない（鍵は ../hikae/ と同じ物を使う）。送れなくても遊びは止めず、画面にも何も出さない。通信がない日の分は、次に開いた時に送る（6日前まで）。
// ・名前は送らない。記録の番号（main・p2〜）と、おすすめの設定（k）だけ。写真・声・場所も集めない。
// ・読むだけで、ゲームの記録には何も書かない。送った日の印だけを、控えの入れ物（qa_hikae の mm）に置く。
(function (root) {
  'use strict';
  var TICK = 20000, GAP = 90000, FEWQ = 5, SLOW = 180000, BACK = 6, MAX = 250, KEYS = ['y3', 'y5', 'g1', 'g2', 'g3', 'g4'];
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function r1(n) { return Math.round((n || 0) * 10) / 10; }
  // 1問の記録を、送る形に小さくする
  function item(e) {
    var o = { t: e.t, b: e.b }; if (e.b === 'kj') { o.k = e.k; o.g = e.g; if (e.pk) o.pk = 1; if (e.fs) o.fs = 1; return o; }
    if (e.b === 'kn') { o.k = e.w; o.l = (e.l || []).map(function (a) { return [a.k, a.g !== 'miss' && a.od && !a.pk ? 1 : 0, a.fs ? 1 : 0]; }); return o; }
    o.st = e.st; o.q = String(e.q || '').slice(0, 90); o.a = String(e.a == null ? '' : e.a).slice(0, 24); if (e.w && e.w.length) o.w = e.w.slice(0, 4).map(function (x) { return String(x).slice(0, 24); }); if (e.h) o.h = e.h; if (e.ok) o.ok = 1; if (e.e) o.e = 1; if (e.ts) o.ts = 1; if (e.r) o.r = 1; if (e.s) o.s = r1(e.s); return o;
  }
  // 宿題（写真から作った問題）の進み。packs＝Pack.all()、st＝s.pack.st[番号][問の番号]＝{ r: 1回目に合った日の数, … }
  function packs(s, all) {
    if (!s.pack || !all) return []; var own = s.pack.own || {}, st = s.pack.st || {};
    return all.filter(function (p) { return st[p.id] || own[p.id]; }).slice(0, 12).map(function (p) { var z = st[p.id] || {}, l = p.q.map(function (x, i) { return x ? z[i] : null; }), n = p.q.filter(Boolean).length; return { id: p.id, d: p.d, g: p.g, t: p.t, n: n, did: l.filter(function (x) { return x && x.n; }).length, ok: l.filter(function (x) { return x && x.r; }).length }; });
  }
  // 1人分。s＝kids_save の1件、list＝その日の1問ごとの記録、k＝おすすめの設定
  function kid(id, s, list, day, o) {
    var h = s.hero || {}, d = s.quiz && s.quiz.days && s.quiz.days[day] || null, n = {}; if (d) ['n', 'ok', 'sn', 'sok', 'kn', 'kok', 'hn'].forEach(function (x) { if (d[x]) n[x] = d[x]; });
    return { id: id, k: o.k || '', kind: h.kind || 'boy', sch: s.pack && s.pack.g || 0, math: h.grade || 0, small: s.small && s.small.age || 0, sm: s.small && s.small.day && s.small.day.d === day ? s.small.day.k : null, mode: s.opt && s.opt.mode || '', ans: s.opt && s.opt.ans || '', len: s.opt && s.opt.len || 0, lv: h.lv || 1, chap: (s.clear || 0) + 1, all: s.quiz && s.quiz.all || 0,
      play: d ? Math.round(d.play || 0) : 0, cnt: n, at: s.at || 0, new: !s.friend && !s.small ? 1 : 0, list: list.slice(-MAX).map(item), cut: Math.max(0, list.length - MAX), packs: packs(s, o.packs) };
  }
  // いま何をしているか。画面の形（class）から見る
  // 題名は、決めた言葉だけを送る（題名には、主人公や仲間に付けた名前が出る所があるため）
  var TITLE = ['今日の問題', '宿題が届いた！', '3問だけ', '特訓', '名前のボタン', '技を選ぶ', '仲間', '家', 'ステータス', 'お店', '設計図の仕事', '着がえ', '主人公を選ぼう', '図鑑', '設定', 'おうちの方へ', '始める所を調べる'];
  function title(e) { if (!e) return ''; e = e.cloneNode(true); [].forEach.call(e.querySelectorAll('rt,rp'), function (x) { x.remove(); }); var t = e.textContent.replace(/\s+/g, ''); return TITLE.indexOf(t) >= 0 ? t : ''; }
  function where(doc, path) {
    if (/\/toru\//.test(path)) return '宿題の紙を撮る画面'; var q = function (x) { return doc.querySelector(x); };
    var L = [['.kvw', 'お話'], ['.arena', '戦い'], ['.nmt', 'だれが遊ぶかを選ぶ画面'], ['.owr', '「今日はおしまい」の画面'], ['.dojo', ''], ['.fld.cv', 'ダンジョン'], ['.chi', '小さい子の遊び'], ['.fld', '地図を歩いている'], ['.title', 'はじめの画面'], ['.kise', '服を選んでいる']]; if (q('.mi')) return 'ミニゲーム'; if (q('.rc')) return 'レース';
    for (var i = 0; i < L.length; i++) if (q('#app ' + L[i][0])) return L[i][1] || title(q('#app .top .me')) || '問題を解いている'; return title(q('#app .top .me')) || 'ゲームの中の画面';
  }
  var X = { title: title, item: item, packs: packs, kid: kid, where: where, iso: iso };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Mimamori = X;

  var H = null, me = null, busy = false, last = { at: 0, sum: '', n: 0, wh: '' }, ready = null, touch = Date.now();
  ['pointerdown', 'keydown'].forEach(function (k) { root.addEventListener(k, function () { touch = Date.now(); }, { capture: true, passive: true }); });   // 最後にさわった時こく。開いたまま置いてあるのを「遊んでいる」と出さないため
  function rows(name, store, range) {                // 無い入れ物は作らない（Hikae.open がそう作ってある）
    return H.open(name).then(function (db) { if (!db) return []; if (!db.objectStoreNames.contains(store)) { db.close(); return []; } return new Promise(function (ok, ng) { var t = db.transaction(store), s = t.objectStore(store), a = s.getAllKeys(range), b = s.getAll(range); t.oncomplete = function () { db.close(); ok(a.result.map(function (k, i) { return [k, b.result[i]]; })); }; t.onerror = t.onabort = function () { db.close(); ng(t.error); }; }); });
  }
  function names() {   // 名前のボタン（namae.js）の設定だけを読む。名前は使わない
    return rows('kids_names', 'names').then(function (l) { var o = {}; l.forEach(function (r) { if (r[0] === 'list' && Array.isArray(r[1])) r[1].forEach(function (x) { if (x && x.id && KEYS.indexOf(x.k) >= 0) o[x.id] = x.k; }); }); return o; }).catch(function () { return {}; }); }
  async function make(day, live) {
    var S = await rows('kids_save', 'save'), K = await names(), kids = [];
    for (var i = 0; i < S.length; i++) {
      var id = String(S[i][0]), s = S[i][1]; if (/^old_/.test(id) || !s || s.v !== 1 || !s.hero) continue; var l = (await rows('kids_kiroku', 'log', IDBKeyRange.bound(id + '|' + day, id + '|' + day + '|\uffff'))).map(function (r) { return r[1]; }).sort(function (a, b) { return a.t - b.t; });
      if (!live && !l.length && !(s.quiz && s.quiz.days && s.quiz.days[day])) continue; kids.push(kid(id, s, l, day, { k: K[id], packs: root.Pack && Pack.all ? Pack.all() : null }));
    }
    var tr = /\/toru\//.test(location.pathname), now = root.GameSave && !tr ? GameSave.id() : (/^#w=(main|p\d)$/.exec(location.hash) || [])[1] || ((root.Namae && Namae.now && Namae.now()) || {}).id || ''; if (live && document.querySelector('#app .nmt')) now = '';   // だれが遊ぶか選ぶ前は、だれとも言わない
    return { v: 1, dev: me.id, name: me.name, day: day, now: live ? now : '', where: live ? where(document, location.pathname) : '', touch: live ? touch : 0, kids: kids };
  }
  function count(p) { return p.kids.reduce(function (n, k) { return n + k.list.length + k.cut; }, 0); }
  function body(p, open, c) { return JSON.stringify({ fn: 'mmPut', key: c.key, args: [{ dev: p.dev, day: p.day, open: open, sent: Date.now(), d: p }] }); }
  async function tick(first) {
    if (busy || document.hidden || !H) return; busy = true;
    try {
      var c = await H.cred(); if (!c) return; me = me || await H.me(); var day = iso(new Date()), p = await make(day, true); if (!p.kids.length) { ready = null; return; }
      p.touch = 0; var sum = H.hash(JSON.stringify(p)), n = count(p), age = Date.now() - last.at; p.touch = touch; ready = { p: p, c: c }; if (document.hidden) return;
      if (first || (sum !== last.sum && (age >= GAP || (n - last.n >= FEWQ && age >= 30000) || (p.where !== last.wh && age >= 60000))) || age >= SLOW) { last = { at: Date.now(), sum: sum, n: n, wh: p.where }; await send(p, 1); await done(day, n); }
    } catch (e) { last.sum = ''; /* 次の機会に送る */ } finally { busy = false; }
  }
  // 送れたか・送れなかった理由を残す（端末の控えのページ ../hikae/ に出す）
  async function send(p, open) { try { await H.call('mmPut', [{ dev: p.dev, day: p.day, open: open, sent: Date.now(), d: p }]); await H.put('mmst', { at: Date.now() }); } catch (e) { var o = await H.get('mmst') || {}; await H.put('mmst', { at: o.at || 0, er: Date.now(), t: H.why(e) }); throw e; } }
  async function done(day, n) { var m = await H.get('mm') || {}; m[day] = n; Object.keys(m).sort().slice(0, -14).forEach(function (k) { delete m[k]; }); await H.put('mm', m); }
  // 送れなかった前の日の分
  async function late() {
    if (!(await H.cred())) return; me = me || await H.me(); var m = await H.get('mm') || {};
    for (var i = 1; i <= BACK; i++) { var d = iso(new Date(Date.now() - i * 864e5)), p = await make(d, false), n = count(p); if (!p.kids.length || m[d] >= n && m[d] != null) continue; await send(p, 0); await done(d, n); }
  }
  // 画面を閉じる時・ほかのアプリへ移る時。返事は待たない
  // 閉じる時に送れるのは64KBまでなので、大きい時は新しい80件だけにする
  function bye() { if (!ready || !document.hidden) return; var b = body(ready.p, 0, ready.c); last.sum = ''; last.at = 0; if (new Blob([b]).size >= 60000) { var P = JSON.parse(JSON.stringify(ready.p)); P.kids.forEach(function (k) { k.cut += Math.max(0, k.list.length - 80); k.list = k.list.slice(-80); }); b = body(P, 0, ready.c); } try { fetch(ready.c.api, { method: 'POST', body: b, keepalive: new Blob([b]).size < 60000 }).catch(function () {}); } catch (e) {} }
  document.addEventListener('visibilitychange', function () { if (document.hidden) bye(); else setTimeout(tick, 1500); });
  (function wait(n) { H = root.Hikae && Hikae.open ? Hikae : null; if (!H) { if (n) setTimeout(function () { wait(n - 1); }, 1000); return; } setTimeout(function () { tick(true).then(late).catch(function () {}); setInterval(tick, TICK); }, 6000); })(20);
})(typeof window === 'undefined' ? globalThis : window);
