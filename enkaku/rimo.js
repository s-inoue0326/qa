// 親のリモコン（2026-12-28、本人依頼「何かリモコンのような一画面でいろいろ操作ができるように」「即座に子供のページに反映」）。親の画面のいちばん初めに出る
// ・1回押すと、すぐ送る。届くまでは「送っています」、iPad から返事が来たら「届きました」、15秒返事が無ければ「届いていません」
// ・送るのは、止める・終わる時間・音・おしまい・おやすみの時刻 の合図だけ。名前はこの端末の中だけ（localStorage の qa_mm_na）
// ・終わりは「あと何分」でも「何時何分まで」でも。終わった時の言葉は、選ぶか打つ（前に使った言葉は残る）
// o＝{ kids(): [{ key, label, on: いま開いているか, place, sig: 今の合図, ack: 届いた番号, seq: 送った番号, at: 送った時刻 }], send(keys, 合図), shi(): しせいのボタンを出すか, keep([端末], 変えた物): 家族のスマホへも送る }
(function (root) {
  'use strict';
  var MIN = [5, 10, 15, 30], END = [1020, 1050, 1080, 1110, 1140, 1170, 1200, 1230, 1260], LATE = 30000, WORD = ['ほいくえんの じゅんび', 'がっこうの じゅんび', 'ごはん', 'おふろ', 'ねる じかん'], KEY = 'qa_rimo_w', CF = 'qa_rimo_c', sel = 'all', O = null, box = null, NOW = function () { return Date.now(); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ic(p) { return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; }
  var I = { good: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3 12a5.500 5.500 0 0 1 9-6.500A5.500 5.500 0 0 1 21 12z" fill="#ffb3c4"/></svg>', stop: ic('<path d="M20 14.500A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10.500z"/>'), go: ic('<path d="M7 4.500l12 7.500-12 7.500z" fill="currentColor"/>'), end: ic('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'), clock: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>') };
  var SHI = [['near', '顔が近い', ic('<path d="M17 4v16M21 4v16M17 4h4M17 20h4"/><circle cx="8" cy="9" r="4.500"/><path d="M3 20q0-5 5-5t5 5"/>')], ['back', '背中が丸い', ic('<circle cx="15" cy="6" r="3"/><path d="M12 8Q5 10 7 20h9M10 13l7 2"/>')], ['lie', '寝ころぶ', ic('<circle cx="5" cy="13" r="2.800"/><path d="M9 15h11M9 15l5-4M2 20h20"/>')]];
  function mem() { try { var o = JSON.parse(localStorage.getItem(KEY)) || {}; return { l: Array.isArray(o.l) ? o.l : [], w: o.w || WORD[0] }; } catch (e) { return { l: [], w: WORD[0] }; } }
  function clean(v) { return String(v || '').replace(/[<>&"'\n]/g, '').trim().slice(0, 20); }
  function word(v) { var m = mem(); v = clean(v); if (!v) return; if (sel === 'all') m.w = v; if (WORD.indexOf(v) < 0) m.l = [v].concat(m.l.filter(function (x) { return x !== v; })).slice(0, 6); try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { } }
  function hm(t) { var d = new Date(t); return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  // 「9:10」→ 次に来るその時刻。もう過ぎていれば null（あしたの分と取りちがえないため）
  function clock(v, t) { var m = /^(\d{1,2}):(\d\d)$/.exec(v || ''), d = new Date(t); if (!m) return null; d.setHours(+m[1], +m[2], 0, 0); return d.getTime() > t ? d.getTime() : null; }
  // 1人の様子を1行で。c＝色（ok・wait・ng・off）
  function state(k, t) {
    if (k.seq > k.ack && t - k.at < LATE) return { c: 'wait', s: '送っています…（10秒ほどかかります）' };
    if (k.seq > k.ack && k.on) return { c: 'ng', s: 'まだ届いていません。iPadの画面を見てください' };
    var g = k.sig || {}, m = g.until ? Math.ceil((g.until - t) / 60000) : 0; if (!k.on) return { c: 'off', s: live(g, t) || g.end || m > 0 ? '閉じています。次に開いた時に効きます' : '今は遊んでいません' };
    return { c: 'ok', s: rest(k, t) ? 'しずめる画面です（' + hm(g.stop) + 'まで）' : k.st === 'end' ? 'おしまいの画面です' : g.end ? '区切りで終わります' : (k.place || '遊んでいます') + (g.until ? m > 0 ? '・' + hm(g.until) + 'まで（あと' + m + '分）' : '・区切りで終わります' : '') };
  }
  function live(g, t) { return !!g.stop && t < g.stop; }                       // stop＝自動で戻る時刻
  // 子どもが自分で「つづきから」を押した後は、合図が残っていても、もう遊んでいる（st＝iPad が知らせた様子）
  function rest(k, t) { return live(k.sig || {}, t) && !(k.on && k.seq <= k.ack && t - k.at > 15000 && k.st && k.st !== 'stop'); }
  // 先に「つづける」を押しても「おちつけた」が残るように、しずめる画面を出した時刻を覚える
  function last(o) { try { if (o) localStorage.setItem('qa_rimo_g', JSON.stringify(o)); return o || JSON.parse(localStorage.getItem('qa_rimo_g')) || {}; } catch (e) { return {}; } }
  // 「おちつけた」を出すか。しずめる画面を出してから30分、1日1回
  function can(k, t) { var g = k.sig || {}; return (!!g.stop && t < g.stop + 1200000 || t - (last()[k.key] || 0) < 1800000) && !(g.shi === 'good' && g.shiAt && day(g.shiAt) === day(t)); }
  function mm(m) { return Math.floor(m / 60) + ':' + ('0' + m % 60).slice(-2); }
  function day(t) { var d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function today(g, t) { var a = String(g.ytoday || '').split('/'); return a[0] === day(t) ? +a[1] : 0; }
  function opt(v, s, now) { return '<option value="' + v + '"' + (v === now ? ' selected' : '') + '>' + s + '</option>'; }
  function pick() { var l = O.kids(); return sel === 'all' ? l : l.filter(function (k) { return k.key === sel; }); }
  function same(l, f) { var v = l.length ? f(l[0].sig || {}) : undefined; return l.every(function (k) { return f(k.sig || {}) === v; }) ? v : undefined; }
  // お子さんごとの覚え書き（この端末の中だけ）：m＝終わる時間のボタンの分数、w＝終わったら出す言葉、p＝終わった後もピアノは開ける。みんなで決めた物は all、1人だけ変えた物はその端末の番号の所
  function cfg() { try { var o = JSON.parse(localStorage.getItem(CF)); return o && o.all ? o : { all: {} }; } catch (e) { return { all: {} }; } }
  function val(k, f) { var c = cfg(), x = c[k] && f in c[k] ? c[k][f] : c.all[f]; return x !== undefined ? x : f === 'm' ? MIN : f === 'w' ? mem().w : 0; }
  function keep(f, v) { var c = cfg(); if (sel === 'all') { Object.keys(c).forEach(function (k) { delete c[k][f]; }); c.all[f] = v; } else { c[sel] = c[sel] || {}; c[sel][f] = v; } try { localStorage.setItem(CF, JSON.stringify(c)); } catch (e) { } if (O.keep) { var x = {}; x[f] = v; O.keep(pick().map(function (k) { return k.key; }), x); } }
  function one(l, f) { var a = l.map(function (k) { return JSON.stringify(val(k.key, f)); }); return a.every(function (x) { return x === a[0]; }) ? val(l.length ? l[0].key : 'all', f) : undefined; }
  function sayOf(k) { return clean(val(k, 'w')).slice(0, 19) + (val(k, 'p') ? '♪' : ''); }   // ♪＝終わった後もピアノは開ける（iPad の画面には出ない）
  // 遊べる時間（朝・昼・夕方）。[[始まり, 終わり] か null を3つ] を確かめる。だめなら、直す所を書いた文を返す
  var NAME = ['朝', '昼', '夕方'], FIRST = [[360, 480], [720, 780], [960, 1080]];
  function check(d) {
    var e = -1, last = ''; if (!d.some(Boolean)) return '1つは入れてください。'; for (var i = 0; i < 3; i++) { var w = d[i]; if (!w) continue; if (!(w[0] >= 0 && w[1] >= 0)) return NAME[i] + 'の時刻を入れてください。'; if (w[0] < 240) return NAME[i] + 'の始まりは、4:00より後にしてください。'; if (w[1] <= w[0]) return NAME[i] + 'の終わりは、始まりより後にしてください。'; if (w[0] < e) return NAME[i] + 'の始まりは、' + last + 'の終わり（' + mm(e) + '）より後にしてください。'; e = w[1]; last = NAME[i]; } return '';
  }
  function min(v) { var m = /^(\d{1,2}):(\d\d)/.exec(v || ''); return m ? +m[1] * 60 + +m[2] : NaN; }
  function frames(d) { return d.map(function (w, i) { return w ? '<span><small>' + NAME[i] + '</small>' + mm(w[0]) + '〜' + mm(w[1]) + '</span>' : ''; }).join(''); }
  function preview(l) {
    var w = one(l, 'w'); if (w === undefined) return '<p class="pv"><span>言葉は、お子さんごとに決めた物が出ます。</span></p>'; w = clean(w); var R = root.Rimocon, s = R ? R.words({ say: w }) : w; return '<p class="pv">' + (R && R.pic ? R.pic(w) : '') + '<span>時間になると、「' + esc(s) + '」と画面に出て、声でも言います。</span></p>';
  }
  var edit = '', part = [], old = [];
  function put(i, h) { var b = part[i]; if (h === old[i] || b.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName)) return; b.innerHTML = old[i] = h; }   // 時刻や言葉を選んでいる間は、描き直さない
  function draw() {
    var all = O.kids(), t = NOW(); if (sel !== 'all' && !all.some(function (k) { return k.key === sel; })) { sel = 'all'; shut(); } var l = pick(), stop = l.length && l.every(function (k) { return rest(k, t); }), end = l.length && l.every(function (k) { return k.sig && (k.sig.end || k.sig.until && k.sig.until <= t); }), run = l.some(function (k) { return k.sig && k.sig.until > t; }), vol = same(l, function (g) { return g.vol || 'norm'; }), ye = same(l, function (g) { return 'yend' in g ? g.yend : 1080; }), yt = same(l, function (g) { return today(g, t); });
    var ms = one(l, 'm') || MIN, w = one(l, 'w'), p = one(l, 'p'), wk = same(l, function (g) { return JSON.stringify(g.waku && g.waku.d || 0); }), L = mem().l.concat(WORD); if (w && L.indexOf(w) < 0) L.unshift(w);
    put(0, '<div class="rk" role="group" aria-label="だれのiPadか">' + [{ key: 'all', label: 'みんな' }].concat(all).map(function (k) { return '<button data-r="' + esc(k.key) + '" aria-pressed="' + (k.key === sel) + '">' + esc(k.label) + '</button>'; }).join('') + '</div>'
      + '<ul class="rs" role="status">' + l.map(function (k) { var z = state(k, t); return '<li class="' + z.c + '"><i></i><b>' + esc(k.label) + '</b><span>' + z.s + '</span></li>'; }).join('') + '</ul>'
      + '<button class="rb stop' + (stop ? ' go' : '') + '" data-x="' + (stop ? 'go' : 'stop') + '">' + (stop ? I.go + '<span>つづける<small>しずめる画面を終わりにして、続きから遊びます</small></span>' : I.stop + '<span>気持ちをしずめる<small>赤い玉の静かな画面になります。<br>終わると、続きから遊べます</small></span>') + '</button>'
      + l.filter(function (k) { return can(k, t); }).map(function (k) { return '<button class="rb good" data-g="' + esc(k.key) + '">' + I.good + '<span>' + (all.length > 1 ? esc(k.label) + '：' : '') + 'おちつけた<small>仲間がほめて、ハートが少しふえます</small></span></button>'; }).join('')
      + '<div class="rg"><div class="rh"><b>終わる時間（押すとすぐ開始）</b><button data-e="m" aria-expanded="' + (edit === 'm') + '">分数を変える</button></div><div class="r5">' + ms.map(function (m) { return '<button data-m="' + m + '"><small>あと</small>' + m + '<small>分</small></button>'; }).join('') + '<label class="tm"><small>時刻で</small>' + I.clock + '<input type="time" aria-label="終わる時刻"></label></div>' + (run ? '<div class="r3"><button data-p="-5">−5分</button><button data-p="5">＋5分</button><button data-p="0">取り消す</button></div>' : '') + '</div>');
    put(2, '<div class="rg"><label class="wd"><span>終わったら出す言葉</span><select data-w aria-label="終わったら出す言葉">' + (w === undefined ? '<option value="">それぞれの言葉</option>' : '') + L.map(function (x) { return '<option' + (x === w ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '<option value="+">＋ 言葉を打つ</option></select></label>' + preview(l)
      + '<button class="tg" data-t="p" role="switch" aria-checked="' + (p === undefined ? 'mixed' : !!p) + '"><i></i><span>終わった後も、ピアノは開ける</span></button></div>'
      + '<button class="rb end" data-x="' + (end ? 'back' : 'end') + '">' + I.end + '<span>' + (end ? 'やっぱり続ける' : '今日はおしまい') + '<small>' + (end ? 'もう一度遊べます' : '区切りで終わり、明日の朝まで遊べません') + '</small></span></button>'
      + (!O.shi || !O.shi() ? '' : '<div class="rg"><b>しせいの声かけ（親が押したとは出ません）</b><div class="r3 sh">' + SHI.map(function (s) { return '<button data-h="' + s[0] + '">' + s[2] + s[1] + '</button>'; }).join('') + '</div></div>')
      + '<div class="ln"><b>音</b><div class="r3">' + [['off', '消す'], ['low', '小さい'], ['norm', 'ふつう']].map(function (v) { return '<button data-v="' + v[0] + '" aria-pressed="' + (vol === v[0]) + '">' + v[1] + '</button>'; }).join('') + '</div></div>');
    var W = wk === undefined ? null : JSON.parse(wk), tds = '<select data-y="ytoday" aria-label="今日だけの終わりの時刻">' + (yt === undefined ? '<option value="">ばらばら</option>' : '') + opt(0, '今日も同じ', yt) + END.map(function (m) { return opt(m, '今日だけ ' + mm(m) + 'まで', yt); }).join('') + '</select>';
    put(3, '<div class="rg wk"><div class="rh"><b>遊べる時間</b><button data-e="w" aria-expanded="' + (edit === 'w') + '">' + (W === 0 ? '朝・昼・夕方に分ける' : '時刻を変える') + '</button></div>'
      + (W === null ? '<p class="fr"><span>お子さんごとに違います。名前を押すと見られます。</span></p>' : W ? '<p class="fr">' + frames(W) + '</p>' : '')
      + (W === 0 ? '<div class="r2"><select data-y="yend" aria-label="毎日のおやすみの時刻">' + (ye === undefined ? '<option value="">ばらばら</option>' : '') + END.map(function (m) { return opt(m, '毎日 ' + mm(m) + 'まで', ye); }).join('') + opt(0, '止めない', ye) + '</select>' + tds + '</div>' : W ? '<div class="nw"><span>今から開ける</span><div class="r3">' + [15, 30, 60].map(function (m) { return '<button data-n="' + m + '">' + m + '分だけ</button>'; }).join('') + '</div></div>' : '') + '</div>');
  }
  // 変える所。描き直さない別の箱に出す（打っている途中で消えないように）
  function shut() { edit = ''; if (part[1]) part[1].innerHTML = part[4].innerHTML = ''; }
  function open(k) {
    var was = edit; shut(); if (was === k) return draw(); edit = k; var l = pick(), who = sel === 'all' ? 'みんな' : (l[0] || {}).label, h = '<form class="ed" data-f="' + k + '"><b>' + esc(who) + 'の' + (k === 'm' ? 'ボタンの分数' : '遊べる時間') + '</b>';
    if (k === 'm') h += '<div class="r4">' + (one(l, 'm') || MIN).map(function (m) { return '<label><input type="number" inputmode="numeric" min="1" max="180" required value="' + m + '"><small>分</small></label>'; }).join('') + '</div>';
    else { var g = same(l, function (g) { return JSON.stringify(g.waku && g.waku.d || 0); }), d = g ? JSON.parse(g) : 0, z = function (v) { return ('0' + mm(v)).slice(-5); }; h += NAME.map(function (n, i) { var on = d ? !!d[i] : true, x = d && d[i] || FIRST[i]; return '<div class="wr"><label class="wn"><input type="checkbox"' + (on ? ' checked' : '') + '> ' + n + '</label><input type="time" aria-label="' + n + 'の始まり" value="' + z(x[0]) + '"><span>〜</span><input type="time" aria-label="' + n + 'の終わり" value="' + z(x[1]) + '"></div>'; }).join('') + '<p class="sub">この間だけ遊べます。使わない所は、✓を外してください。</p>'; }
    h += '<p class="er" role="alert"></p><div class="r2"><button type="button" data-e="' + k + '">やめる</button><button class="ok">これにする</button></div>' + (k === 'w' && d ? '<button type="button" data-off>朝・昼・夕方に分けるのをやめる</button>' : '') + '</form>';
    part[k === 'm' ? 1 : 4].innerHTML = h; draw(); part[k === 'm' ? 1 : 4].firstChild.scrollIntoView({ block: 'nearest' });
  }
  function submit(e) {
    e.preventDefault(); var f = e.target, i = [].slice.call(f.querySelectorAll('input')); if (document.activeElement) document.activeElement.blur();
    if (f.dataset.f === 'm') { keep('m', i.map(function (x) { return Math.max(1, Math.min(180, Math.round(+x.value) || 5)); }).sort(function (a, b) { return a - b; })); shut(); return draw(); }
    var d = [0, 3, 6].map(function (n) { return i[n].checked ? [min(i[n + 1].value), min(i[n + 2].value)] : null; }), er = check(d); if (er) { f.querySelector('.er').textContent = er; return; } shut(); go({ w: d });
  }
  // 押したボタン → 送る合図（変わる所だけ）。t＝今
  function sig(d, k, t) {
    var g = k.sig || {}; if (d.at) return { until: d.at, from: t, say: d.say, end: 0 }; if (d.m) return { until: t + d.m * 60000, from: t, say: d.say, end: 0 }; if (d.p) return +d.p ? { until: Math.max(t + 60000, (g.until || t) + d.p * 60000), from: g.from || t } : { until: 0 }; if (d.v) return { vol: d.v }; if (d.y === 'yend') return { yend: +d.val }; if (d.y) return { ytoday: day(t) + '/' + d.val };
    if ('w' in d) return { waku: d.w ? { d: d.w } : 0 }; if (d.n) { var n = new Date(t); return { waku: { d: g.waku.d, now: day(t) + '/' + Math.min(1440, n.getHours() * 60 + n.getMinutes() + +d.n) } }; } if (d.g) return { shi: 'good', stop: 0 }; if (d.h) return { shi: d.h }; if (d.s) return { say: d.say };
    return { stop: { stop: t + 600000 }, go: g.end || g.until && g.until <= t ? { stop: 0, end: 0, until: 0 } : { stop: 0 }, end: { end: 1, stop: 0, until: 0, say: d.say }, back: { end: 0, until: 0 } }[d.x];
  }
  function go(d) { var t = NOW(), l = d.g ? O.kids().filter(function (k) { return k.key === d.g; }) : pick(); if (!l.length) return; if (navigator.vibrate) navigator.vibrate(20); if (d.x === 'stop' || d.g) { var m = last(); l.forEach(function (k) { m[k.key] = d.g ? 0 : t; }); last(m); } O.send(l.map(function (k) { return { key: k.key, sig: sig(Object.assign({ say: sayOf(k.key) }, d), k, t) }; })); draw(); }
  function tap(e) {
    var b = e.target.closest('button'), s; if (!b || b.classList.contains('ok')) return; s = b.dataset; if (s.r) { sel = s.r; shut(); return draw(); } if (s.e) return open(s.e); if ('off' in s) { shut(); return go({ w: 0 }); }
    if (s.t) { keep('p', one(pick(), 'p') ? 0 : 1); return go({ s: 1 }); } go(s);
  }
  function pickd(e) {
    var x = e.target, v = x.value; if (x.dataset.y) { x.blur(); if (v !== '') go({ y: x.dataset.y, val: v }); return; } if (!('w' in x.dataset)) return;
    x.blur(); if (v === '+') v = prompt('終わったら出す言葉（19字まで。名前は書かないでください）', ''); v = clean(v).slice(0, 19); if (v) { word(v); keep('w', v); } old = []; draw(); if (v && pick().some(function (k) { return k.sig && (k.sig.until || k.sig.end); })) go({ s: 1 });   // 時計が出た後に変えても、その言葉にする
  }
  // 時刻は、決め終わって欄を離れた時に送る（回している途中では送らない）
  function left(e) { var x = e.target, v = x.type === 'time' && x.closest('.tm') && x.value, a; if (!v) return; a = clock(v, NOW()); x.value = ''; old = []; if (a) go({ at: a }); else if (O.say) O.say(v + ' は、もう過ぎています。'); setTimeout(draw, 0); }
  // 家族のスマホへ渡す・受け取る覚え書き
  function out(k) { return { m: val(k, 'm'), w: val(k, 'w'), p: val(k, 'p') }; }
  function take(o) { var c = { all: {} }; Object.keys(o).forEach(function (k) { var x = o[k] || {}, r = c[k] = {}; if (Array.isArray(x.m) && x.m.length === 4 && x.m.every(function (m) { return m >= 1 && m <= 180; })) r.m = x.m; if (clean(x.w)) r.w = clean(x.w).slice(0, 19); r.p = x.p ? 1 : 0; }); try { localStorage.setItem(CF, JSON.stringify(c)); } catch (e) { } }
  // 家族のスマホとそろえる（onaji.js）。mine＝この端末で親が決めてある物だけ（初めの値は入れない）、put＝届いた物を入れる
  function mine(k) { var c = cfg(), o = {}; ['m', 'w', 'p'].forEach(function (f) { var x = c[k] && f in c[k] ? c[k][f] : c.all[f]; if (x !== undefined) o[f] = x; }); return o; }
  function put1(k, o) { var c = cfg(), x = c[k] = c[k] || {}, n = false; ['m', 'w', 'p'].forEach(function (f) { if (f in o && JSON.stringify(x[f]) !== JSON.stringify(o[f])) { x[f] = o[f]; n = true; } }); if (n) try { localStorage.setItem(CF, JSON.stringify(c)); } catch (e) { } }
  var X = { state: state, rest: rest, can: can, mine: mine, put: put1, sig: sig, clock: clock, check: check, out: out, take: take, sel: function () { return sel; }, start: function (el, o) { box = el; O = o; el.innerHTML = '<div></div><div></div><div></div><div></div><div></div>'; part = [].slice.call(el.children); el.addEventListener('submit', submit); el.addEventListener('click', tap); el.addEventListener('change', pickd); el.addEventListener('focusout', left); draw(); setInterval(draw, 1000); }, draw: draw };
  if (typeof module !== 'undefined') module.exports = X; else root.Rimo = X;
})(typeof window === 'undefined' ? globalThis : window);
