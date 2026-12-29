// ピアノで育てるアイドル（モンタマ・ライブ！）。育ちの計算（画面に触らない）と、画面の部品。決まりは asobu/README.md「ピアノのアイドル」
// 残す物は D.idol だけ：now 今いっしょの子／sec 1人ずつの弾いた秒／all ぜんぶの秒／team 席の順の id（空きは null）／fushi 前に弾いた ふし／wear スーツを着ている子／day きょうの子を選んだ日／live 見た回数／debut デビューライブを見た
(function (g) {
  'use strict';
  // 育つ段（その子と弾いた秒）と、分かる・できるようになる事。上手さは見ない・減らない・期限も連続日数も無い
  var LV = [0, 30, 90, 180, 300, 450, 630], NEW = ['', 'すきな たべもの', 'ステージ', 'とくいな こと', 'なかよしの 友だち', 'ライブの スーツ', 'ひみつ'];
  // つぎの 目あて。はじめの画面・弾く画面・弾いた後に、いつも1つだけ出す
  var AIM = ['', 'すきな たべものが わかるよ', 'ステージで おどれるよ', 'とくいな ことが わかるよ', 'なかよしの 友だちが わかるよ', 'ライブの スーツが もらえるよ', 'ひみつが わかるよ'];
  // はじめからグループにいる9人（お子さんが 2026-12-30 に選んだ）。あとの3人は、ぜんぶで約3分・8分・15分ひいた所で、1人ずつ選べる
  var HAJI = ['yura', 'sena', 'hibari', 'fuka', 'ruru', 'suzu', 'beni', 'kotori', 'kurea'], NAKA = HAJI.map(function () { return 0; }).concat([180, 480, 900]), SEAT = [0, 2, 4, 5, 7, 9, 11, 1, 3, 6, 8, 10];   // 席の順：白いけんばん（ド〜シ）→ 黒いけんばん
  function lv(sec) { var n = 0; while (n + 1 < LV.length && sec >= LV[n + 1]) n++; return n; }
  function seats(all) { return NAKA.filter(function (x) { return all >= x; }).length; }
  function count(o) { return o.team.filter(Boolean).length; }
  function start(o, id, before) { o = o || { now: null, sec: {}, all: 0, team: [], fushi: null, wear: {}, live: 0 }; if (!o.now) { o.all = Math.max(o.all, before || 0); o.sec[id] = o.sec[id] || o.all; o.team = HAJI.slice(); } o.now = id; return o; }
  // 弾いた秒を足す。返す物＝[前の段, 今の段, 前の席の数, 今の席の数]
  function add(o, sec) { var id = o.now, a = lv(o.sec[id] || 0), b = seats(o.all); sec = Math.max(0, Math.round(sec) || 0); o.sec[id] = (o.sec[id] || 0) + sec; o.all += sec; return [a, lv(o.sec[id]), b, seats(o.all)]; }
  // 席に入れる（i＝席の番号）。すでにいる子は、席を入れかえる。まん中の子がいなくなる時は、入った子がまん中になる
  function join(o, i, id) { if (i >= seats(o.all)) return false; var j = o.team.indexOf(id), was = o.team[i] || null; while (o.team.length <= i) o.team.push(null); o.team[i] = id; if (j >= 0) o.team[j] = was; if (o.team.indexOf(o.now) < 0) o.now = id; return true; }
  function at(o, pc) { return o.team[SEAT.indexOf(pc)] || null; }   // その音の席の子
  function bar(sec) { var n = lv(sec); return n + 1 < LV.length ? (sec - LV[n]) / (LV[n + 1] - LV[n]) : 1; }

  // 弾いた音 [[秒, 高さ], …] を、ライブの曲にする。1オクターブの聞きちがいは消えるように、まんなかのドから上にそろえる。拍は120、伴奏は小節ごとに合う和音をさがす。とび抜けて高い音は、消えぎわの倍音の聞きちがいなので外す。4つより少ない時は null
  function song(p) {
    p = (p || []).slice(); var mid = p.map(function (x) { return x[1]; }).sort(function (a, b) { return a - b; })[p.length >> 1]; p = p.filter(function (x) { return x[1] < mid + 18; }); if (p.length < 4) return null; var n = [], sum = 0, i, d, k, best = -1, key = 0;
    for (i = 0; i < p.length && sum < 32; i++) { d = i + 1 < p.length ? Math.round((p[i + 1][0] - p[i][0]) / 0.25) / 2 : 1; d = Math.min(32 - sum, Math.max(0.5, Math.min(2, d))); n.push([60 + ((Math.round(p[i][1]) % 12) + 12) % 12, d]); sum += d; }
    d = (4 - sum % 4) % 4; n[n.length - 1][1] += d; sum += d; var MAJ = [0, 2, 4, 5, 7, 9, 11];
    for (k = 0; k < 12; k++) { d = n.reduce(function (a, x) { return a + (MAJ.indexOf((x[0] - k + 12) % 12) >= 0 ? x[1] : 0); }, 0) + ((n[n.length - 1][0] - k) % 12 === 0 ? 0.5 : 0); if (d > best) { best = d; key = k; } }
    var c = [], pos = 0, bars = Array(sum / 4).fill(0).map(function () { return Array(12).fill(0); }); n.forEach(function (x) { for (var t = 0; t < x[1]; t += 0.5) bars[Math.floor((pos + t) / 4)][x[0] % 12] += 0.5; pos += x[1]; });
    bars.forEach(function (w) { var top = -1, h = null; [[0, 4], [5, 4], [7, 4], [9, 3], [2, 3], [4, 3]].forEach(function (q, j) { var r = (key + q[0]) % 12, s = w[r] + w[(r + q[1]) % 12] + w[(r + 7) % 12] - j * 0.01; if (s > top) { top = s; h = [48 + r, 48 + r + q[1], 48 + r + 7]; } }); c.push(h); });
    return { id: 'jibun', name: 'きみが ひいた 曲', bpm: 120, n: n, c: c };
  }
  // 目あて：今の子の次の段と、次の仲間のうち、早く届く方を1つ。返す物＝{ lv か naka, from, need（あと何秒）, v（0〜1） }。どちらも終わっていれば null
  function aim(o) {
    var s = o.sec[o.now] || 0, n = lv(s), k = seats(o.all), a = n + 1 < LV.length ? { lv: n + 1, need: LV[n + 1] - s, all: LV[n + 1] - LV[n] } : null, b = k < 12 && count(o) >= k ? { naka: 1, need: NAKA[k] - o.all, all: NAKA[k] - NAKA[k - 1] } : null, r = !a || b && b.need < a.need ? b : a;
    if (r) r.v = Math.max(0, Math.min(1, 1 - r.need / r.all)); return r;
  }
  var Core = { aim: aim, HINT: 'ピアノを ひいて みて！', HAJI: HAJI, LV: LV, NAKA: NAKA, SEAT: SEAT, lv: lv, seats: seats, count: count, start: start, add: add, join: join, at: at, bar: bar, song: song };

  // ---- 画面 ---- c＝{ V, show, D, save, top, live, max（席に入れられる最大） }
  function ui(c) {
    var V = c.V, D = c.D, L = {}, P = 'idol/', q = function (s) { return V.querySelector(s); }, all = function (s, f) { V.querySelectorAll(s).forEach(f); }; g.IdolList.forEach(function (x) { L[x.id] = x; });
    function O() { return D.idol; } function me() { return L[O().now]; } function lvl(id) { return lv(O().sec[id] || 0); }
    function full(id) { return P + (O() && O().wear[id] && lvl(id) >= 5 ? 's_' : 'k_') + id + '.webp'; }
    function round(id) { return '<img class="rd1" src="' + P + 'm_' + id + '.webp" alt="">'; }
    function face(id, n) { return '<i class="fc" style="background-image:url(' + P + 'f_' + id + '.webp);background-position:' + n % 3 * 50 + '% ' + (n > 2 ? 100 : 0) + '%"></i>'; }
    function bg(id) { return (id && lvl(id) >= 2 ? 'stage' : 'kyositu'); }
    // 今いっしょの子を立たせる。m＝block：おどる姿（ブロックの絵がある子だけ）／それ以外：絵。
    function fig(m) { var x = me(), b = x.b; return '<div class="ids" style="background-image:url(' + P + 'bg_' + bg(x.id) + '.webp)">' + (m === 'block' && b ? '<i class="blk" id="df" style="background-image:url(' + P + 'b_' + x.id + '_idle.webp);background-size:' + b.idle + '00% 100%"></i>' : '<u class="sh"></u><img class="ful" id="df" src="' + full(x.id) + '" alt="' + x.n + '">') + '</div>'; }
    // おどる係。ブロックの子は、弾いている間だけコマを進める。まだ無い子は、体をゆらさず、向きだけを変える（本人 12-29「変にゆらすなら動かさない」）
    function dancer() {
      var x = me(), b = x.b, e = q('#df'), ds = b ? Object.keys(b).filter(function (k) { return /^dance/.test(k); }).sort().slice(0, 1 + lvl(x.id)) : [], d = 0, on = false, t0 = 0, last = -9, f = -1, side = 1, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
      ds.concat(b ? ['idle'] : []).forEach(function (k) { new Image().src = P + 'b_' + x.id + '_' + k + '.webp'; });   // 切りかえた時に消えて見えないように、先に読む
      function set(k) { e.style.backgroundImage = 'url(' + P + 'b_' + x.id + '_' + k + '.webp)'; e.style.backgroundSize = b[k] + '00% 100%'; e.style.backgroundPosition = '0 0'; f = -1; }
      return {
        tick: function (y, t) { if (!b) return; if (y !== on) { on = y; t0 = t; set(on ? ds[d++ % ds.length] : 'idle'); } if (!on) return; var k = ds[(d - 1) % ds.length], n = b[k], i = Math.floor((t - t0) * (still ? 1 : 12)); if (i >= n * 4 && ds.length > 1) { t0 = t; set(ds[d++ % ds.length]); return; } i %= n; if (i !== f) { f = i; e.style.backgroundPosition = i * 100 / (n - 1) + '% 0'; } },
        hit: function (t) { if (b || t - last < 0.45) return; last = t; side = -side; e.style.transform = 'translateX(-50%) scaleX(' + side + ')'; }
      };
    }
    function say(t) { if (g.Yomi && g.Yomi.ok() && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) g.Yomi.say(t); }   // 声は、1回さわった後だけ（さわる前は端末が鳴らさない）
    function aimText(r) { return r ? r.naka ? 'あたらしい なかまが くるよ' : AIM[r.lv] : ''; }
    function goal(r) { return r ? '<div class="aim"><p>もう すこしで、<b>' + aimText(r) + '</b></p><div class="gb" aria-hidden="true"><i id="gi" style="width:' + Math.round(4 + r.v * 96) + '%;background:' + me().c + '"></i></div></div>' : ''; }
    // 弾いている間に、目あての棒をのばす。いっぱいになったら true
    function grow(r, sec) { var e = q('#gi'); if (!r || !e) return false; var v = Math.min(1, r.v + sec / r.all); e.style.width = Math.round(4 + v * 96) + '%'; return v >= 1; }
    function free() { var o = O(), i, n = seats(o.all); for (i = 0; i < n; i++) if (!o.team[i]) return i; return -1; }
    // 12の音の席（けんばんの形）。弾いた音の所が光り、そこに仲間がいれば笑う
    function keys(btn) {
      var o = O(), W = [0, 2, 4, 5, 7, 9, 11], N = ['ド', '', 'レ', '', 'ミ', 'ファ', '', 'ソ', '', 'ラ', '', 'シ'], n = seats(o.all), T = btn ? 'button' : 'div';
      function cell(pc, st, cls) { var i = SEAT.indexOf(pc), id = o.team[i], op = i < n && !id; return '<' + T + ' class="ky ' + cls + (op && btn ? ' op' : '') + '" data-pc="' + pc + '" data-i="' + i + '" style="' + st + '"' + (btn ? ' aria-label="' + (Kyoku.name(pc)) + (id ? ' ' + L[id].n : op ? ' なかまを えらべる' : ' まだ') + '"' : ' aria-hidden="true"') + (btn && !id && !op ? ' disabled' : '') + '>' + (id ? face(id, 1) : op && btn ? '<b class="pl">＋</b>' : '') + (N[pc] ? '<s>' + N[pc] + '</s>' : '') + '</' + T + '>'; }
      return '<div class="kys' + (btn ? ' big' : '') + '">' + W.map(function (pc, i) { return cell(pc, 'left:' + i * 12.5 + '%', 'w'); }).join('') + '<' + T + ' class="ky w egg" style="left:87.5%"' + (btn ? ' disabled aria-label="たかい ド。だれが くるかは ひみつ"' : ' aria-hidden="true"') + '><b class="pl">？</b><s>ド</s></' + T + '>' + [1, 3, 6, 8, 10].map(function (pc) { return cell(pc, 'left:' + ({ 1: 1, 3: 2, 6: 4, 8: 5, 10: 6 }[pc] * 12.5 - 4) + '%', 'b'); }).join('') + '</div>';
    }
    function press(pc) { all('.kys [data-pc="' + pc + '"]', function (e) { var f = e.querySelector('.fc'); e.classList.add('on'); if (f) f.style.backgroundPosition = '100% 0%'; clearTimeout(e._t); e._t = setTimeout(function () { e.classList.remove('on'); if (f) f.style.backgroundPosition = '50% 0%'; }, 420); }); }

    // 1人をえらぶ。i＝席（はじめの1人は0）
    // 36人を一度に見せると迷うので、6人ずつ、全身の絵で見せる。「ぜんぶの 顔」でまとめても見られる
    function choose(i, back) {
      var o = O(), change = o.team[i], pg = 0, A = g.IdolList.filter(function (x) { return o.team.indexOf(x.id) < 0; }), n = Math.ceil(A.length / 6), from = list;
      function head() { return '<h1>' + (change ? 'かわりの 子を えらぼう' : 'あたらしい なかまを、ひとり えらぼう') + '</h1><p class="nt2">' + (change ? L[o.team[i]].n + 'は、れんしゅうせいに なるよ。いっしょに ひいた ぶんは、なくならないよ。' : 'すきな 子を おしてね。あとで かえられるよ。') + '</p>'; }
      function wire(b) { q('#b').onclick = back; all('[data-id]', function (e) { e.onclick = function () { from = b; one(e.dataset.id); }; }); }
      function list() {
        c.show(head() + '<div class="six">' + A.slice(pg * 6, pg * 6 + 6).map(function (x) { return '<button data-id="' + x.id + '" style="border-color:' + x.c + '"><img src="' + P + 'k_' + x.id + '.webp" alt=""><span>' + x.n + '</span></button>'; }).join('') + '</div><div class="tw"><button id="p"' + (pg ? '' : ' style="visibility:hidden"') + '>◀ まえの 6人</button><button id="x"' + (pg + 1 < n ? '' : ' style="visibility:hidden"') + '>つぎの 6人 ▶</button></div><div class="foot"><button class="sub" id="f">ぜんぶの 顔を 見る</button><button class="sub" id="b">もどる</button></div>', 'wide');
        wire(list); q('#p').onclick = function () { pg--; list(); }; q('#x').onclick = function () { pg++; list(); }; q('#f').onclick = faces;
      }
      function faces() { c.show(head() + '<div class="gr">' + A.map(function (x) { return '<button data-id="' + x.id + '" style="border-color:' + x.c + '">' + round(x.id) + '<span>' + x.n + '</span></button>'; }).join('') + '</div><button class="sub" id="b">もどる</button>', 'wide'); wire(faces); q('#b').onclick = list; }
      function one(id) { var x = L[id]; c.show('<div class="two2"><div class="ids tall" style="background-image:url(' + P + 'bg_kyositu.webp)"><img class="ful" src="' + P + 'k_' + id + '.webp" alt=""></div><div class="col"><h1 style="border-bottom:6px solid ' + x.c + '">' + x.n + '</h1><div class="say">' + x.kuse + '</div><button class="go" id="g">この子に する</button><button id="b">ほかの 子も 見る</button></div></div>', 'wide'); q('#b').onclick = from; q('#g').onclick = function () { join(o, i, id); c.save(); hello(id, i, change ? team : c.top); }; }
      list();
    }
    // 新しい仲間が入った所
    function hello(id, i, next) { var x = L[id], t = x.n + 'が なかまに なったよ！'; c.show('<div class="two2"><div class="ids tall" style="background-image:url(' + P + 'bg_stage.webp)"><img class="ful" src="' + full(id) + '" alt=""></div><div class="col"><h1>' + t + '</h1><div class="say">' + x.n + '「' + x.kuse + '」</div><button class="go hot" id="g">つぎへ</button></div></div>', 'wide'); say(t); q('#g').onclick = next; }
    // きょう いっしょに おどる子。グループの中から1人。はじめて開いた日と、日が変わった時に聞く（いつでも変えられる。前の子が先に光っている）
    function ymd() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
    function today(back) {
      var o = O(), T = o ? o.team.filter(Boolean) : HAJI, h = o ? 'きょうは だれと おどる？' : 'だれと おどる？'; c.show('<h1>' + h + '</h1><p class="nt2">' + (o ? '' : '9人の 中から、') + 'ひとり おしてね。</p><div class="six nine' + (T.length > 9 ? ' ten' : '') + '">' + T.map(function (id) { var x = L[id]; return '<button data-id="' + id + '"' + (o && o.now === id ? ' class="on"' : '') + ' style="border-color:' + x.c + '"><img src="' + (o ? full(id) : P + 'k_' + id + '.webp') + '" alt=""><span>' + x.n + '</span></button>'; }).join('') + '</div>' + (back ? '<button class="sub" id="b">もどる</button>' : ''), 'wide'); say(h);
      if (back) q('#b').onclick = back; all('[data-id]', function (e) { e.onclick = function () { D.idol = start(o, e.dataset.id, c.before()); D.idol.day = ymd(); if (!D.set) D.set = { p: 3, k: 1, d: 0 }; c.save(); c.top(); }; });
    }
    // なかま（12の席）
    function team() {
      var o = O(), n = count(o), op = seats(o.all) - n; c.show('<h1>わたしの グループ　' + n + '人</h1>' + keys(true) + '<div class="say">' + (op > 0 ? '＋の ところを おして、なかまを よぼう！' : n < 12 ? 'ピアノを ひくと、また なかまを よべるよ。' : '12人 そろったよ！ デビューライブが できるよ！<br>「？」は、さいごに くる ひみつの メンバーの せきだよ。') + '</div><p class="nt2">ドを ひくと、' + L[o.team[0]].n + 'が わらうよ。</p><button class="go" id="b">もどる</button>', 'wide');
      q('#b').onclick = c.top; all('.ky[data-i]', function (e) { e.onclick = function () { var i = +e.dataset.i, id = o.team[i]; if (id) card(id, i); else choose(i, team); }; });
    }
    // 1人の紙。分かった事だけ出る
    function card(id, i) {
      var o = O(), x = L[id], n = lvl(id), w = [[1, 'すきな たべもの', x.tabe], [3, 'とくいな こと', x.toku], [4, 'なかよし', x.ai], [6, 'ひみつ', x.sei]];
      c.show('<div class="two2"><div class="ids tall" style="background-image:url(' + P + 'bg_' + bg(id) + '.webp)"><img class="ful" src="' + full(id) + '" alt=""></div><div class="col"><h1 style="border-bottom:6px solid ' + x.c + '">' + x.n + '</h1><dl>' + w.map(function (r) { return '<dt>' + r[1] + '</dt><dd>' + (n >= r[0] ? r[2] : '<span class="un">いっしょに ひくと わかるよ</span>') + '</dd>'; }).join('') + '</dl>' + (id === o.now ? '<p class="nt2">いま、いっしょに ひいている 子だよ。</p>' : '<button class="go" id="g">この子と ひく</button>') + (n >= 5 ? '<button id="w">' + (o.wear[id] ? 'いつもの ふくに する' : 'スーツに きがえる') + '</button>' : '') + '<button class="sub" id="c">ほかの 子と かわる</button>' + '<button class="sub" id="b">もどる</button></div></div>', 'wide');
      q('#b').onclick = team; if (q('#g')) q('#g').onclick = function () { o.now = id; c.save(); c.top(); }; if (q('#w')) q('#w').onclick = function () { o.wear[id] = !o.wear[id]; c.save(); card(id, i); }; q('#c').onclick = function () { choose(i, function () { card(id, i); }); };
    }
    // 弾いた後：育った所を見せる。r＝add の返す物。大きいボタンは1つだけ。mood＝気もちの顔（おしても おさなくてもよい）を受け取る所
    function grown(r, next, mood) {
      var o = O(), x = me(), i, l = [], nk = free(); for (i = r[0] + 1; i <= r[1]; i++) l.push(i);
      var line = { 1: x.n + 'の すきな たべものは、<br>' + x.tabe + '！', 2: 'ステージで おどれるように なったよ！', 3: 'とくいな ことは、<br>' + x.toku + '！', 4: x.ai + 'と なかよしだよ！', 5: 'ライブの スーツを もらったよ！', 6: x.n + 'の ひみつ：<br>' + x.sei };
      if (r[1] >= 5 && r[0] < 5) o.wear[x.id] = true; c.save(); nk = r[3] > r[2] ? nk : -1;
      var t = l.length ? l.map(function (k) { return line[k]; }).join('<br>') : 'ひいて くれて ありがとう！';
      c.show('<div class="two2"><div class="ids tall" style="background-image:url(' + P + 'bg_' + bg(x.id) + '.webp)"><img class="ful" src="' + full(x.id) + '" alt=""></div><div class="col">' + (l.length ? '<h1>わかったよ！</h1>' : '') + '<div class="say">' + t + '</div>' + (nk < 0 ? goal(aim(o)) : '<div class="say">あたらしい なかまが きたよ！</div>') + '<button class="go hot" id="g">' + (nk < 0 ? 'つぎへ' : '🌟 なかまを えらぶ') + '</button>' + (mood ? '<div class="md"><span>どうだった？</span><button data-m="2" aria-label="たのしい">😊</button><button data-m="1" aria-label="ふつう">😐</button><button data-m="0" aria-label="いやだった">😞</button></div>' : '') + '</div></div>', 'wide'); say(t.replace(/<br>/g, ' '));
      q('#g').onclick = nk < 0 ? next : function () { choose(nk, next); }; all('[data-m]', function (e) { e.onclick = function () { all('[data-m]', function (b) { b.classList.toggle('on', b === e); }); mood(+e.dataset.m); }; });
    }
    // ライブの舞台。人は絵のまま、自分の音が鳴ったら1歩前へ出る
    function hall(k) {
      var o = O(), T = o.team.map(function (id, i) { return id && [id, SEAT[i]]; }).filter(Boolean).sort(function (a, b) { return L[a[0]].h - L[b[0]].h; }), n = T.length, deb = n > 11, me1 = T.filter(function (t) { return t[0] === o.now; }), R0 = T.filter(function (t) { return t[0] !== o.now; }), m = n > 6 ? Math.ceil(n / 2) : n, F = R0.slice(0, m - 1), B = R0.slice(m - 1); F.splice(F.length >> 1, 0, me1[0]);   // 今いっしょの子は前のまん中。背の高い子は後ろ
      function row(R, cls) { return R.map(function (t, i) { var x = (i + 0.5) / R.length * (R.length < 4 ? 60 : 84) + (R.length < 4 ? 20 : 8) + (B.length ? cls === 'bk' ? -3.5 : 3.5 : 0); return '<u class="sh ' + cls + '" style="left:' + x + '%"></u><img class="mb ' + cls + '" data-pc="' + t[1] + '" data-id="' + t[0] + '" style="left:' + x + '%;height:' + ((cls === 'bk' ? 55 : 62) * L[t[0]].h / 181).toFixed(1) + '%" src="' + (deb ? P + 's_' + t[0] + '.webp' : full(t[0])) + '" alt="' + L[t[0]].n + '">'; }).join(''); }
      return '<h1>' + (deb ? 'デビューライブ' : 'れんしゅうライブ') + '<small>　♪ ' + k.name + '</small></h1><div class="ids hall" style="background-image:url(' + P + 'bg_stage.webp)">' + row(B, 'bk') + row(F, 'fr') + '<img class="logo" id="lg" src="' + P + 'logo.webp" alt="モンタマ・ライブ！" hidden></div>';
    }
    function sing(m) { var o = O(), pc = m % 12, e = q('.mb[data-pc="' + pc + '"]') || q('.mb[data-id="' + o.now + '"]'); if (!e) return; e.classList.add('go1'); clearTimeout(e._t); e._t = setTimeout(function () { e.classList.remove('go1'); }, 380); }
    function fin() { var e = q('#lg'); if (e) e.hidden = false; }
    // はじめの画面。大きいボタンは、いつも1つ（ひく／なかまを えらぶ／デビューライブ）。ほかは、使えるようになってから小さく出す
    function home(b) {
      var o = O(), x = me(), n = count(o), f = free(), deb = n > 11 && !o.debut, S = song(o.fushi), t = f >= 0 ? 'あたらしい なかまが きたよ！ だれに する？' : deb ? '12人 そろったよ！ デビューライブだ！' : !o.sec[x.id] ? 'ピアノを ひいて！ いっしょに おどろう！' : x.kuse, r = f < 0 && !deb ? aim(o) : null, m = [];
      if (o.all) m.push(['n', '🎵', 'おんぷ']); if (n > 9) m.push(['tm', '👥', 'グループ']); if ((S || n > 11) && !deb) m.push(['lv2', '🎤', 'ライブ']);
      c.show('<div class="hd1">' + b.back + '<button class="oy" id="o">おうちの方へ</button></div>' + fig().replace(/<\/div>$/, '<button class="kae" id="td">🔄 ほかの 子</button></div>') + '<div class="say hs"><span><b>' + x.n + '</b>「' + t + '」</span><button class="vo" id="vo" aria-label="こえで きく">🔊</button></div>' + goal(r) + '<button class="go hot" id="' + (f >= 0 ? 'nk' : deb ? 'lv2' : 'g') + '">' + (f >= 0 ? '🌟 なかまを えらぶ' : deb ? '🎤 デビューライブ' : '🎹 ひく') + '</button>' + (f >= 0 || deb ? '<button id="g">🎹 ひく</button>' : '') + (m.length ? '<div class="mn">' + m.map(function (k) { return '<button id="' + k[0] + '"><i>' + k[1] + '</i>' + k[2] + '</button>'; }).join('') + '</div>' : '') + '<div class="card er" id="er" role="alert" hidden></div>', 'home');
      var on = function (k, f) { if (q(k)) q(k).onclick = f; }, all1 = t + (r ? '。もう すこし ひくと ' + aimText(r) : ''); on('#vo', function () { say(all1); }); if (t !== x.kuse) say(t);
      on('#td', function () { today(c.top); }); on('#tm', team); on('#nk', function () { choose(f, c.top); }); on('#lv2', function () { if (n > 11) { o.debut = 1; c.save(); } b.live(S || Kyoku.list[0]); }); on('#g', function () { b.begin(this); }); on('#n', function () { b.begin(this, 1); }); on('#o', b.oya);
    }
    return { on: function () { return !!(D.idol && L[D.idol.now]); }, me: me, fig: fig, face: face, dancer: dancer, keys: keys, press: press, today: today, asa: function () { return O().day !== ymd(); }, team: team, grown: grown, hall: hall, sing: sing, fin: fin, home: home, aim: function () { return aim(O()); }, goal: goal, grow: grow };
  }
  Core.ui = ui; g.Idol = Core;
})(typeof module !== 'undefined' ? module.exports : window);
