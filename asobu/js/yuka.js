// 床の絵：遊びが始まる場所の床に「何をするか」を 絵と短いひらがなで書く（本人の依頼 2026-12-28「スタート位置の床にゲームの内容を書く」）
//   var m = Yuka.make(THREE, { e: ['ball', 'pins'], t: 'ころがして たおそう' }, 幅, { row: 横1行にする, deep: 奥へ のばす倍率, stand: 立てる });
//   m … 平らに寝た板（手前＝+z が下。位置と向きは 遊びの側で決める）。m.set({ e, t }) で中身を変える。m.free() で片づける
//   e … 絵の名前2〜3こ（間に矢印が付く）。js/annai.js の MONO と、下の KI。無い絵は KI に足す（まん中が 0,0、だいたい 50×50）
//   t … ひらがな・カタカナ・数字で12文字まで（空白は数えない）。答え・きまりの中身は書かない。声は 今までの案内と 読み上げボタン（床の絵は しゃべらない）
(function (root) {
  'use strict';
  var L = 'stroke="#2b2340" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  function rect(x, y, w, h, c, r) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 0) + '" fill="' + c + '" ' + L + '/>'; }
  function circ(x, y, r, c) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '" ' + L + '/>'; }
  function path(d, c) { return '<path d="' + d + '" fill="' + c + '" ' + L + '/>'; }
  var KI = {
    hand: '<g transform="translate(-24 -26)">' + path('M17 34V9a5 5 0 0 1 10 0v17l12 3c4 1 6 4 5 8l-3 13c-1 4-4 6-8 6H22c-3 0-5-1-7-4L5 38c-2-4 3-8 7-5z', '#fff') + '</g>',
    flick: '<g transform="translate(-34 -18)">' + path('M17 34V9a5 5 0 0 1 10 0v17l12 3c4 1 6 4 5 8l-3 13c-1 4-4 6-8 6H22c-3 0-5-1-7-4L5 38c-2-4 3-8 7-5z', '#fff') + '</g>' + path('M20 24V-8H12L25-26 38-8H30V24z', '#ff8a1f'),
    dig: rect(-3, -28, 6, 32, '#c98a4b', 2) + path('M-11-30h22v7h-22z', '#c98a4b') + path('M-13 2h26v10q0 12-13 17-13-5-13-17z', '#c9d3e0'),
    gem: path('M-24-6-12-22h24L24-6 0 24z', '#ffd84a') + '<path d="M-24-6h48M-8-6 0 24 8-6 0-22z" fill="none" stroke="#2b2340" stroke-width="2.4" stroke-linejoin="round"/>',
    nuri: path('M-26-6q-4-16 10-16 4-10 14-4 12-6 14 6 16 0 12 14 8 10-6 14-4 14-16 8-12 8-16-4-16 0-12-18z', '#ff8a1f'),
    train: rect(-28, -4, 50, 20, '#3a62d8', 4) + rect(4, -24, 20, 24, '#ffcf4a', 3) + rect(-20, -18, 9, 14, '#2b2340', 1) + circ(-16, 18, 7, '#fff') + circ(12, 18, 7, '#fff'),
    shop: rect(-22, -6, 44, 30, '#fff8e6', 2) + path('M-28-6-22-24h44l6 18z', '#ff5a4d') + rect(-6, 4, 14, 20, '#58b7f2', 1),
    link: '<path d="M-24 10 0-12 24 10" fill="none" stroke="#ff2e88" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>' + circ(-24, 10, 13, '#ff8a1f') + circ(0, -12, 13, '#ff8a1f') + circ(24, 10, 13, '#ff8a1f'),
    tuti: '<g transform="rotate(28)">' + rect(-4, -8, 8, 36, '#c98a4b', 2) + rect(-21, -26, 42, 20, '#c9d3e0', 4) + rect(-21, -26, 9, 20, '#ffd84a', 3) + rect(12, -26, 9, 20, '#ffd84a', 3) + '</g>',
    ken: '<g transform="rotate(45)">' + path('M-7 8V-24L0-34 7-24V8z', '#bfeeff') + rect(-15, 6, 30, 7, '#ffd84a', 3) + rect(-4, 13, 8, 14, '#7b4bd0', 2) + '</g>', tate: path('M-22-20 0-26 22-20V2Q18 18 0 28-18 18-22 2z', '#ffd84a') + path('M-14-13 0-17 14-13V1Q11 11 0 18-11 11-14 1z', '#3f6fe8'),
    hosi: '<path d="M8-8 28-28M0-14 14-30M14 0 30-14" stroke="#ffd84a" stroke-width="6" stroke-linecap="round"/>' + path('M-18-6-4-14 12-4 14 12 0 24-18 18-24 6z', '#4fb4ff'), sippo: path('M-28 14Q-10 26 10 12T22-16L30-28 12-26Q14-8 0-2T-28-6z', '#3fbf8a') + path('M12-26 30-32 28-14z', '#ff8a3d'),
    hitomi: path('M-30 0Q0-32 30 0 0 32-30 0z', '#f6e9ff') + circ(0, 0, 13, '#c04be0') + rect(-3, -11, 6, 22, '#1e1238', 3),
    cake: path('M-26 0h52v22h-52z', '#ffd98a') + path('M-26-8h52v12q-6 8-13 0-6 8-13 0-6 8-13 0-6 8-13 0z', '#fff') + circ(0, -17, 9, '#ff5a4d'),
    tasu: '<path d="M-22 0h44" stroke="#ff2e88" stroke-width="10" stroke-linecap="round"/>' + circ(-20, 0, 16, '#6fd08c') + circ(20, 0, 16, '#58b7f2') + '<path d="M-6 0H6M0-6V6" stroke="#2b2340" stroke-width="4" stroke-linecap="round"/>',
    onaji: '<path d="M-16-8h32M-16 8h32" stroke="#2b2340" stroke-width="15" stroke-linecap="round"/><path d="M-16-8h32M-16 8h32" stroke="#ffd84a" stroke-width="8" stroke-linecap="round"/>',
    narabi: circ(-26, 0, 10, '#58b7f2') + path('M0-13 12 9H-12z', '#ff5a4d') + circ(26, 0, 10, '#58b7f2'), hatena: rect(-22, -24, 44, 48, '#fff', 8) + '<path d="M-8-8q0-9 8-9t8 8q0 5-5 8-3 2-3 6" fill="none" stroke="#ff5a1f" stroke-width="6.5" stroke-linecap="round"/><circle cy="15" r="4" fill="#ff5a1f"/>',
    mail: rect(-26, -17, 52, 34, '#fff', 4) + '<path d="M-24-15 0 5 24-15" fill="none" ' + L + '/>' + circ(0, 4, 5, '#ff5a4d'), shima: path('M-28 6h56l-8 16h-40z', '#f3dfa6') + path('M-24-4h48v10h-48z', '#7ccf5a') + '<path d="M8-6v-20" ' + L + '/>' + path('M8-26h16l-4 6 4 6H8z', '#ff5a4d'),
    chikyu: circ(0, 0, 28, '#4db3ec') + '<path d="M-3 -27h3v3H-3zM-12 -24h18v3H-12zM-18 -21h24v3H-18zM-21 -18h27v3H-21zM-21 -15h24v3H-21zM-24 -12h3v3H-24zM-18 -12h18v3H-18zM-24 -9h3v3H-24zM-18 -9h6v3H-18zM-9 -9h6v3H-9zM-27 -6h3v3H-27zM-6 -6h3v3H-6zM0 -6h3v3H0zM-27 -3h3v3H-27zM-9 -3h3v3H-9zM-27 0h3v3H-27zM-6 0h3v3H-6zM9 0h3v3H9zM-27 3h3v3H-27zM3 3h3v3H3zM12 3h3v3H12zM3 6h6v3H3zM-24 9h3v3H-24zM0 9h15v3H0zM0 12h15v3H0zM-6 24h9v3H-6z" fill="#7ccb62"/>' + '<circle r="28" fill="none" ' + L + '/>',
    seiza: '<path d="M-22 12-8 2 2 8 12-8 24-4" fill="none" stroke="#6a78d0" stroke-width="4"/><g fill="#ffd34a" stroke="#b8860b" stroke-width="1.500"><circle cx="-22" cy="12" r="6"/><circle cx="-8" cy="2" r="4.500"/><circle cx="2" cy="8" r="4.500"/><circle cx="12" cy="-8" r="7"/><circle cx="24" cy="-4" r="4.500"/></g>',
    kazan: path('M-28 24-9-10H9L28 24z', '#8a6f66') + path('M-9-10H9L13-2 6 6 0-1-7 8-13-2z', '#ff7a1e') + '<path d="M-4-14-8-26M4-14 8-26M0-15V-28" stroke="#ff5a1f" stroke-width="5" stroke-linecap="round"/>',
    kigou: rect(-26, -26, 52, 52, '#fff', 8) + '<path d="M0-19V-9M-17-8H17M-7-7 14 18M7-7-14 18" fill="none" stroke="#2b2340" stroke-width="6"/>',
    happa: '<path d="M0 24V-6" stroke="#58a94a" stroke-width="6" stroke-linecap="round"/><path d="M0 8C-16 10-24 0-24-12-10-13 0-6 0 8z" fill="#7cc75b"/><path d="M0-2C15-2 24-11 24-24 10-24 0-16 0-2z" fill="#4fae48"/>',
    nihon: '<path d="M8 -28h2v2H8zM26 -28h2v2H26zM10 -26h2v2H10zM8 -24h8v2H8zM8 -22h12v2H8zM4 -20h12v2H4zM10 -18h4v2H10zM4 -16h4v2H4zM4 -14h2v2H4zM4 -12h4v2H4zM4 -10h6v2H4zM4 -8h6v2H4zM4 -6h4v2H4zM2 -4h6v2H2zM0 -2h6v2H0zM-6 0h2v2H-6zM-2 0h8v2H-2zM-6 2h12v2H-6zM-8 4h14v2H-8zM-16 6h22v2H-16zM-18 8h12v2H-18zM-4 8h6v2H-4zM-22 10h6v2H-22zM-14 10h2v2H-14zM-10 10h6v2H-10zM-26 12h2v2H-26zM-16 12h4v2H-16zM-10 12h2v2H-10zM-26 14h12v2H-26zM-22 16h2v2H-22zM-24 18h4v2H-24zM-24 20h4v2H-24zM-24 24h2v2H-24z" fill="#7ccf5a" stroke="#2b2340" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/>',
    fusen: circ(0, -8, 17, '#ff6fa8') + '<path d="M0 9q8 8-2 18" fill="none" ' + L + '/>', kori: path('M-20-12 0-24 20-12v24L0 24-20 12z', '#bfe9ff') + '<path d="M-20-12 0 0 20-12M0 0v24" fill="none" stroke="#2b2340" stroke-width="2.4"/>',
    daruma: circ(0, 10, 16, '#fff') + circ(0, -14, 11, '#fff') + '<circle cx="-4" cy="-16" r="1.9"/><circle cx="4" cy="-16" r="1.9"/><path d="M-9-4H9" stroke="#ff5a4d" stroke-width="5" stroke-linecap="round"/>',
    // 3Dの島
    kami: rect(-20, -27, 40, 54, '#fff', 3) + '<path d="M-11-15h22M-11-4h22M-11 7h12" stroke="#58b7f2" stroke-width="5" stroke-linecap="round"/>' + '<g transform="rotate(38 14 14)">' + rect(9, -12, 10, 30, '#ffb347', 1) + path('M9 18h10l-5 11z', '#fff6dc') + '</g>',
    ita: '<g transform="rotate(-12)">' + rect(-30, -12, 60, 20, '#ff9f6b', 3) + '<path d="M-10-12v20M10-12v20" ' + L + '/></g>',
    ishi: rect(-34, 4, 20, 16, '#dfe6f5', 5) + rect(-10, -6, 20, 16, '#dfe6f5', 5) + rect(14, -16, 20, 16, '#ffd84d', 5),
    yajiru: rect(-25, -25, 50, 50, '#8fd0ff', 9) + path('M0-17 16 0H7v16H-7V0h-9z', '#fff'),
    kame: circ(24, -4, 9, '#a8e07a') + '<circle cx="27" cy="-6" r="2" fill="#2b2340"/>' + rect(-20, 8, 11, 12, '#a8e07a', 4) + rect(6, 8, 11, 12, '#a8e07a', 4) + path('M-26 10q0-28 24-28t22 28z', '#3fae63') + '<path d="M-10-14 -8 9M8-14 6 9" ' + L + '/>',
    moyou: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return rect(-25 + i % 3 * 17, -25 + Math.floor(i / 3) * 17, 16, 16, [0, 1, 4, 5, 8].indexOf(i) >= 0 ? '#ff7fb0' : '#fff', 3); }).join(''),
    kagami: '<ellipse cx="0" cy="-5" rx="19" ry="23" fill="#d5f1ff" stroke="#8a4fd0" stroke-width="6"/><path d="M-8-14 4-20M-10-2 8-12" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' + rect(-5, 18, 10, 14, '#8a4fd0', 3),
    mawasu: '<g fill="none" stroke-linecap="round"><path d="M-20 8A21 21 0 1 1 6 20" stroke="#2b2340" stroke-width="15"/><path d="M-20 8A21 21 0 1 1 6 20" stroke="#ffd84a" stroke-width="8"/></g>' + path('M14 8-6 20 12 33z', '#ffd84a'),
    tenbin: '<path d="M0-22v42M-26-14h52" fill="none" stroke="#2b2340" stroke-width="7" stroke-linecap="round"/>' + path('M-38-2h24q0 14-12 14t-12-14z', '#ffcf4a') + path('M14-2h24q0 14-12 14t-12-14z', '#ffcf4a') + '<path d="M-26-14v12M26-14v12" ' + L + '/>' + rect(-16, 20, 32, 8, '#c98a4b', 3),
    iwa: path('M-28 20-22-8-4-22 16-14 28 8 24 20z', '#a89fb6') + '<path d="M-8-8 2 2-2 14" fill="none" ' + L + '/>',
    tumi: rect(-28, 2, 24, 24, '#3f8ff0', 3) + rect(-4, 2, 24, 24, '#3f8ff0', 3) + rect(-28, -22, 24, 24, '#c4e9ff', 3),
    suzu: path('M-24 14q6-4 6-16 0-20 18-20t18 20q0 12 6 16z', '#ffd84a') + circ(0, 20, 6, '#ff8a1f') + '<path d="M-30-14q-5 8 0 16M30-14q5 8 0 16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    hone: '<g transform="rotate(-28)">' + path('M-18-6H18q0-11 9-9 8 3 3 11 0 2 0 8 5 9-3 11-9 2-9-9h-36q0 11-9 9-8-2-3-11 0-6 0-8-5-8 3-11 9-2 9 9z', '#fffaf0') + '</g>',
    tokei: circ(0, 0, 26, '#fff') + '<path d="M0-20v4M20 0h-4M0 20v-4M-20 0h4" ' + L + '/><path d="M0 0 11-7" stroke="#ff6b5e" stroke-width="7" stroke-linecap="round"/><path d="M0 0V-16" stroke="#3e6fd8" stroke-width="5" stroke-linecap="round"/>',
    raptor: path('M-34 2-10-6-4-24H20q6 0 6 6v6H8v8q8 10 0 20v10H-2V14l-8 0v8h-9V10z', '#ff9a4d') + '<circle cx="10" cy="-17" r="2.6" fill="#2b2340"/>',
    su: circ(-9, -2, 11, '#fff6e4') + circ(9, -2, 11, '#fff6e4') + path('M-32 2h64q-4 22-32 22T-32 2z', '#c08a52') + '<path d="M-20 10 -8 18M20 10 8 18M-4 8h12" ' + L + '/>',
    tamago: '<ellipse cx="0" cy="2" rx="20" ry="26" fill="#fff6e4" ' + L + '/><circle cx="-7" cy="-6" r="5" fill="#8fd0ff"/><circle cx="8" cy="4" r="5" fill="#8fd0ff"/><circle cx="-6" cy="14" r="5" fill="#8fd0ff"/>',
    hasi: '<path d="M-20-28v56M20-28v56" stroke="#5aa8ff" stroke-width="12" stroke-linecap="round"/>' + rect(-26, -7, 52, 14, '#ffcf4a', 4),
    ahiru: path('M-28 2q8 4 16-2-6-24 10-24 14 0 14 12 0 6-4 9 18 0 18 10 0 14-26 14T-28 2z', '#ffd23d') + path('M12-14h14l-4 8H12z', '#ff8a1f') + '<circle cx="3" cy="-14" r="2.6" fill="#2b2340"/>',
    hako: rect(-26, -4, 52, 26, '#c98a4b', 3) + path('M-26-4q0-18 14-18h24q14 0 14 18z', '#e0a257') + rect(-7, -9, 14, 15, '#ffd84a', 3),
    kai: path('M0 20-28-4q2-20 14-14 4-10 14-6 10-4 14 6 12-6 14 14z', '#ff9fb8') + '<path d="M0 20-14-18M0 20V-24M0 20 14-18" fill="none" ' + L + '/>'
  };
  var MARU = { jump: 1, fast: 1, check: 1, play: 1 };   // 白い印は オレンジの丸の上に
  function svgOf(k) { var M = root.Annai && root.Annai.MONO || {}, s = KI[k] || M[k] || ''; return MARU[k] && !KI[k] ? circ(0, 0, 23, '#ff8a1f') + s : s; }
  var FONT = '"Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif', pics = {};
  function pic(k) { return pics[k] || (pics[k] = new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="-40 -40 80 80">' + svgOf(k) + '</svg>'); })); }
  function text(g, t, x, y, px, max) { g.font = '900 ' + px + 'px ' + FONT; var w = g.measureText(t).width; if (w > max) { px = Math.floor(px * max / w); g.font = '900 ' + px + 'px ' + FONT; w = max; } g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = px * 0.24; g.strokeStyle = '#2b2340'; g.strokeText(t, x, y); g.fillStyle = '#fff'; g.fillText(t, x, y); return w; }
  function arrow(g, x, y, s) { g.beginPath(); [[-1, -0.35], [0.1, -0.35], [0.1, -0.95], [1, 0], [0.1, 0.95], [0.1, 0.35], [-1, 0.35]].forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](x + p[0] * s, y + p[1] * s); }); g.closePath(); g.lineJoin = 'round'; g.lineWidth = s * 0.5; g.strokeStyle = '#2b2340'; g.stroke(); g.fillStyle = '#ffd84a'; g.fill(); }
  function make(T, o, w, q) {
    q = q || {}; var W = 1024, H = q.row ? 168 : 400, cv = document.createElement('canvas'), g = cv.getContext('2d'), tx, m, no = 0; cv.width = W; cv.height = H;
    tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
    var geo = new T.PlaneGeometry(w, w * H / W * (q.deep || 1)); if (!q.stand) geo.rotateX(-Math.PI / 2);
    m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.renderOrder = 1; m.visible = false;
    m.set = function (o) {
      var key = JSON.stringify(o), my; if (m.key === key) return m; m.key = key; my = ++no; if (!o) { m.visible = false; return m; }
      Promise.all(o.e.map(pic)).then(function (l) {
        if (my !== no) return; g.clearRect(0, 0, W, H); g.beginPath(); var r = 46, p = 9; g.moveTo(p + r, p); g.arcTo(W - p, p, W - p, H - p, r); g.arcTo(W - p, H - p, p, H - p, r); g.arcTo(p, H - p, p, p, r); g.arcTo(p, p, W - p, p, r); g.closePath(); g.fillStyle = 'rgba(38,52,120,.62)'; g.fill(); g.lineWidth = 11; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke(); var n = l.length, s = q.row ? 142 : 226, gap = q.row ? 62 : 118, all = n * s + (n - 1) * gap, x, y = q.row ? H / 2 : 118, tw = 0, i;
        if (q.row) { g.font = '900 100px ' + FONT; tw = Math.min(g.measureText(o.t).width, W - all - 76); } x = (W - all - (q.row ? tw + 26 : 0)) / 2;
        for (i = 0; i < n; i++) { if (l[i]) g.drawImage(l[i], x, y - s / 2, s, s); x += s; if (i < n - 1) { arrow(g, x + gap / 2, y, gap * 0.27); x += gap; } }
        if (q.row) text(g, o.t, x + 26, y + 4, 100, tw); else { g.font = '900 118px ' + FONT; tw = Math.min(g.measureText(o.t).width, W - 50); text(g, o.t, (W - tw) / 2, 316, 118, W - 50); }
        tx.needsUpdate = true; m.visible = true;
      }); return m;
    };
    m.free = function () { no++; if (m.parent) m.parent.remove(m); geo.dispose(); tx.dispose(); m.material.dispose(); };
    return m.set(o);
  }
  root.Yuka = { make: make, KI: KI, has: function (k) { return !!svgOf(k); } }; if (typeof module !== 'undefined') module.exports = root.Yuka;
})(typeof window === 'undefined' ? globalThis : window);
