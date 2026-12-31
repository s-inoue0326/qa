// ドリフトを、曲がり道の手前で教える（本人 2026-12-30「カートのドリフトは全く使われてない、理解されてない感じ。使うように流してあげて」）
// 1人のレースだけ（1台で分ける対戦・2台の対戦・カップ戦では出さない）。レースは止めない。3つの場面で、押す所が光り、短い文と声が出る：
//   ① 曲がり道の手前「曲がりながら R を おしたまま！」 → ② すべっている間「そのまま！」 → ③ 火花が出たら「はなして！」 → 加速「ドリフト せいこう！」
// 出す決まり：加速まで DONE 回できた子には、もう出さない。1レースに MAX 回まで。押さないレースが2回つづいたら REST 日あける
// 記録（store の _dr）：{ n: 加速まで できた回数, t: すべった回数, r: 走ったレースの数, by: 教えた後に できたら1, ig: 押さなかったレースの数, nx: つぎに出す日 }。n・t・r は、教えなくなった後も数える（使われているかを、控えから確かめるため）
(function (root) {
  'use strict';
  var D = { DONE: 2, MAX: 4, REST: 3, CUR: 0.016, LONG: 26, SEE: 1.7 };
  function day(n) { var d = new Date(Date.now() + (n || 0) * 864e5); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  D.due = function (m, today) { return (m.n || 0) < D.DONE && !(m.nx > today); };
  // s から先が、LONG メートル以上つづく曲がり道か。左が 1、右が -1、ちがえば 0
  D.bend = function (T, s) { for (var q = 0, i = 0, sg = 0, c; i <= D.LONG; i += 2) { c = T.at(s + i).cur; if (Math.abs(c) < D.CUR || sg && (c > 0) !== (sg > 0)) return 0; sg = c > 0 ? 1 : -1; q += c; } return sg; };
  // E＝{ get(), set(m), hud() レースの画面, F ふりがな, small, voice(文) }
  D.make = function (E) {
    var M = {}, m = Object.assign({}, E.get()), on = false, st = '', shown = 0, dir = 0, t = 0, rest = 3, tried = false, told = {};
    function keep() { E.set(Object.assign({}, m)); }
    function put(k, h, say) {
      var H = E.hud(); if (!H) return; var p = H.querySelector('.rc-drt'); if (st === k) return; st = k; H.classList.remove('dl1', 'dl2', 'dl3', 'dl9', 'dll', 'dlr'); if (k) H.classList.add(k, dir > 0 ? 'dll' : 'dlr');
      if (!h) { if (p) p.remove(); return; } if (!p) { p = document.createElement('div'); p.className = 'rc-drt rc-out'; p.setAttribute('role', 'status'); H.appendChild(p); } p.innerHTML = E.F(h); if (say && (told[k] = (told[k] || 0) + 1) <= 2) E.voice(say);
    }
    M.start = function () { on = D.due(m, day()); st = ''; shown = 0; rest = 3; tried = false; m.r = (m.r || 0) + 1; keep(); };
    M.end = function () { if (on && shown && !tried) { m.ig = (m.ig || 0) + 1; if (m.ig % 2 === 0) m.nx = day(D.REST); } keep(); on = false; put('', ''); };
    M.event = function (e) {   // 自分の車の出来事だけ
      if (e.t === 'drift') { m.t = (m.t || 0) + 1; tried = true; }
      if (e.t === 'boost' && /^drift/.test(e.why)) { m.n = (m.n || 0) + 1; if (on) { m.by = 1; put('', ''); put('dl9', 'ドリフト成功《せいこう》！', 'ドリフト せいこう！'); t = 1.3; rest = 4; if (!D.due(m, day())) on = 'last'; } keep(); }
    };
    M.tick = function (g, dt) {
      if (!on) return; var k = g.me; if (st === 'dl9') { if ((t -= dt) <= 0) { put('', ''); if (on === 'last') on = false; } return; } if (on === 'last') return;
      if (k.drift) { dir = k.drift < 0 ? 1 : -1; return k.lv > 0 ? put('dl3', 'はなして！', 'はなして！') : put('dl2', 'そのまま！'); }
      if (st === 'dl2' || st === 'dl3') { put('', ''); rest = 3; }
      if (st === 'dl1') { if ((t -= dt) <= 0 || k.spin > 0) { put('', ''); rest = 5; } return; }
      if ((rest -= dt) > 0 || shown >= D.MAX || k.air || k.spin > 0 || k.boost > 0.3 || k.v < 16 || k.done) return;
      var b = D.bend(g.T, k.s + k.v * D.SEE); if (!b) return; dir = b; shown++; t = D.SEE + 2.2; put('dl1', '曲《ま》がりながら <b>R</b> を<small>押《お》したまま！</small>', 'まがりながら、アールを おしたまま');
    };
    return M;
  };
  root.RaceDrift = D; if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
