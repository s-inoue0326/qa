// 紙でまとめて解いてから遊ぶ（本人 2026-12-30「見本の形で作る」）：先に紙をぜんぶ解く → 撮る → 丸つけ → まちがいを直す → できた数だけ遊べる
//   読む所＝中継の toMake（mk:1）。返事の mk は q と同じ並びで [書いた答え k, 正しい答え c, はっきり読めたか 1/0, 次に近い読み方 alt, 場所 b=[左,上,幅,高さ]（0〜1）か null]
//   くらべるのは この端末（list）。撮った写真は端末の中だけで使い、上に丸を重ねて見せる。流れは ui.js の matomeru()
//   一覧 p.mt の1つ＝{ q 問い, i まとまりの中の番号, k, c, alt, b, st, f }　st：1 合っている・0 もう1かい・-1 書いていない・2 字がはっきり読めない（本人に聞く。×にしない）　f＝直した（1 ひとりで・0.5 ヒントで）
//   時間 s.mt＝{ left 残りの秒, g: {まとまりの番号: 渡した秒} }。1問 SEC 秒、紙1枚 CAP 秒まで。同じ紙を撮り直しても、ふえた分だけ渡す
(function (root) {
  'use strict';
  var M = { SEC: 90, CAP: 1200 };
  function n(t) { return String(t == null ? '' : t).normalize('NFKC').replace(/《[^》]*》/g, '').replace(/(\d),(?=\d{3})/g, '$1').replace(/\s/g, ''); }
  function amari(t) { return n(t).replace(/(?:あまり|余り|…+|\.{3,})/g, '|').replace(/^\|+|\|+$/g, function (m, at) { return at ? m : ''; }); }
  M.key = function (q) { return n(q).replace(/[−–‐ー]/g, '-').replace(/[はを]?[?。、]|=[□?]*$/g, '').replace(/は$/, ''); };
  // 書いた答えと正しい答えが同じか。言いかえを認めるのは「数（と、数のすぐ後ろの単位）」だけの答え。字・漢字・記号の入る答えは、書いた形がそのまま同じ時だけ
  //   同じにする物：3時05分 と 3時5分・3:05・3じ5ふん／1.50 と 1.5／12個 と 12こ／2/4 と 1/2（日付を聞く問いでは しない）。数が1つだけの答えは、単位が書いてなくてもよい（12こ と 12）
  //   しない物：ほん と 本（漢字を書く問題）、3倍 と 3杯、2-3 と 23、1m2cm と 12
  // 単位の表：1行＝同じ物の書き方。この表にある単位だけ、書き方のちがいを認め、書いてなくてもよい（12 と 12こ）。表に無い物（3時半・3千 など）は、同じ字の時だけ
  var TANI = /個 箇 コ ケ ヶ こ;つ;枚 まい;匹 ひき びき ぴき;本 ほん ぼん ぽん;台 だい;円 えん;人 にん;回 かい;冊 さつ;羽 わ ば ぱ;頭 とう;杯 はい ばい ぱい;倍 ばい;番 ばん;年 ねん;組 くみ;問 もん;点 てん;才 歳 さい;皿 さら;箱 はこ;袋 ふくろ;列 れつ;段 だん;ページ;時 じ;分 ふん ぷん;秒 びょう;時間 じかん;分間 ふんかん ぷんかん;月 がつ;日 にち;度 ど;mm ミリメートル;cm センチメートル センチ;m メートル;km キロメートル;g グラム;kg キログラム;mL ml ミリリットル;dL dl デシリットル;L l リットル/.source.split(';').map(function (r) { return r.split(' '); });
  function tani(u, v) { return u === v || TANI.some(function (r) { return r.indexOf(u) >= 0 && r.indexOf(v) >= 0; }); }
  function nashi(u, v) { var w = u || v; return !(u && v) && TANI.some(function (r) { return r.indexOf(w) >= 0; }); }   // 片方に単位が無い
  function kata(t) { return amari(String(t == null ? '' : t).normalize('NFKC').replace(/[−–‐]/g, '-').replace(/^\s*(?:答え|こたえ|=)\s*[:：]?/, '')).replace(/(\d)[、,](?=\d)/g, '$1|').replace(/^(\d+):(\d\d)$/, '$1時$2分'); }
  function kazu(v) { return v.split('/').map(Number); }
  // 1つの答えを [数, 単位, 数, 単位 …] に分ける。数で始まらない物・単位の所に記号がある物は null
  function wake(t) { var F = /(\d+(?:\.\d+)?(?:\/\d+)?)([^\d.|+\-×÷=:\/~<>*]*)/g, l = [], m, at = 0; while ((m = F.exec(t))) { if (m.index !== at) return null; at = F.lastIndex; l.push([kazu(m[1]), m[2]]); } return l.length && at === t.length ? l : null; }
  M.same = function (a, b, q) {
    a = kata(a); b = kata(b); if (!a || !b) return false; if (a === b) return true; var x = a.split('|'), y = b.split('|'), hi = !!(q && root.Quiz && Quiz.hizuke && Quiz.hizuke(q));
    return x.length === y.length && x.every(function (t, i) {
      if (t === y[i]) return true; var p = wake(t), r = wake(y[i]); if (!p || !r || p.length !== r.length) return false;
      return p.every(function (u, k) {
        var v = r[k], m = u[0], n = v[0]; if (!tani(u[1], v[1]) && !(p.length === 1 && nashi(u[1], v[1]))) return false; if (m.length !== n.length) return false;
        return m.length === 1 ? m[0] === n[0] : m[0] === n[0] && m[1] === n[1] || !hi && m[1] > 0 && n[1] > 0 && m[0] * n[1] === n[0] * m[1];
      });
    });
  };
  function kara(k) { return !amari(k).replace(/\|/g, ''); }
  // raw＝中継の返事、P＝できたまとまり { q: [[問い, 答え, …]] }、org＝まとまりに入れた時の問い（替える前。無ければ P.q の問い）。書いた答えが1つも無ければ null（まだ解いていない紙＝今までの流れ）
  M.list = function (raw, P, org, calc) {
    var mk = raw && raw.mk, Q = raw && raw.q || [], at = {}, l = []; if (!Array.isArray(mk) || !P) return null;
    P.q.forEach(function (x, i) { var q = org ? org[i] : x && x[0]; if (x && q != null && at[M.key(q)] == null) at[M.key(q)] = i; });
    Q.forEach(function (x, j) {
      var m = mk[j], i = Array.isArray(x) ? at[M.key(x[0])] : null, y, c; if (!Array.isArray(m) || i == null) return; y = P.q[i];   // 答えを確かめられなかった問題（まとまりに無い物）は、丸も青い丸も付けない
      c = calc && calc(y) === true || !m[1] || amari(m[1]).split('|').length < 2 ? y[1] : m[1];   // 正しい答え：2回目に解いて確かめた物。答える所がいくつもある問題だけ、読んだAIの答え
      var o = { q: x[0], i: i, k: String(m[0] || ''), c: String(c), b: M.box(m[4]) }; if (m[3] && !kara(m[3])) o.alt = String(m[3]);
      o.st = kara(o.k) ? (o.alt ? 2 : -1) : !m[2] ? 2 : M.same(o.k, o.c, o.q) ? 1 : 0; l.push(o);   // はっきり読めない字は、1番目の読み方が正しい答えでも、本人に聞く（2）
    });
    return l.length && l.some(function (o) { return o.st !== -1; }) ? l : null;
  };
  M.box = function (b) { return Array.isArray(b) && b.length === 4 && b.every(function (v) { return typeof v === 'number' && v >= 0 && v <= 1; }) && b[2] > 0.004 && b[3] > 0.004 && b[0] + b[2] < 1.001 && b[1] + b[3] < 1.001 ? b.slice() : null; };
  // 読めない字に、本人が答えた。v＝選んだ読み方（どれもちがう時は null）
  M.kiita = function (o, v) { if (v == null) { o.st = 0; delete o.k; } else { o.k = v; o.st = M.same(v, o.c, o.q) ? 1 : 0; } delete o.alt; };
  // 数字ボタンで入れられる答えか（数と、あまり・小数点・分数だけ）。返す物＝足すボタン（無ければ ''）。字や漢字の答えは null
  M.pad = function (c) { var t = kata(c), w; if (!t) return null; w = t.split('|').map(wake); if (w.some(function (x) { return !x || x.length !== 1; }) || w.length > 2 || w.length > 1 && !/あまり|余り|…/.test(String(c))) return null; return (w.length > 1 ? 'あ' : '') + (/\d\.\d/.test(t) ? '.' : '') + (/\d\/\d/.test(t) ? '/' : ''); };
  // 数字ボタンで、書いた答えを本人が入れた。はっきり読めていた字を ちがう数に直した時は、紙の書きまちがい・読みちがいのどちらか分からないので、1回目の丸でなく「直した」にする（遊べる時間は同じ）
  M.ireta = function (o, v) { var sure = o.st === 0, k = o.k; if (sure && M.same(v, o.c, o.q)) { o.f = 1; o.kk = 1; o.k0 = k; return; } M.kiita(o, v); o.kk = 1; };
  M.kiku = function (o) { return o.st === 2 || o.st === 0 && !o.kk && !o.f && !!o.k && M.pad(o.c) != null; };   // 本人に「なんて 書いた？」と聞く物
  M.ok = function (l) { return l.filter(function (o) { return o.st === 1; }).length; };
  // 時間は、一覧から毎回 数え直す：同じ問い（i）が紙に2つあっても1問分。丸か、直した印が1つでもあれば、その問いは できた
  function toi(l, f) { var t = {}; l.forEach(function (o) { if (f(o)) t[o.i] = 1; }); return Object.keys(t).length; }
  M.done = function (l) { return toi(l, function (o) { return o.st === 1 || o.f; }); };
  M.ato = function (l) { return l.filter(function (o) { return o.st !== 1 && !o.f; }); };   // まだ直していない物
  // 点：100点を問題の数で割る。直すと上がる（ひとりで直すと1問分、ヒントを見て直すと半分）。へる事はない
  M.ten = function (l) { return Math.round(100 * l.reduce(function (a, o) { return a + (o.st === 1 ? 1 : o.f || 0); }, 0) / l.length); };
  M.full = function (l) { return Math.min(M.CAP, toi(l, function () { return true; }) * M.SEC); };
  M.sec = function (l) { return Math.min(M.CAP, M.done(l) * M.SEC); };
  // 答えた問い i（まとまりの中の番号）に、直した印を付ける。f＝1 ひとりで・0.5 ヒントで。その問いが紙に無ければ何もしない
  M.nao = function (l, i, f) { var n = 0; l.forEach(function (o) { if (o.i !== i || o.st === 1 || o.f) return; o.f = f; n++; }); return n; };
  // 残りを全部直すと、あと何秒ふえるか。had＝この紙で もう渡した秒（撮り直した紙・20分に届いた紙は、その分を引く）
  M.fue = function (l, had) { return Math.max(0, M.full(l) - Math.max(M.sec(l), had || 0)); };
  M.had = function (s, id) { return s && s.mt && s.mt.g && s.mt.g[id] || 0; };
  // できた数だけ時間を渡す。返す物＝今回ふえた秒
  M.give = function (s, id, l) {
    var t = s.mt = s.mt || { left: 0, g: {} }, v = M.sec(l), add = Math.max(0, v - (t.g[id] || 0)), k; t.g[id] = Math.max(v, t.g[id] || 0); t.left += add; k = Object.keys(t.g); if (k.length > 60) delete t.g[k[0]]; return add;
  };
  M.left = function (s) { return s && !s.small && s.mt && s.mt.left > 0 ? s.mt.left : 0; };
  M.use = function (s, sec) { if (!M.left(s)) return false; s.mt.left = Math.max(0, s.mt.left - sec); return s.mt.left === 0; };   // true＝今、終わった
  M.fun = function (sec) { var m = Math.floor(sec / 60), r = Math.round(sec % 60); return (m ? m + 'ぷん' : '').replace(/([2579]|[^1]0?0)ぷん/, function (a, d) { return /[2579]$/.test(d) ? d + 'ふん' : a; }) + (r || !m ? r + 'びょう' : ''); };
  M.ato1 = function (sec) { return sec < 60 ? 'すこし' : M.fun(Math.floor(sec / 60) * 60); };   // 残りは「あと 7ふん」（分だけ。丸つけで見せた時間より ふえて見えないように、切り捨て）

  // ---- 画面の部品 ----
  if (typeof document !== 'undefined') {
    var MARU = '<svg viewBox="0 0 104 46" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M54 4C20 3 5 14 6 25s25 18 52 17 41-10 40-21S76 4 46 6"/></svg>';
    var CLK = '<svg class="mt-clk" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="26" r="19" fill="#fff" stroke="#4a3a28" stroke-width="4"/><path d="M24 26V14M24 26l9 5" stroke="#e2322b" stroke-width="4" stroke-linecap="round"/><path d="M19 3h10" stroke="#4a3a28" stroke-width="5" stroke-linecap="round"/></svg>';
    var CSS = '.mt-s{position:absolute;inset:0;display:flex;flex-direction:column;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 12px calc(14px + env(safe-area-inset-bottom));box-sizing:border-box;background-size:cover;background-position:center;color:#2b2340;font-weight:800;word-break:keep-all}'
      + '.mt-h{flex:none;min-height:56px;margin-left:calc(74px + env(safe-area-inset-left));display:flex;align-items:center;gap:10px;background:#fff8e6;border:4px solid #4a3a28;border-radius:18px;padding:4px 14px;font-size:26px;line-height:1.35}.mt-h>b{flex:1;min-width:0}'
      + '.mt-m{flex:1;min-height:0;display:flex;gap:12px;align-items:stretch}.mt-p{flex:1 1 58%;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center;container-type:size}.mt-i{position:relative;background:#fff;box-shadow:0 6px 0 rgba(40,30,20,.35);border:2px solid #b9a88c}.mt-i>img{display:block;width:100%;height:100%;max-width:none}'
      + '.mt-i>span{position:absolute;pointer-events:none}.mt-i em{position:absolute;left:100%;top:50%;transform:translateY(-50%);font:900 24px/1 sans-serif;color:#8a5a00}.mt-i .nao em{color:#c2321f;background:#fff;border:3px solid #e2322b;border-radius:999px;padding:3px 8px;font-size:20px;white-space:nowrap}.mt-i .nao em.c{left:50%;transform:translate(-50%,-50%)}.mt-i .nao em.u{left:auto;right:0;top:0;transform:translateY(-80%)}.mt-i svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.mt-i path{fill:none;stroke:#e2322b;stroke-width:4;stroke-linecap:round;stroke-dasharray:400;animation:mtmaru .4s linear both}.mt-i .no path{stroke:#0b57b0;stroke-dasharray:9 8;animation:none}.mt-i .ka path{stroke:#c98a00;fill:rgba(255,216,77,.35);stroke-dasharray:9 8;animation:none}@keyframes mtmaru{from{stroke-dashoffset:400}to{stroke-dashoffset:0}}'
      + '.mt-c{flex:1 1 42%;min-width:0;max-width:440px;display:flex;flex-direction:column;justify-content:safe center;gap:12px;background:#fff8e6;border:4px solid #4a3a28;border-radius:22px;padding:14px;text-align:center;font-size:21px;line-height:1.5;overflow-y:auto}.mt-c>*{flex:none}.mt-c p{margin:0}'
      + '.mt-tk{height:52px;max-width:38vw;object-fit:contain;border:3px solid #ff8a1f;border-radius:10px;background:#fff;flex:none;margin:-4px 0}.mtf{flex:1 1 0;min-height:0}.mtf+.cmd:has(.kyp){flex:none;height:auto;max-height:none}.mt-t{white-space:nowrap;font-size:64px;line-height:1.05;color:#c2321f}.mt-t small{font-size:26px}.mt-g{display:flex;align-items:center;gap:8px}.mt-clk{width:42px;height:42px;flex:none}.mt-g u{flex:1;min-width:40px;height:28px;border:3px solid #4a3a28;border-radius:16px;background:#fff;overflow:hidden}.mt-g u i{display:block;height:100%;background:#3fa650;transition:width .6s}.mt-g strong{font-size:21px;white-space:nowrap}'
      + '.mt-s .mt-b{display:block;width:100%;min-height:64px;font:inherit;font-size:26px;border:4px solid #4a3a28;border-radius:18px;background:#d96a00;color:#fff;box-shadow:0 5px 0 rgba(40,30,20,.5);padding:6px 12px;text-shadow:none}.mt-s .mt-b.s{background:#fff;color:#2b2340;font-size:19px;min-height:52px}.mt-s button:active{transform:translateY(3px)}'
      + '.mt-l{display:flex;gap:6px 14px;flex-wrap:wrap;justify-content:center;font-size:18px}.mt-l span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}.mt-l i{width:26px;height:20px;border:4px solid #e2322b;border-radius:50%;box-sizing:border-box}.mt-l .no i{border:3px dashed #0b57b0}.mt-l .ka i{border:3px dashed #c98a00;background:rgba(255,216,77,.35)}'
      + '.mt-k{display:block;max-width:100%;max-height:34vh;margin:0 auto;border:3px solid #ff8a1f;border-radius:12px;background:#fff}.mt-o{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:12px}.mt-s .mt-o .mt-b{font-size:38px;min-height:84px;background:#fff;color:#2b2340}.mt-s .mt-o .mt-b.s{font-size:20px}'
      + '.mt-kp{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%;max-width:420px;margin:0 auto}.mt-kv{grid-column:1/-1;display:block;min-height:58px;line-height:58px;background:#fff;border:4px solid #ff8a1f;border-radius:14px;font-size:38px}.mt-s .mt-kp .mt-b{min-height:62px;font-size:32px;background:#fff;color:#2b2340;padding:2px}.mt-s .mt-kp .mt-b.mtmod{grid-column:1/-1;min-height:44px;font-size:20px}.mt-s .mt-kp .mt-b.go{background:#d96a00;color:#fff}.mt-s .mt-kp .mt-b.go:disabled{opacity:.45}.mt-c.kpd{flex:1 1 auto;max-width:960px;flex-direction:row;align-items:center}.mt-c.kpd>div{flex:1;min-width:0}.kpd .mt-k{width:100%;max-height:46vh;object-fit:contain}'
      + '@media(orientation:portrait){.mt-c.kpd{flex-direction:column;justify-content:center;max-height:none}.mt-c.kpd>div{flex:none;width:100%}}@media(max-width:560px) and (orientation:portrait){html:has(.mt-kp) .hkn{display:none}.mt-kp{gap:6px}.mt-s .mt-kp .mt-b{min-height:52px;font-size:28px}.mt-kv{min-height:48px;line-height:48px;font-size:32px}.kpd .mt-k{max-height:17vh}.mt-kp .mt-b.mtmod{min-height:40px!important}}@media(max-height:480px){.mt-s .mt-kp .mt-b.go{grid-column:span 3}.mt-kp{grid-template-columns:repeat(5,1fr)!important;gap:5px!important}.mt-s .mt-kp .mt-b{min-height:44px!important;font-size:22px!important}.mt-kv{min-height:40px!important;line-height:40px!important;font-size:26px!important}}'
      + '.mt-c.one{flex:0 1 auto;max-width:640px;margin:auto;width:100%;box-sizing:border-box}.mt-y{display:block;width:min(46vw,34vh,260px);margin:0 auto;object-fit:contain}'
      + '.mt-f{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:16px;padding:8px 14px}.mt-f>div{background:#fff8e6;border:4px solid #4a3a28;border-radius:18px;padding:8px 14px;color:#2b2340;font-weight:800;font-size:18px;text-align:center;min-width:0}.mt-f .mt-k{max-height:16vh;max-width:36vw}.mt-f .mt-g{min-width:min(46vw,300px)}.mt-f .mt-t{font-size:38px}.mt-f .mt-t small{font-size:18px}'
      + '@media(orientation:portrait){.one .mt-r{flex-wrap:wrap;justify-content:center}.one .mt-r .mt-g{flex:1 1 100%!important}.mt-m{flex-direction:column}.mt-c{flex:none;max-width:none;max-height:52%;gap:8px;padding:10px 12px}.mt-c.one{max-height:none}.mt-r{display:flex;align-items:center;gap:14px}.mt-r .mt-g{flex:1}.mt-f{flex-direction:column;gap:8px}.mt-f>div{display:flex;align-items:center;gap:12px}.mt-f .mt-k{max-width:44vw;max-height:12vh}.mt-f>div:last-child{flex-wrap:wrap;justify-content:center;gap:4px 12px}.mt-f>div:last-child .mt-g{flex:1 1 190px}}'
      + '@media(max-width:560px){.mt-i path{stroke-width:2.5}.mt-i .nao em{font-size:14px;padding:2px 6px;border-width:2px}.one .mt-r{flex-wrap:wrap;justify-content:center;gap:2px 14px}.one .mt-r .mt-g{flex:1 1 100%}.mt-h{font-size:20px;min-height:48px;margin-left:calc(66px + env(safe-area-inset-left));padding:2px 10px}.mt-c{font-size:17px}.mt-t{font-size:46px}.mt-t small{font-size:20px}.mt-g strong{font-size:17px}.mt-clk{width:32px;height:32px}.mt-s .mt-b{font-size:22px;min-height:54px}.mt-s .mt-b.s{font-size:17px;min-height:46px}.mt-l{font-size:15px}}'
      + '@media(max-height:480px) and (orientation:landscape){.mt-i path{stroke-width:2}.mt-i .nao em{font-size:11px;padding:1px 5px;border-width:2px}.mt-tk{height:36px}html:has(.mt-s) #otob{top:auto;bottom:6px;left:6px;max-width:92px;padding:3px 6px;font-size:13px}.mt-s{gap:6px;padding-top:6px;padding-bottom:8px}.mt-h{min-height:40px;font-size:18px;padding:0 12px}.mt-c{font-size:15px;gap:5px;padding:6px 10px}.mt-t{font-size:34px}.mt-t small{font-size:16px}.mt-g{gap:5px}.mt-g strong{font-size:14px}.mt-clk{width:22px;height:22px}.mt-g u{height:18px;min-width:14px}.mt-s .mt-b{font-size:19px;min-height:46px;padding:2px 10px}.mt-s .mt-b.s{font-size:15px;min-height:44px}.mt-l{font-size:13px;gap:2px 8px}.mt-y{width:min(26vh,120px)}.mt-r{display:flex;align-items:center;gap:8px}.mt-r .mt-g{flex:1;min-width:0}.mt-s .mt-o .mt-b{font-size:26px;min-height:52px}.mt-f{padding:4px 8px}.mt-f>div{padding:3px 8px;font-size:14px}.mt-f .mt-t{font-size:24px}}'
      + '@media(max-width:600px) and (orientation:landscape){.mt-r .mt-g u{display:none}}'
      + '.still .mt-i path{animation:none}';
    M.css = function () { if (document.getElementById('mtcss')) return; var c = document.createElement('style'); c.id = 'mtcss'; c.textContent = CSS; document.head.appendChild(c); };
    M.padHtml = function (ad) { return '<div class="mt-kp"><output class="mt-kv" aria-label="入れた答え"></output>' + '789456123'.split('').concat(['0'], ad.split(''), ['消']).map(function (k) { return '<button class="mt-b" data-kp="' + (k === 'あ' ? '|' : k === '/' ? '／' : k) + '">' + (k === 'あ' ? 'あまり' : k === '/' ? '／' : k === '消' ? '消す' : k) + '</button>'; }).join('') + '<button class="mt-b go" data-kp="go" disabled>これ！</button><button class="mt-b mtmod" data-kp="bk">もどる</button></div>'; };
    // 数字ボタン。ok(入れた答え) は「これ！」の時だけ
    M.padOn = function (e, ok, snd) { var v = '', out = e.querySelector('.mt-kv'), go = e.querySelector('[data-kp=go]'); function d() { out.textContent = v.replace('|', ' あまり '); go.disabled = !/^\d+(\.\d+)?(／\d+)?(\|\d+)?$/.test(v); } e.querySelectorAll('[data-kp]').forEach(function (b) { b.onclick = function () { var k = b.dataset.kp; if (snd) snd(); if (k === 'bk') return ok(null); if (k === 'go') return ok(v.replace('／', '/')); if (k === '消') v = v.slice(0, -1); else if (v.length < 9 && (/\d/.test(k) || /\d$/.test(v) && v.indexOf(k) < 0)) v += k; d(); }; }); d(); };
    M.gauge = function (sec, full) { return '<div class="mt-g">' + CLK + '<u><i style="width:' + Math.min(100, 100 * sec / Math.max(1, full)) + '%"></i></u><strong>' + M.fun(sec) + '</strong></div>'; };
    M.tenHtml = function (l) { return '<div class="mt-t">' + M.ten(l) + '<small>てん</small></div>'; };
    // 写真を、入れ物いっぱいに（はみ出さず）置く。丸は写真の中の割合で重ねる
    M.fit = function (box, im) { var f = function () { var w = box.clientWidth, h = box.clientHeight, k = Math.min((w - 6) / im.naturalWidth, (h - 10) / im.naturalHeight), i = im.parentNode; if (!(k > 0)) return; i.style.width = Math.floor(im.naturalWidth * k) + 'px'; i.style.height = Math.floor(im.naturalHeight * k) + 'px'; }; f(); if (root.ResizeObserver) new ResizeObserver(f).observe(box); };
    M.mark = function (o, now) {
      if (!o.b) return null; var b = o.b, px = Math.max(0.012, b[2] * 0.12), py = Math.max(0.006, b[3] * 0.22), e = document.createElement('span'), t = o.st === 1 || o.f; e.className = t ? '' : o.st === 2 || o.st === -1 ? 'ka' : 'no';
      e.style.cssText = 'left:' + (b[0] - px) * 100 + '%;top:' + (b[1] - py) * 100 + '%;width:' + (b[2] + px * 2) * 100 + '%;height:' + (b[3] + py * 2) * 100 + '%'; e.innerHTML = MARU + (o.st === 2 ? '<em>？</em>' : '');
      // 直した問題：書いたまちがいには丸を付けず（まちがいが正しく見えるため）、直した答えを横に赤く出す
      if (o.f) { e.className = 'nao'; e.innerHTML = '<em' + (o.st === -1 ? ' class="c"' : b[0] + b[2] > 0.8 ? ' class="u"' : '') + '></em>'; e.firstChild.textContent = String(o.c).replace(/\|/g, '、'); return e; }
      if (!now && t) return e; e.querySelector('path').style.animation = 'none'; if (t) e.querySelector('path').style.strokeDasharray = 'none'; return e;
    };
    // 答えの所だけを大きく切り抜く（左の問いの式も入るように、左へ広めに取る）
    M.crop = function (im, b, wide) {
      if (!im || !b) return ''; var W = im.naturalWidth, H = im.naturalHeight, l = Math.max(0, b[0] - (wide ? Math.max(0.2, b[2]) : b[2] * 0.22)), t = Math.max(0, b[1] - b[3] * 0.7), r = Math.min(1, b[0] + b[2] * 1.4 + 0.01), d = Math.min(1, b[1] + b[3] * 1.7), c = document.createElement('canvas'), w = (r - l) * W, h = (d - t) * H, k = Math.min(3, 640 / w, 300 / h);
      c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(im, l * W, t * H, w, h, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.85);
    };
    M.legend = function (l) { var has = function (f) { return l.some(f); }; return '<div class="mt-l">' + (has(function (o) { return o.st === 1 || o.f; }) ? '<span><i></i>できた</span>' : '') + (has(function (o) { return o.st === 0 && !o.f; }) ? '<span class="no"><i></i>もう1かい</span>' : '') + (has(function (o) { return o.st === -1 && !o.f; }) ? '<span class="ka"><i></i>まだの ところ</span>' : '') + '</div>'; };
    // 撮る前の入口：紙をぜんぶ解いたか。go(1 できた＝丸つけ／0 まだ＝ゲームで解く)。台は gakkou.js の page
    var KAMI = function (on) { return '<svg viewBox="0 0 200 170" style="height:88%;max-width:96%;margin-bottom:6px" aria-hidden="true"><rect x="22" y="8" width="156" height="154" rx="6" fill="#fff" stroke="#4a3a28" stroke-width="5"/><g font-size="25" font-weight="700" fill="#333"><text x="38" y="50">2＋3＝</text><text x="38" y="98">4＋1＝</text><text x="38" y="146">6＋2＝</text></g>' + (on ? '<g fill="none" stroke="#27406b" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"><path d="M150 30h-13l-1 9c10-5 17 9 0 12"/><path d="M150 78h-13l-1 9c10-5 17 9 0 12"/><path d="M149 128c-3-7-13-4-10 3 3 5 12 6 10 13-3 6-13 4-11-3 2-6 11-7 11-13z"/></g><g fill="none" stroke="#e2322b" stroke-width="5"><ellipse cx="143" cy="41" rx="21" ry="18"/><ellipse cx="143" cy="89" rx="21" ry="18"/><ellipse cx="143" cy="137" rx="21" ry="18"/></g>' : '') + '</svg>'; };
    M.iri = function (o) {
      var R = Gakkou.ruby, e = Gakkou.page(Object.assign({ say: '紙《かみ》の 問題《もんだい》、ぜんぶ 解《と》けた？', voice: 'かみの もんだい、ぜんぶ とけた？ とけたら、しゃしんを とってね。まるつけを するよ。', face: 'joy', html: '<div class="gkc"><button class="gkw novb" data-k="1"><i>' + KAMI(1) + '</i><b>できた！</b><span>' + R('丸《まる》つけを して') + '<br>' + R('遊《あそ》ぶ 時間《じかん》を もらう') + '</span></button><button class="gkw novb" data-k="0"><i>' + KAMI(0) + '</i><b>まだ</b><span>' + R('ヤギに 食《た》べさせて') + '<br>' + R('ゲームで 解《と》く') + '</span></button></div>' }, o));
      e.querySelectorAll('.gkw').forEach(function (b) { b.onclick = function () { o.go(+b.dataset.k); }; }); return e;
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = M; else root.Matomete = M;
})(this);
