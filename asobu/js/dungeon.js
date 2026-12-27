// ダンジョンの決まりだけの部品（画面・音・保存には触らない）。こちらが1回動くと、敵も1回動く。
// 数字は data/rules.json の dungeon。体力は「主人公のふつうの攻撃 何回分か」、主人公のHPは割合（1＝満タン）で持つ。
// st はそのまま保存できる形。D.act(st, 行動) は、画面が順に見せるための「起きたこと」の一覧を返す
(function (root) {
  'use strict';
  var DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  // R＝rules.json、G＝engine.js、of(id)＝{ tier, type }
  function make(R, G, of) {
    var V = R.dungeon, D = { W: 26, H: 20, DIR: DIR };
    function rnd(st) { st.seed = (Math.imul(st.seed, 1664525) + 1013904223) >>> 0; return G.rng(st.seed)(); }
    function int(st, a, b) { return a + Math.floor(rnd(st) * (b - a + 1)); }
    function pick(st, l) { return l[Math.floor(rnd(st) * l.length)]; }
    function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
    // o = { seed, foes: 出る子の id, friend: 仲間の属性, hp: HPの割合, mode: 難しさ, coin: 敵1体のコイン(tier)→数 }
    D.start = function (o) { var st = { seed: o.seed >>> 0, f: 0, pool: o.foes.slice(), type: o.friend, mode: o.mode, hp: o.hp, coin: 0, got: 0, bag: {}, now: { coin: 0, bag: {}, pot: 0 }, pot: 0, n: 0, over: '' }; D.next(st); return st; };

    // ---- 階を作る。部屋を3×2に並べ、となりどうしを通路でつなぐ ----
    D.next = function (st) {
      st.f++; var W = D.W, H = D.H, m = [], x, y, i, rooms = [], cw = Math.floor(W / 3), ch = Math.floor(H / 2); for (y = 0; y < H; y++) { m.push([]); for (x = 0; x < W; x++) m[y].push('#'); }
      for (i = 0; i < 6; i++) { var w = int(st, 4, cw - 3), h = int(st, 3, ch - 4), rx = (i % 3) * cw + int(st, 1, cw - w - 1), ry = Math.floor(i / 3) * ch + int(st, 2, ch - h - 1); rooms.push({ x: rx, y: ry, w: w, h: h }); for (y = 0; y < h; y++) for (x = 0; x < w; x++) m[ry + y][rx + x] = '.'; }
      var E = [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5]], root0 = [0, 1, 2, 3, 4, 5], find = function (a) { while (root0[a] !== a) a = root0[a]; return a; };
      for (i = E.length - 1; i > 0; i--) { var j = Math.floor(rnd(st) * (i + 1)), t = E[i]; E[i] = E[j]; E[j] = t; }
      E.forEach(function (e) { var a = find(e[0]), b = find(e[1]); if (a === b && rnd(st) > 0.4) return; root0[a] = b; road(rooms[e[0]], rooms[e[1]], e[1] - e[0] === 1); });
      function dig(px, py) { if (m[py][px] === '#') m[py][px] = '+'; }                    // + ＝通路
      function road(a, b, side) {
        var p = [int(st, a.x, a.x + a.w - 1), int(st, a.y, a.y + a.h - 1)], q = [int(st, b.x, b.x + b.w - 1), int(st, b.y, b.y + b.h - 1)], k;
        if (side) { var mx = Math.floor((a.x + a.w + b.x) / 2); for (k = p[0]; k <= mx; k++) dig(k, p[1]); for (k = Math.min(p[1], q[1]); k <= Math.max(p[1], q[1]); k++) dig(mx, k); for (k = mx; k <= q[0]; k++) dig(k, q[1]); }
        else { var my = Math.floor((a.y + a.h + b.y) / 2); for (k = p[1]; k <= my; k++) dig(p[0], k); for (k = Math.min(p[0], q[0]); k <= Math.max(p[0], q[0]); k++) dig(k, my); for (k = my; k <= q[1]; k++) dig(q[0], k); }
      }
      st.map = m.map(function (r) { return r.join(''); }); st.rooms = rooms; st.q = 0; st.open = false; st.seen = m.map(function (r) { return r.map(function () { return '0'; }).join(''); }); st.foes = []; st.items = [];
      var from = int(st, 0, 5), far = [5, 3, 3, 2, 2, 0][from], used = {};
      function spot(r) { for (var n = 0; n < 60; n++) { var a = int(st, r.x, r.x + r.w - 1), b = int(st, r.y, r.y + r.h - 1), k = a + ',' + b; if (!used[k]) { used[k] = 1; return { x: a, y: b }; } } return null; }
      var s0 = spot(rooms[from]), d0 = null; st.x = s0.x; st.y = s0.y; st.d = 'down'; st.px = s0.x; st.py = s0.y;
      // 扉は 部屋の上の壁に付ける（下がゆかで、通路に ぶつからない所）
      for (i = 0; i < 6 && !d0; i++) { var r0 = rooms[(far + i) % 6]; if (r0 === rooms[from]) continue; var l = []; for (x = r0.x; x < r0.x + r0.w; x++) if (st.map[r0.y - 1][x] === '#') l.push(x); if (l.length) d0 = { x: pick(st, l), y: r0.y - 1 }; }
      if (!d0) { st.f--; return D.next(st); } st.door = d0; used[d0.x + ',' + (d0.y + 1)] = 1; put(st, d0.x, d0.y, 'D');
      var bag = tiers(st.f), pool = st.pool.slice();
      for (i = 0; i < V.foes; i++) { var r = rooms[(from + 1 + i % 5) % 6], p = spot(r), T = pick(st, bag), c = pool.filter(function (id) { return of(id).tier === T; }), id = pick(st, c.length ? c : pool), hp = V.hits[of(id).tier] || V.hits.m; if (p) st.foes.push({ i: st.n++, id: id, x: p.x, y: p.y, hp: hp, max: hp, on: false }); }
      [['coin'], ['coin'], [rnd(st) < 0.35 ? 'pot' : 'mat'], ['mat']].forEach(function (k, n) { var p = spot(rooms[(from + 1 + (n * 2 + st.f) % 5) % 6]); if (p) st.items.push({ k: k[0], x: p.x, y: p.y, t: pick(st, Object.keys(R.types).filter(function (t) { return !R.typesNew || R.typesNew.list.indexOf(t) < 0; })) }); });
      look(st); return st;
    };
    function tiers(f) { return f === 1 ? ['z', 'z', 's', 's'] : f === 2 ? ['z', 's', 's', 'm'] : ['z', 's', 's', 'm', 'm', 'l']; }   // 下の階ほど 大きい子が出る
    function put(st, x, y, c) { var r = st.map[y]; st.map[y] = r.slice(0, x) + c + r.slice(x + 1); }
    D.tile = function (st, x, y) { return (st.map[y] || '')[x] || '#'; };
    D.free = function (st, x, y) { var t = D.tile(st, x, y); return t === '.' || t === '+'; };
    D.foeAt = function (st, x, y) { return st.foes.filter(function (f) { return f.hp > 0 && f.x === x && f.y === y; })[0] || null; };
    D.roomAt = function (st, x, y) { return st.rooms.filter(function (r) { return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h; })[0] || null; };
    // 見えるか：同じ部屋の中か、2マス以内
    D.sees = function (st, x, y) { var r = D.roomAt(st, st.x, st.y); return Math.max(Math.abs(x - st.x), Math.abs(y - st.y)) <= 1 || Math.abs(x - st.x) + Math.abs(y - st.y) <= 2 || !!(r && x >= r.x - 1 && x <= r.x + r.w && y >= r.y - 1 && y <= r.y + r.h); };
    function look(st) {
      var r = D.roomAt(st, st.x, st.y), y0 = r ? Math.min(r.y - 1, st.y - 2) : st.y - 2, y1 = r ? Math.max(r.y + r.h, st.y + 2) : st.y + 2, x0 = r ? Math.min(r.x - 1, st.x - 2) : st.x - 2, x1 = r ? Math.max(r.x + r.w, st.x + 2) : st.x + 2;
      for (var y = Math.max(0, y0); y <= Math.min(D.H - 1, y1); y++) { var s = st.seen[y], a = Math.max(0, x0), b = Math.min(D.W - 1, x1), o = ''; for (var x = a; x <= b; x++) o += s[x] === '1' || D.sees(st, x, y) ? '1' : '0'; st.seen[y] = s.slice(0, a) + o + s.slice(b + 1); }
    }
    // 向いている先のマス
    D.front = function (st) { var d = DIR[st.d]; return { x: st.x + d[0], y: st.y + d[1] }; };

    // ---- 行動。{ t: 'move', d } { t: 'hit' } { t: 'wait' } { t: 'pot' } 。返すのは起きたことの一覧（空なら、何も起きず 敵も動かない） ----
    D.act = function (st, a) {
      if (st.over) return []; var ev = [], d = DIR[a.d], p, f;
      if (a.t === 'move') {
        st.d = a.d; p = { x: st.x + d[0], y: st.y + d[1] }; if (!D.free(st, p.x, p.y) || D.foeAt(st, p.x, p.y)) return [];          // 向きを変えるだけなら 敵は動かない
        ev.push({ t: 'move', from: [st.x, st.y], pal: [st.px, st.py] }); st.px = st.x; st.py = st.y; st.x = p.x; st.y = p.y; st.hp = Math.min(1, st.hp + V.step); look(st);
        st.items = st.items.filter(function (i) { if (i.x !== st.x || i.y !== st.y) return true; ev.push({ t: 'get', k: i.k, type: i.t, n: D.take(st, i) }); return false; });
      } else if (a.t === 'hit') {
        p = D.front(st); f = D.foeAt(st, p.x, p.y); ev.push({ t: 'hit', d: st.d, foe: f && f.i });
        if (f) { var pal = V.friendHit + (R.beats[st.type] === of(f.id).type || G.typeRate(R, st.type, of(f.id).type) > 1 ? V.weak : 0); f.hp -= 1 + pal; f.on = true; ev.push({ t: 'hurt', foe: f.i, left: Math.max(0, f.hp / f.max), good: pal > V.friendHit }); if (f.hp <= 0) { f.hp = 0; ev.push({ t: 'down', foe: f.i, id: f.id, coin: D.pay(st, f) }); } }
      } else if (a.t === 'pot') { st.hp = Math.min(1, st.hp + R.heal.rate); ev.push({ t: 'heal' }); }
      else ev.push({ t: 'wait' });
      foes(st, ev); st.foes = st.foes.filter(function (x) { return x.hp > 0; }); if (st.hp <= 0 && st.kabau) { st.hp = R.kabau.hp; ev.push({ t: 'kabau' }); } else if (st.hp <= 0) { st.hp = 0; st.over = 'lose'; ev.push({ t: 'lose' }); } return ev;
    };
    D.coin = function () { return 0; };                                        // 使う側が入れる：D.coin(id) ＝ 1体のコイン
    D.pay = function (st, f) { var c = Math.max(1, Math.round(D.coin(f.id) * V.coin)); st.now.coin += c; return c; };
    D.take = function (st, i) { var c; if (i.k === 'coin') { c = Math.max(3, Math.round(D.coin(st.pool[0]))); st.now.coin += c; return c; } if (i.k === 'pot') { st.now.pot++; return 1; } c = int(st, 1, 2); st.now.bag[i.t] = (st.now.bag[i.t] || 0) + c; return c; };
    // 主人公への道のり（0＝主人公のマス）。敵のいるマスは通れない
    function road2(st) { var g = {}, q = [[st.x, st.y]], n = 0; g[st.x + ',' + st.y] = 0; while (n < q.length) { var c = q[n++], v = g[c[0] + ',' + c[1]]; if (v > 14) break; Object.keys(DIR).forEach(function (k) { var x = c[0] + DIR[k][0], y = c[1] + DIR[k][1], s = x + ',' + y; if (g[s] == null && D.free(st, x, y)) { g[s] = v + 1; q.push([x, y]); } }); } return g; }
    function foes(st, ev) {
      var g = road2(st); st.foes.filter(function (f) { return f.hp > 0; }).sort(function (a, b) { return dist(a, st) - dist(b, st); }).forEach(function (f) {
        if (st.hp <= 0) return; var was = f.on; if (!f.on && D.sees(st, f.x, f.y) && (dist(f, st) <= 3 || rnd(st) < 0.4)) f.on = true; if (!f.on) return; if (!was) return ev.push({ t: 'find', foe: f.i });
        if (dist(f, st) === 1) { var dmg = V.dmg[of(f.id).tier] * V.mode[st.mode] * (0.85 + rnd(st) * 0.3); st.hp -= dmg; ev.push({ t: 'foe', foe: f.i, dmg: dmg, hp: Math.max(0, st.hp), d: [st.x - f.x, st.y - f.y] }); return; }
        var best = null, bv = g[f.x + ',' + f.y]; if (bv == null) return; Object.keys(DIR).forEach(function (k) { var x = f.x + DIR[k][0], y = f.y + DIR[k][1], v = g[x + ',' + y]; if (v != null && v > 0 && v < bv && !D.foeAt(st, x, y) && !(st.items || []).some(function (i) { return i.x === x && i.y === y; })) { bv = v; best = [x, y]; } });
        if (best) { ev.push({ t: 'walk', foe: f.i, from: [f.x, f.y] }); f.x = best[0]; f.y = best[1]; }
      });
    }
    // ---- 扉の問題。どこで解いてもよい。5問で開き、この階で拾った物が自分の物になる ----
    D.need = function (st) { return Math.max(0, V.door - st.q); };
    D.asked = function (st, right) { if (st.open) return false; st.q++; st.hp = Math.min(1, st.hp + (right ? V.doorHeal : V.fixed)); if (st.q >= V.door) { st.open = true; put(st, st.door.x, st.door.y, 'O'); keep(st); } return st.open; };
    function keep(st) { st.coin += st.now.coin; st.pot += st.now.pot; Object.keys(st.now.bag).forEach(function (t) { st.bag[t] = (st.bag[t] || 0) + st.now.bag[t]; }); st.now = { coin: 0, bag: {}, pot: 0 }; }
    D.keep = keep;
    D.atDoor = function (st) { var p = D.front(st), t = D.tile(st, p.x, p.y); return t === 'D' || t === 'O' ? t : ''; };
    // 扉の先へ。最後の階なら 'clear'
    D.down = function (st) { if (!st.open) return ''; keep(st); if (st.f >= V.floors) { st.over = 'clear'; return 'clear'; } D.next(st); return 'next'; };
    // 帰る・負けたときに持って帰る物。扉を開ける前の階で拾った物は置いていく。負けたらコインは半分
    D.end = function (st) { var c = st.over === 'lose' ? Math.floor(st.coin * V.lose) : st.coin; return { coin: c, bag: st.bag, pot: st.pot, floor: st.f, lost: st.coin - c + st.now.coin }; };
    return D;
  }
  if (typeof module !== 'undefined') module.exports = { make: make }; else root.GameDungeon = { make: make };
})(this);
