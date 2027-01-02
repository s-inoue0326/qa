// 宿題の取り込み：遊ぶ子（あそぶページで選ぶ）→ 何ページも続けて撮る（紙のふちを見つけて切り抜く scan.js）・写真・PDF → 撮ると同時に裏で読み始める（yomikomi.js）→「食べさせる」で、読み終わるのを待たずに あそぶページへ
// 大人が学年で入れた時だけ、ここで読み終わるまで待って、家族の端末へ届ける
(function () {
  'use strict';
  var WHO = (/^#w=(main|p\d)$/.exec(location.hash) || [])[1] || (Namae.now() || {}).id || '', KID = null;   // だれの宿題か（あそぶページで選んだ記録の番号。名前はアドレスに入れない）
  var MAX = 10, SATSU = 300, BIG = 80, HAD = 0, TO = '', OY = null, OYA = false, LOST = [], EDGE = 2200;   // OYA＝親のリモコンで お子さんを選んで来た（TO＝その名前。端末の中だけ）。LOST＝絵にできなかったPDFのページ
  var $ = function (i) { return document.getElementById(i); }, H = window.Hikae, same = 0, busy = false, pdf = null, info = null, why = Yomu.why, call = Yomu.call;
  // 入口（学校の宿題か、ほかの勉強か）と、はじめの日の案内（gakkou.js）。SK＝1 学校の宿題・0 ほか・null まだ選んでいない、GP＝案内のページ（0 書く・1 撮る・null 出さない）
  var SK = null, GP = null, MK = null;   // MK＝ほかの勉強の紙を、もう解いたか（1 できた＝丸つけ・0 まだ・null まだ選んでいない。matomete.js）
  // 撮りかけの覚え：どの段にいたか（宿題か・もう解いたか・どの本か）を、この端末に2時間だけ残す。画面の向きを変えた時に Safari がページを読み直しても、初めの撮影へ戻さない（お子さんの報告 2026-12-31。表紙だけを撮った所で読み直すと、消えていた）
  // 消すのは、ゲームへ進んだ時と、「もどる」でこの画面を出た時だけ。j＝撮っている途中の写真の束（Yomu の番号）
  var IMA = 'toru_ima', KARI = 'toru:kari', AIDA = 72e5;
  function ima() { try { var o = JSON.parse(localStorage.getItem(IMA)); return o && o.w === WHO && Date.now() - o.at < AIDA && o.at <= Date.now() + 6e4 ? o : null; } catch (e) { return null; } }
  function oboe() { if (!WHO || !KID || ALL || SK === null && two()) return; try { localStorage.setItem(IMA, JSON.stringify({ w: WHO, at: Date.now(), sk: SK, mk: MK, gp: GP, sel: SEL, ng: NG, hy: HYG, j: ban(), n: BAN || (BAN = ban2()) })); } catch (e) { console.error(e); } }
  function ban() { var j = Yomu.job(); return j && Yomu.list().length ? j.id : ''; }   // 今の撮影の番号（まだ1枚も無ければ ''）
  var BAN = '';   // 撮影を始めた時（学校か問題集かを選んだ時）に出す番号。1枚も決めていない間も、別の撮影と見分ける
  function ban2() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function wasure() { BAN = ''; try { localStorage.removeItem(IMA); } catch (e) {} Pack.del(KARI).catch(function () {}); }
  function fuda() { if (five()) { ko5(); $('camt').textContent = 'かみを とる'; $('wt').textContent = 'できた かみを とろう'; return; } $('camt').textContent = SK === 1 ? '宿題を撮る' : MK ? 'できた 紙を撮る' : '紙を撮る'; $('wt').textContent = SK === 1 ? '宿題を食べさせよう' : MK ? 'できた紙を 撮ろう' : '紙を食べさせよう'; }
  // 5歳くらいの子：大人向けの所は、下の「大人の方へ」を押すまで隠す。「これで ぜんぶ」は太陽神の絵、「けす」は写真の角の小さい×
  function ko5() { if (document.body.classList.contains('ko5')) return; document.body.classList.add('ko5'); var b = el('button', '大人の方へ'); b.className = 'lk'; b.id = 'k5o'; b.onclick = function () { document.body.classList.remove('ko5'); document.body.classList.add('ko5o'); b.remove(); }; $('lg').before(b); document.querySelector('header>b').textContent = 'かみを とる'; }
  function taiyo5(b, t) { b.textContent = ''; b.setAttribute('aria-label', t); var m = el('img'); m.src = '../' + Taiyo.src('eat1'); m.alt = ''; b.append(m, el('span', t)); }
  function five() { return !!window.Matomete && !!KID && !ALL && !!WHO && !!KID.s.small; }   // 5歳くらいの子：入口は選ばせず、いつも「先に紙で解いた物」として撮る（丸つけは toMaru5。白い紙なら、今までの絵の問題へ）
  function mkq() { return SK === 0 && MK === null && !!window.Matomete; }
  function two() { return !!window.Gakkou && !!KID && !ALL && !!WHO && !KID.s.small; } function num() { return KID.s.gk ? KID.s.gk.n : 0; } function loud() { return !(KID.s.opt && KID.s.opt.sound === false); }
  function show(i, v) { if (i === 's1') { if (v && two() && (SK === null || GP !== null || mkq())) { v = false; iri(); } else $('s2').hidden = true; } $(i).hidden = !v; }
  function iri() {
    var k = SK === null ? 'i' : mkq() ? 'm' : 'a' + GP, b = $('s2'), o = { base: '../', n: num(), auto: false }; b.hidden = false; if (b.dataset.k === k) return; b.dataset.k = k; b.textContent = '';
    b.append(SK === null ? Gakkou.iri(Object.assign(o, { go: kime })) : mkq() ? Matomete.iri(Object.assign(o, { auto: loud(), go: function (k) { MK = k; fuda(); oboe(); show('s1', true); shelf(); scrollTo(0, 0); } })) : Gakkou.annai(GP, Object.assign(o, { auto: loud(), ok: function () { if (GP === 0) { GP = 1; oboe(); return iri(); } toCam(); } }))); b.scrollTop = 0;
  }
  function kime(k) { BAN = ''; SK = k; MK = null; GP = k && Gakkou.first(KID.s) ? 0 : null; fuda(); oboe(); if (k && GP === null) return toCam(); show('s1', true); shelf(); scrollTo(0, 0); }
  function toCam() { GP = null; oboe(); show('s1', true); shelf(); $('cam').click(); }   // 学校の宿題は、本を選ばずに、すぐカメラ
  function el(t, x) { var e = document.createElement(t); if (x != null) e.textContent = x; return e; }
  function say(t, btns) { $('mt').textContent = t || ''; $('mb').textContent = ''; (btns || []).forEach(function (b) { var e = el('button', b[0]); e.onclick = function () { say(''); b[1](); }; $('mb').append(e); }); show('msg', t); if (t) $('msg').scrollIntoView({ block: 'nearest' }); }
  // 止まった時の画面。次に押すボタンは1つだけ：cam＝撮り直す、pdf＝PDFを選ぶ、それ以外（関数）＝もう一度。無ければボタンも無い（右上の「もどる」だけ）
  function fail(t, go, cam) { ['s1', 'ok', 'ps', 'pr', 'ty'].forEach(function (i) { show(i, false); }); $('nt').textContent = t; show('nc', go === 'cam'); $('nct').textContent = cam || 'もう一度撮る'; show('nf', go === 'pdf'); show('na2', typeof go === 'function'); $('na2').onclick = function () { show('no', false); go(); }; show('nv', Yomi.ok()); show('no', true); scrollTo(0, 0); Yomi.say(t); }
  // 写真を作っている間は、一覧を押せなくする（古い写真のまま・撮った1枚が抜けたまま、先へ進ませない）
  function hold(v) { busy = v; $('ty').inert = v; $('ty').classList.toggle('hold', v); if (v) $('tyh').textContent = 'まってね。写真を 作っているよ…'; }
  // ---- 1 写真を入れる ----
  function blob(c, k) { return new Promise(function (ok, ng) { c.toBlob(function (b) { c.width = c.height = 0; b ? ok(b) : ng(new Error('写真を読めませんでした。')); }, 'image/jpeg', k || 0.82); }); }
  // 撮った大きい絵を、JPEG の <img> に替える。canvas のまま持つと、四隅を合わせている間に、古い iPad がメモリ不足で中身を真っ黒にする（yosumi.js）。<img> は、消えても端末が作り直せる
  async function photo(c) { var w = c.width, b = await blob(c, 0.92), u = URL.createObjectURL(b), m = new Image(); try { await new Promise(function (ok, ng) { m.onload = ok; m.onerror = ng; m.src = u; }); if (Cam.black(m)) { try { localStorage.setItem('toru_small', '1'); } catch (e) {} m.removeAttribute('src'); throw new Error('絵が消えた ' + w); } } catch (e) { URL.revokeObjectURL(u); throw e; } m.free = function () { URL.revokeObjectURL(u); m.removeAttribute('src'); }; return m; }
  function pic(b) { return new Promise(function (ok, ng) { var i = new Image(), u = URL.createObjectURL(b); i.onload = function () { ok(i); setTimeout(function () { URL.revokeObjectURL(u); }, 5000); }; i.onerror = function () { URL.revokeObjectURL(u); ng(new Error('この写真は開けませんでした。別の写真を選んでください。')); }; i.src = u; }); }
  // 紙のふちが はっきり見つかれば、切り抜いてまっすぐにする。暗ければ明るくする。見つからなければ、写真のまま使う（問題を切り落とさないため）
  function cut(src, w, h, q) {
    if (q !== undefined) return Yosumi.cut(src, w, h, q, EDGE);   // 四隅を人が合わせた（null＝切らない）
    var k = Math.min(1, 2600 / Math.max(w, h)), W = Math.round(w * k), Hh = Math.round(h * k), f = Scan.best(src, w, h); if (f) return Scan.light(Scan.warp(src, W, Hh, f.q, EDGE));
    k = Math.min(1, EDGE / Math.max(w, h)); var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(w * k); c.height = Math.round(h * k); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height); return Scan.light(c);
  }
  // 送る前の1枚を作る。できたJPEGを開き直して、本当に写っているかを見る。古いiPadで絵が空になった時は、小さく作り直す
  async function make(src, w, h, q) {
    for (var c = cut(src, w, h, q), o, i = 0; ; i++) {
      o = { w: c.width, h: c.height }; o.b = await blob(c); o.u = URL.createObjectURL(o.b); try { var m = await pic(o.b); o.q = Scan.check(m, m.naturalWidth, m.naturalHeight).st; m.removeAttribute('src'); } catch (e) { console.error(e); o.q = 'shiro'; }
      if (i || !/shiro|kuro/.test(o.q) || Scan.check(src, w, h).st === o.q) return o;
      URL.revokeObjectURL(o.u); var k = Math.min(1, 1600 / Math.max(w, h)), x; c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); x = c.getContext('2d'); x.drawImage(src, 0, 0, c.width, c.height); if (q) { x = Yosumi.cut(c, c.width, c.height, q, 1600); c.width = 0; c = x; }   // 人が合わせた四隅は、作り直す時も同じ
    }
  }
  // カメラで撮った1枚：四隅を合わせる画面（yosumi.js）を出し、押すまで先へ進まない。確かめるのは この1回だけ。null＝撮り直す
  // 切り直せるように、切る前の写真も このページを開いている間だけ持っておく（o.org）
  // 角を合わせている間の写真も、仮に端末へ残す（kari）。「これで OK」の前に読み直されても、同じ写真から続けられる
  // kt＝撮りかけの控えの番号。紙にも付けて、もう入れた写真を、開き直した時にもう一度 聞かない
  async function shoot(src, w, h, op) {
    op = op || {}; var kt = op.kari || ban2(); var vv = Yosumi.ask(src, w, h, Object.assign({ say: function (t) { Yomi.say(t); }, two: !ALL && !HYG && room() > 1 && !(SEL === 'new' && !shot()) && FUTA + 1 }, op)), og = keepOrg({}, src, w, h, null).then(async function (o) { if (o.org && !ALL && !op.kari && !/shiro|kuro/.test(op.bad || '')) await Pack.put(KARI, { w: WHO, j: ban(), n: BAN, at: Date.now(), kt: kt, b: await o.org.b.arrayBuffer(), q: op.q, bad: op.bad }).catch(function (e) { console.error(e); }); return o.org; }), v = await vv, org = await og;
    if (!v) { if (!ALL) await Pack.del(KARI).catch(function () {}); return null; } var o = v.two ? await futatsu(src, w, h, v.two, org) : await make(src, w, h, v.q); o.kt = kt; if (v.two && !/shiro|kuro/.test(o.q)) return o; if (/shiro|kuro/.test(o.q)) { URL.revokeObjectURL(o.u); if (!ALL) await Pack.del(KARI).catch(function () {}); await Yosumi.ask(src, w, h, { bad: o.q, say: function (t) { Yomi.say(t); } }); return null; } if (org) o.org = { b: org.b, q: v.q }; return o; }   // 切った絵に字が見えない物は、入れない

  // 見開き：左と右を、別々の1枚にする。片方が白紙なら、字のある方だけ（o.nx＝右のページ）
  async function futatsu(src, w, h, l, org) {
    var a = [], i, o; for (i = 0; i < 2; i++) { o = await make(src, w, h, l[i]); if (org) o.org = { b: o.b, q: [[0, 0], [1, 0], [1, 1], [0, 1]] }; a.push(o); }   // 切り直しは、その1ページの中だけ（となりのページまで広げると、同じ問題が2まいに入る）
    var ok = a.filter(function (x) { return !/shiro|kuro/.test(x.q); }); if (!ok.length) { URL.revokeObjectURL(a[1].u); return a[0]; } a.forEach(function (x) { if (ok.indexOf(x) < 0) URL.revokeObjectURL(x.u); }); if (ok[1]) ok[0].nx = ok[1]; return ok[0];
  }
  async function tsuzuki(k) { hold(true); var m = await pic(new Blob([k.b], { type: 'image/jpeg' })), w = m.naturalWidth, h = m.naturalHeight, o = await shoot(m, w, h, { q: k.q, bad: k.bad, kari: k.kt || ban2() }); m.removeAttribute('src'); if (o && room() > 0) await put(o); hold(false); }
  // 大人が続けて入れる1枚：聞かずに切る。「2ページずつ」なら、左と右の2まいに分ける。はっきりしない物は、分けずに印（chk）を付けて、後で合わせてもらう
  async function ippen(src, w, h, a) {
    var t = FUTA ? Yosumi.mihiraki(src, w, h, a) : 0, o; if (t && t !== 1 && room() > 1) return futatsu(src, w, h, FUTA === 2 ? t.slice().reverse() : t, 1);
    o = await make(src, w, h, a.q); o.chk = a.chk || t ? 1 : 0; return /shiro|kuro/.test(o.q) ? o : keepOrg(o, src, w, h, a.q);
  }
  // 「1ページ・2ページ」：大人も お子さんも、同じ切りかえを カメラに出す（本人 2027-01-02「親と子供の取り込みは同じシステムに」）。大人は入口にも出し、この端末で覚える。お子さんは覚えない（次の日の横長のプリントを、2まいに数えないように）。5歳と、表紙を撮る時は出さない
  var FUTA = 0;   // 0＝1ページずつ・1＝2ページ（左から）・2＝2ページ（右から。国語など、右が先の本。本人 2027-01-02）
  function futaOk() { return ALL || !five() && !HYG && !(SEL === 'new' && !shot()); }
  function futaB() {
    var DOU = '<rect x="2" y="2" width="20" height="26" rx="2"/><rect x="22" y="2" width="20" height="26" rx="2"/>';
    document.querySelectorAll('.futa').forEach(function (d) {
      d.hidden = d.parentNode.id === 'cv' ? !futaOk() : !ALL; if (!d.firstChild) [['1ページ', '<rect x="12" y="2" width="20" height="26" rx="2"/>'], ['左から', DOU + '<path d="M9 11l4-3v14"/><path d="M28 11q1-4 4-4 5 0 4 4 0 3-8 11h9"/>'], ['右から', DOU + '<path d="M30 11l4-3v14"/><path d="M8 11q1-4 4-4 5 0 4 4 0 3-8 11h9"/>']].forEach(function (x, i) { var b = el('button'); b.type = 'button'; b.innerHTML = '<svg viewBox="0 0 44 30" aria-hidden="true">' + x[1] + '</svg>'; b.append(el('span', x[0])); if (i) b.setAttribute('aria-label', '2ページ ' + x[0]); b.onclick = function () { FUTA = i; if (ALL) try { localStorage.setItem('toru_futa', String(i)); } catch (e) {} futaB(); if (CAM) tsugiB(); if (CAM && !CAM.busy) { CAM.q = null; CAM.n = 0; CAM.no = Date.now(); if (!CAM.last) hud(ask1()); } }; d.append(b); });
      [].forEach.call(d.children, function (b, i) { b.classList.toggle('on', FUTA === i); b.setAttribute('aria-pressed', String(FUTA === i)); });
    });
  }
  async function keepOrg(o, src, w, h, q) { try { var k = Math.min(1, 2600 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); o.org = { b: await blob(c), q: q }; c.width = 0; } catch (e) { console.error(e); } return o; }
  // 1枚入れる。入れた時から、裏で読み始める
  // 大人が届ける時の写真・カメラは、撮りためてから読む（hold）。何十ページもあるので、一覧には小さい絵だけを持つ。now＝PDFで選んだページ（すぐ読む）
  // 前の方の紙に、後から表紙を足した時は、次に撮るページの本は変えない（sue）。撮っている間に、その束の中に表紙があると分かったら、何も変えずに一覧へ戻す（撮った表紙は残る）
  // 見開き（o.nx＝右のページ）は、2まいを いちどに並べる（間で開き直しても、片方だけにならない）。p.mi＝見開きから作った紙
  async function put(o, now) { var w = o.w, h = o.h, b = o.b; if (!Yomu.job()) { await Yomu.start({ w: ALL ? '' : WHO, g: KID.g, same: same, all: ALL, hold: ALL && !now }); HAD = 0; LOST = []; if (TO) Yomu.job().nm = TO; if (KID.y) Yomu.job().chi = 1; } var p = await Yomu.add(b, w, h, ALL ? '' : key(), two() && SK === 1, Object.assign(o.kt && !ALL ? { kt: o.kt } : {}, o.chk ? { chk: 1 } : five() ? { mk: 1, m5: 1 } : two() && SK === 0 && MK ? { mk: 1 } : {}), o.nx), mi = o.nx && Yomu.job().p[Yomu.job().p.indexOf(p) + 1]; await kao(p, o); if (mi) { await kao(mi, o.nx); if (o.nx.org) ORG[mi.rid0] = o.nx.org; } if (!ALL) { await Pack.del(KARI).catch(function () {}); } if (HYG && !ALL) { var hy = HYG; HYG = null; p.hy = 1; var hl = Yomu.list().filter(function (x) { return hy.r.indexOf(x.rid0) >= 0; }), sue = Yomu.list().filter(function (x) { return x !== p; }).pop(), mae = sue && hl.indexOf(sue) < 0; if (hl.some(function (x) { return x.st === 'book' && (hy.c || []).indexOf(x.rid0) < 0; })) hl = []; else { await Yomu.hon(hl, key()); if (hl[0]) await Yomu.mae(p, hl[0]); } if (mae) { SEL = hy.sel; NG = hy.ng; } HYD = 1; } if (!ALL) oboe(); if (o.org) ORG[p.rid0] = o.org; if (ALL) Yomu.list().slice(0, -20).forEach(function (x) { if (!x.chk) delete ORG[x.rid0]; }); return p; }
  async function kao(p, o) { if (!ALL) { URLS[p.rid0] = o.u; return; } var m = await pic(o.b), k = 300 / Math.max(m.naturalWidth, m.naturalHeight), c = document.createElement('canvas'); c.width = Math.round(m.naturalWidth * k); c.height = Math.round(m.naturalHeight * k); c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); m.removeAttribute('src'); URLS[p.rid0] = c.toDataURL('image/jpeg', 0.7); c.width = 0; URL.revokeObjectURL(o.u); }
  var URLS = {}, ORG = {}; // 大人が学年・お子さんを選んで届ける時：今日すぐ届けられるのは、1日の残り（多くて80。中継が家族みんなで1日に読む数と同じ）まで（lim）。それより多い分は、1冊として少しずつ届ける（hon.js）ので、撮るのは SATSU ページまで（room）
  function lim() { return Math.min(BIG, info && info.ready ? info.left + HAD : BIG) - (Yomu.job() && Yomu.job().hold ? 0 : Yomu.list().length); }
  function mai() { return ALL ? SATSU : KID && KID.s && KID.s.mai ? 80 : MAX; }   // お子さんは10まい。親のリモコンで「たくさん」にした子は80まい（中継が1日に読む数と同じ）
  function room() { return mai() - Yomu.list().length + (HYG ? 1 : 0); }   // 後から足す表紙は、いっぱいの時でも撮れる
  async function files(l, cam) {                    // cam＝カメラで撮った（大きく見せて、選んでから入れる）。選んだ写真・PDFは、並べて見せる。どちらも、押すまで先へ進まない
    say(''); show('no', false); show('ok', false); shut(); var wait = false; hold(true); for (var i = 0; i < l.length; i++) {
      if (room() <= 0) break;
      if (/pdf$/i.test(l[i].type) || /\.pdf$/i.test(l[i].name)) { hold(false); if (!await openPdf(l[i])) wait = true; hold(true); continue; }
      try { var m = await pic(l[i]), w = m.naturalWidth, h = m.naturalHeight, a = ALL ? Yosumi.auto(m, w, h) : null, o = a ? await ippen(m, w, h, a) : cam ? await shoot(m, w, h) : await make(m, w, h); if (o && (a || !cam)) { if (/shiro|kuro/.test(o.q)) { await Yosumi.ask(m, w, h, { bad: o.q, say: function (t) { Yomi.say(t); } }); o = null; } else if (!a) { var f = Scan.best(m, w, h); await keepOrg(o, m, w, h, f && Scan.wide(f.q, 1.025)); } } m.removeAttribute('src'); if (o) await put(o); } catch (e) { console.error(e); hold(false); return fail(e.message, 'cam'); }
    } hold(false); HYD = 0; hyx(); if (wait) return; if (!Yomu.list().length) { show('no', false); return show('s1', true); } tray(); if (ALL && i < l.length) say('いちどに入れられるのは' + SATSU + 'ページまでです。のこりの' + (l.length - i) + 'まいは、この' + Yomu.list().length + 'ページを届けた後に入れてください。同じ本の続きに足せます。');
  }
  [['cam', 1], ['cam2', 1], ['cam3', 1], ['pic', 0], ['pdf', 0], ['pdf2', 0]].forEach(function (k) { $(k[0]).addEventListener('change', async function (e) { var l = Array.from(e.target.files); e.target.value = ''; if (!busy && l.length) await files(l, k[1]); }); });
  // 撮った紙の一覧。次のページを撮るか、食べさせる
  function tray() {
    var l = Yomu.list(); ['s1', 'no', 'ok', 'pr', 'ps'].forEach(function (i) { show(i, false); }); show('ty', l.length); shelf(); if (!l.length) return show('s1', true); $('tyl').textContent = ''; show('tyc', room() > 0); var hy = hyo1(); $('tyc').classList.toggle('go', hy); $('tyg').classList.toggle('go', !hy); $('tyc').querySelector('span').innerHTML = (hy ? '中の' : '次の') + '<wbr>ページを<wbr>撮る'; var cv = ALL ? 0 : covs(), pn = l.length - cv; $('tyh').textContent = hy ? '表紙が 撮れたよ。つぎは 中のページ' : (cv ? '表紙と ' : '') + pn + 'まい 撮ったよ'; btnHyo(); $('tyg').textContent = hy ? '表紙だけで おわる' : (ALL ? 'iPadへ届ける（' : 'これで ぜんぶ（') + pn + 'まい）'; var nk = nao().length; show('tyk', nk); $('tyks').textContent = (ALL ? '角を直す（' : '角を合わせる（') + nk + 'まい）'; if (nk && !ALL) { $('tyc').classList.remove('go'); $('tyg').classList.remove('go'); } if (ALL) $('tyh').textContent = pn + 'まい あります'; if (five()) { ko5(); show('tyk', false); $('tyh').textContent = l.length + 'まい とったよ'; $('tyc').querySelector('span').textContent = 'つぎの かみを とる'; $('tyc').classList.remove('go'); $('tyg').classList.add('go'); taiyo5($('tyg'), 'たべさせる'); }
    yomenai(l);
    machi();
    var gs = grs(), gm = honmi();
    l.forEach(async function (p, i) { var gr = gm && gs.filter(function (g) { return g.l[0] === p; })[0]; if (gr && gr.st !== 'hyo') $('tyl').append(fudaHon(gr)); var f = el('figure'), m = el('img'), b = el('button', 'けす'); m.alt = i + 1 + 'まい目'; b.setAttribute('aria-label', i + 1 + 'まい目を けす'); b.onclick = function () { Yomu.drop(p); delete ORG[p.rid0]; tray(); }; m.loading = 'lazy'; f.classList.toggle('chk', !!p.chk && !!ORG[p.rid0]); f.append(m); if (p.st === 'ng' && !ALL) { f.classList.add('mat'); f.append(el('figcaption', p.lim ? '明日 読むよ' : Yomu.matsu(p) ? 'あとで 読むよ' : p.mi && p.raw && !(p.raw.q || []).length ? '問題が 見つからないよ' : '字が 読めなかったよ')); } if (ORG[p.rid0] && (!ALL || p.st === 'wait')) { var k = el('button', '切り直す'); k.setAttribute('aria-label', i + 1 + 'まい目を 切り直す'); k.onclick = function () { recut(p); }; f.append(k); } f.append(b); $('tyl').append(f); m.src = URLS[p.rid0] || (URLS[p.rid0] = await Yomu.img(p)); });
  }
  // 読めずに待っている紙がある時は、写真が残っている事と、いつ読むかを、写真のすぐ上に出す（だまっていると、食べたのに問題が出ず、消えたように見える）
  function yomenai(l) { var x = ALL ? [] : l.filter(Yomu.matsu), t = x.length && x.some(function (p) { return p.lim; }) ? 'きょうは、もう 紙を 読めないよ。写真は とってあるよ。明日 読むね' : x.length ? 'いまは、紙を 読めないよ。写真は とってあるよ。あとで 読むね' : ''; $('tyn').textContent = t; show('tyn', !!t); }
  // ---- 撮った紙が、どの本の物か（本人 2026-12-31「子供がやると表紙を忘れている。仕組み化できないか」）。覚えていなくても進めるように、アプリの方から聞く ----
  // 撮った紙を、選んだ本（sel）ごとに分ける。st：hyo 表紙が写っている・hon 本が分かる（b）・pri 本じゃない プリント・'' 分からない（「これで ぜんぶ」の前に聞く）
  // AIが紙の題名から本を見分けた時（raw.bk）は、聞かずにその本にする。ちがう本が混ざっていたら決めつけない。紙にページ番号がある・まだ読めていない時は聞く
  // 本ごとに、どこまで撮ったか・次は何ページか（js/nanpe.js）。KID.s は読んだ写しなので、ここで数えても記録は変わらない。今撮っている束は、撮った順のまま足して数える
  async function pages() { if (ALL || !KID || five()) return; try { await Pack.own(); Nanpe.take(KID.s, Pack.all().length ? Pack.all() : [], await Pack.get('jun')); } catch (e) { console.error(e); } }
  function nan(b) { if (ALL || !b || !KID || five()) return null; var J = Yomu.job(), l = Yomu.list().filter(function (p) { return !/^(off|book)$/.test(p.st) && !p.hy && (p.bk ? p.bk.id === b.id : p.sel === b.id); }); return Nanpe.of(KID.s, b.id, l.map(function (p) { return { r: Nanpe.num(Pack.page(p.raw && p.raw.pg)) }; }), J ? 'j' + J.id : '', b); }
  function fuda1(n, c, w) { var d = el('div'); d.className = 'nns1 ' + c; d.append(el('b', String(n))); if (w) d.append(el('small', w)); return d; }   // ページの形の札
  // 「17 → つぎ 18」。字が読めなくても、数字と絵で分かるように。2ページずつ撮る時は、次の2ページを 本の並びで
  function nns(x) {
    var d = el('div'); d.className = 'nns noruby'; if (!x || !x.made && !x.zenbu) return d; d.append(fuda1(x.made, 'sumi', '✓')); d.append(el('i', '➡')); if (x.zenbu) { d.append(el('span', '🎉')); return d; } var l = FUTA && futaOk() && !(x.p && x.tsugi >= x.p) ? [x.tsugi, x.tsugi + 1] : [x.tsugi]; if (FUTA === 2) l.reverse(); var m = l[1] ? el('div') : d; if (l[1]) { m.className = 'nnm'; d.append(m); } l.forEach(function (n) { m.append(fuda1(n, 'tsugi' + (l[1] && n === x.tsugi ? ' saki' : ''), l[1] && n !== x.tsugi ? '' : '📷')); }); return d;   /* 2ページは、開いた本の形に1つにつなぐ（右から の時 19｜18📷 が「17の次は19」に見えないように） */
  }
  function nkoe(x) { return !x || !x.made ? '' : x.zenbu ? 'この ほんは、さいごの ページまで とったよ。' : x.made + 'ページまで とったよ。つぎは、' + x.tsugi + 'ページから とってね。'; }
  var HYG = null, HYD = 0, BKS = [];
  // 一覧の「表紙を…」ボタン（本人 2027-01-01「中の問題だけ取った後に、表紙の追加だけがやりにくい」）：中のページの後でも、ここから表紙を撮る・本の絵から選ぶ。直すのは、本が分からない紙。全部分かっていれば、絵から選んだ最後の本の紙。表紙の写真がある紙には出さない（表紙を けすと、また出る）
  function btnHyo() {
    var gs = honmi() && !hyo1() && !HYG ? grs() : [], g = gs.filter(function (x) { return !x.st; })[0] || gs.filter(function (x) { return x.st !== 'hyo'; }).pop(), b = $('tyb'), m; show('tyb', !!g); if (!g) return; b.textContent = ''; m = el('img'); m.alt = ''; m.src = g.b ? COV[g.b.id] || pic0(g.b) : pic0({ c: '#3f86c9', c2: '#24588c' });
    var tx = el('span'); tx.innerHTML = g.st && g.st !== 'pri' ? '表紙を <wbr>かえる' : '表紙を <wbr>撮る・<wbr>えらぶ'; tx.style.wordBreak = 'keep-all'; b.append(m, tx); b.classList.toggle('nai', !g.st); b.onclick = function () { if (busy) return; Sound0(); kiku(g, true); };
  }
  function honmi() { return !!KID && !ALL && !!WHO && SK !== 1 && !five(); }
  function grs() {
    var o = []; Yomu.list().forEach(function (p) { var k = p.sel || '', g = o[o.length - 1]; if (!g || g.k !== k || g.np !== !!p.np) o.push(g = { k: k, np: !!p.np, l: [] }); g.l.push(p); });
    o.forEach(function (g) {
      var L = g.l, a = L[0], ids = []; L.forEach(function (p) { var b = p.st === 'ok' && p.bk ? p.bk.id : p.raw && p.raw.bk; if (b && ids.indexOf(b) < 0) ids.push(b); }); g.st = '';
      if (/^b/.test(g.k)) { g.b = hon1(g.k); if (g.b) g.st = 'hon'; return; }
      if (/^new/.test(g.k)) { var hy = L.filter(function (p) { return p.hy; }); if (L.some(function (p) { return p.st === 'book' || p.raw && p.raw.kind === 'cover'; })) g.st = 'hyo'; else if (hy.length > 1 && !hy.some(function (p) { return p.st === 'wait'; }) || hy.some(function (p) { return p.st === 'ng'; }) || !hy.length && a.st === 'ng') g.st = 'hyo'; else if (hy.length ? hy.some(function (p) { return p.st === 'wait' && !p.raw; }) : !a.raw && a.st === 'wait') { g.st = 'hyo'; g.mada = 1; } return; }
      if (L.some(function (p) { return p.st === 'book'; })) { g.st = 'hyo'; return; } if (L.every(function (p) { return p.np; })) { g.st = 'pri'; return; }
      if (ids.length === 1 && hon1(ids[0])) { g.b = hon1(ids[0]); g.st = 'hon'; g.ai = 1; return; }
      if (!ids.length && L.every(function (p) { return p.raw && !Pack.page(p.raw.pg); })) g.st = 'pri';
    }); return o;
  }
  function hon1(id) { return BKS.filter(function (b) { return b.id === id; })[0] || null; }
  function pri0() { return pic0(null); }
  // 一覧の先頭に出す札：表紙の絵（この 本）・プリント・「？」（表紙は？）。押すと選び直せる
  function fudaHon(g) {
    var f = el('figure'), m = el('img'), c = el('figcaption', g.st === 'hon' ? (g.ai ? 'この 本だね' : 'この 本') : g.st === 'pri' ? 'プリント' : 'どの 本？'), b = el('button', g.st ? '本を かえる' : '本を えらぶ'); f.className = 'hon1' + (g.st ? '' : ' nai'); m.alt = g.b ? g.b.t : '';
    if (g.st) { m.src = g.b ? COV[g.b.id] || pic0(g.b) : pri0(); f.append(m); } else f.append(el('i', '？')); if (g.b) { var t = el('small', g.b.t); t.className = 'noruby'; c.append(t); } b.onclick = function () { if (!busy) kiku(g, true); }; f.append(c, b); return f;
  }
  // 読み終わって本が分かったら、札を出し直す
  var MT0 = 0; async function machi() { var me = ++MT0, hm = honmi(), sg = function () { return JSON.stringify([!hm ? 0 : grs().map(function (g) { return [g.st, g.b && g.b.id]; }), Yomu.of('ng').map(function (p) { return p.rid0; }), Yomu.list().length]); }, a; if (ALL) return; a = sg(); if (hm) await honyomi(); if (me === MT0 && !busy && !CAM && !$('ty').hidden && sg() !== a) return tray(); while (me === MT0 && !gone && Yomu.job() && Yomu.left()) { await Yomu.next(); if (hm) await honyomi(); if (me === MT0 && !busy && !CAM && !$('ty').hidden && sg() !== a) return tray(); } }
  // 「どの 本の ページかな？」：表紙の絵をさわるだけ。はじめての本は表紙を撮る。どれかを選ぶまで、食べさせる所へ進まない（もどって撮り直す事はできる）
  // c0＝開いた時に、もう表紙だと分かっていた紙。答えるまでの間に、新しく表紙だと分かった紙があれば、何も変えずに一覧へ戻す（2冊が混ざらないように）
  function kiku(g, one) {
    var c0 = g.l.filter(function (p) { return p.st === 'book'; }).map(function (p) { return p.rid0; }), s = $('hyg'), top = el('div'), li = el('div'), x = el('button', '← 撮った 写真へ'), n = BKS.length, t = n ? 'どの 本の ページかな？' : 'この 本の 表紙も 撮ってね'; show('ty', false); s.textContent = ''; top.className = 'hyp'; g.l.filter(function (p) { return URLS[p.rid0]; }).slice(0, 4).forEach(function (p) { var m = el('img'); m.src = URLS[p.rid0]; m.alt = ''; top.append(m); }); s.append(el('p', t), top, li, x); s.firstChild.className = 'ask'; li.className = 'hyl';
    var bt = function (c, m, w, f) { var b = el('button'), y = el('span', w); b.className = c; b.append(m, y); b.onclick = function () { if (busy) return; Sound0(); f(); }; li.append(b); return y; }, im = function (u) { var m = el('img'); m.src = u; m.alt = ''; return m; }, end = async function (k) { show('hyg', false); HYB = HYG = null; if (g.l.some(function (p) { return p.st === 'book' && c0.indexOf(p.rid0) < 0; })) return tray(); await Yomu.hon(g.l, k); if (Yomu.list().slice(-1)[0] === g.l[g.l.length - 1]) { SEL = k; oboe(); } if (/^b/.test(k)) { var a = await Pack.get('bkat').catch(function () {}) || {}; a[k] = Date.now(); await Pack.put('bkat', a).catch(function (e) { console.error(e); }); } if (one) { tray(); scrollTo(0, 0); } else send(); };
    HYB = function () { show('hyg', false); tray(); };
    BKS.forEach(function (b) { bt('hyb', im(COV[b.id] || pic0(b)), b.t, function () { tashika(b, g.l, function () { end(b.id); }, function () { kiku(g, one); }); }).className = 'noruby'; });
    bt('hyn' + (n ? '' : ' go'), $('cam3').parentNode.querySelector('svg').cloneNode(true), n ? 'ほかの 本の 表紙を撮る' : '本の 表紙を 撮る', function () { show('hyg', false); HYB = null; HYG = { r: g.l.map(function (p) { return p.rid0; }), c: c0, sel: SEL, ng: NG, one: one }; SEL = 'new'; NG = Date.now().toString(36); oboe(); if (LIVE) camera(); else { HYP = 1; show('ty', true); $('cam3').click(); HYP = 0; } });
    bt('hyn', im(pri0()), '本じゃない プリント', function () { end('pri'); }); x.className = 'hyx'; x.onclick = function () { HYB = null; show('hyg', false); tray(); }; show('hyg', true); scrollTo(0, 0); if (loud()) Yomi.say(n ? 'どの ほんの ページかな？ えを おしてね。' : 'この ほんの、ひょうしも とってね。');
  }
  // 「この 本で いい？」：本の絵をさわった直後に、表紙を大きく見せて1回だけ確かめる（本人 2027-01-01「間違えて別な表紙を選択して変更できない」「確認のアナウンスが欲しい」）。撮る前・食べさせる前だけで、読み終わった後には聞かない
  // HYB＝この画面で「もどる」を押した時にする事。l＝その本にする紙（撮る前は無し）。出てすぐの0.5秒は押せない（本の絵を2回たたいた指で、そのまま決まらないように）
  var HYB = null; function gamen(t, koe) { var s = $('hyg'), q = el('p', t); ['s1', 'ty', 'no', 'ok'].forEach(function (i) { show(i, false); }); s.textContent = ''; q.className = 'ask'; s.append(q); show('hyg', true); scrollTo(0, 0); if (loud()) Yomi.say(koe); return s; }
  function kamis(l) { var o = el('div'); o.className = 'hyp'; (l || []).slice(0, 4).forEach(function (p) { var u = p.u || URLS[p.rid0], m; if (!u) return; m = el('img'); m.src = u; m.alt = ''; o.append(m); }); return o; }
  function hyou(b) { var m = el('img'); m.src = COV[b.id] || pic0(b); m.alt = ''; return m; }
  function tashika(b, l, yes, no) {
    var nx = l ? null : nan(b), s = gamen('この 本で いい？', 'この ほんで いい？ もっている ほんと、おなじ えかな？' + nkoe(nx)), m = hyou(b), t = el('p', b.t), k = el('button', '⭕ この 本'), n = el('button', 'べつの 本に する'), at = Date.now(), go = function (f) { return function () { if (busy || Date.now() - at < 500) return; Sound0(); HYB = null; show('hyg', false); f(); }; };
    m.className = 'hyk'; t.className = 'noruby hyt'; k.className = 'go'; k.id = 'hyy'; n.id = 'hyn0'; n.className = 'hyx'; k.onclick = go(yes); n.onclick = go(no); HYB = function () { show('hyg', false); no(); }; var r = l ? kamis(l.slice(0, 2)) : el('div'), z = el('div'); r.className = 'hyp hyr'; r.append(m); z.className = 'hyz'; z.append(k, n); s.append(r, t); if (nx && nx.made) s.append(nns(nx)); s.append(z);   // 撮った紙と本の絵を横に並べ、ボタンも横に並べる（どの画面でも、スクロールせずに押せるように）
  }
  function s1he() { show('hyg', false); HYB = null; show('s1', true); shelf(); scrollTo(0, 0); }
  var HYP = 0; function Sound0() { try { if (window.Sound) { Sound.unlock(); Sound.play('tap'); } } catch (e) { console.error(e); } }
  function hyx() { if (!HYG) return; SEL = HYG.sel; NG = HYG.ng; HYG = null; oboe(); }   // 表紙を撮らずに もどった
  // 紙のはしが見つからなかったページだけ、続けて角を合わせる
  function nao() { return Yomu.list().filter(function (p) { return p.chk && ORG[p.rid0]; }); }
  $('tyk').onclick = async function () { var l = nao(), i; for (i = 0; i < l.length; i++) if (!await recut(l[i])) return; };
  $('tyg').onclick = function () { send(); };
  // 切りすぎた・はしが残った時：切る前の写真から、四隅を合わせ直す。順番（表紙→中のページ）は変えない
  async function recut(p) {
    if (busy) return false; hold(true); var did = false; try {
      var g = ORG[p.rid0], m = await pic(g.b), w = m.naturalWidth, h = m.naturalHeight, v = await Yosumi.ask(m, w, h, { q: g.q, bad: '', back: 1, two: ALL && FUTA && p.chk && room() > 0 ? FUTA + 1 : 0, say: function (t) { Yomi.say(t); } }), J = Yomu.job(); if (v && J && p.st !== 'off') {
        var o = v.two ? await futatsu(m, w, h, v.two, 1) : await make(m, w, h, v.q), n, n2; if (/shiro|kuro/.test(o.q)) { URL.revokeObjectURL(o.u); await Yosumi.ask(m, w, h, { bad: o.q, back: 1, say: function (t) { Yomi.say(t); } }); hold(false); tray(); return false; }   // 前の写真のまま
        n = await Yomu.add(o.b, o.w, o.h, p.sel, p.sk, p.mk || p.mi ? Object.assign({}, p.mk ? { mk: 1 } : {}, p.mi ? { mi: 1 } : {}) : null, o.nx); n2 = o.nx && J.p[J.p.indexOf(n) + 1]; if (n2) { await kao(n2, o.nx); ORG[n2.rid0] = o.nx.org; } var L = J.p, z = L.indexOf(p); did = true; await kao(n, o); ORG[n.rid0] = v.two ? o.org : { b: g.b, q: v.q }; delete ORG[p.rid0]; L.splice(L.indexOf(n), n2 ? 2 : 1); L.splice.apply(L, [z, 0, n].concat(n2 || [])); if (p.hy) n.hy = 1; if (p.np) n.np = 1; L.forEach(function (x) { if (x.dp && x.dp.rid === p.rid0) x.dp.rid = n.rid0; if (x.by === p.rid0) x.by = n.rid0; }); p.redo = 1; Yomu.drop(p);
      } m.removeAttribute('src');
    } catch (e) { console.error(e); hold(false); fail(e.message, 'cam'); return false; } hold(false); tray(); return did;
  }

  // ---- カメラ：紙が映って止まると、自動で撮れる。ページをめくると、次も撮れる（使えない端末では、いつものカメラが開く） ----
  // ---- 本を絵で選ぶ：前に表紙を撮った本（最近使った順）・「本の表紙を撮る」（はじめての本）・「プリントを撮る」。押すと、その本のカメラが開く。ここが出る時は、大きい「紙を撮る」を出さない（表紙の入口が小さくて、だれも使わなかった：本人 2026-12-30） ----
  // NG＝「あたらしい本」を押した回の印。回が替わったら、前の回に撮った表紙は使わない（yomikomi.js の bookOf）
  var SEL = '', NG = '', COV = {}; function key() { return SEL === 'new' ? 'new' + NG : SEL; } function covs() { var o = {}; Yomu.list().forEach(function (p) { if (/^new/.test(p.sel || '') && (p.hy || !p.raw || p.st === 'book' || p.raw.kind === 'cover')) o[p.sel] = 1; }); return Object.keys(o).length; }   // 「本の表紙を撮る」を押した回ごとに、はじめの1枚は表紙。読めて、中のページだと分かった紙は数えない
  function hyo1() { return !HYG && Yomu.list().length > 0 && SEL === 'new' && covs() === Yomu.list().length; }   // 表紙だけ撮れた所：次にする事（中のページを撮る）だけを出す
  function shot() { return HYG ? 0 : Yomu.list().filter(function (p) { return p.sel === key(); }).length; }
  function pic0(b) { var c = el('canvas'), x = c.getContext('2d'); c.width = 120; c.height = 144; x.fillStyle = b ? b.c : '#fff'; x.fillRect(0, 0, 120, 144); if (b) { x.fillStyle = b.c2; x.fillRect(0, 0, 20, 144); x.fillStyle = '#fff'; x.fillRect(32, 34, 74, 30); } else { x.fillStyle = '#8a94b5'; [30, 54, 78, 102].forEach(function (y) { x.fillRect(22, y, 76, 7); }); } return c.toDataURL(); }
  async function honyomi() { var l = await Pack.books().catch(function (e) { console.error(e); return []; }), at = await Pack.get('bkat').catch(function () {}) || {}; BKS = l.map(function (b, i) { return [b, i]; }).sort(function (a, b) { return (at[b[0].id] || 0) - (at[a[0].id] || 0) || a[1] - b[1]; }).map(function (x) { return x[0]; }); for (var i = 0; i < BKS.length; i++) COV[BKS[i].id] = await Pack.get('cov:' + BKS[i].id).catch(function () {}) || pic0(BKS[i]); }
  var KOE = 0, NKO = '', HL = [];   // HL＝棚に出した本。NKO＝「つぎは 何ページから」を、もう声で言った本（カメラを開くたびに くり返さない）
  async function shelf() {
    $('s1').classList.remove('hon'); if (ALL || !KID || SK === 1 || five()) return show('bks', false); await pages(); var l = await Pack.books().catch(function (e) { console.error(e); return []; }), at = await Pack.get('bkat').catch(function () {}) || {}, o = document.createDocumentFragment(), many = Yomu.list().length;
    l = l.map(function (b, i) { return [b, i]; }).sort(function (a, b) { return (at[b[0].id] || 0) - (at[a[0].id] || 0) || a[1] - b[1]; }).map(function (x) { return x[0]; }).slice(0, 7); HL = l;
    for (var i = 0; i < l.length; i++) COV[l[i].id] = await Pack.get('cov:' + l[i].id).catch(function () {}) || pic0(l[i]);
    l.map(function (b) { return [b.id, b.t, COV[b.id]]; }).concat([['new', l.length && !many ? 'おなじ 絵が 無い 時は 表紙を撮る' : many ? 'ほかの本の 表紙を撮る' : '本の表紙を撮る', ''], ['pri', 'プリントを撮る', '']]).forEach(function (x) {
      var b = el('button'), m = x[2] ? el('img') : $('cam3').parentNode.querySelector('svg').cloneNode(true), t = el('span', x[1]); if (x[2]) { m.src = x[2]; m.alt = ''; } else b.className = x[0] === 'new' && !l.length && !many ? 'bkw go' : 'bkw'; b.dataset.b = x[0]; if (/^b/.test(x[0])) t.className = 'noruby'; b.append(m, t); var nx = /^b/.test(x[0]) && nan(l.filter(function (y) { return y.id === x[0]; })[0]); if (nx && nx.t) { var np = el('small'); np.className = 'npj noruby'; np.append(el('span', '📷 ' + Nanpe.miseru(nx.t, 2))); if (nx.owari || nx.d) np.append(el('span', '⭐ ' + (nx.owari ? 'ぜんぶ' : Nanpe.miseru(nx.d, 2)))); if (nx.tsugi) { var tg = el('b', '➡ ' + nx.tsugi + ' 📷'); tg.setAttribute('aria-label', '次は ' + nx.tsugi + 'ページ'); np.append(tg); } b.append(np); } b.setAttribute('aria-pressed', String(SEL === x[0])); b.classList.toggle('on', SEL === x[0]); b.onclick = function () { if (busy) return; if (!/^b/.test(x[0])) return pick(x[0]); Sound0(); var bk = l.filter(function (y) { return y.id === x[0]; })[0], ty = many; tashika(bk, null, function () { show(ty ? 'ty' : 's1', true); pick(x[0]); }, function () { if (ty) tray(); else s1he(); }); }; o.append(b);
    });
    $('bkl').textContent = ''; $('bkl').append(o); $('bkt').textContent = many ? '' : l.length ? 'もっている 本と おなじ 絵を おしてね' : 'はじめに、本の 表紙を 撮ろう。プリントなら 下の ボタンだよ'; var la = Yomu.list().pop(), now = la && (la.bk && la.bk.id || la.sel); if (many && now) $('bkl').querySelectorAll('[data-b="' + now + '"]').forEach(function (e) { if (/^b/.test(now)) e.remove(); }); show('bkd', many); $('bkd').open = false; $(many ? 'bkd' : 's1h').append($('bks')); show('bks', room() > 0 && !hyo1()); $('s1').classList.toggle('hon', !many);
    if (l.length && !many && !KOE && !$('s1').hidden && loud()) { KOE = 1; Yomi.say('もっている ほんと、おなじ えを おしてね。おなじ えが ない ときは、ひょうしを とってね。'); }
  }
  function pick(k) {
    if (busy) return; HYG = null; SEL = k; if (k === 'new') NG = Date.now().toString(36); oboe(); $('bkl').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.b === k); b.setAttribute('aria-pressed', String(b.dataset.b === k)); });
    if (/^b/.test(k)) Pack.get('bkat').catch(function () {}).then(function (a) { a = a || {}; a[k] = Date.now(); return Pack.put('bkat', a); }).catch(function (e) { console.error(e); });
    if (LIVE) camera(); else $('cam3').click();
  }
  function ask1() { return FUTA && futaOk() ? '本を ひらいて、2ページ ぜんぶ うつしてね' : SK === 1 ? '書いた 宿題を ぜんぶ うつしてね' : SEL === 'new' && !shot() ? 'はじめに 表紙を うつしてね' : '紙を ぜんぶ うつしてね'; }   // カメラの上に出す言葉
  var CAM = null, LIVE = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && matchMedia('(pointer:coarse)').matches;
  ['cam', 'cam3'].forEach(function (k) { $(k).addEventListener('click', function (e) { if (!HYP) hyx(); if (SK === 1) SEL = 'pri'; else if (k === 'cam') SEL = ''; oboe(); if (LIVE) { e.preventDefault(); camera(); } }); });
  function camera() {
    if (CAM) return; var v = $('cvv'), me = CAM = { q: null, n: 0, at: 0, no: Date.now(), last: null }; show('cv', true); futaB(); show('cvk', /^b/.test(SEL)); if (/^b/.test(SEL)) $('cvk').src = COV[SEL]; hud('カメラを 開いているよ'); count(); if (/^b/.test(SEL) && NKO !== SEL && loud()) { var nk = nkoe(tsugiB()); if (nk) { NKO = SEL; Yomi.say(nk); } }
    me.eye = Cam.hold({ video: v, box: $('cv'),   // 止まったら、自分でつなぎ直す（cam.js）。2回目からは、小さめの映像で頼む（古い iPad のため）
      get: function (n) { return navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: n || small() ? 1920 : 3840 }, height: { ideal: n || small() ? 1080 : 2160 } } }); },
      ok: function () { if (CAM !== me) return; me.q = null; me.n = 0; me.l = null; me.no = Date.now(); hud(ask1()); count(); if (!me.tm) me.tm = setInterval(function () { try { watch(me); } catch (e) { console.error(e); } }, 220); },
      lost: function () { if (CAM !== me) return; me.q = null; me.n = 0; $('cvp').setAttribute('points', ''); $('cvs').classList.remove('osu'); hud('カメラを つなぎなおしているよ。まってね'); count(); },
      stuck: function () { if (CAM !== me) return; hud('カメラが とまったよ。どちらかの ボタンを おしてね'); },
      soto: function () { if (CAM !== me || busy || me.busy) return; var g = HYG; HYG = null; LIVE = false; camOff(); HYG = g; HYP = 1; $('cam3').click(); HYP = 0; },   // ページの中のカメラをやめて、iPad のカメラを開く。撮った写真と、表紙を撮っている途中だった事は そのまま
      fail: function () { if (CAM !== me) return; LIVE = false; camOff(); say('この画面では、カメラを使えませんでした。もう一度押すと、いつものカメラで撮れます。'); } });
  }
  $('cam3').addEventListener('cancel', function () { if (!CAM) { hyx(); tray(); } });   // いつものカメラを、撮らずに閉じた時
  function hyx0() { if (!CAM) hyx(); }   // 写している間に閉じて、使わなかった時
  function small() { try { return localStorage.getItem('toru_small') === '1'; } catch (e) { return false; } }   // 絵が消えた事のある端末（yosumi.js の kieta）
  function camOff() { var hot = busy, me = CAM; CAM = null; if (me) { clearInterval(me.tm); if (me.eye) me.eye.close(); } show('cv', false); if (!hot) hyx(); tray(); if (hot) hold(true); }
  // 四角の枠：出す・出さないを、この端末で覚える。出さない時は、自動では撮らない（丸いボタンで撮る）
  var WAKU = true; try { WAKU = localStorage.getItem('toru_waku') !== '0'; } catch (e) {}
  function waku() { $('cvw').textContent = WAKU ? '🔲 わく あり' : '⬜ わく なし'; $('cvw').setAttribute('aria-pressed', String(WAKU)); }
  $('cvw').onclick = function () { WAKU = !WAKU; try { localStorage.setItem('toru_waku', WAKU ? '1' : '0'); } catch (e) {} waku(); if (CAM) { CAM.q = null; CAM.n = 0; CAM.no = Date.now(); } $('cvp').setAttribute('points', ''); }; waku();
  function hud(t) { if ($('cvt').dataset.t !== t) { $('cvt').dataset.t = t; $('cvt').textContent = t; } }
  Yomu.on(function () { if (CAM && !CAM.busy) count(); });   // カメラを開いたまま、裏で紙が減った時（重なり・問題の無いページ）：シャッターを また押せるように
  function tsugiB() { var b = /^b/.test(SEL) && !HYG && SK !== 1 ? HL.concat(BKS).filter(function (x) { return x.id === SEL; })[0] : null, d = $('cvq'), x = b && nan(b), n = nns(x), k = n.textContent; show('cvq', !!k); if (d.dataset.k !== k) { d.dataset.k = k; d.textContent = ''; d.append(n); } return x; }
  function count() { futaB(); tsugiB(); var l = Yomu.list(), p = l[l.length - 1]; show('cvn', l.length); show('cvg', l.length); $('cvc').textContent = l.length + 'まい'; if (five()) taiyo5($('cvg'), 'できた'); else $('cvg').textContent = ALL ? '届ける' : 'これで ぜんぶ'; if (p && URLS[p.rid0]) $('cvi').src = URLS[p.rid0]; $('cvs').disabled = room() <= 0 || !(CAM && CAM.eye && CAM.eye.live); }
  // 絵のおおまかな明るさ（12×12）。前に撮ったページと同じ物が映っている間は、続けて撮らない
  function look(g) { var o = [], n = 12, x, y, i, j, s, k; for (y = 0; y < n; y++) for (x = 0; x < n; x++) { s = k = 0; for (j = Math.floor(y * g.h / n); j < Math.floor((y + 1) * g.h / n); j += 2) for (i = Math.floor(x * g.w / n); i < Math.floor((x + 1) * g.w / n); i += 2) { s += g.g[j * g.w + i]; k++; } o.push(s / k); } return o; }
  // 紙の中だけの明るさ（12×12、全体の明るさはそろえる）。q＝四隅
  function paper(g, q) {
    var o = [], n = 12, m = 4, all = 0, x, y, i, j, s, u, v, X, Y; for (y = 0; y < n; y++) for (x = 0; x < n; x++) { s = 0; for (j = 0; j < m; j++) for (i = 0; i < m; i++) { u = 0.06 + 0.88 * (x + (i + 0.5) / m) / n; v = 0.06 + 0.88 * (y + (j + 0.5) / m) / n; X = (q[0][0] * (1 - u) + q[1][0] * u) * (1 - v) + (q[3][0] * (1 - u) + q[2][0] * u) * v; Y = (q[0][1] * (1 - u) + q[1][1] * u) * (1 - v) + (q[3][1] * (1 - u) + q[2][1] * u) * v; s += g.g[Math.max(0, Math.min(g.h - 1, Math.round(Y * g.h))) * g.w + Math.max(0, Math.min(g.w - 1, Math.round(X * g.w)))]; } o.push(s / m / m); all += s / m / m; }
    all = all / (n * n) || 1; return o.map(function (z) { return z * 200 / all; });
  }
  function gap(a, b) { return a.reduce(function (s, v, i) { return s + Math.abs(v - b[i]); }, 0) / a.length; }
  function watch(me) {
    var v = $('cvv'), w = v.videoWidth, h = v.videoHeight; if (CAM !== me || me.busy || Date.now() < me.hush || !me.eye.live || !w || v.readyState < 2) return; if (room() <= 0) return hud('いちどに 撮れるのは ' + mai() + 'まいまで');
    // 枠は目安。見つかったり見えなくなったりしても、0.9秒は前の枠を残し、少しずつ動かす（ちらつかせない）。紙が止まっていれば、1〜2回見失っても数え直さない
    var g = Scan.gray(v, w, h, 200), f = WAKU && Scan.live(g), l = look(g), now = Date.now(), calm = me.l && gap(l, me.l) < 7, near = f && me.q && Scan.move(f.q, me.q) < 0.03; if (Math.max.apply(null, l) < 8) { me.q = null; me.n = 0; $('cvp').setAttribute('points', ''); return hud('暗くて 見えないよ'); } me.l = l;   // 真っ黒な絵を「ページをめくった」と見ない（つながった後に、同じ紙をもう一度撮らないように）
    if (me.last && (gap(l, me.last) > 9 || f && me.lp && gap(paper(g, f.q), me.lp) > 9.5)) { me.last = null; me.dup = false; me.n = 0; }   // 絵が変わったら、次を撮る用意をする（すばやくめくる事もあるので、1回でも）。手元がゆれただけ・明るさが変わっただけの時は、撮る直前に字までくらべて止める（snap の Scan.alike）
    if (!WAKU) { $('cvs').classList.add('osu'); return hud(me.last ? 'とれた！ つぎの ページを うつしてね' : ask1().replace('うつしてね', 'うつして、まるいボタンを おしてね')); }
    if (f) { me.n = calm && near ? me.n + 1 : 0; me.q = near ? me.q.map(function (p, i) { return [(p[0] + f.q[i][0]) / 2, (p[1] + f.q[i][1]) / 2]; }) : f.q; me.at = now; } else if (!calm || now - me.at > 900) { me.q = null; me.n = 0; } f = me.q && { q: me.q };
    if (f || me.last) me.no = now; $('cvs').classList.toggle('osu', !!me.last && !!me.dup || now - me.no > 2000);
    $('cvo').setAttribute('viewBox', '0 0 ' + w + ' ' + h); $('cvp').setAttribute('points', f ? f.q.map(function (p) { return Math.round(p[0] * w) + ',' + Math.round(p[1] * h); }).join(' ') : ''); $('cvp').setAttribute('stroke-width', Math.max(w, h) / 160);
    if (me.last) return hud(me.dup ? me.dup === 'q' ? 'さっきと おなじ 紙かな？ ちがう 紙なら まるいボタンを おしてね' : 'さっきと おなじ 紙だよ。ちがう 紙なら まるいボタンを おしてね' : SEL === 'new' && shot() === 1 ? '表紙が とれた！ つぎは 中のページだよ' : 'とれた！ つぎの ページを うつしてね'); hud(f ? 'そのまま 動かさないでね' : now - me.no > 2000 ? (SEL === 'new' && !shot() ? '表紙を うつして、下の まるいボタンを おしてね' : '下の まるいボタンで 撮れるよ') : ask1()); if (me.n >= 4) snap(me, true);
  }
  // 大人が続けて撮る時：1枚ずつ聞かずに切って、次のページへ。何も写っていない物だけ入れない
  async function tsudu(src, w, h, hint, st) { if (/shiro|kuro/.test(st)) { hud(st === 'kuro' ? '暗くて 見えないよ' : '字が 見えないよ。紙を ぜんぶ うつしてね'); return null; } var a = Yosumi.auto(src, w, h, hint), o = await ippen(src, w, h, a); if (/shiro|kuro/.test(o.q)) { URL.revokeObjectURL(o.u); return null; } return o; }
  function sharp(c) { var g = Scan.gray(c, c.width, c.height, 700), s = 0, w = g.w; for (var i = w + 1; i < g.g.length - w - 1; i += 2) { var d = 4 * g.g[i] - g.g[i - 1] - g.g[i + 1] - g.g[i - w] - g.g[i + w]; s += d * d; } return s; }
  async function snap(me, auto) {                       // 続けて3枚写し、いちばんぶれていない物を使う
    if (!me || CAM !== me || me.busy || room() <= 0) return; var v = $('cvv'), best = null, top = -1, mine = false; if (!me.eye.live || !v.videoWidth) return hud('カメラを つなぎなおしているよ。まってね'); me.busy = true; me.dup = false; $('cvs').classList.remove('osu'); hud('撮っているよ');
    try {
      for (var i = 0; i < 3; i++) { var c = document.createElement('canvas'), z; c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); z = sharp(c); if (z > top) { if (best) best.width = 0; best = c; top = z; } else c.width = 0; await new Promise(function (ok) { setTimeout(ok, 90); }); }
      if (CAM !== me) { best.width = 0; return; }   // 写している間に、カメラを閉じた
      if (!me.eye.live || Cam.black(best)) { best.width = 0; me.busy = false; me.n = -8; me.hush = Date.now() + 1600; return hud(me.eye.live ? '暗くて 見えないよ' : 'カメラを つなぎなおしているよ。まってね'); }   // 止まったカメラの真っ黒な絵は、写真にしない
      var bg = Scan.gray(best, best.width, best.height, 200), bf = Scan.live(bg); me.last = look(bg); me.lp = bf && paper(bg, bf.q); var bw = best.width, bh = best.height, q0 = Yosumi.guess(best, bw, bh, me.q), c0 = Yosumi.cut(best, bw, bh, q0, 1400), st = Scan.check(c0, c0.width, c0.height).st, fp = Scan.print(c0); c0.width = 0; if (/shiro|kuro/.test(st) && q0) { q0 = null; st = Yosumi.state(best, bw, bh); }   // 枠の中に何も無ければ、写真ぜんぶで見直す
      if (auto && /shiro|kuro/.test(st)) { best.width = 0; me.last = null; hud(st === 'kuro' ? '暗くて 見えないよ' : '字が 見えないよ。紙を ぜんぶ うつしてね'); me.busy = false; me.n = -8; return; }   // 自動の時は、何も写っていなければ見せずに待つ
      var al = auto && me.fp ? Scan.alike(me.fp, fp) : false; if (al !== false) { best.width = 0; me.dup = al ? true : 'q'; me.busy = false; me.n = 0; return; }   // 前に撮ったのと同じ紙。撮らずに、次のページを待つ。ほとんど同じ別の紙の時のために、丸いボタンでは、いつでも撮れる
      $('cvf').animate([{ opacity: 0.9 }, { opacity: 0 }], 350); hold(true); mine = true; var ph = await photo(best); if (CAM && CAM !== me) { ph.free(); hold(mine = false); me.busy = false; return; }   // 絵を作っている間に もどって、カメラを開き直した
      var o = null; try { o = ALL ? await tsudu(ph, bw, bh, me.q, st) : await shoot(ph, bw, bh, { q: q0, bad: st }); } finally { ph.free(); } if (o && (CAM === me || !CAM)) { await put(o); me.fp = fp; } else me.last = null; hold(mine = false); if (HYD) { HYD = 0; if (CAM) camOff(); else tray(); return; } hyx0(); if (CAM) count(); else tray();
    } catch (e) { console.error(e); me.last = null; if (mine) { hold(false); if (!CAM) tray(); } hud('もう一度 撮ってね'); } me.busy = false; me.n = 0; me.no = Date.now();
  }
  $('cvs').onclick = function () { snap(CAM); }; $('cvx').onclick = camOff; $('cvn').onclick = camOff; $('cvg').onclick = function () { if (CAM && CAM.busy) return; camOff(); if (ALL && Yomu.list().length && !nao().length) send(); };

  // ---- PDF：1ページなら そのまま、多ければ 小さい絵から選ぶ。12ページずつ見せる ----
  async function openPdf(f) {
    try {
      say('PDFを開いています…'); if (pdf) pdf.doc.destroy(); pdf = null; var doc = await Hon.open(f); say('');
      if (doc.numPages === 1 && !ALL) { await put(await sheet(doc, 1)); doc.destroy(); return true; }
      pdf = { doc: doc, at: 0, sel: [] }; if (ALL && doc.numPages > 10 && !Yomu.list().length) { satsu(f); return false; } await erabu();
    } catch (e) { console.error(e); say(''); fail(/password/i.test(e.name + e.message) ? 'パスワード付きのPDFは開けません。' : 'このPDFは開けませんでした。', 'pdf'); return true; }
  }
  async function erabu() {
    try {
      var doc = pdf.doc; if (ALL) for (var i = 1; i <= doc.numPages && pdf.sel.length < lim(); i++) pdf.sel.push(i);   // 届ける時は、はじめから全部えらんでおく
      show('s1', false); show('ty', false); $('pgl').textContent = ''; show('pg', true); await more(); $('pg').scrollIntoView();
    } catch (e) { console.error(e); fail('このPDFは開けませんでした。', 'pdf'); }
  }
  // PDFのURL：この画面からは ほかの所のPDFを直接読めないので、中継に取ってきてもらう
  $('ub').onclick = function () { show('up', true); $('uu').focus(); };
  $('uk').onclick = async function () {
    var u = $('uu').value.trim(), e = '', r; if (!u || busy) return; busy = true; $('uk').disabled = true; say('PDFを取りに行っています…');
    try { r = await call('toUrl', [u]); } catch (x) { console.error(x); e = String(x.message || x); } busy = false; $('uk').disabled = false; say('');
    if (gone) return; if (e) return fail(/URL_BIG/.test(e) ? 'このPDFは大きすぎます。PDFを端末に入れてから、選んでください。' : /URL_|使えない操作/.test(e) ? 'このURLからは、PDFを取れませんでした。PDFを端末に入れてから、選んでください。' : why(x0(e)), /URL_|使えない操作/.test(e) ? 'pdf' : $('uk').onclick);
    $('uu').value = ''; await files([new File([Uint8Array.from(atob(r.b), function (c) { return c.charCodeAt(0); })], 'a.pdf', { type: 'application/pdf' })]);
  };
  function x0(t) { return new Error(t); }
  var page = Hon.page; async function sheet(doc, n) { var o = await Hon.sheet(doc, n); o.u = URL.createObjectURL(o.b); return o; }
  function pgs() { $('pgt').textContent = '全' + pdf.doc.numPages + 'ページ。使うページを押してください（' + pdf.sel.length + 'ページ選択中、あと' + Math.max(0, room() - pdf.sel.length) + 'ページ選べます）。'; if (ALL) { var N = pdf.doc.numPages, c = lim(); $('pgt').textContent = '全' + N + 'ページ。' + (c < 1 ? '今日使える分を使い切りました。明日また使えます。' : '' + (c < N ? '今日入れられるのは、あと' + c + 'ページです（はじめの' + c + 'ページを選んであります）。' : '全部選んであります。') + '答えのページや、いらないページは、押して外してください。'); $('pgk').textContent = pdf.sel.length + 'ページを iPadへ届ける'; } else $('pgk').textContent = '選んだページを入れる'; $('pgk').disabled = !pdf.sel.length; show('pgm', !ALL && pdf.at < pdf.doc.numPages); }
  async function more() {
    var me = pdf, to = ALL ? me.doc.numPages : Math.min(me.doc.numPages, me.at + 12); $('pgm').disabled = true; pgs();
    for (; me.at < to && !me.stop;) {
      var n = ++me.at, u; try { u = URL.createObjectURL(await blob(await page(me.doc, n, 340))); } catch (e) { if (pdf !== me || me.stop) return; throw e; } if (pdf !== me) return URL.revokeObjectURL(u);
      (function (n) { var f = el('figure'), m = el('img'), d = el('div'), b = el('button', n + 'ページ'); m.src = u; m.alt = ''; b.setAttribute('aria-pressed', String(me.sel.indexOf(n) >= 0)); b.classList.toggle('on', me.sel.indexOf(n) >= 0); var nm = function () { if (ALL) b.textContent = me.sel.indexOf(n) >= 0 ? '✓ ' + n + 'ページ' : n + 'ページ（使わない）'; }; nm(); b.onclick = m.onclick = function () { var i = me.sel.indexOf(n); if (i >= 0) me.sel.splice(i, 1); else if (me.sel.length >= (ALL ? lim() : room())) return; else me.sel.push(n); b.classList.toggle('on', i < 0); b.setAttribute('aria-pressed', String(i < 0)); nm(); pgs(); }; d.append(b); f.append(m, d); $('pgl').append(f); })(n);
    } $('pgm').disabled = false; pgs();
  }
  $('pgm').onclick = more; function shut() { if (pdf) { pdf.doc.destroy(); pdf = null; } $('pgl').querySelectorAll('img').forEach(function (m) { URL.revokeObjectURL(m.src); }); $('pgl').textContent = ''; show('pg', false); }
  $('pgx').onclick = function () { shut(); fresh(true); }; $('pgk').onclick = async function () { $('pgk').disabled = true; var me = pdf, l = me.sel.sort(function (a, b) { return a - b; }), all = ALL; me.stop = 1; for (var i = 0; i < l.length; i++) try { if (all) $('pgt').textContent = 'PDFを開いています（' + l.length + 'ページのうち ' + (i + 1) + 'ページ目）'; (await put(await sheet(me.doc, l[i]), true)).pp = l[i]; } catch (e) { console.error(e); if (pdf !== me) return; if (Yomu.job()) LOST.push(l[i]); if (!all) break; } if (pdf !== me) return; shut(); if (Yomu.list().length) { if (all) { await Yomu.keep(); run(); } else tray(); } else fail('ページを読めませんでした。', 'pdf'); };

  // ---- 食べさせる・届ける ----
  var G3 = 0; async function send() {
    if (busy) return; if (!Yomu.list().length) return tray(); if (ALL) { await fresh(true); return Yomu.list().length > Math.min(10, lim()) ? satsu(null) : run(); } if (SK === 1 && window.Gakkou && Gakkou.first(KID.s) && !G3) { G3 = 1; var g = $('s2'); show('ty', false); g.dataset.k = ''; g.textContent = ''; g.append(Gakkou.annai(2, { base: '../', auto: loud(), ok: send })); g.hidden = false; return; } if (honmi()) { await honyomi(); var gq = grs(), T0 = Date.now(); if (gq.some(function (x) { return x.mada; })) { hold(true); $('tyh').textContent = '表紙を 見ているよ…'; try { while (Date.now() - T0 < 20000 && Yomu.job() && grs().some(function (x) { return x.mada; })) await Yomu.next(); await honyomi(); } finally { hold(false); } gq = grs(); } var q = gq.filter(function (x) { return !x.st; })[0]; if (q) return kiku(q); for (var gi = 0; gi < gq.length; gi++) if (gq[gi].ai && gq[gi].k === 'pri') await Yomu.hon(gq[gi].l, gq[gi].b.id); } busy = true; Yomu.job().oku = 1; await Yomu.keep(); wasure(); location.href = '../#yomu=1&w=' + WHO;   // 読み終わるのを待たない。続きは、あそぶページで読む
  }
  var TB = null, PET = { idle: '../../game/b_pet_phoenix_1_idle.webp', open: '../../game/b_pet_phoenix_1_attack.webp', mouth: [0.66, 0.69] };
  function pet(u) { if (TB) { TB.off(); TB = null; } if (u) TB = Taberu.put($('tb'), Object.assign({ img: u, still: matchMedia('(prefers-reduced-motion:reduce)').matches }, PET)); }
  // 学年で入れた宿題：全部読み終わるまで待って、家族のiPadへ届ける
  async function run() {
    if (busy) return; busy = true; await Yomu.kick(); say(''); ['s1', 'no', 'lg', 'ok', 'ty', 'ps', 'hb'].forEach(function (i) { show(i, false); }); show('pr', true); scrollTo(0, 0); var l = Yomu.list(), at = 0, tk, tick = function () { var n = Yomu.list().length, d = n - Yomu.left(), q = d / n * 100; at = Math.max(q, Math.min(q + 90 / n, at + 1.5 / n)); document.querySelector('#pr .bar i').style.width = Math.min(97, at) + '%'; $('prt').textContent = '紙を読んでいます（' + n + '枚のうち ' + d + '枚できました）' + (ALL ? '。途中で閉じても、もう一度この画面を開けば続きから読みます。' : ''); };
    pet(URLS[l[0].rid0] || await Yomu.img(l[0])); tick(); tk = setInterval(tick, 1000); while (Yomu.left()) await Yomu.next(); clearInterval(tk); busy = false; if (gone) return; pet(null); show('pr', false); show('lg', true); logs();
    var ok = Yomu.of('ok'), bad = Yomu.bad(); if (ok.length) return sent(); if (!bad.length) { l = Yomu.of('book'); await Yomu.end(); await fresh(true); return l.length ? say('「' + l[0].bk.t + '」の表紙をおぼえました。次は、中のページを撮ってください。') : undefined; } if (bad[0].st !== 'ng') return stop(bad[0].st); fail(bad[0].why, bad[0].dead ? null : bad[0].re ? function () { Yomu.again().then(run); } : 'cam'); if (!bad[0].re) await Yomu.end(); if (bad[0].dead) setup();
  }
  // 家族の端末へ。届かなければ、その場で送り直せる
  async function sent() {
    show('ok', false); say('iPadへ届けています…'); var R0 = null, ok = await Pack.sync().then(function (r) { R0 = r; return !!r; }, function (e) { console.error(e); return false; }); say(''); if (!ok) return fail('問題はできました。まだiPadへ届いていません。', sent);
    var l = Yomu.of('ok'), bad = Yomu.bad(), n = l.reduce(function (a, p) { return a + p.n; }, 0); two2($('okt'), (TO || KID.g + '年生') + 'の宿題を、', 'iPadへ届けました。'); $('oks').textContent = KID.y ? kinds(l) + '。' : '問題は' + n + '問です。iPadで「モンタマ」を開くと出てきます。'; $('oks').parentNode.querySelectorAll('.okm').forEach(function (e) { e.remove(); });
    var more = function (t) { var e = el('p', t); e.className = 's okm'; $('okb').before(e); }, w = function (p) { return p.st === 'had' ? 'もう入れてある紙' : p.st === 'low' ? 'かなりやさしい紙' : p.why.replace(/。.*/, ''); }; if (KID.y) more('iPadで戦うと、2回に1回、この紙と同じ種類の問題が出ます。字は使わず、絵と声で聞きます。1ページで3問です。');
    if (bad.length || LOST.length) more('入れなかった紙：' + (bad.some(function (p) { return p.pp; }) || LOST.length ? bad.map(function (p) { return (p.pp ? p.pp + 'ページ' : '写真') + '（' + w(p) + '）'; }).concat(LOST.map(function (n) { return n + 'ページ（開けませんでした）'; })).join('、') : bad.length + '枚（' + bad.map(w).filter(function (t, i, a) { return a.indexOf(t) === i; }).join('、') + '）')); nokori(R0.mada); show('s1', false); show('ty', false); show('ok', true); scrollTo(0, 0); await Yomu.end(); if (OY) todoke(OY.g, OY.n, OY.y); fresh(true);   // 前の続き（ほかの子の分）を届けた後は、いま選んだ子にもどす
  }
  // 1度に届けきれない時（pack.js の kime）：あと何ページかを出し、この画面を開いている間は、iPadが受け取ったかを見て続きを届ける。閉じても、親のリモコンを開いた時に続く（hon.html）
  var NOK = 0; function nokori(n) {
    clearInterval(NOK); var p = document.querySelector('.okn'); if (p) p.remove(); if (!n) return; p = el('p'); p.className = 's okm okn'; var iu = function (n) { p.textContent = ''; if (n) p.append(el('b', 'あと' + n + 'ページ'), el('span', 'は、この端末に しまってあります。iPadで「モンタマ」を開くと、受け取ったのを確かめて、続きを届けます。写真を撮り直す必要は ありません。')); else p.append(el('b', '残りも、全部 届けました。')); if (n) two2($('okt'), (TO || KID.g + '年生') + 'の宿題を、', 'iPadへ届けはじめました。'); }; iu(n); $('okb').before(p);
    NOK = setInterval(function () { if (!p.isConnected || gone) return clearInterval(NOK); if (document.hidden || busy) return; Pack.sync().then(function (r) { if (!r || !p.isConnected) return; iu(r.mada); if (!r.mada) clearInterval(NOK); }, function (e) { console.error(e); }); }, 30000);
  }
  // ---- 1冊を、少しずつ届ける（hon.js）---- f＝PDF（null＝続けて撮った写真）
  var HB = null; function satsu(f) {
    var N = f ? pdf.doc.numPages : Yomu.list().length, y = !!KID.y; ['s1', 'ty', 'no', 'ok', 'pg'].forEach(function (i) { show(i, false); }); HB = { f: f, N: N, n: 2, t: 0 }; $('hbt').textContent = '全' + N + 'ページ。順番に読んで、毎日少しずつ iPadに出します。'; show('hbr', f); $('hf').value = 1; $('hf').max = $('ht').max = $('ht').value = N; $('hbp').textContent = ''; $('hbx').textContent = f ? 'PDFを選び直す' : 'もどる'; show('hbn', !y);
    $('hba').textContent = f ? 'ページを選んで、今日まとめて届ける' : '今日、ぜんぶ届ける'; show('hba', f ? lim() > 0 : N <= lim()); hbn(); if (f) hbe(); show('hb', true); scrollTo(0, 0); if (!f) Hon.list().then(function (l) { var h = Hon.tuzuki(l, { g: KID.g, y: KID.y, nm: TO }); if (h && HB && !HB.f) { HB.n = h.n; HB.tu = 1; hbn(); } });
  }
  function hbk() { var a = Math.round(+$('hf').value), b = Math.round(+$('ht').value); return !HB.f ? [1, HB.N] : a >= 1 && b >= a && b <= HB.N ? [a, b] : null; }
  function hbn() {
    var r = hbk(), c = r ? r[1] - r[0] + 1 : 0; $('hbd').querySelectorAll('button').forEach(function (b) { var on = +b.dataset.n === HB.n; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); $('hbg').disabled = !r;
    $('hbs').textContent = !r ? 'ページの数を確かめてください（1〜' + HB.N + '）。' : (HB.tu ? '前に撮った本の続きに足します。' : '') + (KID.y ? 'iPadで戦うと、2回に1回、紙と同じ種類の絵と声の問題が、ページの順に出ます。1日の量は今のままです。' : c + 'ページは、1日' + HB.n + 'ページで' + Math.ceil(c / HB.n) + '日分です。');
  }
  // はじめと終わりのページの絵（番号が合っているかを見る）
  async function hbe() { var r = hbk(), me = HB, t = ++me.t, doc = pdf && pdf.doc, i, c, f, m; hbn(); if (!r || !doc) return; var o = document.createDocumentFragment(); try { for (i = 0; i < 2; i++) { c = await Hon.page(doc, r[i], 340); if (HB !== me || me.t !== t) return; f = el('figure'); m = el('img'); m.src = c.toDataURL('image/jpeg', 0.7); m.alt = ''; f.append(m, el('p', (i ? '終わり：' : 'はじめ：') + r[i] + 'ページ')); o.append(f); } } catch (e) { return console.error(e); } $('hbp').textContent = ''; $('hbp').append(o); }
  ['hf', 'ht'].forEach(function (i) { $(i).addEventListener('input', function () { if (HB) { hbn(); clearTimeout(HB.tm); HB.tm = setTimeout(hbe, 500); } }); });
  $('hbd').querySelectorAll('button').forEach(function (b) { b.onclick = function () { HB.n = +b.dataset.n; hbn(); }; });
  $('hba').onclick = async function () { var f = HB.f; HB = null; show('hb', false); if (!f) return run(); await erabu(); };
  function hbx() { var f = HB.f; HB = null; show('hb', false); if (!f) return tray(); shut(); fresh(true); } $('hbx').onclick = hbx;
  $('hbg').onclick = async function () {
    var o = HB, r = hbk(), l, h; if (!r || busy) return; busy = true; $('hbg').disabled = true; say(''); try {
      if (o.f) h = await Hon.add({ g: KID.g, y: KID.y, nm: TO, n: o.n, file: o.f, from: r[0], to: r[1] }); else { l = Yomu.list(); h = await Hon.add({ g: KID.g, y: KID.y, nm: TO, n: o.n, imgs: l.length, img: function (i) { return Pack.get('yomu:' + l[i].rid0); } }); await Yomu.start({ all: 1, g: KID.g }); await Yomu.end(); }
    } catch (e) { console.error(e); busy = false; $('hbg').disabled = false; return say(/やめました/.test(e.message) ? e.message : 'この端末に、本をしまえませんでした。空き容量を確かめて、もう一度押してください。'); }
    busy = false; HB = null; shut(); URLS = {}; ORG = {}; show('hb', false); show('pr', true); scrollTo(0, 0); var bar = document.querySelector('#pr .bar i'), s0 = h.ok, tx = function (a, d) { bar.style.width = (a ? Math.max(4, d / a * 100) : 100) + '%'; $('prt').textContent = '本をあずかりました。今日の分を、少しずつ読んでいます' + (a ? '（いま' + a + 'ページのうち' + d + 'ページ）' : '') + '。待たなくて大丈夫です。続きは、親のリモコンを開いた時に、自動で読みます。'; }; show('prb', OYA); pet('../../game/b_pet_phoenix_1_idle.webp'); tx(1, 0);
    var hs = h, st = await Hon.run(function (x, a, d) { if (x.id === h.id) hs = x; tx(a, d); }).catch(function (e) { console.error(e); return 'net'; }); if (gone || !KID || $('pr').hidden) return; pet(null); show('prb', false); show('pr', false); two2($('okt'), (TO || KID.g + '年生') + 'の本を、', hs.end ? '全部、届けました。' : hs.ok > s0 || !hs.why ? '届けはじめました。' : 'しまいました。'); $('oks').textContent = hs.end ? hs.ok + 'ページ入りました。' + (hs.y ? '' : 'iPadには、1日' + hs.n + 'ページずつ出ます。') : Hon.kotoba(hs);
    $('oks').parentNode.querySelectorAll('.okm').forEach(function (e) { e.remove(); }); var more = function (t) { var e = el('p', t); e.className = 's okm'; $('okb').before(e); }; if (!hs.end) more('続きは、このスマホで親のリモコンを開いている間に、自動で読みます。何も押さなくて大丈夫です。'); if (hs.skip.length) more('入れなかったページ：' + hs.skip.slice(0, 12).map(function (x) { return x[0] + 'ページ（' + x[1] + '）'; }).join('、') + (hs.skip.length > 12 ? ' ほか' + (hs.skip.length - 12) + 'ページ' : ''));
    show('ok', true); scrollTo(0, 0); fresh(true);
  };
  function kinds(l) { var T = { ten: '点つなぎ', musubi: '数の線むすび', meiro: 'めいろ', kazu: '数える', onaji: '仲間さがし', kotoba: 'ことば' }; return Object.keys(T).map(function (k) { var n = l.filter(function (p) { return p.kind === k; }).length; return n ? T[k] + n + 'ページ' : ''; }).filter(Boolean).join('、'); }   // 小さい子へ届けた紙の種類
  $('okb').onclick = function () { show('ok', false); show('s1', true); };
  function plain(e) { var c = e.cloneNode(true); c.querySelectorAll('rt').forEach(function (x) { x.remove(); }); return c.textContent; }
  // ---- 紙の判定で止まった画面 ----
  var NO = { had: 'この紙は、もう入れてあります。', low: 'この紙は、選んだ学年より かなりやさしい紙です。' };
  function stop(w) { fail(NO[w], 'cam', '別の紙を撮る'); show('ps', true); $('ld').open = false; }
  ['cam2', 'cam3'].forEach(function (k) { $(k).addEventListener('change', function () { show('ps', false); }, true); });
  $('nv').onclick = function () { setTimeout(function () { Yomi.say(plain($('nt'))); }, 0); };
  $('np').onclick = async function () { if (await Kagi.ask()) Yomu.again(true).then(run); };   // 大人の方の確認（暗証番号）

  // ---- 保護者の方へ：作り方と、これまでの記録 ----
  function mode() { $('md').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', +b.dataset.s === same); b.setAttribute('aria-pressed', String(+b.dataset.s === same)); }); }
  $('md').querySelectorAll('button').forEach(function (b) { b.onclick = function () { same = +b.dataset.s; mode(); Pack.put('set', { same: same }).catch(function () {}); }; });
  async function logs() {
    var L = await Pack.get('log').catch(function () {}) || []; $('ll').textContent = ''; if (!L.length) return $('ll').append(el('p', 'まだ記録はありません。'));
    L.forEach(function (x) {
      var d = el('div'), u = el('ul'); d.className = 'ln noruby'; d.append(el('b', x.d + '　' + x.t + '　' + x.n + '問' + (x.of && x.of !== x.n ? '（紙は' + x.of + '問）' : '')), el('p', [KID && x.w === WHO ? KID.n : '', x.gr ? '紙の学年：' + x.gr + '年' : '', x.pass ? '大人が通した' : '', x.skip ? '図を見る問題など、文だけの問題に置きかえた物：' + x.skip + '問' : '', '外した問題：' + x.cut.length + '問'].filter(Boolean).join('／'))); d.lastChild.className = 's';
      x.cut.forEach(function (c) { u.append(el('li', c.q[0] + '（答え ' + c.q[1] + '）… ' + c.w)); }); if (x.cut.length) d.append(u); $('ll').append(d);
    });
  }

  // 最後に撮った紙を、1つのPDFにする。開いた時に作っておく（押してから作ると、iPadが送る画面を断ることがある）
  var PDF = null; $('ld').addEventListener('toggle', async function () { if (!$('ld').open) return; var l = await Yomu.shots().catch(function () { return []; }); PDF = l.length ? new File([Scan.pdf(l)], 'shukudai.pdf', { type: 'application/pdf' }) : null; show('pdb', PDF); $('pdb').textContent = '最後に撮った紙をPDFで保存する（' + l.length + '枚）'; });
  $('pdb').onclick = function () { if (navigator.canShare && navigator.canShare({ files: [PDF] }) && matchMedia('(pointer:coarse)').matches) return void navigator.share({ files: [PDF] }).catch(function () {}); var a = el('a'), u = URL.createObjectURL(PDF); a.href = u; a.download = PDF.name; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); };

  // ---- つなぐ・大人の設定 ----
  function setup() { if (!H.full()) return; show('own', true); $('od').open = true; }
  async function fresh(quiet) {          // quiet＝作った直後。知らせと「もう一度」のボタンを消さない
    var c = await H.cred(); show('link', !c); show('s0', c && !KID); show('s1', c && KID && !busy && $('no').hidden && $('ok').hidden && $('ty').hidden && $('pg').hidden && $('hb').hidden && $('pr').hidden); if (c && !busy) shelf(); show('lg', c && !busy); show('own', !!H.full()); if (!c) return; logs();
    try { info = await H.call('toInfo', []); HAD = Yomu.list().filter(function (p) { return p.raw; }).length; $('ki').textContent = info.ready ? 'Claudeの鍵：入っています。今日はあと' + info.left + 'ページ使えます。' : 'Claudeの鍵：まだ入っていません。'; if (!info.ready && !quiet) { say(why('NOKEY')); setup(); } } catch (e) { $('ki').textContent = why(e); if (!quiet) say(why(e)); }
  }
  $('kb').onclick = async function () { var k = $('ke').value.trim(); if (!k) return; $('kb').disabled = true; $('ki').textContent = '確かめています…'; try { info = await H.call('toKey', [k]); $('ke').value = ''; $('ki').textContent = 'Claudeの鍵を入れました。使えます。'; say(''); } catch (e) { $('ki').textContent = why(e); } $('kb').disabled = false; };
  // つなぐQRコードとリンク。コピーと送るは、押した時にすぐ動かす（通信を待った後だと、スマホが断ることがある）
  function lib(f, has) { return has() ? Promise.resolve() : new Promise(function (o, x) { var c = document.createElement('script'); c.src = '../race/lib/' + f; c.onload = o; c.onerror = function () { c.remove(); x(new Error('network')); }; document.head.append(c); }); }
  function qr(cv, text) {
    var q = window.qrcode(0, 'L'), n, m = 4, u, x, i, j; q.addData(text, 'Byte'); q.make(); n = q.getModuleCount(); u = Math.ceil(900 / (n + m * 2)); cv.width = cv.height = (n + m * 2) * u;
    x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.width); x.fillStyle = '#000'; for (i = 0; i < n; i++) for (j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + m) * u, (i + m) * u, u, u);
  }
  $('sh').onclick = async function () {
    $('sh').disabled = true; show('she', false);
    try { var r = await H.call('bkInfo', []); $('sl').value = location.origin + location.pathname + '#c=' + encodeURIComponent(H.full().api) + '&k=' + r.key; show('sb', true); show('ss', !!navigator.share); $('sc').textContent = 'リンクをコピーする'; await lib('qrcode.js', function () { return window.qrcode; }); qr($('qr'), $('sl').value); $('qr').scrollIntoView({ block: 'center' }); }
    catch (e) { $('she').textContent = '出せませんでした（' + why(e) + '）'; show('she', true); } $('sh').disabled = false;
  };
  $('sc').onclick = function () { var ok = function () { $('sc').textContent = 'コピーしました'; }, ng = function () { $('sl').focus(); $('sl').select(); $('sc').textContent = '下の文字を長押しでコピー'; }; if (navigator.clipboard) navigator.clipboard.writeText($('sl').value).then(ok, ng); else ng(); };
  $('ss').onclick = function () { navigator.share({ title: '問題集の取り込み', url: $('sl').value }).catch(function () {}); };
  // QRコードの写真を読む。大きさを変えて何度か試す（画面を撮ると、しま模様が出て読めない大きさがある）
  async function readQr(f) {
    await lib('jsqr.js', function () { return window.jsQR; }); var u = URL.createObjectURL(f), im = new Image(), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), z = [1000, 1500, 700, 2000, 450], i, k, d, r;
    try { im.src = u; await im.decode(); for (i = 0; i < z.length; i++) { k = Math.min(1, z[i] / Math.max(im.naturalWidth, im.naturalHeight)); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); x.drawImage(im, 0, 0, c.width, c.height); d = x.getImageData(0, 0, c.width, c.height); r = window.jsQR(d.data, c.width, c.height); if (r && r.data) return r.data; } return ''; } finally { URL.revokeObjectURL(u); c.width = c.height = 0; }
  }
  $('qp').onchange = async function () {
    var f = $('qp').files[0], t; if (!f) return; $('qp').disabled = true; $('qpt').textContent = '読んでいます…';
    try { t = await readQr(f); if (!t) say('QRコードを読めませんでした。QRコードが画面いっぱいになるくらい近づけて、もう一度撮ってください。'); else if (await H.link(t)) { say('この端末がつながりました。'); fresh(true); } else say('ちがうQRコードです。取り込みのページの「つなぐQRコードを出す」で出したものを撮ってください。'); } catch (e) { console.error(e); say('写真を読めませんでした。もう一度撮ってください。'); }
    $('qp').value = ''; $('qp').disabled = false; $('qpt').textContent = 'QRコードを撮ってつなぐ';
  };
  var sure2 = 0; $('rs').onclick = async function () {
    if (!sure2) { sure2 = setTimeout(function () { sure2 = 0; $('rs').textContent = '渡したリンクを全部取り消す'; }, 8000); $('rs').textContent = 'もう一度押すと取り消します'; return; }
    clearTimeout(sure2); sure2 = 0; $('rs').disabled = true; try { await H.call('toReset', []); $('rs').textContent = '取り消しました'; $('sl').value = ''; $('qr').width = 0; show('sb', false); } catch (e) { $('rs').textContent = '取り消せませんでした（もう一度）'; } $('rs').disabled = false;
  };
  $('lkb').onclick = async function () { if (await H.link($('lk').value)) { say(''); fresh(); } else say('リンクの形が違います。全部の文字を貼ってください。'); };
  // もどる：ページを選んでいる時は1つ前へ。読み取り中は、1回だけ聞く
  var gone = false; $('bk').onclick = function (e) {
    if (HYB && !$('hyg').hidden) { e.preventDefault(); if (!busy) { var hb = HYB; HYB = null; hb(); } } else if (HB) { e.preventDefault(); if (!busy) hbx(); scrollTo(0, 0); } else if (pdf) { e.preventDefault(); shut(); if (Yomu.list().length) tray(); else fresh(true); scrollTo(0, 0); } else if (G3 && !busy) { e.preventDefault(); G3 = 0; $('s2').hidden = true; tray(); } else if (two() && SK !== null && !busy && !Yomu.list().length) { e.preventDefault(); if (GP) GP = 0; else if (SK === 0 && MK !== null && window.Matomete) MK = null; else SK = GP = null; if (SK === null) wasure(); else oboe(); show('s1', true); } else if (OYA && !busy) { if (Yomu.job() && !Yomu.job().hon) Yomu.end(); } else if (ALL && !busy) { e.preventDefault(); ALL = false; KID = null; Yomu.end(); ['no', 'ok', 's1', 'ty', 'ps', 'pr'].forEach(function (i) { show(i, false); }); show('wk', true); $('wg').textContent = ''; document.body.classList.remove('adl'); $('pgx').textContent = 'もどる'; fresh(true); } else if (busy) { e.preventDefault(); say('やめて、もどる？', [['つづける', function () {}], ['もどる', function () { gone = true; wasure(); location.href = $('bk').getAttribute('href'); }]]); scrollTo(0, 0); } else wasure();
  };
  window.addEventListener('beforeunload', function (e) { if (busy && ALL && !gone) e.preventDefault(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });   // 「もどる」で帰ってきた時は、新しく開き直す（あそぶページで進んだ続きと、食いちがわないように）
  // 学年を選んで入れる（大人のスマホ）。名前は使わない。できた問題は、学校の学年が同じ子のiPadに出る
  var ALL = false; [1, 2, 3, 4, 5, 6].forEach(function (g) { var b = el('button', g + '年生'); b.onclick = function () { todoke(g, ''); fresh(true); scrollTo(0, 0); }; $('gr').append(b); });
  function two2(e, a, b) { var t = el('span', b); t.style.display = 'inline-block'; e.textContent = a; e.append(t); }   // 言葉の途中で折れないように
  function todoke(g, n, y) { if (OY && OY.pj.length && !$('npo')) { var np = el('details'); np.id = 'npo'; np.className = 'noruby'; np.open = true; np.append(el('summary', '📖 撮ったページ')); OY.pj.forEach(function (x) { var d = el('p'); d.append(el('b', x.na), el('span', (x.t ? '撮った ' + Nanpe.miseru(x.t) : x.n + 'まい（番号なし）') + (x.owari ? '　終わった 全部' : x.d ? '　終わった ' + Nanpe.miseru(x.d) : ''))); if (x.tsugi) d.append(el('i', '次は ' + x.tsugi + 'ページ')); np.append(d); }); $('wg').after(np); } ALL = true; TO = n; KID = { s: {}, n: '', g: g, y: y ? 1 : 0 }; show('wk', false); two2($('wg'), (n || g + '年生') + 'の宿題を、', 'iPadへ届けます'); document.body.classList.add('adl'); $('pgx').textContent = 'PDFを選び直す'; $('mo').open = true; show('ch', false); try { FUTA = { 1: 1, 2: 2 }[localStorage.getItem('toru_futa')] || 0; } catch (e) {} futaB(); }
  // 親のリモコン（enkaku/pdf.js）で お子さんを選んで来た時。名前はアドレスに入れず、同じタブの中だけ（sessionStorage）で受け取る
  function oya() { if (location.hash !== '#oya') return null; try { var x = JSON.parse(sessionStorage.getItem('toru_oya')); return x && (x.y ? x.g === 1 : x.g >= 1 && x.g <= 6) && Date.now() - x.at < 864e5 ? { g: x.g, y: x.y ? 1 : 0, n: String(x.n || '').slice(0, 12), pj: (Array.isArray(x.pj) ? x.pj : []).filter(function (p) { return p && typeof p.t === 'string'; }).slice(0, 8) } : null; } catch (e) { return null; } }
  $('gb').onclick = function () { show('s0k', false); show('s0g', true); };
  (async function () {
    var kids = await GameSave.all().then(function (l) { return l.some(function (x) { return x.v.friend; }); }, function () { return true; }); show('s0k', kids); show('s0g', !kids);
    OY = oya(); if (OY) { WHO = ''; OYA = true; $('bk').href = '../../enkaku/'; todoke(OY.g, OY.n, OY.y); document.body.classList.add('oya'); $('in').prepend($('pdf').parentNode); $('camt').textContent = '続けて撮る'; [['pdf', '本1冊でも入ります'], ['pic', '何枚でもまとめて選べます']].forEach(function (x) { $(x[0]).parentNode.querySelector('span').append(el('small', x[1])); }); $('prb').onclick = function () { location.href = '../../enkaku/'; }; var RB = el('button', 'リモコンへもどる'); RB.style.cssText = 'width:100%;margin-top:10px'; RB.onclick = function () { location.href = '../../enkaku/'; }; $('ok').append(RB); }
    if (location.hash && !WHO && !OYA) { var h = location.hash; history.replaceState(null, '', location.pathname); await H.link(h); }
    if (WHO) try {
      GameSave.use(WHO); var s = await GameSave.load(), nm = (await Namae.load(['g1', 'g2', 'g3', 'g4', 'y5', 'y3']).catch(function () { return []; })).filter(function (x) { return x.id === WHO; })[0], G = nm && +(/^g(\d)$/.exec(nm.k) || [])[1] || 0;
      if (s && s.friend) { KID = { s: s, n: nm ? nm.n : s.hero.name, g: s.small ? 0 : G || s.pack && s.pack.g || 0 }; $('wn').textContent = KID.n; }
    } catch (e) { console.error(e); say('遊ぶ人の記録を読めませんでした。もう一度開いてください。'); }
    try { var o = await Pack.get('set'); if (o) same = +o.same || 0; } catch (e) {} mode();
    Yomu.yoso = function (o) { if (o.w === WHO && !ALL && !busy && !CAM && $('rv').hidden) location.reload(); return true; };   // タブが2つ開いていて、もう片方で撮った時：その写真を出し直す
    Yomu.kid = function () { return KID && KID.s; }; var J = await Yomu.load(); if (J && J.hon) { await Yomu.end(); J = null; } if (J && J.hold && Yomu.list().length) { todoke(J.g, J.nm || '', J.chi); for (var hp of Yomu.list()) { var hx = await Pack.get('yomu:' + hp.rid0); if (hx) await kao(hp, { b: new Blob([hx.b], { type: 'image/jpeg' }), u: '' }); else Yomu.drop(hp); } await fresh(true); return tray(); }   // 撮りためた写真が残っている
    if (J && J.all && J.g && (Yomu.left() || Yomu.of('ok').length)) { todoke(J.g, J.nm || '', J.chi); fresh(true); return run(); }   // 届ける途中で閉じた時：残りを読んで、届ける
    var im = KID && !ALL ? ima() : null; if (J && !(KID && J.w === WHO && (Yomu.left() || Yomu.of('ng').length || !J.oku && Yomu.list().length || Yomu.of('ok').some(function (p) { return !p.own; }) || im && im.j === J.id && Yomu.list().length))) await Yomu.end();   // 撮りかけの続き（表紙だけの時も）。まだ「これで ぜんぶ」を押していない束（oku が無い）は、「もどる」で出た後も残す（本人 2026-12-31「戻ると撮影中の内容がなくなる」）。終わった物は閉じる
    var la = Yomu.list().pop(), ls = la && la.sel || ''; if (/^new/.test(ls)) { SEL = 'new'; NG = ls.slice(3); } else SEL = ls; if (la) { SK = la.sk ? 1 : 0; MK = la.mk ? 1 : 0; }   // 撮っている途中で開き直しても、選んでいた本のまま
    if (KID && im && (la ? im.j === Yomu.job().id : !im.j)) { SK = im.sk; MK = im.mk; GP = la ? null : im.gp; SEL = im.sel || ''; NG = im.ng || ''; BAN = im.n || ''; HYG = la && im.hy || null; } if (KID && (SK !== null || five())) fuda();
    var ka = KID && im && await Pack.get(KARI).catch(function () {}), kaj = Yomu.job(); if (ka && !(!(kaj && kaj.p.some(function (x) { return x.kt && x.kt === ka.kt; })) && ka.w === WHO && ka.j === ban() && !!BAN && ka.n === BAN && Date.now() - ka.at < AIDA)) { await Pack.del(KARI).catch(function () {}); ka = null; } if (ka) { try { await tsuzuki(ka); } catch (e) { console.error(e); hold(false); } } else hyx();   // 角を合わせている途中だった写真。無ければ、表紙を足す途中だった事も終わりにする
    if (honmi()) await honyomi(); if (KID && Yomu.list().length) tray(); fresh();
  })();
})();
