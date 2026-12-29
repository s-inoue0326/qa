// せかいの とびらの 1枚目：まだ遊んでいないゲームを 1日1つ すすめ、前に遊んだゲームを ならべる（本人 2026-12-29
//   「他のゲームをやってみないと正直楽しいかどうかもわからない」「ランダムに当てがって、促すような形」「過去にやったゲームの履歴を表示させて、それを選択するかどうかのログを取る」）。画面を知らない計算だけ
//   a＝s.aso { 遊び: { n 回, s 秒, a はじめの日, z さいごの日 } }   m＝s.asoS { d 日, id すすめた物, ok その日に遊んだ, o:{遊び: すすめた日数}, f:{遊び: 1またやりたい 2ふつう 3もういい}, l:[選んだ記録] }
//   きょうだいと くらべる物・点数は 持たない。お子さんの画面に 回数や時間を出さない（控えで大人が見る）
(function (root) {
  'use strict';
  var MIN = 45, MAX = 150;                                                   // これより短いと「ためしていない」（まちがえて開いた・すぐ もどった）。記録の数の上限
  var SAKI = ['nihon', 'sekai', 'machi', 'kusa', 'hosi', 'kazan'];   // 社会・理科の遊び。まだ遊んでいなければ、ほかより先に すすめる（本人 2026-12-29「歴史や社会や理科みたいな話ってどうなってますか」。先に出すのは調整役の案）
  function tried(a, id) { return !!(a[id] && a[id].s >= MIN); }
  function late(a) { return function (x, y) { var p = a[x], q = a[y]; return p.z === q.z ? q.s - p.s : p.z < q.z ? 1 : -1; }; }   // 新しい日から、同じ日なら 長く遊んだ物から
  // きょうの1つ：{ id, k }。k＝'mada' まだ遊んでいない、'hisashi' ぜんぶ試した後の、しばらく遊んでいない物。その日に もう遊んだら null
  function pick(m, a, ids, day, known, rnd) {
    if (m.d === day && m.ok) return null; var k = function (id) { return tried(a, id) || known && known(id) ? 'hisashi' : 'mada'; };
    if (m.d === day && ids.indexOf(m.id) >= 0) return { id: m.id, k: m.k || k(m.id) };
    var o = m.o = m.o || {}, l = ids.filter(function (id) { return k(id) === 'mada'; }), f = m.f || {}, low;
    low = l.filter(function (id) { return SAKI.indexOf(id) >= 0 && !(m.f && m.f[id]) && (o[id] || 0) < 2; }); if (low.length && !(low.length === 1 && low[0] === m.id)) l = low;   // 2日すすめて選ばれなかった物は、ほかと同じ順番にもどす（おしつけない）
    if (!l.length) { l = ids.filter(function (id) { return f[id] !== 3; }); if (!l.length) l = ids.slice(); l.sort(function (x, y) { var p = (a[x] || {}).z || '', q = (a[y] || {}).z || ''; return p < q ? -1 : p > q ? 1 : 0; }); l = l.slice(0, Math.max(3, Math.ceil(l.length / 3))); }
    if (l.length > 1) l = l.filter(function (id) { return id !== m.id; });                                                                          // 昨日と同じ物は つづけて出さない
    low = Math.min.apply(null, l.map(function (id) { return o[id] || 0; })); l = l.filter(function (id) { return (o[id] || 0) === low; });          // すすめた日が少ない物から（選ばれなかった物は 後まわし）
    m.d = day; m.ok = 0; m.id = l[Math.floor((rnd || Math.random)() * l.length)]; m.k = k(m.id); o[m.id] = (o[m.id] || 0) + 1; return { id: m.id, k: m.k };
  }
  // 町の門と 一覧の1枚目が 同じ物を出すように、選ぶのは ここだけ。レースと ゆびで なぞる遊びは すすめない。はなまるのある遊びは、記録（12-29から）より前に遊んだ物
  function kyou(m, a, day) {
    var h = {}, ids = [].concat.apply([], root.Tobira.WAKE.filter(function (w) { return w.k !== 'yubi'; }).map(function (w) { return w.ids; })).filter(function (id) { return id !== 'race'; }); try { h = JSON.parse(root.localStorage.getItem('mini-men')) || {}; } catch (e) {}
    return pick(m, a, ids, day, function (id) { return (h[id] || []).some(Boolean); });
  }
  // 前に遊んだ物（新しい順に n こまで）。「もういい」にした物と、今日すすめている物は出さない
  function mae(m, a, ids, n) { var f = m.f || {}; return ids.filter(function (id) { return tried(a, id) && f[id] !== 3 && !(m.id === id && !m.ok); }).sort(late(a)).slice(0, n || 4); }
  // 遊びから もどった時：sec＝この回に遊んだ秒。すすめた物なら その日は終わり。はじめて ためした物なら true（感想を聞く）
  function back(m, id, day, sec, all) { if (all < MIN || sec < 10) return false; if (m.d === day && m.id === id) m.ok = 1; return !(m.f && m.f[id]); }
  // 選んだ記録。e＝{ d 日, t 時刻, s すすめた物, m [前の物], p 選んだ物（空＝選ばずに もどった）, w どこから mada・hisashi・mae・zenbu }
  function note(m, e) { var l = m.l = m.l || []; l.push(e); if (l.length > MAX) l.splice(0, l.length - MAX); return e; }
  function kao(m, id, v) { (m.f = m.f || {})[id] = v; }
  root.Susume = { MIN: MIN, MAX: MAX, tried: tried, pick: pick, kyou: kyou, mae: mae, back: back, note: note, kao: kao }; if (typeof module !== 'undefined') module.exports = root.Susume;
})(typeof window === 'undefined' ? globalThis : window);
