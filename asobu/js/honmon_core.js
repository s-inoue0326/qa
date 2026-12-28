// 本スターファームの計算だけ（画面・通信を知らない。点検は test/honmon.js）。遊びの説明は README「本スターファーム」
// 記録 s.hm = { l: [本スター], r: 階級の番号（RANK の長さ＝全部勝った）, m: いまの階級で勝った数 0〜2, x: 同じ相手に負けた回数, f: 途中の試合, bd: 最後に新しい本スターが出てきた日 }
// 本スター = { i 番号, b 本だなの本の番号, k 絵の番号, t 本の題名, n 名前, q ひとこと, w 本の技の名前, f 得意（ST の番号）, st [体力,力,かしこさ,守り,すばやさ], tr 特訓の回数, ds 特訓した日の数, d 最後の特訓の日, e その日に使った元気, p 話の深さ 0〜1, off 1＝本に帰っている（うそが分かった時。大人だけが帰す・戻す） }
(function (root) {
  'use strict';
  var ST = ['体力', '力', 'かしこさ', '守り', 'すばやさ'], BASE = [66, 20, 20, 20, 20], HEART = 3, ASK = 3, TEAM = 3;
  var RANK = [['E', 17], ['D', 22], ['C', 28], ['B', 36], ['A', 45], ['S', 55], ['名人', 66]];   // [階級, 相手の能力のめやす]。1つの階級で3試合
  var COST = { near: 3, far: 3, book: 8 }, POW = { near: 20, far: 20, book: 38 }, MAXG = 10, UP = 1.3, DOWN = 0.8;
  var FAR = { hi: '火の玉', ku: '木の葉の風', tu: '岩なげ', ka: 'いなずま', mi: '水の玉', li: '光の玉', ya: '影の玉', kz: 'つむじ風', do: '毒のしずく', te: '鉄の玉' };
  var DEEP = 0.12;   // 話の深さで、はじめの力がどれだけ増えるか（いちばん深い時で 12%）。仮の数字なので、変える時はここだけ。ページ数は強さに使わない（本人 2026-12-28）
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(seed) { var a = seed >>> 0 || 1; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(s) { for (var h = 2166136261, i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
  var C = { ST: ST, RANK: RANK, HEART: HEART, ASK: ASK, TEAM: TEAM, COST: COST, MAXG: MAXG, DEEP: DEEP, FAR: FAR, hash: hash, rnd: rnd };
  C.of = function (s) { return s.hm = s.hm || { l: [], r: 0, m: 0, x: 0 }; };
  C.byBook = function (s, id) { return s.hm ? s.hm.l.filter(function (m) { return m.b === id; })[0] : undefined; };
  // いまファームにいる子（本に帰った子は入れない）
  C.live = function (s) { return C.of(s).l.filter(function (m) { return !m.off; }); };
  // 新しい子は1日1体まで（毎日何冊も読む子の、読む時間をとらないため）
  C.full = function (s, day) { return C.of(s).bd === day; };
  // 本に帰す・戻す。育てた力はそのまま。戦っている途中なら、その試合は無かった事にする（負けにしない）
  C.off = function (s, m, v) { var h = C.of(s); if (v) { m.off = 1; if (h.f && h.f.me.some(function (x) { return x.i === m.i; })) delete h.f; } else delete m.off; };
  // 種類（rules.json の monsters の1つ）から、はじめの能力。f＝本から決まる得意な能力
  function base(z, f, k) { var g = z.st || {}; return ['hp', 'atk', 'mag', 'def', 'spd'].map(function (n, i) { return Math.round(BASE[i] * (g[n] || 1) * (i === f ? 1.15 : 1) * (k || 1)); }); }
  C.born = function (s, z, o) { var h = C.of(s), m = { i: 'm' + Date.now().toString(36) + h.l.length, b: o.b, k: z.id, t: o.t || '', n: o.n || z.name, q: o.q || '', w: o.w || '本の力', f: clamp(o.f | 0, 0, 4), st: null, tr: 0, ds: 0, d: '', e: 0, p: clamp(+o.p || 0, 0, 1) }; m.st = base(z, m.f, 1 + DEEP * m.p); if (o.day) h.bd = o.day; h.l.push(m); return m; };
  // 会話が使えない時（おうちの人に話した時）の決め方。同じ本なら同じ子になる
  C.pick = function (list, id) { return list[hash(id) % list.length]; };
  C.stage = function (m) { return m.tr >= 16 && m.ds >= 3 ? 3 : m.tr >= 6 && m.ds >= 2 ? 2 : 1; };
  C.heart = function (m, day) { return m.d === day ? Math.max(0, HEART - m.e) : HEART; };
  // 特訓1回（ASK 問）。pts＝quiz の強さ 0〜2 の合計。まちがえても減らない。もどり値 { up 増えた数, was, now 姿 }
  C.train = function (m, i, pts, day) {
    var was = C.stage(m), up = Math.min(ASK * 2, pts) + (pts && i === m.f ? 2 : 0), now; if (i === 0) up *= 3;
    if (m.d !== day) { m.d = day; m.e = 0; m.ds++; } m.e++; if (pts) m.tr++; m.st[i] += up; now = C.stage(m); if (now > was) m.st = m.st.map(function (v, k) { return v + (k ? 3 : 9); }); return { up: up, was: was, now: now };
  };

  // ---- 相手 ---- 階級と試合の番号だけで決まる（開き直しても同じ相手）。n＝何体で戦うか
  C.foes = function (r, m, x, zs, n) {
    var g = rnd(hash('cup' + r + '_' + m)), l = zs.slice(), o = [], ease = Math.max(0.76, 1 - 0.06 * (x || 0)), lv = RANK[r][1] * (0.94 + 0.06 * m) / BASE[1] * ease;
    while (o.length < TEAM) { var z = l.splice(Math.floor(g() * l.length), 1)[0], f = 1 + Math.floor(g() * 4); o.push({ k: z.id, n: z.name, w: 'とっておき', f: f, st: base(z, f, lv), s: r < 2 ? 1 : r < 4 ? 2 : 3 }); } return o.slice(0, n);
  };

  // ---- 試合 ---- B はそのまま保存できる形だけで持つ。me・fo＝[{ k, n, w, st, hp, ty, s }]
  function side(l, type, stage) { return l.map(function (m) { return { i: m.i, k: m.k, n: m.n, w: m.w, f: m.f, st: m.st.slice(), hp: m.st[0], ty: type(m.k), s: stage(m) }; }); }
  C.start = function (my, foe, type) { return { me: side(my, type, C.stage), fo: side(foe, type, function (m) { return m.s; }), a: 0, b: 0, g: [4, 4], far: 1, gd: [0, 0], n: 0 }; };
  function get(B, w) { return w ? B.fo[B.b] : B.me[B.a]; }
  C.act = get;
  C.times = function (beats, a, d) { return beats[a] === d ? UP : beats[d] === a ? DOWN : 1; };
  C.can = function (B, w, k) { return k === 'near' ? !B.far && B.g[w] >= COST.near : k === 'far' ? !!B.far && B.g[w] >= COST.far : k === 'book' ? B.g[w] >= COST.book : true; };
  C.dmg = function (B, w, k, beats) {               // ゆれ・まもりの前の強さ
    var a = get(B, w), d = get(B, 1 - w), v = k === 'near' ? a.st[1] : k === 'far' ? a.st[2] : Math.max(a.st[1], a.st[2]); return POW[k] * Math.pow(v / d.st[3], 0.7) * C.times(beats, a.ty, d.ty);
  };
  // 1つの動き。k＝near 近い技・far 遠い技・book 本の技・move 間合い・guard 守る・swap（to へ交代）。pts＝問題の強さ 2・1・0（相手は 2）
  C.go = function (B, w, k, o) {
    o = o || {}; var r = { w: w, k: k, dmg: 0 }, a = get(B, w), d = get(B, 1 - w), G = 2.2 + 1.6 * a.st[4] / (a.st[4] + d.st[4]), add = G; B.gd[w] = 0;
    if (k === 'move') { B.far = B.far ? 0 : 1; add += 1; } else if (k === 'guard') { B.gd[w] = 1; add += 1.5; }
    else if (k === 'swap') { if (w) B.b = o.to; else B.a = o.to; }
    else { B.g[w] -= COST[k]; r.miss = !o.pts; if (o.pts) { r.dmg = Math.max(1, Math.round(C.dmg(B, w, k, o.beats) * (o.pts > 1 ? 1 : 0.6) * (0.9 + 0.2 * (o.rnd || Math.random)()) * (B.gd[1 - w] ? 0.4 : 1))); r.guard = B.gd[1 - w]; r.times = C.times(o.beats, a.ty, d.ty); d.hp = Math.max(0, d.hp - r.dmg); r.ko = !d.hp; } }
    B.g[w] = Math.min(MAXG, B.g[w] + add); B.n++; return r;
  };
  // 倒れた後、次の子を出す。いなければ勝ち負け 'win'・'lose'
  C.next = function (B) {
    if (!get(B, 1).hp) { var j = B.fo.findIndex(function (m) { return m.hp > 0; }); if (j < 0) return 'win'; B.b = j; B.g[1] = 4; B.gd[1] = 0; return 'foe'; }
    if (!get(B, 0).hp) { var i = B.me.findIndex(function (m) { return m.hp > 0; }); if (i < 0) return 'lose'; B.a = i; B.g[0] = Math.max(4, B.g[0]); B.gd[0] = 0; return 'me'; } return '';
  };
  C.ready = function (B) { return B.g[1] >= COST.book; };   // 相手が大技をかまえている（次に来るので、守るとよい）
  C.think = function (B, rand) {                    // 相手の考え：得意な間合いに入ってから攻める
    var a = get(B, 1), like = a.st[1] >= a.st[2] ? 0 : 1, k = B.far ? 'far' : 'near', q = rand(); if (C.ready(B)) return 'book'; if (B.far !== like && q < 0.45) return 'move'; if (C.can(B, 1, k)) return q > 0.9 ? 'guard' : k; return q < 0.5 ? 'guard' : 'move';
  };
  C.end = function (s, win) { var h = C.of(s), up = false; delete h.f; if (win) { h.x = 0; if (++h.m >= 3) { h.m = 0; h.r++; up = true; } } else h.x++; return up; };
  if (typeof module !== 'undefined') module.exports = C; else root.HonCore = C;
})(this);
