// 音読の照らし合わせ（画面に触らない）。聞こえた文を かなにそろえ、文のまとまりごとに「順番どおりに出てきたか」を調べる
(function (g) {
  // t＝画面の文字、k＝聞こえたら合格にする かな（先頭がいちばん正しい形）
  var TEXTS = [
    { n: 'みじかい', s: [{ t: 'きょうは', k: ['きょうは', 'きょうわ'] }, { t: 'とても' , k: ['とても'] }, { t: 'いい', k: ['いい'] }, { t: 'てんきです。', k: ['てんきです', 'てんき'] }] },
    { n: 'ふつう', s: [{ t: 'おおきな', k: ['おおきな', 'おおきい'] }, { t: 'いぬが', k: ['いぬが', 'いぬ'] }, { t: 'こうえんで', k: ['こうえんで', 'こうえん'] }, { t: 'ボールを', k: ['ぼーるを', 'ぼーる'] }, { t: 'おいかけて います。', k: ['おいかけています', 'おいかけてます', 'おいかけて'] }] },
    { n: 'ながい', s: [{ t: 'あさ', k: ['あさ'] }, { t: 'はやく', k: ['はやく'] }, { t: 'おきて、', k: ['おきて'] }, { t: 'にわの', k: ['にわの', 'にわ'] }, { t: 'はなに', k: ['はなに', 'はな'] }, { t: 'みずを', k: ['みずを', 'みず'] }, { t: 'あげました。', k: ['あげました', 'あげた'] }] }
  ];
  // 音声認識は漢字まじりで返すので、この3つの文に出る言葉（同じ読みの別の漢字も）を かなに戻す。長い形が先
  var KANJI = [['今日', 'きょう'], ['天気', 'てんき'], ['転機', 'てんき'], ['良い', 'いい'], ['好い', 'いい'], ['大き', 'おおき'], ['犬', 'いぬ'], ['戌', 'いぬ'], ['公園', 'こうえん'], ['公演', 'こうえん'], ['講演', 'こうえん'], ['後援', 'こうえん'],
    ['追いかけ', 'おいかけ'], ['追い掛け', 'おいかけ'], ['追っかけ', 'おいかけ'], ['居ます', 'います'], ['早朝', 'あさはやく'], ['朝', 'あさ'], ['麻', 'あさ'], ['早く', 'はやく'], ['速く', 'はやく'], ['起き', 'おき'], ['庭', 'にわ'], ['花', 'はな'], ['鼻', 'はな'], ['華', 'はな'], ['水', 'みず'], ['上げ', 'あげ'], ['揚げ', 'あげ'], ['挙げ', 'あげ'], ['とっても', 'とても']];
  function kana(s) {
    s = String(s || '').normalize('NFKC').replace(/[\s、。,.!?！？「」・…]/g, '');
    KANJI.forEach(function (p) { s = s.split(p[0]).join(p[1]); });
    return s.replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });
  }
  function dist(a, b) {
    var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { var d = p[0]; p[0] = i; for (j = 1; j <= b.length; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; } }
    return p[b.length];
  }
  // 短い言葉は ぴったりだけ。5文字からは1文字ちがいまで許す（子供の声の聞きまちがい）
  function hits(seg, txt) {
    var o = [];
    seg.k.forEach(function (k) {
      var ok = k.length >= 5 ? 1 : 0;
      for (var s = 0; s < txt.length; s++) for (var L = k.length - ok; L <= k.length + ok; L++) if (s + L <= txt.length && dist(k, txt.substr(s, L)) <= ok) o.push([s, s + L]);
    });
    return o;
  }
  // 順番を守って、いちばん多く見つかる組み合わせ。返すのは まとまりごとの true / false
  function match(text, heard) {
    var txt = kana(heard).slice(-300), H = text.s.map(function (x) { return hits(x, txt); }), memo = {};
    function go(i, pos) {
      if (i === H.length) return [0, []];
      var key = i + '_' + pos; if (memo[key]) return memo[key];
      var r = go(i + 1, pos), best = [r[0], [false].concat(r[1])], end = Infinity;
      H[i].forEach(function (h) { if (h[0] >= pos && h[1] < end) end = h[1]; });
      if (end < Infinity) { r = go(i + 1, end); if (r[0] + 1 >= best[0]) best = [r[0] + 1, [true].concat(r[1])]; }
      return memo[key] = best;
    }
    return go(0, 0)[1];
  }
  g.Yomu = { TEXTS: TEXTS, kana: kana, match: match };
})(typeof window === 'undefined' ? module.exports : window);
