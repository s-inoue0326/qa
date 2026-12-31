// 自分の土地の計算だけ（画面を知らない）。どこに何があるか・置く・こわす・向きを変える・1つもどす・記録の形。
// マスは x 0〜31（右）・y 0〜17（上）・z 0〜31（手前）。地面の上は y＝BASE。立体の座標は x-16・y-BASE・z-16（1マス＝1）
(function (root) {
  'use strict';
  var W = 32, H = 18, D = 32, BASE = 2, MAX = 3000, KAGU = 200, KEEP = 300;   // MAX＝置けるブロックの数、KAGU＝置ける家具の数（家の iPad で軽く動く上限）、KEEP＝もどせる回数
  // ---- 物の一覧。id は記録に残るので、変えない・使い回さない（足すときは新しい番号） ----
  //  t＝もようの番号（view.js の絵）［上, よこ, 下］か1つ、c＝色、g＝選ぶ所の組、s＝形（無ければ1マスの箱、slope＝やねの坂、[箱…]＝家具。箱は16分の1の目もりで [x0,y0,z0,x1,y1,z1,色]、手前＝z の大きい側）
  //  pass＝通りぬけられる、see＝すける、tall＝たて2マス、long＝奥へ2マス、lamp＝夜に光る、buy＝家具屋で買う物
  var WOOD = '#b9793f', DARK = '#7d4a26', PALE = '#e9c48c', CLOTH = '#e8574f', SHEET = '#fff6e4', LEAF = '#4fae45', GREY = '#8d93a3';
  function arch() { for (var l = [], i = 0, d, y; i < 8; i++) { d = 15 - i * 2; y = d < 14 ? Math.round(Math.sqrt(196 - d * d) * 2) / 2 : 0; l.push([i * 2, y, 0, i * 2 + 2, 16, 16, '', 24]); } return l; }   // アーチの半分：左が柱、右へ行くほど 高い所まで あいている
  function slide() { for (var l = [], i = 0; i < 20; i++) { var z = -6 + i * 1.05, y = 12.9 - i * 0.61; l.push([3.2, y - 1, z, 12.8, y + 1.2, z + 1.05, '#ea4b45'], [2, y - 1, z, 3.2, y + 3, z + 1.05, '#3f74e0'], [12.8, y - 1, z, 14, y + 3, z + 1.05, '#3f74e0']); } return l; }   // すべり台の坂
  var LIST = [
    { id: 1, k: 'kusa', n: '草《くさ》', g: 'yama', t: [2, 3, 4] }, { id: 2, k: 'tsuchi', n: '土《つち》', g: 'yama', t: 4 }, { id: 3, k: 'ishi', n: '石《いし》', g: 'yama', t: 5 }, { id: 4, k: 'suna', n: '砂《すな》', g: 'yama', t: 10 },
    { id: 5, k: 'maruta', n: '丸太《まるた》', g: 'yama', t: [9, 8, 9] }, { id: 6, k: 'ha', n: '葉《は》っぱ', g: 'yama', t: 12, see: 1 }, { id: 7, k: 'mizu', n: '水《みず》', g: 'yama', t: 17, see: 1, pass: 1, water: 1 }, { id: 8, k: 'yuki', n: '雪《ゆき》', g: 'yama', t: 1, c: '#f7fbff' },
    { id: 9, k: 'ita', n: '木《き》の板《いた》', g: 'ie', t: 7 }, { id: 10, k: 'renga', n: 'レンガ', g: 'ie', t: 6 }, { id: 11, k: 'shiro', n: '白《しろ》い かべ', g: 'ie', t: 15 }, { id: 12, k: 'glass', n: 'ガラス', g: 'ie', t: 11, see: 1, glass: 1 },
    { id: 13, k: 'tatami', n: 'たたみ', g: 'ie', t: [14, 7, 7] }, { id: 14, k: 'ishidatami', n: '石《いし》だたみ', g: 'ie', t: 16 },
    { id: 15, k: 'kawara', n: '青《あお》い やね', g: 'ie', t: 13, c: '#4b78c8', s: 'slope' }, { id: 16, k: 'akayane', n: '赤《あか》い やね', g: 'ie', t: 13, c: '#e0563f', s: 'slope' },
    { id: 17, k: 'kawarab', n: '青《あお》がわら', g: 'ie', t: 13, c: '#4b78c8' }, { id: 18, k: 'akayaneb', n: '赤《あか》がわら', g: 'ie', t: 13, c: '#e0563f' },
    { id: 20, k: 'c_aka', n: '赤《あか》', g: 'iro', t: 1, c: '#ea4b45' }, { id: 21, k: 'c_daidai', n: 'オレンジ', g: 'iro', t: 1, c: '#ff9632' }, { id: 22, k: 'c_ki', n: '黄色《きいろ》', g: 'iro', t: 1, c: '#ffd93b' }, { id: 23, k: 'c_midori', n: '緑《みどり》', g: 'iro', t: 1, c: '#4fbf52' },
    { id: 24, k: 'c_mizu', n: '水色《みずいろ》', g: 'iro', t: 1, c: '#5fd0f2' }, { id: 25, k: 'c_ao', n: '青《あお》', g: 'iro', t: 1, c: '#3f74e0' }, { id: 26, k: 'c_murasaki', n: 'むらさき', g: 'iro', t: 1, c: '#9a62dc' }, { id: 27, k: 'c_pink', n: 'ピンク', g: 'iro', t: 1, c: '#ff93c0' },
    { id: 28, k: 'c_cha', n: '茶色《ちゃいろ》', g: 'iro', t: 1, c: '#96613a' }, { id: 29, k: 'c_kuro', n: '黒《くろ》', g: 'iro', t: 1, c: '#3d3a4a' },
    { id: 40, k: 'door', n: 'ドア', g: 'kagu', tall: 1, pass: 1, door: 1, s: [[0, 0, 6, 1.5, 32, 10, DARK], [14.5, 0, 6, 16, 32, 10, DARK], [1.5, 30.5, 6, 14.5, 32, 10, DARK], [1.5, 0, 7, 14.5, 30.5, 9, WOOD], [3.5, 17, 6.6, 12.5, 27.5, 9.4, '#bfe9ff'], [3.5, 3, 6.6, 12.5, 14, 9.4, '#cf8d4e'], [11.6, 14.6, 5.6, 13.2, 16.4, 10.4, '#ffd84a']] },
    { id: 41, k: 'isu', n: 'いす', g: 'kagu', s: [[2.5, 0, 2.5, 4.5, 7, 4.5, DARK], [11.5, 0, 2.5, 13.5, 7, 4.5, DARK], [2.5, 0, 11.5, 4.5, 7, 13.5, DARK], [11.5, 0, 11.5, 13.5, 7, 13.5, DARK], [2, 7, 2, 14, 9, 14, WOOD], [2, 9, 2, 14, 16, 4, WOOD]] },
    { id: 42, k: 'tsukue', n: 'つくえ', g: 'kagu', s: [[1.5, 0, 1.5, 4, 10, 4, DARK], [12, 0, 1.5, 14.5, 10, 4, DARK], [1.5, 0, 12, 4, 10, 14.5, DARK], [12, 0, 12, 14.5, 10, 14.5, DARK], [0, 10, 0, 16, 12.5, 16, PALE]] },
    { id: 43, k: 'bed', n: 'ベッド', g: 'kagu', long: 1, s: [[0.5, 0, -15.5, 15.5, 4, 15.5, WOOD], [0.5, 4, -15.5, 15.5, 11, -14, WOOD], [1, 4, -14, 15, 7, 15, SHEET], [0.8, 4.2, -5, 15.2, 8, 15.2, CLOTH], [3, 7, -13, 13, 9.5, -7, '#ffffff']] },
    { id: 44, k: 'lamp', n: 'ランプ', g: 'kagu', pass: 1, lamp: 1, s: [[5, 0, 5, 11, 1.5, 11, DARK], [7, 1.5, 7, 9, 8, 9, DARK], [4, 8, 4, 12, 15, 12, '#fff0a8']] },
    { id: 45, k: 'hana', n: '花《はな》', g: 'kagu', pass: 1, s: [[3.6, 0, 3.6, 4.6, 6, 4.6, LEAF], [2.4, 6, 2.4, 5.8, 9, 5.8, '#ff6f9f'], [10.4, 0, 6.4, 11.4, 8, 7.4, LEAF], [9.2, 8, 5.2, 12.6, 11, 8.6, '#ffd93b'], [6, 0, 11, 7, 5, 12, LEAF], [4.8, 5, 9.8, 8.2, 8, 13.2, '#ffffff'], [2, 0, 9, 4, 2, 11, LEAF], [11, 0, 11, 13, 2.4, 13, LEAF]] },
    { id: 46, k: 'tana', n: '本《ほん》だな', g: 'kagu', s: [[0.5, 0, 3, 15.5, 16, 4.5, DARK], [0.5, 0, 4.5, 2, 16, 13, WOOD], [14, 0, 4.5, 15.5, 16, 13, WOOD], [2, 0, 4.5, 14, 1.5, 13, WOOD], [2, 7.2, 4.5, 14, 8.6, 13, WOOD], [2, 14.5, 4.5, 14, 16, 13, WOOD], [2.6, 1.5, 6, 4.8, 6.4, 12, '#ea4b45'], [4.9, 1.5, 6, 7, 5.8, 12, '#3f74e0'], [7.2, 1.5, 6, 9, 6.6, 12, '#ffd93b'], [10, 1.5, 6, 13, 4.6, 12, '#4fbf52'], [2.6, 8.6, 6, 5.4, 13.4, 12, '#9a62dc'], [6, 8.6, 6, 8, 12.8, 12, '#ff9632'], [8.2, 8.6, 6, 10.4, 13.6, 12, '#5fd0f2'], [11, 8.6, 6, 13, 12.4, 12, '#ea4b45']] },
    { id: 47, k: 'saku', n: 'さく', g: 'kagu', s: [[1.5, 0, 6.5, 4, 14, 9.5, '#fff6e4'], [12, 0, 6.5, 14.5, 14, 9.5, '#fff6e4'], [0, 9, 7, 16, 11.5, 9, '#fffdf6'], [0, 3.5, 7, 16, 6, 9, '#fffdf6']] },
    { id: 48, k: 'ueki', n: 'うえ木《き》', g: 'kagu', s: [[4, 0, 4, 12, 5, 12, '#d9713c'], [3.4, 4, 3.4, 12.6, 6, 12.6, '#e98a50'], [7, 6, 7, 9, 9, 9, DARK], [3.5, 9, 3.5, 12.5, 14, 12.5, LEAF], [5, 14, 5, 11, 16, 11, '#6cc85e']] },
    // ---- 家具屋で買う物（buy: 1）。買った数だけ置ける（呼ぶ側が rule.have で { 名前: 数 } を渡す）。値段は お店の側が決める ----
    { id: 60, k: 'sofa', n: 'ソファ', g: 'kagu', buy: 1, s: [[0.5, 0, 1, 15.5, 5, 15, '#2f8f86'], [0.5, 5, 1, 15.5, 14, 5, '#3fb0a5'], [0.5, 5, 5, 3.5, 10, 15, '#3fb0a5'], [12.5, 5, 5, 15.5, 10, 15, '#3fb0a5'], [3.5, 5, 5, 12.5, 7.5, 14.6, '#7fd8cf'], [5, 7.5, 5, 11, 12, 7, '#ffd93b']] },
    { id: 61, k: 'tv', n: 'テレビ', g: 'kagu', buy: 1, s: [[0.5, 0, 3, 15.5, 4.5, 13, WOOD], [1.5, 1, 12.6, 7.5, 3.5, 13.4, PALE], [8.5, 1, 12.6, 14.5, 3.5, 13.4, PALE], [6, 4.5, 6, 10, 6, 10, '#3d3a4a'], [0.5, 6, 7, 15.5, 15.5, 9, '#3d3a4a'], [1.5, 7, 8.6, 14.5, 14.5, 9.4, '#5fd0f2'], [1.6, 7.1, 8.8, 14.4, 9.4, 9.6, '#4fbf52'], [10.5, 11.6, 8.8, 13, 14, 9.6, '#ffd93b']] },
    { id: 62, k: 'reizoko', n: 'れいぞうこ', g: 'kagu', buy: 1, tall: 1, s: [[1.5, 0, 2, 14.5, 1, 14, '#5f6678'], [1.5, 1, 2, 14.5, 27, 13.4, '#eaf4fb'], [1.9, 1.4, 13.4, 14.1, 16.6, 14.6, '#d5e6f2'], [1.9, 17.4, 13.4, 14.1, 26.6, 14.6, '#d5e6f2'], [3, 9, 14.6, 4.2, 15.6, 15.8, GREY], [3, 18.4, 14.6, 4.2, 23, 15.8, GREY], [8, 21, 14.6, 10, 23, 15.2, '#ea4b45'], [10.8, 19.4, 14.6, 12.6, 21.2, 15.2, '#ffd93b']] },
    { id: 63, k: 'daidokoro', n: '台所《だいどころ》', g: 'kagu', buy: 1, s: [[0, 0, 1.5, 16, 11, 14, '#ffb84d'], [0, 11, 1, 16, 12.6, 15, '#eef1f6'], [1, 1, 14, 7.6, 10, 14.8, '#ffd089'], [8.4, 1, 14, 15, 10, 14.8, '#ffd089'], [6, 6, 14.8, 7, 9, 15.6, DARK], [9, 6, 14.8, 10, 9, 15.6, DARK], [1.5, 12.6, 4, 7, 13.1, 12, '#8fb4cc'], [3.7, 12.6, 2, 4.8, 16, 3.1, GREY], [3.7, 15, 3.1, 4.8, 16, 6, GREY], [9, 12.6, 5, 14.6, 13.2, 11, '#3d3a4a'], [9.6, 13.2, 5.6, 14, 15.2, 10.4, '#ea4b45'], [8.6, 14, 7.2, 9.6, 14.8, 8.8, '#3d3a4a'], [14, 14, 7.2, 15, 14.8, 8.8, '#3d3a4a'], [11.2, 15.2, 7.4, 12.4, 16, 8.6, '#3d3a4a']] },
    { id: 64, k: 'piano', n: 'ピアノ', g: 'kagu', buy: 1, s: [[0.5, 0, 2, 15.5, 16, 7.5, '#4a3428'], [0.5, 0, 7.5, 2, 7, 14, '#4a3428'], [14, 0, 7.5, 15.5, 7, 14, '#4a3428'], [0.5, 7, 7.5, 15.5, 8.4, 14.5, '#5d4335'], [1.6, 8.4, 9.5, 14.4, 9.2, 14.2, '#ffffff'], [3, 9.2, 9.5, 4, 9.9, 12, '#2b2340'], [5, 9.2, 9.5, 6, 9.9, 12, '#2b2340'], [8, 9.2, 9.5, 9, 9.9, 12, '#2b2340'], [10, 9.2, 9.5, 11, 9.9, 12, '#2b2340'], [12, 9.2, 9.5, 13, 9.9, 12, '#2b2340'], [5, 10.5, 7.5, 11, 14.6, 8.4, '#fff6e4']] },
    { id: 65, k: 'ofuro', n: 'おふろ', g: 'kagu', buy: 1, long: 1, s: [[0.5, 0, -15, 15.5, 2, 15, '#dfeaf2'], [0.5, 2, -15, 2.5, 10, 15, '#ffffff'], [13.5, 2, -15, 15.5, 10, 15, '#ffffff'], [2.5, 2, -15, 13.5, 10, -13, '#ffffff'], [2.5, 2, 13, 13.5, 10, 15, '#ffffff'], [2.5, 2, -13, 13.5, 8, 13, '#6fd3f0'], [7, 10, -15, 9, 14, -13.4, GREY], [7, 12.6, -13.4, 9, 14, -10.500, GREY], [5, 8, 2, 9.5, 10.5, 6.5, '#ffd93b'], [6, 10.5, 3, 8.6, 13, 5.6, '#ffd93b'], [6.6, 11, 5.6, 8, 12, 7, '#ff9632']] },
    { id: 66, k: 'tokei', n: '大《おお》きな時計《とけい》', g: 'kagu', buy: 1, tall: 1, s: [[3, 0, 4, 13, 4, 13, DARK], [4, 4, 5, 12, 18, 12, WOOD], [3, 18, 4, 13, 29, 13, WOOD], [2.4, 29, 3.4, 13.6, 31, 13.6, DARK], [4.2, 19.400, 13, 11.8, 27.6, 13.8, '#fff6e4'], [7.500, 23, 13.8, 8.5, 27, 14.4, '#3d3a4a'], [8.5, 23, 13.8, 10.8, 24, 14.4, '#ea4b45'], [5.4, 6, 12, 10.6, 16.6, 12.6, '#5b3518'], [7.5, 9, 12.6, 8.5, 16.6, 13.1, '#ffd84a'], [6.6, 7, 12.6, 9.4, 9.6, 13.4, '#ffd84a']] },
    { id: 67, k: 'suiso', n: '水《すい》そう', g: 'kagu', buy: 1, s: [[1, 0, 2, 15, 5, 14, WOOD], [1, 5, 2, 15, 6.6, 14, PALE], [1.4, 6.6, 2.4, 14.6, 15, 13.4, '#8fdcf5'], [1, 15, 2, 15, 16, 14, '#3d3a4a'], [3, 11, 13.2, 6.4, 13.2, 14.2, '#ff9632'], [6.4, 11.4, 13.2, 7.4, 12.8, 14.2, '#ff9632'], [9.4, 8.6, 13.2, 12.4, 10.4, 14.2, '#ea4b45'], [8.500, 8.8, 13.2, 9.4, 10.2, 14.2, '#ea4b45'], [13, 6.6, 13.2, 14, 11, 14, LEAF], [2, 6.6, 13.2, 3, 9, 14, LEAF]] },
    { id: 68, k: 'kotatsu', n: 'こたつ', g: 'kagu', buy: 1, s: [[0, 0, 0, 16, 1.6, 16, '#ff8a7a'], [0.8, 1.6, 0.8, 15.2, 6.8, 15.2, '#e8574f'], [2.5, 6.8, 2.5, 13.5, 8.4, 13.5, PALE], [5.4, 8.4, 5.4, 10.6, 9.6, 10.6, WOOD], [6, 9.6, 6, 8, 11.6, 8, '#ff9632'], [8.2, 9.6, 7.400, 10.2, 11.6, 9.4, '#ff9632'], [6.4, 9.6, 8.4, 8.2, 11.4, 10.2, '#ffab4d']] },
    { id: 69, k: 'funsui', n: 'ふん水《すい》', g: 'kagu', buy: 1, tall: 1, s: [[0, 0, 0, 16, 5, 2, GREY], [0, 0, 14, 16, 5, 16, GREY], [0, 0, 2, 2, 5, 14, GREY], [14, 0, 2, 16, 5, 14, GREY], [2, 0, 2, 14, 3.6, 14, '#5fd0f2'], [6.5, 3.6, 6.5, 9.5, 11, 9.5, '#a9afbd'], [4, 11, 4, 12, 13, 12, '#a9afbd'], [5, 13, 5, 11, 13.6, 11, '#8fe4fa'], [7, 13.6, 7, 9, 21, 9, '#c9f3ff'], [4.4, 17, 7.2, 7, 18.8, 8.8, '#c9f3ff'], [9, 17, 7.2, 11.6, 18.8, 8.8, '#c9f3ff'], [7.2, 17, 4.4, 8.8, 18.8, 7, '#c9f3ff'], [7.2, 17, 9, 8.8, 18.8, 11.6, '#c9f3ff']] },
    { id: 70, k: 'suberidai', n: 'すべり台《だい》', g: 'kagu', buy: 1, long: 1, s: [[2, 0, -15, 4, 16, -13, '#3f74e0'], [12, 0, -15, 14, 16, -13, '#3f74e0'], [4, 3, -15, 12, 4.4, -13, '#ffd93b'], [4, 7, -15, 12, 8.4, -13, '#ffd93b'], [4, 11, -15, 12, 12.4, -13, '#ffd93b'], [2, 14, -13, 14, 15.6, -6, '#ffd93b'], [2, 0, 12, 14, 1.2, 14, '#3f74e0'], [2, 0, -8, 4, 14, -6, '#3f74e0'], [12, 0, -8, 14, 14, -6, '#3f74e0']].concat(slide()) },
    { id: 71, k: 'kuma', n: 'くま', g: 'kagu', buy: 1, s: [[4, 0, 5, 12, 7.500, 11, '#c98a4b'], [5.4, 1, 10.6, 10.6, 6, 11.8, '#f3d3a2'], [2.4, 0, 9, 5.6, 3, 14.5, '#b9793f'], [10.4, 0, 9, 13.6, 3, 14.5, '#b9793f'], [2.2, 3.4, 7, 4, 7, 10.5, '#b9793f'], [12, 3.4, 7, 13.8, 7, 10.5, '#b9793f'], [3.6, 7.5, 4.6, 12.4, 14, 11.6, '#c98a4b'], [2.8, 12.6, 6, 5.6, 15.6, 9, '#b9793f'], [10.4, 12.6, 6, 13.2, 15.6, 9, '#b9793f'], [6, 8.2, 11.6, 10, 10.8, 13, '#f3d3a2'], [7.2, 9.8, 13, 8.8, 10.9, 13.5, '#3d3a4a'], [5, 10.9, 11.6, 6.2, 12.4, 12.1, '#3d3a4a'], [9.8, 10.9, 11.6, 11, 12.4, 12.1, '#3d3a4a'], [5.8, 6.9, 10.8, 10.2, 8.1, 12.2, '#ea4b45']] },
    // ---- 特別な材料（zai: 1）。問題の正解と、注文のお礼でもらえる（rules.json の zai）。持っている数だけ置ける ----
    { id: 90, k: 'tairu', n: '青《あお》い タイル', g: 'ie', zai: 1, t: 18 }, { id: 91, k: 'irop', n: 'ピンクの ガラス', g: 'ie', zai: 1, t: 11, c: '#ff8fc4', see: 1, glass: 1 }, { id: 92, k: 'irob', n: '青《あお》い ガラス', g: 'ie', zai: 1, t: 11, c: '#5f9bff', see: 1, glass: 1 },
    { id: 93, k: 'dairi', n: 'つるつるの 石《いし》', g: 'ie', zai: 1, t: 19 }, { id: 94, k: 'kin', n: '金《きん》の ブロック', g: 'ie', zai: 1, t: 20 }, { id: 95, k: 'hoshi', n: '星《ほし》の ブロック', g: 'ie', zai: 1, t: 21 }, { id: 96, k: 'kori', n: '氷《こおり》の ブロック', g: 'ie', zai: 1, t: 22 }, { id: 97, k: 'niji', n: 'にじの ブロック', g: 'ie', zai: 1, t: 23 },
    { id: 98, k: 'hikaru', n: '光《ひか》る ブロック', g: 'kagu', zai: 1, lamp: 1, s: [[0, 0, 0, 16, 16, 16, '#e0a24a'], [1.5, 1.5, -0.1, 14.5, 14.5, 16.1, '#fff0a8'], [-0.1, 1.5, 1.5, 16.1, 14.5, 14.5, '#fff0a8']] },
    { id: 100, k: 'hashira', n: '白《しろ》い 柱《はしら》', g: 'kagu', zai: 1, tall: 1, s: [[1, 0, 1, 15, 3, 15, '#e8e2d4'], [3, 3, 3, 13, 29, 13, '#fffaf0'], [2.4, 6, 5, 13.6, 26, 11, '#f3ecdc'], [5, 6, 2.4, 11, 26, 13.6, '#f3ecdc'], [1, 29, 1, 15, 32, 15, '#e8e2d4']] },
    { id: 101, k: 'entotsu', n: 'えんとつ', g: 'kagu', zai: 1, s: [[3, 0, 3, 13, 12, 13, '#c64c36'], [2, 11, 2, 14, 15, 14, '#e9d8c4'], [5, 15, 5, 11, 15.2, 11, '#3d3a4a'], [2.8, 4, 2.8, 13.2, 5, 13.2, '#e9d8c4'], [2.8, 8, 2.8, 13.2, 9, 13.2, '#e9d8c4']] },
    { id: 102, k: 'gaitou', n: '外《そと》の 明《あ》かり', g: 'kagu', zai: 1, tall: 1, pass: 1, lamp: 1, s: [[5, 0, 5, 11, 2, 11, '#3d3a4a'], [7, 2, 7, 9, 21, 9, '#3d3a4a'], [4, 20.500, 4, 12, 22, 12, '#3d3a4a'], [3.6, 29, 3.6, 12.4, 31, 12.4, '#3d3a4a'], [4.6, 22, 4.6, 11.4, 29, 11.4, '#fff0a8']] },
    { id: 103, k: 'hata', n: '旗《はた》', g: 'kagu', zai: 1, tall: 1, pass: 1, s: [[1, 0, 6, 5, 2, 10, DARK], [2.2, 2, 7.2, 3.8, 31, 8.8, PALE], [3.8, 19, 7.6, 15.5, 30, 8.4, '#3f9be0'], [3.8, 23, 7.5, 15.6, 26, 8.5, '#ffffff'], [2, 31, 7, 4, 32, 9, '#ffd93b']] },
    { id: 104, k: 'mon', n: '門《もん》', g: 'kagu', zai: 1, tall: 1, pass: 1, s: [[0, 0, 5, 2.4, 28, 11, '#c64c36'], [13.6, 0, 5, 16, 28, 11, '#c64c36'], [0, 27, 4, 16, 32, 12, '#a83c2a'], [2.4, 22, 6, 5, 27, 10, '#c64c36'], [11, 22, 6, 13.6, 27, 10, '#c64c36'], [6, 28, 3.6, 10, 31, 12.4, '#ffd93b']] },
    { id: 105, k: 'takara', n: '宝箱《たからばこ》', g: 'kagu', zai: 1, s: [[1, 0, 3, 15, 7, 13, WOOD], [1, 7, 2.6, 15, 12, 13.4, '#a8683a'], [0.8, 0, 2.8, 3, 12.2, 13.6, '#ffd93b'], [13, 0, 2.8, 15.2, 12.2, 13.6, '#ffd93b'], [6.4, 5, 13, 9.6, 9.4, 14.2, '#ffd93b']] },
    // 外の世界（soto.js）で もらえる物。106〜109＝その土地のモンスターに勝つと、110〜113＝その土地の宝箱
    { id: 106, k: 'kinoko', n: 'きのこ', g: 'kagu', zai: 1, pass: 1, s: [[6, 0, 6, 10, 7, 10, '#fbf1dc'], [2, 6, 2, 14, 10, 14, '#c98542'], [4, 10, 4, 12, 12.5, 12, '#d9974f'], [12, 0, 11, 14, 3.5, 13, '#fbf1dc'], [10.6, 3, 9.6, 15.4, 5.5, 14.4, '#c98542']] },
    { id: 107, k: 'suisho', n: '水晶《すいしょう》', g: 'kagu', zai: 1, lamp: 1, s: [[2, 0, 2, 14, 2, 14, '#a2a8b6'], [2.5, 2, 5, 5.5, 8, 8, '#8fd3ff'], [10.5, 2, 3, 13, 7, 5.5, '#b9a2ff'], [10, 2, 10, 13, 9.5, 13, '#8fd3ff'], [6, 2, 6, 10, 14.5, 10, '#a9e4ff']] },
    { id: 108, k: 'kai', n: '貝《かい》がら', g: 'kagu', zai: 1, pass: 1, s: [[5.5, 0, 6, 10.5, 3, 9, '#ff9d8a'], [3, 3, 6.4, 13, 7, 8.8, '#ffc0ae'], [1.5, 7, 6.6, 14.500, 11, 8.6, '#ffd6c6'], [3.5, 11, 6.8, 12.5, 13.5, 8.4, '#ffe7dc'], [7.1, 3, 6, 8.9, 13, 9.2, '#ff9d8a'], [3.8, 5, 6.1, 5.4, 12, 9.1, '#ff9d8a'], [10.6, 5, 6.1, 12.2, 12, 9.1, '#ff9d8a']] },
    { id: 109, k: 'himawari', n: 'ひまわり', g: 'kagu', zai: 1, tall: 1, pass: 1, s: [[7.2, 0, 7.2, 8.8, 18, 8.8, LEAF], [3, 5, 7, 7.2, 6.5, 9, LEAF], [8.8, 9, 7, 13, 10.5, 9, LEAF], [4, 16.5, 7.4, 12, 28.5, 9, '#ffd93b'], [2, 18.5, 7.4, 14, 26.5, 9, '#ffc629'], [5, 19.5, 6.6, 11, 25.5, 9.800, '#7a4a24']] },
    { id: 110, k: 'kirikabu', n: '切《き》りかぶ', g: 'kagu', zai: 1, s: [[2.5, 0, 2.5, 13.5, 8, 13.5, '#8f5a30'], [1, 0, 6, 15, 2.5, 10, '#83512a'], [6, 0, 1, 10, 2.5, 15, '#83512a'], [3.3, 8, 3.3, 12.7, 8.6, 12.7, '#e2b377'], [5.5, 8.6, 5.5, 10.5, 8.8, 10.5, '#c99257'], [7.2, 8.8, 7.2, 8.8, 9, 8.8, '#e2b377']] },
    { id: 111, k: 'yukidaruma', n: '雪《ゆき》だるま', g: 'kagu', zai: 1, tall: 1, s: [[2, 0, 2, 14, 10, 14, '#f6fbff'], [3.8, 10, 3.8, 12.2, 18, 12.2, '#ffffff'], [3.4, 9.4, 3.4, 12.6, 11.2, 12.6, '#e5534a'], [10, 5, 12, 12, 10, 14.6, '#e5534a'], [5.4, 14, 12, 6.8, 15.6, 12.6, DARK], [9.2, 14, 12, 10.6, 15.6, 12.6, DARK], [7.3, 12.4, 12, 8.7, 13.6, 14.8, '#ff9b3d'], [4, 18, 4, 12, 20, 12, '#4a7fd6'], [5.5, 20, 5.5, 10.5, 23, 10.5, '#5f95ea']] },
    { id: 112, k: 'yashi', n: 'やしの木《き》', g: 'kagu', zai: 1, tall: 1, s: [[3.5, 0, 3.5, 12.5, 4, 12.5, '#f3dc98'], [6.5, 4, 6.5, 9.5, 24, 9.5, '#b98650'], [0, 24, 6, 16, 26, 10, '#4fb351'], [6, 24.2, 0, 10, 26.2, 16, '#4fb351'], [0, 21.5, 6.5, 1.8, 24, 9.5, '#46a14a'], [14.2, 21.5, 6.5, 16, 24, 9.5, '#46a14a'], [5.5, 26, 5.5, 10.5, 28.5, 10.5, '#67c763'], [9.5, 21, 9, 12, 23.5, 11.5, '#8f5a30']] },
    { id: 113, k: 'hanawa', n: '花《はな》の アーチ', g: 'kagu', zai: 1, tall: 1, pass: 1, s: [[0, 0, 6, 2.4, 27, 10, '#5fb353'], [13.6, 0, 6, 16, 27, 10, '#5fb353'], [0, 27, 5.6, 16, 31, 10.4, '#5fb353'], [-0.3, 6, 5.4, 2.8, 9, 8, '#ff7fb0'], [-0.3, 16, 8, 2.8, 19, 10.6, '#ffffff'], [13.2, 10, 5.4, 16.3, 13, 8, '#ffd93b'], [13.2, 20, 8, 16.3, 23, 10.6, '#ff7fb0'], [2, 28, 5, 5, 31.5, 11, '#ffd93b'], [6.5, 28, 5, 9.5, 31.8, 11, '#ff7fb0'], [11, 28, 5, 14, 31.5, 11, '#ffffff']] },
    // ---- まわりの町（machi.js）だけで使う物。土地の一覧には出ない（g が GROUPS に無い） ----
    { id: 80, k: 'ninjin', n: 'にんじん', g: 'machi', pass: 1, s: [[3, 0, 3, 7, 4, 7, '#ff8a2a'], [4, 4, 4, 6, 9, 6, LEAF], [2.6, 7, 4.4, 7.4, 8.6, 5.6, '#6cc85e'], [9, 0, 9, 13, 4, 13, '#ff8a2a'], [10, 4, 10, 12, 9, 12, LEAF], [8.6, 7, 10.4, 13.4, 8.6, 11.6, '#6cc85e']] },
    { id: 81, k: 'kabocha', n: 'かぼちゃ', g: 'machi', pass: 1, s: [[2, 1, 3, 14, 9, 13, '#ff9632'], [3, 0.2, 2, 13, 10, 14, '#f58220'], [6.4, 0.6, 1.4, 9.6, 10.4, 14.6, '#ffab4d'], [7, 10.4, 7, 9, 13, 9, LEAF], [9, 10.4, 7, 13, 11.4, 10, '#6cc85e']] },
    { id: 82, k: 'ringo', n: 'りんご', g: 'machi', s: [[0.5, 0, 1, 15.5, 5, 15, WOOD], [1.5, 4, 2, 14.5, 5.4, 14, DARK], [2, 5.4, 8.6, 7, 10, 13.4, '#ea4b45'], [9, 5.4, 8.6, 14, 10, 13.4, '#ea4b45'], [5.4, 6.4, 3, 10.6, 11.6, 8, '#ea4b45'], [4.1, 10, 10.6, 4.9, 12, 11.4, LEAF], [11.1, 10, 10.6, 11.9, 12, 11.4, LEAF], [7.6, 11.6, 5, 8.4, 13.6, 5.8, LEAF]] },
    { id: 83, k: 'banana', n: 'バナナ', g: 'machi', s: [[0.5, 0, 1, 15.5, 5, 15, WOOD], [1.5, 4, 2, 14.5, 5.4, 14, DARK], [2, 5.4, 10, 14, 8, 13, '#ffd93b'], [1.6, 7, 10, 4, 10.6, 13, '#ffd93b'], [12, 7, 10, 14.4, 10.6, 13, '#ffd93b'], [2.6, 5.4, 5, 13.4, 9.4, 8, '#ffe36e'], [2.2, 8.6, 5, 4.4, 12, 8, '#ffe36e'], [11.6, 8.6, 5, 13.8, 12, 8, '#ffe36e']] },
    { id: 84, k: 'pandai', n: 'パンの台《だい》', g: 'machi', s: [[1, 0, 2, 15, 7, 14, WOOD], [0, 7, 1, 16, 8.2, 15, PALE], [1.2, 8.2, 8, 7.4, 11.6, 14, '#c97a34'], [1.8, 11.6, 8.6, 6.8, 12.8, 13.4, '#e8a552'], [8.6, 8.2, 8, 14.8, 11.6, 14, '#c97a34'], [9.2, 11.6, 8.6, 14.2, 12.8, 13.4, '#e8a552'], [3, 8.2, 2, 13, 13.4, 6.6, '#d98a3c'], [3.6, 13.4, 2.4, 12.4, 14.8, 6.2, '#f2b765']] },
    { id: 85, k: 'pankan', n: 'パンの看板《かんばん》', g: 'machi', pass: 1, s: [[0, 0, 0, 16, 16, 1.6, DARK], [1, 1, 1.6, 15, 15, 2.4, '#fff6e4'], [4, 3, 2.4, 12, 9, 3.6, '#c97a34'], [3, 7.6, 2.4, 13, 13, 3.6, '#c97a34'], [5, 4, 3.6, 11, 9, 4.2, '#ffe2ac'], [4.2, 8.2, 3.6, 11.8, 12, 4.2, '#ffe2ac']] },
    // ---- 地下（chika.js）に はじめからある物。一覧には出ない。nat＝ほっても もらえず、置いた数にも入らない、hard＝こわせない、ore＝問題を解くと取れる ----
    { id: 120, k: 'n_tsuchi', n: '土《つち》', g: 'chika', nat: 1, t: 4 }, { id: 121, k: 'n_iwa', n: '岩《いわ》', g: 'chika', nat: 1, t: 5 }, { id: 122, k: 'n_kuro', n: 'かたい岩《いわ》', g: 'chika', nat: 1, t: 5, c: '#9a9ec4' }, { id: 123, k: 'n_yuka', n: 'ゆか', g: 'chika', nat: 1, hard: 1, t: 16 },
    { id: 124, k: 'n_hikari', n: '光《ひか》る石《いし》', g: 'chika', nat: 1, ore: 1, lamp: 1, s: [[0, 0, 0, 16, 15, 16, '#5d6488'], [2, 15, 3, 6, 18, 7, '#7fe9ff'], [9, 15, 9, 14, 19, 14, '#ffe46b'], [10, 15, 2, 13, 17, 5, '#ff9fe0'], [3, 15, 10, 7, 20, 13.5, '#8dffd0']] },
    { id: 125, k: 'n_ue', n: '上《うえ》へ', g: 'chika', nat: 1, hard: 1, pass: 1, s: [[2.5, 0, 2, 4.5, 44, 4, '#c98a4b'], [11.5, 0, 2, 13.5, 44, 4, '#c98a4b'], [4.5, 5, 2.4, 11.5, 7, 3.6, '#e8b87a'], [4.5, 13, 2.4, 11.5, 15, 3.6, '#e8b87a'], [4.5, 21, 2.4, 11.5, 23, 3.6, '#e8b87a'], [4.5, 29, 2.4, 11.5, 31, 3.6, '#e8b87a'], [4.5, 37, 2.4, 11.5, 39, 3.6, '#e8b87a']] },
    { id: 126, k: 'n_shita', n: '下《した》へ', g: 'chika', nat: 1, hard: 1, pass: 1, s: [[0, 0, 0, 16, 1, 16, '#8a5a30'], [1.5, 1, 1.5, 14.5, 1.3, 14.5, '#1d1830'], [4, 1.3, 2, 5.5, 2.4, 14, '#c98a4b'], [10.5, 1.3, 2, 12, 2.4, 14, '#c98a4b'], [5.5, 1.3, 4, 10.5, 2.2, 5.2, '#e8b87a'], [5.5, 1.3, 7.4, 10.5, 2.2, 8.6, '#e8b87a'], [5.5, 1.3, 10.8, 10.5, 2.2, 12, '#e8b87a']] },
    { id: 127, k: 'n_akari', n: '明《あ》かり', g: 'chika', nat: 1, hard: 1, pass: 1, lamp: 1, s: [[6.5, 0, 6.5, 9.5, 12, 9.5, '#6b4a2b'], [5, 12, 5, 11, 13, 11, '#4a2f1a'], [5.5, 13, 5.5, 10.5, 18, 10.5, '#ffd86b']] },
    // ---- 旅先の材料（150〜169 は旅のために取ってある）。of＝もとの材料：けずった形も「大谷石を1こ使った」と数え、いつでも四角にもどせる。kaidan＝とばずに のぼれる、hazumu＝はずむ。箱の8つ目＝もようの番号（無ければ 6つ目の色だけ） ----
    { id: 150, k: 'oya', n: '大谷石《おおやいし》', g: 'ie', zai: 1, t: 24 },
    { id: 151, k: 'oya_dan', n: 'かいだん', g: 'ie', zai: 1, of: 'oya', kaidan: 1, s: [[0, 0, 0, 16, 5.33, 16, '', 24], [0, 5.33, 0, 16, 10.67, 10.67, '', 24], [0, 10.67, 0, 16, 16, 5.33, '', 24]] },
    { id: 152, k: 'oya_hashira', n: 'はしら', g: 'ie', zai: 1, of: 'oya', s: [[1, 0, 1, 15, 2.5, 15, '', 24], [3, 2.5, 3, 13, 13.5, 13, '', 24], [1, 13.5, 1, 15, 16, 15, '', 24]] },
    { id: 153, k: 'oya_arch', n: 'アーチ', g: 'ie', zai: 1, of: 'oya', s: arch() },
    { id: 154, k: 'gomu', n: 'はねる ゴム', g: 'ie', zai: 1, hazumu: 1, t: 25 }
  ];
  function of(b) { return b ? b.of || b.k : ''; }                                 // 数える時の名前
  var BY = {}, KEY = {}; LIST.forEach(function (b) { BY[b.id] = b; KEY[b.k] = b; }); var FILL = 1023, BASEID = new Uint16Array(1024); LIST.forEach(function (b) { BASEID[b.id] = b.of ? KEY[b.of].id : b.id; });   // FILL＝たて2マス・奥へ2マスの物の、もう1つのマス
  var GROUPS = [{ k: 'ie', n: '家《いえ》' }, { k: 'iro', n: '色《いろ》' }, { k: 'yama', n: '自然《しぜん》' }, { k: 'kagu', n: '家具《かぐ》' }, { k: 'zai', n: '特別《とくべつ》' }];
  var DIR = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]];                     // 向き 0〜3＝手前が 南・東・北・西
  function at(x, y, z) { return y * W * D + z * W + x; }
  function inside(x, y, z) { return x >= 0 && x < W && y >= 0 && y < H && z >= 0 && z < D; }
  function solidCube(b) { return !!b && !b.s && !b.see; }                        // むこうの面を かくす箱か

  // ---- 記録の形：同じ物の続く数を、短い文字にする（'t1.' のあとに [物と向き, 続く数]…） ----
  var A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function num(v) { var o = ''; do { var k = v & 31; v >>= 5; o += A64[v ? k | 32 : k]; } while (v); return o; }
  function pack(a) { var o = '', i = 0; while (i < a.length) { var j = i; while (j < a.length && a[j] === a[i]) j++; o += num(a[i]) + num(j - i); i = j; } return 't1.' + o; }
  function unpack(s) {                                                          // こわれた記録は null（前の記録を上書きしないよう、呼ぶ側が止める）
    if (typeof s !== 'string' || s.slice(0, 3) !== 't1.') return null; var a = new Uint16Array(W * H * D), p = 3, i = 0, v, k, sh;
    function rd() { v = 0; sh = 0; do { k = A64.indexOf(s[p++]); if (k < 0 || p > s.length) return -1; v |= (k & 31) << sh; sh += 5; } while (k & 32); return v; }
    while (p < s.length) { var c = rd(), n = rd(); if (c < 0 || n < 1 || i + n > a.length || c > 4095) return null; a.fill(c, i, i + n); i += n; } return i === a.length ? a : null;
  }

  var REV = 0;                                                                  // 置いた物が変わるたびに ふえる番号（どの世界でも 同じ番号は二度と使わない）
  function make(data, rule) {
    rule = rule || {}; var a = data ? unpack(data) : null, X = { rev: ++REV, broken: !!data && !a, blocks: 0, kagu: 0, on: null, size: rule.size || null, cave: !!rule.cave }, base = rule.cave ? 1 : BASE, past = [], later = [];   // later＝もどした物（やりなおす用）
    if (!a) { a = new Uint16Array(W * H * D); if (rule.cave || rule.fill) (rule.cave || rule.fill)(root.TochiCore, a); else a.fill(4 * 2, 0, W * D) && a.fill(4 * 1, W * D, 2 * W * D); }
    X.a = a;
    function code(x, y, z) { return inside(x, y, z) ? a[at(x, y, z)] : y < BASE ? 4 : 0; }
    X.id = function (x, y, z) { return code(x, y, z) >> 2; }; X.rot = function (x, y, z) { return code(x, y, z) & 3; }; X.info = function (x, y, z) { var i = code(x, y, z) >> 2; return i === FILL ? null : BY[i] || null; };
    X.opaque = function (x, y, z) { return y < 0 || solidCube(BY[code(x, y, z) >> 2]); };
    function count() { X.blocks = X.kagu = 0; for (var i = base * W * D; i < a.length; i++) { var b = BY[a[i] >> 2]; if (b && !b.nat) { if (b.g === 'kagu') X.kagu++; else X.blocks++; } } } count();
    X.free = function () { return MAX - X.blocks; };
    // 買った物が、あと いくつ置けるか（rule.have＝{ 名前: 持っている数 }。渡さなければ、いくつでも）。買わない物は Infinity
    X.left = function (id) { var b = BY[id], n = 0; if (!b || !b.buy && !b.zai || !rule.have) return Infinity; all().forEach(function (w) { for (var i = 0, l = w.a, k = BASEID[id]; i < l.length; i++) if (l[i] && BASEID[l[i] >> 2] === k) n++; }); return Math.max(0, (rule.have[of(b)] || 0) - n); };
    // 基本のブロック（家具・特別な材料・買った物ではない物）は、どれでも同じ1こ。rule.pool＝持っている全部の数（渡さなければ、いくつでも）。はじめの地面のマス（y が BASE より下）は数えない
    function basic(b) { return !!b && b.g !== 'kagu' && !b.zai && !b.buy && !b.nat; }
    function all() { return rule.all ? rule.all(X) : [X]; }                    // 土地と地下で、持っている数を いっしょに数える
    X.basic = function (id) { return basic(BY[id]); }; X.own = function () { for (var n = 0, i = base * W * D; i < a.length; i++) if (basic(BY[a[i] >> 2])) n++; return n; }; X.used = function () { return all().reduce(function (n, w) { return n + w.own(); }, 0); }; X.rest = function () { return rule.pool == null ? Infinity : Math.max(0, rule.pool - X.used()); };
    // まとめて建てる（matome.js）。1つでも置けないマスがあれば 何もしない。残りが足りなければ建てない
    X.fits = function (l, id) { return basic(BY[id]) && l.length > 0 && X.blocks + l.length <= MAX && l.every(function (c) { return c[1] >= BASE && room(c[0], c[1], c[2]) && !code(c[0], c[1], c[2]); }); };
    X.many = function (l, id, r) { if (!X.fits(l, id)) return { ok: false, why: 'space' }; if (X.rest() < l.length) return { ok: false, why: 'brick' }; return act(l.map(function (c) { return [at(c[0], c[1], c[2]), 0, id * 4 + (BY[id].s ? (r || 0) & 3 : 0)]; })); };
    // 2マスの物の もう1つのマス
    function other(x, y, z, b, r) { return b.tall ? [x, y + 1, z] : b.long ? [x - DIR[r][0], y, z - DIR[r][2]] : null; }
    // 触ったマスから、もとのマスへ（2マスの物の どちらを触っても同じ物になる）
    X.root = function (x, y, z) {
      if (code(x, y, z) >> 2 !== FILL) return [x, y, z]; var l = [[x, y - 1, z]].concat(DIR.map(function (d) { return [x + d[0], y, z + d[2]]; }));
      for (var i = 0; i < l.length; i++) { var p = l[i], b = X.info(p[0], p[1], p[2]), o = b && other(p[0], p[1], p[2], b, X.rot(p[0], p[1], p[2])); if (o && o[0] === x && o[1] === y && o[2] === z) return p; } return [x, y, z];
    };
    function mine(v) { var b = BY[v >> 2]; return !!b && !b.nat; }              // 自分で置いた物か（土や岩を ほっただけなら、もう1つの世界の「もどす」は止めない）
    function run(op, back) { var l = []; op.forEach(function (o) { a[o[0]] = back ? o[1] : o[2]; l.push([o[0] % W, Math.floor(o[0] / (W * D)), Math.floor(o[0] / W) % D]); }); count(); if (op.some(function (o) { return mine(o[1]) || mine(o[2]); })) X.rev = ++REV; if (X.on) X.on(l); return l; }
    function act(op) { if (!op.length) return { ok: false, why: 'none' }; later = []; op.o = others(); past.push(op); if (past.length > KEEP) past.shift(); return { ok: true, cells: run(op) }; }
    function ok(x, y, z) { return inside(x, y, z) && !(rule.dome && !rule.dome(x, y, z)) && !(rule.cave && (x < 1 || z < 1 || x > W - 2 || z > D - 2 || y > H - 3)) && (!X.size || x >= X.size[0] && x < X.size[2] && z >= X.size[1] && z < X.size[3]); }
    function way(x, y, z) { return !!rule.way && rule.way(x, y, z); }              // 地下の はしごの前：いつでも立てるように、空けておく
    function room(x, y, z) { if (way(x, y, z)) return false; var b = X.info(x, y, z); return ok(x, y, z) && (!code(x, y, z) || b && b.water); }
    // 置く。だめな時は why＝full（数の上限）・kagu（家具の上限）・out（土地の外・高すぎ）・space（ほかの物がある）・body（自分が立っている）
    X.put = function (x, y, z, id, r, body) {
      var b = BY[id]; if (!b) return { ok: false, why: 'none' }; r = b.s ? (r || 0) & 3 : 0; if (!ok(x, y, z)) return { ok: false, why: rule.dome ? 'dome' : 'out' }; if (way(x, y, z)) return { ok: false, why: 'way' }; if (!room(x, y, z)) return { ok: false, why: 'space' };
      if (b.g === 'kagu' ? X.kagu >= KAGU : X.blocks >= MAX) return { ok: false, why: b.g === 'kagu' ? 'kagu' : 'full' }; if (X.left(id) < 1) return { ok: false, why: 'have' }; if (basic(b) && y >= base && X.rest() < 1) return { ok: false, why: 'brick' };
      var o = other(x, y, z, b, r); if (b.long && o && !room(o[0], o[1], o[2])) for (var i = 1; i < 4; i++) { var q = other(x, y, z, b, (r + i) & 3); if (room(q[0], q[1], q[2])) { r = (r + i) & 3; o = q; break; } }   // 奥が空いていなければ、空いている向きへ
      if (o && !room(o[0], o[1], o[2])) return { ok: false, why: 'space' };
      if (body && !b.pass && [[x, y, z]].concat(o ? [o] : []).some(function (c) { return body(c[0], c[1], c[2]); })) return { ok: false, why: 'body' };
      var op = [[at(x, y, z), code(x, y, z), id * 4 + r]]; if (o) op.push([at(o[0], o[1], o[2]), code(o[0], o[1], o[2]), FILL * 4]); return act(op);
    };
    X.cut = function (x, y, z) {
      var p = X.root(x, y, z), b; x = p[0]; y = p[1]; z = p[2]; if (!ok(x, y, z) || !code(x, y, z)) return { ok: false, why: 'none' }; if (y < 1) return { ok: false, why: 'floor' };   // いちばん下の土は、こわせない
      b = X.info(x, y, z); if (b && (b.hard || b.ore)) return { ok: false, why: b.ore ? 'ore' : 'hard' }; var op = [[at(x, y, z), code(x, y, z), 0]], o = b && other(x, y, z, b, X.rot(x, y, z)); if (o) op.push([at(o[0], o[1], o[2]), code(o[0], o[1], o[2]), 0]); var r = act(op); r.id = b && b.id; return r;
    };
    // 地下を ほる：たての2マス（人の高さ）を いっぺんに。はじめからある土と岩だけで、置いた物は こわさない
    X.dig = function (x, y, z) { var op = [], b, i, id = 0; for (i = 0; i < 2; i++) { b = X.info(x, y + i, z); if (b && b.nat && !b.hard && !b.ore && ok(x, y + i, z)) { op.push([at(x, y + i, z), code(x, y + i, z), 0]); id = b.id; } } var r = act(op); r.id = id; return r; };
    X.hole = function (l) { var w = []; l.forEach(function (c) { var b = X.info(c[0], c[1], c[2]); if (b && b.nat && !b.hard && !b.ore && ok(c[0], c[1], c[2])) { X.nature(c[0], c[1], c[2], 0); w.push(c); } }); return { n: w.length, at: w }; };   // 段の上の天井（1マスずつ）。「1つもどす」には入れない（もどすのは 置いた物が先。頭の所に 土がもどらない）
    // 「もどす」に入れずに変える（光る石を出す・取る。もどして もう一度取れないように）
    X.nature = function (x, y, z, v) { var i = at(x, y, z); [past, later].forEach(function (l) { l.forEach(function (op) { op.forEach(function (o) { if (o[0] === i) { o[1] = o[1] >> 2 === 124 ? 0 : o[1]; } }); }); }); a[i] = v; count(); if (X.on) X.on([[x, y, z]]); };
    // 向きを変える（やねの坂・家具だけ）
    X.turn = function (x, y, z) {
      var p = X.root(x, y, z), b = X.info(p[0], p[1], p[2]), r = X.rot(p[0], p[1], p[2]), i0 = at(p[0], p[1], p[2]); if (!b || !b.s || b.nat) return { ok: false, why: 'none' };
      if (!b.long) return act([[i0, a[i0], b.id * 4 + (r + 1 & 3)]]);
      // 奥へ2マスの物：次の向きから順に、①もとのマスを軸に ②もう1つのマスを軸に ③今のマスの どちらかに かかる所へ1マスずらす、で入る所をさがす。反対向き（頭と足を入れかえる）は 場所がいらないので、必ずどれかに回る
      var o = other(p[0], p[1], p[2], b, r), mine2 = function (c) { return c[1] === p[1] && (c[0] === p[0] && c[2] === p[2] || c[0] === o[0] && c[2] === o[2]); };
      for (var i = 1; i < 4; i++) { var nr = r + i & 3, d = DIR[nr], l = [p, [o[0] + d[0], o[1], o[2] + d[2]], o, [p[0] + d[0], p[1], p[2] + d[2]]]; if (i === 2) l = [o]; for (var k = 0; k < l.length; k++) { var h = l[k], q = other(h[0], h[1], h[2], b, nr); if (![h, q].every(function (c) { return mine2(c) || room(c[0], c[1], c[2]); })) continue; var m = {}, op = []; [[p, 0], [o, 0], [h, b.id * 4 + nr], [q, FILL * 4]].forEach(function (e) { m[at(e[0][0], e[0][1], e[0][2])] = e[1]; }); Object.keys(m).forEach(function (n) { op.push([+n, a[n], m[n]]); }); return act(op); } }
      return { ok: false, why: 'space' };
    };
    // けずる：同じ材料の、ほかの形にする（数は変わらない）。向きは、アーチなら となりのアーチの方（いっしょに 1つの門になる）、無ければ いまの向きのまま
    X.kezu = function (x, y, z, k, r) {
      var b = X.info(x, y, z), n = KEY[k], i = at(x, y, z), op; if (!b || !n || b === n && r == null || of(b) !== of(n) || !ok(x, y, z)) return { ok: false, why: 'none' }; op = [[i, a[i], n.id * 4 + (n.s ? (r == null ? X.rot(x, y, z) : r) & 3 : 0)]];
      function open(p, r) { var d = DIR[r + 1 & 3], q = [p[0] + d[0], p[1], p[2] + d[2]], c = X.info(q[0], q[1], q[2]); return c === n ? q : null; }                           // アーチの あいている方の となりが アーチか
      if (r == null && n.k === 'oya_arch') for (var j = 0; j < 4; j++) { var q = [x + DIR[j][0], y, z + DIR[j][2]], v, m; if (X.info(q[0], q[1], q[2]) !== n) continue; m = open(q, X.rot(q[0], q[1], q[2])); if (m && !(m[0] === x && m[2] === z)) continue; op[0][2] = n.id * 4 + (j + 3 & 3); v = at(q[0], q[1], q[2]); if (a[v] !== n.id * 4 + (j + 1 & 3)) op.push([v, a[v], n.id * 4 + (j + 1 & 3)]); break; }
      return act(op);
    };
    // もどす・やりなおす。その間に もう1つの世界（土地と地下）で同じ物を使っていたら、数が足りるか見る（足りなければ 何もしない。両方に同じ物が残ると、問題なしで増えてしまう）
    function others() { return all().reduce(function (n, w) { return w === X ? n : n + w.rev; }, 0); }
    function lack(op, back) { if (op.o === others()) return null; var n = 0, m = {}, k; op.forEach(function (o) { var fl = o[0] < base * W * D, f = BY[o[back ? 2 : 1] >> 2], t = BY[o[back ? 1 : 2] >> 2]; if (!fl && basic(f)) n--; if (!fl && basic(t)) n++;   /* はじめの地面のマスは、ふつうのブロックだけ数えない。特別な材料は、left と同じく 床に使った分も数える */
      if (f) m[KEY[of(f)].id] = (m[KEY[of(f)].id] || 0) - 1; if (t) m[KEY[of(t)].id] = (m[KEY[of(t)].id] || 0) + 1; }); if (n > 0 && X.rest() < n) return 'brick'; for (k in m) if (m[k] > 0 && X.left(+k) < m[k]) return 'have'; return null; }
    function step(from, to, back) { var op = from[from.length - 1], w = op && lack(op, back); if (!op) return { ok: false }; if (w) return { ok: false, why: w }; to.push(from.pop()); return { ok: true, cells: run(op, back) }; }
    X.undo = function () { return step(past, later, true); }; X.redo = function () { return step(later, past); };
    // 土地と地下を合わせて、持っている数より多く置いていないか（しまった家に もどす時に見る）
    X.over = function () { if (rule.pool != null && X.used() > rule.pool) return true; var m = {}; if (!rule.have) return false; all().forEach(function (w) { for (var i = 0, l = w.a; i < l.length; i++) { var b = BY[l[i] >> 2]; if (b && (b.buy || b.zai)) m[of(b)] = (m[of(b)] || 0) + 1; } }); return Object.keys(m).some(function (k) { return m[k] > (rule.have[k] || 0); }); }; X.steps = function () { return past.length; }; X.again = function () { return later.length; };
    // ぬる：置いてあるブロックを、選んだブロックに替える（坂の向きは そのまま）。家具どうしは替えない
    X.dye = function (x, y, z, id) { var b = X.info(x, y, z), n = BY[id], i; if (!b || !n || b.g === 'kagu' || b.hard || b.ore || y < 1 || !ok(x, y, z)) return { ok: false, why: 'dye' }; if (n.g === 'kagu') return { ok: false, why: 'pick' }; if (b.id === id) return { ok: false, why: 'same' }; if (X.left(id) < 1) return { ok: false, why: 'have' }; if (basic(n) && !basic(b) && y >= base && X.rest() < 1) return { ok: false, why: 'brick' }; i = at(x, y, z); return act([[i, a[i], id * 4 + (n.s ? a[i] & 3 : 0)]]); };
    // まとめて置く（見本の家など）。[[x,y,z,id,向き]…]。1回の「もどす」で全部もどる。物がある所はとばす
    X.stamp = function (l, clear) {
      var seen = {}, op = []; function set(c, v) { var i = at(c[0], c[1], c[2]); if (seen[i]) seen[i][2] = v; else if (a[i] !== v) op.push(seen[i] = [i, a[i], v]); }
      var gr = clear && rule.jimen && new Uint16Array(a.length); if (gr) rule.fill(root.TochiCore, gr);   /* 外の家は、その場所の地面（川や道）にもどす */
      if (clear) for (var i = 0; i < a.length; i++) { var v = gr ? gr[i] : i < W * D ? 8 : i < 2 * W * D ? 4 : 0; if (a[i] !== v) op.push(seen[i] = [i, a[i], v]); }
      l.forEach(function (c) { var b = BY[c[3]], r = c[4] || 0, o; if (!b || !ok(c[0], c[1], c[2])) return; var i = at(c[0], c[1], c[2]); if (!clear && a[i] && c[1] >= BASE) return; o = other(c[0], c[1], c[2], b, r); set(c, b.id * 4 + (b.s ? r : 0)); if (o) set(o, FILL * 4); }); return act(op);
    };
    X.clear = function () { return X.stamp([], true); };
    // 外の家：しき地の外の地面を、今の場所の地面に合わせる（地図が変わった時・ほかの所にしまった家を出した時）
    X.jimen = function () { if (!rule.jimen || X.broken) return X; var g = new Uint16Array(a.length), q = X.size; rule.fill(root.TochiCore, g); for (var i = 0; i < 2 * W * D; i++) { var x = i % W, z = Math.floor(i / W) % D; if (x < q[0] || x >= q[2] || z < q[1] || z >= q[3]) a[i] = g[i]; } return X; };
    // 外の家：しき地の地面を、はじめの地面から変えたマス（ぬっただけの花畑や道も、作った物として残す）。床に使った特別な材料があるかは tsuka
    X.nuri = function () { var o = [], q = X.size; if (!rule.jimen || X.broken) return o; var g = new Uint16Array(a.length); rule.fill(root.TochiCore, g); for (var i = 0; i < base * W * D; i++) { var x = i % W, z = Math.floor(i / W) % D; if (x >= q[0] && x < q[2] && z >= q[1] && z < q[3] && a[i] !== g[i]) o.push([x, Math.floor(i / W / D), z]); } return o; };
    X.tsuka = function () { if (X.blocks + X.kagu) return true; for (var i = 0; i < a.length; i++) { var b = BY[a[i] >> 2]; if (b && (b.buy || b.zai)) return true; } return false; };
    X.pack = function () { return pack(a); };
    // 立体の座標（1マス＝1、地面の上＝0）で、かべや床になるか。歩く時に使う。土地の外は、下が地面・まわりは見えないかべ
    X.solidAt = function (x, y, z) { x += W / 2; y += BASE; z += D / 2; if (x < 0 || x >= W || z < 0 || z >= D) return y < H + 6; if (y < 0) return true; if (y >= H) return false; var i = code(x, y, z) >> 2; if (i === FILL) { var p = X.root(x, y, z), q = X.info(p[0], p[1], p[2]); return !!q && !q.pass; } return !!BY[i] && !BY[i].pass; };
    // 画面の指の先にあるマスと、その面。o＝目の場所、d＝向き（どちらもマスの座標）、wet＝水にも当てる、cap＝この高さから上は無い物とする（中を見ている時）
    X.ray = function (o, d, wet, cap, soil) {                               // soil＝地下で、この高さから上の土と岩は 描いていないので 当てない
      var p = [Math.floor(o[0]), Math.floor(o[1]), Math.floor(o[2])], st = d.map(function (v) { return v > 0 ? 1 : -1; }), td = d.map(function (v) { return v ? Math.abs(1 / v) : 1e9; }), t = d.map(function (v, i) { return v ? (v > 0 ? p[i] + 1 - o[i] : o[i] - p[i]) * td[i] : 1e9; }), n = [0, 0, 0], T = 0;
      for (var i = 0; i < 400; i++) { var k = code(p[0], p[1], p[2]); if (T && k && !(soil && p[1] >= soil && BY[k >> 2] && BY[k >> 2].nat && !BY[k >> 2].hard) && p[1] < (cap || H) && inside(p[0], p[1], p[2]) && (wet || !(BY[k >> 2] && BY[k >> 2].water))) return { cell: p, n: n, t: T }; var m = t[0] < t[1] ? t[0] < t[2] ? 0 : 2 : t[1] < t[2] ? 1 : 2; T = t[m]; if (T > 160) return null; p[m] += st[m]; t[m] += td[m]; n = [0, 0, 0]; n[m] = -st[m]; } return null;
    };
    return X;
  }

  // ---- はじめの土地：屋根と家具のある小さい家（はじめから自分の家がある。ぬる・こわす・足すで、自分の物にしていく）と、木 ----
  function start() {
    var l = [], q = function (x, y, z, k, r) { l.push([x, y + BASE, z, KEY[k].id, r || 0]); }, x, y, z;
    [[6, 9], [25, 21], [24, 8]].forEach(function (t) { for (y = 0; y < 2; y++) q(t[0], y, t[1], 'maruta'); [[2, 1], [3, 2], [4, 1], [5, 1], [6, 0]].forEach(function (k) { for (x = -k[1]; x <= k[1]; x++) for (z = -k[1]; z <= k[1]; z++) if (k[0] === 5 ? !x || !z : Math.abs(x) + Math.abs(z) < k[1] * 2) q(t[0] + x, k[0], t[1] + z, 'ha'); if (!k[1]) q(t[0], k[0], t[1], 'ha'); }); });
    for (x = 12; x < 19; x++) for (z = 12; z < 17; z++) q(x, -1, z, 'ita');
    for (y = 0; y < 3; y++) for (x = 12; x < 19; x++) for (z = 12; z < 17; z++) { if (x > 12 && x < 18 && z > 12 && z < 16 || x === 15 && z === 16 && y < 2) continue; q(x, y, z, (x === 12 || x === 18) && (z === 12 || z === 16) ? 'maruta' : y === 1 && (z === 14 || z === 16 && (x === 13 || x === 17)) ? 'glass' : 'shiro'); }
    for (x = 11; x < 20; x++) { q(x, 3, 16, 'akayane', 0); q(x, 4, 15, 'akayane', 0); q(x, 3, 12, 'akayane', 2); q(x, 4, 13, 'akayane', 2); q(x, 4, 14, 'akayaneb'); } [12, 18].forEach(function (x) { for (z = 13; z < 16; z++) q(x, 3, z, 'shiro'); });
    q(15, 0, 16, 'door'); q(13, 0, 14, 'bed'); q(17, 0, 13, 'tsukue'); q(16, 0, 13, 'isu', 1); q(15, 0, 13, 'lamp'); q(17, 0, 15, 'ueki'); for (z = 17; z < 23; z++) q(15, -1, z, 'ishidatami'); q(13, 0, 18, 'hana'); q(17, 0, 18, 'hana'); q(12, 0, 20, 'saku'); q(13, 0, 20, 'saku'); q(17, 0, 20, 'saku'); q(18, 0, 20, 'saku'); return l;
  }
  root.TochiCore = { W: W, H: H, D: D, BASE: BASE, MAX: MAX, KAGU: KAGU, FILL: FILL, LIST: LIST, BY: BY, KEY: KEY, GROUPS: GROUPS, DIR: DIR, make: make, pack: pack, unpack: unpack, start: start, solidCube: solidCube };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiCore;
})(typeof window !== 'undefined' ? window : globalThis);
