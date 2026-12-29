// 3Dの遊びの「問題の間」（本人 2026-12-29「3D のゲームは時間が長くなり問題を解く機会が減ります」）。
// 歩く遊び（家・島・海・ほしぞら・火山・にっぽん・せかい・町）で、問題に答えない時間が R.aida.sec 秒（遊んでいる秒）続いたら、モンスターが1問を持って来る。冒険の地図の「1分ルール」（rules.json の meet.hw.sec）と同じ考え
//   使い方（遊びの側）：始める時に  var AI = opt.aida && opt.aida('遊びのid');   毎コマの始めに  if (AI && AI.tick(dt, free)) return;
//     free＝いま出してよい区切りか。地面に立っている・画面や部屋が開いていない・建てている最中でない、の全部がそろった時だけ true。跳んでいる時・落ちる足場の上は false
//     true が返っている間は、問題が上に出ている（遊びは止めておく）。解いた分の経験値・宿題の残り・記録は、あそぶページの側がする。遊びの側は何も足さない
//   ・扉や宝箱で1問：  var r = AI && await AI.now();   どの子にも同じように出る（小学生は食べた紙、小さい子は絵と声）。r＝{ ok }・{ quit }・null（出せない＝そのまま通す）
//   ・別の道で自分から問題を出した時は、何もしなくてよい（答えた時こくを あそぶページが覚えているので、間は そこから数え直しになる）
//   ・時計や残り秒は、子どもに見せない。「もどる」を押したら、again 秒たってから同じ問題を持って来る
(function (root) {
  'use strict';
  // o＝{ id, K: rules.json の aida, ago(): 最後の答えからの秒, can(): 出せる問題があるか, ask(): 問題を出す Promise（{ ok }・もどったら { quit }・出せなければ null）, img(): 持って来る子の絵, still, say(文), sound(音), stat(id, 遊んだ秒, 答えた数, いちばん長い間) }
  function make(o) {
    var K = o.K, t = 0, sum = 0, n = 0, gap = 0, was = Math.min(o.ago(), 0.01), next = K.grace, calm = 0, on = false, off = false, A, H = null, fa = '', ft = 0, way = 0, want = false, yo = 0, last = 0, iv = 0, moto = 0;
    function put() { if (sum >= 1 || n) { o.stat(o.id, sum, n, gap); sum = n = gap = 0; } }
    // 仲間が、材料の宝箱を見つけて運んで来る（本人 2026-12-29「数十秒ごとの問題が唐突」「材料の宝箱を開けるために、暗証番号は答えの数字」）
    //   遊びが止まっている間（ひと休み・結果・建てる画面）は、箱も隠す（see）。遊びの側の数の表示を直す時は AI.moratta = function (n) {} を入れておく
    //   kuru＝遠くから運んで来る（遊びは止まらない）→ oki＝足もとに置いて待つ。さわると開く。K.oki 秒さわらなければ、手があいた所で仲間が呼んで開く（むしし続けられない）→ 問題＝かぎ → 開いて材料
    function drop() { if (H) H.remove(); H = null; fa = ''; clearInterval(iv); }
    function see(ok) { if (H) H.style.visibility = ok ? '' : 'hidden'; }
    function now() { return typeof performance === 'undefined' ? 0 : performance.now(); }
    function kuru() {
      var im = o.img(), w = ['migi', 'hidari', 'horu'][way++ % 3]; fa = 'kuru'; ft = 0; want = false;
      H = document.createElement('div'); H.className = 'hkb noruby novb ' + w + (o.still ? ' still' : ''); H.innerHTML = '<div class="hk-n"><img alt=""></div><button type="button" class="hk-b" aria-label="宝箱を開ける"><img alt=""></button><i class="hk-y"><img src="' + (o.yubi || '') + '" alt=""></i><b class="hk-f" role="status"></b>';
      H.querySelector('.hk-n img').src = im; H.querySelector('.hk-b img').src = o.hako; H.querySelector('.hk-b').addEventListener('click', function (e) { e.stopPropagation(); if (fa !== 'oki' || on) return; want = true; o.sound('tap'); }); document.body.appendChild(H); last = now(); iv = setInterval(function () { if (!on && now() - last > 400) see(false); }, 200);
      var bar = document.querySelector('.tc-bar'), y = bar && bar.getBoundingClientRect && bar.getBoundingClientRect(); if (y && y.height && getComputedStyle(bar).visibility !== 'hidden') H.classList.add('ie'), H.style.bottom = Math.round(innerHeight - y.top + (innerHeight > innerWidth ? 165 : 10)) + 'px';   // 家では、下のブロックの棚の上に置く（たて画面は、左右の操作のボタンよりも上）
      say('なにか みつけたよ！'); o.sound('charge');
    }
    function say(t) { var b = H && H.querySelector('.hk-f'); if (H) H.classList.toggle('msg', !!t); if (b) { b.textContent = t; b.classList.toggle('on', !!t); } if (t) o.say(t); }
    async function go() {
      on = true; var r = null, w;
      try {
        if (H) { see(true); H.classList.add('aku'); o.sound('charge'); say(moto ? '' : 'もんだいの こたえが かぎだよ！'); await sleep(moto ? 500 : 1700); moto = 1; if (off) return; say(''); H.style.visibility = 'hidden'; } r = await o.ask(!!H); if (off) return;
        if (r && r.quit && H) { H.style.visibility = ''; H.classList.remove('aku'); say('また あとでね'); await sleep(900); }
        if (r && !r.quit && H) { w = o.give ? o.give() : 0; if (w && A.moratta) A.moratta(w); if (H) { H.style.visibility = ''; H.classList.add('ake'); H.querySelector('.hk-b img').src = o.aku || o.hako; if (w) { var d = document.createElement('div'); d.className = 'hk-g'; d.innerHTML = '<img alt=""><b></b>'; d.querySelector('img').src = o.zai; d.querySelector('b').textContent = '＋' + w; H.appendChild(d); } } o.sound('get'); say(w ? 'あいた！ ブロックだ！' : 'あいた！'); await sleep(o.still ? 900 : 1700); }
      } catch (x) { console.error(x); } finally {
        drop(); on = false; calm = 0; next = t + (r && !r.quit ? 0 : r ? K.again : K.none); put(); } return r;
    }
    function sleep(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
    return A = {
      tick: function (dt, free, kakusu) {
        last = now(); if (H && !on) see(!kakusu);
        if (off) return false; if (on) return true; t += dt; sum += dt; var a = o.ago(), g = Math.min(a, t); if (a < was) n++; was = a; gap = Math.max(gap, g); if (sum > 30) put();
        calm = free ? calm + dt : 0;
        if (fa) {   // さわらない子でも、K.sec 秒までに問題になるよう、その分早く運び始める
          ft += dt; if (a < K.again) { drop(); return false; }   // ほかの所で答えたばかりなら、箱はかたづける
          if (fa === 'kuru') { if (ft < K.kuru) return false; fa = 'oki'; ft = 0; H.classList.add('oki'); say('たからばこ！ おして あけよう'); return false; }
          if (!yo && ft > 5) { yo = 1; say(''); } if (yo === 1 && ft > K.oki * 0.6) { yo = 2; say('はこを あけてみよう！'); H.classList.add('yobu'); }
          if (calm < (want ? 0.05 : K.calm) || !want && ft < K.oki) return false; go(); return true;
        }
        if (a < K.sec - K.kuru - K.oki || t < next || calm < K.calm) return false; if (!o.can()) { next = t + K.none; return false; } yo = 0; kuru(); return false;
      },
      // 扉・宝箱など、進む所の1問。モンスターは出ず、すぐ問題が出る。返す物は { ok }・もどったら { quit }・出せる問題が無い（や、もう出ている）時は null。null の時は、そのまま通してよい。答えたばかり（again 秒以内）も null（続けて2問にならないように）
      now: async function () {
        if (off || on || o.ago() < K.again || !o.can()) return null; if (H) return go(); on = true; var r = null;   // 箱が来ている時は、その箱を開ける1問にする
        try { r = await o.ask(); } catch (x) { console.error(x); } finally { on = false; calm = 0; if (r && r.quit) next = Math.max(next, t + K.again); put(); } return r || null;
      },
      end: function () { off = true; drop(); put(); }, get on() { return on; }
    };
  }
  // 仲間と箱は、主人公の左の手前（主人公と、左右の操作のボタンに重ねない）。指のじゃまにならないよう、箱だけがさわれる
  var CSS = '.hkb{position:fixed;left:36%;bottom:max(5vh,16px);z-index:60;width:0;height:0;pointer-events:none;--h:clamp(76px,15vmin,140px)}.hkb img{display:block;width:100%;height:100%;object-fit:contain}.hk-n{transform-origin:97% 100%;position:absolute;left:calc(var(--h)*-1.75);bottom:0;width:calc(var(--h)*1.6);height:calc(var(--h)*1.6);filter:drop-shadow(0 6px 4px rgba(20,14,40,.35))}.hk-b{transform-origin:15% 100%;position:absolute;left:calc(var(--h)*-.35);bottom:0;width:var(--h);height:var(--h);min-width:0;min-height:0;padding:0;margin:0;border:0;background:none;box-shadow:none;filter:drop-shadow(0 6px 4px rgba(20,14,40,.35))}.hk-b img{position:absolute;left:0;bottom:0;height:auto!important;transform-origin:50% 100%}.hkb.oki .hk-b{pointer-events:auto}'
    + '.hk-y{display:none;position:absolute;left:calc(var(--h)*.42);bottom:calc(var(--h)*-.22);width:calc(var(--h)*.72);height:calc(var(--h)*.72);transform:rotate(-38deg);filter:drop-shadow(0 3px 2px rgba(20,14,40,.4))}.oki:not(.aku):not(.ake) .hk-y{display:block}.oki .hk-y img{animation:hkp .8s ease-in-out infinite alternate}.hk-f{position:absolute;left:calc(var(--h)*-.5);bottom:calc(var(--h)*1.68);transform:translateX(-50%);width:max-content;max-width:86vw;padding:8px 16px;text-align:center;font:800 20px/1.35 "Hiragino Maru Gothic ProN","Hiragino Sans","BIZ UDPGothic","Noto Sans JP",system-ui,sans-serif;color:#2b2340;background:#fff8e6;border:3px solid #4a3a2a;border-radius:16px;opacity:0}.hk-f.on{opacity:1}@media(orientation:portrait){.hkb{left:52%;bottom:25vh}.hkb .hk-f{left:calc(8px - 52vw);transform:none;font-size:16px;padding:7px 10px;max-width:38vw}.hkb.ie{left:39%}.hkb.ie .hk-f{left:calc(8px - 39vw);bottom:calc(var(--h)*1.62)}}.hk-g{position:absolute;left:calc(var(--h)*-.05);bottom:calc(var(--h)*1.12);display:flex;align-items:center;gap:4px;animation:hkg .7s cubic-bezier(.2,1.4,.4,1)}.hk-g img{width:calc(var(--h)*.5);height:calc(var(--h)*.5)}.hk-g b{white-space:nowrap;font:900 30px/1 system-ui,sans-serif;color:#fff;-webkit-text-stroke:6px #2b2340;paint-order:stroke}'
    + '.migi .hk-n{animation:hkm 3s linear both}.migi .hk-b{animation:hkmb 3s linear both}.hidari .hk-n{animation:hkh 3s linear both}.hidari .hk-b{animation:hkhb 3s linear both}.horu .hk-n{animation:hkm 1.6s linear both}.horu .hk-b{animation:hku 1.1s 1.8s cubic-bezier(.2,1.4,.4,1) both}.hk-n img{animation:hkt .42s ease-in-out 7 alternate}.hkb.oki .hk-n,.hkb.oki .hk-b{animation:none}.oki .hk-n img{animation:hki 1.6s ease-in-out infinite}.oki .hk-b img{animation:hki 1.6s .2s ease-in-out infinite}.yobu .hk-b img{animation:hky .7s ease-in-out infinite}.ake .hk-b img{animation:hkg .5s cubic-bezier(.2,1.5,.4,1)}'
    + '@keyframes hkm{0%{transform:translate(46vw,-38vh) scale(.28)}65%{transform:translate(9vw,-7vh) scale(.82)}85%,100%{transform:none}}@keyframes hkh{0%{transform:translate(-46vw,-38vh) scale(.28)}65%{transform:translate(-9vw,-7vh) scale(.82)}85%,100%{transform:none}}@keyframes hkmb{0%{transform:translate(46vw,-38vh) scale(.28) translate(-58%,-26%)}65%{transform:translate(9vw,-7vh) scale(.82) translate(-58%,-26%)}85%{transform:translate(-58%,-26%)}100%{transform:none}}@keyframes hkhb{0%{transform:translate(-46vw,-38vh) scale(.28) translate(-58%,-26%)}65%{transform:translate(-9vw,-7vh) scale(.82) translate(-58%,-26%)}85%{transform:translate(-58%,-26%)}100%{transform:none}}@keyframes hkp{100%{transform:translateY(-16%)}}@keyframes hku{0%{transform:translateY(70%) scale(.5);opacity:0}30%{opacity:1}100%{transform:none}}@keyframes hkt{0%{transform:translateY(0) rotate(-3deg)}100%{transform:translateY(-7%) rotate(3deg)}}@keyframes hki{50%{transform:scale(1.03,.97)}}@keyframes hky{25%{transform:rotate(-6deg)}75%{transform:rotate(6deg)}}@keyframes hkg{0%{transform:scale(.4)}100%{transform:none}}.hkb.still *{animation:none!important}'
    // 問題の箱の上に出す、かぎの付いた宝箱
    + '.hk-k{display:flex;align-items:center;justify-content:center;gap:12px;margin:0 auto 6px}.hk-k>i{position:relative;display:block;width:108px;height:94px;flex:none}.hk-k>i>img{width:100%;height:100%;object-fit:contain}.hk-k>i>u{position:absolute;left:50%;top:67.8%;transform:translate(-50%,-50%);color:#2b2340;font:900 18px/1 system-ui,sans-serif;text-decoration:none}.hk-k b{font-size:19px;text-align:left}@media(max-height:560px){.hk-k{position:absolute;left:50%;top:6px;transform:translateX(-50%);z-index:2;margin:0;width:max-content;max-width:46%}.qd .panel:has(>.hk-k){position:relative;padding-bottom:12px}.qd .panel:has(.chb)>.hk-k{display:none}.hk-k>i{width:60px;height:52px}.hk-k>i>u{font-size:11px}.hk-k b{font-size:15px}}';
  if (typeof document !== 'undefined') { var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  root.Aida = { make: make }; if (typeof module !== 'undefined') module.exports = root.Aida;
})(typeof window === 'undefined' ? globalThis : window);
