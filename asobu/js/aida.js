// 3Dの遊びの「問題の間」（本人 2026-12-29「3D のゲームは時間が長くなり問題を解く機会が減ります」）。
// 歩く遊び（家・島・海・ほしぞら・火山・にっぽん・せかい・町・グライダー・雪だるま）で、問題に答えない時間が R.aida.sec 秒（遊んでいる秒）続いたら、モンスターが1問を持って来る。冒険の地図の「1分ルール」（rules.json の meet.hw.sec）と同じ考え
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
    var K = o.K, t = 0, sum = 0, n = 0, gap = 0, was = Math.min(o.ago(), 0.01), next = K.grace, calm = 0, on = false, off = false, A;
    function put() { if (sum >= 1 || n) { o.stat(o.id, sum, n, gap); sum = n = gap = 0; } }
    async function go() {
      on = true; var im = '', d = null, r = null, e;
      try {
        im = o.img(); d = document.createElement('div'); d.className = 'aid noruby novb' + (o.still ? ' still' : ''); d.innerHTML = '<div><img alt=""><b>もんだいを<br>もってきたよ！</b></div>'; d.querySelector('img').src = im; document.body.appendChild(d); o.sound('charge'); o.say('もんだいを もってきたよ！');
        await new Promise(function (ok) { setTimeout(ok, 2400); }); d.remove(); d = null; if (off) return; r = await o.ask();
      } catch (x) { console.error(x); } finally { if (d) d.remove(); on = false; calm = 0; next = t + (r && !r.quit ? 0 : r ? K.again : K.none); put(); } return r;
    }
    return A = {
      tick: function (dt, free) {
        if (off) return false; if (on) return true; t += dt; sum += dt; var a = o.ago(), g = Math.min(a, t); if (a < was) n++; was = a; gap = Math.max(gap, g); if (sum > 30) put();
        calm = free ? calm + dt : 0; if (a < K.sec || t < next || calm < K.calm) return false; if (!o.can()) { next = t + K.none; return false; } go(); return true;
      },
      // 扉・宝箱など、進む所の1問。モンスターは出ず、すぐ問題が出る。返す物は { ok }・もどったら { quit }・出せる問題が無い（や、もう出ている）時は null。null の時は、そのまま通してよい。答えたばかり（again 秒以内）も null（続けて2問にならないように）
      now: async function () {
        if (off || on || o.ago() < K.again || !o.can()) return null; on = true; var r = null;
        try { r = await o.ask(); } catch (x) { console.error(x); } finally { on = false; calm = 0; if (r && r.quit) next = Math.max(next, t + K.again); put(); } return r || null;
      },
      end: function () { off = true; put(); }, get on() { return on; }
    };
  }
  var CSS = '.aid{position:fixed;inset:0;z-index:89;display:grid;place-items:center;background:rgba(20,14,40,.35);touch-action:none}.aid>div{display:flex;flex-direction:column-reverse;align-items:center;gap:6px;animation:aid .55s cubic-bezier(.2,1.5,.4,1)}.aid img{width:min(66vmin,400px);height:min(66vmin,400px);margin:-9vmin 0 -6vmin;object-fit:contain;filter:drop-shadow(0 8px 6px rgba(20,14,40,.45))}.aid b{position:relative;z-index:1;padding:10px 22px;text-align:center;font:800 24px/1.45 "Hiragino Maru Gothic ProN","Hiragino Sans","BIZ UDPGothic","Noto Sans JP",system-ui,sans-serif;color:#2b2340;background:#fff8e6;border:4px solid #4a3a2a;border-radius:18px}.aid b:after{content:"";position:absolute;left:50%;bottom:-13px;width:18px;height:18px;margin-left:-11px;background:#fff8e6;border:solid #4a3a2a;border-width:0 4px 4px 0;transform:rotate(45deg)}.aid.still>div{animation:none}@keyframes aid{from{transform:translateY(60vh) scale(.6)}to{transform:none}}';
  if (typeof document !== 'undefined') { var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  root.Aida = { make: make }; if (typeof module !== 'undefined') module.exports = root.Aida;
})(typeof window === 'undefined' ? globalThis : window);
