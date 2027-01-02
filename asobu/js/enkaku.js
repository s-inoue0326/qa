// 遠隔（2026-12-27、本人依頼「外からいじれるようにしてください」）。親の画面（/qa/enkaku/）や Claude が送った変更を、この端末が自動で受け取り、戦いの合間に入れる。
// ・つないだ端末（../hikae/ と同じ鍵）だけ。受け口は、中継の 遠隔.gs の enGet。
// ・変えられるのは KEYS に書いた項目だけ。値も、決めた物しか通さない（check）。プログラムや文は受け取らない。
// ・変える前の値を s.en.log に残し、親の画面から戻せる（undo）。念のため、変える前の記録の丸ごとの写しも別の入れ物（kids_save_en）に5つまで残す。記録を消す項目は作らない。
// ・名前（主人公・仲間に付けた名前）は送らない。記録の番号・レベル・設定だけ。
(function (root) {
  'use strict';
  var FIRST = ['p1', 'p2', 'p3', 'p4'], OPT = ['bgm', 'sound', 'low', 'yomi', 'ruby', 'still', 'slow', 'wait', 'free', 'auto', 'calm', 'noauto', 'nokami', 'noshi', 'nome', 'nojiji'], OSOPT = ['mode', 'len', 'noauto', 'slow', 'wait', 'free', 'still', 'low', 'calm', 'yomi', 'auto'], KEEP = 12, COPY = 5, COIN = 9999;
  var HG = ['grade', 'from', 'base', 'adv', 'now', 'bad', 'run', 'pass', 'up'];   // 学年を替えた時に変わる、主人公の欄
  var Plan = typeof module !== 'undefined' ? require('./keikaku.js') : root.Keikaku;
  function one(l) { return function (v) { return l.indexOf(v) >= 0; }; }
  function flag(v) { return v === true || v === false; }
  var KEYS = {
    first: one(FIRST), friend: function (v) { return typeof v === 'string' && /^[a-z]\d{1,3}$/.test(v); }, os: one(['g1', 'g2', 'g3', 'g4', 'y5', 'y3']), calmset: flag, ans: one(['pick', 'step', 'self']), rq: one(['many', 'norm', 'few']), mode: one(['easy', 'normal', 'hard']),
    nm: function (v) { return typeof v === 'string' && /^[^\s<>&"'][^<>&"'\n]{0,11}$/.test(v); }, oya: flag,   // 記録の名前を変える・大人の記録にして子どもの画面に出さない。遊んでいない記録にも、すぐ入る（side）
    plan: function (v) { return !!Plan.parse(v); },   // 5・6さい の毎日の問題（keikaku.js）
    ne: function (v) { return typeof v === 'string' && /^\d{4}-\d\d-\d\d[ynu]$/.test(v); },   // 早く寝たという答えへの、おうちの人の返事（日＋y 合っている・n ちがう・u 分からない）
    austop: function (v) { return v === true; },   // 地図のオートを止める。その場で1回だけ効く（記録には残らない）
    coin: function (v) { return Number.isInteger(v) && v !== 0 && Math.abs(v) <= COIN; }, undo: function (v) { return /^[0-9a-z]{6,20}$/.test(v); }
  };
  OPT.forEach(function (k) { KEYS['o_' + k] = flag; });
  // 形が正しければ true。知らない項目が1つでもあれば、全部入れない
  function check(c) { var k = c && typeof c === 'object' && !Array.isArray(c) ? Object.keys(c) : []; return k.length > 0 && k.length <= 20 && k.every(function (x) { return Object.prototype.hasOwnProperty.call(KEYS, x) && KEYS[x](c[x]); }) && (!('undo' in c) || k.length === 1) && !('calmset' in c && !('os' in c)); }
  function copy(v) { return v === undefined ? null : JSON.parse(JSON.stringify(v)); }
  function put(o, k, v) { if (v === null || v === undefined) delete o[k]; else o[k] = v; }
  function has(s, id) { return s.en && s.en.log ? s.en.log.filter(function (x) { return x.id === id; })[0] || null : null; }
  function once(c) { return c.austop && Object.keys(c).length === 1; }   // 戻す物が無い依頼
  // たまごを1つ とどける（本人 12-30）＝{ friend: 't1' }。中継が通す形（英字1つと数字）を使うので、中継は変えずに送れる。t で始まる子は作らない。1日の数・敵が落とした数には入れない。もどせない
  // 進化の進み（いっしょに解いた数・日数・姿）を、はじめの子 p1〜p4 から、今のはじめの仲間へ引きつぐ（本人 12-31）＝{ friend: 'u3' }（数字は渡す側）。中継は変えずに送れる。u で始まる子は作らない。もどせない
  // 紙の時間を足す（2027-01-01、解いた紙に時間が付かなかった時の うめ合わせ）＝{ friend: 'j6' }。数字は面の数（1〜12）で、1面 Matomete.MEN 秒。j で始まる子は作らない。もどせない
  function jikan(c) { return /^j([1-9]|1[0-2])$/.test(c.friend) || kyoka(c); }
  // 本の登録に無い紙の、預かっている時間（kyoka.js）：c12 通し番号12まで付ける・r12 12まで付けない・z2 その年の2日目は全部通す。c・r・z で始まる子は作らない
  function kyoka(c) { return /^[crz][1-9]\d{0,2}$/.test(c.friend); }
  function tama(c) { return c.friend === 't1' || hiki(c) || jikan(c); }
  function hiki(c) { return /^u[1-4]$/.test(c.friend); }
  // 仲間の育つ速さの倍率（本人 2027-01-01）＝{ friend: 'v15' }（1.5倍。v1〜v30、v0＝学年の決まりにもどす）。中継は変えずに送れる。v で始まる子は作らない。もどせる
  function haya(c) { return /^v([0-9]|[12]\d|30)$/.test(c.friend); }
  // 家の「使っていないブロック」を、決めた数まで減らす（本人 2027-01-02）＝{ friend: 'q325' }（数字×10こまで。今より多くはしない）。次に家へ入った時、置いてある数が分かってから C.bricks が1回だけ引く。置いた物は変えない。中継は変えずに送れる。q で始まる子は作らない。もどせる（引いた数だけ足す）
  function heru(c) { return /^q[1-9]\d{0,2}$/.test(c.friend); }
  // お子さんが1回に撮れる紙の数（本人 2027-01-02「子供は10、場合によっては子供も無制限に」）＝{ friend: 'y1' }（たくさん。'y0'＝10まいまで）。撮るページ（toru.js の mai）が s.mai を読む。中継は変えずに送れる。y で始まる子は作らない。もどせる
  function maisu(c) { return /^y[01]$/.test(c.friend); }
  function side(c) { return Object.keys(c).every(function (k) { return k === 'nm' || k === 'oya'; }); }
  function starter(s) { return s.friends.filter(function (f) { return FIRST.indexOf(f) >= 0; })[0] || ''; }
  // 1つの依頼を記録 s に入れる。D＝{ C, Small, day }。返すのは { ok } か { ng: わけ }。同じ番号は2回入れない
  function apply(s, id, c, D) {
    if (has(s, id)) return { ok: 1, again: 1 }; if (!check(c)) return { ng: 'katachi' }; if (!s.friend || !Array.isArray(s.friends)) return { ng: 'mada' };
    if ('plan' in c && !('os' in c) && !Plan.can(s.small) || 'plan' in c && 'os' in c && c.os !== 'y5') return { ng: 'nenrei' };   // 5・6さい の冒険の子だけ
    if (tama(c) && Object.keys(c).length > 1) return { ng: 'katachi' }; if (hiki(c)) { if (!D.C.palPass(s, 'p' + c.friend[1], starter(s))) return { ng: 'nai' }; }
    else if (kyoka(c)) { var KO = typeof module !== 'undefined' ? require('./kyoka.js') : root.Kyoka, kd = D.C.kyou(); if (!KO) return { ng: 'nai' }; if (!KO.henji(s, c.friend, kd)) return { ng: 'katachi' }; }
    else if (jikan(c)) { var mt = s.mt = s.mt || { left: 0, g: {}, v: 2 }; mt.left = (mt.left || 0) + 600 * +c.friend.slice(1); mt.top = mt.left; mt.d = D.C.kyou(); delete mt.end; }
    else if (tama(c)) { if (!D.C.T.eggGet(s.hero, D.C.ownKid(s))) return { ng: 'ippai' }; if (D.C.kiro) D.C.kiro(s, D.C.kyou(), 'e', 'oya'); (s.news = s.news || []).push({ k: 'egg', id: '' }); }
    var L = (s.en = s.en || { log: [] }).log, w = {}; if (tama(c)) w = {}; else if ('undo' in c) {
      var t = has(s, c.undo), last = L.filter(function (x) { return !x.off && !x.c.undo && !once(x.c) && !tama(x.c); }).pop(); if (!t || t.off || t.c.undo || tama(t.c)) return { ng: 'nai' }; if (t !== last) return { ng: 'jun' };   // 新しい物から順に戻す
      back(s, t, D); t.off = 1;
    } else {
      // 先に全部たしかめる（半分だけ入ることがないように）
      if ('ne' in c && Object.keys(c).length > 1) return { ng: 'katachi' }; var NE = 'ne' in c ? D.C.neJudge(s, c.ne.slice(0, 10), c.ne.slice(10)) : null; if ('ne' in c && !NE) return { ng: 'zumi' };
      if (c.first && !starter(s)) return { ng: 'nai' }; var fr = haya(c) || heru(c) || maisu(c) ? '' : c.friend; if (fr && s.friends.indexOf(fr) < 0 && fr !== c.first && (c.first || FIRST.indexOf(fr) < 0) || fr && c.first && fr === starter(s) && fr !== c.first) return { ng: 'nakama' };
      if ('os' in c) { w.os = { opt: copy(s.opt), ans: s.ans ? s.ans.m || null : null, pack: s.pack ? s.pack.g : null, small: copy(s.small), san: s.san ? copy(s.san.on) : null, grade: copy(s.grade), hg: HG.reduce(function (o, k) { o[k] = copy(s.hero[k]); return o; }, {}) }; Object.keys(w.os.opt).forEach(function (k) { if (OSOPT.indexOf(k) < 0) delete w.os.opt[k]; }); var sm = (s.en.small = s.en.small || {}), age = s.small ? s.small.age : 0; if (age) sm[age] = copy(s.small);
        D.C.osusume(s, c.os, 'calmset' in c ? c.calmset : !!s.opt.calm, D.Small); if (s.small && s.small.age !== age && sm[s.small.age] && !(s.osK && s.osK['y' + s.small.age])) s.small = copy(sm[s.small.age]);   // 小さい子の入口の進みは、年齢ごとに取っておき、同じ年齢へもどした時に続きから
        w.os.to = { opt: OSOPT.reduce(function (o, k) { o[k] = copy(s.opt[k]); return o; }, {}), ans: copy(s.ans && s.ans.m), pack: s.pack ? s.pack.g : null, grade: copy(s.hero.grade) }; }
      if (c.first) { var a = starter(s), i = s.friends.indexOf(a), j = s.friends.indexOf(c.first); w.first = { from: a, to: c.first, had: j >= 0, friend: s.friend }; if (a !== c.first) { if (j >= 0) s.friends[j] = a; s.friends[i] = c.first; if (s.friend === a) s.friend = c.first; } }
      if (fr) { w.friend = s.friend; if (s.friends.indexOf(fr) < 0) s.friends.push(fr); s.friend = fr; }   // はじめの仲間（FIRST）は、まだいなくても仲間に足して連れて行く。前の子も仲間のまま。戻す時も、足した子は残す
      if (haya(c)) { w.bai = s.bai || null; put(s, 'bai', +c.friend.slice(1) || null); }
      if (maisu(c)) { w.mai = s.mai || null; put(s, 'mai', +c.friend[1] || null); }
      if (heru(c)) { s.tochi = s.tochi || {}; w.brq = copy(s.tochi.brq); s.tochi.brq = { id: id, to: +c.friend.slice(1) * 10 }; }
      if ('plan' in c) { var ps = s.small; w.plan = { p: copy(ps.plan), lv: copy(ps.lv) }; D.C.setPlan(s, c.plan); w.plan.to = copy(ps.lv); }
      if ('ans' in c) { w.ans = s.ans ? s.ans.m || null : null; D.C.setAns(s, c.ans); }
      if ('rq' in c) { w.rq = s.restQ ? s.restQ.m : null; s.restQ = { m: c.rq }; }
      if ('mode' in c) { w.mode = s.opt.mode; s.opt.mode = c.mode; }
      OPT.forEach(function (k) { if ('o_' + k in c) { w['o_' + k] = !!s.opt[k]; s.opt[k] = c['o_' + k]; } });
      if ('ne' in c) w.ne = NE;
      if ('nm' in c) { w.nm = s.hero.name; s.hero.name = c.nm; }
      if ('oya' in c) { w.oya = s.oya ? 1 : null; put(s, 'oya', c.oya ? 1 : null); }
      if ('coin' in c) { var n = Math.max(0, (s.coin || 0) + c.coin); w.coin = n - (s.coin || 0); s.coin = n; }
    }
    L.push({ id: id, at: D.now || Date.now(), c: c, was: w }); s.en.log = L.slice(-KEEP); return { ok: 1 };
  }
  // 変えた項目だけを、変える前の値へ。その後に進んだ分（レベル・解いた問題・新しい仲間・稼いだコイン）はそのまま
  function back(s, t, D) {
    var w = t.was; if ('coin' in w) s.coin = Math.max(0, (s.coin || 0) - w.coin); if (w.ne) D.C.neUndo(s, w.ne);
    if ('nm' in w && s.hero.name === t.c.nm) s.hero.name = w.nm; if ('oya' in w) put(s, 'oya', w.oya); if ('bai' in w) put(s, 'bai', w.bai); if ('mai' in w) put(s, 'mai', w.mai);
    if ('brq' in w && s.tochi) { var bq = s.tochi.brq; if (bq && bq.id === t.id) { if (bq.n && s.tochi.br) s.tochi.br.b += bq.n; put(s.tochi, 'brq', w.brq); } }
    OPT.forEach(function (k) { if ('o_' + k in w) s.opt[k] = w['o_' + k]; }); if ('mode' in w) s.opt.mode = w.mode; if ('rq' in w) s.restQ = { m: w.rq || 'norm' }; if ('ans' in w) put(s.ans = s.ans || {}, 'm', w.ans);
    if ('friend' in w && s.friend === t.c.friend && s.friends.indexOf(w.friend) >= 0) s.friend = w.friend;   // その後に子どもが選び直していたら、そのまま
    if (w.first && w.first.from !== w.first.to) { var f = w.first, i = s.friends.indexOf(f.to), j = s.friends.indexOf(f.from), on = s.friend; if (i >= 0) { if (j >= 0) { s.friends[i] = f.from; s.friends[j] = f.to; } else s.friends[i] = f.from; if (on === f.to && f.friend === f.from) s.friend = f.from; if (s.friends.indexOf(s.friend) < 0) s.friend = f.from; } }
    if (w.plan && Plan.can(s.small)) { put(s.small, 'plan', w.plan.p); delete s.small.pc; Object.keys(w.plan.to).forEach(function (k) { if (s.small.lv[k] === w.plan.to[k]) put(s.small.lv, k, w.plan.lv[k]); }); }   // その後に自分で上がった段は、そのまま
    if (w.os) { var o = w.os; var to = o.to; OSOPT.forEach(function (k) { if (copy(s.opt[k]) === to.opt[k]) put(s.opt, k, o.opt[k]); }); if (copy(s.ans && s.ans.m) === to.ans) put(s.ans = s.ans || {}, 'm', o.ans); if (s.pack && s.pack.g === to.pack) s.pack.g = o.pack || 0;   // その後に端末で変えた物は、そのまま
      var sm = !!s.small; if (!(s.small && o.small && s.small.age === o.small.age)) put(s, 'small', o.small);   // 同じ年齢の入口のままなら、その後の進みを残す
      if (sm && !s.small && s.pack && !s.pack.g && o.pack) s.pack.g = o.pack;   // 間に端末で小さい子にした時は、学校の学年が 0 になっている。小学生にもどすなら、学年ももどす（自分で「出さない」にした 0 は、そのまま）
      if (s.san) put(s.san, 'on', o.san); if (o.hg.grade !== to.grade && copy(s.hero.grade) === to.grade) { HG.forEach(function (k) { put(s.hero, k, o.hg[k]); }); put(s, 'grade', o.grade); } }
  }
  function kazu(n) { return Number.isInteger(n) && n >= 1 && n <= 999; }   // 追い越さない相手のレベルとして使える数字か。この1か所で決める
  function setLim(s, n) { if (kazu(n)) s.hero.lim = n; }   // 形のちがう数字が届いた時は、前の数字のまま
  // 名前は、入れた後は中継へ返さない
  function noName(c) { if (!c || !('nm' in c)) return c; var o = copy(c); delete o.nm; o.oya = o.oya !== false; return o; }
  // 親の画面に出す、今の値。名前は入れない
  function state(id, s, C) {
    var o = {}; OPT.forEach(function (k) { o[k] = s.opt && s.opt[k] ? 1 : 0; });
    return { id: id, kind: s.hero && s.hero.kind === 'girl' ? 'girl' : 'boy', lv: s.hero && s.hero.lv || 1, coin: s.coin || 0, friend: s.friend || '', first: s.friends ? starter(s) : '', friends: (s.friends || []).slice(0, 220).join(','), ans: s.ans && s.ans.m || 'step', rq: s.restQ && s.restQ.m || 'norm', mode: s.opt && s.opt.mode || 'normal', opt: o, small: s.small && s.small.age || 0, sch: s.pack && s.pack.g || 0, at: s.at || 0, ne: s.opt && s.opt.noneru ? '' : (s.neL || []).slice(-7).map(function (x) { return x.d + x.k + (x.c ? 1 : 0) + (x.v || '-'); }).join(','), log: (s.en && s.en.log || []).slice(-6).map(function (x) { return { id: x.id, at: x.at, off: x.off ? 1 : 0, c: noName(x.c) }; }) };
  }
  var X = { KEYS: KEYS, OPT: OPT, FIRST: FIRST, check: check, apply: apply, state: state, has: has, once: once, tama: tama, setLim: setLim, haya: function (c) { return haya(c) || heru(c) || maisu(c); } };   // haya＝お子さんの画面に言葉を出さない依頼
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Enkaku = X;

  var H = null, O = null, me = null, Q = [], since = {}, bad = {}, dirty = false, busy = false, doing = false, wait = 0, sent = '', BK = '', EVERY = 20000;
  function keepCopy(who, id, s) {                  // 変える前の写し。作れなくても、変える前の値は s.en に残るので進める
    return new Promise(function (ok) {
      setTimeout(ok, 3000); var q = indexedDB.open('kids_save_en', 1); q.onupgradeneeded = function () { q.result.createObjectStore('save'); }; q.onerror = function () { ok(); };
      q.onsuccess = function () { var d = q.result, t = d.transaction('save', 'readwrite'), S = t.objectStore('save'), r = S.getAllKeys(IDBKeyRange.bound(who + '|', who + '|\uffff')); r.onsuccess = function () { var l = r.result, same = l.filter(function (k) { return k.split('|')[2] === id; }); if (same.length) return; l.slice(0, Math.max(0, l.length - COPY + 1)).forEach(function (k) { S.delete(k); }); S.put(JSON.parse(JSON.stringify(s)), who + '|' + ('0000000000000' + Date.now()).slice(-13) + '|' + id); }; t.oncomplete = t.onerror = t.onabort = function () { d.close(); ok(); }; };
    });
  }
  // きょうだいを追い越さないための数字（中継から、相手のレベルだけが届く）。電波が無い時は、記録に残っている最後の数字のまま
  // 数字が抜けて届いても、外さない（前の数字のまま）。中継の返事だけでは「組を外した」と「抜けた」を見分けられず、まちがえると追い越して、後で直せないため。iPad が自分で外す仕組みは持たない（外すのは、大人が「おうちの方へ」の「そのほか」で押した時だけ。ui.js の oyaLim）
  //   親の画面で「決めない」を選んでも、最後の数字は残る（扉は、5歳なら7日までに開く＝C.matsu）。レベルの止まる所を上げるのは、先にいる子を相手に選び直す
  // 置き場所は、この端末の kids_lim＝{ 記録の番号: { l レベル, d 届いた日 } }。届いたらすぐ書く。記録の保存を待たず、記録も書きかえないので、子を替えている時・閉じた時と重なっても、数字も記録も失わない
  //   記録の中の hero.lim・limd は、その写し。記録を開く時（ui.js の fix → lims）と、数字が届いた時に、ここから入れる。記録と番号の組は OWNER が覚える（保存先の番号は、名前を直す間だけ ほかの子になる）
  var LK = 'kids_lim', OWNER = new WeakMap();
  function limAll() { try { var o = JSON.parse(localStorage.getItem(LK)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function limPut(o) { try { localStorage.setItem(LK, JSON.stringify(o)); } catch (e) { console.error(e); } }
  // 記録の中の数字とくいちがう時は、低い方（書けなかった・控えからもどした・別の画面で受けた、のどれでも追い越さない）。高い方へは、次に数字が届いた時に上がる
  X.lims = function (s, id) { var x = limAll()[id]; OWNER.set(s, id); if (x && kazu(x.l) && !(s.hero.lim < x.l)) { s.hero.lim = x.l; s.hero.limd = x.d; } };
  window.addEventListener('storage', function (e) { if (e.key !== LK || !O) return; var s = O.save(), id = s && OWNER.get(s); if (id) X.lims(s, id); });   // 同じ端末の別の画面で届いた時
  X.limOff = function (s, id) { var o = limAll(); delete o[id]; limPut(o); ['lim', 'limd', 'mat', 'ake'].forEach(function (k) { delete s.hero[k]; }); };
  function limit(l, s, day) {
    if (!l || typeof l !== 'object') return; var o = limAll(), n = 0; Object.keys(l).forEach(function (k) { if (/^(main|p\d)$/.test(k) && kazu(l[k])) { o[k] = { l: l[k], d: day }; n = 1; } }); if (n) limPut(o);
    var id = s && OWNER.get(s); if (id && kazu(l[id])) { s.hero.lim = l[id]; s.hero.limd = day; O.C.matsu(s, day); }
  }
  // 今の様子を送り、たまっている依頼をもらう
  async function ask() {
    if (busy || document.hidden || !H || Date.now() < wait) return; busy = true;
    try {
      if (!await H.cred()) return; me = me || await H.me(); var cur = O.id(), S = (await O.all()).map(function (k) { return k.id === cur ? { id: cur, v: O.save() } : k; }).filter(function (k) { return k.v && k.v.v === 1 && k.v.friend; });
      if (dirty) { if (!await O.put()) return; dirty = false; }
      var done = []; Q.forEach(function (q) { var k = S.filter(function (x) { return x.id === q.who; })[0]; if (bad[q.id]) done.push({ id: q.id, ng: bad[q.id] }); else if (!k) done.push({ id: q.id, ng: 'nai' }); else if (has(k.v, q.id)) done.push({ id: q.id, ok: 1 }); });
      var snd = function () { try { return O.snd ? String(O.snd()).slice(0, 114) + (root.Kagi ? '.kg-' + (root.Kagi.has() ? 1 : 0) : '') : ''; } catch (e) { return 'ng'; } };   // 調べるための物。ここで転んでも、設定の受け取りは止めない
      var kids = S.slice(0, 8).map(function (k) { return state(k.id, k.v); }), j = JSON.stringify(kids.map(function (k) { return Object.assign({}, k, { at: 0 }); })), x = { dev: me.id, name: me.name, now: cur, done: done, snd: snd() }; if (j !== sent) x.kids = kids;
      var F = root.Fukugen; if (F) { await F.ready; if (F.done) x.bkd = F.done; if (BK) x.bk = BK; }   // 記録を控えへ戻す依頼（fukugen.js）
      var r = await H.call('enGet', [x]); if (x.kids) sent = j; if (r && r.want) sent = ''; var ids = done.map(function (d) { return d.id; });
      BK = r && r.bk && r.bk.id || ''; if (F && r && r.bk) { if (r.bk.z) F.got(r.bk, H, O.rest, O.osi); else if (!F.done || F.done.id !== BK) setTimeout(ask, 1500); } if (r) limit(r.lim, O.save(), O.C.kyou());
      Q = (r && Array.isArray(r.q) ? r.q : []).filter(function (q) { return q && /^[0-9a-z]{6,20}$/.test(q.id) && /^(main|p\d)$/.test(q.who) && ids.indexOf(q.id) < 0; }); Q.forEach(function (q) { since[q.id] = since[q.id] || Date.now(); });
      if (Q.some(function (q) { return S.some(function (k) { return k.id === q.who && has(k.v, q.id); }); })) setTimeout(ask, 1500);   // もう入れてある（前に、入れた知らせが届かなかった）。すぐ知らせ直す
    } catch (e) { wait = Date.now() + (/KEY_NG|NG_FN|不明|unknown/i.test(e && e.message) ? 600000 : 45000); } finally { busy = false; }
  }
  // 区切りのよい所で入れる。1つずつ。いま遊んでいる子の分だけ（ほかの子の分は、その子が遊ぶ時まで待つ）
  async function put1() {
    if (doing || busy || document.hidden || !Q.length || dirty) return; var z = Q.filter(function (x) { return x.who !== O.id() && side(x.c) && !bad[x.id] && !since['s' + x.id]; })[0]; if (z) return other(z); var cur = O.id(), s = O.save(), q = Q.filter(function (x) { return x.who === cur && !bad[x.id] && !has(s, x.id); })[0]; if (!q || !O.ready(Date.now() - since[q.id] > 60000, q.c)) return;
    doing = true; try {
      await keepCopy(cur, q.id, s); if (O.save() !== s || O.id() !== cur || !O.ready(true, q.c) || bad[q.id] || !Q.some(function (x) { return x.id === q.id; })) return;   // 写しを作る間に、古いと分かった・取り消された依頼は入れない
      var r = apply(s, q.id, q.c, O); if (r.ng) { bad[q.id] = r.ng; return; } dirty = true; try { O.shown(q.c); } catch (e) { console.error(e); } dirty = !await O.put();
    } catch (e) { console.error(e); bad[q.id] = 'dame'; } finally { doing = false; if (!dirty) ask(); }
  }
  // 開いていない記録の、名前と「大人の記録」の印だけを変える
  async function other(q) {
    doing = true; since['s' + q.id] = 1; try {
      var k = (await O.all()).filter(function (x) { return x.id === q.who; })[0]; if (!k || k.v.v !== 1) { bad[q.id] = 'nai'; return; } if (has(k.v, q.id)) return;
      await keepCopy(q.who, q.id, k.v); if (O.id() === q.who) { delete since['s' + q.id]; return; }   // その間に開いたら、いつもの道で入れる
      var r = apply(k.v, q.id, q.c, O); if (r.ng) { bad[q.id] = r.ng; return; } await O.putOf(q.who, k.v);
    } catch (e) { console.error(e); bad[q.id] = 'dame'; } finally { doing = false; ask(); }
  }
  // o＝{ C, Small, save(): 今の記録, id(): その番号, all(): 端末の全員, put(): 保存, ready(急ぎか), shown(依頼): 画面を描き直す }
  X.start = function (o) { O = o; (function look(n) { H = root.Hikae || null; if (!H) { if (n) setTimeout(function () { look(n - 1); }, 1000); return; } setTimeout(ask, 3000); var hand = Date.now(), n0 = 0; window.addEventListener('pointerdown', function () { hand = Date.now(); }, true); setInterval(function () { if (Date.now() - hand < 120000 || ++n0 % 3 === 0) ask(); }, EVERY);   // 2分さわっていない時は、1分おきに減らす（中継を使いすぎない）
     setInterval(put1, 700); document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(ask, 800); }); })(30); };
  X.now = function () { return ask(); };
  X.lim = function () { return O.save().hero.lim; };
})(typeof window === 'undefined' ? globalThis : window);
