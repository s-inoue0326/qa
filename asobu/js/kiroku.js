// 1問ごとの記録（A4のふりかえり用）。IndexedDB の kids_kiroku だけを使い、ゲームの記録（kids_save）には触れない。
// 鍵は「子どもの記録の番号|日付|時こく」。書けなくても遊びは止めない（ふりかえりに出ないだけ）。
// 問題 { t, b: 教科（'ma'＝算数、kk・ri…）, st: 段, k, q, a, c, see, w: [まちがえて選んだ答え], h: 見たヒント, r: もう一度の問題か, ok: 1＝正解まで行った }
//   y: 前に 答えの札を伏せていた時（〜12-29）の、伏せていた秒（s の中に入っている。読まずに押したかは s − y で見る）。今は付かない
//   wk: 「わかった！」を押すまでの秒（s の中に入っている。引かない。無い＝はじめから札が出ていた）
//   os: 1＝「教えた」の印（oshi.js。漢字・ひらがな・小さい子の問題にも付く）。正解率・苦手・伸びには入れず、sum の os に分けて返す
//   au: 1＝その印は、「教わりながら」の単元なので自動で付いた（親が押した印には付かない）。tk: 1＝筆算の矢印などの「たすけ」を出した
//   ho: 1＝5分以上 さわらない間があった（放置。clock.js の T.ho）。s・tt は測ったまま残すので、時間の集計では外す
//   s: はじめて答えるまでの秒, tt: 合うまでの秒の合計, e: 1＝むずかしくて「やさしくする」を押した（答えていない）, ts: 1＝「始める所を調べる」の問題。e だけの物と ts は、ふりかえりにも弱点の分析の正解率にも入れない
//   pt・m: 宿題の紙（b＝'pk'）の題名と、その問題のねらい。bk・pg: どの本の何ページか（分かる紙だけ。形は pack.js）。sim: 1＝紙に無い類題（壁に貼る紙 kabe.js に入れない）
// 漢字 { t, b: 'kj', k, pre, yomi, post, g, pk: お手本を見た, fs: はじめて, ms: 1回目は外れて、なぞって直した, f: くずれた所, od: 1＝書き順が合っていた・0＝ちがった・無し＝見分けに自信が無い, jr: 書き順を見せた後、1＝合った順で書けた・0＝書かなかったか合わなかった, ink・ink2: 1回目・なぞりの線（Kanji.unpack で戻る） }／ひらがな { t, b: 'kn', w: 単語, pic, l: [{ k, g, od, jr, pk, fs }] }
// 小さい子の問題 { t, b: 'sm', st: 種類（kazu・onaji・kotoba・ten・musubi・meiro）, x: 問題の中身（紙に描き直せる形）, ok: 1＝手助けなしでできた, lv: 段, sc: かかった秒, sk: 1＝「べつの もんだい」で飛ばした }。算数の段の数え方や弱点の分析には入れない
// on: 1・fg: 絵（SVG）＝絵が無いと解けない問題（時計・形など）。子どもの印刷（insatsu.js）だけに出す
(function (root) {
  'use strict';
  var TS = typeof module !== 'undefined' && module.exports ? require('./tsurai.js') : root.Tsurai;
  var DB = 'kids_kiroku', ST = 'log', KEEP = 400, dbp = null, last = 0;
  function open() {
    return dbp = dbp || new Promise(function (ok, ng) {
      var q = indexedDB.open(DB, 1); q.onupgradeneeded = function () { q.result.createObjectStore(ST); };
      q.onsuccess = function () { var d = q.result; d.onversionchange = function () { d.close(); dbp = null; }; d.onclose = function () { dbp = null; }; ok(d); };
      q.onerror = function () { dbp = null; ng(q.error); };
    });
  }
  function tx(mode, f) { return open().then(function (db) { return new Promise(function (ok, ng) { var t = db.transaction(ST, mode), r = f(t.objectStore(ST)); t.oncomplete = function () { ok(r && r.result); }; t.onerror = t.onabort = function () { ng(t.error); }; }); }); }
  function span(a) { return IDBKeyRange.bound(a + '|', a + '|\uffff'); }
  // 同じ問題をもう一度書く時（2回目の答えなど）は、付いている印（os・au）を引きつぐ。印を変えるのは mark・marks だけ
  function put(e) { var key = e.id, v = JSON.parse(JSON.stringify(e)); delete v.id; return tx('readwrite', function (s) { var q = s.get(key); q.onsuccess = function () { var o = q.result; if (o && o.os) v.os = 1; if (o && o.au) v.au = 1; if (o && o.nao) naoOn(v); s.put(v, key); }; }).catch(function (x) { console.error(x); }); }
  function stamp(kid, day, e) { e.t = last = Math.max(Date.now(), last + 1); Object.defineProperty(e, 'id', { value: kid + '|' + day + '|' + e.t, enumerable: true, configurable: true }); return e; }

  function keep(e) { put(e); return e; }
  // 「合っていた」（親が後で見返して直した印。nao: 1）。元の答えと結果は w0・ok0 に残し、いつでも戻せる
  function naoOn(v) { if (v.nao) return; v.nao = 1; v.w0 = v.w; v.ok0 = v.ok; v.w = []; v.ok = 1; }
  function naoOff(v) { if (!v.nao) return; v.w = v.w0 || []; v.ok = v.ok0; delete v.nao; delete v.w0; delete v.ok0; }

  var K = {
    // 記録の番号。元の計算の一部だけの小さい問題（pack.js の part、bu）は、元の問題とも、ほかの小さい問題とも分ける
    kof: function (x) { return x.bu ? x.k + ':b:' + x.q : x.k; },
    // 問題に1回答えるたびに呼ぶ。e＝前の返事（同じ問題の2回目から）。miss＝まちがえて選んだ答え（合ったら null）
    ans: function (e, kid, day, o, miss) {
      if (!e) { var x = o.x; e = stamp(kid, day, { b: o.b || 'ma', st: o.st, k: K.kof(x), q: x.q, a: x.a, c: x.c, see: x.see, w: [], ok: 0 }); if (x.bu) e.bu = 1; if (o.pt) e.pt = o.pt; if (o.m) e.m = o.m; if (o.bk) e.bk = o.bk; if (o.pg) e.pg = o.pg; if (o.r) e.r = 1; if (x.like) e.sim = 1; if (o.ts) e.ts = 1; if (x.only) { e.on = 1; e.fg = x.fig; } if (o.sec) e.s = Math.round(o.sec * 10) / 10; if (o.wk) e.wk = Math.round(o.wk * 10) / 10; }
      if (o.ho) e.ho = 1; if (o.tk) e.tk = 1; if (o.h) e.h = o.h; if (o.tn) (e.tn = e.tn || []).push(miss); else if (o.z) (e.z = e.z || []).push(miss); else if (o.e) e.e = 1; else if (miss != null) e.w.push(miss); else { e.ok = 1; if (o.sec) e.tt = Math.round(o.sec * 10) / 10; } put(e); return e;
    },
    kanji: function (kid, day, x, r, first) { return keep(stamp(kid, day, { b: 'kj', k: x.k, pre: x.pre, yomi: x.yomi, post: x.post, g: r.g, pk: r.peek ? 1 : 0, fs: first ? 1 : 0, ms: r.miss ? 1 : undefined, f: r.f ? r.f.t : undefined, ink: r.ink, ink2: r.ink2, od: r.order == null ? undefined : r.order ? 1 : 0, jr: r.jl ? r.jr ? 1 : 0 : undefined })); },
    small: function (kid, day, kind, x, ok, m) { try { var v = JSON.parse(JSON.stringify(x)); delete v.D; delete v.walk; return keep(stamp(kid, day, Object.assign({ b: 'sm', st: kind, x: v, ok: ok ? 1 : 0 }, m))); } catch (e) { console.error(e); } },
    kana: function (kid, day, w, r) { return keep(stamp(kid, day, { b: 'kn', w: w.word, pic: w.pic, l: r.list.map(function (a) { return { k: a.k, g: a.g, od: a.order == null ? undefined : a.order ? 1 : 0, jr: a.jl ? a.jr ? 1 : 0 : undefined, pk: a.peek ? 1 : 0, fs: a.first ? 1 : 0, ms: a.miss ? 1 : undefined, f: a.f ? a.f.t : undefined, ink: a.ink, ink2: a.ink2 }; }) })); },
    // 合間の「きれいに かこう」（kirei/）。e＝前の返事（同じ言葉の続き。1字ごとに書き足す）。お手本を見ながら書くので、kz: 1 の物は「一人でできた」（seicho.js・bunseki.js）に数えない。ひらがなの単語と同じ形に、点 p（1〜3回目）・1回目の結果 kg（kirei・jun・ato・yomenai）・また出す印 as を足す。g は「読めたか」（読めれば good か rough）
    kireiV: 2,
    kirei: function (kid, day, w, list, e) { var PK = root.Kanji.pack; e = e || stamp(kid, day, { b: 'kn', kz: 1, w: w.w, pic: w.e }); e.l = list.map(function (v) { var z = v.t[0]; return { k: v.k, g: z.g === 'yomenai' ? 'miss' : z.p >= 70 ? 'good' : 'rough', kg: z.g, p: v.t.map(function (x) { return x.p; }), od: z.g === 'jun' ? 0 : z.g === 'kirei' ? 1 : undefined, pk: 0, fs: 0, ms: z.g === 'yomenai' ? 1 : undefined, f: z.f ? z.f.t : undefined, as: v.asu || undefined, ink: PK(z.ink), ink2: v.t[1] && PK(v.t[1].ink), ink3: v.t[2] && PK(v.t[2].ink) }; }); return keep(e); },
    // 「教えた」の印（oshi.js）を、残した記録に付ける・外す。key＝記録の鍵（返した物の id）
    mark: function (key, on, au) { return tx('readwrite', function (s) { var q = s.get(key); q.onsuccess = function () { var v = q.result; if (!v) return; if (on) v.os = 1; else delete v.os; if (on && au) v.au = 1; else delete v.au; s.put(v, key); }; }).catch(function (x) { console.error(x); }); },
    // まちがいになった問題を「合っていた」にする・元に戻す。t＝その記録の時こく。直した記録を返す（鍵 id 付き。無い・直せない時は null）
    nao: function (kid, t, on) {
      return tx('readwrite', function (s) { var o = { result: null }, q = s.openCursor(span(kid)); q.onsuccess = function () { var c = q.result; if (!c) return; if (String(c.key).split('|')[2] !== String(t)) return c.continue(); var v = c.value; if (!Array.isArray(v.w) || !v.nao && !v.w.length) return; if (on) naoOn(v); else naoOff(v); c.update(v); o.result = Object.assign({ id: c.key }, v); }; return o; });
    },
    // まとめて付ける・外す（後から届いた分。fukugen.js）。人の印なので、自動の印（au）は消す。途中で止まったら、1つも変えない
    marks: function (keys, on) { return tx('readwrite', function (s) { keys.forEach(function (key) { var q = s.get(key); q.onsuccess = function () { var v = q.result; if (!v) return; if (on) v.os = 1; else delete v.os; delete v.au; s.put(v, key); }; }); }); },
    // 「教わりながら」の単元（u＝s.osu）ごとに：n＝印の付いた数、run＝今までで いちばん新しい所から続けて、ヒント・たすけ・まちがい無しで合った数（親が押した印の問題と、まちがえて もどった問題の続きで切れる）、may＝OK 問以上・DAY 日以上 続いた（1人でできたかも）、day＝そうなった日
    // 横で教えたかは端末からは分からないので、may でも印は自動で外さない。kata＝計算の種類（fuku.js）
    teach: function (days, u, kata) {
      var OK = 5, DAY = 2; return Object.keys(u || {}).map(function (k) {
        var n = 0, run = [], day = '', open = {}; Object.keys(days).sort().forEach(function (d) { days[d].slice().sort(function (a, b) { return a.t - b.t; }).forEach(function (e) {
          if ((e.z || e.tn) && !e.ok && !(e.w || []).length) return; if (e.ts || e.e || e.sk || e.bu || !(e.b + ':' + e.st === k || e.q && kata(e.q) === k)) return; if (e.os) n++; var id = [e.b, e.st, e.k, e.q].join('|'), back = open[id]; if (e.ok) delete open[id]; else open[id] = 1;
          if (e.ok && !back && !(e.w || []).length && !e.h && !e.tk && (e.au || !e.os)) run.push(d); else { run = []; day = ''; } if (!day && run.length >= OK && run.filter(function (x, i) { return run.indexOf(x) === i; }).length >= DAY) day = d;
        }); }); return { k: k, n: n, run: run.length, may: !!day, day: day };
      });
    },
    day: function (kid, day) { return tx('readonly', function (s) { return s.getAll(span(kid + '|' + day)); }).then(function (l) { return l.sort(function (a, b) { return a.t - b.t; }); }); },
    days: function (kid) { return tx('readonly', function (s) { return s.getAllKeys(span(kid)); }).then(function (l) { var o = {}; l.forEach(function (k) { o[k.split('|')[1]] = 1; }); return Object.keys(o).sort().reverse(); }); },
    // その日からあとの全部を、日ごとに分けて返す { 日: [...] }（弱点の分析用）
    since: function (kid, day) { var r = IDBKeyRange.bound(kid + '|' + day, kid + '|\uffff'); return tx('readonly', function (s) { return s.getAllKeys(r); }).then(function (ks) { return tx('readonly', function (s) { return s.getAll(r); }).then(function (l) { var o = {}; ks.forEach(function (k, i) { var d = k.split('|')[1]; if (l[i]) (o[d] = o[d] || []).push(l[i]); }); return o; }); }); },
    clear: function (kid) { return tx('readwrite', function (s) { return s.delete(span(kid)); }).catch(function (x) { console.error(x); }); },
    // 古い日を消す（1人 KEEP 日分を残す）
    // 2027-01-01 の朝、ヒントが1つの位だけで終わり、数えたその数（「74人」の 4）を答えに入れて「ちがう」になった6回。確かめた記録だけ（時こく: 入れた数）を、「まちがい」（w の2つ目）から「とちゅうの数」（tn）へ移す。似た形の ほかの記録は、本当のまちがいかもしれないので動かさない
    ASA: { 1798758632766: ['t261227574535:3', 4], 1798759001133: ['t26122883dee1:7', 2], 1798759191793: ['t26122796fb93:6', 8], 1798759313274: ['t261227574535:5', 5], 1798759399516: ['t26122796fb93:4', 5], 1798759753310: ['t26122883dee1:7', 2] },   // 時こく: [問題の番号, 入れた数]。3つとも合う時だけ。親が「合っていた」に直した記録は、控え（w0）の方を直す
    asa: function (e) { var n = e && K.ASA[e.t], f = e && e.nao ? 'w0' : 'w', w = e && e[f]; if (!n || e.k !== n[0] || !Array.isArray(w) || w.length !== 2 || String(w[1]).replace(/《[^》]*》/g, '').match(/\d+/g) + '' !== n[1] + '') return false; e.tn = (e.tn || []).concat(w.pop()); return true; },
    // 端末にいる子ども全員の記録から探す（起動の時に別の子を選んでいても直る）。2回目からは何も変えない
    naosuAsa: function () { return tx('readwrite', function (s) { var q = s.getAllKeys(); q.onsuccess = function () { q.result.forEach(function (key) { var v = String(key).split('|'); if (v[1] !== '2027-01-01' || !K.ASA[v[2]]) return; var g = s.get(key); g.onsuccess = function () { if (K.asa(g.result)) s.put(g.result, key); }; }); }; }).catch(function (x) { console.error(x); }); },
    trim: function (kid) { return K.days(kid).then(function (l) { return Promise.all(l.slice(KEEP).map(function (d) { return tx('readwrite', function (s) { return s.delete(span(kid + '|' + d)); }); })); }).catch(function (x) { console.error(x); }); },

    // 1日分をまとめる（画面に触らない）。name(b, st)＝段の名前
    // mark：o＝1回目に自分で正解、d＝ヒントや直しのあとで正解、x＝正解まで行っていない
    // all＝絵が無いと解けない問題も入れる
    sum: function (list, name, all) {
      var qs = [], sm = [], open = {}, units = [], U = {}, kj = [], J = {}, kn = [], H = {}, os = [];
      list.forEach(function (e) {
        // でたらめに入れた数字（e.z。印が無い頃の記録は中身で見分ける）は、まちがいに数えない（tsurai.js）
        if (Array.isArray(e.w) && e.w.length && TS) { var w0 = TS.clean(e); if (w0.length < e.w.length) e = Object.assign({}, e, { w: w0, z: e.z || [1] }); } if ((e.z || e.tn) && !e.ok && !(e.w || []).length) return;
        if (e.bu && !all) return;   // 小さく分けた問題は、「自分で正解」「1人でできた」にも、まちがいにも数えない（本人 2026-12-30）
        if (e.os && !e.sk) { var k0 = [e.b, e.st, e.k].join('|'), p0 = open[k0]; if (p0) { qs.splice(qs.indexOf(p0), 1); delete open[k0]; } return void os.push(e); }   // もどる前の まちがいも、教えた1問の中に入れる（次に1人で解いた分に、まざらないように）
        if (e.b === 'sm') return e.sk ? undefined : void sm.push({ st: e.st, x: e.x, ok: e.ok }); if (e.on && !all) return;
        if (e.ts || e.e && !e.ok && !(e.w && e.w.length)) return;
        if (e.b === 'kj') { var j = J[e.k]; if (!j) kj.push(j = J[e.k] = { k: e.k, pre: e.pre, yomi: e.yomi, post: e.post, n: 0, ok: 0, first: 1 }); j.n++; if (!e.fs) j.first = 0; j.end = e.g !== 'miss' && !e.pk; if (j.end && !e.fs) j.ok++; return; }
        if (e.b === 'kn') { kn.push({ w: e.w, pic: e.pic, l: e.l }); e.l.forEach(function (a) { H[a.k] = { good: a.g !== 'miss' && a.od !== 0, k: a.k }; }); return; }
        // とちゅうでやめた問題・レースの「もう一度」は、同じ日のうちに出直した物と1つにする
        var key = [e.b, e.st, e.k].join('|'), p = open[key]; if (p) { p.w = p.w.concat(e.w); p.h = Math.max(p.h || 0, e.h || 0); p.ok = e.ok; if (p.ok) delete open[key]; return; }
        p = { b: e.b, st: e.st, k: e.k, q: e.q, a: e.a, c: e.c, see: e.see, w: e.w.slice(), h: e.h || 0, r: e.r, ok: e.ok, s: e.s }; if (e.ho) p.ho = 1; if (e.fg) p.fg = e.fg; qs.push(p); if (!p.ok) open[key] = p;
      });
      qs.forEach(function (q, i) { q.no = i + 1; q.mark = !q.ok ? 'x' : q.w.length || q.h ? 'd' : 'o'; q.unit = name(q.b, q.st); var u = U[q.unit]; if (!u) units.push(u = U[q.unit] = { b: q.b, name: q.unit, m: [], o: 0 }); u.m.push(q.mark); if (q.mark === 'o') u.o++; });
      var bs = units.map(function (u) { return u.b; }); units = units.map(function (u, i) { return [bs.indexOf(u.b), i, u]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });   // 教科ごとに並べる
      var n = function (m) { return qs.filter(function (q) { return q.mark === m; }).length; }, seen = {}, rate = function (u) { return u.o / u.m.length; };
      return { os: os, qs: qs, n: qs.length, o: n('o'), d: n('d'), x: n('x'), units: units, kj: kj, kn: kn, sm: sm,
        best: units.filter(function (u) { return u.m.length >= 3 && rate(u) >= 0.8; }).sort(function (a, b) { return b.o - a.o; })[0] || null,
        weak: units.filter(function (u) { return u.m.length - u.o >= 2; }).sort(function (a, b) { return b.m.length - b.o - (a.m.length - a.o) || rate(a) - rate(b); })[0] || null,
        grew: qs.filter(function (q) { return q.r && q.mark === 'o'; }).length,
        look: qs.filter(function (q) { var k = q.b + q.st + '|' + q.k; if (q.mark === 'o' || seen[k]) return false; return seen[k] = 1; }),
        write: kj.filter(function (j) { return !j.end; }).map(function (j) { return { k: j.k, yomi: j.yomi }; }).concat(Object.keys(H).filter(function (k) { return !H[k].good; }).map(function (k) { return { k: k, yomi: '' }; })) };
    }
  };
  if (typeof module !== 'undefined') module.exports = K; else root.Kiroku = K;
})(this);
