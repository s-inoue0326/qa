// 旅先の土地（本人 12-29「世界を全部つなぐ・ブロックをこわせる・国ごとの変わった材料」）の計算だけ。土地の形と話は TochiTabi.LAND（tabi.js）、行き来と絵は tochi.js
//  土地は 家と同じ 32×32×18。毎回 LAND.fill で同じ形を作り、ほった所だけ 記録から当て直す。ふつうの土や石は ほっても ふえない（ただで集まる道を作らない）
//  光る物は 1日に n1 こ。問題を1つ解くと 取れて、per こ もらえる。おみやげ（gift）は、その日に その土地で1問でも解いて 帰った時に 1日1回
//  land.keep＝光る物の所を 光る石に かえず、その土地の石や木のまま残す（光るわくは 土地の側が付ける。取っても 穴があかず、その所は ほれない＝次の日に 空中へ出ない）
//  記録 rec＝{ v: 土地の版, u: ほった所, day: 光る物の日, l: [取った物の番号], g: おみやげの日 }
(function (root) {
  'use strict';
  function rnd(s) { s = s % 2147483646 + 1; return function () { s = s * 16807 % 2147483647; return s / 2147483647; }; }
  function num(day) { for (var s = String(day), n = 7, i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) % 2147483646; return n; }
  // ほれる物：箱の形の物だけ。家具・木の はし・水・はしご・明かりは ほれない。いちばん下（y＝0）も ほれない
  function soft(b, y) { return !!b && y > 0 && !b.s && !b.hard && !b.ore && !b.water && !b.pass; }
  // 光る物を出す所：土地の指定（oreAt）か、床の高さで 横が空いている かべ。入口の近くは さける
  function spots(C, w, land) {
    if (land.oreAt) return land.oreAt.filter(function (p) { return p[0] >= 0 && p[0] < C.W && p[2] >= 0 && p[2] < C.D && p[1] > 0 && p[1] < C.H; }); var l = [], y = C.BASE, x, z;
    for (z = 2; z < C.D - 2; z++) for (x = 2; x < C.W - 2; x++) if (soft(w.info(x, y, z), y) && Math.hypot(x + 0.5 - land.at[0], z + 0.5 - land.at[2]) > 5 && C.DIR.some(function (d) { var a = x + d[0], b = z + d[2]; return a > 1 && b > 1 && a < C.W - 2 && b < C.D - 2 && !w.id(a, y, b) && !w.id(a, y + 1, b) && w.id(a, y - 1, b); })) l.push([x, y, z]);
    return l;
  }
  // 今日の光る物の場所。その日のうちは変わらない。はなれた所どうしを選ぶ
  function today(l, n, day) { var r = rnd(num(day)), q = l.map(function (p) { return [r(), p]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (a) { return a[1]; }), o = [], far; for (far = 6; o.length < n && far >= 0; far -= 2) q.forEach(function (p) { if (o.length < n && o.every(function (c) { return c !== p && Math.hypot(c[0] - p[0], c[2] - p[2]) >= far; })) o.push(p); }); return o; }
  function make(C, land, rec, day, rule) {
    rec = rec || {}; var o = Object.create(rule || null), w, X, ore = [], dug = null, v = land.v || 1, i, n = C.W * C.H * C.D; Object.defineProperty(o, 'fill', { value: function () {} }); w = C.make(null, o); land.fill(w, C);
    if (rec.u && rec.v === v) dug = C.unpack(rec.u); if (!dug) dug = new Uint16Array(n); if (rec.day !== day) { rec.day = day; rec.l = []; }
    var at = today(spots(C, w, land), land.n1, day); for (i = 0; i < n; i++) if (dug[i]) w.a[i] = 0; at.forEach(function (p, i) { if (rec.l.indexOf(i) < 0) { ore.push({ i: i, at: p }); if (!land.keep) w.a[(p[1] * C.D + p[2]) * C.W + p[0]] = C.KEY.n_hikari.id * 4; } }); w.nature(0, 0, 0, w.a[0]);
    function hole(x, y, z) { dug[(y * C.D + z) * C.W + x] = 1; w.nature(x, y, z, 0); }
    X = { W: w, land: land, rec: rec, ore: ore };
    X.gem = function (x, y, z) { return ore.filter(function (g) { return g.at[0] === x && g.at[1] === y && g.at[2] === z; })[0] || null; };
    X.can = function (x, y, z) { return x >= 0 && z >= 0 && x < C.W && z < C.D && y < C.H && !X.gem(x, y, z) && !(land.keep && land.oreAt.some(function (p) { return p[0] === x && p[1] === y && p[2] === z; })) && soft(w.info(x, y, z), y); };
    X.dig = function (l) { var r = []; l.forEach(function (p) { if (!X.can(p[0], p[1], p[2])) return; r.push({ at: p, id: w.id(p[0], p[1], p[2]) }); hole(p[0], p[1], p[2]); }); return r; };
    // 光る物を取った（問題を解いた後に 呼ぶ）。もらえる物を返す
    X.take = function (g) { if (rec.l.indexOf(g.i) >= 0) return null; rec.l.push(g.i); ore.splice(ore.indexOf(g), 1); if (!land.keep) hole(g.at[0], g.at[1], g.at[2]); return { k: land.ore, n: land.per }; };
    X.gift = function (now) { if (now && now !== day || !land.gift || !rec.l.length || rec.g === day) return null; rec.g = day; return { k: land.gift.k, n: land.gift.n }; };
    X.save = function () { rec.v = v; rec.u = C.pack(dug); return rec; }; return X;
  }
  root.TochiYuku = { make: make, soft: soft }; if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiYuku;
})(typeof window !== 'undefined' ? window : globalThis);
