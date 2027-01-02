// 撮った紙を裏で読む部品：写真 → 中継（Apps Script の 取り込み.gs）→ Claude が作る → 紙の判定（hantei.js）→ 別の回の Claude が解いて確かめる → Pack.add
// 取り込みページ（toru/）で撮ると同時に読み始め、あそぶページへ移っても続きから読む（途中の様子と写真は、この端末の IndexedDB の kids_pack に置く）
// 1枚＝1まとまり。受付番号（rid）を紙と一緒に残すので、ページが替わって送り直しても、中継は二重に作らない
//   job＝{ id, w 記録の番号, g 学年, same そのままの問題にする, all 学年で入れた, at, p: [紙] }　紙＝{ id まとまりの番号, rid, st, raw, why, n, own その子の宿題に入れた, in 今日の分に足した, sk 学校の宿題（gakkou.js）, mk 先に紙で解いた（matomete.js）、mt 丸つけの一覧、md 丸つけが済んだ、tr・tb やり直した回数（電波・読めない）, nx 次にやり直す時刻 }
//   st：wait 読んでいる → ok できた（id の問題が Pack に入った）／ same・had 前に使った紙／ easy・low 学年がずっと下／ raku かんたんすぎる紙が続いた（裏のAIの判定）／ book 本の表紙だった（問題は作らない）／ play 点つなぎなどの紙／ ng だめ（why＝理由の文、re＝もう一度で直るかもしれない）／ off 消した
(function (root) {
  'use strict';
  var KEY = 'yomu', J = null, B = {}, on = [], run = {}, RUNS = 3, gate = Promise.resolve(), OLD = 864e5, WAIT = [3e3, 8e3, 2e4, 4e4, 6e4, 9e4], tm = 0, DEAD = /NOKEY|LIMIT|CREDIT|KEY_NG|使えない/, NET = /BUSY|abort|fetch|network|load failed/i;
  // 学年で入れた紙（all）の番号は、撮った順に小さくなる：同じ日の紙は番号の大きい方から出る（core.js の packOf）ので、まとめたPDFが、ページの順に出る
  function hex(n) { return Array.from(crypto.getRandomValues(new Uint8Array(n)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function z(n) { return ('0' + n).slice(-2); }
  function day() { var d = new Date(); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  var SV = {};   // この画面が書いた（読んだ）束の印。Safari のタブが2つ開いている時、古いタブが、もう片方で撮った写真の一覧を上書きしないように
  // 書く時は、1つの取引（Pack.mod）の中で「今の一覧を読む→足し合わせる→書く」。中身が同じなら書かない（印だけが変わって、タブを行き来するたびに開き直さないように）。印は localStorage にも置く（ほかのタブが書いたかを、待たずに くらべられる）
  var LAST = '', WQ = Promise.resolve(), MARK = 'yomu_sv';
  function moji(o) { return JSON.stringify(o, function (k, v) { return k === 'sv' ? undefined : v; }); }
  // 紙が読み終わった時（どの道で読み終わっても、書く時に必ずここを通る）に、束の新しさ ut を今にする。yt＝もう数えた紙
  function yometa(o) { if (!o.all && !o.hon) o.p.forEach(function (p) { if (MADA.test(p.st)) delete p.yt; else if (p.st !== 'off' && !p.yt) { p.yt = 1; o.ut = Date.now(); } }); }
  function hoka() { try { var v = KEY === 'yomu' && localStorage.getItem(MARK); return !!v && !SV[v]; } catch (e) { return false; } }
  function keep() {
    if (N.length) nkeep(); if (!J) return WQ; var my = J, k = KEY, t; yometa(my); t = moji(my); if (t === LAST && !hoka()) return WQ; LAST = t;
    return WQ = Pack.mod(k, function (o) {
      if (k === 'yomu' && o && o.p && !SV[o.sv || ''] && !awase(my, o)) return o;
      LAST = moji(my); SV[my.sv = hex(4)] = 1; if (k === 'yomu') try { localStorage.setItem(MARK, my.sv); } catch (e) { console.error(e); } return JSON.parse(JSON.stringify(my));
    }).catch(function (e) { LAST = ''; console.error(e); });
  }
  // ほかのタブが書いた一覧（o）を、この画面の束（my）に足し合わせる。同じ子の束だけ。返事 false＝書かない（向こうの束を、こちらの終わった束で上書きしない・向こうで終わった束を生き返らせない）
  function awase(my, o) {
    var same = o.id === my.id, have = {}, had = {}, n = 0, m = 0, l; SV[o.sv || ''] = 1;
    if (!same && my.end) return false; if (my.all || my.hon || o.all || o.hon || o.w !== my.w || !same && o.end) return true;
    o.p.forEach(function (y) { had[y.rid0] = 1; }); my.p.forEach(function (x) { have[x.rid0] = x; if (!had[x.rid0] && x.st !== 'off') m++; });
    if (o.end && !my.end && !m) { my.end = 1; setTimeout(function () { if (J === my) { J = null; tell(); } }, 0); return false; }
    l = o.p.map(function (y) {
      var x = have[y.rid0]; if (!x) { if (y.st !== 'off') n++; return y; }
      if (x.st !== 'off' && !(x.pass && !y.pass) && (y.st === 'off' || MADA.test(x.st) && !MADA.test(y.st) || x.st === 'ok' && y.st === 'ok' && (y.own && !x.own || y.in && !x.in || y.md && !x.md))) { delete x.told; Object.assign(x, y); } return x;   // 向こうの方が先へ進んでいる紙
    }).concat(my.p.filter(function (x) { return !had[x.rid0] && (same || x.st === 'wait' || matsu(x) || x.st === 'ok' && !x.own); }));   // 向こうが新しく始めた時は、前の束の済んだ紙を持ちこまない
    my.p.length = 0; l.forEach(function (x) { my.p.push(x); }); my.at = Math.max(my.at, o.at); if (o.ut) my.ut = Math.max(my.ut || 0, o.ut); my.oku = (n && m ? my.oku && o.oku : n ? o.oku : m ? my.oku : my.oku || o.oku) ? 1 : 0;   // 「これで ぜんぶ」の後に足した写真があれば、まだ押していない束
    if (n) delete my.end; setTimeout(function () { if (J === my) { tell(); go(); } }, 0); return true;
  }
  var MADA = /^(wait|ng)$/;
  // 直しかけの紙（丸つけした紙で、まだ直していない問題がある）は、次の紙を撮っても・1日たっても消えないように、子ごとの別の置き場（mtn:記録の番号）へ移す。24枚まで（5歳くらいの子は1日6面。読めたのにまだ丸つけしていない紙も、ここで待つ）・3日まで。写真も その間は消さない
  var N = [], NW = null, NMAX = 24, NOLD = 3 * 864e5;
  function nokoP(p) { return !!p.mk && p.st === 'ok' && !!p.in && p.md !== 1 && Array.isArray(p.mt) && p.mt.some(function (o) { return !p.md || o.st !== 1 && !o.f; }); }
  function nkeep() { return NW == null ? Promise.resolve() : Pack.put('mtn:' + NW, JSON.parse(JSON.stringify(N))).catch(function (e) { console.error(e); }); }
  async function nload(w) {
    if (NW === w) return N; var l = await Pack.get('mtn:' + w).catch(function () {}) || [], ok = l.filter(function (p) { return nokoP(p) && Date.now() - (p.nat || 0) < NOLD; }).slice(-NMAX); if (NW === w) return N; N = ok; NW = w;
    l.forEach(function (p) { if (ok.indexOf(p) < 0) Pack.del('yomu:' + p.rid0).catch(function () {}); }); if (ok.length !== l.length) await nkeep(); return N;
  }
  async function azukeru(o) {
    if (!o || o.all || o.hon || !o.w || !o.p) return; var l = Date.now() - toki(o) < NOLD ? o.p.filter(nokoP) : [], old, ids = o.p.filter(function (p) { return p.st === 'ok'; }).map(function (p) { return p.id; }), n; await nload(o.w); n = N.length; old = N;
    N = N.filter(function (p) { return ids.indexOf(p.id) < 0; }).concat(l.map(function (p) { p = JSON.parse(JSON.stringify(p)); p.nat = toki(o); return p; })).slice(-NMAX); if (l.length || N.length !== n) await nkeep();
    old.concat(l).forEach(function (p) { if (!N.some(function (x) { return x.rid0 === p.rid0; }) && !(J && J !== o && J.p.some(function (x) { return x.rid0 === p.rid0; }))) Pack.del('yomu:' + p.rid0).catch(function () {}); });   // 差しかえた紙・入りきらない古い紙は、写真も片づける
  }
  function tell() { on.slice().forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }
  function why(e) {
    var t = String(e && e.message || e), full = root.Hikae && root.Hikae.full();
    return /NOKEY/.test(t) ? full ? 'まだ準備ができていません。Claudeの鍵を入れると使えます（いちばん下の「大人の方へ」）。' : 'まだ準備ができていません。大人の人に聞いてください。' : /LIMIT/.test(t) ? '今日使える分を使い切りました。明日また使えます。' : /CREDIT/.test(t) ? '今月のClaudeの利用枠がなくなりました。' : /BUSY/.test(t) ? 'Claudeが混み合っています。少し待って、もう一度試してください。'
      : /使えない操作/.test(t) ? '取り込みの準備がまだ終わっていません。' : /KEY_NG/.test(t) ? 'この端末のつなぎ直しが必要です。' : /abort|fetch|network|load failed/i.test(t) || e && e.name === 'AbortError' ? '通信できませんでした。電波のよい所で、もう一度試してください。' : t.slice(0, 80);
  }
  async function hikae() { for (var i = 0; i < 40 && !root.Hikae; i++) await wait(500); if (!root.Hikae) throw new TypeError('network'); return root.Hikae; }   // 控えの部品は、あそぶページでは後から読まれる
  // Claude を呼ぶ操作は時間がかかる。同じ受付番号なら、中継は前の返事を返す。まだ作っている途中（BUSY_RETRY）なら、できるまで待つ
  async function call(fn, args, rid) {
    var c = await (await hikae()).cred(), n = 0, k = 0; rid = rid || 'to' + hex(8); if (!c) throw new Error('KEY_NG');
    for (;;) {
      var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 300000);
      try { var r = await fetch(c.api, { method: 'POST', body: JSON.stringify({ fn: fn, args: args, key: c.key, rid: rid }), signal: ac.signal }), j = JSON.parse(await r.text()); if (j.err && /BUSY_RETRY/.test(j.err) && k++ < 20) { await wait(2000); continue; } if (j.err) throw new Error(j.err); return j.res; }
      catch (e) { if (n++ > 1 || !(e instanceof TypeError || e instanceof SyntaxError)) throw e; await wait(3000); } finally { clearTimeout(t); }
    }
  }
  function lostIt(e) { return e instanceof TypeError || e instanceof SyntaxError || !!e && (e.name === 'AbortError' || /BUSY_RETRY/.test(e.message)); }   // 返事が届かなかった（中継では、できているかもしれない）
  function dice(t) { var h = 2166136261, i; t = String(t); for (i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return function () { h = Math.imul(h ^ h >>> 15, 2246822507) + 0x6D2B79F5 | 0; return ((h ^ h >>> 13) >>> 0) / 4294967296; }; }   // 同じ文なら、いつも同じ並び
  function b64(b) { var u = new Uint8Array(b), s = ''; for (var i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }
  async function photo(p) { return B[p.rid0] || (B[p.rid0] = await Pack.get('yomu:' + p.rid0)); }

  // ゲームが印刷した紙（「問題を出す」と、親のリモコンの紙）なら、似た問題ではなく、印刷した問題をそのまま出す。紙に書いた答えの答え合わせになり、前の紙ともくらべられる
  async function dasu(p, J) {
    if (J.all || p.sk || !(p.raw.src || []).length) return; var s = await Yomu.kid(J.w), x = Hantei.mine(s && s.ds, p.raw.src);
    if (!x) try { var r = await fetch((/\/toru\//.test(location.pathname) ? '../../' : '../') + 'enkaku/kami/mondai.json', { cache: 'no-cache' }); x = r.ok ? Hantei.mine(await r.json(), p.raw.src) : null; } catch (e) { console.error(e); } if (!x) return;
    if (mk(p) && Array.isArray(p.raw.mk)) { var had = p.raw.q.map(function (y) { return Matomete.key(y[0]); }); p.raw.mk = x.l.map(function (y) { var i = had.indexOf(Matomete.key(y[2])); if (i < 0) return null; had[i] = null; return p.raw.mk[i]; }); }   // 並びが変わるので、書いた答えも同じ問いの所へ
    p.raw = Object.assign({}, p.raw, { t: x.t, n: x.l.length, q: x.l.map(function (y) { return y.slice(2, 7); }), extra: [], m: [], skip: 0, kind: '', bk: '', pg: '', out: 1 });
  }

  // 5歳の子へ届ける紙（J.chi）：字が読めないので、紙の問題は出さず、同じ種類の「絵と声・指で線を引く」問題にする。送るのは種類と段だけ（中継の形に合わせて、使わない問題を1つ付ける）
  // 点描写・線むすび・迷路はそのまま。ほかは、数の紙＝数える、国語の紙＝ことば、そのほか＝仲間さがし・きまり。小学2年より上の紙は出さない
  async function chii(p) {
    var R = p.raw, no = p.mt ? '' : R.kind === 'cover' ? '表紙のページ' : R.grade > 1 ? '小学生の紙のようです' : !R.kind && !(R.q || []).length && !(R.src || []).length ? '読めませんでした' : ''; if (no) { p.st = 'ng'; p.why = no; return; }
    p.kind = /^(ten|musubi|meiro)$/.test(R.kind) ? R.kind : R.ka === 'sansu' ? 'kazu' : R.ka === 'kokugo' ? 'kotoba' : 'onaji'; var lv = Math.max(0, Math.min(9, Math.floor(+R.lv) || 0));
    await Pack.add({ id: p.id, d: p.hd || day(), g: 6, t: 'chi5:' + p.kind + ':' + lv, n: 1, q: [['1と 2では、大きいのは どれ？', '2', '1', '0', '絵の 問題です。']] }); p.n = 3; p.st = 'ok';
  }

  // 5歳くらいの子が、紙で解いてから撮った面（p.m5）：中継の toMaru5 が、線・丸・数を1問ずつ見る。書きこみがあれば丸つけへ、白い紙なら今までどおり（点つなぎ・めいろは同じ遊び、ほかは絵の問題）
  // 前に出した紙の様子（m5:記録の番号。60日・80枚まで、この端末だけ。送るのは新しい12枚）を一緒に送り、直して撮り直した紙・もう一度撮った紙は、同じ番号にする＝時間は ふえた分だけ
  async function mae5(w) { return (await Pack.get('m5:' + w).catch(function () {}) || []).filter(function (x) { return Date.now() - x.at < 60 * 864e5; }).slice(-80); }
  // 比べる相手：p.mz＝中継が「ちがう紙」と答えた相手だけ（返事が届いた時に足す）。まだ比べていない相手が残っている間は、丸つけも時間も付けない（p.st は wait のまま。だめなら ng で、もう一度）
  // p.mzs＝受付番号 p.mzr で送った相手。同じ番号で送り直した時、中継は前の返事を返すので、相手も同じにする
  // 「今日」は、その紙を はじめに読み始めた日（p.ki）から。返事が失われて 0時をまたいだ時も、間に読んだ紙と比べられるように
  function asa(p) { return new Date(p.ki || Date.now()).setHours(0, 0, 0, 0); }
  function kouho(L, p, k, pg, src) { var f = Hantei.fp(src); return L.filter(function (y) { return y.kind === k && !(y.pg && pg && y.pg !== pg) && (p.mz || []).indexOf(y.id) < 0 && y.at >= asa(p) && (f.length < 3 || (y.src || []).length < 3 || Hantei.fp(y.src).some(function (h) { return f.indexOf(h) >= 0; }) || Hantei.nita(y.src, src)); }); }   // 説明の読み取りは1問ごとに ゆれるので、1問でも同じか、字が3割くらい重なれば、見くらべてもらう
  async function read5(p, J, ph) {
    try {
      var L = await mae5(J.w), ML; if (p.mzr !== p.rid || !p.mzs) { ML = (p.r5 ? kouho(L, p, p.rk, p.rpg, p.rsrc) : L).slice(-12); p.mzs = ML.map(function (x) { return x.id; }); p.mzr = p.rid; await keep(); } else ML = L.filter(function (x) { return p.mzs.indexOf(x.id) >= 0; });
      p.raw = await call('toMaru5', [{ img: [b64(ph.b)], mae: ML.map(function (x) { return { id: x.id, kind: x.kind, pg: x.pg, src: x.src }; }) }], p.rid); p.mz = (p.mz || []).concat(p.mzs); return true;
    } catch (e) { if (p.r5 || !/使えない操作/.test(e.message)) throw e; p.m5 = p.mk = 0; p.rid = 'to' + hex(8); return false; }   // 中継がまだ古い：今までの読み方で
  }
  // 前に撮った紙の小さい写真（th:番号、60枚まで、この端末だけ）。同じページをまた撮った時に、並べて見せる
  function chiisaku(m, n, q) { var k = Math.min(1, n / Math.max(m.naturalWidth, m.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(m.naturalWidth * k); c.height = Math.round(m.naturalHeight * k); c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); }
  async function mame(p) {
    var u = ''; try { var x = await photo(p), m = new Image(), l; if (!x) return; u = URL.createObjectURL(new Blob([x.b], { type: 'image/jpeg' })); m.src = u; await m.decode(); await Pack.put('th:' + p.id, chiisaku(m, 300, 0.7)); l = (await Pack.get('thl') || []).filter(function (i) { return i !== p.id; }).concat(p.id); while (l.length > 60) await Pack.del('th:' + l.shift()); await Pack.put('thl', l); } catch (e) { console.error(e); } finally { if (u) URL.revokeObjectURL(u); }
  }
  async function maru5(p, J) {
    var R = p.raw, l = R.kaki && R.kind !== 'cover' ? Matomete.list5(R) : null; if (!l) { p.mk = 0; if (/^(ten|musubi|meiro)$/.test(R.kind)) { p.st = 'play'; return; } return chii(p); }
    await one(async function () {
      var L = await mae5(J.w), f = Hantei.fp(R.src), x = L.filter(function (y) { return y.kind === R.kind && !(y.pg && R.pg && y.pg !== R.pg) && (y.id === R.dup || y.pg && y.pg === R.pg && f.length > 1 && Hantei.same(Hantei.fp(y.src), f) && (Date.now() - y.at < NOLD || f.length > 2 && Hantei.wari(Hantei.fp(y.src), f) >= 0.8)); }).pop(), sv = await Yomu.kid(J.w);   // 後ろの条件＝同時に読んだ紙どうし（送った時は、まだ覚えに無い）
      if (p.st !== 'wait') return; if (p.pass) x = null;
      // 今日の同じ種類の紙に、まだ比べてもらっていない物があり、ページ番号でも見分けられない時（めいろ1問など。同時に読んだ・送るのは12枚まで）：残りが無くなるまで、もう一度読んでもらう。読み直しは1枚ずつ（work の gate5）なので、A・B・B を一度に撮っても、後の B は前の B と比べられる
      if (!x && !p.pass && kouho(L, p, R.kind, R.pg, R.src).length) { p.r5 = (p.r5 || 0) + 1; p.rk = R.kind; p.rpg = R.pg; p.rsrc = R.src; p.raw = null; p.rid = 'to' + hex(8); return; }
      if (x) { var y0 = J.p.filter(function (y) { return y !== p && y.id === x.id && !y.md && y.st === 'ok'; })[0]; if (y0 && Matomete.sec(l) > Matomete.sec(y0.mt || [])) { y0.st = 'off'; y0.by = p.rid0; y0 = null; }   // 直して撮り直した方が よくできている：そちらを使う（時間は、面ごとのいちばん良い結果で決まる＝M.give）
        if (y0) { p.dp = { id: x.id, rid: y0.rid0, kai: 1 }; p.st = 'same'; return; } if (sv && sv.mt && sv.mt.g && sv.mt.g[x.id] >= Matomete.MEN) { p.dp = { id: x.id }; p.st = 'same'; return; } p.id = x.id; }   // この回に同じ面を2回撮った：1枚にする
      p.mt = l; p.men = !p.pass && f.length > 2 ? Hantei.men(R.src, R.pg) : ''; L = L.filter(function (y) { return y.id !== p.id; }); L.push({ id: p.id, kind: R.kind, pg: R.pg, src: R.src, at: Date.now() }); await Pack.put('m5:' + J.w, L.slice(-80)); await chii(p); await mame(p);
    });
  }

  // 先に紙で解いてから撮った紙（matomete.js）：丸つけの一覧 p.mt を作る。書いた答えが1つも無ければ作らない＝今までの流れ。org＝まとまりに入れた時の問い
  function mk(p) { return !!p.mk && !p.sk && !!root.Matomete && !(p.raw && !Array.isArray(p.raw.mk)); }   // 書いた答えを返さない古い中継で読んだ紙は、今までの紙と同じに扱う
  // 直しかけの紙を撮り直した時：前に できた問い（その問いの欄が全部、丸か直した印）は、できたまま引きつぐ。今回 写っていない分も、一覧に残す（点と時間がへらないように）
  function hikitsugu(p, l) {
    N.concat(J ? J.p : []).filter(function (x) { return x !== p && x.id === p.id && Array.isArray(x.mt); }).forEach(function (x) {
      var g = {}; x.mt.forEach(function (y) { (g[y.i] = g[y.i] || []).push(y); }); Object.keys(g).forEach(function (i) {
        var y = g[i], m = l.filter(function (o) { return o.i === +i; }), f = 1, maru = true, dk = y.filter(function (o) { return o.st === 1 || o.f; }); if (!dk.length) return;
        if (dk.length < y.length) { if (m.length < y.length && !m.some(function (o) { return o.st === 1 || o.f; })) (m.length ? dk.slice(0, y.length - m.length) : y).forEach(function (o) { l.push(Object.assign({}, o, { b: null })); }); return; }   // 一部だけ できた問い：できた欄が写っていなければ、それだけ残す。まちがいの欄は、まちがいのまま
        y.forEach(function (o) { if (o.st !== 1) { maru = false; f = Math.min(f, o.f); } });
        if (!m.length) return y.forEach(function (o) { l.push(Object.assign({}, o, { b: null })); }); m.forEach(function (o) { if (o.st === 1 || o.f) return; if (maru && o.st === 2) o.st = 1; else { o.st = 0; o.f = f; } delete o.alt; if (y[0].rc) o.rc = 1; });
      });
    });
  }
  function maru(p, P, org) { var l = mk(p) && P ? Matomete.list(p.raw, P, org, Pack.calc) : null; if (l) hikitsugu(p, l); if (l) p.mt = l; else delete p.mt; }
  // 紙の上に線・丸で答える紙（めいろ・点つなぎ・記号に丸など）：toMake は字の答えしか返さないので、丸つけの一覧ができず、解いてあっても時間が付かなかった（2027-01-01、小2の子「紙が なくなった」）。
  //   書いた答えが1つも見つからない時だけ、線を見る toMaru5 にもう1回見てもらい、できた数を p.kl に残す（0＝何も書いていない）。時間を渡すのは ui.js の mtKaki
  //   めいろ等（kind の紙）は judge を通らないので、同じ紙かは前の面の覚え（m5:記録の番号）と比べる。1枚ずつ見る（同じ回の2枚も比べられるように）
  function kaita(p, J, kind) { return !J.w || J.all || J.hon || J.chi || p.m5 || p.kl !== undefined || !mk(p) || (p.raw.mk || []).some(function (m) { return m && m[0]; }) ? Promise.resolve() : gateK = gateK.catch(function () {}).then(function () { return kaita1(p, J, kind); }); }
  var gateK = Promise.resolve();
  // めいろなどの面の覚え（m5:）に足す。見てもらえなかった紙も、問題を読んだ時の説明で残す（撮り直した時に、同じ番号になるように）
  async function oboe(p, J, pg, src) { var L = (await mae5(J.w)).filter(function (y) { return y.id !== p.id; }); L.push({ id: p.id, kind: p.raw.kind, pg: pg || '', src: src || [], at: Date.now(), bk: p.bk || null }); await Pack.put('m5:' + J.w, L.slice(-80)); await mame(p); }
  // 面の印に本の番号を付ける。men0＝付ける前の印（本を何度 選び直しても、ここから作り直す）
  function menHon(p) { if (p.men0 !== undefined) p.men = p.men0 && p.bk ? p.men0 + '|' + p.bk.id : ''; }
  // 表紙を後から決めた・変えた時：覚えの本と、面の印（p.men の、本の番号）も直す
  async function oboeHon(p, w) { menHon(p); if (!w) return; var L = await mae5(w), n = 0; L.forEach(function (y) { if (y.id === p.id) { y.bk = p.bk || null; n++; } }); if (n) await Pack.put('m5:' + w, L); }
  // だめだった時（上限・こわれた返事）と、今日の同じ種類の紙を全部は見くらべられなかった時・同じ紙と言われたのにページがちがう時は p.kn＝1：紙は食べるが、時間は おうちの人を待つ（kyoka.js）
  // 見てもらえなかった紙が、前の覚えの どの面か。同じ本・同じページ番号（どちらも分かっている時だけ）で、問題の説明の全文も同じ時だけ、同じ面と決める。no＝中継が「ちがう紙」と答えた相手
  // ほかは null＝別の番号で預かり、親のリモコンに「確かめられませんでした」と出す（別の紙を同じと決めると、時間が だまって付かなくなるため）
  function zen(l) { return (l || []).join('').normalize('NFKC').replace(/[\s、。.,]/g, ''); }
  function kime(L, p, k, pg, src, no) { var t = zen(src); return t && pg && p.bk ? L.filter(function (y) { return y.id !== p.id && no.indexOf(y.id) < 0 && y.kind === k && y.bk && y.bk.id === p.bk.id && y.pg === pg && zen(y.src) === t; }).pop() : null; }
  async function kaita1(p, J, kind) {
    if (p.st !== 'wait') return; var s0 = p.sl, L = kind ? await mae5(J.w) : [], ph = await photo(p), R, r, l, x, y0, sv, i, m, dm, mi, sent = [], nx; if (!ph) return; p.krs = p.krs || [hex(8), hex(8), hex(8)];
    try {
      for (i = 0, nx = L.slice(-12); i < 3 && (!i || nx.length); i++) {   // 12枚ずつ。1回目の返事の後は、今日の同じ種類で まだ見くらべていない紙だけ。p.krm＝受付番号ごとの、送った相手（返事が失われて同じ番号で送り直すと、中継は前の返事を返すので、相手も同じにする）
        p.krm = p.krm || []; if (p.krm[i]) nx = L.filter(function (y) { return p.krm[i].indexOf(y.id) >= 0; }); else { p.krm[i] = nx.map(function (y) { return y.id; }); await keep(); }
        r = await call('toMaru5', [{ img: [b64(ph.b)], mae: nx.map(function (y) { return { id: y.id, kind: y.kind, pg: y.pg, src: y.src }; }) }], 'to' + p.krs[i]); R = R || r; sent = sent.concat(nx.map(function (y) { return y.id; }));
        if (!kind || !r || !r.kaki) break; x = p.pass ? null : L.filter(function (y) { return y.id === r.dup && !(y.pg && R.pg && y.pg !== R.pg); })[0]; dm = dm || !p.pass && L.some(function (y) { return y.id === r.dup; }); nx = x ? [] : kouho(L, { mz: sent, ki: p.ki }, p.raw.kind, R.pg, R.src || []).slice(-12); if (x) break;
      }
    } catch (e) { if (lostIt(e) || NET.test(e.message)) throw e; console.error(e); m = 1; if (!R) R = { pg: p.raw.pg || '', src: p.raw.src || [] }; if (kind) p.bk = await bookOf(p, J); x = kind && !p.pass ? kime(L, p, p.raw.kind, R.pg, R.src || [], sent) : null; }
    if (p.st !== 'wait') return; l = R && R.kaki ? Matomete.list5(R) : m ? [{ i: 0, st: 1 }] : null; mi = m || nx.length && !p.pass; p.kn = mi || dm && !x ? 1 : 0; p.pgs = [p.raw.pg || '', R && R.pg || ''];
    if (kind && l) {
      sv = await Yomu.kid(J.w); m = !p.pass && Hantei.fp(R.src || []).length > 2 ? Hantei.men(R.src, R.pg) : '';
      if (x) { y0 = J.p.filter(function (y) { return y !== p && y.id === x.id && y.st !== 'off'; })[0]; var had = Math.max(y0 && y0.kl ? Matomete.sec(y0.kl) : -1, sv && sv.mt && sv.mt.g && sv.mt.g[x.id] != null ? sv.mt.g[x.id] : -1); if (had >= Matomete.sec(l)) { p.dp = y0 ? { id: x.id, rid: y0.rid0, kai: 1 } : { id: x.id }; p.st = 'same'; return; } p.id = x.id; if (x.bk !== undefined) p.bk = x.bk; }
      if (!x || (p.sel || '') !== s0) p.bk = await bookOf(p, J);   // 見てもらっている間に、本を選び直した・表紙が読めた
      // 面の印は、読めた紙には必ず残す（ページの食いちがいで預かった紙も。残さないと、OK の後にもう一度撮った時、新しい面として また時間が付く）。mi＝見くらべられなかった
      // 直して撮り直した紙（前より できている）は、ふえた分だけ足す。本も、前に撮った時の本
      p.men0 = m && R.pg && !mi ? m : ''; menHon(p); m = p.sel || ''; await oboe(p, J, R.pg, R.src); if ((p.sel || '') !== m) { p.bk = await bookOf(p, J); await oboeHon(p, J.w); }
    } else if ((p.sel || '') !== s0) p.bk = await bookOf(p, J);
    p.hb = jibun(p, await bookOf(p, J)); if (x && l) p.hk = 1; p.kl = l ? l.map(function (o) { return { i: o.i, st: o.st }; }) : 0; if (!l) p.kn = 0; await keep();
  }
  // 問題は もう全部できている「同じ紙」でも、線や丸の答えが前より できていれば、ふえた分の時間を渡す。返す物＝次の様子（''＝やっぱり同じ紙）
  async function fueta(p, J) {
    var d = p.dp, s0 = p.sl, y0, sv, had, v; if (!d || !d.id || !mk(p) || (p.raw.mk || []).some(function (m) { return m && m[0]; })) return ''; y0 = d.kai ? J.p.filter(function (y) { return y.rid0 === d.rid; })[0] : null; sv = J.w && await Yomu.kid(J.w); had = sv && sv.mt && sv.mt.g ? sv.mt.g[d.id] : null;
    if (y0 && y0.st === 'wait') { p.dp = null; p.nx = Date.now() + 2000; return 'wait'; }   // 先に撮った方を、まだ見ている
    if (d.kai ? !y0 || y0.kl === undefined : had == null) return ''; had = Math.max(had || 0, y0 && y0.kl ? Matomete.sec(y0.kl) : 0); if (had >= Matomete.MEN) return '';
    await kaita(p, J); if (p.st !== 'wait') return p.st; v = p.kl ? Matomete.sec(p.kl) : 0; if (v <= had || p.kn && y0 && !y0.ky) return '';   // 見てもらえなかった時（p.kn）も、同じ面の番号のまま、まだ付けていない分だけを預かる
    if (y0) { y0.hk = 1; y0.kl = p.kl; y0.ky = 0; y0.kn = p.kn || 0; y0.pgs = p.pgs; y0.hb = p.hb; delete p.kl; p.by = y0.rid0; return 'off'; } p.id = d.id; p.dp = null; v = Pack.all().filter(function (x) { return x.id === p.id; })[0]; p.bk = (p.sel || '') === s0 && v && v.bk || await bookOf(p, J); p.pg = v && v.pg || pgOf(p); p.hk = 1; return 'play';
  }
  // 1枚を、できるところまで進める。どこで止まっても、残した様子（raw など）から続けられる
  var gate5 = Promise.resolve(), now5 = ''; function work(p, J) { if (!p.r5) return work1(p, J); var r = gate5.then(function () { if (p.st !== 'wait') return; now5 = p.rid0; return work1(p, J); }); gate5 = r.catch(function () {}); return r; }
  async function work1(p, J) {
    p.ki = p.ki || Date.now(); if (p.sl === undefined) p.sl = p.sel || '';   // sl＝読み始めた時に選んであった本
    if (p.sk && !root.Gakkou) { p.nx = Date.now() + 60000; return; }   // 学校の宿題の決まり（gakkou.js）を読めていない：答えを隠せないので進めず、次に画面を開き直した時に続きから
    try {
      if (!p.raw) { var ph = await photo(p); if (!ph) throw Object.assign(new Error('写真を読めませんでした。もう一度撮ってください。'), { lost: 1 }); if (!p.m5 || !await read5(p, J, ph)) p.raw = await call('toMake', [{ img: [b64(ph.b)], g: J.g || 1, same: !!J.same && !p.sk, sk: p.sk ? 1 : 0, mk: mk(p) ? 1 : 0, books: (await Pack.books()).map(function (b) { return { id: b.id, t: b.t }; }) }], p.rid); if (!p.m5) { await dasu(p, J); if (!Array.isArray(p.raw.mk)) p.mk = 0; } await keep(); }   // 書いた答えを返さない古い中継：今までの紙と同じに扱う（丸つけを待って、問題を出さないままにしない）
      if (p.st !== 'wait') return; if (p.m5) return await maru5(p, J); if (J.w && mk(p)) await nload(J.w); if (J.chi) return await chii(p); if (p.raw.kind === 'cover') { var nb = await Pack.addBook(Object.assign({}, p.raw.book, { id: p.raw.bk || 'b' + hex(4) })); if (p.st !== 'wait') return; p.bk = nb; p.st = nb ? 'book' : 'ng'; if (p.bk) { await cover(p).catch(function (e) { console.error(e); }); if (p.st !== 'book') return; await after(p, J); } if (!p.bk) p.why = '表紙を読めませんでした。中のページを撮ってください。'; return; }
      if (p.mi && !p.raw.kind && !(p.raw.q || []).length && !(p.raw.src || []).length) throw new Error((p.raw.note || '').slice(0, 60) || '問題が 見つかりませんでした。');   // 見開きの、問題の無いページ：学年を見るより先に決める
      if (p.raw.kind && !(p.raw.q || []).length) { if (!Hantei.easy(J.g, p.raw.grade || 1) || p.pass) { if (mk(p) && !p.bk) p.bk = await bookOf(p, J); await kaita(p, J, true); if (!p.kl) delete p.bk; } if (p.st !== 'wait') return; p.st = J.all ? 'ng' : Hantei.easy(J.g, p.raw.grade || 1) && !p.pass ? 'easy' : 'play'; if (J.all) p.why = '点つなぎ・めいろの紙は、iPadの「宿題を食べさせる」で撮ると遊べます。'; return; }
      var no = p.pass || p.mata ? '' : await one(function () { return judge(p, J); }); if (no === 'same' && p.st === 'wait') no = await fueta(p, J) || no; if (no) { if (p.st === 'wait') p.st = no; return; } if (p.st !== 'wait') return; await kaita(p, J);
      if (p.mata) { if (p.st !== 'wait') return; if (!p.bk) p.bk = await bookOf(p, J); p.hb = jibun(p, await bookOf(p, J)); p.hk = 1; if (p.st === 'wait') p.st = 'ok'; return; }   // 前のまとまりの続き
      if (p.st !== 'wait') return; await make(p, J);
    } catch (e) {
      console.error(e); if (p.st !== 'wait') return; var t = String(e && e.message || e), cut = lostIt(e), net = cut || NET.test(t), dead = DEAD.test(t); if (!cut) { p.rid = 'to' + hex(8); delete p.krs; delete p.krm; }   // 中継は、だめだった返事も覚えているので、次は新しい番号で送る。返事が届かなかった時は同じ番号（作り終わっていれば、それをもらう）
      var k = net ? 'tr' : 'tb'; p[k] = (p[k] || 0) + 1; if (!dead && !e.lost && p[k] <= (net ? J.all ? 2 : WAIT.length : 1)) { if (!net) p.raw = null; p.nx = Date.now() + (net ? WAIT[p.tr - 1] : 500); return; }   // 写真は残っているので、だまってやり直す（電波・混み合いは だんだん間をあけて、読めない時は1回）
      p.st = 'ng'; p.why = why(e); p.re = net ? 1 : 0; p.dead = dead ? 1 : 0; p.dt = Date.now(); p.lim = /LIMIT/.test(t) ? day() : ''; if (e.lost) p.lost = 1;
      if (p.dead) J.p.forEach(function (x) { if (x.st === 'wait' && (!run[x.rid0] || x.r5 && !x.raw && x.rid0 !== now5)) { x.st = 'ng'; x.why = p.why; x.dead = 1; x.dt = p.dt; x.lim = p.lim; } });
    }
  }
  // 表紙が後から読めた時（切り直した・電波でおくれた）：先に読めていた中のページも、その本の紙にする
  // 次の表紙（手で消した物も）が本の境目。切り直して入れかえた古い表紙（redo）は境目にしない。前の日の続きの紙（used）は、前の本のまま
  async function after(p, J) {
    if (p.sel && !/^new/.test(p.sel)) return; for (var i = J.p.indexOf(p) + 1; i > 0 && i < J.p.length; i++) { var x = J.p[i]; if ((x.sel || '') !== (p.sel || '') ) continue; if (x.st === 'book' || x.st === 'off' && !x.redo && x.raw && x.raw.kind === 'cover') return; if (x.st === 'play' && x.kl && !x.in) { x.bk = p.bk; x.hb = jibun(x, p.bk); await oboeHon(x, J.w); } if (x.st === 'ok' && !x.used) { x.bk = p.bk; x.hb = jibun(x, p.bk); await Pack.setBook(x.id, p.bk); if (p.st !== 'book') return; } }
  }
  function one(f) { var r = gate.then(f, f); gate = r.catch(function () {}); return r; }   // 紙の判定は1枚ずつ（同じ紙を2回撮った時に、両方通らないように）
  // 紙の種類：0 ふつう・1 学校の宿題（出す前）・2 丸つけずみ。ちがう種類の紙は、中身が同じでも、前のまとまりを使い回さない（出す数と、答えの隠し方がちがう）
  function shurui(p) { return !p.sk || !root.Gakkou ? 0 : p.raw && p.raw.red ? 2 : 1; }
  function kakiari(p) { return mk(p) && !!p.raw && (p.raw.mk || []).some(function (m) { return m && m[0]; }); }   // 書いた答えが読めた紙。書く前に撮った同じページとは、別に扱う（「もう 撮ったよ」で断らない）
  function pgOf(p) { return Pack.page(p.raw && p.raw.pg) || ''; }
  // 前に食べた紙・かんたんすぎる紙なら、その印を返す。同じ紙は p.dp＝{ id 前の番号, rid 同じ回の写真, kai 1＝同じ回に2枚 }。途中でやめた紙なら、続きから（新しく作らず、前のまとまりを使う）
  async function judge(p, J) {
    p.nita = 0; p.nid = ''; var f = Hantei.fp(p.raw.src), fps = await Pack.get('fp') || {}, sr = await Pack.get('src') || {}, mn = Hantei.men(p.raw.src, pgOf(p)), dup = J.p.filter(function (x) { return x !== p && !/^(off|ng)$/.test(x.st) && x.f && shurui(x) === shurui(p) && Hantei.same(x.f, f) && (!mk(p) || !(kakiari(p) && !kakiari(x)) && Hantei.tashika(x.f, f, pgOf(x), pgOf(p), x.men, mn) === 2); })[0]; if (dup && !J.all && !J.hon && !p.pass && Hantei.tashika(dup.f, f, pgOf(dup), pgOf(p), dup.men, mn) === 2) { p.dp = { id: dup.id, rid: dup.rid0, kai: 1 }; return 'same'; } if (dup) return 'off';   // この回にもう撮った紙。だまって1枚にする
    p.f = f; p.men = p.pass ? '' : mn; if (J.all) return Hantei.find(f, Pack.all().map(function (x) { return x.id; }), fps) ? 'had' : !J.hon && Hantei.easy(J.g, p.raw.grade || 0) ? 'low' : '';
    var s = await Yomu.kid(J.w), P = s && s.pack || {}, own = P.own || {}, id = Hantei.find(f, Object.keys(own).filter(function (x) { return !Pack.out(x) && shurui(p) === (!root.Gakkou || !Gakkou.of(s, x) ? 0 : Gakkou.red(s, x) ? 2 : 1) && (!mk(p) || !!(s.mt && s.mt.g && s.mt.g[x] != null)); }).sort(function (a, b) { return own[a] - own[b]; }), fps), k, st;
    if (id && id !== p.id) { await Pack.own(); k = Pack.all().filter(function (x) { return x.id === id; })[0]; var ta = Hantei.tashika(fps[id], f, k && k.pg, pgOf(p), sr[id] && Hantei.men(sr[id], k && k.pg), mn); }
    if (id && id !== p.id && mk(p) && ta < 2 && !(ta && Hantei.wari(fps[id], f) >= 0.55 && k && k.q.some(function (x, i) { return x && !((P.st || {})[id] || {})[i]; }))) { p.nita = ta && (f.length < 3 || k && k.pg && pgOf(p) === k.pg) ? 2 : 1; p.nid = id; id = ''; }   // 似ているだけの紙（同じ式の並べかえ・ページ番号がちがう）は、止めない
    if (id && id !== p.id) { st = (P.st || {})[id] || {}; var sg = root.Gakkou && Gakkou.of(s, id); if (k && (sg ? Gakkou.rest(s, sg).length : k.q.some(function (x, i) { return x && !st[i]; }))) { p.id = id; p.used = 1; p.n = k.q.length; maru(p, k); if (k.bk) p.bk = k.bk; p.pg = k.pg || pgOf(p); p.mata = 1; return ''; } p.dp = { id: id }; return 'same'; }
    if (p.raw.out) return ''; var no = Hantei.easy(J.g, p.raw.grade || 0) ? 'easy' : p.sk ? '' : await think(p, J, P, own); if (no === 'same' && p.nita === 2) p.dp = { id: p.nid }; return no === 'same' && p.nita === 1 ? '' : no;   // 学校の宿題は、子どもが選んだ紙ではないので、「かんたんな紙が続いている」とは言わない
  }
  // 裏のAIに、前の紙と比べてもらう。返事が無い時（電波・中継が古い・使いすぎ）は、上の決まりだけで進める（判定が止まっても、宿題は止めない）
  async function think(p, J, P, own) {
    await Pack.own(); var l = Hantei.past(own, P.st || {}, Pack.all().filter(function (x) { return x.id !== p.id; }), await Pack.get('src') || {}), z, run, r; if (p.nita === 2 && !l.some(function (x) { return x.id === p.nid; })) { z = {}; z[p.nid] = own[p.nid]; l = Hantei.past(z, P.st || {}, Pack.all(), await Pack.get('src') || {}).concat(l.slice(0, 7)); } if (!l.length) return '';
    try { r = p.jd || await call('toJudge', [{ g: J.g || 1, now: { t: p.raw.t || '', g: p.raw.grade || 0, n: p.raw.n || 0, src: (p.raw.src || []).slice(0, 40) }, past: l.map(function (x) { x = Object.assign({}, x); delete x.id; return x; }) }]); } catch (e) { if (p.nita === 2) throw e; console.error(e); return ''; }   // 同じ紙かもしれない時は、返事が来るまで決めない
    p.jd = r; z = J.p.filter(function (x) { return x !== p && x.jd && !x.own && !/^(off|ng|same|easy|raku)$/.test(x.st); }).pop();   // 同じ回で先に読めた紙。食べた後の分は、記録（s.pack.ez）に入っている
    run = z ? z.jd.easy ? 1 + (z.jr || 0) : 0 : P.ez || 0; p.jr = run;
    return Hantei.verdict(r, run);
  }
  // 撮った表紙を、小さい絵で端末に残す（撮る前に、絵から本を選べるように。ネットへは送らない）
  async function cover(p) {
    var x = await photo(p); if (!x) return; var m = new Image(), u = URL.createObjectURL(new Blob([x.b], { type: 'image/jpeg' })), c = document.createElement('canvas'), k; try { await new Promise(function (ok, ng) { m.onload = ok; m.onerror = ng; m.src = u; }); k = 360 / Math.max(m.naturalWidth, m.naturalHeight); c.width = Math.round(m.naturalWidth * k); c.height = Math.round(m.naturalHeight * k); c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); await Pack.put('cov:' + p.bk.id, c.toDataURL('image/jpeg', 0.8)); } finally { URL.revokeObjectURL(u); }
  }
  // どの本の紙か。撮る前に絵で選んだ本（p.sel＝本の番号。pri＝プリントなので本は無し）→ 同じ選び方で先に撮った表紙（「あたらしい本」は、押した回ごと。p.sel＝new＋印） → AIが紙から見分けた本 → 分からなければ無し
  function near(p, J) { for (var k = J.p.indexOf(p) - 1; k >= 0; k--) if (J.p[k].st === 'book' && (J.p[k].sel || '') === (p.sel || '')) return J.p[k].bk; return null; }
  // その写真だけで決めた本（時間を許可なしで付けてよいかは、これで見る。kyoka.js）。選んだ本と、AIが中身から見分けた本がちがう時は null
  function jibun(p, b) { return b && !(p.raw && p.raw.bk && p.raw.bk !== b.id) ? b : null; }
  async function bookOf(p, J) { for (;;) { var z = p.sel, b = await book1(p, J); if (p.sel === z) return b; } }   // 待っている間に本を選び直したら、もう一度決める
  async function book1(p, J) {
    if (p.sel === 'pri') return null; if (p.sel && !/^new/.test(p.sel)) { var s = (await Pack.books()).filter(function (x) { return x.id === p.sel; })[0]; if (s) return s; }
    var i = J.p.indexOf(p), k, b; for (k = 0; k < 120 && J.p.slice(0, i).some(function (x) { return x.st === 'wait' && !x.raw && (x.sel || '') === (p.sel || ''); }); k++) await wait(500);   // 先に撮った紙が、まだ読めていない（表紙かもしれない）
    if (b = near(p, J)) return b; b = p.raw.bk; return b ? (await Pack.books()).filter(function (x) { return x.id === b; })[0] || null : null;
  }
  // 答えを見せずに、別の回の Claude に解かせる。計算はここでも計算する。合わない問題は外し、外した物は記録に残す
  async function make(p, J) {
    var R = p.sk && root.Gakkou ? Gakkou.kakusu(p.raw, !!p.tb, J.p.reduce(function (a, x) { return x !== p && x.sk && x.raw && !x.raw.red && x.st !== 'off' ? a.concat(x.raw.src || []) : a; }, [])) : p.raw, Q = R.q || [], seen = {}, cut = [], l = [], off = function (x, w) { cut.push({ q: x.slice(0, 4).map(function (t) { return QuizKyouka.plain(String(t)).slice(0, 80); }), w: w }); };
    // 紙の問題数（n）にそろえる。計算はここで確かめ、ほかは別の回の Claude に解かせる。外れた分は、予備（extra）で埋める
    if (mk(p) && (R.mk || []).some(function (m) { return m && m[0]; })) R = Object.assign({}, R, { extra: [], n: Q.filter(function (x, i) { return Array.isArray(x) && !Q.slice(0, i).some(function (y) { return y[0] === x[0]; }); }).length });   // 紙で解いた物は、紙の問題だけ（予備の問題で うめない）
    var N = R.n || Q.length, a, jobs = [], bad = null, res, ok, E4 = {}, e4 = function (t) { return typeof t === 'string' && !/[<>]/.test(t) && Pack.len(t) <= Pack.LONG.a ? t.trim() : ''; }; Q.concat(R.extra || []).forEach(function (x, i) { if (!Array.isArray(x)) return; if (Pack.why(x)) return off(x, '形が合わない'); if (seen[x[0]]) return off(x, '同じ問題がある'); if (Pack.calc(x) === false) return off(x, '計算が合わない'); if (root.Quiz && (Quiz.kaite(x) || {}).drop) return off(x, '答えが問題の文に書いてある'); seen[x[0]] = 1; l.push(x); E4[x[0]] = Array.isArray(R.e) ? e4(R.e[i]) : ''; });   // E4＝使う事にした問題の、4つめの選択肢（同じ問いの、外した方の物は使わない）
    if (!l.length) throw new Error((p.raw.q || []).length ? '答えがはっきりする問題を作れませんでした。別の紙を撮ってください。' : (R.note || '').slice(0, 60) || '紙の文字を読めませんでした。明るい所で、紙をまっすぐ撮ってください。');
    // 4つめの選択肢（R.e。中継が 4択の版なら付いてくる）。付いた問題は、4つのまま確かめる。無い問題は3つで確かめ、出す時に pack.js が足す
    a = l.filter(function (x) { return !Pack.calc(x); }); for (var i = 0; i < a.length; i += 20) jobs.push(a.slice(i, i + 20));
    res = await Promise.all(jobs.map(async function (part, pi) {
      // 選択肢の並びは、問いの文で決まる（作り直しても同じ）。返事が届かなかった時は同じ受付番号で聞き直し、だめな返事が来た時だけ番号を進める
      var c = part.map(function (x) { return Pack.make({ id: 'x', q: [x], e: [E4[x[0]] || ''] }, 0, dice(x[0]), !E4[x[0]]); }), r = null, ck = p.ck = p.ck || {}; for (var k = 0; k < 2 && !r; k++) try { r = await call('toCheck', [part.map(function (x, n) { return [x[0]].concat(c[n].c.map(function (t) { return t.replace(/《》/g, ''); })); })], p.rid + 'c' + pi + 'n' + (ck[pi] || 0)); if (!Array.isArray(r)) { r = null; throw new Error('答えを確かめる返事が空でした。'); } } catch (e) { bad = e; console.error(e); if (!lostIt(e)) { ck[pi] = (ck[pi] || 0) + 1; await keep(); } if (DEAD.test(e.message)) break; }
      return part.filter(function (x, n) { if (r && c[n].c[r[n]] === c[n].a) return true; off(x, r ? '2回目に解いた答えと合わない' : '答えを確かめられなかった'); });
    })); a = [].concat.apply([], res); ok = l.filter(function (x) { return Pack.calc(x) || a.indexOf(x) >= 0; }).slice(0, N); if (!ok.length && bad) throw bad; if (!ok.length) { p.raw = null; throw new Error('答えがはっきりする問題を作れませんでした。別の紙を撮ってください。'); }
    if (p.st !== 'wait') return; var D = day(), o = { id: p.id, d: p.hd || D, g: J.all ? J.g : Math.max(1, J.g, R.grade || 0), t: QuizKyouka.plain(String(R.t || '')).replace(/[<>]/g, '').slice(0, 24).trim() || '宿題', n: N, q: ok }, d = new Date(), aim = {}, bk = await bookOf(p, J); if (p.st !== 'wait') return; if (!J.all) o.w = 1; if (bk) o.bk = p.bk = bk; if (R.fam) o.fam = R.fam; if (R.ka) o.ka = R.ka; if (R.tan) o.tan = R.tan; if (Pack.page(R.pg)) o.pg = p.pg = Pack.page(R.pg);
    if (Array.isArray(R.e)) o.e = ok.map(function (x) { return E4[x[0]] || ''; }); if (Array.isArray(R.m)) { Q.concat(R.extra || []).forEach(function (x, i) { if (Array.isArray(x) && !aim[x[0]]) aim[x[0]] = R.m[i] || ''; }); o.m = ok.map(function (x) { return String(aim[x[0]] || '').slice(0, 12); }); } if (Array.isArray(R.zu)) { var ZU = {}; Q.concat(R.extra || []).forEach(function (x, i) { if (Array.isArray(x) && !ZU[x[0]]) ZU[x[0]] = R.zu[i] || ''; }); o.zu = ok.map(function (x) { return String(ZU[x[0]] || ''); }); if (!o.zu.some(Boolean)) delete o.zu; }   // m＝ねらい（12字まで。壁に貼る紙の振り返りで使う）、zu＝絵のヒントの材料（計算が2回以上の文章題。合わない物は zu.js が使わない）
    await Pack.add(o); if (mk(p)) maru(p, o, ok.map(function (x) { return x[0]; })); await one(async function () {
      var f = await Pack.get('fp') || {}, I = Object.keys(f), L = await Pack.get('log') || []; if (I.length > 500) delete f[I[0]]; f[p.id] = p.f || Hantei.fp(R.src); await Pack.put('fp', f); var sr = await Pack.get('src') || {}, sk = Object.keys(sr); if (sk.length > 40) delete sr[sk[0]]; sr[p.id] = (R.src || []).slice(0, 40); await Pack.put('src', sr);
      L.unshift({ d: D + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()), w: J.w, t: o.t, n: ok.length, of: N, cut: cut, skip: R.skip || 0, miss: 0, gr: R.grade || 0, pass: !!p.pass }); await Pack.put('log', L.slice(0, 20));
    }); p.hb = jibun(p, p.bk); p.n = ok.length; p.st = 'ok'; if (J.w) await mame(p); if (J.hon) return; var nb = p.sel && !/^new/.test(p.sel) ? await bookOf(p, J) : near(p, J) || bk; if ((nb && nb.id) !== (bk && bk.id)) { p.bk = nb; p.hb = jibun(p, nb); await Pack.setBook(p.id, nb); }   // 作っている間に、表紙が切り直された・本を選び直した
  }
  // 撮った順の覚え（nanpe.js が、番号の写っていない紙のページを数えるのに使う）。表紙は入れず、問題の無いページは '' で数だけ残す。80束まで、この端末だけ
  function junban(o) { var l = o.p.filter(function (p) { return !/^(off|book)$/.test(p.st) && !p.hy; }).map(function (p) { return p.st === 'ok' ? p.id : ''; }); if (!l.some(Boolean)) return; Pack.mod('jun', function (j) { return (Array.isArray(j) ? j : []).filter(function (x) { return x.j !== o.id; }).concat({ j: o.id, l: l }).slice(-80); }).catch(function (e) { console.error(e); }); }
  // 読む順：答えを書いた紙（先に解いた紙・学校の宿題）が先（本人 2027-01-02。1日に読める数が残り少ない時も、先に使う）。ほかは撮った順。同じ選び方の紙（表紙で本が決まるかもしれない紙）の中では、順を変えない
  function jun(J) { var a = [], b = []; J.p.forEach(function (p, i) { var saki = !J.all && !J.hon && (p.mk || p.sk) && !J.p.slice(0, i).some(function (x) { return x.st === 'wait' && !x.raw && !x.mk && !x.sk && (x.sel || '') === (p.sel || '') && /^(new|$)/.test(p.sel || ''); }); (saki ? a : b).push(p); }); return a.concat(b); }
  function go() {                                  // 読む紙が残っていれば、3枚まで同時に進める
    if (!J || J.hold) return; var my = J, at = 0, now = Date.now(); jun(J).forEach(function (p) {
      if (p.st === 'wait' && p.nx > now) { at = Math.min(at || p.nx, p.nx); return; } if (p.st !== 'wait' || run[p.rid0] || Object.keys(run).length >= RUNS) return; run[p.rid0] = 1;
      work(p, my).then(function () { delete run[p.rid0]; if (!my.all && !my.hon) junban(my); if (J !== my) return go(); keep(); tell(); go(); if (!Yomu.left()) sleep(); });
    }); clearTimeout(tm); if (at) tm = setTimeout(go, at - now + 50); if (Yomu.left()) awake();
  }
  // 読めなかったが、写真を残して待つ紙（電波・1日に読める数の上限・つなぎ直し）。字が読めない紙はちがう。上限の時は次の日、ほかは10分たってから、もう一度読む
  function matsu(p) { return p.st === 'ng' && !p.lost && !!(p.re || p.dead); }
  function ato(p) { return !!p.dead && !J.all && !J.hon && !p.lost && (p.lim ? p.lim !== day() : Date.now() - (p.dt || 0) > 6e5); }
  function toki(o) { return Math.max(o.at, o.ut || 0); }   // 束の新しさ：撮り始めた時刻か、最後に紙が読めた時刻（ut。yometa が付ける）。次の日に読めた紙を、ゲームへ渡す前に「1日たった」と見て消さない
  function furui(o) { return Date.now() - toki(o) > (!o.all && !o.hon && o.p.some(function (p) { return p.st === 'wait' || matsu(p); }) ? NOLD : OLD); }   // まだ読めていない紙が残っている束は、3日まで待つ
  function aratani(p) { if (!p.mata) { p.f = null; p.dp = null; } }   // もう一度見る前に、前の回の「同じ紙」の印を消す（2枚が互いを待ち合わないように。先に見た方だけが印を持つ）
  function soon() { if (!J) return; J.p.forEach(function (p) { if (p.nx) p.nx = 0; if (p.st === 'ng' && navigator.onLine !== false && (p.told && p.re || ato(p))) { aratani(p); p.st = 'wait'; p.why = ''; p.ver = (p.ver || 0) + 1; p.told = p.tr = p.tb = p.re = p.dead = 0; } }); keep(); go(); }   // 電波がもどった・画面を開き直した時は、待たずにやり直す
  var ONL = 0; root.addEventListener('online', function () { if (document.hidden) ONL = 1; else soon(); });   // 画面の裏で電波がもどった時は、画面にもどった時に
  var lock = null; async function awake() { if (lock || !navigator.wakeLock) return; lock = 1; try { lock = await navigator.wakeLock.request('screen'); lock.onrelease = function () { lock = null; }; } catch (e) { lock = null; } }
  function sleep() { if (lock && lock.release) lock.release().catch(function () {}); }
    // 画面にもどった時、ほかのタブが束を書きかえていたら、新しい方を使う（toru.js は開き直す）
  async function yoso() { var o = await Pack.get(KEY).catch(function () {}); if (!o || !o.p || SV[o.sv || ''] || !J && o.end) return false; if (Yomu.yoso) return Yomu.yoso(o); J = null; B = {}; await Yomu.load(); tell(); return true; }
  document.addEventListener('visibilitychange', async function () { if (document.hidden) return; if (KEY === 'yomu' && await yoso() || !J) return; if (Yomu.left()) awake(); var onl = ONL; ONL = 0; if (onl || Yomu.left() || J.p.some(function (p) { return p.st === 'ng' && ato(p); })) soon(); });
  // 撮り始める時、ほかのタブが同じ子の束を始めていたら、消して新しくせずに、その続きにする
  async function tsugi(o) {
    if (o.all || o.hon || o.hold || J || KEY !== 'yomu') return false; var x = await Pack.get(KEY).catch(function () {}); if (J || !x || !x.p || !x.p.length || x.end || x.all || x.hon || x.w !== o.w || SV[x.sv || ''] || furui(x)) return false;
    SV[x.sv || ''] = 1; J = x; LAST = moji(x); soon(); return true;
  }
  async function clear() { var o = await Pack.get(KEY).catch(function () {}); await azukeru(J || o && !o.end && o); if (o && o.w) await nload(o.w); var l = (o && o.p || []).concat(J && J.p || []); B = {}; l = l.filter(function (p) { return !N.some(function (x) { return x.rid0 === p.rid0; }); }); await Promise.all(l.map(function (p) { return Pack.del('yomu:' + p.rid0); })).catch(function (e) { console.error(e); }); }

  var Yomu = {
    kid: function () { return null; },            // いま選んでいる子の記録。使う画面が入れる
    call: call, why: why, DEAD: DEAD,
    on: function (f) { on.push(f); return function () { on = on.filter(function (x) { return x !== f; }); }; },
    job: function () { return J; },
    slot: function (k) { KEY = k; },               // 置き場所を分ける（1冊の続きを見えない所で読む画面が、撮りためた写真の一覧を上書きしないように）
    start: async function (o) { if (await tsugi(o)) return J; await clear(); J = { id: hex(6), w: o.w || '', g: o.g || 0, same: o.same ? 1 : 0, all: o.all ? 1 : 0, at: Date.now(), p: [] }; if (o.hon) J.hon = o.hon; if (o.hold) J.hold = 1; await keep(); return J; },
    // 前の画面で撮った分の続き。1日たった物は、もう読まない。1冊の続き（o.hon）は、hon.js がその本を名指しした時だけ始める（ほかの画面で、やめた本を読み始めない）
    load: async function (hon) { if (J) return J; var o = await Pack.get(KEY).catch(function () {}); if (J) return J; if (o) SV[o.sv || ''] = 1; if (o && o.p && !o.end && furui(o)) await azukeru(o); if (J) return J; if (!o || !o.p || !o.p.length || o.end || furui(o) || o.hon && o.hon !== hon) return null; J = o; LAST = moji(o); soon(); return J; },
    // hold＝撮りためている間は、まだ読まない（何十ページも撮れるように、写真は端末の入れ物だけに置く）。kick で読み始める
    kick: async function () { if (J && J.hold) { J.hold = 0; await keep(); go(); } },
    // y＝見開きのもう1ページ { b, w, h }。写真を端末に残してから、一覧に並べる（間で開き直しても、写真の無い紙・片方だけの紙が残らない）。端末がいっぱいなどで残せなかった時は、今まで通り、この画面の間だけで読む（B にある）。1枚も残せなかった時だけ kt を付けず、控えが残っていれば使う（片方でも残せたら付ける：もう一度聞くと、残せた方が二重になる）
    add: async function (b, w, h, sel, sk, x, y) {
      var my = J, l = [], ng = 0, i, o, k, p; for (i = 0; i < (y ? 2 : 1); i++) {
        o = i ? y : { b: b, w: w, h: h }; k = 'to' + hex(8); p = { id: 't' + day().slice(2).replace(/-/g, '') + (my.all ? my.id.slice(0, 4) + ('0' + (255 - (my.p.length + i) % 256).toString(16)).slice(-2) : hex(3)), rid0: k, rid: k, st: 'wait', raw: null, sel: sel || '' }; if (sk) p.sk = 1; if (x) Object.assign(p, x); if (y && !my.all) p.mi = 1;
        o = { b: await o.b.arrayBuffer(), w: o.w, h: o.h }; if (!my.hold) B[k] = o; l.push(p);
        await Pack.put('yomu:' + k, o).catch(function (e) { console.error(e); ng++; });
      }
      if (ng === l.length) l.forEach(function (x) { delete x.kt; }); [].push.apply(my.p, l); if (my.oku) my.oku = 0; await keep(); go(); return l[0];
    },
    // 同じ面が2枚あって、使う方を消した時は、残った方（重なり扱い・見送った方）を もう一度見る
    drop: function (p) { p.st = 'off'; p.f = null; if (J) J.p.forEach(function (x) { if (x.st === 'same' && x.dp && x.dp.rid === p.rid0 || x.st === 'off' && x.by === p.rid0) { x.st = 'wait'; x.dp = null; x.by = ''; x.nx = 0; setTimeout(go, 0); } }); Pack.del('yomu:' + p.rid0).catch(function () {}); delete B[p.rid0]; keep(); tell(); },
    out: function (p) { if (!/^(ok|play)$/.test(p.st)) return Yomu.drop(p); p.st = 'off'; p.fin = 1; keep(); tell(); },   // もう済んだ紙。並びからは外すが、写真は残す（PDFで保存できるように）
    list: function () { return J ? J.p.filter(function (p) { return p.st !== 'off'; }) : []; },
    keep: keep, matsu: matsu,
    left: function () { return Yomu.list().filter(function (p) { return p.st === 'wait'; }).length; },
    next: function () { return new Promise(function (ok) { var f = Yomu.on(function () { f(); ok(); }); setTimeout(function () { f(); ok(); }, 1500); }); },   // 何か1枚進むまで待つ
    of: function (st) { return Yomu.list().filter(function (p) { return p.st === st; }); },
    bad: function () { return Yomu.list().filter(function (p) { return /^(same|had|easy|raku|low|ng)$/.test(p.st); }); },
    // だめだった紙を、もう一度。pass＝大人が「今回は通す」を選んだ
    again: async function (pass, l) { (l || Yomu.bad()).forEach(function (p) { if (pass ? p.st !== 'ng' : p.st === 'ng') { if (!pass && !p.re) p.raw = null; aratani(p); p.ver = (p.ver || 0) + 1; p.st = 'wait'; p.why = ''; p.dead = p.told = p.tr = p.tb = p.nx = p.re = 0; if (pass) { p.pass = 1; p.men = ''; } } }); await keep(); go(); },
    // できたはずの問題が端末に無い：残した返事から、もう一度作る（2回まで）
    redo: function (p) { p.mata = 0; p.rd = (p.rd || 0) + 1; p.st = p.rd > 2 ? 'ng' : 'wait'; if (p.rd > 2) p.why = '問題を出せませんでした。'; keep(); go(); },
    img: async function (p) { var x = await photo(p); return x ? URL.createObjectURL(new Blob([x.b], { type: 'image/jpeg' })) : ''; },
    // 撮った後で本を決める（toru.js の「どの 本の ページかな」）。k＝本の番号・pri 本じゃない プリント・new… これから撮る表紙の回。できている紙の本も、その場で直す
    hon: async function (l, k) { var b = (await Pack.books()).filter(function (x) { return x.id === k; })[0] || null; for (var i = 0; i < l.length; i++) { var p = l[i]; p.sel = k; p.np = k === 'pri' ? 1 : 0; if (p.st === 'play' && p.kl !== undefined && !/^new/.test(k)) { p.bk = b; p.hb = jibun(p, b); await oboeHon(p, J && J.w); } if (p.st === 'ok' && !/^new/.test(k)) { p.bk = b; p.hb = jibun(p, b); await Pack.setBook(p.id, b); } } await keep(); },
    // 撮った写真 p を、a の前へ動かす（中のページの後で撮った表紙）
    mae: async function (p, a) { var L = J && J.p, i = L ? L.indexOf(p) : -1; if (i < 0 || L.indexOf(a) < 0) return; L.splice(i, 1); L.splice(L.indexOf(a), 0, p); await keep(); },
    maeno: function (id) { return Pack.get('th:' + id).catch(function () {}); },   // 前に撮った時の小さい写真
    noko: nload,                                   // 直しかけの紙を読んでおく（w＝記録の番号）
    nokoL: function (w) { return NW === w ? N.filter(function (p) { return p.md !== 1 && (!J || !J.p.some(function (x) { return x.id === p.id && x.st === 'ok'; })); }) : []; },
    end: async function () { var o = J; if (!o) return; await azukeru(o); if (J !== o) return; J.end = 1; await keep(); J = null; },      // 終わり。写真は、次に撮るまで残す（PDFで保存できるように）
    shots: async function () { var o = J || await Pack.get(KEY).catch(function () {}), l = (o && o.p || []).filter(function (p) { return p.st !== 'off' || p.fin; }), r = []; for (var i = 0; i < l.length; i++) { var x = B[l[i].rid0] || await Pack.get('yomu:' + l[i].rid0); if (x) r.push(x); } return r; }
  };
  root.Yomu = Yomu;
})(this);
