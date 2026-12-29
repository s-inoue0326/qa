// 町の「世界の とびら」：大きい門。はなれている時は とびらが しまり、近づくと開いて、きょうの世界が見える（本人 2026-12-29「子供たちは変わったことに気づいていないので、もうちょっとわかりやすく」）
//   絵は img/map/mon.webp（作り方は project-files の 立体のマップ/作り方/mon.py・mon_atlas.py）。中に見えるのは、遊びの見出しの絵 mini/img/<id>.webp。読めるまでは 前の門のまま
//   Mon.draw(g, X, Y, B, o)（返す物が関数なら、ほかの物の後に呼ぶ＝矢じるし） … X,Y＝足もとの点、B＝1マスの点の数。o＝{ time, still 動きを止める, far 主人公までのマスの数, id きょうの世界, yaji ピンクの矢じるし（はじめて入るまで。黄色は「次の目的」の印）}
(function (root) {
  'use strict';
  var A = null, on = null, pic = {}, open = 0, last = 0, NEAR = 3.3;
  function load(v) { return on || (on = fetch('img/map/mon.json' + v).then(function (r) { if (!r.ok) throw new Error('mon'); return r.json(); }).then(function (j) { return new Promise(function (ok, ng) { var i = new Image(); i.onload = function () { j.img = i; A = j; ok(true); }; i.onerror = ng; i.src = 'img/map/mon.webp' + v; }); }).catch(function (e) { console.error(e); setTimeout(function () { on = null; }, 60000); return false; })); }
  function se(id, v) { if (!id) return null; if (!pic[id]) { pic[id] = new Image(); pic[id].src = 'mini/img/' + id + '.webp' + v; } return pic[id].complete && pic[id].naturalWidth ? pic[id] : null; }
  function put(g, k, X, Y, B, dy) { var q = A.s[k], z = B / A.px * (q[6] || 1); g.drawImage(A.img, q[0], q[1], q[2], q[3], X - q[4] * z, Y - q[5] * z + (dy || 0) * B, q[2] * z, q[3] * z); }
  function kage(g, X, Y, B) { if (A) { g.globalAlpha = 0.6; put(g, 'mon~', X, Y, B); g.globalAlpha = 1; } }
  function draw(g, X, Y, B, o) {
    if (!A) return false; var dt = Math.min(0.05, Math.max(0, o.time - last)), t = o.time, far = o.far > NEAR; last = o.time;
    open = o.still ? (far ? 0 : 1) : Math.max(0, Math.min(1, open + (far ? -dt : dt) * 1.8));
    var peek = far && !open && !o.still && t % 5 < 0.9 ? Math.sin(t % 5 / 0.9 * Math.PI) * 0.3 : 0, e = Math.max(peek, open * open * (3 - 2 * open)), n = Math.round(e * 5), p = se(o.id, o.v);   // しまっている間も、ときどき すきまが あく（動く物は目に入る）
    var B0 = B; B *= 0.9; kage(g, X, Y, B);   // 0.9＝とびらの前に立った時に、門の上まで画面に入る大きさ
    var w = B * 1.02, y0 = Y - B * 0.5, y1 = Y - B * 1.55, h = B * 1.2; g.save(); g.beginPath(); g.moveTo(X - w, y0); g.lineTo(X - w, y1); g.ellipse(X, y1, w, h, 0, Math.PI, 0); g.lineTo(X + w, y0); g.closePath(); g.clip(); g.fillStyle = '#bfe9ff'; g.fillRect(X - w, y1 - h, w * 2, y0 - y1 + h);
    if (p) { var H = y0 - y1 + h, z = H / p.naturalHeight * 1.06, W = p.naturalWidth * z, m = Math.max(0, W / 2 - w), s = o.still ? 0 : Math.sin(t * 0.35) * m * 0.7; g.drawImage(p, X - W / 2 + s, y1 - h - H * 0.03, W, H * 1.06); }
    g.strokeStyle = 'rgba(30,20,80,.16)'; for (var i = 1; i < 4; i++) { g.lineWidth = B * 0.13 * i; g.beginPath(); g.moveTo(X - w, y0); g.lineTo(X - w, y1); g.ellipse(X, y1, w, h, 0, Math.PI, 0); g.lineTo(X + w, y0); g.stroke(); } g.restore();   // わくの内がわの影
    put(g, 'mon', X, Y, B); put(g, 'monto' + n, X, Y, B);
    [['mon_mori', 1.72, -2.1, 0]].forEach(function (q) { put(g, q[0], X + q[1] * B, Y + q[2] * B, B, 0.45 + (o.still ? 0 : Math.sin(t * 1.5 + q[3]) * 0.12)); });
    if (o.yaji && open < 0.3) return function () { var B = B0, X1 = Math.max(B * 0.5, Math.min(g.canvas.width - B * 1.5, X)), yy = Math.max(B * 0.6, Y - B * 2.4) +   /* 門が画面の外でも、いちばん近い はしに出す（上に外れている時は 上向き） */ B * (o.still ? 0 : Math.abs(Math.sin(t * 3.2)) * 0.2), q = B * 0.3, u = Y - B * 2.4 < B * 0.6; if (u) yy -= q * 0.65; g.fillStyle = '#ff6fae'; g.strokeStyle = '#6b1442'; g.lineWidth = B * 0.06; g.lineJoin = 'round'; g.beginPath(); if (u) { g.moveTo(X1 - q, yy + q * 0.65); g.lineTo(X1 + q, yy + q * 0.65); g.lineTo(X1, yy - q * 0.65); } else { g.moveTo(X1 - q, yy - q * 1.3); g.lineTo(X1 + q, yy - q * 1.3); g.lineTo(X1, yy); } g.closePath(); g.stroke(); g.fill(); };
    return true;
  }
  // きょうの世界（一覧の いちばん上の とびらと同じ物。選ぶのは mini/susume.js の kyou だけ）
  function kyou(s, day) { if (!root.Susume || !root.Tobira) return ''; var m = s.asoS = s.asoS || {}; if (m.d !== day) Susume.kyou(m, s.aso || {}, day); return m.id || ''; }
  root.Mon = { load: load, draw: draw, kyou: kyou, se: se, on: function () { return !!A; }, akari: function () { return open; } };
})(window);
