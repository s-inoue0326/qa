// ダンジョンの決まりだけの部品（画面・音・保存には触らない）。こちらが1回動くと、敵も1回動く。
// 数字は data/rules.json の dungeon。体力は「主人公のふつうの攻撃 何回分か」、主人公のHPは割合（1＝満タン）で持つ。
// st はそのまま保存できる形。D.act(st, 行動) は、画面が順に見せるための「起きたこと」の一覧を返す
(function (root) {
  'use strict';
  var DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  // R＝rules.json、G＝engine.js、of(id)＝{ tier, type }
  function make(R, G, of) {
    var V = Object.assign({ calm: { ask: 12, slip: 6, tome: 2 } }, R.dungeon), D = { W: 26, H: 20, DIR: DIR };
    function rnd(st) { st.seed = (Math.imul(st.seed, 1664525) + 1013904223) >>> 0; return G.rng(st.seed)(); }
    function int(st, a, b) { return a + Math.floor(rnd(st) * (b - a + 1)); }
    function pick(st, l) { return l[Math.floor(rnd(st) * l.length)]; }
    function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
    // o = { seed, foes: 出る子の id, friend: 仲間の属性, hp: HPの割合, mode: 難しさ, coin: 敵1体のコイン(tier)→数, qfew: 小さい子（扉の問題だけ少なめ。敵の数・出方は全員同じ。本人 2026-12-29） }
    D.start = function (o) { var st = { seed: o.seed >>> 0, f: 0, pool: o.foes.slice(), type: o.friend, mode: o.mode, hp: o.hp, coin: 0, got: 0, bag: {}, now: { coin: 0, bag: {}, pot: 0 }, pot: 0, n: 0, qfew: o.qfew ? 1 : 0, over: '' }; D.next(st); return st; };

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
      st.next = V.spawn.first; st.sign = null; st.came = 0; st.calm = 0; st.tome = 0; for (i = 0; i < V.foes; i++) { var r = rooms[(from + 1 + i % 5) % 6], p = spot(r), T = pick(st, bag), c = pool.filter(function (id) { return of(id).tier === T; }), id = pick(st, c.length ? c : pool), hp = V.hits[of(id).tier] || V.hits.m; if (p) st.foes.push({ i: st.n++, id: id, x: p.x, y: p.y, hp: hp, max: hp, on: false }); }
      [['coin'], ['coin'], [rnd(st) < 0.35 ? 'pot' : 'mat'], ['mat']].forEach(function (k, n) { var p = spot(rooms[(from + 1 + (n * 2 + st.f) % 5) % 6]); if (p) st.items.push({ k: k[0], x: p.x, y: p.y, t: pick(st, Object.keys(R.types).filter(function (t) { return !R.typesNew || R.typesNew.list.indexOf(t) < 0; })) }); });
      st.box = 1; chests(st); look(st); return st;
    };
    // 宝箱は通れない物なので、道をふさいでいたら、ふさがない所へ置き直す（置けなければ その箱は無し）
    function chests(st) {
      function open() { var q = [[st.x, st.y]], g = {}, n = 0, all = 0; g[st.x + ',' + st.y] = 1; while (n < q.length) { var c = q[n++]; Object.keys(DIR).forEach(function (k) { var x = c[0] + DIR[k][0], y = c[1] + DIR[k][1], s = x + ',' + y; if (!g[s] && D.go(st, x, y)) { g[s] = 1; q.push([x, y]); } }); } st.map.forEach(function (r, y) { for (var x = 0; x < r.length; x++) if (D.go(st, x, y)) all++; }); return n === all; }
      var l = st.items; st.items = []; l.forEach(function (i) {
        var r = D.roomAt(st, i.x, i.y), n = 0; st.items.push(i);
        while (n++ < 40 && !(D.tile(st, i.x, i.y) === '.' && !D.foeAt(st, i.x, i.y) && !(i.x === st.x && i.y === st.y) && !(i.x === st.door.x && i.y === st.door.y + 1) && !st.items.some(function (o) { return o !== i && o.x === i.x && o.y === i.y; }) && open())) { i.x = int(st, r.x, r.x + r.w - 1); i.y = int(st, r.y, r.y + r.h - 1); }
        if (n > 40) st.items.pop();
      });
    }
    function tiers(f) { return f === 1 ? ['z', 'z', 's', 's'] : f === 2 ? ['z', 's', 's', 'm'] : ['z', 's', 's', 'm', 'm', 'l']; }   // 下の階ほど 大きい子が出る
    function put(st, x, y, c) { var r = st.map[y]; st.map[y] = r.slice(0, x) + c + r.slice(x + 1); }
    D.tile = function (st, x, y) { return (st.map[y] || '')[x] || '#'; };
    D.free = function (st, x, y) { var t = D.tile(st, x, y); return t === '.' || t === '+'; };
    D.boxAt = function (st, x, y) { return st.box && st.items.filter(function (i) { return i.x === x && i.y === y; })[0] || null; };   // 宝箱（st.box の無い古い記録では、上を歩くと拾う物のまま）
    D.go = function (st, x, y) { return D.free(st, x, y) && !D.boxAt(st, x, y); };           // 歩いて入れるマスか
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
        st.d = a.d; p = { x: st.x + d[0], y: st.y + d[1] }; if (!D.go(st, p.x, p.y) || D.foeAt(st, p.x, p.y)) return [];          // 向きを変えるだけなら 敵は動かない
        ev.push({ t: 'move', from: [st.x, st.y], pal: [st.px, st.py] }); st.px = st.x; st.py = st.y; st.x = p.x; st.y = p.y; st.hp = Math.min(1, st.hp + V.step); look(st);
        st.items = st.items.filter(function (i) { if (i.x !== st.x || i.y !== st.y) return true; ev.push({ t: 'get', k: i.k, type: i.t, n: D.take(st, i) }); return false; });
      } else if (a.t === 'hit') {
        p = D.front(st); f = D.foeAt(st, p.x, p.y); if (f && D.asks(st, f)) return [{ t: 'ask', foe: f.i }]; ev.push({ t: 'hit', d: st.d, foe: f && f.i });
        if (f) { var pal = V.friendHit + (R.beats[st.type] === of(f.id).type || G.typeRate(R, st.type, of(f.id).type) > 1 ? V.weak : 0); f.hp -= 1 + pal; f.on = true; ev.push({ t: 'hurt', foe: f.i, left: Math.max(0, f.hp / f.max), good: pal > V.friendHit }); if (f.hp <= 0) { f.hp = 0; ev.push({ t: 'down', foe: f.i, id: f.id, coin: D.pay(st, f), egg: D.tama(st, f) }); } }
      } else if (a.t === 'pot') { st.hp = Math.min(1, st.hp + R.heal.rate); ev.push({ t: 'heal' }); }
      else if (a.t === 'miss') ev.push({ t: 'hit', d: st.d, foe: null }); else ev.push({ t: 'wait' });
      if (st.calm > 0) st.calm--; else foes(st, ev); st.foes = st.foes.filter(function (x) { return x.hp > 0; }); if (a.t !== 'pot' && !(st.calm > 0)) spawn(st, ev); if (st.hp <= 0 && st.kabau) { st.hp = R.kabau.hp; ev.push({ t: 'kabau' }); } else if (st.hp <= 0) { st.hp = 0; st.over = 'lose'; ev.push({ t: 'lose' }); } return ev;
    };
    // ---- 足止めをしない決まり（本人 2026-12-30「何回も敵に進行を阻まれた」）。敵は、解かなくても通れる ----
    // すりぬける：目の前の敵と場所を入れかわって進む。敵は少しの間（calm.slip 回）動かない。何も減らず、何ももらえない
    D.slip = function (st, d) {
      st.d = d; var p = D.front(st), f = D.foeAt(st, p.x, p.y), ev; if (st.over || !f) return []; ev = [{ t: 'move', from: [st.x, st.y], pal: [st.px, st.py] }, { t: 'walk', foe: f.i, from: [f.x, f.y] }];
      f.x = st.x; f.y = st.y; f.on = false; if (st.px === p.x && st.py === p.y) { st.px = st.x; st.py = st.y; } st.x = p.x; st.y = p.y; st.calm = Math.max(st.calm || 0, V.calm.slip); look(st); return ev;
    };
    // 問題で「あとで」を押した：仲間が敵を追いはらう。何も減らず、何ももらえない（扉の数も進まない）
    D.chase = function (st, n) { var f = st.foes.filter(function (x) { return x.i === n; })[0]; if (!f) return []; st.foes = st.foes.filter(function (x) { return x !== f; }); st.calm = V.calm.ask; st.tome = (st.tome || 0) + 1; return [{ t: 'flee', foe: n, id: f.id }]; };
    D.easy = function (st) { return (st.tome || 0) >= V.calm.tome; };       // 「あとで」とまちがいが、この階でたまった：もう後からは出さない
    // ---- 敵と宝箱の問題。扉が開くまでは、敵1体・宝箱1つにつき1問。解いた数は扉の数に入る ----
    D.asks = function (st, f) { return f ? !f.ok && (!st.open || !!f.sp) : !st.open; };   // この敵（f 無しは宝箱）は、問題を出すか。後から出てきた敵（sp）は、扉が開いた後も出す＝解かずにかせぐ道を作らない
    // 敵の問題を解いた。how＝'good' 1回目で合った（1回で倒す）・'fix' 解き直し（ふつうの攻撃1回分。もう問題は出さず、倒したコインは半分）・'miss' 早いまちがい（外れる。次の攻撃でまた1問）・'flee' 早いまちがいが続いた（敵がにげる。もらえる物なし）
    D.strike = function (st, n, how) {
      var f = st.foes.filter(function (x) { return x.i === n; })[0], ev, right = how === 'good'; if (!f) return []; Object.keys(DIR).forEach(function (k) { if (st.x + DIR[k][0] === f.x && st.y + DIR[k][1] === f.y) st.d = k; });   // 問題を解いた敵の方を必ず向く（向きが変わっていても、攻撃が別の敵や空へ行かない）
      if (how === 'flee') { D.asked(st, false); st.foes = st.foes.filter(function (x) { return x !== f; }); return [{ t: 'flee', foe: n, id: f.id }]; }
      if (!right) { D.asked(st, false); if (how !== 'miss') f.ok = f.half = 1; ev = D.act(st, { t: how === 'miss' ? 'miss' : 'hit' }); st.calm = V.calm.ask; return ev; }
      ev = [{ t: 'hit', d: st.d, foe: n }, { t: 'hurt', foe: n, left: 0, good: true }, { t: 'down', foe: n, id: f.id, coin: D.pay(st, f), egg: D.tama(st, f) }]; st.foes = st.foes.filter(function (x) { return x !== f; }); D.asked(st, right); return ev;
    };
    // 向いている先の宝箱を開ける。right＝問題を解いたとき（1回目で合ったか）、扉が開いた後は渡さない
    D.open = function (st, right) { var p = D.front(st), i = D.boxAt(st, p.x, p.y); if (!i) return []; st.items.splice(st.items.indexOf(i), 1); var ev = [{ t: 'get', k: i.k, type: i.t, n: D.take(st, i) }]; if (right != null) D.asked(st, right); else if (st.open) keep(st); return ev; };
    D.coin = function () { return 0; };                                        // 使う側が入れる：D.coin(id) ＝ 1体のコイン
    D.motsu = function (st) {                                                  // 見えている敵のうち、たまごを持っている1体の番号（使う側が D.tamago(st) を入れる）。見えなくなるまで同じ子
      if (!D.tamago || !D.tamago(st)) { delete st.em; return null; } var l = st.foes.filter(function (f) { return D.sees(st, f.x, f.y); }); if (l.some(function (f) { return f.i === st.em; })) return st.em;
      l.sort(function (a, b) { return Math.abs(a.x - st.x) + Math.abs(a.y - st.y) - Math.abs(b.x - st.x) - Math.abs(b.y - st.y); }); if (l[0]) return st.em = l[0].i; delete st.em; return null;
    };
    D.tama = function () { return false; };                                    // 使う側が入れる：D.tama(st, f) ＝ 倒した敵が たまごを落としたか（1体に1回だけ呼ぶ）
    D.pay = function (st, f) { var c = Math.max(1, Math.round(D.coin(f.id) * V.coin * (f.half ? 0.5 : 1))); st.now.coin += c; return c; };
    D.take = function (st, i) { var c; if (i.k === 'coin') { c = Math.max(3, Math.round(D.coin(st.pool[0]) * (V.boxCoin || 1))); st.now.coin += c; return c; } if (i.k === 'pot') { st.now.pot++; return 1; } c = int(st, 1, 2); st.now.bag[i.t] = (st.now.bag[i.t] || 0) + c; return c; };
    // 主人公への道のり（0＝主人公のマス）。敵のいるマスは通れない
    function road2(st) { var g = {}, q = [[st.x, st.y]], n = 0; g[st.x + ',' + st.y] = 0; while (n < q.length) { var c = q[n++], v = g[c[0] + ',' + c[1]]; if (v > 14) break; Object.keys(DIR).forEach(function (k) { var x = c[0] + DIR[k][0], y = c[1] + DIR[k][1], s = x + ',' + y; if (g[s] == null && D.go(st, x, y)) { g[s] = v + 1; q.push([x, y]); } }); } return g; }
    function foes(st, ev) {
      var g = road2(st); st.foes.filter(function (f) { return f.hp > 0; }).sort(function (a, b) { return dist(a, st) - dist(b, st); }).forEach(function (f) {
        if (st.hp <= 0) return; var was = f.on; if (!f.on && D.sees(st, f.x, f.y) && (dist(f, st) <= 3 || rnd(st) < 0.4)) f.on = true; if (!f.on) return; if (!was) return ev.push({ t: 'find', foe: f.i });
        if (dist(f, st) === 1) { var dmg = V.dmg[of(f.id).tier] * V.mode[st.mode] * (0.85 + rnd(st) * 0.3); st.hp -= dmg; ev.push({ t: 'foe', foe: f.i, dmg: dmg, hp: Math.max(0, st.hp), d: [st.x - f.x, st.y - f.y] }); return; }
        var best = null, bv = g[f.x + ',' + f.y]; if (bv == null) return; Object.keys(DIR).forEach(function (k) { var x = f.x + DIR[k][0], y = f.y + DIR[k][1], v = g[x + ',' + y]; if (v != null && v > 0 && v < bv && !D.foeAt(st, x, y) && !(st.items || []).some(function (i) { return i.x === x && i.y === y; })) { bv = v; best = [x, y]; } });
        if (best) { ev.push({ t: 'walk', foe: f.i, from: [f.x, f.y] }); f.x = best[0]; f.y = best[1]; }
      });
    }
    // ---- 後から出てくる敵（rules.json の dungeon.spawn）。先に印（sign）が出て、sign 回動くと そこに現れる。同じ階に max 体まで。目の前（near 歩より近く）には出ない ----
    function spawn(st, ev) {
      var S = V.spawn, F = S, g, l, p, T, c, id, hp, f; if (st.next == null) st.next = S.first;
      if (st.sign && (st.came >= F.total || D.easy(st))) { st.sign = null; return; }   // 印が出た後で、数がいっぱいになった・この階で2回つまずいた：出さない
      if (st.sign) {
        if (--st.sign.t > 0) return; p = st.sign; st.sign = null; st.next = int(st, F.every[0], F.every[1]) * (st.open ? S.open : 1); if (!D.go(st, p.x, p.y) || D.foeAt(st, p.x, p.y) || dist(p, st) < 2 || p.x === st.px && p.y === st.py) { st.next = 3; return; }
        T = pick(st, tiers(st.f)); c = st.pool.filter(function (x) { return of(x).tier === T; }); id = pick(st, c.length ? c : st.pool); hp = V.hits[of(id).tier] || V.hits.m; f = { i: st.n++, id: id, x: p.x, y: p.y, hp: hp, max: hp, on: true, sp: 1 }; st.foes.push(f); st.came = (st.came || 0) + 1; ev.push({ t: 'spawn', foe: f.i, id: id }); return;
      }
      if (--st.next > 0) return; if (st.came >= F.total || D.easy(st)) return; if (st.foes.length >= F.max) { st.next = 4; return; }
      g = road2(st); l = Object.keys(g).filter(function (k) { return g[k] >= S.near && g[k] <= S.far; }).map(function (k) { k = k.split(','); return { x: +k[0], y: +k[1] }; }).filter(function (q) { return D.tile(st, q.x, q.y) === '.' && !D.foeAt(st, q.x, q.y) && dist(q, st.door) > 2 && !st.items.some(function (i) { return dist(q, i) < 2; }) && Object.keys(DIR).filter(function (k) { return D.go(st, q.x + DIR[k][0], q.y + DIR[k][1]); }).length > 1; });   // 扉の前・宝箱のとなり・行き止まりには出さない
      if (!l.length) { st.next = 3; return; } p = pick(st, l); st.sign = { x: p.x, y: p.y, t: S.sign }; ev.push({ t: 'sign', x: p.x, y: p.y });
    }
    // 問題の無い時間が続いた時に、敵が主人公のとなりへ来る（時間を数えるのは使う側）。返すのは { foe, ev }。もう となりに問題を出す敵がいれば、その敵。空いたマスが無ければ null（次の1歩でもう一度）
    D.visit = function (st) {
      if (st.over || st.calm > 0 || D.easy(st)) return null; var ks = [st.d].concat(Object.keys(DIR).filter(function (k) { return k !== st.d; })), at = function (k) { return { x: st.x + DIR[k][0], y: st.y + DIR[k][1] }; }, i, p, f, T, c, id, hp;
      for (i = 0; i < 4; i++) { p = at(ks[i]); f = D.foeAt(st, p.x, p.y); if (f && D.asks(st, f)) { st.d = ks[i]; f.on = true; return { foe: f.i, ev: [] }; } }
      if (st.came >= V.spawn.total) return null;                         // 後から来る敵は、後から出る敵と合わせて total 体まで
      ks = ks.filter(function (k) { var q = at(k); return D.go(st, q.x, q.y) && !D.foeAt(st, q.x, q.y); }); if (!ks.length) return null;
      ks.sort(function (a, b) { var A = at(a), B = at(b); return (A.x === st.px && A.y === st.py ? 1 : 0) - (B.x === st.px && B.y === st.py ? 1 : 0); }); st.d = ks[0]; p = at(ks[0]);   // 仲間のいるマスは後まわし
      T = pick(st, tiers(st.f)); c = st.pool.filter(function (x) { return of(x).tier === T; }); id = pick(st, c.length ? c : st.pool); hp = V.hits[of(id).tier] || V.hits.m; f = { i: st.n++, id: id, x: p.x, y: p.y, hp: hp, max: hp, on: true, sp: 1 }; st.foes.push(f); st.came = (st.came || 0) + 1; return { foe: f.i, ev: [{ t: 'spawn', foe: f.i, id: id }] };
    };
    // ---- 扉の問題。どこで解いてもよい（敵・宝箱の問題も入る）。5問で開き、この階で拾った物が自分の物になる ----
    D.need = function (st) { return Math.max(0, D.keys(st) - st.q); };
    D.keys = function (st) { return st.qfew || st.few ? V.doorFew : V.door; };   // st.few＝?v=136 までに入った、途中のダンジョンの印             // 扉の問題数（小さい子は少なめ）
    D.asked = function (st, right) { st.calm = V.calm.ask; if (!right) st.tome = (st.tome || 0) + 1; st.hp = Math.min(1, st.hp + (right ? V.doorHeal : V.fixed)); if (st.open) return false; st.q++; if (st.q >= D.keys(st)) { st.open = true; put(st, st.door.x, st.door.y, 'O'); keep(st); } return st.open; };
    function keep(st) { st.coin += st.now.coin; st.pot += st.now.pot; Object.keys(st.now.bag).forEach(function (t) { st.bag[t] = (st.bag[t] || 0) + st.now.bag[t]; }); st.now = { coin: 0, bag: {}, pot: 0 }; }
    D.keep = keep;
    D.atDoor = function (st) { var p = D.front(st), t = D.tile(st, p.x, p.y); return t === 'D' || t === 'O' ? t : ''; };
    // 扉の先へ。最後の階なら 'clear'
    D.down = function (st) { if (!st.open) return ''; keep(st); if (st.f >= V.floors) { st.over = 'clear'; return 'clear'; } D.next(st); return 'next'; };
    // 帰る・負けたときに持って帰る物。自分で帰る時は、拾った物を全部（問題を解いてもらった物なので、とちゅうでやめても損をしない。12-30）。負けたらコインは半分で、扉を開ける前の階の物は置いていく
    D.end = function (st) { if (st.open || st.over !== 'lose') keep(st); var c = st.over === 'lose' ? Math.floor(st.coin * V.lose) : st.coin; return { coin: c, bag: st.bag, pot: st.pot, floor: st.f, lost: st.coin - c + st.now.coin }; };
    return D;
  }
  if (typeof module !== 'undefined') module.exports = { make: make }; else root.GameDungeon = { make: make };
})(this);
