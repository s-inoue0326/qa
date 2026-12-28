// 親のリモコン（2026-12-28、本人依頼「何かリモコンのような一画面でいろいろ操作ができるように」「即座に子供のページに反映」）。親の画面のいちばん初めに出る
// ・1回押すと、すぐ送る。届くまでは「送っています」、iPad から返事が来たら「届きました」、15秒返事が無ければ「届いていません」
// ・送るのは、止める・終わる時間・音・おしまい・おやすみの時刻 の合図だけ。名前はこの端末の中だけ（localStorage の qa_mm_na）
// ・終わりは「あと何分」でも「何時何分まで」でも。終わった時の言葉は、選ぶか打つ（前に使った言葉は残る）
// o＝{ kids(): [{ key, label, on: いま開いているか, place, sig: 今の合図, ack: 届いた番号, seq: 送った番号, at: 送った時刻 }], send(keys, 合図) }
(function (root) {
  'use strict';
  var MIN = [5, 10, 15, 30], END = [1020, 1050, 1080, 1110, 1140, 1170, 1200, 1230, 1260], LATE = 30000, WORD = ['ほいくえんの じゅんび', 'がっこうの じゅんび', 'ごはん', 'おふろ', 'ねる じかん'], KEY = 'qa_rimo_w', sel = 'all', was = '', O = null, box = null, NOW = function () { return Date.now(); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ic(p) { return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; }
  var I = { stop: ic('<path d="M20 14.500A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10.500z"/>'), go: ic('<path d="M7 4.500l12 7.500-12 7.500z" fill="currentColor"/>'), end: ic('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'), clock: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>') };
  function mem() { try { var o = JSON.parse(localStorage.getItem(KEY)) || {}; return { l: Array.isArray(o.l) ? o.l : [], w: o.w || WORD[0] }; } catch (e) { return { l: [], w: WORD[0] }; } }
  function clean(v) { return String(v || '').replace(/[<>&"'\n]/g, '').trim().slice(0, 20); }
  function word(v) { var m = mem(); v = clean(v); if (!v) return; m.w = v; if (WORD.indexOf(v) < 0) m.l = [v].concat(m.l.filter(function (x) { return x !== v; })).slice(0, 6); try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { } }
  function hm(t) { var d = new Date(t); return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  // 「9:10」→ 次に来るその時刻。もう過ぎていれば null（あしたの分と取りちがえないため）
  function clock(v, t) { var m = /^(\d{1,2}):(\d\d)$/.exec(v || ''), d = new Date(t); if (!m) return null; d.setHours(+m[1], +m[2], 0, 0); return d.getTime() > t ? d.getTime() : null; }
  // 1人の様子を1行で。c＝色（ok・wait・ng・off）
  function state(k, t) {
    if (k.seq > k.ack && t - k.at < LATE) return { c: 'wait', s: '送っています…（10秒ほどかかります）' };
    if (k.seq > k.ack && k.on) return { c: 'ng', s: 'まだ届いていません。iPadの画面を見てください' };
    var g = k.sig || {}, m = g.until ? Math.ceil((g.until - t) / 60000) : 0; if (!k.on) return { c: 'off', s: live(g, t) || g.end || m > 0 ? '閉じています。次に開いた時に効きます' : '今は遊んでいません' };
    return { c: 'ok', s: live(g, t) ? '休んでいます（' + hm(g.stop) + 'まで）' : k.st === 'end' ? 'おしまいの画面です' : g.end ? '区切りで終わります' : (k.place || '遊んでいます') + (g.until ? m > 0 ? '・' + hm(g.until) + 'まで（あと' + m + '分）' : '・区切りで終わります' : '') };
  }
  function live(g, t) { return !!g.stop && t < g.stop; }                       // stop＝自動で戻る時刻
  function mm(m) { return Math.floor(m / 60) + ':' + ('0' + m % 60).slice(-2); }
  function day(t) { var d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function today(g, t) { var a = String(g.ytoday || '').split('/'); return a[0] === day(t) ? +a[1] : 0; }
  function opt(v, s, now) { return '<option value="' + v + '"' + (v === now ? ' selected' : '') + '>' + s + '</option>'; }
  function pick() { var l = O.kids(); return sel === 'all' ? l : l.filter(function (k) { return k.key === sel; }); }
  function same(l, f) { var v = l.length ? f(l[0].sig || {}) : undefined; return l.every(function (k) { return f(k.sig || {}) === v; }) ? v : undefined; }
  function draw() {
    var all = O.kids(), t = NOW(); if (sel !== 'all' && !all.some(function (k) { return k.key === sel; })) sel = 'all'; var l = pick(), stop = l.length && l.every(function (k) { return k.sig && live(k.sig, t); }), end = l.length && l.every(function (k) { return k.sig && (k.sig.end || k.sig.until && k.sig.until <= t); }), run = l.some(function (k) { return k.sig && k.sig.until > t; }), vol = same(l, function (g) { return g.vol || 'norm'; }), ye = same(l, function (g) { return 'yend' in g ? g.yend : 1080; }), yt = same(l, function (g) { return today(g, t); });
    var h = '<div class="rk" role="group" aria-label="だれのiPadか">' + [{ key: 'all', label: 'みんな' }].concat(all).map(function (k) { return '<button data-r="' + esc(k.key) + '" aria-pressed="' + (k.key === sel) + '">' + esc(k.label) + '</button>'; }).join('') + '</div>'
      + '<ul class="rs" role="status">' + l.map(function (k) { var z = state(k, t); return '<li class="' + z.c + '"><i></i><b>' + esc(k.label) + '</b><span>' + z.s + '</span></li>'; }).join('') + '</ul>'
      + '<button class="rb stop' + (stop ? ' go' : '') + '" data-x="' + (stop ? 'go' : 'stop') + '">' + (stop ? I.go + '<span>つづける<small>休みを終わりにして、続きから遊びます</small></span>' : I.stop + '<span>いったん休ませる<small>画面が暗くなり、音が消えます。<br>「つづける」を押すと、続きから遊べます</small></span>') + '</button>'
      + '<div class="rg"><b>終わる時間（押すと、すぐ始まります）</b><div class="r5">' + MIN.map(function (m) { return '<button data-m="' + m + '"><small>あと</small>' + m + '<small>分</small></button>'; }).join('') + '<label class="tm"><small>時刻で</small>' + I.clock + '<input type="time" aria-label="終わる時刻"></label></div>' + (run ? '<div class="r3"><button data-p="-5">−5分</button><button data-p="5">＋5分</button><button data-p="0">取り消す</button></div>' : '') + '<label class="wd"><span>終わったら出す言葉</span><select aria-label="終わったら出す言葉">' + mem().l.concat(WORD).map(function (w) { return '<option' + (w === mem().w ? ' selected' : '') + '>' + esc(w) + '</option>'; }).join('') + '<option value="+">＋ 言葉を打つ</option></select></label></div>'
      + '<div class="ln"><b>音</b><div class="r3">' + [['off', '消す'], ['low', '小さい'], ['norm', 'ふつう']].map(function (v) { return '<button data-v="' + v[0] + '" aria-pressed="' + (vol === v[0]) + '">' + v[1] + '</button>'; }).join('') + '</div></div>'
      + '<div class="ln"><b>おやすみ</b><div class="r2"><select data-y="yend" aria-label="毎日のおやすみの時刻">' + (ye === undefined ? '<option value="">ばらばら</option>' : '') + END.map(function (m) { return opt(m, '毎日 ' + mm(m), ye); }).join('') + opt(0, '止めない', ye) + '</select><select data-y="ytoday" aria-label="今日だけのおやすみの時刻">' + (yt === undefined ? '<option value="">ばらばら</option>' : '') + opt(0, '今日も同じ', yt) + END.map(function (m) { return opt(m, '今日だけ ' + mm(m), yt); }).join('') + '</select></div></div>'
      + '<button class="rb end" data-x="' + (end ? 'back' : 'end') + '">' + I.end + '<span>' + (end ? 'やっぱり続ける' : '今日はおしまい') + '<small>' + (end ? 'もう一度遊べます' : '区切りで終わり、明日の朝まで遊べません') + '</small></span></button>';
    if (h !== was && !(box.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName))) box.innerHTML = was = h;   // 時刻や言葉を選んでいる間は、描き直さない
  }
  // 押したボタン → 送る合図（変わる所だけ）。t＝今
  function sig(d, k, t) {
    var g = k.sig || {}; if (d.at) return { until: d.at, from: t, say: d.say, end: 0 }; if (d.m) return { until: t + d.m * 60000, from: t, say: d.say, end: 0 }; if (d.p) return +d.p ? { until: Math.max(t + 60000, (g.until || t) + d.p * 60000), from: g.from || t } : { until: 0 }; if (d.v) return { vol: d.v }; if (d.y === 'yend') return { yend: +d.val }; if (d.y) return { ytoday: day(t) + '/' + d.val };
    return { stop: { stop: t + 600000 }, go: g.end || g.until && g.until <= t ? { stop: 0, end: 0, until: 0 } : { stop: 0 }, end: { end: 1, stop: 0, until: 0, say: d.say }, back: { end: 0, until: 0 } }[d.x];
  }
  function go(d) { var t = NOW(), l = pick(); if (!l.length) return; d = Object.assign({ say: mem().w }, d); if (navigator.vibrate) navigator.vibrate(20); O.send(l.map(function (k) { return { key: k.key, sig: sig(d, k, t) }; })); draw(); }
  function tap(e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.r) { sel = b.dataset.r; return draw(); } go(b.dataset); }
  function pickd(e) {
    var x = e.target, v = x.value; if (x.dataset.y) { x.blur(); if (v !== '') go({ y: x.dataset.y, val: v }); return; } if (x.tagName === 'SELECT') { x.blur(); if (v === '+') v = prompt('終わったら出す言葉（20字まで。名前は書かないでください）', ''); word(v); was = ''; draw(); }
  }
  // 時刻は、決め終わって欄を離れた時に送る（回している途中では送らない）
  function left(e) { var x = e.target, v = x.type === 'time' && x.value, a; if (!v) return; a = clock(v, NOW()); x.value = ''; was = ''; if (a) go({ at: a }); else if (O.say) O.say(v + ' は、もう過ぎています。'); setTimeout(draw, 0); }
  var X = { state: state, sig: sig, clock: clock, start: function (el, o) { box = el; O = o; el.addEventListener('click', tap); el.addEventListener('change', pickd); el.addEventListener('focusout', left); draw(); setInterval(draw, 1000); }, draw: draw };
  if (typeof module !== 'undefined') module.exports = X; else root.Rimo = X;
})(typeof window === 'undefined' ? globalThis : window);
