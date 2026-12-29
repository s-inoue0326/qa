// 変形：立っているレールルが、目の前で 新幹線や飛行機に変わる（本人 12-29「さっきの新幹線ロボを飛行機に変形させて」）。約2秒
//  var h = TochiHenkei.make({ T3, scene, mat, part: norimono.glb の部品, to: 変わった後の物（THREE の入れ物の並び。変わるまで かくす）, still, snd })
//  h.tick(dt, x, y, z, 向き)＝毎コマ。h.on＝変わっている間、h.near＝カメラの寄り（1＝近い、0＝いつもの所）
(function (root) {
  'use strict';
  var SEC = 2.3, HEN = 1.15, N = 14;                                            // 立つ→しゃがむ→跳ぶ→HEN で入れかわる→つぶが 散る
  function make(o) {
    var T3 = o.T3, p = o.part || {}, g = new T3.Group(), own = [], t = 0, h = { on: true, near: 1 }, COL = ['#ffffff', '#5b3fa0', '#ff9a3c', '#ffd84d', '#ff6f8f'], bits, i, m4 = new T3.Matrix4(), q4 = new T3.Quaternion(), v = new T3.Vector3(), s3 = new T3.Vector3(), ax = new T3.Vector3(0.5, 0.7, 0.4).normalize(), c = new T3.Color(), sw = false;
    function add(k, x, y, z) { if (!p[k]) return; var e = new T3.Mesh(p[k].g, o.mat); e.applyMatrix4(p[k].m); e.position.set(x, y, z); g.add(e); } add('sinkansen_robo', 0, 0, 0); add('sinkansen_arm_l', 0.598, 0.924, 0.036); add('sinkansen_arm_r', -0.598, 0.924, 0.036); o.scene.add(g);
    var bg = new T3.BoxGeometry(0.34, 0.34, 0.34), bm = new T3.MeshLambertMaterial(); own.push(bg, bm); bits = new T3.InstancedMesh(bg, bm, N); bits.frustumCulled = false; bits.visible = false; for (i = 0; i < N; i++) bits.setColorAt(i, c.set(COL[i % 5])); o.scene.add(bits); o.to.forEach(function (e) { e.visible = false; });
    h.tick = function (dt, x, y, z, yaw, cy) {
      if (!h.on) return; t += dt; var u = Math.min(1, t / HEN), j = Math.max(0, (u - 0.45) / 0.55), sq = u > 0.25 && u < 0.45 ? Math.sin((u - 0.25) / 0.2 * Math.PI) * 0.22 : 0;
      g.position.set(x, y + (o.still ? 0 : Math.sin(j * Math.PI / 2) * 1.1), z); g.rotation.y = yaw + (cy == null ? Math.PI : cy - yaw) * (1 - j) + (o.still ? 0 : j * j * Math.PI * 2); g.scale.set(1 + sq, 1 - sq, 1 + sq); if (j > 0.8) g.scale.multiplyScalar(1 - (j - 0.8) * 2.5);
      if (t > HEN && !sw) { sw = true; g.visible = false; bits.visible = !o.still; o.to.forEach(function (e) { e.visible = true; }); if (o.snd) o.snd('big'); }
      if (sw) { var k = (t - HEN) / (SEC - HEN), w = 1 + Math.sin(Math.min(1, k * 2.2) * Math.PI) * 0.22; o.to.forEach(function (e) { e.scale.setScalar(o.still ? 1 : w); }); for (i = 0; i < N; i++) { var a = i / N * Math.PI * 2, r = 0.8 + k * 2.6; m4.compose(v.set(x + Math.cos(a) * r, y + 0.9 + Math.sin(i * 2.4) * 0.5 + k * 1.2 - k * k * 2, z + Math.sin(a) * r), q4.setFromAxisAngle(ax, k * 5 + i), s3.setScalar(Math.max(0.001, 1 - k))); bits.setMatrixAt(i, m4); } bits.instanceMatrix.needsUpdate = true; }
      h.near = t < HEN ? 1 : Math.max(0, 1 - (t - HEN) / (SEC - HEN)); if (t >= SEC) { h.on = false; h.near = 0; bits.visible = false; o.to.forEach(function (e) { e.scale.setScalar(1); }); }
    };
    h.close = function () { o.scene.remove(g, bits); own.forEach(function (e) { e.dispose(); }); bits.dispose(); }; return h;
  }
  root.TochiHenkei = { make: make, SEC: SEC }; if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiHenkei;
})(typeof window !== 'undefined' ? window : globalThis);
