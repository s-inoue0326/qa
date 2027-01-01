// 親の画面。中継の enList で全員の今の値を読み、変えた項目だけを enPut で送る。10秒ごとに読み直し、届いたかどうかを出す。
(function () {
  'use strict';
  var H = Hikae, K = Enkaku, $ = function (i) { return document.getElementById(i); }, D = null, MON = {}, SET = {}, open = '', ed = {}, edit = '', busy = false, sending = false, msg = '', last = {}, EACH = 10000;
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hm(t) { var d = new Date(t), n = new Date(); return (d.toDateString() === n.toDateString() ? '' : (d.getMonth() + 1) + '/' + d.getDate() + ' ') + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  function mon(id) { return MON[id] || id; }
  var OP = {
    bgm: ['音楽', 'あり', 'なし'], sound: ['効果音', 'あり', 'なし'], low: ['音の大きさ', '小さい', 'ふつう'], yomi: ['問題の読み上げ', '出たらすぐ', '押した時だけ'], ruby: ['ふりがな', 'あり', 'なし'], auto: ['仲間の技', 'おまかせ', '自分で選ぶ'], calm: ['敵の出方', '聞いてから', '急に出る'], still: ['絵の動き', '止める', '動く'], slow: ['よける合図', 'ゆっくり', '速い'], wait: ['よけ方', '場所を選ぶ', '円に合わせる'], free: ['よける回数', '何回でも', '続けて2回まで'], noauto: ['地図の「オート」のボタン', '出さない', '出す'], nokami: ['遊ぶ前に、紙を食べさせる', 'なしでも始められる', '食べさせてから'], noshi: ['寝かせたままでは遊べない決まり', '使わない', '使う'], nome: ['目の休憩（30分に1回、20秒）', '出さない', '出す'], nojiji: ['今日のニュース（1日1回）', '出さない', '出す']
  };
  var LI = { ans: ['助けの出し方', [['step', '少しずつ減らす'], ['self', 'はじめから自分で'], ['pick', 'いつも出す']]], rq: ['問題と漢字を書く回数', [['many', '多め'], ['norm', 'ふつう'], ['few', '少なめ']], '戦いで、問題や書き取りが出る回数です。'], mode: ['敵の強さ', [['easy', 'やさしい'], ['normal', 'ふつう'], ['hard', 'むずかしい']]] };
  function label(k, v) {
    if (k === 'os') return 'おすすめの設定を「' + ((SET[v] || {}).name || v) + '」に'; if (k === 'calmset') return v ? '落ち着いて遊べる設定' : ''; if (k === 'first') return 'はじめの仲間を ' + mon(v) + ' に交換'; if (k === 'friend' && v === 't1') return 'たまごを1つ とどける'; if (k === 'friend' && /^u[1-4]$/.test(v)) return '進化の進みを ' + mon('p' + v[1]) + ' から引きつぐ'; if (k === 'friend' && /^j(0|50|99)$/.test(v)) return { j0: '待っている紙の時間を 付ける', j50: '今日は 紙の時間を 自動で付ける', j99: '待っている紙の時間を 付けない' }[v]; if (k === 'friend' && /^j\d+$/.test(v)) return '紙の時間を ' + v.slice(1) + '面分 足す'; if (k === 'friend') return '連れて行く仲間を ' + mon(v) + ' に'; if (k === 'coin') return 'コインを ' + (v > 0 ? v + 'まい足す' : -v + 'まい減らす'); if (k === 'undo') return '元に戻す'; if (k === 'ne') return '寝た時こくの答えへの返事「' + { y: '合っている', n: 'ちがう', u: '分からない' }[v.slice(10)] + '」'; if (k === 'plan') return '毎日の問題の種類と量を調整'; if (k === 'austop') return 'オートを止める'; if (k === 'nm') return '記録の名前を変える'; if (k === 'oya') return v ? '大人の記録にする（子どもの画面に出さない）' : '子どもの記録にもどす';
    if (LI[k]) return LI[k][0] + 'を「' + LI[k][1].filter(function (x) { return x[0] === v; }).map(function (x) { return x[1]; })[0] + '」に'; var o = OP[k.slice(2)]; return o ? o[0] + 'を「' + o[v ? 1 : 2] + '」に' : k;
  }
  // 寝た時こくの答え（enkaku.js の state の ne）。「早く寝た」だけに、確かめるボタンを出す。1＝抜き打ちに当たった日
  var NK = { a: '9時より前', b: '9時から10時', c: '10時より後', d: 'ねむれなかった・分からない' }, NV = { y: '合っていた', n: 'ちがった', u: '分からない' };
  function nes(k) { return String(k.ne || '').split(',').filter(Boolean).map(function (x) { var t = new Date(x.slice(0, 10) + 'T12:00:00'); t.setDate(t.getDate() - 1); return { d: x.slice(0, 10), k: x[10], c: x[11] === '1', v: x[12], t: (t.getMonth() + 1) + '/' + t.getDate() + 'の夜' }; }).reverse(); }
  function sent(d, k, x) { return d.q.some(function (q) { return q.who === k.id && q.c.ne && q.c.ne.slice(0, 10) === x.d; }); }
  function due(d, k) { return nes(k).filter(function (x) { return x.k === 'a' && x.c && x.v === '-' && !sent(d, k, x); }); }
  function neru(d, k) {
    var l = nes(k); if (!l.length) return ''; var h = function (x) { var b = x.k === 'a' && x.v === '-' && !sent(d, k, x); return '<li' + (b && x.c ? ' class="due"' : '') + '><div>' + x.t + '：<b>' + NK[x.k] + '</b>' + (NV[x.v] ? '（' + NV[x.v] + '）' : sent(d, k, x) ? '（返事を送りました）' : '') + '</div>' + (b ? (x.c ? '<div class="sub">抜き打ちチェックの日です。確かめてください。</div>' : '') + '<div class="op">' + [['y', '合っている'], ['n', 'ちがう'], ['u', '分からない']].map(function (v) { return '<button data-ne="' + x.d + v[0] + '">' + v[1] + '</button>'; }).join('') + '</div>' : '') + '</li>'; }, u = l.filter(function (x, i) { return !i || x.c && x.v === '-'; }), o = l.filter(function (x) { return u.indexOf(x) < 0; });
    return '<div class="f ne"><b>ふとんに入った時こくの答え</b><ul>' + u.map(h).join('') + '</ul>' + (o.length ? '<details' + (NO[d.dev + '|' + k.id] ? ' open' : '') + ' data-no><summary>前の日の答え</summary><ul>' + o.map(h).join('') + '</ul></details>' : '') + '<p class="sub">「合っている」でコイン＋10、「ちがう」でコイン−20（小さい子の問題の記録では、減りません）。今日の答えなら、今日の攻撃の強さもなくなります。少しのずれは「合っている」にしてください。まちがえて押したら「最後の変更を元に戻す」で戻せます。</p></div>';
  }
  var NO = {}, OY = false;
  function say(c) { return Object.keys(c).map(function (k) { return label(k, c[k]); }).filter(Boolean).join('、'); }
  var NG = { zumi: 'もう返事が入っているため', nakama: 'その仲間を、今は連れていないため', nai: '記録が見つからないため', jun: '後から変えた物が先にあるため', mada: 'まだ遊び始めていないため', ippai: 'まっている たまごが いっぱいか、もう全員に会ったため' };
  function now(k, x) { return x === 'os' || x === 'coin' ? null : x === 'calmset' ? !!k.opt.calm : x.slice(0, 2) === 'o_' ? !!k.opt[x.slice(2)] : k[x]; }
  function btns(key, k, x, l) { var v = ed[key] && x in ed[key] ? ed[key][x] : now(k, x); return '<div class="op" role="group">' + l.map(function (o) { return '<button data-s="' + x + '" data-v="' + esc(JSON.stringify(o[0])) + '" aria-pressed="' + (o[0] === v) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'; }
  function nameOf(key) { var z = find(key.replace('_', '|')); return z.k ? Na.rec(z.d.dev, z.k.id, z.d.now === z.k.id) || Na.player(z.d.dev, z.k.id) || (z.k.kind === 'girl' ? '女の子' : '男の子') + 'の主人公・レベル' + z.k.lv : ''; }
  // 追い越さない相手（中継の enPair）。押したらすぐ決まる。相手の iPad とは、レベルの数字だけをやり取りする
  function pair(key, k) {
    if (k.pair === undefined) return ''; var my = key.replace('|', '_'), p = k.pair, l = []; D.forEach(function (d) { d.kids.forEach(function (x) { var t = d.dev + '_' + x.id; if (!Na.kind(d.dev, x) && t !== my && !(x.pair && x.pair.to === my && !x.pair.auto)) l.push([t, nameOf(t)]); }); }); if (!l.length) return '';
    return '<div class="f"><b>レベルを追い越さない相手</b><div class="op" role="group"><button data-p="-" aria-pressed="' + !p + '">決めない</button>' + l.map(function (x) { return '<button data-p="' + esc(x[0]) + '" aria-pressed="' + !!(p && p.to === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div><p class="sub">選ぶとすぐ決まります。相手に並ぶと、相手が上がるまでレベルは止まり、その分コインが増えます。今のレベルは下がりません。' + (p && p.auto ? ' 今は、年齢から自動で選んでいます。' : '') + '</p></div>';
  }
  function form(key, k) {
    var e = ed[key] || {}, fr = k.friends.split(',').filter(Boolean), nf = e.first && e.first !== k.first ? fr.map(function (f) { return f === k.first ? e.first : f === e.first ? k.first : f; }) : fr, cur = e.friend || (k.friend === k.first && e.first ? e.first : k.friend);
    var h = '<div class="f"><b>はじめの仲間を交換する</b>' + (k.first ? btns(key, k, 'first', K.FIRST.map(function (p) { return [p, mon(p)]; })) + '<p class="sub">今の子と入れかわります。レベルや、ほかの仲間は、そのままです。</p>' : '<p class="sub">この記録には、はじめの仲間がいません。</p>') + '</div>';
    if (nf.length > 1) h += '<div class="f"><b><label for="fr">連れて行く仲間</label></b><select id="fr" data-c="friend">' + nf.filter(function (f, i) { return nf.indexOf(f) === i; }).map(function (f) { return '<option value="' + esc(f) + '"' + (f === cur ? ' selected' : '') + '>' + esc(mon(f)) + '</option>'; }).join('') + '</select></div>';
    h += pair(key, k); h += '<div class="f"><b>おすすめの設定（学年・年齢）</b>' + btns(key, k, 'os', Object.keys(SET).map(function (x) { return [x, SET[x].name]; })) + (e.os ? '<p class="sub">' + esc(SET[e.os].about || '') + ' 助けの出し方・敵の強さなども、まとめて変わります。</p>' + btns(key, k, 'calmset', [[false, 'ふつう'], [true, '落ち着いて遊べる設定も入れる']]) : '') + '</div>';
    Object.keys(LI).forEach(function (x) { h += '<div class="f"><b>' + LI[x][0] + '</b>' + btns(key, k, x, LI[x][1]) + (LI[x][2] ? '<p class="sub">' + LI[x][2] + '</p>' : '') + '</div>'; });
    ['nokami', 'noauto', 'bgm', 'sound', 'low', 'yomi', 'noshi', 'nome', 'nojiji'].filter(function (x) { return x in k.opt; }).forEach(function (x) { h += '<div class="f"><b>' + OP[x][0] + '</b>' + btns(key, k, 'o_' + x, [[true, OP[x][1]], [false, OP[x][2]]]) + '</div>'; });
    h += '<div class="f"><b><label for="co">コイン（今は ' + k.coin + 'まい）</label></b><select id="co" data-c="coin">' + [0, 50, 100, 300, 500, 1000, -50, -100].map(function (n) { return '<option value="' + n + '"' + ((e.coin || 0) === n ? ' selected' : '') + '>' + (n ? (n > 0 ? n + 'まい足す' : -n + 'まい減らす') : '変えない') + '</option>'; }).join('') + '</select></div>';
    h += '<details class="f"' + (e._more ? ' open' : '') + '><summary>ほかの設定</summary>' + ['ruby', 'auto', 'calm', 'still', 'slow', 'wait', 'free'].map(function (x) { return '<div class="f"><b>' + OP[x][0] + '</b>' + btns(key, k, 'o_' + x, [[true, OP[x][1]], [false, OP[x][2]]]) + '</div>'; }).join('') + '</details>';
    var c = want(key, k), n = Object.keys(c).length; return h + '<div class="ft">' + (n ? '<div>' + esc(say(c)) + '</div>' : '') + '<button class="go wide" data-go' + (n && !sending ? '' : ' disabled') + '>' + (sending ? '送っています…' : n ? 'この内容を送る' : '変える所を選んでください') + '</button></div>';
  }
  // 今の値とちがう物だけ
  function want(key, k) {
    var e = ed[key] || {}, c = {}; Object.keys(e).forEach(function (x) { if (x[0] !== '_' && (e.os && x !== 'coin' && x !== 'first' && x !== 'friend' || e[x] !== now(k, x)) && !(x === 'coin' && !e[x])) c[x] = e[x]; });   // おすすめと一緒に押した物は、今と同じ値でも送る（おすすめに上書きされないように）
    if (c.first && e.friend) { c.friend = e.friend; if (k.friend === k.first && e.friend === c.first) delete c.friend; } if (e.os) c.calmset = 'calmset' in e ? e.calmset : now(k, 'calmset'); else delete c.calmset; return c;
  }
  function card(d, k) {
    var key = d.dev + '|' + k.id, n = Na.rec(d.dev, k.id, d.now === k.id), pn = Na.player(d.dev, k.id), t = Date.now(), on = d.now === k.id && t - d.at < 330000, who = (k.kind === 'girl' ? '女の子' : '男の子') + 'の主人公', q = d.q.filter(function (x) { return x.who === k.id; }), r = d.r.filter(function (x) { return x.who === k.id; }).slice(-3).reverse();
    var h = '<section data-key="' + key + '"><h2>' + esc(n || pn || who + '・レベル' + k.lv) + '<button data-n>' + (n ? '名前を直す' : '名前を付ける') + '</button></h2>' + (edit === key ? '<form class="nf"><input maxlength="12" value="' + esc(n || '') + '" aria-label="名前"><button>決める</button></form><p class="sub">名前は、この端末の中だけに残ります。</p>' : '');
    h += '<p class="sub">' + esc([pn ? 'ゲームの中の名前は「' + pn + '」' : '', who + '・レベル' + k.lv, mon(k.friend) + 'と冒険中', 'コイン' + k.coin, k.sch ? '宿題は' + k.sch + '年' : '', k.small ? '小さい子の問題' : '', d.name].filter(Boolean).join('・')) + '</p><p class="st' + (on ? ' on' : '') + '"><i></i><span>' + (on ? 'いま開いています' : '最後に開いていたのは ' + hm(d.now === k.id ? d.at : k.at || d.at)) + '</span></p>';
    if (k.pair) h += '<p class="sub">' + esc(nameOf(k.pair.to)) + ' のレベルを追い越しません。</p>';
    h += neru(d, k);
    q.forEach(function (x) { h += '<div class="wt"><span>' + esc(say(x.c)) + '<br><span class="sub" style="color:inherit">' + hm(x.at) + ' に送りました。' + (on ? '戦いの合間に、自動で変わります。' : 'この子が次に遊ぶ時に、自動で変わります。') + '</span></span><button data-cut="' + esc(x.id) + '">取り消す</button></div>'; });
    var last = k.log.filter(function (x) { return !x.off && !x.c.undo && !K.once(x.c) && !K.tama(x.c); }).pop(); r.forEach(function (x) { h += '<div class="wt' + (x.ng ? '' : ' ok') + '"><span>' + esc(x.c.undo ? '元に戻す' : say(x.c)) + '<br><span class="sub" style="color:inherit">' + hm(x.end) + (x.ng ? ' 変えられませんでした' + (NG[x.ng] ? '（' + NG[x.ng] + '）' : '') : x.c.undo ? ' 元に戻しました' : ' 変わりました') + '</span></span></div>'; });
    if (last && !q.some(function (x) { return x.c.undo; })) h += '<p><button data-un="' + esc(last.id) + '">最後の変更を元に戻す（' + hm(last.at) + '）</button></p>';
    return h + (open === key ? form(key, k) + '<p><button data-op>閉じる</button></p>' : (on ? '<button class="wide" data-au style="margin-bottom:8px">いますぐオートを止める</button>' : '') + '<button class="go wide" data-op>この子のゲームを変える</button>') + '</section>';
  }
  function draw(soft) {
    if (soft && document.activeElement && document.activeElement.tagName === 'SELECT') return;   // 選んでいる最中は、読み直しで閉じない
    if (edit && document.querySelector('.nf input') && document.activeElement === document.querySelector('.nf input')) return; if (document.activeElement && document.activeElement.tagName === 'SELECT') document.activeElement.blur();
    $('m').innerHTML = msg ? '<div class="box ng" role="alert">' + esc(msg) + '</div>' : ''; if (!D) return; var du = []; D.forEach(function (d) { d.kids.forEach(function (k) { if (!Na.kind(d.dev, k) && due(d, k).length) du.push(esc(nameOf(d.dev + '_' + k.id))); }); }); if (du.length) $('m').innerHTML += '<div class="box due"><b>抜き打ちチェックがあります</b><br>' + du.join('、') + 'が「早く寝た」と答えました。下のボタンで、合っているかを教えてください。</div>'; var l = [], oya = []; D.forEach(function (d) { d.kids.forEach(function (k) { var z = Na.kind(d.dev, k); if (z !== 'non') (z ? oya : l).push([d, k]); }); });   // 始めただけで使っていない記録は出さない。大人の記録は、下にたたんで分ける
    l.sort(function (a, b) { return Math.max(b[1].at, b[0].now === b[1].id ? b[0].at : 0) - Math.max(a[1].at, a[0].now === a[1].id ? a[0].at : 0); });
    $('l').innerHTML = l.length ? l.map(function (x) { return card(x[0], x[1]); }).join('') + (oya.length ? '<details class="oy"' + (OY ? ' open' : '') + ' data-oy><summary>大人の記録（' + oya.length + '）</summary>' + oya.map(function (x) { return card(x[0], x[1]); }).join('') + '</details>' : '') + '<p class="sub">10秒ごとに、自動で読み直します。遊んだ記録やレベルは、ここからは消えません。</p>' : '<div class="box"><b>まだ、つながったお子さんの端末がありません。</b><br>お子さんの端末を <a href="../hikae/">端末の控え</a> の「つなぐリンク」で1回つなぐと、ここに出ます。</div>';
  }
  function find(key) { var a = key.split('|'), d = D.filter(function (x) { return x.dev === a[0]; })[0]; return { d: d, k: d && d.kids.filter(function (x) { return x.id === a[1]; })[0] }; }
  function why(e) { var t = String(e && e.message || e); return /使えない操作|NG_FN/.test(t) ? '受け取る側が、まだ新しくなっていません。Claude に知らせてください。' : /KEY_NG/.test(t) ? 'つなぎ直しが必要です。勉強アプリから開き直してください。' : /BUSY/.test(t) ? '混み合っています。もう一度押してください。' : /abort|fetch|network|load failed/i.test(t) ? '通信できませんでした。電波を確かめてください。' : t.slice(0, 80); }
  async function load(force) { if (busy && !force || document.hidden || $('old').hidden) return; /* リモコンの画面の間は読まない */ busy = true; try { var r = await H.call('enList', []); if (!Array.isArray(r)) throw new Error('形が違います'); D = r; msg = ''; if (!Na.ready) Na.load(H).then(function () { Na.ready = true; draw(true); }, console.error); } catch (e) { msg = why(e); } busy = false; draw(!force); }
  async function act(fn, x) { if (sending) return; sending = true; draw(); var j = JSON.stringify(x), g = [x]; if (fn === 'enPut') { if (last.j !== j) last = { j: j, id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) }; g.push(last.id); }   // 返事が届かず同じ内容を送り直しても、番号が同じなので1回しか入らない
    try { await H.call(fn, g); last = {}; sending = false; await load(true); return true; } catch (e) { sending = false; msg = why(e); draw(); scrollTo(0, 0); return false; } }
  $('l').addEventListener('click', async function (ev) {
    var b = ev.target.closest('button'), s = b && b.closest('section'); if (!s) return; var key = s.dataset.key, a = key.split('|'), z = find(key), t = b.dataset; if (!z.k) return;
    if ('op' in t) { open = open === key ? '' : key; ed = {}; draw(); } else if ('n' in t) { edit = edit === key ? '' : key; draw(); var i = s.isConnected ? null : document.querySelector('.nf input'); if (i) i.focus(); }
    else if (t.s) { var e = ed[key] = ed[key] || {}, v = JSON.parse(t.v); if (t.s === 'os' && e.os === v) { delete e.os; delete e.calmset; } else e[t.s] = v; if (t.s === 'first') delete e.friend; draw(); }
    else if (t.ne) await act('enPut', { dev: a[0], who: a[1], c: { ne: t.ne } }); else if (t.p) await act('enPair', { dev: a[0], who: a[1], to: t.p }); else if ('au' in t) await act('enPut', { dev: a[0], who: a[1], c: { austop: true } }); else if (t.cut) await act('enCut', { dev: a[0], id: t.cut }); else if (t.un) await act('enPut', { dev: a[0], who: a[1], c: { undo: t.un } });
    else if ('go' in t) { var c = want(key, z.k); if (Object.keys(c).length && await act('enPut', { dev: a[0], who: a[1], c: c })) { open = ''; ed = {}; draw(); var n = document.querySelector('[data-key="' + key + '"]'); if (n) n.scrollIntoView({ block: 'start' }); } }
  });
  $('l').addEventListener('change', function (ev) { var c = ev.target.dataset.c, s = ev.target.closest('section'); if (!c) return; var e = ed[s.dataset.key] = ed[s.dataset.key] || {}; e[c] = c === 'coin' ? +ev.target.value : ev.target.value; ev.target.blur(); draw(); });
  $('l').addEventListener('toggle', function (ev) { var s = ev.target.closest('section'); if ('oy' in ev.target.dataset) { OY = ev.target.open; return; } if (ev.target.tagName !== 'DETAILS' || !s) return; if ('no' in ev.target.dataset) { NO[s.dataset.key] = ev.target.open; return; } (ed[s.dataset.key] = ed[s.dataset.key] || {})._more = ev.target.open; }, true);
  $('l').addEventListener('submit', function (ev) { ev.preventDefault(); var k = ev.target.closest('section').dataset.key, z = find(k), a = k.split('|'); Na.set(a[0], a[1], ev.target.querySelector('input').value, !!z.d && z.d.now === a[1] && !Na.kind(a[0], z.k)); edit = ''; draw(); });
  window.Kuwashii = { load: load, due: due, why: why };                 // 「くわしい設定」を開いた時（rimo_page.js）
  (async function () {
    if (!H.full()) { $('l').innerHTML = '<div class="box"><b>この端末は、勉強アプリにつながっていません。</b><br>勉強アプリを使っている端末（ふだんのスマホ）で、このページを開いてください。</div>'; return; }
    try { var g = await Promise.all(['rules', 'town'].map(function (f) { return fetch('../asobu/data/' + f + '.json?v=223').then(function (r) { return r.json(); }); })); g[0].monsters.concat(g[1].starters).forEach(function (m) { MON[m.id] = m.name; }); ['g1', 'g2', 'g3', 'g4', 'y5', 'y3'].forEach(function (x) { SET[x] = g[0].osusume[x]; }); } catch (e) { msg = why(e); }
    await load(); setInterval(load, EACH); document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
  })();
})();
