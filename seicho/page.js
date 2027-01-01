// お子さんの成長（親用）の画面。計算は ../asobu/js/seicho.js、ほかの端末の記録は端末の控え（Hikae、読むだけ）から
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var R, C, ART, L = [], sel = '', note = '', busy = false, V = '?v=239';
  if (window.Ruby) Ruby.on = false;   // ruby.js は壁に貼る紙のふりがなにだけ使う。この画面の字には付けない
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function md(d) { return +d.slice(5, 7) + '/' + +d.slice(8, 10); }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }

  // ---- 記録を集める ----
  var TAMESHI = [Date.parse('2026-12-28T13:00:00+09:00'), Date.parse('2026-12-28T16:00:00+09:00')];   // 本人がお子さんの iPad で試した間（本人 2026-12-28「その間のデータはなしに」）。まだ戻していない控えでも、ここで外す
  function kidsOf(d, dev, name, at) {
    var by = {}; (d.kir || []).forEach(function (r) { if (/iPad/.test(name) && r[1] && r[1].t >= TAMESHI[0] && r[1].t < TAMESHI[1]) return; var k = String(r[0]).split('|'), a = by[k[0]] = by[k[0]] || {}; (a[k[1]] = a[k[1]] || []).push(r[1]); });
    return (d.kids || []).filter(function (r) { var v = r[1]; return !/^old_/.test(r[0]) && v && v.v === 1 && v.hero && v.quiz && v.quiz.days && (v.quiz.all || Object.keys(v.hero.kan || {}).length || Object.keys(v.hero.kana || {}).length || v.san && v.san.r); })
      .map(function (r) { var days = by[r[0]] || {}; Object.keys(days).forEach(function (k) { days[k].sort(function (a, b) { return a.t - b.t; }); }); return { key: dev + '|' + r[0], v: r[1], days: days, dev: name, at: at }; });
  }
  function use(l) { l.forEach(function (x) { var i = L.findIndex(function (y) { return y.key === x.key; }); if (i < 0) L.push(x); else L[i] = x; }); L.sort(function (a, b) { return (b.v.at || 0) - (a.v.at || 0); }); }
  async function load() {
    if (busy) return; busy = true; $('re').disabled = true; note = ''; var me = '', ipad = false;
    try { me = (await Hikae.me()).id; use(kidsOf(await Hikae.collect(), me, 'この端末', '')); draw(); } catch (e) { console.error(e); }
    if (Hikae.full()) {
      try {
        $('at').textContent = 'ほかの端末の記録を読んでいます…'; var l = await Hikae.call('bkList', []), seen = {}, c = await Hikae.get('seicho') || {}, n = {};
        l = l.filter(function (x) { if (seen[x.dev] || x.dev === me) return false; return seen[x.dev] = 1; });
        await Promise.all(l.map(async function (x) {
          var k = x.id + x.at, d = c[k]; if (!d) { var u = await Hikae.unpack(await Hikae.call('bkGet', [x.id])); d = { kids: u.kids, kir: u.kir }; } n[k] = d; var a = kidsOf(d, x.dev, x.name.replace(/（.*/, ''), x.at.slice(5).replace(/^0/, '').replace('/0', '/')); if (/iPad/.test(x.name) && a.length) ipad = true; use(a); if (a.length) draw();
        })); await Hikae.put('seicho', n).catch(function () { });
        if (!ipad && !/iPad|Macintosh/.test(navigator.userAgent)) note = 'ipad';
      } catch (e) { console.error(e); note = 'ng'; }
    } else note = 'link';
    busy = false; $('re').disabled = false; draw(); wall();
  }

  // ---- 画面 ----
  function ex(u) { return u.b !== 'ma' || /^[ぁ-んァ-ヶ一-龥]+$/.test(u.short) ? '' : '例 ' + esc(u.short); }
  function tile(u) {
    var c = u.dip ? 'dip' : u.s === 'got' ? 'got' + (u.w === 0 ? ' new' : '') : u.s, t = u.dip ? '見直し中（最近10問で' + u.hit + '問）' : u.s === 'got' ? (u.day ? md(u.day) + ' にできた' : '前からできている') : u.s === 'wait' ? '別の日の確かめ待ち' : u.s === 'try' ? '最近' + u.of + '問のうち' + u.hit + '問' : 'これから';
    return '<div class="t ' + c + '"><b>' + esc(u.name) + '</b><small>' + (ex(u) ? ex(u) + '　' : '') + t + '</small></div>';
  }
  function tiles(l) { return '<div class="tl">' + l.map(tile).join('') + '</div>'; }
  function chars(l) { return '<div class="tl" style="gap:5px">' + l.map(function (g) { return '<span class="k' + (g.w === 0 ? ' new' : '') + '">' + esc(g.id) + '</span>'; }).join('') + '</div>'; }
  function pips(hit, of) { var h = ''; for (var i = 0; i < 10; i++) h += '<i class="' + (i < hit ? 'y' : i < of ? 'n' : '') + '"></i>'; return '<div class="pp" aria-hidden="true">' + h + '</div>'; }
  function quote(l, n) { return l.slice(0, n).map(function (g) { return '「' + esc(g.name) + '」'; }).join('') + (l.length > n ? 'など、' + l.length + '単元' : ''); }
  function tag(t) { return '<p class="sub" style="margin:10px 0 4px">' + t + '</p>'; }

  function head(r) {
    var a = r.week[0], b = r.week[1], W = r.got.filter(function (g) { return g.w === 0; }).reverse(), U = W.filter(function (g) { return g.b !== 'kj' && g.b !== 'kn' && g.b !== 'sn' && !g.quick; }), F = W.filter(function (g) { return g.quick; }), S3 = W.filter(function (g) { return g.b === 'sn'; }), KJ = r.got.filter(function (g) { return g.w === 0 && (g.b === 'kj' || g.b === 'kn'); }), ch = a.kanji + a.kana, t;
    if (U.length) t = 'この7日で、' + quote(U, 2) + 'が一人でできるようになりました。' + (ch ? '見ないで書ける字も ' + ch + '字増えました。' : '');
    else if (ch) t = 'この7日で、見ないで書ける字が ' + ch + '字増えました。';
    else if (F.length) t = 'この7日で、' + quote(F, 2) + 'は、もう一人でできると確かめられました。';
    else if (S3.length) t = 'この7日で、「3問だけ」の' + quote(S3, 2) + 'が、3問とも一人で合いました。';
    else if (a.back) t = 'この7日で、前はできなかった問題や字が ' + a.back + 'こ、日をあけて一人でできました。';
    else if (a.amt.day && (!r.now.wk || r.now.s === 'got')) t = 'この7日は、' + a.amt.day + '日 練習しました（' + [a.amt.q ? '問題 ' + a.amt.q + '問' : '', a.amt.w ? '字 ' + a.amt.w + '字' : ''].filter(Boolean).join('・') + '）。新しくできるようになった物は、まだありません。';
    else if (a.amt.day) t = r.now.s === 'wait' ? '「' + esc(r.now.name) + '」が、あと一歩です。別の日にもう一度できれば「できるようになった」に入ります。' : 'この7日は、「' + esc(r.now.name) + '」を練習中です。' + (r.now.of ? '最近の' + r.now.of + '問のうち' + r.now.hit + '問を、1回目に一人でできました。' : '');
    else t = 'この7日は、まだ解いた記録がありません。';
    var row = function (n, all, x, y, u) { var m = Math.max(all, 1); return '<div><span>' + n + '</span><span class="num"><span class="was">' + (all - x) + ' → </span><b>' + all + '</b>' + u + '</span><div class="bar" aria-hidden="true"><i class="p" style="flex:' + (all - x) / m + '"></i><i style="flex:' + x / m + '"></i></div><small class="sub num">この7日で ＋' + x + '（その前の7日は ＋' + y + '）</small></div>'; };
    return '<section><p class="sub" style="margin:0">' + esc(r.name) + 'さん　この7日の伸び</p><p class="say">' + t + '</p>' + (U.length ? '<div class="tl">' + U.slice(0, 6).map(function (g) { return '<div class="t got new"><b>' + esc(g.name) + '</b>' + (ex(g) ? '<small>' + ex(g) + '</small>' : '') + '</div>'; }).join('') + (U.length > 6 ? '<div class="t"><b>ほか ' + (U.length - 6) + '単元</b></div>' : '') + '</div>' : '') + (F.length ? tag('はじめから一人でできると確かめられた単元') + '<div class="tl">' + F.map(function (g) { return '<div class="t got"><b>' + esc(g.name) + '</b></div>'; }).join('') + '</div>' : '') + (S3.length ? tag('「3問だけ」で、3問とも一人で合った所') + '<div class="tl">' + S3.map(function (g) { return '<div class="t got"><b>' + esc(g.name) + '</b></div>'; }).join('') + '</div>' : '') + (KJ.length ? tag('見ないで書けるようになった字') + chars(KJ) : '')
      + '<div class="ab"><p class="sub" style="margin:0">7日前までの分（灰色）に、この7日で増えた分（緑）</p>' + row('一人でできるようになった単元', r.all.unit, a.unit, b.unit, ' 単元') + (r.all.sn ? row('「3問だけ」で全部合った所', r.all.sn, a.sn, b.sn, ' か所') : '') + row('見ないで書ける字', r.all.kanji + r.all.kana, a.kanji + a.kana, b.kanji + b.kana, ' 字') + row('前はできなかったけれど、日をあけて一人でできた問題や字', r.all.back, a.back, b.back, ' こ') + '</div></section>';
  }
  function total(r) {
    var l = r.line, n = l.length, m = Math.max(4, l[n - 1].n), W = 640, H = 176, x = function (i) { return 34 + (n < 2 ? 0 : i / (n - 1) * (W - 60)); }, y = function (v) { return 170 - v / m * 140; }, p = '';
    l.forEach(function (d, i) { p += (i ? 'H' + x(i).toFixed(1) + 'V' : 'M' + x(0) + ' ') + y(d.n).toFixed(1); });
    return '<section><h2>できるようになった物の合計</h2><p class="sub">' + (r.first < l[0].d ? '最近12週の分です。始めた日は ' : '始めた日（') + md(r.first) + (r.first < l[0].d ? '。' : '）から、') + '一つずつ積み上がります。</p><p class="num"><b style="font-size:30px">' + (r.all.unit + r.all.sn + r.all.kanji + r.all.kana) + '</b>　単元 ' + r.all.unit + (r.all.sn ? '・3問だけ ' + r.all.sn : '') + '・漢字 ' + r.all.kanji + '字' + (r.all.kana ? '・ひらがな ' + r.all.kana + '字' : '') + '</p>'
      + (n > 2 && r.got.length ? '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="できるようになった物の合計。始めた日の ' + l[0].n + ' から、今日の ' + l[n - 1].n + ' まで"><path d="M34 170H' + (W - 26) + '" stroke="var(--line)" stroke-width="2"/><path d="' + p + 'V170H34Z" fill="var(--g2)"/><path d="' + p + '" fill="none" stroke="var(--g)" stroke-width="3"/><circle cx="' + x(n - 1) + '" cy="' + y(l[n - 1].n) + '" r="6" fill="var(--g)" stroke="var(--card)" stroke-width="2"/></svg><div class="xl num"><span>' + md(l[0].d) + '：' + l[0].n + '</span><span>今日：<b>' + l[n - 1].n + '</b></span></div>' : '<p class="sub">' + (r.got.length ? '3日分の記録がたまると' : 'できるようになった物が入ると') + '、ここに線の図が出ます。</p>') + '</section>';
  }
  function then(r) {
    var l = r.then.slice(0, 6), rest = r.then.slice(6), dn = rest.filter(function (x) { return x.now < x.was; }).length; return '<section><h2>始めた時と、今</h2><p class="sub">同じ単元の「はじめの10問」と「最近の10問」で、1回目に一人で正解した数です。</p>' + (l.length ? '<div class="key"><span><i style="background:var(--card);border:3px solid var(--sub);border-radius:50%"></i>はじめ</span><span><i style="background:var(--g);border-radius:50%"></i>今</span></div>' + l.map(function (x) { var a = Math.min(x.was, x.now), b = Math.max(x.was, x.now); return '<div class="th"><span>' + esc(x.name) + '</span><div class="ln" aria-hidden="true"><u class="' + (x.now < x.was ? 'dn' : '') + '" style="left:' + a * 10 + '%;width:' + (b - a) * 10 + '%"></u><i style="left:' + x.was * 10 + '%"></i><i class="n" style="left:' + x.now * 10 + '%"></i></div><span class="r num">' + x.was + ' → <b>' + x.now + '</b> 問</span></div>'; }).join('') + (rest.length ? '<p class="sub">伸びた順の6単元です。ほかに' + rest.length + '単元' + (dn ? '（うち、はじめより少ない所が' + dn + '単元）' : '') + 'あります。</p>' : '') : '<p>1つの単元で20問解くと、ここに出ます。</p>') + '</section>';
  }
  function next(r) {
    var u = r.now, t = u.s === 'got' ? 'できるようになりました。次は、新しい単元へ進みます。' : r.why === 'tomorrow' ? '10問のうち8問はできました。別の日にも、あと' + Math.max(1, 3 - u.other) + '問一人でできれば「できるようになった」に入ります。今日たくさん解くより、明日少し解くほうが進みます。' : !u.n ? 'まだ始めたばかりです。10問のうち8問を一人でできて、別の日にもできれば「できるようになった」に入ります。' : '最近' + u.of + '問のうち' + u.hit + '問を一人でできました。10問のうち8問を一人でできて、別の日にもできれば「できるようになった」に入ります。';
    var hard = u.of >= 10 && u.hit <= 4; return '<section class="next"><div><h2>いま取り組んでいる所と、次の一歩</h2><p style="font-size:19px;margin:8px 0 4px"><b>' + esc(u.name) + '</b>　<span class="sub">' + ex(u) + '</span></p>' + pips(u.hit, u.of) + '<p class="sub" style="margin:2px 0">青＝一人で正解　灰色＝まちがい・ヒントあり　白＝まだ</p><p>' + t + '</p></div>'
      + (hard ? '<p class="box" style="margin:0"><b>少し難しすぎるようです。</b>' + '2問続けて外れると、次の問題から自動で1つ前の単元に下がり、合うようになると少しずつ戻ります。設定を変えなくても大丈夫です。</p>' : '')
      + ((r.weak || []).length ? '<div><h3 style="margin-top:0">苦手かもしれない所</h3><ul style="margin:4px 0;padding-left:1.3em">' + r.weak.slice(0, 5).map(function (u) { return '<li>' + esc(u.name) + '<span class="sub">　最近' + u.of + '問のうち' + u.bad + '問まちがい</span></li>'; }).join('') + '</ul><p class="sub">2日以上の記録で判断しています。数問での見立てなので、外れていることもあります。次の日から、戦いの中のおさらいで出やすくなります。正解が増えると、ここから消えます。</p></div>' : '')
      + ((r.osu || []).length ? '<div style="border-top:1px solid var(--line);margin-top:10px;padding-top:12px"><h2>おうちの人と一緒に解いている単元</h2><ul style="margin:4px 0;padding-left:1.3em">' + r.osu.map(function (u) { return '<li>' + esc(u.name) + ' <span class="sub" style="display:inline-block">これまでに ' + u.n + '問</span>' + (u.may ? '<br><b>一人でできたかもしれません。</b>' + md(u.day) + ' までの別々の日に、ヒントもまちがいも無しで5問続けて合いました。' : '') + '</li>'; }).join('') + '</ul><p class="sub">一人でできた数には入れず、日をあけてまた出します。横で教えたかどうかは、記録からは分かりません。一人で解けていたら、Claude に「一人でできた」と伝えてください。次から数に入れます。</p></div>' : '')
      + (r.probe && r.probe.n ? '<p class="sub">宿題の合間の「おまけの問題」で、苦手を調べています。いままでに' + r.probe.n + '問。だいじょうぶだった単元 ' + r.probe.ok + '、調べている途中の単元 ' + r.probe.yet + '。</p>' : '')
      + (r.dips.length ? '<div><h3 style="margin-top:0">もう一度見直すとよい所</h3><p class="sub">一度できるようになった後、最近の10問で6問以下になった所です。忘れるのは普通のことで、日をあけてまた解けば戻ります。</p>' + tiles(r.dips) + '</div>' : '')
      + (r.back.length ? '<div><h3 style="margin-top:0">ほめる時に使える、最近の「一人でできた」</h3><ul style="margin:4px 0;padding-left:1.3em">' + r.back.slice(-4).reverse().map(function (x) { return '<li>' + (x.b === 'kj' || x.b === 'kn' ? '「' + esc(x.t) + '」の字' : x.b === 'sn3' ? '3問だけの「' + esc(x.t) + '」' : esc(x.t)) + '<span class="sub">　' + md(x.from) + ' はまだ → ' + md(x.day) + ' は一人で</span></li>'; }).join('') + '</ul></div>' : '') + '</section>';
  }
  function map(r) {
    var KJ = r.got.filter(function (g) { return g.b === 'kj'; }), KN = r.got.filter(function (g) { return g.b === 'kn'; });
    return '<section><h2>できるようになった所の地図</h2><p class="sub">緑が増えるほど、一人でできる所が広がっています。</p><div class="key"><span><i style="background:var(--g2)"></i>できるようになった</span><span><i style="background:var(--g2);box-shadow:inset 0 0 0 2px var(--g)"></i>この7日で</span><span><i style="background:var(--b2)"></i>練習中</span><span><i style="border:1px dashed var(--sub)"></i>これから</span>' + (r.dips.length ? '<span><i style="background:var(--y)"></i>見直し中</span>' : '') + '</div>'
      + r.groups.map(function (g) { return '<h3>' + esc(g.name) + '　<span class="sub num">' + g.l.filter(function (u) { return u.s === 'got'; }).length + '</span></h3>' + tiles(g.l.filter(function (u) { return !u.pre; })) + (g.l.some(function (u) { return u.pre; }) ? '<details><summary class="sub">始めた所より前の復習（' + g.l.filter(function (u) { return u.pre; }).length + '単元）</summary>' + tiles(g.l.filter(function (u) { return u.pre; })) + '</details>' : ''); }).join('') + '<h3>別の日に2回書けた漢字　<span class="sub num">' + KJ.length + '字（書いたことのある字 ' + r.wrote + '）</span></h3><p class="sub">3回書けたら「マスター」です。マスターした字は、下の「おぼえた表」で見られます。</p>' + (KJ.length ? chars(KJ) : '<p class="sub">まだありません。</p>') + (r.kana.n ? '<h3>別の日に2回書けたひらがな　<span class="sub num">' + KN.length + '字（基本の' + r.kana.all + '字のうち）</span></h3>' + chars(KN) : '') + '</section>';
  }
  function amount(r) {
    var a = r.week[0].amt, b = r.week[1].amt, n = r.cal.filter(function (d) { return d.n; }).length, f = function (t, x, y, u) { return '<tr><td>' + t + '</td><td>' + y + u + '</td><td><b>' + x + u + '</b></td></tr>'; };
    return '<section><h2>取り組んだ量</h2><p class="sub">たくさん遊べば増える数字です。伸びとは分けて見てください。</p><p>この4週間で <b class="num">' + n + '日</b> 解きました。</p><div class="cal" role="img" aria-label="この4週間で解いた日は ' + n + '日">' + r.cal.map(function (d) { return '<i class="' + (d.n ? 'y' : '') + '" title="' + md(d.d) + ' ' + d.n + '問・字">' + +d.d.slice(8) + '</i>'; }).join('') + '</div><table class="num"><tr><th></th><th>その前の7日</th><th>この7日</th></tr>' + f('解いた日', a.day, b.day, '日') + f('問題', a.q, b.q, '問') + (a.os || b.os ? f('うち、教えて解いた', a.os, b.os, '問') : '') + f('書いた字', a.w, b.w, '字') + f('遊んだ時間', a.min, b.min, '分') + '</table></section>';
  }
  // 今日のニュース（asobu/js/jiji.js）を見たか。子どもの画面と同じ話の題・聞いてみる問い・元の記事を、この7日分だけ
  var JL = []; if (window.Jiji) Jiji.load().then(function (l) { JL = l; if (l.length) draw(); });
  function jiji(v) {
    var h = v.jiji && v.jiji.l || [], no = function (d) { return Date.parse(d + 'T00:00:00Z') / 864e5; }, pl = function (t) { return esc(t.replace(/《[^》]*》/g, '')); };
    var l = JL.map(function (x) { var y = x.y && h.filter(function (z) { return z[0] === x.id; })[0]; return x.y ? Object.assign({}, x, { d: y ? y[1] : '2000-01-01' }) : x; }).filter(function (x) { var n = no(today()) - no(x.d); return n >= 0 && n < 7; }).sort(function (a, b) { return a.d < b.d ? 1 : -1; }); if (!l.length) return '';
    return '<section id="jiji"><h2>今日のニュース</h2><p class="sub">' + (v.small ? R.owari.jiji5 : R.owari.jiji) + '問ほど解いて地図に戻った時に出ます。最後に小さな確かめが1つあります。コインや宿題の数には入りません。止める時は、<a href="../enkaku/">親のリモコン</a>の「今日のニュース」で「出さない」を選びます。' + (v.opt && v.opt.nojiji ? '<br><b>いまは「出さない」になっています。</b>' : '') + (l[0].d === today() ? '' : '<br><b>今日の話は、まだ届いていません。</b>') + '</p><ul style="margin:4px 0;padding-left:1.3em">' + l.map(function (x) {
      var y = h.filter(function (z) { return z[0] === x.id; })[0]; return '<li style="margin:0 0 10px"><b>' + md(x.d) + '　' + pl(x.t) + '</b>　' + (y ? '見た' + (y[3] === 0 ? '（確かめは、答えをもう一度見た）' : '') : x.d === today() ? 'まだ' : '見ていない') + '<br><span class="sub">' + (v.small ? '' : '聞かれるかもしれないこと：' + pl(x.ask) + '<br>') + '元の記事：' + x.src.map(function (a) { return '<a href="' + esc(a[1]) + '" target="_blank" rel="noopener">' + esc(a[0]) + '</a>'; }).join('、') + '</span></li>';
    }).join('') + '</ul></section>';
  }
  function more(r) {
    return '<section><details><summary>くわしい数字</summary><table class="num"><tr><th>単元</th><th>解いた<br>問題</th><th>最近10問で<br>一人で正解</th></tr>' + r.groups.reduce(function (a, g) { return a.concat(g.l.filter(function (u) { return u.n; })); }, []).map(function (u) { return '<tr><td>' + esc(u.name) + '</td><td>' + u.n + '</td><td>' + u.hit + '／' + u.of + '</td></tr>'; }).join('') + '</table></details><details><summary>数え方と、読む時の注意</summary><ul style="padding-left:1.3em;margin:4px 0">'
      + ['「一人で正解」は、1回目に、ヒントもお手本も見ないで合った物だけです。', '算数とほかの教科は、最近の10問で8問以上合い、別の日にも3問以上合ったら「できるようになった」に入れます。算数は、はじめの10問で9問以上合った時も入れます。', '「3問だけ」は、3問とも一人で正解した単元です。3問しかないので、ほかより目安に近い数字です。', '漢字は、日をあけて2回、お手本を見ないで書けた字です。3回目も書けると、「おぼえた表」でマスターになります。字の見分けは機械の目安です。', '答えを選ぶ形では、分からずに選んで当たることもあります。', '数えているのはアプリの中でできたことだけです。学校のテストの点を予想する物ではありません。', 'この画面を作る前からできていた物は、できた日が分からないので「前からできている」と出し、この7日の伸びには数えません。', '「前はできなかった」は、まちがえた時、ヒントやお手本を見た時、「3問だけ」で3問そろわなかった時です。'].map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></details></section>';
  }
  // ---- 壁に貼る紙 ---- 選んだ日に宿題の紙を解いた子の分を、1人1枚ずつ、1回の印刷で全部出す。大人の記録（oya）は入れない
  var kbN = 0;
  // お子さんの記録だけにする：大人の記録（oya）と、iPad でない端末（大人のスマホ・PC）の記録は入れない。iPad の記録が1つも無い時だけ、この端末の物を使う。名前では選ばない（「アオ」は、名前を付けていない記録の初めの名前）
  function dv(x) { return x.key.split('|')[0]; }
  function kids() { var l = L.filter(function (x) { return !x.v.oya; }), p = l.filter(function (x) { return /iPad/.test(x.dev) || x.dev === 'この端末' && navigator.maxTouchPoints > 1 && /iPad|Macintosh/.test(navigator.userAgent); }); return p.length ? p : l; }
  // 1台につき1つ（その日いちばん解いた記録、同じなら新しい方）
  function one(l, day) { var num = function (x) { return (x.days[day] || []).length; }; return l.filter(function (x) { return !l.some(function (y) { return y !== x && dv(y) === dv(x) && (num(y) - num(x) || (y.v.at || 0) - (x.v.at || 0)) > 0; }); }); }
  // 親のリモコンで入れた名札（この端末の中だけ）があれば、ゲームの中の名前の代わりに出す
  function tagOf(x) { var na = function (k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }; return String(na('qa_rimo_na')[dv(x)] || na('qa_mm_na')[x.key] || '').slice(0, 12); }
  function nm(x) { return tagOf(x) || x.v.hero.name; }
  // この画面に出す記録（ほかの端末から見る時は、お子さんの iPad 1台につき1人）
  function shown() { var l = kids(); return l.some(function (x) { return x.dev !== 'この端末'; }) ? one(l, today()) : l; }
  function pks(d) { return one(kids().filter(function (x) { return Kabe.has(x.days[d]); }), d); }
  var SPAN = [['d', '1日の紙'], ['w', '1週間の紙'], ['m', '1か月の紙']], spanNow = '';
  // 夜の自動印刷：つけっぱなしのPCが /qa/seicho/#auto を開くと、今日の分の紙（1人1枚）を1つのファイルに入れて保存する。印刷するのはPCの側。
  // 紙が無い日や読めなかった時も、わけを書いたファイルを出す（PCが、印刷できなかったと知らせられるように）。名前は入れない。#auto=2026-12-27 なら、その日の分（試し刷り用）
  // 1日のまとめ（matome.js）：お子さんの iPad の記録だけを、学年の大きい順に。2週間 遊んでいない記録は入れない。作った画像は中継に預け、メールは中継とは別のプログラムが送る
  // #matome＝今日の分をすぐ預ける、#matome=2026-12-27＝その日の分（試し。t:1 が付き、本人にだけ届く）
  async function matome(day, t) {
    var no = function (d) { return Date.parse(d + 'T00:00:00Z') / 864e5; }, l = L.filter(function (x) { var q = Object.keys(x.v.quiz.days || {}).sort().pop() || ''; return !x.v.oya && /iPad/.test(x.dev) && q && no(day) - no(q) < 14; });
    l.sort(function (a, b) { var g = function (x) { return x.v.small ? 0 : (x.v.pack && x.v.pack.g) || x.v.hero.grade || 0; }; return g(b) - g(a); });
    // iPad は1台を1人が使うので、1台につき1つ（その日いちばん解いた記録、同じなら新しい方）。名前は、親のリモコンで入れた名札（この端末の中だけ）があれば、ゲームの中の名前の代わりに出す
    l = one(l, day);
    l = l.map(function (x) { var n = tagOf(x); return n ? Object.assign({}, x, { v: Object.assign({}, x.v, { hero: Object.assign({}, x.v.hero, { name: String(n).slice(0, 12) }) }) }) : x; });
    var o = await Matome.make(l.map(function (x) { return { x: x, r: Seicho.make(JSON.parse(JSON.stringify(x.v)), x.days, { C: C, R: R, K: QuizKyouka, San: San, sum: Kiroku.sum, teach: Kiroku.teach, today: day }), pic: Kabe.pics(x.v, ART, C, '../asobu/').hero }; }), day, Kabe); if (!o) return null;
    await Hikae.call('mtPut', [{ day: day, jpg: o.jpg, text: o.text, chk: o.chk, n: o.n, kids: o.kids, t: t ? 1 : 0 }]); return o;
  }
  async function auto() {
    var day = (/^#auto=(\d{4}-\d\d-\d\d)$/.exec(location.hash) || [])[1] || today(), o = { v: 1, day: day, kind: Kabe.kind(day), pages: [], seen: L.map(function (x) { return x.at; }).filter(Boolean).sort().pop() || '', err: note === 'ng' ? 'yomenai' : note === 'link' ? 'tsunagi' : '' };
    try { for (var x of pks(day)) { var v = await Kabe.sheet(x.days, { day: day, span: o.kind, name: nm(x), pics: Kabe.pics(x.v, ART, C, '../asobu/') }); for (var b of v ? v.pages : []) o.pages.push(await new Promise(function (ok, ng) { var r = new FileReader(); r.onload = function () { ok(r.result.split(',')[1]); }; r.onerror = ng; r.readAsDataURL(b); })); } } catch (e) { console.error(e); o.err = 'tsukurenai'; }
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' })); a.download = 'kabe_' + day + '.json'; document.body.appendChild(a); a.click(); document.title = 'kabe ok';
    // 印刷用のファイルを出した後で、まとめを預ける（失敗しても、印刷は止めない）。今日の分だけ（前の日を指定した試し刷りと、記録を読めなかった時は預けない）
    if (day === today() && !o.err) try { await Promise.race([matome(day), new Promise(function (ok) { setTimeout(ok, 60000); })]); } catch (e) { console.error(e); } setTimeout(function () { window.close(); }, 5000);
  }
  async function wall(pick) {
    var box = $('kb'), ds = {}, n = ++kbN; kids().forEach(function (x) { Object.keys(x.days).forEach(function (d) { if (Kabe.has(x.days[d])) ds[d] = 1; }); }); ds = Object.keys(ds).sort().reverse().slice(0, 14); box.hidden = !ds.length; if (!ds.length) return;
    var day = ds.indexOf(pick) >= 0 ? pick : ds[0], ks = pks(day), sp = spanNow || Kabe.kind(day);
    box.innerHTML = '<section><h2>壁に貼る紙</h2><p class="sub">宿題の紙が1枚終わるごとに、ビルが1階のびます。どの本の何ページをやったかも分かります。前の日までの分も入るので、毎日貼りかえてください。日曜は1週間、月の終わりは1か月のまとめになります。</p><div class="row"><select aria-label="日にち">' + ds.map(function (d) { return '<option value="' + d + '"' + (d === day ? ' selected' : '') + '>' + md(d) + (d === today() ? '（今日）' : '') + '</option>'; }).join('') + '</select><select data-sp aria-label="まとめ方">' + SPAN.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === sp ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select><button class="pr" disabled>用意しています…</button><button data-pdf disabled>PDFを残す</button></div><div class="im"></div></section>';
    box.querySelector('select').onchange = function (e) { spanNow = ''; wall(e.target.value); }; box.querySelector('[data-sp]').onchange = function (e) { spanNow = e.target.value; wall(day); };
    var pr = box.querySelector('.pr'), pdf = box.querySelector('[data-pdf]'), all = [];
    try {
      for (var x of ks) { var v = await Kabe.sheet(x.days, { day: day, span: sp, name: nm(x), pics: Kabe.pics(x.v, ART, C, '../asobu/') }); if (n !== kbN) return; all = all.concat(v.pages); }
      await A4.out.put(all); if (n !== kbN) return; var f = new File([await A4.kit.pdf(all)], 'のびるビル_' + day + '.pdf', { type: 'application/pdf' });
      document.querySelectorAll('#a4pr img').forEach(function (i, k) { var m = new Image(); m.src = i.src; m.alt = nm(ks[k]) + 'さんの紙'; box.querySelector('.im').appendChild(m); });
      pr.textContent = '印刷する（' + all.length + '枚）'; pr.disabled = pdf.disabled = false; pr.onclick = function () { if (navigator.standalone && A4.out.can(f)) A4.out.share(f); else A4.out.paper(f); }; pdf.onclick = function () { if (A4.out.can(f) && !/Windows/.test(navigator.userAgent)) A4.out.share(f); else A4.out.down(f); };
    } catch (e) { console.error(e); pr.textContent = '作れませんでした'; }
  }
  // おぼえた表（../asobu/js/oboe.js）。選んでいるお子さんの分。漢字の一覧は、ボタンを押した時だけ読む
  var KJ = null, KW = null, obNow = '';
  function oboe(x) {
    var b = $('ob'), k = x ? x.key + x.at : ''; b.hidden = !x; if (!x || k === obNow) return; obNow = k;
    Oboe.mount(b, { name: nm(x), ruby: false, get: async function () {
      if (!KJ) { var r = await fetch('../asobu/data/kanji.json' + V); if (!r.ok) throw new Error('kanji'); var r2 = await fetch('../asobu/data/kana.json' + V); if (!r2.ok) throw new Error('kana'); KW = Kanji.kana(await r2.json()); KJ = Kanji.load(await r.json()); }
      var s = JSON.parse(JSON.stringify(x.v)); C.upgrade(s); if (s.pack && !s.small && !s.oya) C.fk.seed(s, x.days, Kiroku.sum); return C.fk.sheet(s, KJ, KW, today());
    } });
  }
  var NOW = null, went = false; Mikaesu.on($('m'), function () { return NOW; }, function () { draw(); });
  function draw() {
    if (!C) return; var S = shown(), x = S.filter(function (y) { return y.key === sel; })[0] || S.slice().sort(function (a, b) { return (b.v.quiz.all || 0) - (a.v.quiz.all || 0); })[0], m = $('m'), dup = {}; S.forEach(function (y) { dup[nm(y)] = (dup[nm(y)] || 0) + 1; });
    $('ks').hidden = S.length < 2; $('ks').innerHTML = S.map(function (y) { return '<button data-i="' + esc(y.key) + '" aria-pressed="' + (y === x) + '">' + esc(nm(y)) + (dup[nm(y)] > 1 ? '（' + esc(y.dev) + '）' : '') + '</button>'; }).join('');
    if (!busy || L.length) $('msg').hidden = !!S.length || busy; if (!S.length && !busy) $('msg').innerHTML = '<b>まだ記録がありません。</b><br>あそぶページで問題を解くと、ここに成長が出ます。';
    m.hidden = !x; if (x) {
      if (!busy) $('at').textContent = x.dev === 'この端末' ? 'この端末の記録です。' : x.dev + 'の記録です。' + x.at + ' に届いた分まで。'; if (!busy && dup[nm(x)] > 1) $('at').textContent += ' 同じ名前でも、端末ごとに別の記録です（足していません）。';
      var r = Seicho.make(JSON.parse(JSON.stringify(x.v)), x.days, { C: C, R: R, K: QuizKyouka, San: San, sum: Kiroku.sum, teach: Kiroku.teach, today: today() }); r.name = nm(x);
      NOW = x; m.innerHTML = r.first ? head(r) + Mikaesu.html(x, { name: nm(x), kids: S.length > 1 ? $('ks').innerHTML : '', at: busy ? '' : x.at, today: today(), full: Hikae.full() && /^[0-9a-f]{12}$/.test(dv(x)) }) + '<div class="g2"><div>' + total(r) + then(r) + '</div><div>' + next(r) + jiji(x.v) + amount(r) + '</div></div>' + map(r) + more(r) : '<section><p>まだ解いた問題がありません。</p></section>';
    } else if (!busy) $('at').textContent = '';
    oboe(x); if (!busy && !went && location.hash === '#mikaesu' && $('mikaesu')) { went = true; $('mikaesu').scrollIntoView(); }   // 親のリモコンの「まちがいを見返す」から来た時
    $('nt').innerHTML = busy ? '' : note === 'ipad' ? '<div class="box"><b>iPadの記録は、まだ届いていません。</b><p>iPadで「あそぶページ」を開き、1分ほどそのままにすると、自動で届きます。それでも届かない時は、<a href="../hikae/">端末の控え</a>の「つなぐリンクを作る」でつなぎます。</p></div>' : note === 'ng' ? '<div class="box">ほかの端末の記録を読めませんでした。電波を確かめて、上の「読み直す」を押してください。</div>' : note === 'link' && !L.length ? '<div class="box">ほかの端末の記録は、勉強アプリをつないだ端末（スマホ・PC）で開くと見られます。</div>' : '';
  }
  $('ks').onclick = function (e) { var b = e.target.closest('[data-i]'); if (!b) return; sel = b.dataset.i; put('qa_seichoSel', sel); draw(); scrollTo(0, 0); };
  $('m').addEventListener('click', function (e) { var b = e.target.closest('#mikaesu [data-i]'); if (!b) return; sel = b.dataset.i; put('qa_seichoSel', sel); draw(); $('mikaesu').scrollIntoView(); });   // 一覧の中でも、お子さんを選べる
  $('re').onclick = load; if (/asobu/.test(document.referrer)) $('bk').href = '../asobu/';
  try { sel = localStorage.getItem('qa_seichoSel') || ''; } catch (e) { }
  Promise.all(['rules', 'town', 'art'].map(function (f) { return fetch('../asobu/data/' + f + '.json' + V).then(function (r) { if (!r.ok) throw new Error(f); return r.json(); }); })).then(function (a) {
    R = a[0]; ART = a[2]; C = GameCore.make(R, GameRules, a[1], QuizKyouka); C.San = San; San.init(R.learn.steps, R.learn.grades[2], Quiz); return load().then(function () { if (/^#auto(=|$)/.test(location.hash)) return auto(); var h = /^#matome(?:=(\d{4}-\d\d-\d\d))?$/.exec(location.hash); if (h) return matome(h[1] || today(), !!h[1]).then(function (o) { document.title = o ? 'matome ok' : 'matome 0'; }, function (e) { console.error(e); document.title = 'matome ng'; }); });
  }).catch(function (e) { console.error(e); $('msg').textContent = '読み込めませんでした。電波を確かめて、もう一度開いてください。'; });
})();
