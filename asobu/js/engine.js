// ゲームのルールだけを計算する部品（画面・音・保存には触らない）。
// 同じ入力（状態・手・乱数の種）なら必ず同じ結果になる。別の言語へ書き直すときは sim.js の「答え合わせ」で一致を確かめる。
// 数字と名前はすべて rules.json にある。ここには計算のしかただけを書く。
(function (root) {
  'use strict';
  function rng(seed) { var s = seed >>> 0; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function need(R, lv) { return Math.min(R.level.needMax || Infinity, Math.round(R.level.needBase + lv * R.level.needPerLv)); }
  // レベル100から先の のび（rules.json の level.far）。scale＝前からの まっすぐな のびの何倍か（100までは 1）。能力ごとに ちがうので、ダメージ・よけやすさ・MPは この倍率で そろえ直す＝レベルが上がっても 戦いの長さは同じ
  function scale(R, k, lv) {
    var F = R.level.far; if (!F || lv <= F.from || !F.to[k]) return 1; var b = R.stats.hero[k], a = b[0] + (F.from - 1) * b[1];
    return (a + (F.to[k] - a) * Math.pow((lv - F.from) / (R.level.max - F.from), F.pow)) / (b[0] + (lv - 1) * b[1]);
  }
  // 決まった数のMPの技は、100から先は さいだいMPと同じ割合で ふえる（いつも同じ回数だけ使える）
  function mpRate(R, lv) { var F = R.level.far, b = R.stats.hero.mp; return !F || lv <= F.from ? 1 : (b[0] + (lv - 1) * b[1]) * scale(R, 'mp', lv) / (b[0] + (F.from - 1) * b[1]); }
  // 100から先は、1体ずつの ちがい（st と得意）が レベルといっしょに 大きくなる。w＝999での のばし方（1で そのまま）
  function wide(R, v, lv) { var F = R.level.far; return F && lv > F.from ? Math.pow(v, 1 + (F.wide - 1) * (lv - F.from) / (R.level.max - F.from)) : v; }

  // 装備の効き目。買えるレベルが広がる前（i.l0）から持っている子は、その時の数（i.lo）から、レベルといっしょに上がって i.lv で全部出る＝持っているだけで急に強くならない
  function fit(i, k, lv) { var a = i.lo && i.lo[k]; return !a || !(lv < i.lv) ? i[k] || 0 : Math.round(a + (i[k] - a) * Math.max(0, lv - i.l0) / (i.lv - i.l0)); }
  function stats(R, kind, lv, opt) {           // kind: 'hero' | 'friend' | 'enemy'
    opt = opt || {}; var b = R.stats[kind], o = {};
    ['hp', 'atk', 'def', 'spd', 'mag'].forEach(function (k) { o[k] = (b[k][0] + (lv - 1) * b[k][1]) * scale(R, k, lv); });
    if (opt.role) { var up = R.roles[opt.role].up; o[up] *= R.roleBonus; var P = kind === 'friend' && R.roles[opt.role].pal; if (P) Object.keys(P).forEach(function (k) { o[k] *= P[k]; }); }   // pal＝連れて歩くと攻撃がおそい得意（まもり・スピード）への足し分
    if (opt.tier) { var T = R.tiers[opt.tier]; o.hp *= T.hp; o.atk *= T.atk; o.mag *= T.atk; }
    if (opt.stage) { ['hp', 'atk', 'def', 'spd', 'mag'].forEach(function (k) { o[k] *= 1 + (opt.stage - 1) * R.stageBonus; }); }
    if (opt.st) Object.keys(opt.st).forEach(function (k) { o[k] *= wide(R, opt.st[k], lv); });          // モンスター1体ずつの ちがい（rules.monsters の st）
    if (opt.up) Object.keys(opt.up).forEach(function (k) { if (o[k]) o[k] *= opt.up[k]; });   // 主人公：解いた内容の のび（grow.js の sodachi）
    var it = function (k) { return opt[k] && find(R.items, opt[k]) || {}; };   // 知らない番号（新しい版で買った物）は、着けていないのと同じ
    var W = opt.w && find(R.items, opt.w); if (W) { o.atk += fit(W, 'v', lv); ['spd', 'mag'].forEach(function (k) { o[k] += fit(W, k, lv); }); }
    if (opt.a) o.def += fit(it('a'), 'v', lv); if (opt.f) o.spd += fit(it('f'), 'v', lv); var K = fit(it('h'), 'v', lv);
    if (b.mp) o.mp = (b.mp[0] + (lv - 1) * b.mp[1]) * scale(R, 'mp', lv) * (opt.up && opt.up.mp || 1) + (W ? fit(W, 'mp', lv) : 0) + K;
    var cap = R.level.cap; if (cap && kind !== 'enemy') Object.keys(o).forEach(function (k) { o[k] = Math.min(cap, o[k]); });   // 能力の上限。敵は、体格や章の倍率を掛けた後に capFoe で止める
    Object.keys(o).forEach(function (k) { o[k] = Math.round(o[k]); }); o.lv = lv; if (opt.role) o.role = opt.role;
    if (W && W.type) o.wt = W.type; if (W && W.any) o.any = W.any;
    if (it('s').g) o.gd = it('s').g; if (it('o').res) { o.res = it('o').res; o.resR = it('o').rate; }   // たて：守った時の倍／おまもり：その属性の攻撃の倍
    return o;
  }
  // 敵の能力も上限で止める。こえた分は rest に残し、ダメージの計算で もどす＝たおすまでの長さも、受ける痛さも変わらない
  function capFoe(R, e) { var c = R.level.cap; if (c) ['hp', 'atk', 'mag', 'def', 'spd'].forEach(function (k) { if (e[k] > c) { if (k !== 'def' && k !== 'spd') (e.rest = e.rest || {})[k] = e[k] / c; e[k] = c; } }); return e; }
  function rest(s, k) { return s.rest && s.rest[k] || 1; }
  function typeRate(R, a, d) { if (!a || !d) return 1; return R.beats[a] === d ? R.typeUp : R.beats[d] === a ? R.typeDown : 1; }
  // 技と相手の相性。道場の技（dojo）は、不利でも へらさない
  function moveRate(R, m, d) { var r = typeRate(R, m.type, d); return m.dojo ? Math.max(1, r) : r; }
  function damage(R, st, move, dst, dstType) {
    // defKPerLv：レベルが上がっても まもりだけで ほとんど効かなくならないようにする。magDef：まほうは まもりを 少し通りぬける（どちらも rules に無ければ前と同じ計算）
    var K = (R.defK + (R.defKPerLv || 0) * ((st.lv || 1) - 1)) * scale(R, 'def', dst.lv || 1), def = dst.def * (move.stat === 'mag' && R.magDef ? R.magDef : 1), p = st[move.stat || 'atk'] * move.pow / 10 * K / (K + def) * scale(R, 'hp', dst.lv || 1) / scale(R, move.stat || 'atk', st.lv || 1) * rest(st, move.stat || 'atk') / rest(dst, 'hp');
    return Math.max(1, Math.round(p * moveRate(R, move, dstType)));
  }
  // 技のMP。mp＝決まった数、mpr＝さいだいMPの何割か（回復など、いつのレベルでも使える回数が同じになる技）
  function mpCost(s, m, R) { return m.mpr ? Math.max(1, Math.round((s.mp || 0) * m.mpr)) : Math.round((m.mp || 0) * (R ? mpRate(R, s.lv || 1) : 1)); }
  // 武器の属性：属性のない剣の技とふつうの攻撃だけに付く。相手が苦手なら weaponUp 倍、とくいでも へらさない
  function weaponRate(R, st, m, foeType) { if (m.type && !m.dojo || m.kind === 'magic') return 1; var w = (st.wt && R.beats[st.wt] === foeType ? R.weaponUp : 1) * (st.any || 1); return m.dojo && m.type ? Math.max(1, w / moveRate(R, m, foeType)) : w; }   // 道場の技は、技の相性と武器の属性の 高い方だけ（重ねない）
  function dodgeRate(R, me, foe) { return Math.min(R.dodge.max, Math.max(R.dodge.min, R.dodge.base + (me.spd - foe.spd) / scale(R, 'spd', me.lv || 1) * R.dodge.perSpd)); }

  // unit: {name,type,s(能力),hp}
  function newBattle(R, hero, friend, enemy, bonus) {
    // もう一度いどむとき：負けた回数 bonus だけ、敵のHPが減る（詰まらないように）
    enemy.hp = Math.round(enemy.hp * (1 - Math.min(R.retry.maxDown, R.retry.hpDown * (bonus || 0))));
    [hero, friend].forEach(function (u) { if (u.mp == null) u.mp = u.s.mp || 0; });
    return { hero: hero, friend: friend, enemy: enemy, turn: 0, next: 'normal', charged: false, over: null, log: [] };
  }
  // 敵のつぎの行動：normal＝ふつうの攻撃、charge＝力をためる（つぎが big＝大技）、sup＝助ける技（1戦1回まで。こちらは攻撃を受けない＝漢字も出さない）
  function foeIntent(R, B, rand) {
    if (B.next === 'charge') return 'big'; if (B.turn < 1) return 'normal'; var x = rand(), S = R.foe.sup;
    if (x < R.foe.chargeRate) return 'charge';
    if (S && !B.enemy.boss && !B.lamp && !B.supDone && B.turn >= S.from && x < R.foe.chargeRate + S.rate) return 'sup'; return 'normal';
  }
  // 敵が使う技（画面に出す名前）。kind＝'normal'|'big'|'sup'。その敵の属性の技から、レベルで使えるものを えらぶ。ダメージは foe.pow・bigPow のままなので 強さは変わらない
  function foeMove(R, B, kind) {
    var t = B.enemy.type, l = R.moves.filter(function (m) { return m.who === t && m.lv <= B.enemy.s.lv && (kind === 'sup' ? !m.pow && (m.heal || m.shield || m.up) : m.pow); });
    if (kind === 'sup') return l[B.turn % l.length] || null; l.sort(function (a, b) { return a.pow - b.pow; });
    var h = Math.max(1, Math.ceil(l.length / 2)); return kind === 'big' ? l[l.length - 1] : l[B.turn % h];
  }

  // 1ターン。技を選ぶ → 問題を1問 → step。act = {
  //   hero: 技のid|'fuse', friend: 技のid, miss: true＝問題を1回で正解できなかった（2人とも外れる。MPは へらない。合体の手番も へらない）,
  //   weak: ヒントを見た・やさしくした・空欄つきの2回目で合ったときの、攻撃と回復の倍率（無ければ1。数字は rules.json の think.hit、決めるのは core.js の C.hitOf）,
  //   guard: 'a'|'b'|'c'|'d'＝漢字で受けた（きれい・書けた・雑・ちがう）、または 'dodge'＝よける（just: タイミングが合ったか） }。guard が無ければ そのまま受ける
  // ボスのランプ：1つ つくごとに ボスの攻撃が弱まり、ぜんぶ つくと こちらの攻撃が よく効く（数字は rules.json の boss.weak。無ければ前と同じ）
  function lampHit(R, B) { var w = B.lamp && R.boss && R.boss.weak; return w && B.lamp.ok >= B.lamp.need ? w.hit : 1; }
  function lampGuard(R, B) { var w = B.lamp && R.boss && R.boss.weak; return w ? 1 - w.perLamp * B.lamp.ok : 1; }
  // 合体（rules.json の fuse）。fuseStart(R,B,仲間のid)＝合体する。仲間が たおれていたら できない。合体は1つの戦いで1回
  // B.fuse = { id, kind:'yoroi'|'kigurumi', left:のこりの手番, move:合体の ひっさつわざ, used }。ひっさつわざは act.hero に 'fuse' を入れる（合体中に1回だけ、MPはいらない）
  function fuseCan(R, B, id) { return !!(R.fuse && find(R.fuse.list, id)) && !B.fused && !B.over && B.hero.hp > 0 && B.friend.hp > 0; }
  function fuseStart(R, B, id) {
    if (!fuseCan(R, B, id)) return false; var f = find(R.fuse.list, id), top = 0, m = {};
    R.moves.forEach(function (x) { if (x.who === 'hero' && x.pow && (x.lv || 1) <= B.hero.s.lv) top = Math.max(top, x.pow); });   // 強さは、その レベルで使える いちばん強い技 × rate
    Object.keys(f.move).forEach(function (k) { m[k] = f.move[k]; }); m.id = 'fuse'; m.type = f.type; m.pow = Math.round(top * f.move.rate);
    B.fuse = { id: id, kind: f.kind, left: R.fuse.turns, move: m, used: false }; B.fused = true; return true;
  }
  function fuseRate(R, B, key) { return B.fuse && R.fuse.kinds[B.fuse.kind][key] || 1; }
  // 回復する相手。to:'one'＝体力の割合が低いほう1人、'self'＝自分だけ、無し＝2人とも。倒れた人は回復しない
  function healTo(B, u, m) {
    var l = [B.hero, B.friend].filter(function (x) { return x.hp > 0; }); if (m.to === 'self') return [u];
    return m.to === 'one' ? l.sort(function (a, b) { return a.hp / a.s.hp - b.hp / b.s.hp; }).slice(0, 1) : l;
  }
  function mpAdd(u, n) { u.mp = Math.max(0, Math.min(u.s.mp || 0, u.mp + n)); }
  function canUse(R, u, id) { var m = find(R.moves, id); return !!m && mpCost(u.s, m, R) <= u.mp; }
  function guardRate(R, act) { return act.guard === 'dodge' ? (act.just ? R.guard.dodge : 1) : act.guard && R.guard[act.guard] != null ? R.guard[act.guard] : 1; }
  // 漢字が書けたとき、運がよいと かんぺきガード（ダメージ0）。きれいなほど出やすい（rules.json の guard.lucky。word＝言葉を書いたときの倍）
  function lucky(R, act, rand) { var p = (R.guard.lucky || {})[act.guard]; return p && rand() < p * (act.word ? R.guard.lucky.word || 1 : 1) ? 0 : 1; }
  // 攻撃が d 当たった後の、敵の残りHP（hp＝いまの残り）。画面のHPのバー（ui.js）も、かならずこれを使う
  //   ボス：ランプが足りない間は、あと1で止まる。中ボス：わざの遊びが2回すむまで、少し残って止まる
  function foeLeft(R, B, hp, d) { if (B.mid && B.mid.kabe) return hp; /* まもりのカベ：割れるまで、何をしてもへらない */ return Math.max(B.lamp && B.lamp.ok < B.lamp.need ? 1 : B.mid && B.mid.g < 2 ? Math.min(hp, Math.round(B.enemy.s.hp * R.chu.hold)) : 0, hp - d); }
  function step(R, B, act, rand) {
    var ev = [], foe = B.enemy;
    if (B.fuse && (B.fuse.left <= 0 || B.friend.hp <= 0)) B.fuse = null; if (B.fuse && !act.miss) B.fuse.left--;
    function hit(d) { foe.hp = foeLeft(R, B, foe.hp, d); }
    function tamer(R, B, act) { var m = find(R.moves, canUse(R, B.hero, act.hero) ? act.hero : 'tap'); return !!(m && m.pow); }   // ためた力は、主人公の攻撃に。主人公が攻撃しない時は、仲間の攻撃に
    function use(u, id, who) {
      if (u.hp <= 0) return;
      if (act.miss) { ev.push([who, 'miss', id]); return; }
      if (id === 'fuse' && who === 'hero' && B.fuse && !B.fuse.used) {
        var f = B.fuse.move, n = f.hits || 1, sum = 0; B.fuse.used = true;
        for (var i = 0; i < n; i++) sum += Math.max(1, Math.round(damage(R, u.s, { pow: f.pow, stat: f.stat, type: typeRate(R, f.type, foe.type) < 1 ? null : f.type }, foe.s, foe.type) / n));   // 属性は、不利でも へらさない
        sum = Math.max(1, Math.round(sum * (act.weak || 1) * lampHit(R, B))); hit(sum);
        if (f.shield) B.shield = { rate: f.shield, left: f.turns }; if (f.slow) { if (foe.boss) B.slow = f.slow; else B.skip = Math.max(B.skip || 0, 1); }
        ev.push([who, 'fuse', sum, n]); return;
      }
      var W = B.mid && B.mid.kabe, wm = W && who === 'hero' && find(R.moves, id); wm = wm && wm.dojo === W;   // W＝まもりのカベ（割れる技の番号）。割れる技は、カベがある間 MPを使わない（MP不足で割れない事が無いように）
      if (!wm && !canUse(R, u, id)) id = 'tap'; var m = find(R.moves, id);
      if (wm) { delete B.mid.kabe; B.mid.ware = W; B.qs = 0; W = 0; ev.push([who, id, 'ware']); }
      if (m.skip && foe.boss) { ev.push([who, id, 'nosleep']); return; }                                                 // ボスには きかない。MPも へらない
      if (!act.ren && !wm) mpAdd(u, -mpCost(u.s, m, R));   /* 連携わざは MPを使わない */
      if (m.revive) { var dn = [B.hero, B.friend].filter(function (x) { return x.hp <= 0; })[0]; if (dn) dn.hp = Math.round(dn.s.hp * m.revive); else u.hp = Math.min(u.s.hp, u.hp + Math.round(u.s.hp * m.revive)); ev.push([who, id, 'revive']); return; }
      if (m.shield) { B.shield = { rate: m.shield, left: m.turns }; if (m.cover) B.shield.cover = who; if (m.back) B.shield.back = m.back; ev.push([who, id, 'shield']); return; }              // 相手の攻撃が left 回ぶん 弱くなる。cover＝その間、攻撃は全部この技を使った側が受ける。back＝漢字で防いだ分の何割かを、相手に返す
      if (m.up) { B.up = m.up; ev.push([who, id, 'up']); return; }                                                       // 次の攻撃1回が 強くなる
      if (m.skip) { B.skip = m.skip; ev.push([who, id, 'skip']); return; }                                                // 相手の番を とばす
      if (m.heal) { var to = healTo(B, u, m).map(function (x) { var n = Math.min(x.s.hp - x.hp, Math.round(x.s.hp * m.heal * (act.weak || 1))); x.hp += n; return [x === B.hero ? 'hero' : 'friend', n]; }); ev.push([who, id, 'heal', to]); return; }
      var d = damage(R, u.s, m, foe.s, foe.type) * weaponRate(R, u.s, m, foe.type) * (B.foeShield || 1); var ren = act.ren || 0, tm = !ren && B.tame && !act.weak && (who === 'hero' || B.hero.hp <= 0 || !tamer(R, B, act)) ? B.tame : 0; if (tm) B.tame = 0; if (ren) d *= Math.max(ren, B.gk || 1); else if (tm > (B.up || 0)) d *= Math.max(tm, B.gk || 1);   /* ren＝連携わざ。ためた力や「次の攻撃が強くなる」は使わずに残す */  else if (B.up) { d *= B.up; B.up = 0; } else if (B.gk) d *= B.gk;   // gk＝早く寝た日。「次の攻撃が強くなる」がある時は、そちら（大きい方）だけ
     
      d = Math.max(1, Math.round(d * (act.weak || 1) * lampHit(R, B) * (who === 'hero' ? fuseRate(R, B, 'hit') : 1))); if (W) { ev.push([who, m.id, 0, 'kabe']); return; } hit(d); ev.push(tm ? [who, m.id, d, 'tame'] : [who, m.id, d]);
    }
    if (!(act.todome && B.friend.hp > 0)) use(B.hero, act.hero, 'hero'); if (foe.hp > 0) use(B.friend, act.friend, 'friend');
    if (foe.hp <= 0) { B.over = 'win'; B.log.push(ev); return B; }
    if (B.hero.hp <= 0 && B.friend.hp <= 0) { B.over = 'lose'; B.turn++; B.log.push(ev); return B; }   // 2人とも倒れたままの記録から始まった時
    if (B.skip) { B.skip--; ev.push(['enemy', 'sleep']); if (B.hero.hp <= 0 && B.friend.hp <= 0) B.over = 'lose'; B.turn++; B.log.push(ev); return B; }
    if (!act.miss) B.foeShield = 0;                                                        // 敵の守りは、こちらの攻撃が当たる1回ぶん
    if (B.next === 'charge') ev.push(['enemy', 'charge']);
    else if (B.next === 'sup') {
      var sm = foeMove(R, B, 'sup'), S = R.foe.sup; B.supDone = true;
      if (!sm) ev.push(['enemy', 'charge']); else if (sm.heal) { var hp = Math.min(foe.s.hp - foe.hp, Math.round(foe.s.hp * S.heal)); foe.hp += hp; ev.push(['enemy', 'sup', sm.id, hp]); }
      else { if (sm.shield) B.foeShield = S.shield; else B.foeUp = S.up; ev.push(['enemy', 'sup', sm.id]); }
    }
    else {
      var big = B.next === 'big', alive = [B.hero, B.friend].filter(function (x) { return x.hp > 0; }), rate = guardRate(R, act) * lucky(R, act, rand), name = foeMove(R, B, B.next);
      var targets = big ? alive : [alive[Math.floor(rand() * alive.length)]];
      var cv = B.shield && B.shield.cover && B[B.shield.cover]; if (cv && cv.hp > 0) targets = [cv];
      targets.forEach(function (t) {
        var d = damage(R, foe.s, { pow: big ? R.foe.bigPow : R.foe.pow, type: foe.type, stat: big && foe.s.role === 'mag' ? 'mag' : 'atk' }, t.s, t.type);   // まほうが得意な敵の大技は、まほうの強さで計算
        d = Math.max(1, Math.round(d * lampGuard(R, B) * fuseRate(R, B, 'guard') * (B.slow || 1) * (B.foeUp || 1) * (t.s.gd && act.guard && act.guard < 'd' ? t.s.gd : 1) * (t.s.res && t.s.res === foe.type ? t.s.resR : 1)));
        var bk = B.shield && B.shield.back ? (B.mid && B.mid.kabe ? 0 : Math.min(foe.hp - 1, Math.round(d * (1 - rate) * B.shield.back))) : 0;       // 上手に防ぐほど多く返す。返すだけでは たおれない（1で止まる）
        if (B.shield) d = Math.max(1, Math.round(d * B.shield.rate));
        d = rate ? Math.max(1, Math.round(d * rate)) : 0;
        t.hp = Math.max(0, t.hp - d); ev.push(['enemy', big ? 'big' : 'normal', d, t === B.hero ? 'hero' : 'friend', name && name.id].concat(bk > 0 ? bk : [])); if (bk > 0) foe.hp -= bk;   // 4つ目＝だれに当たったか、5つ目＝技のid、6つ目＝はね返したダメージ（画面用。計算には使わない）
      });
      if (act.guard === 'a') [B.hero, B.friend].forEach(function (u) { if (u.hp > 0) mpAdd(u, Math.round((u.s.mp || 0) * R.guard.mpBack)); });   // きれいに書けたら MPが もどる
    }
    if (B.next === 'normal' || B.next === 'big') { B.slow = 0; B.foeUp = 0; }
    if (B.shield && (B.next === 'normal' || B.next === 'big') && --B.shield.left <= 0) B.shield = null;
    // B.kabau＝倒れない戦い（あそぶページの本番）：どちらかのHPが0になったら、仲間がかばって2人とも回復し、同じ戦いが続く。敵のHPとランプは、そのまま
    if (B.kabau && !B.over && (B.hero.hp <= 0 || B.friend.hp <= 0)) { var up = [B.hero, B.friend].map(function (u) { var to = Math.max(u.hp, Math.round(u.s.hp * R.kabau.hp)), n = to - u.hp; u.hp = to; return n; }); B.saved = (B.saved || 0) + 1; ev.push(['friend', 'kabau', up]); }
    if (B.hero.hp <= 0 && B.friend.hp <= 0) B.over = 'lose';
    B.turn++; if (!B.over && B.lamp && B.lamp.ok < B.lamp.need && B.lamp.ok + Math.max(0, B.lamp.max - B.lamp.asked) < B.lamp.need) { if (B.kabau) { B.lamp.asked = B.lamp.ok; ev.push(['friend', 'lamp']); } else B.over = 'lose'; }   // ボス：のこりを全部合っても ランプが そろわなくなったら、そこで おわり（すぐ特訓へ）。そろっていれば、たおすまで つづく
    B.next = foeIntent(R, B, rand); B.log.push(ev); return B;
  }
  function gainExp(R, u, n) { u.exp = (u.exp || 0) + n; while (u.lv < R.level.max && u.exp >= need(R, u.lv)) { u.exp -= need(R, u.lv); u.lv++; } return u; }
  function canBuild(R, bag, mon, beaten) { var T = R.tiers[mon.tier]; return !!beaten[mon.id] && (bag[mon.type] || 0) >= T.home; }
  var api = { foeLeft: foeLeft, rng: rng, fit: fit, find: find, need: need, scale: scale, capFoe: capFoe, stats: stats, typeRate: typeRate, moveRate: moveRate, damage: damage, mpCost: mpCost, canUse: canUse, healTo: healTo, weaponRate: weaponRate, foeMove: foeMove, mpAdd: mpAdd, dodgeRate: dodgeRate, newBattle: newBattle, step: step, fuseCan: fuseCan, fuseStart: fuseStart, gainExp: gainExp, canBuild: canBuild };
  if (typeof module !== 'undefined') module.exports = api; else root.GameRules = api;
})(this);
