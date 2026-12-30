// 3Dの遊びの「問題の間」（本人 2026-12-29「3D のゲームは時間が長くなり問題を解く機会が減ります」）。
// 歩く遊び（家・島・海・ほしぞら・火山・にっぽん・せかい・町・グライダー・雪だるま）で、問題に答えない時間が R.aida.sec 秒（遊んでいる秒）続いたら、モンスターが1問を持って来る。冒険の地図の「1分ルール」（rules.json の meet.hw.sec）と同じ考え
//   使い方（遊びの側）：始める時に  var AI = opt.aida && opt.aida('遊びのid');   毎コマの始めに  if (AI && AI.tick(dt, free)) return;
//     free＝いま出してよい区切りか。地面に立っている・画面や部屋が開いていない・建てている最中でない、の全部がそろった時だけ true。跳んでいる時・落ちる足場の上は false
//     true が返っている間は、問題が上に出ている（遊びは止めておく）。解いた分の経験値・宿題の残り・記録は、あそぶページの側がする。遊びの側は何も足さない
//   ・扉や宝箱で1問：  var r = AI && await AI.now();   大きい箱が出て、押した時だけ 問題になる（AI.kado）。区切りで箱を早く呼ぶだけなら AI.yobu()。どの子にも同じように出る（小学生は食べた紙、小さい子は絵と声）。r＝{ ok }・{ quit }・null（出せない＝そのまま通す）
//   ・別の道で自分から問題を出した時は、何もしなくてよい（答えた時こくを あそぶページが覚えているので、間は そこから数え直しになる）
//   ・箱は、押した時だけ問題になる（本人 2026-12-30「飛んでいる最中に、問題が急に出た」「宝箱から逃げます」）。勝手に始めない・追いかけない。少し先で待ち、中身の絵が吹き出しに見える。K.oki の2倍の秒さわらなければ帰り、K.modoru 秒あけて また来る
//   ・問題を「もどる」で抜けた時は、続くほど長くあける（K.modoru × 回数、3倍まで）。どの問題を持って来るかは あそぶページ（ui.js の kamiKaru）が決め、抜けた問題は その日は持って来ない
//   ・遊びの中の問い（輪の数・地図など）に合った時は AI.kotaeta()。そこから間を数え直す。もう来ている箱は帰らない
//   ・時計や残り秒は、子どもに見せない
(function (root) {
  'use strict';
  // o＝{ id, K: rules.json の aida, ago(): 最後の答えからの秒, can(): 出せる問題があるか, ask(): 問題を出す Promise（{ ok }・もどったら { quit }・出せなければ null）, img(): 持って来る子の絵, still, say(文), sound(音), stat(id, 遊んだ秒, 答えた数, いちばん長い間) }
  function make(o) {
    var K = o.K, t = 0, sum = 0, n = 0, gap = 0, was = Math.min(o.ago(), 0.01), next = K.grace, calm = 0, on = false, off = false, A, H = null, fa = '', ft = 0, want = false, yo = 0, last = 0, iv = 0, moto = 0, ko = null, glb = null, yomi = false, deta = 0, B0 = null, osT = 0, base = -1e9, nx = 3, nige = 0, yob = false;
    function put() { if (sum >= 1 || n) { o.stat(o.id, sum, n, gap); sum = n = gap = 0; } }
    // 宝箱の子（js/hakoko.js）が、助けてほしくて走って来る（本人 2026-12-29「数十秒ごとの問題が唐突」「宝箱に目と手足が生えてるやつが、ちょこちょこ走ってきて、助けて開けて」）
    //   遊びの側は AI.basho = function () { return { T3, scene, cam, p, draw } } を入れておく（draw＝問題の後に 自分で描く必要がある時だけ）。無い時・立体が読めない時・走って来る地面が無い時は、画面の下に絵で出る（hira）
    //   遊びが止まっている間（ひと休み・結果・建てる画面）は隠す（see）。遊びの側の数の表示を直す時は AI.moratta = function (n) {} を入れておく
    //   kuru＝走って来る（遊びは止まらない）→ oki＝少し先で待つ。さわると、問題＝かぎ → 開いて喜ぶ＋材料。さわらなければ帰る
    function drop() { B0 = null; if (H) H.remove(); H = null; if (ko) ko.close(); ko = null; fa = ''; clearInterval(iv); }
    function see(ok) { if (H) H.style.visibility = ok ? '' : 'hidden'; if (ko) ko.see(ok); }
    function now() { return typeof performance === 'undefined' ? 0 : performance.now(); }
    function basho() { try { return A.basho && A.basho() || null; } catch (e) { return null; } }
    function kuru() {
      var B = basho(); fa = 'kuru'; ft = 0; want = false; deta = t; B0 = B; ko = B && glb && root.HakoKo ? root.HakoKo.make(B, glb, o.still) : null;
      H = document.createElement('div'); H.className = 'hkb noruby novb' + (ko ? ' rt' : ' hira') + (o.still ? ' still' : ''); H.innerHTML = '<button type="button" class="hk-b" aria-label="宝箱を開ける"><img alt=""></button><i class="hk-y"><img src="' + (o.yubi || '') + '" alt=""></i><b class="hk-f" role="status"></b>';
      H.querySelector('.hk-b img').src = o.hako; H.querySelector('.hk-b').addEventListener('click', function (e) { e.stopPropagation(); if (!fa || fa === 'saru' || on) return; want = true; osT = 0; o.sound('tap'); if (ko) ko.hane(); }); document.body.appendChild(H); last = now(); iv = setInterval(function () { if (!on && now() - last > 400) see(false); }, 200);
      var bar = document.querySelector('.tc-bar'), y = bar && bar.getBoundingClientRect && bar.getBoundingClientRect(); if (!ko && y && y.height && getComputedStyle(bar).visibility !== 'hidden') H.style.bottom = Math.round(innerHeight - y.top + 10) + 'px';   // 絵の時：家では、下のブロックの棚の上
      say('ブロック もってきたよ！'); o.sound('charge'); place();
    }
    // 待っている間に 場面が変わった（次のコース・始め直し・家で「建てる」にした）：前の場面の箱を 残さない。新しい場面で もういちど走って来る
    function onaji(B) { return !!B && !!B0 && B.p === B0.p && B.cam === B0.cam && B.scene === B0.scene && B.w === B0.w; }
    function kawari() { if (onaji(basho())) return false; drop(); next = t + 3; return true; }
    // 自分からは もう用が無い時（ほかの所で答えた など）：ぱっと消えず、ひとこと言って 小さくなって帰る
    function saru(s) { nx = s || 3; fa = 'saru'; ft = 0; want = false; H.classList.remove('oki', 'yobu'); H.classList.add('aku'); say('また あとで くるね'); }
    // 吹き出しが 画面の上に はみ出す・上の札（雪だるまの「はば」、行き先の札）に重なる時は、足もとの下に出す
    var ueT = 0, fuda = []; function ue(x, y, s, b, w) {
      if (ueT++ % 12 === 0) fuda = Array.prototype.map.call(document.querySelectorAll('.yk-m,.yk-c,.nh-h'), function (e) { return e.getBoundingClientRect(); });
      var top = y - s * 1.12 - b.offsetHeight, m = parseFloat(b.style.marginLeft) || 0, l = x + m - w, r = x + m + w; H.classList.toggle('shita', top < 6 || fuda.some(function (q) { return q.width && l < q.right && r > q.left && top < q.bottom + 4 && top + b.offsetHeight > q.top; }));
    }
    // 押す所が スティックやボタンに 重なっている間は、さわれなくする（とぼうとして 問題が始まらないように）
    var kasT = 0; function kasanari() { if (kasT++ % 12) return; var r = H.querySelector('.hk-b').getBoundingClientRect(), l = document.querySelectorAll('.ar-s,.ar-j,.ar-a'), i, q, v = false, bs = basho(); if (bs && bs.te) v = true;   /* 家で 置いたり こわしたりしている間は、箱の上をさわっても ブロックの方が動く */ for (i = 0; i < l.length; i++) { q = l[i].getBoundingClientRect(); if (q.width && r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top) v = true; } H.classList.toggle('noko', v); }
    // 立体の子の 画面の場所に、押す所と吹き出しを重ねる
    function place() {
      if (!ko || !H) return; var q = ko.at(), W = innerWidth, h = innerHeight, s = Math.max(84, Math.min(190, (q.y0 - q.y) * h * 1.15)), x = Math.max(s / 2 + 6, Math.min(W - s / 2 - 6, q.x * W)), y = Math.max(90, Math.min(h - 40, q.y0 * h)); H.style.setProperty('--h', Math.round(s) + 'px');
      H.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)'; H.classList.toggle('out', q.out); H.classList.toggle('hdr', q.left); var b = H.querySelector('.hk-f'), w = b.offsetWidth / 2 + 8, m = s * 0.55 + 140; H.classList.toggle('gl', q.left ? x - m > 0 : x + m > W); kasanari(); b.style.marginLeft = Math.round(Math.max(w - x, Math.min(W - w - x, 0))) + 'px'; ue(x, y, s, b, w);
    }
    function say(t) { var t0 = 0, b = H && H.querySelector('.hk-f'); if (b) { b.textContent = t; if (o.zai && (fa === 'kuru' || fa === 'oki') && !on) { var im = document.createElement('img'); im.src = o.zai; im.alt = ''; b.insertBefore(im, b.firstChild); t0 = 1; } b.classList.toggle('on', !!(t || t0)); } if (t) o.say(t); }
    // 問題の前後（遊びが止まっている間）も、宝箱の子だけは動かす
    function live(ms) { if (!ko || typeof requestAnimationFrame === 'undefined') return sleep(ms); return new Promise(function (ok) { var t0 = now(), l = t0; (function f() { var n = now(), B; if (off || !ko) return ok(); B = basho(); if (!onaji(B)) { ko.close(); ko = null; H.style.display = 'none'; return ok(); }   /* 喜んでいる間に「建てる」にした など：前の場面の箱を 残さない */ ko.tick((n - l) / 1000); l = n; place(); if (B.draw) B.draw(0.016); if (n - t0 >= ms) ok(); else requestAnimationFrame(f); })(); }); }
    async function go() {
      on = true; var r = null, w;
      try {
        if (H) { see(true); H.classList.add('aku'); o.sound('charge'); say(moto ? '' : 'もんだいの こたえが かぎだよ！'); await live(moto ? 400 : 1700); moto = 1; if (off) return; say(''); H.style.visibility = 'hidden'; } r = await o.ask(!!H); if (off) return;
        if (r && r.quit && H) { H.style.visibility = ''; say('また あとで くるね'); await live(1100); }
        if (r && !r.quit && H) {
          w = o.give ? o.give() : 0; if (w && A.moratta) A.moratta(w); H.style.visibility = ''; H.classList.add('ake'); H.querySelector('.hk-b img').src = o.aku || o.hako; if (ko) ko.yorokobi();
          if (w && o.dasu) { place(); o.dasu(H.querySelector('.hk-b'), w); }   // 中の物が 箱から飛び出して、上の札へ入る（お子さんの声 12-30「宝箱からアイテムが出てない」：開いた箱が空に見えていた）
          else if (w) { var d = document.createElement('div'); d.className = 'hk-g'; d.innerHTML = '<img alt=""><b></b>'; d.querySelector('img').src = o.zai; d.querySelector('b').textContent = '＋' + w; H.appendChild(d); place(); }
          o.sound('get'); say(w ? 'ブロックを ' + w + 'こ あげる！' : 'ありがとう！'); await live(o.still ? 1000 : w && o.dasu ? 2600 : 2000);
        }
        if (H && !off) { say(''); H.classList.add('kie'); if (ko) ko.chijimu(); await live(380); }
      } catch (x) { console.error(x); } finally {
        drop(); on = false; calm = 0; nige = r && r.quit ? Math.min(3, nige + 1) : r ? 0 : nige; next = t + (r && !r.quit ? 0 : r ? K.modoru * nige : K.none); put(); } return r;
    }
    // 問題の入口は「子どもが 箱を押した時」だけ（本人 12-30「問題が急に出た」）：扉・置いてある宝箱など、進む所では、まず大きい箱を見せる。押したら true、「もどる」なら false。遊びの側は、この間 止めておく
    var kd = null; function kado() {
      if (off || typeof document === 'undefined' || !document.body || o.kado === false) return Promise.resolve(!off); if (kd) return Promise.resolve(false);
      return new Promise(function (ok) {
        var d = document.createElement('div'); d.className = 'hkd noruby novb' + (o.still ? ' still' : ''); d.innerHTML = '<button type="button" class="hkd-m"><svg viewBox="0 0 24 24"><path d="M11 4 3 12l8 8v-5h10V9H11z" fill="#12406b"/></svg>もどる</button><button type="button" class="hkd-b" aria-label="宝箱を開ける"><img alt=""><i><img alt=""></i></button>'; d.querySelector('.hkd-b>img').src = o.hako; d.querySelector('i img').src = o.yubi || '';
        var t0 = now(); kd = function (v) { if (!kd) return; kd = null; d.remove(); if (root.removeEventListener) root.removeEventListener('keydown', ky, true); ok(v); }; function ky(e) { if (root.Mini && root.Mini.now) return; var y = e.key === 'Enter' || e.key === ' '; if (!y && e.key !== 'Escape') return; e.preventDefault(); e.stopPropagation(); if (!e.repeat && now() - t0 > 350 && kd) kd(y); } if (root.addEventListener) root.addEventListener('keydown', ky, true); function on1(q, v) { d.querySelector(q).addEventListener('click', function (e) { e.stopPropagation(); if (e.isTrusted && now() - t0 < 350) return; o.sound('tap'); if (kd) kd(v); }); } on1('.hkd-b', true); on1('.hkd-m', false); document.body.appendChild(d); o.sound('charge'); o.say('はこを おすと、もんだいが でるよ');
      });
    }
    function sleep(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
    return A = {
      tick: function (dt, free, kakusu, te) {   // kakusu＝ほかの画面が上に出ている（箱も押す所も隠す）。te＝自分で箱を押した時に出してよいか（free より ゆるい：なぞの板の上・部屋の中でもよい）。無ければ free と同じ
        last = now(); if (ko && !on && fa !== 'saru' && kawari()) return false; if (kakusu) want = false; if (H && !on) see(!kakusu); if (ko && !on && !kakusu) { ko.tick(dt); place(); }
        if (!yomi && root.HakoKo && root.GM_THREE && o.glb) { yomi = true; root.HakoKo.load(o.glb).then(function (g) { glb = g; }); }
        if (off) return false; if (on) return true; t += dt; sum += dt; var a = o.ago(), g = Math.min(a, t); if (a < was) n++; was = a; gap = Math.max(gap, g); if (sum > 30) put();
        if (want && (osT += dt) > 8) want = false; calm = (want && te != null ? te : free) ? calm + dt : 0;
        if (fa) {
          if (!kakusu || fa !== 'oki') ft += dt;   // ほかの画面で かくれている間は、待つ秒を数えない
          if (fa === 'saru') { if (ft > 1.3 && !H.classList.contains('kie')) { say(''); H.classList.add('kie'); if (ko) ko.chijimu(); } if (ft > 1.75) { drop(); next = t + nx; } return false; }
          if (a < t - deta - 0.2) { saru(); return false; }   // ほかの所で答えたばかりなら、箱はかたづける
          if (fa === 'kuru') { if (ko ? ko.st === 'hashiru' && ft < 6 : ft < K.kuru) return false; fa = 'oki'; ft = 0; H.classList.add('oki'); say('おして あけてね！'); return false; }
          if (!yo && ft > 5) { yo = 1; say(''); } if (yo === 1 && ft > K.oki * 0.6) { yo = 2; say('おして あけてね！'); H.classList.add('yobu'); }
          if (!want && (ft > K.oki * 2 || ko && ko.tooi)) { if (o.nige) o.nige(); saru(K.modoru); return false; }
          if (!want || calm < 0.05) return false; go(); return true;
        }
        if (Math.min(a, t - base) < (yob ? 45 : K.sec - K.kuru - K.oki) || t < next || calm < K.calm) return false; if (!o.can()) { next = t + K.none; return false; } yo = 0; yob = false; kuru(); return false;
      },
      // 扉など、進む所の1問。大きい箱が出て、押したら 問題が出る（押さずに「もどる」なら { quit }）。返す物は { ok }・もどったら { quit }・出せる問題が無い（や、もう出ている）時は null。null の時は、そのまま通してよい。答えたばかり（again 秒以内）も null（続けて2問にならないように）
      now: async function () {
        if (off || on || o.ago() < K.again || !o.can()) return null; if (fa === 'saru') drop(); on = true; var r = null; if (!await kado()) { on = false; calm = 0; return off ? null : { quit: true }; } if (H) return go();   // 箱が来ている時は、その箱を開ける1問にする
        try { r = await o.ask(); } catch (x) { console.error(x); } finally { on = false; calm = 0; if (r && r.quit) next = Math.max(next, t + K.modoru); put(); } return r || null;
      },
      kado: kado,   // 遊びの側が 自分で紙の問題を出す所（置いてある宝箱）でも、先に これを通す
      yobu: function () { yob = true; next = Math.min(next, t); },   // 区切りのよい所（たね3つ・駅5つ）：問題は出さず、箱の子が 早めに来る
      kotaeta: function () { base = t; },
      get ko() { return !!H; },   // 箱が来ているか
      end: function () { off = true; if (kd) kd(false); drop(); put(); }, get on() { return on; }
    };
  }
  // rt＝立体の子の足もとが原点（place）。hira＝立体が出せない時の絵。指のじゃまにならないよう、押す所だけがさわれる
  var CSS = '.hkb{position:fixed;left:0;top:0;z-index:60;width:0;height:0;pointer-events:none;--h:110px}.hkb.hira{left:34%;top:auto;bottom:max(6vh,18px);--h:clamp(84px,16vmin,150px)}@media(orientation:portrait){.hkb.hira{left:27%;bottom:25vh}}.hkb img{display:block;width:100%;height:100%;object-fit:contain}.hkb.out{display:none}.hk-b{position:absolute;left:calc(var(--h)*-.5);bottom:0;width:var(--h);height:var(--h);min-width:0;min-height:0;padding:0;margin:0;border:0;background:none;box-shadow:none;border-radius:20px}.rt .hk-b img{display:none}.hkb:not(.aku):not(.noko) .hk-b{pointer-events:auto}.noko .hk-y{visibility:hidden}.hira.kie{opacity:0;transform:scale(.6);transition:all .35s}.hira.ake .hk-b img{width:139%!important;max-width:none;left:-19.5%!important}.hira .hk-b img{position:absolute;left:0;bottom:0;height:auto;animation:hkg .5s cubic-bezier(.2,1.4,.4,1)}'
    + '.hk-y{display:none;position:absolute;left:calc(var(--h)*.3);bottom:calc(var(--h)*-.3);width:calc(var(--h)*.6);height:calc(var(--h)*.6);transform:rotate(-38deg);filter:drop-shadow(0 3px 2px rgba(20,14,40,.4))}.oki:not(.aku) .hk-y{display:block}.hdr .hk-y{left:calc(var(--h)*-.9);transform:rotate(38deg)}.oki .hk-y img{animation:hkp .8s ease-in-out infinite alternate}.hk-f{position:absolute;left:0;bottom:calc(var(--h)*1.12);transform:translateX(-50%);width:max-content;max-width:min(300px,70vw);padding:8px 16px;text-align:center;font:800 20px/1.35 "Hiragino Maru Gothic ProN","Hiragino Sans","BIZ UDPGothic","Noto Sans JP",system-ui,sans-serif;color:#2b2340;background:#fff8e6;border:3px solid #4a3a2a;border-radius:16px;opacity:0}.hk-f.on{opacity:1}.hkb .hk-f img{display:inline-block;width:34px;height:34px;vertical-align:-9px;margin:0 6px 0 0}.shita .hk-f{bottom:auto;top:10px}.shita.oki .hk-f{top:calc(var(--h)*.34)}.hk-g{position:absolute;left:calc(var(--h)*.55);bottom:calc(var(--h)*.45);display:flex;align-items:center;gap:4px;animation:hkg .7s cubic-bezier(.2,1.4,.4,1)}.hk-g img{width:54px;height:54px}.hk-g b{white-space:nowrap;font:900 32px/1 system-ui,sans-serif;color:#fff;-webkit-text-stroke:6px #2b2340;paint-order:stroke}'
    + '.gl .hk-g{left:auto;right:calc(var(--h)*.55)}@keyframes hkp{100%{transform:translateY(-16%)}}@keyframes hkg{0%{transform:scale(.4)}100%{transform:none}}.hkb.still *{animation:none!important}'
    + '.hkd{position:fixed;inset:0;z-index:64;display:grid;place-items:center;background:rgba(20,16,40,.42)}.hkd .hkd-b{position:relative;width:min(300px,46vmin);height:min(300px,46vmin);min-width:0;min-height:0;padding:0;margin:0;border:0;background:none;box-shadow:none;animation:hkg .45s cubic-bezier(.2,1.4,.4,1)}.hkd-b>img{width:100%;height:100%;object-fit:contain}.hkd-b>i{position:absolute;right:-6%;bottom:-16%;width:44%;height:44%;transform:rotate(-38deg);filter:drop-shadow(0 3px 2px rgba(20,14,40,.4))}.hkd-b>i>img{width:100%;height:100%;object-fit:contain;animation:hkp .8s ease-in-out infinite alternate}.hkd .hkd-m{position:absolute;right:calc(12px + env(safe-area-inset-right));top:calc(12px + env(safe-area-inset-top));display:flex;align-items:center;gap:6px;min-width:0;min-height:52px;margin:0;padding:0 18px 0 12px;border:3px solid #12406b;border-radius:14px;background:#d7ecff;color:#12406b;box-shadow:none;font:800 18px/1 "Hiragino Maru Gothic ProN","Hiragino Sans","BIZ UDPGothic","Noto Sans JP",system-ui,sans-serif}.hkd-m svg{width:24px;height:24px}.hkd.still *{animation:none!important}'
    // 問題の箱の上に出す、かぎの付いた宝箱
    + '.hk-k{display:flex;align-items:center;justify-content:center;gap:12px;margin:0 auto 6px}.hk-k>i{position:relative;display:block;width:112px;height:95px;flex:none}.hk-k>i>img{width:100%;height:100%;object-fit:contain}.hk-k>i>u{position:absolute;left:50%;top:68.4%;transform:translate(-50%,-50%);color:#2b2340;font:900 18px/1 system-ui,sans-serif;text-decoration:none}.hk-k b{font-size:19px;text-align:left}@media(max-height:560px){.hk-k{position:absolute;left:50%;top:6px;transform:translateX(-50%);z-index:2;margin:0;width:max-content;max-width:46%}.qd .panel:has(>.hk-k){position:relative;padding-bottom:12px}.qd .panel:has(.chb)>.hk-k{display:none}.hk-k>i{width:64px;height:54px}.hk-k>i>u{font-size:11px}.hk-k b{font-size:15px}}';
  if (typeof document !== 'undefined') { var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  root.Aida = { make: make }; if (typeof module !== 'undefined') module.exports = root.Aida;
})(typeof window === 'undefined' ? globalThis : window);
