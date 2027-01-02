// 親のリモコン（2026-12-28、本人依頼「何かリモコンのような一画面でいろいろ操作ができるように」「即座に子供のページに反映」）。親の画面のいちばん初めに出る
// ・1回押すと、すぐ送る。届くまでは「送っています」、iPad から返事が来たら「届きました」、15秒返事が無ければ「届いていません」
// ・送るのは、止める・終わる時間・音・おしまい・おやすみの時刻 の合図だけ。名前はこの端末の中だけ（localStorage の qa_mm_na）
// ・終わりは「あと何分」でも「何時何分まで」でも。終わった時の言葉は、選ぶか打つ（前に使った言葉は残る）
// o＝{ kids(): [{ key, label, on: いま開いているか, place, sig: 今の合図, ack: 届いた番号, seq: 送った番号, at: 送った時刻 }], send(keys, 合図), shi(): しせいのボタンを出すか, keep([端末], 変えた物): 家族のスマホへも送る }
(function (root) {
  'use strict';
  var MIN = [5, 10, 15, 30], END = [1020, 1050, 1080, 1110, 1140, 1170, 1200, 1230, 1260], LATE = 30000, WORD = ['ほいくえんの じゅんび', 'がっこうの じゅんび', 'ごはん', 'おふろ', 'ねる じかん'], KEY = 'qa_rimo_w', CF = 'qa_rimo_c', sel = 'all', O = null, box = null, NOW = function () { return Date.now(); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  if (typeof module !== 'undefined') { require('./rimo_e.js'); root.Rimocon = root.Rimocon || require('../asobu/js/rimocon.js'); } var E = root.RimoE, I = E.I, SHI = [['near', '近い'], ['back', '背中'], ['lie', '寝ころび']];
  function mem() { try { var o = JSON.parse(localStorage.getItem(KEY)) || {}; return { l: Array.isArray(o.l) ? o.l : [], w: o.w || WORD[0] }; } catch (e) { return { l: [], w: WORD[0] }; } }
  function clean(v) { return String(v || '').replace(/[<>&"'\n]/g, '').trim().slice(0, 20); }
  function word(v) { var m = mem(); v = clean(v); if (!v) return; if (sel === 'all') m.w = v; if (WORD.indexOf(v) < 0) m.l = [v].concat(m.l.filter(function (x) { return x !== v; })).slice(0, 6); try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { } }
  function hm(t) { var d = new Date(t); return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  // 「9:10」→ 次に来るその時刻。もう過ぎていれば null（あしたの分と取りちがえないため）
  function clock(v, t) { var m = /^(\d{1,2}):(\d\d)$/.exec(v || ''), d = new Date(t); if (!m) return null; d.setHours(+m[1], +m[2], 0, 0); return d.getTime() > t ? d.getTime() : null; }
  // 1人の様子を1行で。c＝色（ok・wait・ng・off）
  function state(k, t) {
    if (k.seq > k.ack && t - (k.sent || k.at) < LATE) return { c: 'wait', s: '送っています…（10秒ほどかかります）' };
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
  // 前の日の「おしまい」「何分後に終わり」は、朝4時で無かった事にする（お子さん側の rimocon.js と同じ区切り）。old＝残っていた印。次に何か送る時に、中継の分も消す（go）
  function fresh(k, t) { var g = k.sig || {}, e = g.end ? k.at || g.at || t : g.until || 0, R = root.Rimocon; if (!e || !R || !R.morning || t < R.morning(e)) return k; return Object.assign({}, k, { sig: Object.assign({}, g, { end: 0, until: 0 }), st: k.on ? k.st : '', old: true }); }
  function kids() { var t = NOW(); return O.kids().map(function (k) { return fresh(k, t); }); }
  function pick() { var l = kids(); return sel === 'all' ? l : l.filter(function (k) { return k.key === sel; }); }
  function same(l, f) { var v = l.length ? f(l[0].sig || {}) : undefined; return l.every(function (k) { return f(k.sig || {}) === v; }) ? v : undefined; }
  // お子さんごとの覚え書き（この端末の中だけ）：m＝終わる時間のボタンの分数、w＝終わったら出す言葉（''＝空欄。「おしまいだよ」だけになる）、p＝終わった後もピアノは開ける。みんなで決めた物は all、1人だけ変えた物はその端末の番号の所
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
    var w = one(l, 'w'), R = root.Rimocon; if (w === undefined) return '<p class="pv"><span>お子さんごとに違います</span></p>'; w = clean(w); return '<p class="pv">' + (R && R.pic ? R.pic(w) : '') + '<span>「' + esc(R ? R.words({ say: w }) : w) + '」</span></p>';
  }
  // 押したボタンの印。送っている間は輪、届いたら✓（5秒）、届かなければ！
  var P = null;
  function mark(id) {
    if (!P || P.id !== id) return ''; var t = NOW(), l = kids().filter(function (k) { return P.l.indexOf(k.key) >= 0; }), c = l.map(function (k) { return state(k, t).c; }), z = c.indexOf('wait') >= 0 ? 'wait' : c.indexOf('ng') >= 0 ? 'ng' : l.every(function (k) { return k.seq <= k.ack; }) ? 'ok' : ''; if (!z && c.every(function (x) { return x === 'off' || x === 'ok'; })) z = 'later'; if (z === 'ok' || z === 'later') { P.t = P.t || t; if (t - P.t > 5000) { P = null; return ''; } } return z ? '<i class="mk ' + z + '">' + I[z] + '</i>' : '';
  }
  function tile(c, a, pic, txt, id, sub) { return '<button class="tl ' + c + '" ' + a + '>' + pic + '<b>' + txt + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</b>' + mark(id) + '</button>'; }
  // お子さんの札。絵＝いまの様子、右上＝送った合図が届いたか
  function chip(k, t) {
    var z = state(k, t), g = k.sig || {}, m = g.until && !g.end ? Math.ceil((g.until - t) / 60000) : 0, p = rest(k, t) ? 'calm' : g.end || k.st === 'end' || g.until && m <= 0 ? 'end' : k.on ? 'play' : 'off';
    var late = k.seq > k.ack, c = !late ? '' : !k.on ? 'later' : z.c === 'wait' || z.c === 'ng' ? z.c : '';   // later＝閉じている iPad。次に開いた時に効く
    return '<button data-r="' + esc(k.key) + '"' + (k.on ? '' : ' class="cl"') + ' aria-pressed="' + (k.key === sel) + '" aria-label="' + esc(k.label) + '。' + esc(z.s) + '">' + (m > 0 && p !== 'calm' ? E.pie(m) : I[p]) + '<b' + (String(k.label).length > 4 ? ' class="ln2"' : '') + '>' + esc(k.label) + '</b><small>' + (!k.on ? '閉じてる' : k.st === 'tasuke' && p === 'play' ? '<em style="font-style:normal;font-weight:800;color:#b3261e">見に行って</em>' : m > 0 ? 'あと' + m + '分' : '&nbsp;') + '</small>' + (c ? '<i class="mk ' + c + '">' + I[c] + '</i>' : '') + '</button>';
  }
  // ---- いっしょに解いた（「教えた」の印。iPad の側は ../asobu/js/oshi.js）---- 下から出る一覧。押した印は、番号ごとに「押した時こく」（外す時はマイナス）で送る
  var osd = null, osk = '', osh = '', ost = 0;
  function osl(k, t) { var m = k.sig && k.sig.os || {}; return (k.os || []).filter(function (e) { return day(e[1]) === day(t); }).map(function (e) { var v = m[e[0]]; if (v === e[5]) v = 0; return { p: v ? Math.abs(v) : 0, t: e[0], n: e[2], s: e[3], on: v ? v > 0 : !!(e[4] & 1), r: !!(e[4] & 2), now: !!(e[4] & 4), b: e[6] }; }); }   // e＝[だれの:番号, 番号, 言葉, 秒, 印など, 当て終わった合図, 何問前か]
  function sec(s) { return s < 60 ? s + '秒' : Math.floor(s / 60) + '分' + (s % 60 ? s % 60 + '秒' : ''); }
  function wait(L) { return Math.max.apply(null, [0].concat(L.map(function (e) { return e.p; }))); }   // まだ iPad が当てていない印の、いちばん新しい時こく
  // 札の印。一覧の下の文と、同じ物で決める
  function qmark(k, t) { var w = wait(osl(k, t)), z = !w ? '' : !k.on ? 'later' : t - w > LATE ? 'ng' : 'wait'; return z ? '<i class="mk ' + z + '">' + I[z] + '</i>' : mark('q' + k.key); }
  function odraw() {
    if (!osd || !osd.open) return; var t = NOW(), k = kids().filter(function (k) { return k.key === osk; })[0]; if (!k) return osd.close(); var L = osl(k, t), late = wait(L), h = '<h2>' + esc(k.label) + '：いっしょに解いた問題</h2><p>教えた問題を押すと印が付き、次の日にまた出ます。もう一度押すと外せます。</p><div>' + L.map(function (e) { return '<button data-t="' + e.t + '" aria-pressed="' + e.on + '"><i>' + I.issho + '</i><b>' + esc(e.n || (e.now ? 'いまの問題' : '問題')) + '</b><small>' + (e.now ? (e.n ? 'いまの問題<br> ' : '') + (k.on ? '考え中' : 'とちゅう') : e.b + 'つ前' + (e.s ? '<br> ' + sec(e.s) + (e.r ? 'で正解' : 'で答えた') : '')) + '</small></button>'; }).join('') + (L.length ? '' : '<p>今日の問題は、まだ届いていません。</p>') + '</div><div class="osf"><p class="st" role="status">' + (late ? !k.on ? 'iPadは閉じています。開いた時に届きます。' : t - late > LATE ? 'まだ届いていません。' : '送っています…' : '&nbsp;') + '</p><button class="cl">とじる</button></div>';
    if (h !== osh) { var a = document.activeElement, f = a && osd.contains(a) && a.dataset.t; osd.innerHTML = osh = h; if (f && (a = osd.querySelector('[data-t="' + f + '"]'))) a.focus(); }
  }
  function oshow(k) { if (!osd) { osd = document.createElement('dialog'); osd.id = 'osd'; osd.setAttribute('aria-label', 'いっしょに解いた問題'); osd.addEventListener('click', otap); document.body.appendChild(osd); } osk = k; osh = ''; ost = NOW(); osd.showModal(); odraw(); }
  function otap(e) {
    var b = e.target.closest('button'); var r = osd.getBoundingClientRect(); if (b && b.classList.contains('cl') || e.target === osd && e.detail && (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right)) return osd.close(); if (!b || !b.dataset.t) return; if (NOW() - ost < 500) { ost = NOW(); return; } /* 「しずめる」を急いで続けて押した時に、下から出た一覧の印が変わらないように */ var o = {}; o[b.dataset.t] = NOW() * (b.getAttribute('aria-pressed') === 'true' ? -1 : 1); go({ q: osk, os: o });
  }
  var hit = 0, edit = '', menu = '', part = [], old = [];
  function put(i, h) { var b = part[i]; if (h === old[i] || b.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName)) return; b.innerHTML = old[i] = h; }   // 時刻や言葉を選んでいる間は、描き直さない
  function draw() {
    odraw(); var all = kids(), t = NOW(); if (sel !== 'all' && !all.some(function (k) { return k.key === sel; })) { sel = 'all'; shut(); } var l = pick(), stop = l.length && l.every(function (k) { return rest(k, t); }), end = l.length && l.every(function (k) { return k.sig && (k.sig.end || k.sig.until && k.sig.until <= t); }), run = l.some(function (k) { return k.sig && k.sig.until > t; }), vol = same(l, function (g) { return g.vol === 'low' && g.vt ? (g.vt === 2 ? 'mini' : 'tiny') : g.vol || 'norm'; }), ye = same(l, function (g) { return 'yend' in g ? g.yend : 1080; }), yt = same(l, function (g) { return today(g, t); });
    var ms = one(l, 'm') || MIN, w = one(l, 'w'), p = one(l, 'p'), wk = same(l, function (g) { return JSON.stringify(g.waku && g.waku.d || 0); }), L = mem().l.concat(WORD); if (w && L.indexOf(w) < 0) L.unshift(w);
    var hl = O.habit ? O.habit() : [], hb = hl || [], R = root.Rimocon, to = sel === 'all' ? 'みんな' : (l[0] || {}).label;
    put(0, '<div class="rk" role="group" aria-label="だれのiPadか"><button data-r="all" aria-pressed="' + (sel === 'all') + '">' + I.all + '<b>みんな</b><small>&nbsp;</small></button>' + all.map(function (k) { return chip(k, t); }).join('') + '</div>'
      // 上の札と同じ列に、その子の「おちつけた」と習慣。押せない時も場所は取っておく（急いで押す時に、位置がずれないように）
      + '<div class="co"><span>おちつけた</span>' + all.map(function (k) { return '<button class="tl good" data-g="' + esc(k.key) + '"' + (can(k, t) ? '' : ' disabled') + ' aria-label="' + esc(k.label) + ' おちつけた">' + I.good + mark('g' + k.key) + '</button>'; }).join('') + '</div>'
      + '<div class="co"><span>いっしょに<br>解いた</span>' + all.map(function (k) { return '<button class="tl" data-q="' + esc(k.key) + '"' + (osl(k, t).length ? '' : ' disabled') + ' aria-label="' + esc(k.label) + ' いっしょに解いた">' + I.issho + qmark(k, t) + '</button>'; }).join('') + '</div>'
      + (O.town && O.town() ? '<div class="co"><span>' + (O.hday ? O.hday() : '習慣') + '<br>できた</span>' + all.map(function (k) { var h = hb.filter(function (x) { return x.key === k.key; })[0]; return h ? '<button class="tl' + (h.on ? ' on' : '') + '" data-hb="' + esc(h.key) + '" aria-pressed="' + h.on + '" aria-label="' + esc(h.label + '：' + h.name + (h.on ? ' できた' : '')) + '"><span class="em">' + esc(h.pic) + '</span><i class="mk ' + (h.busy ? 'wait">' + I.wait : (h.on ? 'ok' : 'no') + '">' + I.ok) + '</i></button>' : !hl ? '<button class="tl pl" disabled aria-label="習慣を読みこんでいます">…</button>' : '<button class="tl pl" data-o="sh" data-k="' + esc(k.key) + '" aria-label="' + esc(k.label) + 'の習慣を決める">＋</button>'; }).join('') + '</div>' : '')
      + (stop ? tile('big go', 'data-x="go"', I.go, 'つづける', 'xgo', to) : tile('big stop', 'data-x="stop"', I.stop, 'しずめる', 'xstop', to))
      + '<div class="r5">' + ms.map(function (m) { return tile('', 'data-m="' + m + '"', E.pie(m), m + '分', 'm' + m); }).join('') + '<label class="tl tm">' + I.time + '<b>時刻</b>' + mark('at') + '<input type="time" aria-label="終わる時刻"></label></div>' + '<div class="r3 pm">' + [['-5', '−5分', ''], ['5', '＋5分', ''], ['0', '時計を消す', I.x]].map(function (x) { return tile('', 'data-p="' + x[0] + '"' + (run ? '' : ' disabled'), x[2], x[1], 'p' + x[0]); }).join('') + '</div>'
      + (!O.shi || !O.shi() ? '' : '<div class="r3 sh">' + SHI.map(function (s) { return tile('', 'data-h="' + s[0] + '"', I[s[0]], s[1], 'h' + s[0]); }).join('') + '</div>')
      + (end ? tile('wide go', 'data-x="back"', I.go, 'やっぱり続ける', 'xback', to) : tile('wide end', 'data-x="end"', I.end, 'おしまい', 'xend', to))
      + '<ul class="rs" role="status">' + l.map(function (k) { var z = state(k, t); return '<li class="' + z.c + '"><b>' + esc(k.label) + '</b><span>' + z.s + '</span></li>'; }).join('') + '</ul>');
    put(1, '<div class="mn" role="group" aria-label="設定">' + [['w', I.waku, '時間帯'], ['t', I.word, '言葉'], ['v', vol === 'off' ? I.v0 : vol === 'mini' ? I.vm : vol === 'tiny' ? I.vt : vol === 'low' ? I.v1 : I.v2, '音'], ['km', I.kami, '宿題'], ['sh', I.machi, '習慣']].filter(function (m) { return m[0] !== 'sh' || !O.town || O.town(); }).concat(O.fix && O.fix() ? [['na', I.na, '名前']] : []).map(function (m) { return '<button data-o="' + m[0] + '" aria-expanded="' + (menu === m[0]) + '">' + m[1] + '<small>' + m[2] + '</small></button>'; }).join('') + '</div>');
    var W = wk === undefined ? null : JSON.parse(wk), tds = '<select data-y="ytoday" aria-label="今日だけの終わりの時刻">' + (yt === undefined ? '<option value="">ばらばら</option>' : '') + opt(0, '今日も同じ', yt) + END.map(function (m) { return opt(m, '今日だけ ' + mm(m) + 'まで', yt); }).join('') + '</select>', h = '';
    if (menu === 'v') h = '<div class="r4 vl">' + [['off', 'v0', '消す'], ['mini', 'vm', 'もっと<br>小さい'], ['tiny', 'vt', 'とても<br>小さい'], ['low', 'v1', '小さい'], ['norm', 'v2', 'ふつう']].map(function (v) { return tile('', 'data-v="' + v[0] + '" aria-pressed="' + (vol === v[0]) + '"', I[v[1]], v[2], 'v' + v[0]); }).join('') + '</div>';
    if (menu === 't') h = '<label class="wd"><span>終わったら出す言葉</span><select data-w aria-label="終わったら出す言葉">' + (w === undefined ? '<option value="">それぞれの言葉</option>' : '') + L.map(function (x) { return '<option' + (x === w ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '<option value="-"' + (w === '' ? ' selected' : '') + '>（空欄）</option><option value="+">＋ 言葉を打つ</option></select></label>' + preview(l)
      + '<button class="tg" data-t="p" role="switch" aria-checked="' + (p === undefined ? 'mixed' : !!p) + '"><i></i><span>終わった後も、ピアノは開ける</span></button>';
    if (menu === 'w') h = '<div class="rh"><b>遊べる時間</b><button data-e="w" aria-expanded="' + (edit === 'w') + '">' + (W === 0 ? '朝・昼・夕方に分ける' : '時刻を変える') + '</button></div>'
      + (W === null ? '<p class="fr"><span>お子さんごとに違います。名前を押すと見られます。</span></p>' : W ? '<p class="fr">' + frames(W) + '</p>' : '')
      + (W === 0 ? '<div class="r2"><select data-y="yend" aria-label="毎日のおやすみの時刻">' + (ye === undefined ? '<option value="">ばらばら</option>' : '') + END.map(function (m) { return opt(m, '毎日 ' + mm(m) + 'まで', ye); }).join('') + opt(0, '止めない', ye) + '</select>' + tds + '</div>' : W ? '<div class="nw"><span>今から開ける</span><div class="r3">' + [15, 30, 60].map(function (m) { return tile('', 'data-n="' + m + '"', E.pie(m), m + '分', 'n' + m); }).join('') + '</div></div>' : '') + '<button data-e="m" aria-expanded="' + (edit === 'm') + '">「5分」などの分数を変える</button>';
    put(2, h ? '<div class="rg wk pn">' + h + '</div>' : ''); if (O.menu) O.menu(menu);
  }
  // 変える所。描き直さない別の箱に出す（打っている途中で消えないように）
  function shut() { edit = ''; if (part[3]) part[3].innerHTML = ''; }
  function open(k) {
    var was = edit; shut(); if (was === k) return draw(); edit = k; var l = pick(), who = sel === 'all' ? 'みんな' : (l[0] || {}).label, h = '<form class="ed" data-f="' + k + '"><b>' + esc(who) + 'の' + (k === 'm' ? 'ボタンの分数' : '遊べる時間') + '</b>';
    if (k === 'm') h += '<div class="r4">' + (one(l, 'm') || MIN).map(function (m) { return '<label><input type="number" inputmode="numeric" min="1" max="180" required value="' + m + '"><small>分</small></label>'; }).join('') + '</div>';
    else { var g = same(l, function (g) { return JSON.stringify(g.waku && g.waku.d || 0); }), d = g ? JSON.parse(g) : 0, z = function (v) { return ('0' + mm(v)).slice(-5); }; h += NAME.map(function (n, i) { var on = d ? !!d[i] : true, x = d && d[i] || FIRST[i]; return '<div class="wr"><label class="wn"><input type="checkbox"' + (on ? ' checked' : '') + '> ' + n + '</label><input type="time" aria-label="' + n + 'の始まり" value="' + z(x[0]) + '"><span>〜</span><input type="time" aria-label="' + n + 'の終わり" value="' + z(x[1]) + '"></div>'; }).join('') + '<p class="sub">この間だけ遊べます。使わない所は、✓を外してください。</p>'; }
    h += '<p class="er" role="alert"></p><div class="r2"><button type="button" data-e="' + k + '">やめる</button><button class="ok">これにする</button></div>' + (k === 'w' && d ? '<button type="button" data-off>朝・昼・夕方に分けるのをやめる</button>' : '') + '</form>';
    part[3].innerHTML = h; draw(); part[3].firstChild.scrollIntoView({ block: 'nearest' });
  }
  function submit(e) {
    e.preventDefault(); var f = e.target, i = [].slice.call(f.querySelectorAll('input')); if (document.activeElement) document.activeElement.blur();
    if (f.dataset.f === 'm') { keep('m', i.map(function (x) { return Math.max(1, Math.min(180, Math.round(+x.value) || 5)); }).sort(function (a, b) { return a - b; })); shut(); return draw(); }
    var d = [0, 3, 6].map(function (n) { return i[n].checked ? [min(i[n + 1].value), min(i[n + 2].value)] : null; }), er = check(d); if (er) { f.querySelector('.er').textContent = er; return; } shut(); go({ w: d });
  }
  // 押したボタン → 送る合図（変わる所だけ）。t＝今
  function sig(d, k, t) {
    var g = k.sig || {}; if (d.os) return { os: d.os }; if (d.at) return { until: d.at, from: t, say: d.say, end: 0 }; if (d.m) return { until: t + d.m * 60000, from: t, say: d.say, end: 0 }; if (d.p) return +d.p ? { until: Math.max(t + 60000, (g.until || t) + d.p * 60000), from: g.from || t } : { until: 0 }; if (d.v === 'mini' || d.v === 'tiny' || d.v === 'low') return { vol: 'low', vt: d.v === 'mini' ? 2 : d.v === 'tiny' ? 1 : 0 }; if (d.v) return { vol: d.v };   /* vt＝とても小さい。古い版の iPad は vt を知らないので「小さい」になる（大きくはならない） */ if (d.y === 'yend') return { yend: +d.val }; if (d.y) return { ytoday: day(t) + '/' + d.val };
    if ('w' in d) return { waku: d.w ? { d: d.w } : 0 }; if (d.n) { var n = new Date(t); return { waku: { d: g.waku.d, now: day(t) + '/' + Math.min(1440, n.getHours() * 60 + n.getMinutes() + +d.n) } }; } if (d.g) return { shi: 'good', stop: 0 }; if (d.h) return { shi: d.h }; if (d.s) return { say: d.say };
    return { stop: { stop: t + 600000 }, go: g.end || g.until && g.until <= t ? { stop: 0, end: 0, until: 0 } : { stop: 0 }, end: { end: 1, stop: 0, until: 0, say: d.say }, back: { end: 0, until: 0 } }[d.x];
  }
  function go(d) { var t = NOW(), l = d.g || d.q ? kids().filter(function (k) { return k.key === (d.g || d.q); }) : pick(); if (!l.length) return; if (navigator.vibrate) navigator.vibrate(20); if (d.x === 'stop' || d.g) { var m = last(); l.forEach(function (k) { m[k.key] = d.g ? 0 : t; }); last(m); } P = { id: d.at ? 'at' : d.g ? 'g' + d.g : d.q ? 'q' + d.q : ['x', 'm', 'p', 'h', 'v', 'n'].filter(function (f) { return d[f] !== undefined; }).map(function (f) { return f + d[f]; })[0] || '', l: l.map(function (k) { return k.key; }) }; O.send(l.map(function (k) { return { key: k.key, sig: Object.assign(k.old ? { end: 0, until: 0 } : {}, sig(Object.assign({ say: sayOf(k.key) }, d), k, t)) }; })); draw(); }
  function tap(e) {
    var b = e.target.closest('button'), s; if (!b || b.disabled || b.classList.contains('ok')) return; s = b.dataset; if (s.q) return oshow(s.q); if (s.r) { sel = s.r; shut(); return draw(); } if (s.hb) { if (navigator.vibrate) navigator.vibrate(20); return O.press(s.hb); } if (s.x) { var q = NOW(); if (q - hit < 1000) return; hit = q; } if (s.o === 'na') return O.fix(true); if (s.o) { menu = menu === s.o && !s.k ? '' : s.o; if (s.k && O.who) O.who(s.k); shut(); draw(); if (menu) (O.menu && O.menu(menu) || part[2]).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; } if (s.e) return open(s.e); if ('off' in s) { shut(); return go({ w: 0 }); }
    if (s.t) { keep('p', one(pick(), 'p') ? 0 : 1); return go({ s: 1 }); } go(s);
  }
  function pickd(e) {
    var x = e.target, v = x.value; if (x.dataset.y) { x.blur(); if (v !== '') go({ y: x.dataset.y, val: v }); return; } if (!('w' in x.dataset)) return;
    x.blur(); if (v === '+') v = prompt('終わったら出す言葉（19字まで。名前は書かないでください）', ''); var no = v === '-'; v = no ? '' : clean(v).slice(0, 19); if (v) word(v); if (v || no) keep('w', v); old = []; draw(); if ((v || no) && pick().some(function (k) { return k.sig && (k.sig.until || k.sig.end); })) go({ s: 1 });   // 時計が出た後に変えても、その言葉にする
  }
  // 時刻は、決め終わって欄を離れた時に送る（回している途中では送らない）
  function left(e) { var x = e.target, v = x.type === 'time' && x.closest('.tm') && x.value, a; if (!v) return; a = clock(v, NOW()); x.value = ''; old = []; if (a) go({ at: a }); else if (O.say) O.say(v + ' は、もう過ぎています。'); setTimeout(draw, 0); }
  // 家族のスマホへ渡す・受け取る覚え書き
  function out(k) { return { m: val(k, 'm'), w: val(k, 'w'), p: val(k, 'p') }; }
  function take(o) { var c = { all: {} }; Object.keys(o).forEach(function (k) { var x = o[k] || {}, r = c[k] = {}; if (Array.isArray(x.m) && x.m.length === 4 && x.m.every(function (m) { return m >= 1 && m <= 180; })) r.m = x.m; if (typeof x.w === 'string') r.w = clean(x.w).slice(0, 19); r.p = x.p ? 1 : 0; }); try { localStorage.setItem(CF, JSON.stringify(c)); } catch (e) { } }
  // 家族のスマホとそろえる（onaji.js）。mine＝この端末で親が決めてある物だけ（初めの値は入れない）、put＝届いた物を入れる
  function mine(k) { var c = cfg(), o = {}; ['m', 'w', 'p'].forEach(function (f) { var x = c[k] && f in c[k] ? c[k][f] : c.all[f]; if (x !== undefined) o[f] = x; }); return o; }
  function put1(k, o) { var c = cfg(), x = c[k] = c[k] || {}, n = false; ['m', 'w', 'p'].forEach(function (f) { if (f in o && JSON.stringify(x[f]) !== JSON.stringify(o[f])) { x[f] = o[f]; n = true; } }); if (n) try { localStorage.setItem(CF, JSON.stringify(c)); } catch (e) { } }
  var X = { fresh: fresh, state: state, rest: rest, can: can, mine: mine, put: put1, sig: sig, clock: clock, check: check, out: out, take: take, sel: function () { return sel; }, start: function (el, o) { box = el; O = o; el.innerHTML = '<div></div><div></div><div></div><div></div>'; part = [].slice.call(el.children); el.addEventListener('submit', submit); el.addEventListener('click', tap); el.addEventListener('change', pickd); el.addEventListener('focusout', left); draw(); setInterval(draw, 1000); }, draw: draw };
  if (typeof module !== 'undefined') module.exports = X; else root.Rimo = X;
})(typeof window === 'undefined' ? globalThis : window);
