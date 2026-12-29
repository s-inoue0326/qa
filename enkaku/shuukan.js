// 親のリモコンの「しゅうかんの街」（2026-12-28、本人依頼「評価者は親にします。評価はリモコンで行います」「私も参加して、見られるような感じに」）。#rm の下に出る
// ・上の「家族のきょう」：1人1回、できた・いっしょにできた・休み・まだ のどれかを押す（12-29 本人が見本2で決定）。お子さんの iPad のはじめの画面（../asobu/js/shuukan.js）の列に出る。15時までは、ゆうべの分が先に開く
// ・「まだ」を押した後だけ「もうちょっと！」を送れる。大人だけ、1日1回。下に、届いた声と返事
// ・建物は家族で1つ。だれの「できた」も同じ建物に入る
// ・候補は親が決める。1つなら、その場で始まる。2〜6なら、お子さんが iPad で絵を見て1つ選ぶ。お子さんは勉強以外の1つ
// ・お父さんは「勉強」が決まりで、一問一答を解いた日に自動で付く（中継の 勉強.gs）。ほかの習慣は、足したい時だけ（dad2）
// ・中継には、名前を送らない。人は、端末の番号か dad・dad2。習慣の言葉（14字まで）は中継に残る
// o＝{ call(名前, [値]), kids() → [{ key, label }], say(文) }
(function (root) {
  'use strict';
  var IC = [['風呂', '🛁'], ['歯', '🪥'], ['ランドセル', '🎒'], ['用意', '🎒'], ['準備', '🎒'], ['着替', '👕'], ['服', '👕'], ['くつ', '👟'], ['靴', '👟'], ['手伝', '🧹'], ['手を洗', '🧼'], ['手洗', '🧼'], ['おもちゃ', '🧸'], ['片づけ', '🧸'], ['片付け', '🧸'], ['寝', '🛏️'], ['起き', '⏰'], ['野菜', '🥦'], ['食', '🍚'], ['本', '📖'], ['ピアノ', '🎹'], ['トイレ', '🚽'], ['運動', '🏃'], ['瞑想', '🧘']];
  var PIC = ['⭐', '🛁', '🪥', '🧼', '👕', '👟', '🎒', '🧸', '🧹', '🍚', '🥦', '🛏️', '⏰', '🎹', '🏃', '🧘'], KID = ['お風呂に入る', '歯をみがく', '明日の用意をする', 'くつをそろえる', '自分で着替える', 'おもちゃを片づける', '早く寝る'], DAD = ['運動する', '瞑想する', '早く寝る'], KEY = 'qa_shu_c', W = 7;
  function ic(t) { for (var i = 0; i < IC.length; i++) if (t.indexOf(IC[i][0]) >= 0) return IC[i][1]; return '⭐'; }
  function clean(t) { return String(t || '').replace(/[<>&"'\n]/g, '').trim().slice(0, 14); }
  function before(t) { return new Date(Date.parse(t + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10); }
  var X = { ic: ic, clean: clean, before: before }; if (typeof module !== 'undefined') { module.exports = X; return; }
  root.ShuOya = X;

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var box, O, V = null, sel = '', sub = 'dad', edit = false, busy = false, off = false, on = {}, pic = '', M = null, ART = null, was = '', no = 0, day = '', dat = 0, dvt = '', ask = '', err = '', top = '', stop = false, miss = false, dt = false;
  function mem() { try { var o = JSON.parse(localStorage.getItem(KEY)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function list(k) { var a = (k === 'dad2' ? DAD : KID).map(function (t) { return [t, ic(t)]; }), p = V && V.p[k]; return [].concat(mem()[k === 'dad2' ? 'd' : 'k'] || [], p ? p.c : [], a).filter(function (x, i, l) { return l.findIndex(function (y) { return y[0] === x[0]; }) === i; }); }
  function keep(k, h) { var m = mem(), f = k === 'dad2' ? 'd' : 'k'; m[f] = [h].concat((m[f] || []).filter(function (x) { return x[0] !== h[0]; })).slice(0, 8); try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { } }
  function pid() { return sel === 'dad' ? sub : sel; }
  function kids() { return O.kids(); }
  function name() { var k = kids().filter(function (x) { return x.key === sel; })[0]; return k ? k.label : 'お父さん'; }
  var SM = [['o', '✓', 'できた'], ['t', '🤝', 'いっしょに'], ['r', '⛱️', '休み'], ['m', '…', 'まだ']], VO = { i: '🤝 いっしょに やろう', g: '👏 がんばったね', a: '💛 ありがとう', m: '📣 もうちょっと！' }, WH = ['おきたら', 'かえったら', 'ばんごはんの後', '寝る前'];
  // どの日の分を付けるか。15時までは、ゆうべの分（夜の習慣が多いので）。押して変えた日は10分だけ覚える（次の日に、前の日の分を取り消さないように）
  function dy() { if (Date.now() - dat > 600000 || dvt !== V.t) day = ''; return day ? day : new Date().getHours() < 15 ? before(V.t) : V.t; }
  function st(p, d) { return p.st ? p.st[d === V.t ? 0 : 1] : p.on.indexOf(d) >= 0 ? 'o' : ''; }
  function who(i) { var k = kids().filter(function (x) { return x.key === i; })[0]; return k ? k.label : i === 'dad' || i === 'dad2' ? 'お父さん' : i === 'oya' ? 'おうちの人' : '家族'; }
  // 家族の一覧。1人1行、押すだけ。もう一度押すと取り消し
  function today() {
    var d = dy(), l = kids().map(function (k) { return k.key; }).concat('dad2').filter(function (k) { return V.p[k] && V.p[k].h; }), D = V.p.dad && V.row && V.row.filter(function (x) { return x.i === 'dad'; })[0], f = V.fam; if (!l.length && !D) return '';
    return '<div class="shq"><div class="r2 shs">' + [[before(V.t), 'ゆうべ（きのう）'], [V.t, '今日']].map(function (x) { return '<button data-day="' + x[0] + '" aria-pressed="' + (d === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>'
      + l.map(function (k) { var p = V.p[k], z = st(p, d), sent = (V.vo || []).some(function (x) { return x[1] === 'oya' && x[2] === k && x[4] === V.t; }); return '<div class="shr"><div class="shw1"><i>' + esc(p.h[1]) + '</i><b>' + esc(who(k)) + '</b><small>' + esc(p.h[0]) + '</small>' + (z === 'm' && k !== 'dad2' ? '<button class="shy" data-y="' + esc(k) + '"' + (sent ? ' disabled>📣 送りました' : ask === k ? '>もう一度押すと送る' : '>📣 もうちょっと！') + '</button>' : '') + '</div><div class="shm4">' + SM.map(function (m) { return '<button data-v="' + m[0] + '" data-p="' + esc(k) + '" class="v' + m[0] + '" aria-pressed="' + (z === m[0]) + '"><i>' + m[1] + '</i>' + m[2] + '</button>'; }).join('') + '</div></div>'; }).join('')
      + (D ? '<div class="shr"><div class="shw1"><i>📖</i><b>お父さん</b><small>勉強は自動で付きます。ゆうべ：' + ({ o: 'できた ✓', r: '休み', m: 'まだ' }[D.s] || '記録待ち') + '</small></div></div>' : '')
      + (f ? '<p class="shk">家族で建てている建物：' + Math.round(f.p * 100) + '%' + (f.n ? '（完成 ' + f.n + 'つ）' : '') + '</p>' : '') + voices() + '</div>';
  }
  function voices() { var l = (V.vo || []).filter(function (x) { return VO[x[3]]; }).slice(-6).reverse(); return l.length ? '<div class="shvo"><b>届いた声</b><ul>' + l.map(function (x) { return '<li><span>' + esc(who(x[1])) + ' → ' + esc(who(x[2])) + '</span><b>' + VO[x[3]] + '</b><small>' + (x[2] === 'dad' ? '' : x[5] === 'u' ? '返事：うん！' : x[5] === 'z' ? '返事：あとで' : x[5] ? '見ました' : 'まだ開いていません') + '</small></li>'; }).join('') + '</ul></div>' : ''; }
  function body() {
    var k = pid(), p = V.p[k], h = '';
    if (sel === 'dad' && V.p.dad2 && V.p.dad2.h) h += '<div class="r2 shs">' + [['dad', '📖 勉強'], ['dad2', V.p.dad2.h[1] + ' ' + V.p.dad2.h[0]]].map(function (x) { return '<button data-s="' + x[0] + '" aria-pressed="' + (sub === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>';
    if (k === 'dad') {
      h += '<div class="shn"><i>📖</i><b>一級建築士の勉強</b></div>' + (p ? '<p class="shk">' + p.n + '日勉強しました。</p>' : '') + '<p class="sub">一問一答を解いた日か、10分以上勉強した日に、自動で付きます。' + (p ? 'お子さんの iPad に出るのは、前の日までの分です。' : 'まだ、勉強の記録とつながっていません。') + '</p>' + three(V.look);
      if (!(V.p.dad2 && V.p.dad2.h)) h += edit ? form('dad2') : '<button data-e="1" class="she">ほかの習慣を足す（足したい時だけ）</button>'; return h;
    }
    if (p && p.h) {
      h += '<div class="shn"><i>' + esc(p.h[1]) + '</i><b>' + esc(p.h[0]) + '</b></div>' + '<p class="shk">' + (WH[p.w] ? '「' + WH[p.w] + '」に、' : '') + p.n + '日できました。' + (k !== 'dad2' && p.w == null ? 'いつやるかは、お子さんが iPad で選びます。' : '') + '</p>';
      return h + (edit ? form(k) : '<button data-e="1" class="she">習慣を変える・やめる</button>');
    }
    if (p && p.c.length > 1 && !edit) return h + '<p><b>' + p.c.map(function (c) { return esc(c[1] + ' ' + c[0]); }).join('<br>') + '</b></p><p class="sub">iPad のはじめの画面で、お子さんが絵を1つ押すと始まります。</p><button data-e="1" class="she">候補を変える</button>';
    return h + form(k);
  }
  // 勉強の3行（中継の 勉強.gs の beLook_）。今日の分は夜8時から
  function three(x) { return x ? '<ul class="sh3"><li><span>今日の勉強</span><b>' + (x.open ? x.n + '問' : x.rest ? '休み' : '夜に出ます') + '</b></li><li><span>この7日で勉強した日</span><b>' + x.wk.filter(function (y) { return y === 'ok'; }).length + '日</b></li><li><span>できるようになった問題</span><b>' + x.f + '問</b></li></ul>' : ''; }
  // 建物は、街に少ない物が自動で入る。変えたい時だけ、ここで変える
  function kinds() { var f = V.fam; return f && f.of ? '<details class="shd"' + (dt ? ' open' : '') + '><summary>建てている物を変える</summary><div class="r3 shb">' + f.of.map(function (x) { return '<button data-b="' + x + '" aria-label="この建物を建てる"><img src="../asobu/img/shu/' + x + '.webp" alt=""></button>'; }).join('') + '</div></details>' : ''; }
  function form(k) {
    var l = list(k), n = l.filter(function (x) { return on[x[0]]; }).length, one = k === 'dad2', p = V.p[k];
    return '<div class="shf"><b>' + (one ? '足したい習慣を1つ選ぶ' : 'まだできていないことを選ぶ（勉強以外）') + '</b><div class="shl">' + l.map(function (x, i) { return '<button data-c="' + i + '" aria-pressed="' + !!on[x[0]] + '">' + esc(x[1] + ' ' + x[0]) + '</button>'; }).join('') + '</div>'
      + '<form class="shw"><input id="shin" maxlength="14" autocomplete="off" placeholder="自分で書く（名前は書かない）" aria-label="習慣を自分で書く"><button>足す</button></form>' + '<div class="shi" role="group" aria-label="絵を選ぶ">' + PIC.map(function (x) { return '<button data-i="' + x + '" aria-pressed="' + (pic === x) + '">' + x + '</button>'; }).join('') + '</div>'
      + '<p class="sub">' + (n === 0 ? '1つ以上押してください。' : n === 1 ? (one ? '「できた」は、家族が押します。' : '1つだけなら、すぐに始まります。') : n + 'つあるので、お子さんが iPad で絵を見て1つ選びます。') + '</p><button data-go="1" class="shgo"' + (n ? '' : ' disabled') + '>' + (n > 1 ? 'この' + n + 'つから選んでもらう' : 'この習慣で始める') + '</button>'
      + (edit ? '<div class="r2">' + (p && p.h ? '<button data-stop="1">' + (stop ? '本当にやめる（街は残ります）' : 'この習慣をやめる') + '</button>' : '') + '<button data-e="0">もどる</button></div>' : '') + '</div>';
  }
  function draw() {
    if (!box || off) return; var l = kids(), r = root.Rimo && Rimo.sel ? Rimo.sel() : ''; if (r !== top) { top = r; if (r && r !== 'all' && r !== sel && !edit) { sel = r; sub = 'dad'; err = ''; } } if (!l.length) { box.hidden = true; return; } box.hidden = false;
    // 初めの1回は、中継が勉強の記録を読むので10秒ほどかかる。待っている事が分かるように出す
    if (!V) { var w = '<div class="rg"><b>家族のきょう（習慣）</b><p class="' + (miss ? 'ng" role="alert' : 'sub" role="status') + '">' + (miss ? '読みこめませんでした。30秒ごとに、自動でもう一度見に行きます。' : '読みこんでいます…（10秒ほどかかります）') + '</p></div>'; if (w !== was) box.innerHTML = was = w; return; }
    if (sel !== 'dad' && !l.some(function (k) { return k.key === sel; })) sel = l[0].key;
    var tabs = '<div class="rk" role="group" aria-label="だれの習慣か">' + l.concat({ key: 'dad', label: 'お父さん' }).map(function (k) { return '<button data-r="' + esc(k.key) + '" aria-pressed="' + (k.key === sel) + '">' + esc(k.label) + '</button>'; }).join('') + '</div>', h = '<div class="rg"><b>家族のきょう（習慣）</b>' + (err ? '<p class="ng" role="alert">' + esc(err) + '</p>' : '') + today() + '<b class="shh">習慣を決める・変える</b>' + tabs + '<div class="shx">' + body() + '</div>' + kinds() + '</div>', c = V.cl;
    var a = box.querySelector('.sha'); if (!a) { box.innerHTML = '<div class="sha"></div><div class="shv"><canvas role="img" aria-label="家族の街"></canvas><p class="shcl"></p></div>'; a = box.querySelector('.sha'); }
    if (h !== was && !(a.contains(document.activeElement) && document.activeElement.id === 'shin' && document.activeElement.value)) a.innerHTML = was = h;
    box.querySelector('.shv').hidden = !V.l.length; box.querySelector('.shcl').textContent = c.t ? 'お父さんへの拍手 👏 今日 ' + c.n + '・全部で ' + c.t : ''; town();
  }
  function town() {
    var cv = box.querySelector('canvas'); if (!V.l.length || !root.ShuMachi) return; if (!ART) { ART = {}; fetch('../asobu/data/art.json').then(function (r) { return r.json(); }).then(function (a) { ART = a; town(); }, function () { }); }
    M = M || ShuMachi.make({ dir: '../asobu/img/shu/', v: '', pic: function (id) { var s = ART.starters && ART.starters[id], u = s ? s.idle : ART.kid && /^k/.test(id) ? ART.kid.idle.replace('{id}', id).replace('{s}', 1) : ART.monster ? ART.monster.smile.replace('{id}', id) : ''; return u ? { idle: '../asobu/' + u, flip: !s } : null; } }); M.onload = function () { clearTimeout(M.w); M.w = setTimeout(town, 80); };
    M.draw(cv, V.l.map(function (e) { return e.slice(0, 5).concat(e[5] === 'fam' && e[2] < W ? 'me' : e[5] === 'dad' ? 'dad' : ''); }), { f: V.fam ? 0.1 + 0.9 * V.fam.p : null, t: 9000, still: true, day: Math.floor(Date.now() / 864e5) });
  }
  async function send(fn, x) { if (busy) return; busy = true; no++; box.classList.add('wait'); if (navigator.vibrate) navigator.vibrate(20); try { V = await O.call(fn, [x]); edit = stop = false; on = {}; pic = ''; err = ''; } catch (e) { console.error(e); err = /BUSY/.test(e && e.message) ? '混み合っていて、送れていません。もう一度押してください。' : '送れていません。スマホの電波を確かめて、もう一度押してください。'; } busy = false; box.classList.remove('wait'); was = ''; draw(); if (root.Rimo && Rimo.draw) Rimo.draw(); }
  function tap(e) {
    var b = e.target.closest('button'), s = b && b.dataset, k = pid(); if (!b || busy) return; if (b.closest('form')) return;
    if (s.r) { sel = s.r; sub = 'dad'; edit = stop = false; err = ''; on = {}; pic = ''; was = ''; } else if (s.s) { sub = s.s; edit = false; on = {}; } else if (s.day) { day = s.day; dat = Date.now(); dvt = V.t; ask = ''; if (root.Rimo) Rimo.draw(); } else if (s.v) return ask = '', mark(s.p, s.v === st(V.p[s.p], dy()) ? '' : s.v); else if (s.y) { if (ask !== s.y) { ask = s.y; return draw(); } ask = ''; return mark(s.y, 'm', 1); } else if (s.b) return send('shSet', { pid: 'dad', k: s.b });
    else if (s.e) { edit = s.e === '1'; stop = false; err = ''; on = {}; if (edit && V.p[k] && !V.p[k].h) V.p[k].c.forEach(function (c) { on[c[0]] = 1; }); } else if (s.i) { pic = pic === s.i ? '' : s.i; [].forEach.call(box.querySelectorAll('.shi button'), function (x) { x.setAttribute('aria-pressed', String(x.dataset.i === pic)); }); return; }
    else { var f = sel === 'dad' ? 'dad2' : k, l = list(f); if (s.c) { var t = l[s.c][0], v = !on[t]; if (f === 'dad2') on = {}; if (!v) delete on[t]; else if (Object.keys(on).length < 6) on[t] = 1; } if (s.go) { var c = l.filter(function (x) { return on[x[0]]; }); if (c.some(function (x, i) { return c.some(function (y, j) { return j < i && y[1] === x[1]; }); })) { err = '同じ絵の候補があります。お子さんは絵で選ぶので、絵を選んでから、同じ言葉をもう一度書いて足してください。'; return draw(); } return send('shSet', { pid: f, c: c }).then(function () { if (f === 'dad2') sub = 'dad2'; draw(); }); } if (s.stop && !stop) { stop = true; return draw(); } if (s.stop) return send('shSet', { pid: f, c: [] }).then(function () { sub = 'dad'; draw(); }); }
    draw();
  }
  // 開いたままで日付が変わっていたら、先に読み直す（きのうの日付に「今日」と付けないように）
  function late() { return V && new Date(Date.now() + 324e5).toISOString().slice(0, 10) !== V.t; }
  async function mark(k, v, call) { if (late()) { await look(); err = '日付が変わったので、読み直しました。もう一度押してください。'; was = ''; return draw(); } return send('shDo', { pid: k, day: dy(), v: v, on: v === 'o' || v === 't' ? 1 : 0, call: call || 0 }); }
  function add(e) { e.preventDefault(); var i = box.querySelector('#shin'), t = clean(i.value), f = sel === 'dad' ? 'dad2' : pid(); if (!t) return; keep(f, [t, pic || ic(t)]); if (f === 'dad2') on = {}; if (Object.keys(on).length < 6) on[t] = 1; i.value = ''; i.blur(); pic = ''; was = ''; draw(); }
  // 中継がまだ新しくない時は、何も出さない。見に行っている間に「できた」を押したら、見に行った方の返事を捨てる（no）
  async function look() { if (busy || off || document.hidden || document.getElementById('top').hidden && V) return; var me = ++no; try { var v = await O.call('shSee', []); if (me !== no) return; V = v; miss = false; } catch (e) { miss = true; if (/使えない|KEY_NG|NG_FN/.test(e && e.message)) { off = true; box.hidden = true; } } draw(); if (root.Rimo && Rimo.draw) Rimo.draw(); }
  X.start = function (el, o) { box = el; O = o; el.hidden = true; el.addEventListener('click', tap); el.addEventListener('submit', add); el.addEventListener('toggle', function (e) { dt = e.target.open; }, true); root.addEventListener('resize', draw); look(); setInterval(look, 30000); setInterval(function () { if (root.Rimo && Rimo.sel && Rimo.sel() !== top || !V && !off && box.hidden) draw(); }, 300);   // 上のリモコンで1人を選んだら、ここも同じ子にする
    document.addEventListener('visibilitychange', function () { if (!document.hidden) look(); }); };
  // 上のリモコンの1画面目に出す「できた」のボタン。どの日の分かは X.day（習慣が始まっている子だけ）
  X.tiles = function () { return off ? [] : !V ? null : kids().filter(function (k) { return V.p[k.key] && V.p[k.key].h; }).map(function (k) { var p = V.p[k.key]; return { key: k.key, label: k.label, name: p.h[0], pic: p.h[1], on: /[ot]/.test(st(p, dy())), busy: QP.indexOf(k.key) >= 0 }; }); };
  X.day = function () { return !V ? '習慣' : dy() === V.t ? '今日' : 'ゆうべ'; };
  // 続けて何人分押しても、押した順に送る
  var QP = [];
  function next() { if (!QP.length) return; if (busy) return void setTimeout(next, 300); var k = QP[0], p = V && V.p[k]; if (!p) { QP.shift(); return next(); } mark(k, /[ot]/.test(st(p, dy())) ? '' : 'o').then(function () { QP.shift(); if (O.say) O.say(err); if (root.Rimo) Rimo.draw(); next(); }); }
  X.press = function (k) { if (!V || QP.indexOf(k) >= 0) return; QP.push(k); if (QP.length === 1) next(); };
  X.ok = function () { return !off; };
  X.pick = function (k) { sel = k; sub = 'dad'; edit = stop = false; err = ''; on = {}; pic = ''; was = ''; draw(); };   // ＋を押した子の街を開く
  X.draw = draw;
})(typeof window === 'undefined' ? globalThis : window);
