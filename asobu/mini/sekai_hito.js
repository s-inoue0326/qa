// せかい アイランドの村人：36か国に1人ずつ。近づくと、その国の言葉・読み方・日本語で あいさつする（本人の依頼 2026-12-28）
//  言葉の決まり：つづりと読みは 外務省「キッズ外務省 世界のあいさつ」が第一。そこに無い言葉は omniglot（ズールー語・チュイ語・マオリ語・マダガスカル語）、ニュージーランド政府の太平洋諸語の手引き（トクピシン）
//  公用語が いくつもある国は、その国で広く話される 地元の言葉を1つ（カナダは 英語とフランス語の両方）。読みのカタカナは 近い音で、本物の発音とは少しちがう
//  服は 国旗の色の ふだん着。民族衣装は、まちがえると失礼なので 作らない
(function (root) {
  'use strict';
  // 国の番号：[言葉の名前, 声の言語, あいさつ, 読み, 日本語, お礼, 読み, 服の色 上・下, かみの色, はだの色, かみの形（0 みじかい・1 ながい・2 おだんご・3 ぼうし）]
  var T = {
    1: ['日本語《にほんご》', 'ja', 'こんにちは', 'こんにちは', 'こんにちは', 'ありがとう', 'ありがとう', 'w', 'r', 'k', 0, 0], 2: ['中国語《ちゅうごくご》', 'zh', '你好', 'ニーハオ', 'こんにちは', '谢谢', 'シエシエ', 'r', 'k', 'k', 0, 2], 3: ['韓国語《かんこくご》', 'ko', '안녕하세요', 'アンニョンハセヨ', 'こんにちは', '감사합니다', 'カムサハムニダ', 'w', 'b', 'k', 0, 1], 4: ['モンゴル語《ご》', 'mn', 'Сайн байна уу?', 'サイン バイノー', 'こんにちは', 'Баярлалаа', 'バヤルララ', 'b', 'r', 'k', 1, 3],
    5: ['フィリピノ語《ご》', 'fil', 'Magandang hapon', 'マガンダン ハーポン', 'こんにちは', 'Salamat', 'サラーマット', 'b', 'r', 'k', 2, 1], 6: ['ベトナム語《ご》', 'vi', 'Xin chào', 'シン チャオ', 'こんにちは', 'Cảm ơn', 'カム オン', 'r', 'y', 'k', 1, 2], 7: ['タイ語《ご》', 'th', 'สวัสดี', 'サワッディー', 'こんにちは', 'ขอบคุณ', 'コープクン', 'b', 'w', 'k', 2, 0], 8: ['インドネシア語《ご》', 'id', 'Selamat siang', 'スラマッ シアン', 'こんにちは', 'Terima kasih', 'トゥリマ カシ', 'r', 'w', 'k', 2, 1],
    9: ['ヒンディー語《ご》', 'hi', 'नमस्ते', 'ナマステ', 'こんにちは', 'धन्यवाद', 'ダンニャワード', 'o', 'g', 'k', 2, 2], 10: ['アラビア語《ご》', 'ar', 'مرحباً', 'マルハバン', 'こんにちは', 'شكراً', 'シュクラン', 'g', 'w', 'k', 2, 0], 11: ['トルコ語《ご》', 'tr', 'Merhaba', 'メルハバ', 'こんにちは', 'Teşekkür ederim', 'テシェッキュル エデリム', 'r', 'k', 'n', 1, 1], 12: ['ロシア語《ご》', 'ru', 'Здравствуйте', 'ズドラーストヴィチェ', 'こんにちは', 'Спасибо', 'スパシーバ', 'b', 'r', 'y', 0, 3],
    13: ['ノルウェー語《ご》', 'nb', 'Hei', 'ハイ', 'こんにちは', 'Takk', 'タック', 'r', 'b', 'y', 0, 1], 14: ['英語《えいご》', 'en-GB', 'Hello', 'ハロー', 'こんにちは', 'Thank you', 'サンキュー', 'b', 'r', 'n', 0, 0], 15: ['フランス語《ご》', 'fr', 'Bonjour', 'ボンジュール', 'こんにちは', 'Merci', 'メルシー', 'b', 'w', 'N', 1, 1], 16: ['ドイツ語《ご》', 'de', 'Guten Tag', 'グーテン ターク', 'こんにちは', 'Danke schön', 'ダンケ シェーン', 'y', 'k', 'n', 0, 0],
    17: ['イタリア語《ご》', 'it', 'Buongiorno', 'ボンジョルノ', 'こんにちは', 'Grazie', 'グラッツィエ', 'g', 'r', 'N', 1, 2], 18: ['スペイン語《ご》', 'es', 'Buenas tardes', 'ブエナス タルデス', 'こんにちは', 'Gracias', 'グラシアス', 'r', 'y', 'N', 1, 0], 19: ['ギリシャ語《ご》', 'el', 'Γεια σου!', 'ヤースー', 'こんにちは', 'Ευχαριστώ', 'エフハリスト', 'w', 'b', 'N', 1, 1], 20: ['アラビア語《ご》', 'ar', 'مرحباً', 'マルハバン', 'こんにちは', 'شكراً', 'シュクラン', 'w', 'r', 'k', 2, 1],
    21: ['アラビア語《ご》', 'ar', 'مرحباً', 'マルハバン', 'こんにちは', 'شكراً', 'シュクラン', 'r', 'g', 'k', 2, 3], 22: ['チュイ語《ご》', '', 'Akwaaba', 'アクワーバ', 'ようこそ', 'Medaase', 'メダーセ', 'y', 'g', 'k', 3, 0], 23: ['スワヒリ語《ご》', 'sw', 'Habari?', 'ハバリ', 'こんにちは', 'Asante', 'アサンテ', 'g', 'r', 'k', 3, 2], 24: ['マダガスカル語《ご》', '', 'Manao ahoana', 'マナウ アウナ', 'こんにちは', 'Misaotra', 'ミサウチャ', 'w', 'g', 'k', 3, 1],
    25: ['ズールー語《ご》', '', 'Sawubona', 'サウボナ', 'こんにちは', 'Ngiyabonga', 'ンギヤボンガ', 'g', 'y', 'k', 3, 3], 26: ['英語《えいご》', 'en-US', 'Hello', 'ハロー', 'こんにちは', 'Thank you', 'サンキュー', 'r', 'b', 'k', 3, 0], 27: ['英語《えいご》と フランス語《ご》', 'en-CA', 'Hello / Bonjour', 'ハロー ／ ボンジュール', 'こんにちは', 'Thank you / Merci', 'サンキュー ／ メルシー', 'r', 'w', 'n', 0, 3], 28: ['スペイン語《ご》', 'es-MX', 'Buenas tardes', 'ブエナス タルデス', 'こんにちは', 'Gracias', 'グラシアス', 'g', 'r', 'k', 2, 1],
    29: ['ポルトガル語《ご》', 'pt-BR', 'Boa tarde!', 'ボア タルジ', 'こんにちは', 'Obrigado', 'オブリガード', 'y', 'b', 'k', 2, 0], 30: ['スペイン語《ご》', 'es-MX', 'Buenas tardes', 'ブエナス タルデス', 'こんにちは', 'Gracias', 'グラシアス', 'r', 'n', 'k', 2, 2], 31: ['スペイン語《ご》', 'es-MX', 'Buenas tardes', 'ブエナス タルデス', 'こんにちは', 'Gracias', 'グラシアス', 'b', 'r', 'N', 1, 0], 32: ['スペイン語《ご》', 'es-MX', 'Buenas tardes', 'ブエナス タルデス', 'こんにちは', 'Gracias', 'グラシアス', 'c', 'b', 'n', 0, 1],
    33: ['スペイン語《ご》', 'es-MX', 'Buenas tardes', 'ブエナス タルデス', 'こんにちは', 'Gracias', 'グラシアス', 'y', 'b', 'k', 2, 1], 34: ['英語《えいご》', 'en-AU', "G'day mate", 'グッデイ マイト', 'やあ、こんにちは', 'Thank you', 'サンキュー', 'g', 'y', 'y', 0, 3], 35: ['マオリ語《ご》', 'mi', 'Kia ora', 'キア オラ', 'こんにちは', 'Kia ora', 'キア オラ', 'b', 'r', 'k', 2, 0], 36: ['トクピシン', '', 'Halo', 'ハロ', 'こんにちは', 'Tenkyu', 'テンキュー', 'r', 'k', 'k', 3, 2]
  };
  var SKIN = ['#f3cfa8', '#e6b98d', '#c98f62', '#7a4e33'];
  // 人の形（箱の並び。chizu.js の geo と同じ書き方）
  function body(k) {
    var t = T[k], a = t[7], b = t[8], h = t[9], s = SKIN[t[10]], v = t[11], o = [b + ' -1.7 0 0 2.6 5 3', b + ' 1.7 0 0 2.6 5 3', a + ' 0 5 0 7 6.4 4', s + ' -4.6 5.4 0 2 5.6 2.6', s + ' 4.6 9 0 2 6.4 2.6', a + ' -4.6 9.2 0 2.3 2.3 3', a + ' 4.6 8.8 0 2.3 2.3 3', s + ' 0 11.4 0 7 6.6 6.4', 'k -1.7 13.8 3.3 1 1.7 .3', 'k 1.7 13.8 3.3 1 1.7 .3', 'R 0 12.4 3.3 2 .7 .3'];
    if (v === 3) o.push(a + ' 0 17.4 0 8 2.6 7.4', b + ' 0 17.2 .8 9.4 .9 8.8', h + ' 0 14 -2.6 7.6 3.6 2.4'); else { o.push(h + ' 0 17 -.2 7.8 2 7', h + ' 0 13.4 -3 7.6 4.4 1.8', h + ' -3.7 14.6 -.6 .8 3 5', h + ' 3.7 14.6 -.6 .8 3 5'); if (v === 1) o.push(h + ' 0 8.6 -3 7 5 1.6'); if (v === 2) o.push(h + ' 0 18.8 -1 3.4 2.6 3.4'); }
    return o.join(';');
  }
  // o＝chizu.js の道具：at(k), hy(x,z), get(x,z), geo(箱の文), pic(k) 国旗, C, hint() つぎの お題の向き
  // 国ごとの モンスター（m/kuni.glb・kuni.json、8か国）：倒す相手でなく、会うと 昔話を聞かせてくれる。L の番号は 100＋国の番号
  root.SekaiHito = function (A, o) {
    var MO = {}, MM = 100; fetch(A.X.dir + 'kuni.json' + A.X.ver).then(function (r) { return r.json(); }).then(function (j) { j.list.forEach(function (m) { MO[m.id] = m; }); }).catch(function () {});
    var X = A.X, T3 = X.T3, L = [], cur = 0, page = 0, shut = 0, mute = 0, W = null, el = document.createElement('div'); el.className = 'nh-v'; el.hidden = true; ['pointerdown', 'touchstart', 'mousedown'].forEach(function (k) { el.addEventListener(k, function (e) { e.stopPropagation(); }); }); X.el.appendChild(el);
    function esc(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
    // その国の声が 端末にあれば その声、無ければ カタカナの読みを 日本語の声で
    function voice(t, i) {
      X.quiet(); if (root.Yoru && root.Yoru.on() && !root.Yoru.talk) return; var y = root.Yomi, lg = t[1]; if (!y || !y.ok()) return; y.stop(); var v = null; try { var l = speechSynthesis.getVoices(), f = function (s) { return l.filter(function (q) { return q.lang.replace('_', '-').toLowerCase().indexOf(s.toLowerCase()) === 0; })[0]; }; v = lg && lg !== 'ja' ? f(lg) || f(lg.split('-')[0]) : null; } catch (e) {}
      if (!v) { y.say(t[i + 1].replace(/ ／ /g, '、')); return; } A.hitoU = t[i].split(' / ').map(function (s, n) { var u = new SpeechSynthesisUtterance(s), q = n && f('fr') || v; u.voice = q; u.lang = q.lang; u.rate = 0.85; if (root.Sound && Sound.low) u.volume = 0.8; speechSynthesis.speak(u); return u; });   // カナダは 英語の あとに フランス語
    }
    function word(t, i, jp) { return '<div class="nh-vw' + (t[i].length > 10 ? ' lg' : '') + '"><b lang="' + (t[1] || 'en') + '"' + (t[1] === 'ar' ? ' dir="rtl"' : '') + '>' + esc(t[i]) + '</b>' + (t[1] === 'ja' ? '' : '<span>' + t[i + 1] + '</span><i>' + X.F(jp) + '</i>') + '</div><button class="nh-vo" data-voice="' + i + '" aria-label="声を聞く">🔊</button>'; }
    function draw() {
      var t = T[cur], n = Object.keys(W.q.hi).length, h = '<p class="nh-vt">' + o.pic(cur) + X.F(o.name(cur) + 'の 人《ひと》　<small>' + t[0] + '</small>') + '<small class="nh-vn">' + n + ' / 36' + X.F('か国《こく》と あいさつ') + '</small></p><div class="nh-vb">';
      if (page === 0) h += word(t, 2, t[4]) + '<button class="go" data-next>' + X.F('あいさつを かえす') + '</button>';
      else if (page === 1) h += word(t, 5, 'ありがとう') + '<button class="go" data-next>' + X.F('もっと 聞《き》く') + '</button>';
      else h += '<p>' + X.F(o.C.P[cur - 1][2]) + (o.hint() ? '<br>' + X.F(o.hint()) : '') + '</p><button class="go" data-next>またね</button>';
      el.innerHTML = h + '</div>'; el.hidden = false; var v = el.querySelector('[data-voice]'); if (v) v.onclick = function () { v.blur(); voice(t, +v.dataset.voice); };
      el.querySelector('[data-next]').onclick = function () { var q = L[cur]; q.a = 1; if (page === 0) { X.snd('get'); X.burst(q.x, q.y + 1.8, q.z, 16, 4); } else X.snd('tap'); if (++page > 2) { shut = cur; close(); return; } draw(); if (X.small && page < 2) voice(t, 5); else if (X.small) { X.quiet(); if (root.Yomi && Yomi.ok()) Yomi.say(o.C.P[cur - 1][2]); } };
    }
    function oni() {   // モンスターの話
      var m = MO[cur - MM], n = Object.keys(W.q.mo).length; el.innerHTML = '<p class="nh-vt">' + (cur - MM > o.C.FLAGS ? '' : o.pic(cur - MM)) + X.F('<b>' + m.w + '</b>の ' + m.n + '　<small>' + o.name(cur - MM) + '</small>') + '<small class="nh-vn">' + n + ' / ' + Object.keys(MO).length + X.F('ひきと 会《あ》った') + '</small></p><div class="nh-vb nh-vm"><p>' + X.F(m.t) + '</p><button class="nh-vo" aria-label="声を聞く">🔊</button><button class="go" data-next>またね</button></div>'; el.hidden = false;
      function yo() { X.quiet(); if (root.Yomi && Yomi.ok()) Yomi.say(m.t); } el.querySelector('.nh-vo').onclick = function () { this.blur(); yo(); }; el.querySelector('[data-next]').onclick = function () { X.quiet(); X.snd('tap'); L[cur].a = 1; shut = cur; close(); }; if (X.small) yo();
    }
    // 2人が ならんで見える向き。山に カメラが うまる側は さける（両方だめなら 上から）
    function aim(q) {
      var p = A.p, y = Math.atan2(-(q.x - p.x), -(q.z - p.z)), d = Math.atan2(Math.sin(A.cm.yaw - y), Math.cos(A.cm.yaw - y)), up = X.w / X.h < 0.8, pi = up ? 0.6 : X.h < 480 ? 0.55 : 0.34, ds = up ? 10 : X.h < 480 ? 7.4 : 5.6, s = d < 0 ? -1.05 : 1.05; if (!up && q.y < p.y - 1) { s *= 0.62; pi = 0.62; ds += 1.4; }   // 海の上の相手は 足もとより低い：上から、少し向こうがわに見る（下の札にかくれない）
      function free(a) { for (var i = 1; i <= ds; i++) if (o.hy(Math.floor(p.x + Math.sin(a) * i), Math.floor(p.z + Math.cos(a) * i)) > p.y + 1 + i * Math.tan(pi)) return false; return true; }
      if (!free(y + s)) { if (free(y - s)) s = -s; else pi = 0.95; } A.cm.aim = { yaw: y + s, pitch: pi, dist: ds };
    }
    function close() { if (cur) X.quiet(); if (cur && A.cm) A.cm.aim = null; cur = 0; page = 0; el.hidden = true; }
    function open(k) {
      if (k > MM && !MO[k - MM]) return; cur = k; page = 0; var h = k > MM ? (W.q.mo = W.q.mo || {}) : (W.q.hi = W.q.hi || {}), first = !h[k]; h[k] = 1; L[k].a = 1; X.tip(''); aim(L[k]);
      if (k > MM) { oni(); if (first) { X.snd('get'); X.burst(L[k].x, L[k].y + 2, L[k].z, 18, 4); A.save(); } return; }
      draw(); if (first) { X.tone(660, 0.14, 0.09, 'triangle', 880); A.save(); } if (X.small) voice(T[k], 2); }
    // モンスターの場所：台・村人・うきはしから はなれた、いちばん近い平らな所。ネッシー（イギリス 14）だけは 海の上
    function spot(k, loose) {   // loose＝せまい国（日本）は、まわりが海や坂でも よい
      var a = o.at(k), y = o.hy(a[0], a[1]), best = null, bd = 99, sea = k === 14 || k > 37; for (var dz = -3; dz <= 5; dz++) for (var dx = -5; dx <= 5; dx++) {
        var x = a[0] + dx, z = a[1] + dz, h = o.hy(x, z), d = Math.hypot(dx, dz) + (dz < 0 ? 1.5 : 0) + (sea ? 0 : Math.abs(h - y) * 2), ok = true; if (d < 2.2 || d >= bd) continue;   // 台と同じ高さの所を先に
        if (loose) ok = !!o.get(x, z) && o.get(x, z) !== o.C.BR; else for (var i = -1; i <= 1 && ok; i++) for (var j = -1; j <= 1 && ok; j++) { var g = o.get(x + i, z + j); if (sea ? g : !g || g === o.C.BR || o.hy(x + i, z + j) - h > 1) ok = !!(sea ? 0 : i && j && g !== o.C.BR); }
        if (!ok || !sea && (Math.abs(h - y) > 2) || o.C.P.some(function (q, n) { var b = o.at(n + 1); return Math.hypot(b[0] - x, b[1] - z) < 2.1 || Math.abs(b[0] - x) < 2 && z - b[1] > -3.2 && z < b[1]; }) || L.some(function (q) { return Math.hypot(q.x - x - 0.5, q.z - z - 0.5) < 1.9; })) continue; bd = d; best = [x + 0.5, sea ? 0.64 : h, z + 0.5]; } return best;
    }
    return {
      T: T,
      put: function (w) {
        W = w; L = []; A.yoke = function () { return L; }; close(); shut = 0; w.q.hi = w.q.hi || {};
        Object.keys(T).forEach(function (k) {
          k = +k; var a = o.at(k), y = o.hy(a[0], a[1]), c = [[1, 0, 0.65, 0.6], [1, 1, 0.65, 0.5], [-1, 1, 0.35, 0.5], [-1, 0, 0.35, 0.6], [2, 0, 0.5, 0.5], [0, 2, 0.5, 0.5], [2, 1, 0.5, 0.5], [-2, 1, 0.5, 0.5]].filter(function (d) { var g = o.get(a[0] + d[0], a[1] + d[1]); return g && g !== o.C.BR && Math.abs(o.hy(a[0] + d[0], a[1] + d[1]) - y) < 2; })[0]; if (!c) return;
          var m = new T3.Mesh(o.geo(body(k)), X.mat), x = a[0] + c[0] + c[2], z = a[1] + c[1] + c[3], h = o.hy(a[0] + c[0], a[1] + c[1]); m.scale.setScalar(0.075); m.position.set(x, h, z); w.g.add(m); L[k] = { m: m, x: x, y: h, z: z, a: 0 };
        });
        for (var k = 1; k <= 40; k++) if (A.P[1] && A.P[1]['kuni_' + k]) { var c = spot(k) || spot(k, true); if (!c) continue; var g = X.mesh(A.P[1]['kuni_' + k]); g.position.set(c[0], c[1], c[2]); w.g.add(g); L[MM + k] = { m: g, x: c[0], y: c[1], z: c[2], a: 0, r: 2.5 }; }
      },
      tick: function (dt, t) {
        var p = A.p; if (!p || !W) return; var b = 0, d = 9;
        L.forEach(function (q, k) { var e = Math.hypot(q.x - p.x, q.z - p.z); q.m.visible = e < 32; if (e > 32) return; if (k !== shut && (k < MM || MO[k - MM]) && e < (q.r || 1.9) && e < d && Math.abs(q.y - p.y) < 1.8) { d = e; b = k; } if (e < 7) q.m.rotation.y = Math.atan2(p.x - q.x, p.z - q.z); else q.m.rotation.y = 0; q.a = Math.max(0, q.a - dt * 0.9); q.m.position.y = q.y + (X.still ? 0 : Math.abs(Math.sin(q.a * 8)) * q.a * 0.5); q.m.rotation.z = X.still || e > 7 ? 0 : Math.sin(t * 5 + k) * 0.05; });
        if (A.mode !== 'play') { if (cur) close(); return; }
        if (cur) { var c = L[cur]; if (Math.hypot(c.x - p.x, c.z - p.z) > (c.r || 1.9) + 0.7 || p.ride) close(); } else if (b && b !== shut && !A.busy && !p.ride && p.speed < 2 && mute <= 0) open(b);   // 台に のっている時・走りぬける時は じゃましない
        mute -= dt;   // 「とおれないよ」を出した後は、となりの人の札も 少し待つ（札が 上から消さないように）
        if (shut && L[shut] && Math.hypot(L[shut].x - p.x, L[shut].z - p.z) > (L[shut].r || 1.9) + 1.1) shut = 0;
      },
      get on() { return cur; }, sumu: function () { shut = cur; mute = 6.5; close(); },   // 札を しまって、はなれるまで 出さない
      L: function () { return L; }, close: close, end: function () { el.remove(); }
    };
  };
  root.SekaiHito.T = T; if (typeof module !== 'undefined') module.exports = root.SekaiHito;
})(typeof window === 'undefined' ? globalThis : window);
