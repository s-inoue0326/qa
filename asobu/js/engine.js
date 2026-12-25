// ゲームのルールだけを計算する部品（画面・音・保存には触らない）。
// 同じ入力（状態・手・乱数の種）なら必ず同じ結果になる。別の言語へ書き直すときは sim.js の「答え合わせ」で一致を確かめる。
// 数字と名前はすべて rules.json にある。ここには計算のしかただけを書く。
(function (root) {
  'use strict';
  function rng(seed) { var s = seed >>> 0; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function need(R, lv) { return Math.round(R.level.needBase + lv * R.level.needPerLv); }

  function stats(R, kind, lv, opt) {           // kind: 'hero' | 'friend' | 'enemy'
    opt = opt || {}; var b = R.stats[kind], o = {};
    ['hp', 'atk', 'def', 'spd', 'mag'].forEach(function (k) { o[k] = b[k][0] + (lv - 1) * b[k][1]; });
    if (opt.role) { var up = R.roles[opt.role].up; o[up] *= R.roleBonus; }
    if (opt.tier) { var T = R.tiers[opt.tier]; o.hp *= T.hp; o.atk *= T.atk; o.mag *= T.atk; }
    if (opt.stage) { ['hp', 'atk', 'def', 'spd', 'mag'].forEach(function (k) { o[k] *= 1 + (opt.stage - 1) * R.stageBonus; }); }
    if (opt.w) o.atk += find(R.items, opt.w).v;
    if (opt.a) o.def += find(R.items, opt.a).v;
    Object.keys(o).forEach(function (k) { o[k] = Math.round(o[k]); }); o.lv = lv;
    return o;
  }
  function typeRate(R, a, d) { if (!a || !d) return 1; return R.beats[a] === d ? R.typeUp : R.beats[d] === a ? R.typeDown : 1; }
  function damage(R, st, move, dst, dstType) {
    // defKPerLv：レベルが上がっても まもりだけで ほとんど効かなくならないようにする。magDef：まほうは まもりを 少し通りぬける（どちらも rules に無ければ前と同じ計算）
    var K = R.defK + (R.defKPerLv || 0) * ((st.lv || 1) - 1), def = dst.def * (move.stat === 'mag' && R.magDef ? R.magDef : 1), p = st[move.stat || 'atk'] * move.pow / 10 * K / (K + def);
    return Math.max(1, Math.round(p * typeRate(R, move.type, dstType)));
  }
  function dodgeRate(R, me, foe) { return Math.min(R.dodge.max, Math.max(R.dodge.min, R.dodge.base + (me.spd - foe.spd) * R.dodge.perSpd)); }

  // unit: {name,type,s(能力),hp}
  function newBattle(R, hero, friend, enemy, bonus) {
    // もう一度いどむとき：負けた回数 bonus だけ、最初のキラが増え、敵のHPが減る（詰まらないように）
    enemy.hp = Math.round(enemy.hp * (1 - Math.min(R.retry.maxDown, R.retry.hpDown * (bonus || 0))));
    return { hero: hero, friend: friend, enemy: enemy, kira: Math.min(R.kira.max, R.kira.start + (bonus || 0)), turn: 0, next: 'normal', charged: false, over: null, log: [] };
  }
  function foeIntent(R, B, rand) { if (B.next === 'charge') return 'big'; return B.turn >= 1 && rand() < R.foe.chargeRate ? 'charge' : 'normal'; }

  // 1ターン。act = {hero:moveId|'guard'|'dodge', friend:moveId, just:true|false（よけるのタイミングが合ったか）, def:'guard'|'dodge'（攻めたあとに、相手の攻撃を うけるか よけるか。このときの よける は、タイミングだけで決まる）}
  // ボスのランプ：1つ つくごとに ボスの攻撃が弱まり、ぜんぶ つくと こちらの攻撃が よく効く（数字は rules.json の boss.weak。無ければ前と同じ）
  function lampHit(R, B) { var w = B.lamp && R.boss && R.boss.weak; return w && B.lamp.ok >= B.lamp.need ? w.hit : 1; }
  function lampGuard(R, B) { var w = B.lamp && R.boss && R.boss.weak; return w ? 1 - w.perLamp * B.lamp.ok : 1; }
  // 合体（rules.json の fuse）。fuseStart(R,B,仲間のid)＝合体する。仲間が たおれていたら できない。合体は1つの戦いで1回
  // B.fuse = { id, kind:'yoroi'|'kigurumi', left:のこりの手番, move:合体の ひっさつわざ, used }。ひっさつわざは act.hero に 'fuse' を入れる（合体中に1回だけ、キラはいらない）
  function fuseCan(R, B, id) { return !!(R.fuse && find(R.fuse.list, id)) && !B.fused && !B.over && B.hero.hp > 0 && B.friend.hp > 0; }
  function fuseStart(R, B, id) {
    if (!fuseCan(R, B, id)) return false; var f = find(R.fuse.list, id), top = 0, m = {};
    R.moves.forEach(function (x) { if (x.who === 'hero' && x.pow && (x.lv || 1) <= B.hero.s.lv) top = Math.max(top, x.pow); });   // 強さは、その レベルで使える いちばん強い技 × rate
    Object.keys(f.move).forEach(function (k) { m[k] = f.move[k]; }); m.id = 'fuse'; m.type = f.type; m.pow = Math.round(top * f.move.rate);
    B.fuse = { id: id, kind: f.kind, left: R.fuse.turns, move: m, used: false }; B.fused = true; return true;
  }
  function fuseRate(R, B, key) { return B.fuse && R.fuse.kinds[B.fuse.kind][key] || 1; }
  function step(R, B, act, rand) {
    var ev = [], foe = B.enemy, stance = null;
    if (B.fuse && (B.fuse.left <= 0 || B.friend.hp <= 0)) B.fuse = null; if (B.fuse) B.fuse.left--;
    function use(u, id, who) {
      if (u.hp <= 0) return;
      if (id === 'guard' || id === 'dodge') { stance = id; if (id === 'guard') B.kira = Math.min(R.kira.max, B.kira + 1); ev.push([who, id]); return; }
      if (id === 'fuse' && who === 'hero' && B.fuse && !B.fuse.used) {
        var f = B.fuse.move, n = f.hits || 1, sum = 0; B.fuse.used = true;
        for (var i = 0; i < n; i++) sum += Math.max(1, Math.round(damage(R, u.s, { pow: f.pow, stat: f.stat, type: typeRate(R, f.type, foe.type) < 1 ? null : f.type }, foe.s, foe.type) / n));   // 属性は、不利でも へらさない
        sum = Math.round(sum * lampHit(R, B)); foe.hp = Math.max(B.lamp && B.lamp.ok < B.lamp.need ? 1 : 0, foe.hp - sum);
        if (f.shield) B.shield = { rate: f.shield, left: f.turns }; if (f.slow) { if (foe.boss) B.slow = f.slow; else B.skip = Math.max(B.skip || 0, 1); }
        ev.push([who, 'fuse', sum, n]); return;
      }
      var m = find(R.moves, id); if (!m || (m.cost || 0) > B.kira) m = find(R.moves, 'tap');
      B.kira = Math.min(R.kira.max, B.kira - (m.cost || 0) + (m.gain || 0));
      if (m.revive) { var dn = [B.hero, B.friend].filter(function (x) { return x.hp <= 0; })[0]; if (dn) dn.hp = Math.round(dn.s.hp * m.revive); else u.hp = Math.min(u.s.hp, u.hp + Math.round(u.s.hp * m.revive)); ev.push([who, id, 'revive']); return; }
      if (m.shield) { B.shield = { rate: m.shield, left: m.turns }; ev.push([who, id, 'shield']); return; }              // 相手の攻撃が left 回ぶん 弱くなる
      if (m.up) { B.up = m.up; ev.push([who, id, 'up']); return; }                                                       // 次の攻撃1回が 強くなる
      if (m.skip) { if (foe.boss) B.kira = Math.min(R.kira.max, B.kira + 1); else B.skip = m.skip; ev.push([who, id, foe.boss ? 'nosleep' : 'skip']); return; }   // 相手の番を とばす（ボスには きかない。かわりに キラが1つ もどる）
      if (m.heal) { [B.hero, B.friend].forEach(function (x) { if (x.hp > 0) x.hp = Math.min(x.s.hp, x.hp + Math.round(x.s.hp * m.heal)); }); ev.push([who, id, 'heal']); return; }
      var d = damage(R, u.s, m, foe.s, foe.type); if (B.up) { d = Math.round(d * B.up); B.up = 0; } d = Math.round(d * lampHit(R, B) * (who === 'hero' ? fuseRate(R, B, 'hit') : 1));
      foe.hp = Math.max(B.lamp && B.lamp.ok < B.lamp.need ? 1 : 0, foe.hp - d); ev.push([who, m.id, d]);   // ボス：ランプが足りない間は、あと1で とまる
    }
    use(B.hero, act.hero, 'hero'); if (foe.hp > 0) use(B.friend, act.friend, 'friend');
    if (foe.hp <= 0) { B.over = 'win'; B.log.push(ev); return B; }
    if (B.skip) { B.skip--; ev.push(['enemy', 'sleep']); if (B.hero.hp <= 0 && B.friend.hp <= 0) B.over = 'lose'; B.turn++; B.log.push(ev); return B; }
    if (B.next === 'charge') ev.push(['enemy', 'charge']);
    else {
      var big = B.next === 'big', alive = [B.hero, B.friend].filter(function (x) { return x.hp > 0; });
      if (act.def) stance = act.def;
      var targets = big ? alive : [alive[Math.floor(rand() * alive.length)]];
      targets.forEach(function (t) {
        var d = damage(R, foe.s, { pow: big ? R.foe.bigPow : R.foe.pow, type: foe.type }, t.s, t.type);
        d = Math.max(1, Math.round(d * lampGuard(R, B) * fuseRate(R, B, 'guard') * (B.slow || 1)));
        if (B.shield) d = Math.max(1, Math.round(d * B.shield.rate));
        if (stance === 'guard') d = Math.max(1, Math.round(d * R.guard));
        if (stance === 'dodge' && (act.just || (!act.def && rand() < dodgeRate(R, t.s, foe.s)))) { d = 0; B.kira = Math.min(R.kira.max, B.kira + 1); }
        t.hp = Math.max(0, t.hp - d); ev.push(['enemy', big ? 'big' : 'normal', d, t === B.hero ? 'hero' : 'friend']);   // 4つ目＝だれに当たったか（画面用。計算には使わない）
      });
    }
    if (B.next !== 'charge') B.slow = 0;
    if (B.shield && B.next !== 'charge' && --B.shield.left <= 0) B.shield = null;
    if (B.hero.hp <= 0 && B.friend.hp <= 0) B.over = 'lose';
    B.turn++; if (!B.over && B.lamp && B.lamp.asked >= B.lamp.max && B.lamp.ok < B.lamp.need) B.over = 'lose';   // ボス：max問で ランプが そろわなければ 負け（そろっていれば、たおすまで つづく）
    B.next = foeIntent(R, B, rand); B.log.push(ev); return B;
  }
  function gainExp(R, u, n) { u.exp = (u.exp || 0) + n; while (u.lv < R.level.max && u.exp >= need(R, u.lv)) { u.exp -= need(R, u.lv); u.lv++; } return u; }
  function canBuild(R, bag, mon, beaten) { var T = R.tiers[mon.tier]; return !!beaten[mon.id] && (bag[mon.type] || 0) >= T.home; }
  var api = { rng: rng, find: find, need: need, stats: stats, typeRate: typeRate, damage: damage, dodgeRate: dodgeRate, newBattle: newBattle, step: step, fuseCan: fuseCan, fuseStart: fuseStart, gainExp: gainExp, canBuild: canBuild };
  if (typeof module !== 'undefined') module.exports = api; else root.GameRules = api;
})(this);
