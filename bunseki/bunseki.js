// 弱点分析の画面。計算は keisan.js、記録は Apps Script の anaGet（読むだけ）
(function () {
  'use strict';
  // 章の名前（../index.html の CH_NAMES と同じ。章立てを変えたら両方直す）
  var CH = {"構造計算":{"1":"たわみ","2":"水平力","3":"座屈","4":"固有周期","5":"崩壊荷重","6":"断面の性質","7":"全塑性モーメント","8":"トラス","9":"曲げモーメント"},"計画":{"1":"建築設計の手法","2":"住宅","3":"集合住宅","4":"事務所","5":"商業建築（融合・その他）","6":"学校","7":"病院・高齢者施設","8":"公共建築（融合・その他）","9":"面積・寸法","10":"各部・開口部・窓","11":"安全性・バリアフリー","12":"環境・配置・形態","13":"計画各論総合・その他","14":"都市計画論","15":"まちづくり","16":"建築史","17":"建築物の保存・再生","18":"建築士の業務、設計・工事監理の契約","19":"建築積算","20":"マネジメント"},"環境設備":{"1":"環境工学の用語と単位","2":"室内気候","3":"換気","4":"伝熱・結露","5":"日照・日射・採光","6":"照明","7":"音響","8":"色彩","9":"防火・防災","10":"空調・冷暖房・換気設備","11":"給排水設備","12":"電気設備","13":"照明設備","14":"防災設備","15":"建築設備総合"},"法規":{"1":"用語の定義","2":"面積・高さ・階数","3":"建築手続","4":"一般構造","5":"耐火・防火","6":"避難規定","7":"内装制限","8":"建築設備","9":"構造強度","10":"構造計算","11":"道路・壁面線","12":"用途制限","13":"建蔽率・容積率","14":"高さ制限","15":"防火・準防火地域","16":"建築協定・地区計画","17":"建築基準法総合問題","18":"建築士法","19":"都市計画法・景観法","20":"消防法","21":"バリアフリー法","22":"品確法・耐震改修促進法 他","23":"関連法規総合・その他"},"構造":{"1":"断面の性質・応力度","2":"静定構造物","3":"静定トラス","4":"部材の変形","5":"不静定構造物","6":"座屈","7":"振動・固有周期","8":"全塑性モーメント","9":"崩壊荷重・崩壊メカニズム","10":"荷重・外力","11":"地震力","12":"木構造","13":"鉄筋コンクリート構造","14":"鉄骨構造","15":"プレストレストコンクリート","16":"各種構造総合","17":"地盤・土質","18":"基礎","19":"擁壁・地下外壁","20":"免震構造・制振構造","21":"耐震設計・耐震計画","22":"構造計画・構造設計","23":"木材・木質系材料","24":"コンクリート","25":"金属材料","26":"融合問題"},"施工":{"1":"監理業務委託契約","2":"施工計画・施工管理","3":"現場管理","4":"材料管理・品質管理","5":"各種届出","6":"敷地・地盤調査","7":"仮設工事","8":"土工事・山留め工事","9":"地業・基礎工事","10":"鉄筋工事","11":"型枠工事","12":"コンクリート工事","13":"プレキャスト鉄筋コンクリート工事","14":"鉄骨工事","15":"木工事","16":"防水・屋根工事","17":"左官工事・タイル工事","18":"金属工事・ガラス工事","19":"内外装工事","20":"設備工事","21":"改修工事","22":"各種工事用語・総合","23":"施工機器・施工法","24":"工事契約・請負契約"}};
  var $ = function (i) { return document.getElementById(i); }, esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), okApi = function (u) { return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u) || LOCAL && /^http:\/\/(localhost|127\.0\.0\.1):\d+\//.test(u); };
  function cred() { try { var c = JSON.parse(localStorage.getItem('qa_ext') || 'null'); return c && c.key && okApi(c.api) ? c : null; } catch (e) { return null; } }
  async function api(fn, args) { var c = cred(), ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 45000); try { var r = await fetch(c.api, { method: 'POST', body: JSON.stringify({ fn: fn, args: args, key: c.key }), signal: ac.signal }), j = JSON.parse(await r.text()); if (j.err) throw new Error(j.err); return j.res; } finally { clearTimeout(t); } }
  // 前に読んだ記録（次から すぐ出すため）。アプリの保存場所（localStorage）を圧迫しないように IndexedDB へ
  function db(mode, f) { return new Promise(function (ok) { try { var q = indexedDB.open('qa_bunseki', 1); q.onupgradeneeded = function () { q.result.createObjectStore('k'); }; q.onerror = function () { ok(null); }; q.onsuccess = function () { var d = q.result, t = d.transaction('k', mode), r = f(t.objectStore('k')); t.oncomplete = function () { d.close(); ok(r.result); }; t.onerror = t.onabort = function () { d.close(); ok(null); }; }; } catch (e) { ok(null); } }); }

  var D = null, MO = {}, R = null, O = Object.assign({}, Keisan.DEF), more = {};
  try { Object.assign(O, JSON.parse(localStorage.getItem('qa_anaSet') || '{}')); } catch (e) { }
  function pc(v) { return v == null || isNaN(v) ? '−' : Math.round(v * 100) + '%'; }
  function md(t) { return +t.slice(5, 7) + '/' + +t.slice(8, 10); }
  function nm(c) { var n = (CH[c.s] || {})[String(parseFloat(c.c))]; return c.s + ' ' + c.c + '章' + (n ? ' ' + n : ''); }
  function nk(k) { var p = k.split('|'); return nm({ s: p[0], c: p[1] }); }
  // その問題をアプリで開く（../index.html の #ids=）。多すぎると終わらないので20問ずつ、間違えた回数の多い順
  function solve(ids, t, cls) { ids = ids.slice().sort(function (a, b) { return (R.Q[b] ? R.Q[b].bad : 0) - (R.Q[a] ? R.Q[a].bad : 0); }).slice(0, 20); return ids.length ? '<a class="b ' + (cls || 'go') + '" href="../#ids=' + ids.map(encodeURIComponent).join(',') + '">' + t.replace('#', ids.length) + '</a>' : ''; }
  function what() { var a = [O.x ? '×' : '', O.t ? '△' : '', O.mx ? '模試の×' : '', O.mt ? '模試の△' : ''].filter(Boolean); return a.join('・') || 'なし'; }

  function sett() {
    var c = function (k, v, t) { var on = v === undefined ? !!O[k] : O[k] === v; return '<button class="chip" data-k="' + k + '"' + (v === undefined ? '' : ' data-v="' + v + '"') + ' aria-pressed="' + on + '">' + (v === undefined ? (on ? '✓ ' : '') : '') + t + '</button>'; };
    var h = '<section><h2>弱点に数える物</h2><p class="sub">押すと切りかわり、この画面の全部がその場で計算し直されます。この端末に覚えておきます。</p><div class="set"><span>いつもの問題</span>' + c('x', undefined, '×') + c('t', undefined, '△') + c('to', undefined, '時間切れの×も数える') + '</div><div class="set"><span>模試</span>' + c('mx', undefined, '模試の×') + c('mt', undefined, '模試の△') + '</div><div class="set"><span>見方</span>' + c('look', 'now', '最後の判定で見る') + c('look', 'ever', '一度でも間違えた') + '</div><div class="set"><span>期間</span>' + c('days', 0, '全部') + c('days', 30, '30日') + c('days', 7, '7日') + '</div>';
    if (!O.t && R.all.t) h += '<div class="say">最後が△の <b>' + R.all.t + '問</b>は、いま弱点に数えていません。' + (R.shift ? '最近は、×より△を付けることが増えています（×と△を合わせた中の△：前は' + pc(R.shift.was) + '、最近14日は' + pc(R.shift.now) + '）。×だけで見ると、最近解いた章が実際より強く見えます。' : '') + '<br><button data-k="t">△も入れて見る</button></div>';
    return h + '</section>';
  }
  function tiles() {
    var A = R.all, lim = new Date(Date.now() - 28 * 864e5), w = R.weeks.filter(function (y) { return new Date(y.w) >= lim; }), n = w.reduce(function (a, y) { return a + y.n; }, 0), o = w.reduce(function (a, y) { return a + y.o; }, 0), m = R.moshi[0], e = D.exam && D.exam.daysLeft, tot = R.subs.reduce(function (a, s) { return a + s.all; }, 0);
    return '<div class="kp"><div><span>いまの弱点</span><b class="num">' + A.w + '<small> 問</small></b><span>解いた' + A.n + '問のうち ' + pc(A.w / A.n) + '</span></div><div><span>まだ解いていない</span><b class="num">' + (tot - D.nAll) + '<small> 問</small></b><span>全部で' + tot + '問</span></div><div><span>復習で○（最近4週）</span><b class="num">' + pc(n ? o / n : null) + '</b><span>' + n + '回のうち' + o + '回</span></div><div><span>' + (m ? '最新の模試' : '模試') + '</span><b class="num">' + (m ? m.score + '<small>／' + m.n + '点</small>' : '−') + '</b><span>' + (m ? esc(m.t) : 'まだ記録がありません') + (e != null && e >= 0 ? '<br>試験まで' + e + '日' : '') + '</span></div></div>';
  }
  function first() {
    var l = R.rank.filter(function (c) { return c.ids.length; }).slice(0, 3); if (!l.length) return '<section><h2>まずここから</h2><p>いまの設定では、弱点に入る章がありません。「弱点に数える物」か「期間」を変えてみてください。</p></section>';
    var t = { gain: '本番でよく出て、間違いの割合も高い章の順です。', rate: '間違いの割合が高い章の順です。', n: '間違いの問題が多い章の順です。' }[O.sort];
    return '<section><h2>まずここから</h2><p class="sub">' + t + (R.shift && !O.t ? '最近は△が増えているので、△も数えると順番が変わります（すぐ下の「△も入れて見る」）。' : '') + '</p><div class="top">' + l.map(function (c) { return '<div><b>' + esc(nm(c)) + '</b><span class="sub">解いた' + c.n + '問のうち弱点 ' + c.w + '問（' + pc(c.rate) + '）' + (c.ex ? '<br>本番は1年に約' + c.per.toFixed(1) + '問' : '') + (c.mn ? '<br>模試では' + c.mn + '問中' + c.mw + '問が弱点' : '') + '</span><button data-c="' + esc(c.k) + '">中身を見る</button>' + solve(c.ids, 'この章の#問を解く') + '</div>'; }).join('') + '</div></section>';
  }
  function bar(o, tot) { var f = function (c, n) { return n ? '<i class="' + c + '" style="flex:' + n + ' 0 0"></i>' : ''; }; return '<div class="bar">' + f('cx', o.x) + f('ct' + (O.t ? '' : ' no'), o.t) + f('co', o.o) + f('cr', tot - o.n) + '</div>'; }
  function subs() {
    var k = '<div class="key"><span><i class="cx"></i>×</span><span class="bar"><i class="ct' + (O.t ? '' : ' no') + '"></i></span><span class="kt">△' + (O.t ? '' : '（弱点に数えていない）') + '</span><span><i class="co"></i>○</span><span><i class="cr"></i>' + (O.days || !O.to ? 'まだ・いまは数えない' : 'まだ') + '</span></div>';
    return '<section><h2>科目ごとの今</h2><p class="sub">1問につき、最後の判定で数えています。</p>' + k + R.subs.map(function (s) { return '<div class="st"><b>' + s.s + '</b>' + bar(s, s.all) + '<small class="num">×' + s.x + '　△' + s.t + '　○' + s.o + '　まだ' + (s.all - s.n) + '</small></div>'; }).join('') + '</section>';
  }
  function hc(c) { return c.few || !c.n ? 0 : c.est < 0.2 ? 1 : c.est < 0.4 ? 2 : c.est < 0.6 ? 3 : c.est < 0.8 ? 4 : 5; }
  function heat() {
    return '<section><h2>章の地図</h2><p class="sub">下の色見本で右の色ほど、間違いの割合が高い章です。数字は章の番号で、押すと中身が出ます。解いた数が少ない章は、割合を全体の平均に寄せて控えめに塗っています。</p><div class="key"><span><i class="h0" style="border:1px dashed var(--sub)"></i>まだ少ない</span>' + ['2割まで', '4割まで', '6割まで', '8割まで', '8割以上'].map(function (t, i) { return '<span><i class="h' + (i + 1) + '"></i>' + t + '</span>'; }).join('') + '</div><div class="hm">'
      + R.subs.map(function (s) { return '<b>' + s.s + '</b><div>' + s.ch.map(function (c) { return '<button class="h' + hc(c) + '" data-c="' + esc(c.k) + '" title="' + esc(nm(c)) + '" aria-label="' + esc(nm(c)) + '、弱点 ' + c.w + '／' + c.n + '問">' + esc(c.c) + '</button>'; }).join('') + '</div>'; }).join('') + '</div></section>';
  }
  function rank() {
    var l = R.rank.slice(0, more.rank ? 200 : 10), S = [['gain', '出やすさも入れる'], ['rate', '割合だけ'], ['n', '問題数']];
    return '<section><h2>弱い章の順位</h2><div class="set" style="margin:8px 0">' + S.map(function (x) { return '<button class="chip" data-k="sort" data-v="' + x[0] + '" aria-pressed="' + (O.sort === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div><table><tr><th>章</th><th>間違いの割合</th><th>弱点／<br>解いた数</th><th class="hid">模試の<br>弱点／問</th><th style="white-space:nowrap">年の<br>出題</th></tr>' + l.map(function (c) { return '<tr><td><button data-c="' + esc(c.k) + '">' + esc(nm(c)) + '</button></td><td class="num"><span class="mb"><i style="width:' + Math.round((c.rate || 0) * 100) + '%"></i></span>' + pc(c.rate) + '</td><td class="num">' + c.w + '／' + c.n + '</td><td class="num hid">' + (c.mn ? c.mw + '／' + c.mn : '−') + '</td><td class="num">' + (c.ex ? c.per.toFixed(1) : '−') + '</td></tr>'; }).join('') + '</table>' + (R.rank.length > 10 ? '<button data-m="rank" style="margin-top:8px">' + (more.rank ? '10章だけにする' : '残り' + (R.rank.length - 10) + '章も見る') + '</button>' : '') + '</section>';
  }
  function item(a, in1) { return '<li><span class="q">' + esc(a.q || a.id) + '</span><small>' + (in1 === true ? '' : esc(nm(a)) + '　') + a.n + '回：<span class="hist">' + a.hist.slice(-8).join('') + '</span>　<span class="nb">最後 ' + md(a.at) + '</span></small></li>'; }
  function again() {
    var l = R.again, n = more.again ? 60 : 8; return '<section><h2>何度も間違える問題</h2><p class="sub">2回以上間違えて、最後もまだ弱点のままの問題。覚え方を変えた方がよい候補です。</p>' + (l.length ? '<p>' + solve(l.map(function (a) { return a.id; }), 'まとめて#問を解く') + '</p><ul class="li">' + l.slice(0, n).map(item).join('') + '</ul>' + (l.length > 8 ? '<button data-m="again">' + (more.again ? '8問だけにする' : '残り' + (Math.min(60, l.length) - 8) + '問も見る') + '</button>' : '') : '<p>ありません。</p>') + '</section>';
  }
  function words() { return '<section><h2>間違いが集まっている言葉</h2><p class="sub">関連キーワードごとに、弱点の数／解いた数。押すと、その言葉の問題をまとめて解けます。</p>' + (R.words.length ? '<div class="tg">' + R.words.slice(0, 18).map(function (w, i) { return '<button data-w="' + i + '">' + esc(w.w) + ' <small class="num">' + w.bad + '／' + w.n + '</small></button>'; }).join('') + '</div>' : '<p>3問以上集まっている言葉は、まだありません。</p>') + '</section>'; }
  function weeks() {
    var l = R.weeks.slice(-10); if (!l.length) return ''; return '<section><h2>復習で○になった割合</h2><p class="sub">もう一度解いた時に○だった割合を、週ごとに。10回より少ない週は薄くしています（たまたまの影響が大きいため）。</p><div class="wk">' + l.map(function (y) { return '<div class="' + (y.n < 10 ? 'fw' : '') + '" title="' + md(y.w) + 'の週 ' + y.n + '回のうち○' + y.o + '回"><b>' + pc(y.o / y.n) + '</b><i style="height:' + Math.max(1, Math.round(y.o / y.n * 100)) + '%"></i></div>'; }).join('') + '</div><div class="wl">' + l.map(function (y) { return '<span>' + md(y.w) + '<br>' + y.n + '回</span>'; }).join('') + '</div></section>';
  }
  function moshi() {
    if (!R.moshi.length) return '<section><h2>模試</h2><p>採点した模試が、ここに並びます。</p></section>';
    return '<section><h2>模試</h2><p class="sub">模試の1問は4つの肢から選ぶので、章の計算では一問一答' + Keisan.MW + '問分として数えています。</p>' + R.moshi.map(function (m) { return '<p><b>' + esc(m.t) + '</b>' + (m.no > 1 ? '（' + m.no + '回目）' : '') + '　' + m.score + '／' + m.n + '点</p><table><tr><th>科目</th><th>正解</th><th>△</th></tr>' + Object.keys(m.sub).map(function (s) { var y = m.sub[s]; return '<tr><td>' + s + '</td><td class="num">' + y.ok + '／' + y.n + '</td><td class="num">' + y.t + '</td></tr>'; }).join('') + '</table>' + (m.bad.length ? '<p class="sub">×か△の問題：' + m.bad.map(function (b) { return esc(b.k.replace('-', ' 問')) + (b.ok ? '△' : '×') + (b.ch ? '（' + esc(nk(b.ch).replace(/^\S+ /, '')) + '）' : ''); }).join('、') + '</p>' : ''); }).join('') + '<a class="b" href="../moshi/">模試のページへ</a></section>';
  }
  function note() { return '<section><h2>この画面の読み方と弱い所</h2><ul class="sub" style="padding-left:1.2em;margin:6px 0"><li>一問一答の割合なので、4択の本番の点数の予想ではありません。</li><li>解いた数が少ない章は、割合が大きくぶれます。順位では全体の割合へ少し寄せ、' + Keisan.FEW + '問より少ない章は順位に入れていません。</li><li>1年の出題数は、問題バンクの令和1〜7年の7回分の平均です。</li><li>間違えた原因と自信の欄は書いてある物が少ないので、使っていません。</li>' + (D.lost ? '<li>どの問題か分からない古い記録が' + D.lost + '件あり、除いています。</li>' : '') + '</ul><p class="sub">新しく残し始めた記録（ずらしの2・3回目、練習、×△のやり直し、1問ごとの秒数）：' + (D.rec || 0) + '件</p></section>'; }

  function draw() {
    if (!D) return; R = Keisan.make(D, O, MO); var y = scrollY; $('msg').hidden = true; $('m').hidden = false;
    if (!D.log.length) { $('m').innerHTML = '<section>問題を解くと、ここに弱点が出ます。</section>'; return; }
    $('m').innerHTML = tiles() + first() + sett() + '<div class="g2">' + subs() + weeks() + '</div>' + heat() + rank() + '<div class="g2">' + again() + '<div>' + words() + moshi() + '</div></div>' + note(); scrollTo(0, y); $('ft').textContent = '記録：' + D.at + ' の時点　数えている物：' + what();
  }
  function open(h) { var d = $('d'); d.innerHTML = h; if (!d.open) d.showModal(); d.querySelector('.db').scrollTop = 0; }
  function chap(k) {
    var c; R.subs.forEach(function (s) { s.ch.forEach(function (x) { if (x.k === k) c = x; }); }); if (!c) return;
    var W = {}, l = c.ids.map(function (i) { return R.Q[i]; }).sort(function (a, b) { return b.bad - a.bad || (a.at < b.at ? 1 : -1); }); l.forEach(function (a) { String(a.kw || '').split(/[、,，・\s／/]+/).forEach(function (w) { if (w.length > 1) W[w] = (W[w] || 0) + 1; }); });
    var ws = Object.keys(W).filter(function (w) { return W[w] > 1; }).sort(function (a, b) { return W[b] - W[a]; }).slice(0, 8);
    open('<div class="dh"><b>' + esc(nm(c)) + '</b><button data-x>閉じる</button></div><div class="db">' + '<div class="key"><span><i class="cx"></i>×' + c.x + '</span><span><i class="ct"></i>△' + c.t + '</span><span><i class="co"></i>○' + c.o + '</span><span><i class="cr"></i>まだ' + (c.all - c.n) + '</span></div>' + bar(c, c.all).replace('class="bar"', 'class="bar" style="display:flex;gap:2px;height:20px"') + '<p class="sub">' + (c.ex ? '本番は1年に約' + c.per.toFixed(1) + '問。' : '') + (c.mn ? '模試では' + c.mn + '問中' + c.mw + '問が弱点。' : '') + (c.n && c.n < Keisan.FEW ? 'まだ' + c.n + '問しか解いていないので、割合は当てになりません。' : '') + (!c.n ? 'まだ解いていない章です。' : '') + '</p>' + (ws.length ? '<p>間違いに多い言葉：' + ws.map(function (w) { return esc(w) + '（' + W[w] + '）'; }).join('、') + '</p>' : '') + (l.length ? '<p>' + solve(c.ids, 'この章の#問を解く') + '</p><ul class="li">' + l.slice(0, 40).map(function (a) { return item(a, true); }).join('') + '</ul>' + (l.length > 40 ? '<p class="sub">ほか' + (l.length - 40) + '問</p>' : '') : c.n ? '<p>いまの設定では、この章に弱点はありません。</p>' : '') + '</div>');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'), d; if (e.target === $('d')) return $('d').close(); if (!b) return; d = b.dataset;
    if ('x' in d) return $('d').close(); if (b.id === 're') return load(true); if (d.c) return chap(d.c); if (d.m) { more[d.m] = !more[d.m]; return draw(); }
    if (d.w) { var w = R.words[d.w]; return open('<div class="dh"><b>' + esc(w.w) + '</b><button data-x>閉じる</button></div><div class="db"><p class="sub">解いた' + w.n + '問のうち弱点' + w.bad + '問</p><p>' + solve(w.ids, 'この言葉の#問を解く') + '</p><ul class="li">' + w.ids.map(function (i) { return item(R.Q[i]); }).join('') + '</ul></div>'); }
    if (d.k) { O[d.k] = 'v' in d ? (d.k === 'days' ? +d.v : d.v) : O[d.k] ? 0 : 1; try { localStorage.setItem('qa_anaSet', JSON.stringify(O)); } catch (x) { } draw(); }
  });
  function put(r) { D = r; D.nAll = Object.keys(r.log.reduce(function (o, x) { if (r.q[x[0]]) o[x[0]] = 1; return o; }, {})).length; draw(); }
  async function load(hand) {
    var c = cred(), b = $('re'); if (!c) { $('msg').innerHTML = 'この端末は、勉強アプリにまだつながっていません。<br>いつもの勉強アプリを開いてつないでから、もう一度開いてください。<p><a class="b go" href="../">勉強アプリを開く</a></p>'; return; }
    if (!hand && !D) { var o = await db('readonly', function (s) { return s.get('ana'); }); if (o && o.v === 1) put(o); }
    b.disabled = true; b.textContent = '読んでいます…';
    try { var r = await api('anaGet', []); put(r); db('readwrite', function (s) { return s.put(r, 'ana'); }); }
    catch (e) { var t = /KEY_NG/.test(e.message) ? 'つなぎ直しが必要です。勉強アプリを開いてつなぎ直してください。' : /fetch|abort|network|load failed/i.test(e.message) || e.name === 'AbortError' ? '記録を読めませんでした。電波を確かめて、もう一度「読み直す」を押してください。' : '記録を読めませんでした（' + String(e.message).slice(0, 60) + '）。もう一度「読み直す」を押してください。'; if (D) $('ft').textContent = t + '（いま出ているのは ' + D.at + ' の時点）'; else $('msg').textContent = t; }
    b.disabled = false; b.textContent = '読み直す';
  }
  fetch('moshi.json?v=1').then(function (r) { return r.json(); }).then(function (m) { MO = m; draw(); }).catch(function () { });
  load();
})();
