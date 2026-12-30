// レースの画面・操作・音をまとめる部品。使い方は README.md。
//   Race.open({ who: 'boy_<服>' または 'girl_<服>_<髪>', quiz: function () { return { q, a, c } }, onAnswer: function (問題, 1回目で合ったか, { again }) {}, onResult: function (結果) { return 'ごほうびの ことば'; } }).then(function (結果の一覧) {})
// 保存はしない。あそぶページの Sound・Bgm・Pad があれば使い、無ければ音なし・自分の入力だけで動く
(function (root) {
  'use strict';
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, ''), VER = (document.currentScript && (document.currentScript.src.match(/\?.*$/) || [''])[0]) || '';
  // コース：[id, 名前, どんなコースか]。やさしい順。絵は m/pic_<id>.webp
  var COURSES = [['sakura', '桜《さくら》の道《みち》', '広《ひろ》くて走《はし》りやすい'], ['okashi', 'お菓子《かし》の国《くに》', 'ゼリーで3回《かい》はねる'], ['shima', '緑《みどり》の島《しま》', 'トンネルとジャンプ'], ['yuki', '夜《よる》の雪山《ゆきやま》', '曲《ま》がり道《みち》がいっぱい'], ['tani', '夕日《ゆうひ》の谷《たに》', '谷《たに》をとびこえる'], ['omocha', 'おもちゃ工場《こうじょう》', '床《ゆか》が動《うご》く'], ['obake', 'おばけの森《もり》', 'ふわふわ横切《よこぎ》る'], ['kyoryu', '恐竜《きょうりゅう》の島《しま》', '恐竜《きょうりゅう》が道《みち》をわたる'], ['umi', '海《うみ》の底《そこ》', '潮《しお》の流《なが》れで加速《かそく》'], ['uchu', '星空《ほしぞら》の宇宙《うちゅう》', 'トランポリンで3回《かい》とぶ'], ['matsuri', '妖怪《ようかい》の夏祭《なつまつ》り', '太鼓《たいこ》でジャンプ']];
  // カップ戦：続けて走って、点の合計で競う。問題は1レース3問（1問で門2つ）
  var CUPI = { hana: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5.6" r="4.2"/><circle cx="18" cy="10" r="4.2"/><circle cx="15.8" cy="17" r="4.2"/><circle cx="8.2" cy="17" r="4.2"/><circle cx="6" cy="10" r="4.2"/><circle cx="12" cy="12" r="3.4" fill="#ffe48a"/></svg>', taiyo: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5.6"/><path d="M10.6 1h2.8v4h-2.8zM10.6 19h2.8v4h-2.8zM1 10.6h4v2.8H1zM19 10.6h4v2.8h-4zM3.2 5.2l2-2L8 6 6 8zM16 18l2-2 2.8 2.8-2 2zM18.8 3.2l2 2L18 8l-2-2zM6 16l2 2-2.8 2.8-2-2z"/></svg>', hoshi: '<svg viewBox="0 0 24 24"><path d="M12 1.2l3.3 6.9 7.5 1-5.5 5.2 1.4 7.5L12 18.1l-6.7 3.7 1.4-7.5L1.2 9.1l7.5-1z"/></svg>', tsuki: '<svg viewBox="0 0 24 24"><path d="M15.5 1.8A10.4 10.4 0 1 0 22 16.4 9 9 0 0 1 15.5 1.8z"/></svg>', niji: '<svg viewBox="0 0 24 24"><g fill="none" stroke-width="3.2"><path stroke="#e8483f" d="M2 19a10 10 0 0 1 20 0"/><path stroke="#f0b400" d="M5.2 19a6.8 6.8 0 0 1 13.6 0"/><path stroke="#3f6fd0" d="M8.4 19a3.6 3.6 0 0 1 7.2 0"/></g></svg>' };   // カップの印（字が読めなくても選べるように）
  var CUPS = [{ id: 'hana', n: '花《はな》のカップ', l: ['sakura', 'shima', 'yuki'] }, { id: 'taiyo', n: '太陽《たいよう》のカップ', l: ['yuki', 'tani', 'omocha'] }, { id: 'hoshi', n: '星《ほし》のカップ', l: ['okashi', 'omocha', 'obake'] }, { id: 'tsuki', n: '月《つき》のカップ', l: ['kyoryu', 'umi', 'uchu'] }, { id: 'niji', n: '虹《にじ》のカップ', l: ['obake', 'matsuri', 'uchu'] }], PT = [10, 7, 5, 3, 2, 1];
  var LEVELS = ['やさしい', 'ふつう', 'むずかしい'];
  var NAME = { unicorn: 'ユニコーン', phoenix: 'フェニックス', ghost: 'フワフワン', grass: 'ハッパッパ', ice: 'カチコチン', metal: 'ガッチン', water: 'ジャブジャブン', boy: '男《おとこ》の子《こ》', girl: '女《おんな》の子《こ》' };
  // 乗る人（あなた＝冒険の主人公。ほかは仲間）と、車の形。どれも速さは同じ
  var RIDE = ['unicorn', 'phoenix', 'ghost', 'grass', 'ice', 'metal', 'water'], FORM = [['', 'レースカー'], ['truck', 'トラック'], ['dino', 'ワニ'], ['rocket', 'ロケット'], ['cake', 'ケーキ']];
  function okWho(id) { return /^(boy|girl)(_[a-z0-9]+){1,2}$/i.test(id) || RIDE.indexOf(id) >= 0; }
  var ITEM = { rocket: 'ロケット', boulder: 'ゴロゴロブロック', toy: 'つみき', shield: 'バリア' };
  var SVG = { cup: '<svg viewBox="0 0 24 24"><path d="M6 3h12v2h4v3c0 3-2 5-4.6 5.4A6 6 0 0 1 13 16.9V19h4v3H7v-3h4v-2.1a6 6 0 0 1-4.4-3.5C4 13 2 11 2 8V5h4zm0 4H4v1c0 1.6.8 2.7 2 3.2zm12 0v4.2c1.2-.5 2-1.6 2-3.2V7z"/></svg>', pause: '<svg viewBox="0 0 24 24" fill="#2b2340"><rect x="4" y="3" width="6" height="18" rx="1.5"/><rect x="14" y="3" width="6" height="18" rx="1.5"/></svg>', star: '<svg viewBox="0 0 24 24" fill="#ffd84a"><path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5L7 14.3 1.8 9.3l7.1-.9z"/></svg>', left: '<svg viewBox="0 0 24 24"><path d="M17 3v18L4 12z"/></svg>', right: '<svg viewBox="0 0 24 24"><path d="M7 3v18l13-9z"/></svg>' };
  // 曲は自作。さいごの1周は 速くする
  var BARS = 'C: c5 - e5 g5 - e5 g5 c6|G: b5 - g5 - d5 - g5 b5|Am: a5 - c6 a5 e5 - a5 c6|F: c6 - a5 - f5 - a5 -|C: g5 . g5 e5 c5 - e5 g5|G: d5 - g5 b5 d6 - b5 g5|F: a5 - f5 a5 c6 - a5 f5|G: g5 - - - b5 - d6 -|F: c6 - a5 f5 a5 - c6 -|G: b5 - g5 d5 g5 - b5 -|Em: g5 - b5 g5 e5 - g5 b5|Am: c6 - b5 a5 e5 - - .|F: f5 a5 c6 a5 f5 a5 c6 -|G: g5 b5 d6 b5 g5 b5 d6 -|C: c6 - g5 - e5 - g5 -|G: b5 - a5 - g5 - d5 -';
  function songs() { var B = root.Bgm; if (B && B.SONG && !B.SONG.race) { B.SONG.race = { bpm: 160, style: 'drive', drum: 'rock', bars: BARS }; B.SONG.race2 = { bpm: 180, style: 'drive', drum: 'rock', bars: BARS }; } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  // 問題を、答えの入った1つの式にする
  function full(q) { if (q.full) return q.full; if (/□/.test(q.q)) return q.q.replace('□', q.a).replace(/[。、]?\s*□(に入る数)?は？$/, ''); if (/いくつ/.test(q.q)) return q.q.replace('いくつ', ' ' + q.a + ' ').replace(/？$/, '').replace(/\s+/g, ' '); if (/\s*は？$/.test(q.q)) return q.q.replace(/\s*は？$/, ' ＝ ' + q.a); return q.q + ' → ' + q.a; }
  // 「漢字《かんじ》」を ふりがなにする（あそぶページで ふりがなを「なし」にしていれば 付けない）
  function ruby(s) { var on = !root.Ruby || root.Ruby.on !== false; return String(s).replace(/([一-龥々]+)《([^》]+)》/g, on ? '<ruby>$1<rt>$2</rt></ruby>' : '$1'); }
  function script(u, has) { return has() ? Promise.resolve() : new Promise(function (ok, ng) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = function () { s.remove(); ng(new Error('読めない: ' + u)); }; document.head.appendChild(s); }); }
  function css() { if (document.getElementById('rc-css')) return Promise.resolve(); return new Promise(function (ok, ng) { var l = document.createElement('link'); l.id = 'rc-css'; l.rel = 'stylesheet'; l.href = BASE + 'race.css' + VER; l.onload = ok; l.onerror = function () { l.remove(); ng(new Error('race.css が読めない')); }; document.head.appendChild(l); }); }
  function parts() { return Promise.all([css(), script(BASE + 'core.js' + VER, function () { return root.RaceCore; }), script(BASE + 'view.js' + VER, function () { return root.RaceView; }), script(BASE + 'parts.js' + VER, function () { return root.RaceParts; }), script(BASE + 'katachi.js' + VER, function () { return root.RaceKatachi; }), script(BASE + 'drift.js' + VER, function () { return root.RaceDrift; }).catch(function () {}), script(BASE + '../../game/gm3d_lib.js', function () { return root.GM_THREE; }), script(BASE + 'bun.js' + VER, function () { return root.RaceBun; }), script(BASE + 'douga/douga.js' + VER, function () { return root.RaceDouga; }).catch(function () {}), script(BASE + '../js/annai.js' + VER, function () { return root.Annai; }).catch(function (e) { if (root.console) console.error(e); })]); }   // 案内が読めない時は、案内なしで遊べる

  // 対戦の部品は、使うときだけ読む
  function vsParts() { return script(BASE + 'lib/jsqr.js', function () { return root.jsQR; }).then(function () { return script(BASE + 'lib/qrcode.js', function () { return root.qrcode; }); }).then(function () { return script(BASE + 'link.js' + VER, function () { return root.RaceLink; }); }).then(function () { return script(BASE + 'vs.js' + VER, function () { return root.RaceVs; }); }); }
  function ptParts() { return script(BASE + 'party.js' + VER, function () { return root.RaceParty; }); }
  function canVs() { return !!(root.RTCPeerConnection && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }

  function open(opt) {
    opt = opt || {};
    // small＝字が読めない子。ゲームの中身は きょうだいと同じ（本人 2026-12-28「かえるのは学習内容のみ。ゲームの中身は同じに」）。ちがうのは、問題の種類・文字がひらがな・札を押すと名前を声で読む（tell）こと、選ぶ画面の はじめの値（おまかせ・やさしい。変えたら次も残る）だけ
    var small = !!opt.small, F = small ? function (s) { return String(s).replace(/([一-龥々]+)《([^》]+)》/g, '$2'); } : ruby; if (small) { if (opt.level == null) opt.level = 0; if (opt.assist == null) opt.assist = 2; }
    (function () { var m = null; try { m = opt.store && opt.store.get('_set'); } catch (e) {} if (!m) return; if (m.v in [0, 1, 2]) opt.level = +m.v; if (m.h in [0, 1, 2]) opt.assist = +m.h; if (m.t in [0, 1]) opt.auto = +m.t; })();   // 前に選んだ 相手・ハンドル・アクセル
    var told0 = {};                                                             // 画面の短い説明を もう読んだか（開くたびに1回）
    function first1(k, t) { if (told0[k]) return; told0[k] = true; talk(t); }
    function talk(t, hit) { var Y = root.Yomi; if (small && t && Y && (Y.auto || hit) && (!Y.ok || Y.ok())) try { Y.say(t); } catch (e) {} }
    var S = { course: opt.course || (small ? 'sakura' : 'shima'), level: opt.level == null ? 0 : opt.level, assist: opt.assist == null || opt.assist === true ? 1 : +opt.assist, auto: opt.auto == null ? 1 : +opt.auto, who: opt.who || 'boy_fudan' }, from = opt.from || null, paid = false, done = [], maps = {}, dead = false, view = null, g = null, mode = 'menu', last = 0, acc = 0, raf = 0, gen = 0, timers = [];
    var el = document.createElement('div'); el.className = 'rc' + (small ? ' rc-sm' : ''); el.addEventListener('pointerdown', function (e) { if (e.isTrusted && el.classList.contains('rc-gp')) el.classList.remove('rc-gp'); }, true);   // さわったら 画面のボタンを また出す
    el.innerHTML = F('<canvas></canvas><div class="rc-load"><span>読《よ》みこみ中《ちゅう》…</span></div>'); document.body.appendChild(el);
    var $ = function (q) { return el.querySelector(q); }, SND = root.Sound, BGM = root.Bgm, song0 = BGM && BGM.want ? BGM.want() : null, field0 = root.Pad ? root.Pad.field : null, finish;
    function snd(k) { if (SND) SND.play(k); } function bgm(n) { if (BGM) BGM.play(n); }
    function later(f, ms) { var id = setTimeout(f, ms); timers.push(id); return id; } function clear() { timers.forEach(clearTimeout); timers = []; }

    // ---- エンジンと効果の音（部品の Sound と同じ音の口を使う） ----
    var eng = null, bell = 0;
    function engine(on) { var G = SND && SND.on && SND.ctx && SND.ctx(); if (eng) { try { eng.g.gain.setTargetAtTime(0, eng.G.currentTime, 0.05); eng.o.stop(eng.G.currentTime + 0.3); eng.p.stop(eng.G.currentTime + 0.3); } catch (e) {} eng = null; } if (!on || !G || G.state !== 'running') return; var o = G.createOscillator(), p = G.createOscillator(), f = G.createBiquadFilter(), n = G.createGain(); o.type = 'sawtooth'; p.type = 'square'; f.type = 'lowpass'; f.frequency.value = 420; n.gain.value = 0; o.connect(f); p.connect(f); f.connect(n); n.connect(G.destination); o.start(); p.start(); eng = { G: G, o: o, p: p, f: f, g: n }; }
    var humN = 0;
    function hum(k) { if (!eng || ++humN % 5) return; var t = eng.G.currentTime, h = 46 + k.v * 3.1 + (k.boost > 0 ? 26 : 0); eng.o.frequency.setTargetAtTime(h, t, 0.06); eng.p.frequency.setTargetAtTime(h * 0.502, t, 0.06); eng.f.frequency.setTargetAtTime(300 + k.v * 14, t, 0.1); eng.g.gain.setTargetAtTime(0.028, t, 0.1); }
    function beep(f, d, v, f2) { var G = SND && SND.on && SND.ctx && SND.ctx(); if (!G || G.state !== 'running') return; var o = G.createOscillator(), n = G.createGain(), t = G.currentTime; o.type = 'square'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); n.gain.setValueAtTime(v || 0.07, t); n.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(n); n.connect(G.destination); o.start(t); o.stop(t + d + 0.02); }

    // ---- 入力：画面のボタン、キーボード、本物のコントローラー。役割は スイッチのレースゲームで ふつうの並びに そろえる ----
    // A＝アクセル、B＝ブレーキ・バック、R＝ジャンプ・ドリフト、L＝アイテム（押し続けると後ろに構える）、X＝後ろを見る、＋＝とめる
    var KEY = { ArrowLeft: 'l', ArrowRight: 'r', ArrowDown: 'd', ArrowUp: 'u', Enter: 'A', z: 'A', x: 'B', c: 'X', a: 'L', s: 'R', ' ': 'R', Shift: 'L', Escape: 'P', p: 'P' }, key = {}, stick = 0, stickY = 0, T = {}, tap = {}, gp = {}, gx = 0, gy = 0, chose = opt.auto != null, seenPad = false, map = {};
    function down(k) { return !!(key[k] || gp[k] || T[k]); }
    function onKey(e) {
      var k = KEY[e.key] || KEY[(e.key || '').toLowerCase()]; if (!k) return; e.preventDefault(); e.stopPropagation(); var on = e.type === 'keydown'; if (on && e.repeat) return; key[k] = on; if (on) pressed(k); if (on) SND && SND.unlock();
    }
    function pressed(k) {                                                        // レース中はそのまま使い、選ぶ画面では わくを動かす
      if (k === 'P') return pause(); var o = $('.rc-ov'); if (!o) { if (k === 'R' || k === 'L') tap[k] = true; return; }
      var l = [].slice.call(o.querySelectorAll('button:not([disabled]):not([hidden])')), c = o.querySelector('.rc-cur'); if (!c) { c = o.querySelector('.go') || l[0]; if (c) c.classList.add('rc-cur'); if (k !== 'B' && (k !== 'A' || o.querySelector('[data-i],[data-y]'))) return; }   // 問題の画面では、枠が出ていない間の A は 枠を出すだけ
      if (k === 'A') return c && c.click(); if (k === 'B') { var b = o.querySelector('[data-back]'); return b && b.click(); }
      var R = c.getBoundingClientRect(), best = null, bd = 1e9; l.forEach(function (b) { if (b === c || k !== 'u' && b.classList.contains('rc-bk')) return; var q = b.getBoundingClientRect(), dx = q.left + q.width / 2 - R.left - R.width / 2, dy = q.top + q.height / 2 - R.top - R.height / 2, a = k === 'l' ? -dx : k === 'r' ? dx : k === 'd' ? dy : -dy, s = k === 'l' || k === 'r' ? Math.abs(dy) : Math.abs(dx); if (a < 6) return; if (a + s * 2.5 < bd) { bd = a + s * 2.5; best = b; } });
      if (best) { c.classList.remove('rc-cur'); best.classList.add('rc-cur'); best.scrollIntoView({ block: 'nearest' }); }
    }
    // Pad（あそぶページの部品）がある間は、ボタンの読み取りを そちらに任せず、ここで読む
    function pad() {
      var l = navigator.getGamepads ? [].filter.call(navigator.getGamepads(), function (q) { return q && q.connected; }) : [], n = {}, p = l.filter(function (q) { return q.buttons.some(function (b) { return b.pressed; }) || Math.abs(q.axes[0] || 0) > 0.3; })[0] || l[0]; if (!p) { gx = gy = 0; gp = {}; if (seenPad) { seenPad = false; el.classList.remove('rc-gp'); } return; } seenPad = true;
      var v = function (i) { return !!(p.buttons[i] && p.buttons[i].pressed); }, x = p.axes[0] || 0, y = p.axes[1] || 0, m = pm && pm[p.id]; if (m == null) { m = map[p.id]; if (m == null && $('.rc-ov') && (v(0) || v(1))) learn(p.id, m = v(1) ? 1 : 0); } var a = m == null ? 0 : m;   // 機械によって A と B の番号が逆。あそぶページで おぼえた物か、選ぶ画面で最初に押したほうを A とする
      n.A = v(a); n.B = v(1 - a); n.X = v(a ? 3 : 2); n.L = v(4) || v(6); n.R = v(5) || v(7); n.l = v(14) || x < -0.5; n.r = v(15) || x > 0.5; n.u = v(12) || y < -0.6; n.d = v(13) || y > 0.6; n.P = v(9) || v(8); gx = v(14) ? -1 : v(15) ? 1 : Math.abs(x) > 0.16 ? x : 0; gy = v(12) ? -1 : v(13) ? 1 : y;
      Object.keys(n).forEach(function (k) { if (n[k] && !gp[k]) { el.classList.add('rc-gp'); if (!chose && $('[data-t]')) { chose = true; $('[data-t="0"]').click(); } pressed(k); } }); gp = n;
    }
    function input() { var y = (key.d ? 1 : 0) - (key.u ? 1 : 0) || gy || stickY, r = { steer: (key.r ? 1 : 0) - (key.l ? 1 : 0) || gx || stick, go: down('A'), brake: down('B'), drift: down('R') || !!tap.R, item: down('L') || !!tap.L, up: false, down: false }; if (y && Math.abs(y) > 0.65 && Math.abs(y) > Math.abs(r.steer)) r[y < 0 ? 'up' : 'down'] = true; if (tap.y && !r.item) { r.up = tap.y < -0.65; r.down = tap.y > 0.65; } tap = {};   // L とスティックを いっしょに はなしたときも、向きを使う
      return r; }
    function release() { key = {}; T = {}; tap = {}; stick = stickY = 0; var k = $('.rc-knob'), s = $('.rc-stick'), r = $('.rc-ring'); if (k) k.style.transform = ''; if (s) s.classList.remove('on'); if (r) r.style.transform = ''; [].forEach.call(el.querySelectorAll('.rc-bt'), function (b) { b.classList.remove('dn'); }); }
    function touch() {
      var s = $('.rc-stick'), k = $('.rc-knob'), r = $('.rc-ring'), id = null, ox = 0, oy = 0, B = [].slice.call(el.querySelectorAll('.rc-bt')), P = {};
      function home() { var q = r.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2, q.width]; }
      function grab(e, far) { id = e.pointerId; r.style.transform = ''; var q = home(); ox = q[0]; oy = q[1]; if (!far && Math.hypot(e.clientX - ox, e.clientY - oy) >= q[2] * 0.62) { r.style.transform = 'translate(' + (e.clientX - ox) + 'px,' + (e.clientY - oy) + 'px)'; ox = e.clientX; oy = e.clientY; } oy = e.clientY; s.classList.add('on'); move(e); }   // 輪の外をさわったら、輪がそこへ来る
      function move(e) { if (e.pointerId !== id) return; var m = r.offsetWidth * 0.36, dx = Math.max(-1, Math.min(1, (e.clientX - ox) / m)), dy = Math.max(-1, Math.min(1, (e.clientY - oy) / m)); stick = Math.abs(dx) < 0.12 ? 0 : dx; stickY = dy; k.style.transform = 'translate(' + dx * m + 'px,' + dy * m * 0.8 + 'px)'; }
      function drop(e) { if (e.pointerId !== id) return; id = null; stick = stickY = 0; k.style.transform = ''; r.style.transform = ''; s.classList.remove('on'); }
      s.addEventListener('pointerdown', function (e) { e.preventDefault(); el.classList.remove('rc-gp'); if (id != null) return; try { s.setPointerCapture(e.pointerId); } catch (x) {} grab(e); });
      s.addEventListener('pointermove', move);
      // ボタン：A と R の間、L からスティックへは、指をすべらせると 両方押したことになる（X と B は 押し始めたときだけ）
      function sync() { T = {}; Object.keys(P).forEach(function (i) { T[P[i].a] = T[P[i].b] = true; }); B.forEach(function (b) { b.classList.toggle('dn', !!T[b.dataset.k]); }); }
      B.forEach(function (b) {
        b.addEventListener('pointerdown', function (e) { e.preventDefault(); el.classList.remove('rc-gp'); SND && SND.unlock(); try { b.setPointerCapture(e.pointerId); } catch (x) {} P[e.pointerId] = { a: b.dataset.k, b: b.dataset.k }; tap[b.dataset.k] = true; sync(); });
        b.addEventListener('pointermove', function (e) {
          var p = P[e.pointerId]; if (!p) return; if (p.a === 'A' || p.a === 'R') { var on = p.a, q = $('.rc-b' + (p.a === 'A' ? 'R' : 'A')).getBoundingClientRect(); if (e.clientX > q.left && e.clientX < q.right && e.clientY > q.top && e.clientY < q.bottom) on = p.a === 'A' ? 'R' : 'A'; if (on !== p.b) { p.b = on; if (on !== p.a) tap[on] = true; sync(); } }
          if (p.a === 'L') { if (id === e.pointerId) move(e); else if (id == null) { var h = home(); if (Math.hypot(e.clientX - h[0], e.clientY - h[1]) < h[2] * 0.6) grab(e, true); } }
        });
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { s.addEventListener(n, drop); B.forEach(function (b) { b.addEventListener(n, function (e) { if (!P[e.pointerId]) return; if (P[e.pointerId].a === 'L') tap.y = Math.abs(stickY) > Math.abs(stick) ? stickY : 0; delete P[e.pointerId]; drop(e); sync(); }); }); });
      $('.rc-ps').addEventListener('click', pause);
    }

    // ---- 選ぶ画面 ----
    function ov(html, cls, back) { off(); var o = document.createElement('div'), b; o.className = 'rc-ov ' + (cls || ''); o.innerHTML = F(html); if (small) [].forEach.call(o.querySelectorAll('.rc-c button'), mark); if (back) { b = bk(back); b.setAttribute('data-back', ''); o.appendChild(b); } el.appendChild(o); o.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { SND && SND.unlock(); snd('tap'); if (small && !b.closest('.rc-ask') && !b.closest('.an')) name(b); } }); if (root.Pad) root.Pad.field = null; return o; }
    // 字だけのボタンに絵を足す（字が読めない子だけ）：▶＝始める・続ける、まるい矢印＝もう一度、→＝次へ、？＝操作
    var MK = [[/^(スタート|レースへ|やってみる|つづける|あそぶ)/, '<path d="M7 4l13 8-13 8z" fill="currentColor"/>'], [/(さいしょから|もう1かい)/, '<path d="M18.500 9A7.500 7.500 0 1 0 19.500 13.500" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M21 3.500v7h-7z" fill="currentColor"/>'], [/^(つぎ)/, '<path d="M3 12h13M12 5l8 7-8 7" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/>'], [/^そうさ/, '<path d="M8 8.500a4 4 0 1 1 6 3.500c-1.600 1-2 1.600-2 3.200" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="19.800" r="1.900" fill="currentColor"/>']];
    function mark(b) { var t = b.textContent.trim(), m = !b.querySelector('svg') && MK.filter(function (x) { return x[0].test(t); })[0]; if (m) b.insertAdjacentHTML('afterbegin', '<svg class="rc-ic" viewBox="0 0 24 24" aria-hidden="true">' + m[1] + '</svg>'); }
    // 何番目からスタートするかの絵：旗へ向かう6台のうち、自分だけ色つき
    function rowOf(k) { for (var s = '', i = 6; i; i--) s += '<svg viewBox="0 0 30 22"><g fill="' + (i === k ? '#ff7a1a' : '#c9c2b4') + '" stroke="' + (i === k ? '#2b2340' : '#a79f90') + '" stroke-width="2" stroke-linejoin="round"><path d="M2 8h8l3-5h5l3 5 7 3v5H2z"/><circle cx="8" cy="17" r="4"/><circle cx="22" cy="17" r="4"/></g></svg>'; return '<p class="rc-r6" aria-hidden="true">' + s + '<svg viewBox="0 0 26 22"><path d="M4 2v19" stroke="#2b2340" stroke-width="3" stroke-linecap="round"/><path d="M5 3h18v12H5z" fill="#fff" stroke="#2b2340" stroke-width="2"/><path d="M5 3h6v6H5zM17 3h6v6h-6zM11 9h6v6h-6z" fill="#2b2340"/></svg></p>'; }
    // 押した札の名前を声で読む（字が読めない子だけ）
    function name(b) { var r = b.closest('.rc-row'), t = b.querySelector('b') || b, w = b.getAttribute('aria-label') || t.textContent || ''; if (b.closest('.rc-cp')) w = cupOf(b.getAttribute('data-u')).n; else if (r && (b.dataset.gr != null || b.dataset.cs != null)) return; w = String(w).replace(/《[^》]*》/g, '').replace(/[？?！]/g, '').trim(); if (w) talk(w === 'A' ? 'エー' : w.replace(/^Aを/, 'エーを ')); }
    // どの画面でも右上に「もどる」（あそぶページと同じ場所・見た目・言葉）。f＝1つ前の画面へもどる
    function bk(f) { var b = document.createElement('button'); b.className = 'rc-bk'; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4 3 12l8 8v-5h10V9H11z"/></svg>もどる'; b.addEventListener('click', f); return b; }
    // 途中で押したら 1回だけ聞く。yes＝もどる、no＝つづける
    // stay：問題の途中（答えた分は残る）
    function sure(yes, no, stay) { var o = ov('<div class="rc-pn rc-ask' + (stay ? ' rc-stay' : '') + '"><h2>' + (stay ? 'もどる？' : 'やめて、もどる？') + '</h2>' + (stay ? '<p class="rc-hint">つづきは のこるよ</p>' : '') + '<div class="rc-c"><button data-yes>もどる</button><button class="go" data-back>つづける</button></div></div>', 'mid'); o.querySelector('.go').onclick = no; o.querySelector('[data-yes]').onclick = yes; if (stay) talk('もどる？ つづきは のこるよ'); }
    var bx = null;   // 紙の問題の箱（呼ぶ側が レースの上に重ねて出す。opt.box）。画面が変わる時は、いっしょに閉じる
    function off() { if (bx) { bx.close(); bx = null; } var o = $('.rc-ov'); if (!o) return; if (o.classList.contains('rc-an') && root.Annai) root.Annai.stop(); o.remove(); }
    function row(n, k, l, v) { return '<div class="rc-row"><span>' + n + '</span><div>' + l.map(function (x) { return '<button data-' + k + '="' + x[0] + '" class="' + (String(x[0]) === String(v) ? 'on' : '') + '" aria-pressed="' + (String(x[0]) === String(v)) + '">' + (IC[k + x[0]] || '') + '<span>' + x[1] + '</span></button>'; }).join('') + '</div></div>'; }
    // 字だけでは分からない札の絵：相手の強さ＝矢印の数、ハンドル＝自動の光・助けの＋・なし、アクセル＝自動の矢印・A
    var IC = {"v0": "<svg class=\"rc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M8 4l8 8-8 8z\" fill=\"#6bcb57\" stroke=\"#2b2340\" stroke-width=\"1.8\" stroke-linejoin=\"round\"/></svg>", "v1": "<svg class=\"rc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 4l8 8-8 8z\" fill=\"#ffb02e\" stroke=\"#2b2340\" stroke-width=\"1.8\" stroke-linejoin=\"round\"/><path d=\"M12 4l8 8-8 8z\" fill=\"#ffb02e\" stroke=\"#2b2340\" stroke-width=\"1.8\" stroke-linejoin=\"round\"/></svg>", "v2": "<svg class=\"rc-ic\" viewBox=\"0 0 26 24\" aria-hidden=\"true\"><path d=\"M1 4l8 8-8 8z\" fill=\"#ff5a4d\" stroke=\"#2b2340\" stroke-width=\"1.8\" stroke-linejoin=\"round\"/><path d=\"M9 4l8 8-8 8z\" fill=\"#ff5a4d\" stroke=\"#2b2340\" stroke-width=\"1.8\" stroke-linejoin=\"round\"/><path d=\"M17 4l8 8-8 8z\" fill=\"#ff5a4d\" stroke=\"#2b2340\" stroke-width=\"1.8\" stroke-linejoin=\"round\"/></svg>", "h2": "<svg class=\"rc-ic\" viewBox=\"-1 -1 26 26\" aria-hidden=\"true\"><path d=\"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.5 11h17M12 14v6.5\" fill=\"none\" stroke=\"#2b2340\" stroke-width=\"2.6\"/><circle cx=\"12\" cy=\"12.4\" r=\"2.6\" fill=\"#2b2340\"/><path d=\"M19 0l1.6 3.4L24 5l-3.4 1.6L19 10l-1.6-3.4L14 5l3.400-1.600z\" fill=\"#ffb02e\" stroke=\"#2b2340\" stroke-width=\"1.2\" stroke-linejoin=\"round\"/></svg>", "h1": "<svg class=\"rc-ic\" viewBox=\"-1 -1 27 26\" aria-hidden=\"true\"><path d=\"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.5 11h17M12 14v6.5\" fill=\"none\" stroke=\"#2b2340\" stroke-width=\"2.6\"/><circle cx=\"12\" cy=\"12.4\" r=\"2.6\" fill=\"#2b2340\"/><path d=\"M15 16h3v-3h4v3h3v4h-3v3h-4v-3h-3z\" fill=\"#6bcb57\" stroke=\"#2b2340\" stroke-width=\"1.4\" stroke-linejoin=\"round\"/></svg>", "h0": "<svg class=\"rc-ic\" viewBox=\"-1 -1 26 26\" aria-hidden=\"true\"><path d=\"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.5 11h17M12 14v6.5\" fill=\"none\" stroke=\"#2b2340\" stroke-width=\"2.6\"/><circle cx=\"12\" cy=\"12.4\" r=\"2.6\" fill=\"#2b2340\"/></svg>", "t1": "<svg class=\"rc-ic\" viewBox=\"0 0 22 24\" aria-hidden=\"true\"><path d=\"M3 6l7 6-7 6zM12 6l7 6-7 6z\" fill=\"#3fa9ff\" stroke=\"#2b2340\" stroke-width=\"1.8\" stroke-linejoin=\"round\"/></svg>", "t0": "<svg class=\"rc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"10\" fill=\"#fff8e6\" stroke=\"#2b2340\" stroke-width=\"2.4\"/><path d=\"M8 17l4-10.500L16 17M9.400 13.500h5.200\" fill=\"none\" stroke=\"#2b2340\" stroke-width=\"2.400\" stroke-linejoin=\"round\"/></svg>"};
    function picks() { return opt.pick ? opt.pick.map(function (p) { return row(p.n, 'p-' + p.k, p.list, p.get()); }).join('') : ''; }
    function rowC() { var c = COURSES[at()], K = want && cupOf(want); if (K) return '<div class="rc-row rc-co"><span>コース</span><div><button data-cs><i class="rc-cu">' + SVG.cup + '</i><b>' + K.n + '</b><em>かえる</em></button></div></div>'; return '<div class="rc-row rc-co"><span>コース</span><div><button data-cs>' + pic(c[0]) + '<b>' + c[1] + '</b><em>かえる</em></button></div></div>'; } function rowV(n) { return row(n || '相手《あいて》', 'v', LEVELS.map(function (n, i) { return [i, n]; }), S.level); }
    function at() { for (var i = 0; i < COURSES.length; i++) if (COURSES[i][0] === S.course) return i; return 0; }
    // ---- 車えらび：乗る人と 車の形を 絵で選ぶ。選んだ物は store の '_me' に覚える ----
    var hero = S.who, cart = opt.cart || {}; (function () { var m = null; try { m = opt.store && opt.store.get('_me'); } catch (e) {} if (!m) return; if (RIDE.indexOf(m.who) >= 0) S.who = m.who; if (FORM.some(function (f) { return f[0] === m.form; })) S.form = m.form; })();
    function part(k) { return cart[k] && root.RaceParts ? root.RaceParts.get(cart[k], k) : null; }
    function look() { var c = part('body'), t = part('tire'), f = part('flag'); return { form: S.form || '', color: c && c.color, tire: t && t.id, flag: f && f.id }; }
    function toot() { var h = part('horn'); if (h) root.RaceParts.horn[h.id].forEach(function (n) { later(function () { beep(n[1], n[2], 0.05, n[3]); }, n[0] * 1000); }); }
    function face(id) { return '<img alt="" src="' + BASE + 'm/ride_' + id.split('_')[0] + '.webp' + VER + '">'; }
    function formPic(id) { return '<img alt="" src="' + BASE + 'm/form_' + (id || 'kart') + '.webp' + VER + '">'; }
    function rowG() { return '<div class="rc-row rc-co rc-gr"><span>車《くるま》</span><div><button data-gr>' + face(S.who) + formPic(S.form) + '<b></b><em>かえる</em></button></div></div>'; }
    function garage(back) {
      var o = ov('<div class="rc-pn rc-ga"><h2>車《くるま》をかえよう</h2><p>乗《の》る人《ひと》</p><div>' + [hero].concat(RIDE).map(function (id) { var on = id === S.who; return '<button data-ri="' + id + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + face(id) + '<b>' + (id === hero ? 'あなた' : NAME[id]) + '</b></button>'; }).join('') + '</div><p>車《くるま》の形《かたち》<small>速《はや》さは同《おな》じ</small></p><div>' + FORM.map(function (f) { var on = f[0] === (S.form || ''); return '<button data-fo="' + f[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + formPic(f[0]) + '<b>' + f[1] + '</b></button>'; }).join('') + '</div><div class="rc-c"><button class="go">これにする</button></div></div>', 'mid cs', back); first1('gr', 'のる ひとと、くるまの かたちを えらぼう');
      o.addEventListener('click', function (e) {
        var b = e.target.closest('[data-ri],[data-fo]'); if (!b) return; if (b.hasAttribute('data-ri')) S.who = b.getAttribute('data-ri'); else S.form = b.getAttribute('data-fo');
        [].forEach.call(b.parentNode.children, function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); if (opt.store) try { opt.store.set('_me', { who: RIDE.indexOf(S.who) >= 0 ? S.who : '', form: S.form || '' }); } catch (x) {}
      });
      o.querySelector('.go').onclick = back;
    }
    var want = null, cup = null;                                                 // want＝選ぶ画面で選んだカップ、cup＝いま走っているカップ { id, i: 何レース目か, ids, pts, log }
    // おまけの1回（opt.okawari＝{ n(): あと何回, use(走り終わったか) }）。問題なしで、いちばん前から、門も全部光らせて走る。減るのは、ゴールした時か、4回目の走り始め（とちゅうで重くなって やめた時は、まだ残る）。カップ戦と対戦には使わない
    var okaOn = false, freeOn = false;                                         // freeOn＝問題なしで遊べる時間（opt.free）。4問できた時と同じ所から走る。コインの数には入れない
    function oka() { try { return !want && !(vs && vs.on) && !!(opt.okawari && opt.okawari.n() > 0); } catch (e) { return false; } }
    function okaGo() { okaOn = true; freeOn = false; log = []; paid = false; mode = 'ask'; lit = [true, true, true, true]; since = 0; try { opt.okawari.use(false); } catch (e) {} start(); }
    function cupOf(id) { return CUPS.filter(function (c) { return c.id === id; })[0]; }
    function next() { S.course = COURSES[(at() + 1) % COURSES.length][0]; }
    function pic(id) { return '<img alt="" src="' + BASE + 'm/pic_' + id + '.webp' + VER + '">'; }
    // コースを絵で選ぶ。押したら決まって、前の画面へもどる
    function courses(back) {
      var o = ov('<div class="rc-pn rc-cs"><h2>コースを選《えら》ぼう</h2><div>' + COURSES.map(function (c) { var on = !want && c[0] === S.course; return '<button data-c="' + c[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + pic(c[0]) + (mate() && best(c[0]) ? '<em>記録《きろく》 ' + clockOf(best(c[0]).t) + '</em>' : '') + '<b>' + c[1] + '</b><span>' + c[2] + '</span></button>'; }).join('') + (vs && vs.on ? '' : '<p class="rc-ch"><b>カップ戦《せん》</b><small>3コース続《つづ》けて走《はし》る</small><i>↓</i></p><div class="rc-cp">' + CUPS.map(function (c) { return '<button data-u="' + c.id + '" class="' + (want === c.id ? 'on' : '') + '" aria-pressed="' + (want === c.id) + '"><b><i class="rc-cu c-' + c.id + '">' + CUPI[c.id] + '</i><span>' + c.n.replace('のカップ', '<s>のカップ</s>') + '</span></b><span>' + c.l.map(pic).join('') + '</span></button>'; }).join('') + '</div>') + '</div></div>', 'mid cs', back); first1('cs', 'はしる コースを えらぼう。したの カップは、3つ つづけて はしるよ');
      o.addEventListener('click', function (e) { var b = e.target.closest('[data-c],[data-u]'); if (!b) return; want = b.getAttribute('data-u'); S.course = want ? cupOf(want).l[0] : b.getAttribute('data-c'); back(); });
    }
    // 前の自分（ゴースト）と走るか。はじめは「なし」。記録のあるコースを選んだ時だけ出す（本人 2026-12-28「前の自分との差を出されるのを娘が嫌と言っている」）
    function mate() { var o = null; try { o = store.get('_gh'); } catch (e) {} return !!(o && o.on); }
    function rowB() { return want || !best(S.course) ? '' : row('前《まえ》の自分《じぶん》', 'g', [[0, 'なし'], [1, 'いっしょに走《はし》る']], mate() ? 1 : 0); }
    function rowH() { return row('ハンドル', 'h', [[2, 'おまかせ'], [1, 'おたすけ'], [0, '自分《じぶん》で']], S.assist) + row('アクセル', 't', [[1, '自動《じどう》'], [0, 'Aを押《お》す']], S.auto); }
    // 選ぶボタンの動き。changed は、キャラを変えたとき
    function wire(o, changed, tell) {
      o.addEventListener('click', function (e) {
        var b = e.target.closest('button'), d = b && b.dataset, p; if (!b || !b.closest('.rc-row')) return;
        if (d.cs != null) return courses(vs && vs.on ? vs.room : menu); if (d.gr != null) return garage(vs && vs.on ? vs.room : menu); if (d.v) S.level = +d.v; else if (d.g) { try { store.set('_gh', { on: +d.g }); } catch (x) {} } else if (d.h) { S.assist = +d.h; if (tell) tell(); } else if (d.t) { S.auto = +d.t; if (e.isTrusted) chose = true; } else (opt.pick || []).forEach(function (q) { if (b.hasAttribute('data-p-' + q.k)) { p = q.set(b.getAttribute('data-p-' + q.k)); if (p) S.who = hero = p; } });
        [].forEach.call(b.parentNode.children, function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); if (p) prepare(); if (p && changed) changed(); if (d.v || d.h || d.t) try { store.set('_set', { v: S.level, h: S.assist, t: S.auto }); } catch (x) {}
      });
    }
    function home() { menu(); }                                                 // 「もどる」で行く所
    function menu() {
      if (mode !== 'menu') kiroku(U.run < 1 ? 'menu' : 'quit'); cupEnd(); settle(); okaOn = false; if (vs && vs.on) return vs.room(); if (pt) pt.close();
      paid = back = false; now = null; mode = 'menu'; engine(false); bgm('town'); hud(false); prepare(); first1('menu', 'くるまと コースを えらんで、スタートを おしてね');
      var o = ov('<div class="rc-tt rc-out"><span>ブロック</span> <span>カート</span></div><div class="rc-pn">' + picks() + rowG() + rowC() + rowV() + rowH() + rowB() + '<p class="rc-hint"><span data-say></span><br>' + (oka() ? '' : '問題《もんだい》に正解《せいかい》すると、前《まえ》からスタート！') + '</p>' + (oka() ? '<p class="rc-oka"><svg viewBox="0 0 48 32" aria-hidden="true"><path d="M3 5h42v7a4 4 0 0 0 0 8v7H3v-7a4 4 0 0 0 0-8z" fill="#ff8a1f" stroke="#2b2340" stroke-width="2.6" stroke-linejoin="round"/><path d="m24 8 2.500 5.200 5.700.700-4.200 3.900 1.100 5.600-5.100-2.800-5.100 2.800 1.100-5.600-4.200-3.900 5.700-.700z" fill="#fff"/></svg><b>もう1回《かい》できるよ！</b><span>おまけのレースは、問題《もんだい》なし</span></p>' : '') + '<div class="rc-c">' + '<button data-help>操作《そうさ》と技《わざ》</button>' + (canVs() || navigator.getGamepads ? '<button data-many><svg class="rc-ic" viewBox="0 0 25.500 22" aria-hidden="true"><circle cx="8" cy="8" r="4" fill="#ff7a1a" stroke="#2b2340" stroke-width="1.8"/><path d="M1.500 21c0-9 13-9 13 0z" fill="#ff7a1a" stroke="#2b2340" stroke-width="1.8"/><circle cx="18" cy="8" r="4" fill="#2f7dff" stroke="#2b2340" stroke-width="1.8"/><path d="M12.500 21c0-9 11.500-9 11.500 0z" fill="#2f7dff" stroke="#2b2340" stroke-width="1.8"/></svg><span>みんなで対戦《たいせん》</span></button>' : '') + '<button class="go" data-go>スタート</button></div></div>', 'pick', opt.solo ? null : close);
      var SAY = ['助《たす》けなしで走《はし》る', '落《お》ちそうな時《とき》だけ助《たす》ける', '自動《じどう》で曲《ま》がる'], tell = function () { o.querySelector('[data-say]').innerHTML = F(SAY[S.assist]); }; tell(); wire(o, null, tell); if (oka() && !told0.oka) { told0.oka = true; voice('もう1回 できるよ。おまけの レースは、問題なしで 走れるよ'); }
      o.addEventListener('click', function (e) {
        var b = e.target.closest('button'), d = b && b.dataset; if (!b) return; if (d.help != null) return help(menu);
        if (d.go != null) return want ? intro('cup', cupStart) : intro('solo', oka() ? okaGo : ask); if (d.many != null) return many();
      });
    }
    // ---- 始まりの案内：やること・うごかしかたを、手本と声で（部品は ../js/annai.js、文は bun.js）。開くたびに、遊び方ごとに1回だけ。続きからの時は出さない ----
    var told1 = {};
    function guide(k, n) { var k0 = k; if (small && k === 'solo' && S.assist === 2 && S.auto) k = 'small'; var b = root.RaceBun && root.RaceBun.of(k, { n: n || 1, auto: S.auto, pad: seenPad }); if (!b || !root.Annai) return null; root.RaceBun.put(root.Annai); var d = root.RaceDouga ? root.RaceDouga.of(k, { auto: S.auto, pad: seenPad }, BASE) : null, id = 'race' + (k0 === 'solo' ? '' : '_' + k0) + (small ? '_k' : ''); return { id: id, key: d ? id + '#d2' : id, t: 'ブロック カート', img: BASE + 'm/pic_' + S.course + '.webp' + VER, te: { k: 'race', m: [k === 'small' || k === 'party' ? '' : 'L', k === 'party' || seenPad ? 'pad' : ''] }, goal: b.goal, how: b.how, more: b.more, still: !!opt.still, dou: d, F: F, ov: function (h) { var o = ov(h.replace('mi-pn', 'rc-pn'), 'mid rc-an', function () { o.querySelector('[data-bk]').click(); }); return o; } }; }
    // f＝案内のあとにする事。no＝もどった時にする事（省くと home）。みんなで対戦は、参加・接続の前に出す（本人 2026-12-28「解説 → 人数 → 問題」）
    function intro(k, f, no, n) {
      var q = told1[k] ? null : guide(k, n), my = gen; if (!q) return f();
      told1[k] = true; q.back = function () { told1[k] = false; (no || home)(); }; root.Annai.start(q).then(function () { if (!dead && my === gen) f(); });
    }
    // みんなで対戦：1台の画面を分ける（party.js）か、iPad 2台をつなぐ（vs.js）か
    function many() {
      want = null;
      var o = ov('<div class="rc-pn rc-many"><h2>みんなで対戦《たいせん》</h2>' + (navigator.getGamepads ? '<button data-pt><svg class="rc-ig" viewBox="0 0 64 42" aria-hidden="true"><rect x="13" y="2" width="38" height="23" rx="4" fill="#cfe6ff" stroke="#2b2340" stroke-width="2.4"/><path d="M32 2v23" stroke="#2b2340" stroke-width="2"/><rect x="10" y="29" width="17" height="10" rx="5" fill="#ff7a1a" stroke="#2b2340" stroke-width="2.2"/><rect x="37" y="29" width="17" height="10" rx="5" fill="#2f7dff" stroke="#2b2340" stroke-width="2.2"/></svg><b>この1台《だい》で</b><span>' + (small ? '2〜4にん。コントローラーを ひとり 1つ' : '2〜4人《にん》。1人《ひとり》に1つ、コントローラー') + '</span></button>' : '') + (canVs() ? '<button data-vs><svg class="rc-ig" viewBox="0 0 64 42" aria-hidden="true"><rect x="2" y="8" width="24" height="28" rx="4" fill="#cfe6ff" stroke="#2b2340" stroke-width="2.4"/><rect x="38" y="8" width="24" height="28" rx="4" fill="#cfe6ff" stroke="#2b2340" stroke-width="2.4"/><path d="M28 18h8M28 26h8" stroke="#ff8a1f" stroke-width="3" stroke-linecap="round"/></svg><b>2台《だい》をつないで</b><span>' + (small ? 'ふたりで。ひとり 1だい' : '2人《ふたり》。1人《ひとり》に1台《だい》') + '</span></button>' : '') + '</div>', 'mid', menu); first1('many', 'この 1だいで あそぶか、2だいを つないで あそぶか、えらぼう');
      o.addEventListener('click', function (e) { var b = e.target.closest('button'), d = b && b.dataset; if (!b) return; if (d.vs != null) versus(b); else if (d.pt != null) party(b); });
    }
    function party(b) { b.disabled = true; ptParts().then(function () { if (dead || mode !== 'menu') return; intro('party', function () { pt = pt || root.RaceParty.make(api4); pt.open(); }, many); }).catch(function (e) { if (root.console) console.error(e); b.disabled = false; b.textContent = '読みこめなかった'; }); }
    var TIPS = [['スタート', '「2」が出《で》たらAを押《お》す。早《はや》いと止《と》まる'], ['ドリフト', '曲《ま》がりながらRを押《お》す。火花《ひばな》が出《で》たらはなすと加速《かそく》'], ['ジャンプ台《だい》', '飛《と》ぶ時《とき》にRを押《お》すと加速《かそく》'], ['風《かぜ》よけ', '前《まえ》の車《くるま》のすぐ後《うし》ろにいると加速《かそく》'], ['守《まも》る', 'Lを押《お》したままで後《うし》ろを守《まも》る。はなすと使《つか》う']];
    function help(back) {
      var o = ov('<div class="rc-pn"><h2>操作《そうさ》と技《わざ》</h2><p class="rc-keys"><span><b>A</b>アクセル</span> <span><b>B</b>ブレーキ・バック</span> <span><b>R</b>ジャンプ・ドリフト</span> <span><b>L</b>アイテム</span> <span><b>X</b>後《うし》ろを見《み》る</span></p><dl class="rc-tips">' + TIPS.map(function (t) { return '<dt>' + t[0] + '</dt><dd>' + t[1] + '</dd>'; }).join('') + '</dl></div>', 'mid', back); first1('help', 'よみたい ところを さわると、こえで よむよ');
      if (small) o.querySelector('.rc-tips').addEventListener('click', function (e) { var d = e.target.closest('dt,dd'); if (!d) return; var a = d.tagName === 'DT' ? d : d.previousElementSibling; talk(a.textContent + '。' + a.nextElementSibling.textContent); });
    }
    // ---- 2台の対戦（vs.js）。つながっている間は vs.on ----
    var t0 = 0, clock = function () { return (performance.now() - t0) / 1000 - 2.85; }, vs = null, api2 = { share: function () { return lit ? share(log) : 0; }, F: F, S: S, el: el, VER: VER, ov: ov, snd: snd, picks: function () { return picks() + rowG(); }, rowC: rowC, rowV: rowV, rowH: rowH, wire: wire, cast: cast, start: start, dead: function () { return dead; }, g: function () { return g; }, mode: function (m) { mode = m; }, pre: function (k) { pre = k; start(); }, thanks: function () { if (pre === 'wait' && mode === 'race') msg('そろった！<br><small>待《ま》ってくれて、ありがとう</small>', 'ok', 1.6); }, racing: function () { return !pre && (mode === 'race' || mode === 'goal' || mode === 'count'); },
      menu: function () { clear(); menu(); }, loaded: function () { return ready; }, begin: function () { mode = 'ask'; pre = null; prepare(); ask(); }, okWho: okWho, known: function (m) { return COURSES.some(function (c) { return c[0] === m.course; }) && LEVELS[m.level] && Array.isArray(m.cpu) && m.cpu.length === 4 && m.cpu.every(function (n) { return NAME[n] && n !== 'boy' && n !== 'girl'; }); },
      lobby: function () { mode = 'menu'; engine(false); bgm('town'); hud(false); prepare(); },
      // 相手との通信が切れた：レース中なら コンピューターが代わって続ける
      cut: function (inRoom) { if (dead) return; var was = pre; pre = null; if (was) { release(); engine(false); hud(false); bgm('town'); } else if (mode === 'race' || mode === 'goal' || mode === 'count') { g.cut(); var rs = $('.rc-res'); if (rs) { rs.insertAdjacentHTML('beforebegin', F('<p class="rc-lkt end"><b>相手《あいて》との対戦《たいせん》は終《お》わった。</b>次《つぎ》は1人《ひとり》で走《はし》る</p>')); var en = $('.rc-ov [data-no]'); if (en) en.remove(); var bb = bk(menu); bb.setAttribute('data-back', ''); $('.rc-ov').appendChild(bb); } if (mode !== 'goal') msg('<small>相手《あいて》との通信《つうしん》が切《き》れた<br>コンピューターが代《か》わって走《はし》る</small>', 'ng', 3); return; } clear(); mode = 'menu'; var o = ov('<div class="rc-pn rc-ask"><h2>相手《あいて》との通信《つうしん》が切《き》れた</h2><p class="rc-hint">相手《あいて》が対戦《たいせん》をやめたか、Wi-Fiが切《き》れた</p><div class="rc-c"><button class="go">わかった</button></div></div>', 'mid'); o.querySelector('.go').onclick = menu; } };
    // ---- 1台の画面を分けて 2〜4人（party.js）。参加の画面から結果までは pt.on ----
    var pt = null, api4 = { free: free, store: function () { return store; }, grade: function () { return Math.max(1, Math.min(4, +opt.grade || +opt.kata || 2)); }, F: F, S: S, el: el, NAME: NAME, ITEMS: Object.keys(ITEM), star: SVG.star, pauseIcon: SVG.pause, esc: esc, full: full, ov: ov, off: off, intro: intro, snd: snd, cast: cast, quiz: quiz, start: start, drill: function () { return ready.then(function () { if (dead || mode !== 'ask') return false; view.reset(); g = build(g.karts.map(function (k) { return k.id; }), null, null, null, 99); g.go(g.men.map(function () { return 0; }));  g.events.length = 0; return true; }); }, prepare: prepare, later: later, clear: clear, press: pressed, bk: bk, sure: sure, learn: learn, shape: shape, fill: fill, shapeOf: shapeOf, told: told, pace: function (q) { return yo('pace', [q], null); }, look: function (q) { return yo('look', [q], true); }, waku: function (a, n, f) { return YO.waku(a, n, f); }, qid: qid, redo: redo, gates: gatesOf, share: share, dash: { of: dashOf, fresh: sdNew, note: sdNote, fg: function () { return FG; } }, up: function () { beep(330, 0.7, 0.05, 880); }, known: function (id) { var m = pm && pm[id]; return m == null ? map[id] : m; }, leave: leave, view: function () { return view; }, g: function () { return g; }, mode: function (m) { if (m) mode = m; if (m === 'ask') since = 0; return mode; }, icon: function (k) { return BASE + 'm/icon_' + k + '.webp' + VER; },
      map: function (c) { mx = c.getContext('2d'); }, pause: function () { pause(); }, menu: function () { clear(); menu(); }, quiet: function () { hud(false); engine(false); bgm('town'); el.classList.add('rc-gp'); },
      note: function (x, sec) { if (paid) { paid = false; log = []; } U.ans++; since = 0; if (missed(x.q, x.again)) x.w = 1; log.push(x); if (opt.onAnswer) try { opt.onAnswer(x.q, x.ok && !x.again && !x.w, { again: x.again, ok: x.ok, w: x.w, pick: x.pick, sec: sec }); } catch (e) {} },
      // 記録とコインは、1人目が「いつもの」問題で答えた分だけ（l が無ければ何もしない）
      paid: function (l, muryo) { kiroku('goal'); mode = 'end'; release(); engine(false); bgm('win'); if (!l) return ''; var r = tally(g.result(), l), t = ''; r.free = !!muryo; if (opt.onResult) try { t = opt.onResult(r); } catch (e) {} return t; } };
    function versus(b) { b.disabled = true; vsParts().then(function () { if (dead || mode !== 'menu') return; intro('vs', function () { vs = vs || root.RaceVs.make(api2); vs.open(); }, many); }).catch(function (e) { if (root.console) console.error(e); b.disabled = false; b.textContent = '読みこめなかった'; }); }
    function go() { if (vs && vs.on) vs.ready(); else start(); }
    function cast() { if (cup) return cup.ids; var l = ['unicorn', 'phoenix', 'ghost', 'grass', 'ice', 'metal', 'water'], i, j, x; for (i = l.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); x = l[i]; l[i] = l[j]; l[j] = x; } l = l.filter(function (n) { return n !== S.who && !(vs && vs.on && n === vs.peer); }); return [S.who].concat(l.slice(0, 5)); }
    // 問題の種類：4問なら 2問目がほかの教科（opt.quiz('sub')、無ければ算数）、4問目が「形」（katachi.js、opt.kata＝始まりの段 を渡した時だけ）。カップ戦も同じ
    function kind(at) { return small ? '' : at === 1 ? 'sub' : at === 3 ? 'kata' : ''; }
    function shape(lv) { return !small && opt.kata && root.RaceKatachi ? root.RaceKatachi.make(lv || level().lv, Math.random) : null; }
    function level() { var o = null; try { o = store.get('_ka'); } catch (e) {} var k = Math.max(1, Math.min(4, +opt.kata || 1)); return o && o.lv && (!opt.grade || o.g === k) ? o : { lv: k, g: k }; }   // g＝始めた学年。学年の設定が変わったら、その学年から
    function shaped(q, ok) { if (q.kata && root.RaceKatachi) try { store.set('_ka', root.RaceKatachi.next(level(), ok)); } catch (e) {} }
    function qid(q) { return q.id || q.q; }
    function plain(t) { return String(t).replace(/《[^》]*》/g, ''); }
    // 問題の文・図・選ぶ物を入れる。big＝問いの箱、b＝選ぶボタン
    // q.x＝小さい子の絵の問題（chiisai.js の1問）：問いの字は小さく、絵を大きく。🔊 で もう一度 読む
    function fill(q, big, b) { var K = root.RaceKatachi; if (q.x) { big.innerHTML = '<button class="rc-hear" aria-label="もう いちど きく"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>' + esc(q.say) + '</span></button>' + (q.x.show.length ? '<span class="rc-pics' + (q.x.sh ? ' sh' : '') + (q.x.show.length > 5 ? q.x.n ? ' mn' : ' sq' : '') + '" style="--n:' + q.x.show.length + '">' + q.x.show.map(function (h) { return h === '？' ? '<i class="q">？</i>' : '<i>' + h + '</i>'; }).join('') + '</span>' : ''); big.querySelector('.rc-hear').onclick = function () { talk(q.say, true); }; return b.forEach(function (x, i) { x.innerHTML = q.x.op[i].h; }); } big.innerHTML = F(esc(q.q)); if (q.fig && K) big.insertAdjacentHTML('afterend', '<div class="rc-fig">' + K.svg(q.fig) + '</div>'); b.forEach(function (x, i) { if (q.c[i] == null) return x.remove(); x.innerHTML = q.cf && K ? K.svg(q.cf[i]) + '<em>' + q.c[i] + '</em>' : F(esc(q.c[i])); }); }
    function shapeOf(q) { if (q.x) return { art: true, wide: 1 }; var l = plain(q.q).length, m = Math.max.apply(null, q.c.map(function (c) { return plain(c).length; })); return { long: l > 11 || m > 4, wide: m, fig: !!q.fig, pick: !!q.cf }; }
    function how(q, i) { var t = q.hows && q.hows[i] || q.how || (q.sub && q.see && q.see.lines ? [].concat(q.see.lines).join(' ') : ''); return t ? '<small>' + F(esc(t)) + '</small>' : ''; }
    // まちがえた時に見せる答え。式は全部、長い文と図の問題は 答えだけ
    function told(q, i) { if (q.x) return '<span class="rc-told">' + q.x.op[q.c.indexOf(q.a)].h + '</span>'; return F(esc(q.sub || q.fig ? '「' + q.a + (q.fig && !q.cf ? 'こ' : '') + '」' : full(q))) + how(q, i); }
    function missLine(q) { var K = root.RaceKatachi; return q.cf && K ? '<li class="rc-mf">' + F(esc(q.q)) + ' ' + K.svg(q.fig) + '→' + K.svg(q.cf[q.c.indexOf(q.a)]) + '</li>' : '<li>' + F(esc(full(q))) + '</li>'; }
    function quiz(k) { var q = null; try { q = opt.quiz && opt.quiz(k); } catch (e) {} return q && q.c && q.c.length >= 2 ? q : null; }
    // ---- 走る前の問題：時間は計らない。正解した数だけ 加速の門が光る。まちがえた問題は、答えを見せて 最後にもう一度 ----
    // 出てすぐ（0.35秒）は 答えを受けない（前の画面の連打で 答えてしまわないように）。「もどる」は1問目だけ（途中で押して やり直しにならないように）
    // 走る前に出すのは、出し直しも入れて MOST 問まで（本人 2026-12-28「問題の数は4問に」）
    var MOST = 4, ASKS = 4, log = [], lit = null, now = null;                                // now＝いま出ていて、まだ答えていない問題
    // 門は6つ。at 問目で光る門（1つ・2つ・1つ・2つ）
    function gatesOf(at) { return [[0], [1, 2], [3], [4, 5]][at]; }
    function wide(l) { var w = [false, false, false, false, false, false]; l.forEach(function (ok, at) { if (ok) gatesOf(at).forEach(function (k) { w[k] = true; }); }); return w; }
    // ---- スタートの場所（本人 2026-12-28「問題の正答率によって前からスタートできるように。子供にもわかるように」）----
    // 0（いちばん後ろ）〜1（いちばん前）。1回目で合った問題は1つ分、出し直しで合った問題は半分。まちがえても下がらない
    function share(l, n) { var by = []; l.forEach(function (x) { if (x.ok) by[x.at] = Math.max(by[x.at] || 0, x.again ? 0.5 : 1); }); return Math.min(1, by.reduce(function (a, b) { return a + (b || 0); }, 0) / (n || ASKS)); }
    var want1 = 0;                                                             // 問題の画面の後ろで、自分の車が いま進んでいく場所
    // 正解した時：問題の箱を少しの間 かくして、車が前の車をぬいて進む所を見せる。then＝見せ終わったら
    function forward(o, l, then) {
      later(function () { if (mode !== 'ask' || !o.isConnected) return then(); want1 = share(l); o.classList.add('mi'); var c = document.createElement('div'); c.className = 'rc-up rc-out noruby'; c.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 12h5v9h8v-9h5z" fill="#ffe14d" stroke="#2b2340" stroke-width="2" stroke-linejoin="round"/></svg><b></b>'; o.appendChild(c); up(); beep(330, 0.7, 0.05, 880); later(then, 1350); }, 450);
    }
    function up() { var b = $('.rc-up b'), k = g && g.me && g.me.rank; if (b && k && b.dataset.v !== String(k)) { var first = !b.dataset.v; b.dataset.v = k; b.innerHTML = k + '<small>' + (small ? 'い' : '<ruby>位<rt>い</rt></ruby>') + '</small>'; if (!first) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); snd('dodge'); } } }
    // ---- 走る前の問題の途中を残す（本人 2026-12-28「間違えて戻るを押しちゃうと、またゼロからになっちゃう」）----
    // 問題を出した時と答えた時に、その場で store へ。次に始めた時は、同じ問題から続き。日が変わるか、本番のレースが始まったら消す。カップ戦は別に残す（何レース目か・前のレースの答えも）
    function day() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
    function slot() { return cup ? '_tc' : '_to'; }
    function hold() { try { store.set(slot(), JSON.parse(JSON.stringify({ d: day(), sm: small, log: log, now: now, cup: cup }))); } catch (e) {} }
    function kept(k) { var o = null; try { o = store.get(k || slot()); } catch (e) {} return o && o.d === day() && o.sm === small && Array.isArray(o.log) && (o.log.length || o.now) ? o : null; }
    function drop() { try { if (store.get(slot())) store.set(slot(), null); } catch (e) {} }
    // ---- 走るのに要る正解の数（本人 2026-12-28「選択式の場合は2問以上正解しないとミニゲームには進ませない。1問だともう一度残り3問やり直し」）----
    // 足りない時は、まちがえた問題だけを、選ぶ場所を入れかえてもう一度。2回やっても足りなければ、そこで通す（ずっと遊べない形にはしない。Claude案）。小さい子も同じ（本人 2026-12-29「ゲームの内容は同じ」）
    // 出し直す問題は opt.again(もとの問題, 何回目, 最後か) が作る（冒険と同じ：小学生の紙は数字を変える・小さい子は別の問題）。紙の問題（opt.box）は、REDO 回やっても足りない時に、最後にやさしい問題を1回
    // やり直しの問題は again が 2（1回目）・3（2回目）・4（最後のやさしい問題）。何回目かは log から分かるので、途中で閉じても続く。コインは、これまでどおり1回目の正解だけ
    var PASS = opt.pass == null ? 2 : +opt.pass, REDO = opt.redo == null ? 2 : +opt.redo;
    function redo(l, solo) {
      var by = [], m = 0, top = REDO + (solo && opt.box && !small && l.some(function (x) { return x.q.sub === 'pk'; }) ? 1 : 0), q0, q; l.forEach(function (x) { (by[x.at] = by[x.at] || []).push(x); if (+x.again > 1) m = Math.max(m, +x.again - 1); });
      by = by.filter(Boolean); var ng = by.filter(function (b) { return !b.some(function (x) { return x.ok; }); }), ok = by.length - ng.length, pk = ng.filter(function (b) { return b[0].q.sub === 'pk'; }), left = m ? (m > REDO ? pk : ng).filter(function (b) { return !b.some(function (x) { return +x.again === m + 1; }); }) : [], first = !left.length;
      if (first) { if (!ng.length || ok >= PASS || m >= top) return null; if (m >= REDO) ng = pk; if (!ng.length) return null; m++; left = ng; }   // 最後のやさしい問題は、紙の問題だけ
      q0 = left[0][0].q; try { q = solo && opt.again ? opt.again(q0, m, m > REDO) : null; } catch (e) {} return { q: q && q.c && q.c.length > 1 ? q : turn(q0), from: q0, last: m > REDO, at: left[0][0].at, again: m + 1, first: first, need: PASS - ok };
    }
    function turn(q) { var o = Object.assign({}, q), k = q.c.map(function (c, i) { return i; }), i, j, t; for (i = k.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = k[i]; k[i] = k[j]; k[j] = t; } ['c', 'cf', 'hows'].forEach(function (n) { if (Array.isArray(q[n]) && q[n].length === k.length) o[n] = k.map(function (z) { return q[n][z]; }); }); if (q.x && Array.isArray(q.x.op) && q.x.op.length === k.length) o.x = Object.assign({}, q.x, { op: k.map(function (z) { return q.x.op[z]; }) }); return o; }   // 絵の札（x.op）も、答え（c）と同じ順に
    // 手書きの計算が要るのに、まだ書いていない（本人 2026-12-28「手書きしていない場合は無効に」）。見分けとメモは呼ぶ側（opt.kaku）。まちがいには数えない。1台を分ける対戦は、メモを出す所が無いので使わない
    // 前にまちがえたまま もどった問題か（opt.missed）。今度合っても、1回目の正解（コイン）には数えない。log の w
    function missed(q, again) { try { return !again && !!(opt.missed && opt.missed(q)); } catch (e) { return false; } }
    function wants(q) { try { return !small && !!(opt.kaku && opt.kaku(q)); } catch (e) { return false; } }
    // ---- 問題だけを先に見せる（本人 2026-12-29。札を短い間 伏せる形は、待つだけで考えないのでやめた）----
    // はじめは「わかった！」だけを出し、押すと答えの札が出る。早いまちがいが続いたら、数の答えは数字を入れる形にする（keypad）。決めるのは呼ぶ側（opt.yomu、無ければ何もしない）。罰や時計は見せない
    var YO = small ? null : opt.yomu || null;
    function yo(k, a, z) { try { return YO && YO[k] ? YO[k].apply(null, a) : z; } catch (e) { return z; } }
    function veil(q, W, pn, open) { pn.classList.add('yom'); if (W.voice) yo('say', [q, pn.querySelector('.rc-big')], null); YO.waku(pn.querySelector('.rc-ans'), W.cap, function () { pn.classList.remove('yom'); if (root.Yomi && W.voice) Yomi.stop(); open(); }); }   // 「もどる？」を見ている間に時間が来ても、必ず開ける
    // 数字を入れる形。fm＝答えの形（「あまり」「cm」などは先に出しておく）。done(入れた答え) が false なら、まだ受け付けていない
    function keypad(box, q, fm, done) {
      var dot = /\d\.\d/.test(q.q + q.c.join()), V = fm.slice(1).map(function () { return ''; }), at = 0, full = function (t) { return /^\d+(\.\d+)?$/.test(t); }, K = dot ? ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '.', '消す', '決定'] : ['1', '2', '3', '4', '5', '消す', '6', '7', '8', '9', '0', '決定'], NM = { '消す': '消《け》す', '決定': '決定《けってい》', '次': '次《つぎ》' };
      box.className = 'rc-key' + (dot ? ' dot' : ''); box.innerHTML = '<div class="rc-kd' + (fm.who ? ' rc-kw' : '') + '">' + (fm.who ? '<div class="rc-kn">' + fm.nm.map(function (t, i) { return '<button data-w="' + i + '">' + F(esc(t)) + '</button>'; }).join('') + '</div>' + (fm.mid ? '<span>' + F(fm.mid) + '</span>' : '') : '') + fm.map(function (t, i) { return (t.trim() ? '<span>' + F(esc(t.trim()).replace(/^時$/, '時《じ》').replace(/^分$/, '分《ふん》')) + '</span>' : '') + (i < fm.length - 1 ? '<button data-f="' + i + '" aria-label="答えの数"></button>' : ''); }).join('') + '</div><div class="rc-kg">' + K.map(function (k) { return '<button data-y="' + k + '"' + (k === '決定' ? ' class="ok1"' : k === '消す' ? ' class="er"' : '') + '>' + F(NM[k] || k) + '</button>'; }).join('') + '</div>';
      var f = [].slice.call(box.querySelectorAll('[data-f]')), wb = [].slice.call(box.querySelectorAll('[data-w]')), ok = box.querySelector('[data-y="決定"]'); if (fm.who) fm.at = -1; wb.forEach(function (b, i) { b.onclick = function () { fm.at = i; snd('tap'); draw(); }; });
      function draw() { f.forEach(function (b, i) { b.textContent = V[i] || '　'; b.classList.toggle('on', i === at); }); wb.forEach(function (b, i) { b.classList.toggle('on', i === fm.at); }); ok.disabled = !full(V[at]) || !!fm.who && fm.at < 0; var nx = V.some(function (t, i) { return i !== at && !full(t); }); ok.dataset.nx = nx ? '1' : ''; ok.innerHTML = F(NM[nx ? '次' : '決定']); }
      f.forEach(function (b, i) { b.onclick = function () { at = i; draw(); }; });
      var tap1 = function (b) { var k = b.dataset.y, n; if (k === '決定') { if (!full(V[at]) || fm.who && fm.at < 0) return; n = V.findIndex(function (t) { return !full(t); }); if (n >= 0) { at = n; return draw(); } return done(yo('typed', [fm, V], '')); }
        if (k === '消す') V[at] = V[at].slice(0, -1); else if (V[at].length < 6 && !(k === '.' && (!V[at] || V[at].indexOf('.') >= 0))) V[at] = V[at] === '0' && k !== '.' ? k : V[at] + k; draw(); }, ks = box.querySelectorAll('[data-y]');
      if (window.Osu) Osu.on(ks, tap1, function (b) { return b === ok && !b.dataset.nx; }); else ks.forEach(function (b) { b.onclick = function () { tap1(b); }; }); draw();   // 指が重なっても、少しずれても入る（../js/osu.js）
    }
    // 問題のあいだに「もどる」を押した時：たしかめてから 選ぶ画面へ。答えた分は store に残す（「レースへ」を押して読みこみを待つ間に もどった時も。書くのは、もどると決めた時だけ＝走り始めた後に 同じ分が残って、コインが二重にならないように）。stay＝「つづける」で もとの画面 o にもどった時
    function away(o, stay) { o.remove(); sure(function () { hold(); now = null; back = false; gen++; home(); }, function () { off(); el.appendChild(o); stay(); }, true); }
    // old：前の snap() の log（ページを読み直したあとの続き）。答えた分は数えたまま、次の問題から始める
    function free() { try { return !!(opt.free && opt.free()); } catch (e) { return false; } }
    function ask(old, q0) {
      if (!old && opt.old) try { opt.old(); } catch (e) {}   // 前の日に続けなかった分は、上書きする前に渡す（日をまたいで開いたままだった時）
      since = 0; okaOn = freeOn = false; var my = gen, n = 0, re = [], used = {}, K = old ? null : kept(); if (K) { old = K.log; q0 = K.now; } log = []; lit = []; now = null; paid = false; mode = 'ask'; want1 = share(Array.isArray(old) ? old : []);
      (Array.isArray(old) ? old : []).forEach(function (x) { log.push(x); lit[x.at] = x.ok; used[qid(x.q)] = 1; if (!x.again) { n = x.at + 1; if (!x.ok) re.push({ q: x.q, at: x.at }); } else re = re.filter(function (r) { return r.at !== x.at; }); });
      if (free()) { freeOn = true; lit = [true, true, true, true]; if (opt.hajime && !(vs && vs.on)) { Promise.resolve(opt.hajime()).catch(function (e) { console.error(e); return true; }).then(function (y) { if (y && my === gen) go(); }); return; } return go(); }   // hajime＝紙から光の玉が入る場面（kamidama.js）。途中だった問題も出さない（答えた分は log に残り、コインになる）
      if (q0 && q0.again === true) q0 = null;   // ?r=42 までの、3問のころの出し直しの続き
      if (q0 && q0.again) { re = re.filter(function (r) { return r.at !== q0.at; }); show(q0.q, q0.at, q0.again, q0.w); } else if (q0) { used[qid(q0.q)] = 1; n = q0.at + 1; show(q0.q, q0.at, false, q0.w); } else next();
      function next() { var q = null, at = n, i; if (n < ASKS) { for (i = 0; i < 12 && (!q || used[qid(q)]); i++) q = kind(at) === 'kata' && shape() || quiz(kind(at)) || q; if (!q) { lit = null; return go(); } used[qid(q)] = 1; n++; return show(q, at, false); } if (re.length && log.length < MOST) { i = re.shift(); return show(i.q, i.at, true); } var r = redo(log, true); if (r) return r.first ? more(r) : show(r.q, r.at, r.again, 0, r.from); all(); }
      // 問題のあいだの画面には、どれにも出口を付ける。1人の時は「もどる」（答えた分は残る）、2台の対戦は「対戦をやめる」
      function quitB() { return vs && vs.on ? '<button data-stop>対戦《たいせん》をやめる</button>' : ''; }
      function exit(o) { var b = o.querySelector('[data-stop]'); if (b) vs.stop(b); return o; }
      function more(r) { var o = exit(ov('<div class="rc-pn rc-ask">' + lamps(-1) + (small ? '<h2>もういちど やってみよう</h2>' : '<h2>もう一度《いちど》やってみよう</h2><p class="rc-hint">' + (r.last ? '最後《さいご》は、やさしい問題《もんだい》だよ' : 'メダル あと' + r.need + '枚《まい》で、レースが始《はじ》まるよ') + '</p>') + '<div class="rc-c">' + quitB() + '<button class="go">やってみる</button></div></div>', 'mid ask', vs && vs.on ? null : function () { away(o, function () { t = Date.now(); }); })), t = Date.now(); o.querySelector('.go').onclick = function () { if (Date.now() - t > 350) show(r.q, r.at, r.again, 0, r.from); }; talk('もういちど、やってみよう'); }
      function lamps(at) { var h = ''; for (var i = 0; i < ASKS; i++) h += '<i class="' + (lit[i] ? 'on' : lit[i] === false ? 'no' : '') + (i === at ? ' at' : '') + '">★</i>'; return '<div class="rc-lamps" aria-label="光った門 ' + lit.filter(Boolean).length + '">' + h + '</div>'; }
      // 紙の問題は、冒険と同じ問題の画面で解く（opt.box。数字を入れる・漢字を書く・ヒント・メモ・後回し は 全部そちらの決まり）。ここは、何問目か・合ったか・もどった時の続き だけを持つ
      // w＝もう1回まちがえた後（続きで合っても 1回目の正解にはしない）、from＝やり直しの時の もとの問題（先に考え方を見せる）
      function box(q, at, again, w, from) {
        var t0 = Date.now(), mine, ok = null; off();
        // 答えが決まった その時に残す（「正解！」を見せている間に更新しても、同じ問題をもう一度数えないように）
        function commit(v) { if (ok != null || bx !== mine || dead || my !== gen) return; U.ans++; since = 0; ok = !!v; lit[at] = ok; now = null; log.push({ at: at, q: q, ok: ok, pick: null, again: again }); hold(); if (opt.onAnswer) try { opt.onAnswer(q, ok && !again, { again: again, ok: ok, box: true, sec: Math.round((Date.now() - t0) / 1000) }); } catch (e) {} }
        mine = bx = opt.box({ q: q, again: +again || 0, w: !!w, from: from, duo: !!(vs && vs.on), at: at, need: PASS, marks: [0, 1, 2, 3].map(function (i) { return lit[i] === true ? 1 : lit[i] === false ? 2 : 0; }),
          done: commit, miss: function () { if (now) { now.w = 1; hold(); } }, swap: function (q2) { q = q2; now = { q: q, at: at, again: again }; hold(); } });
        mine.then(function (x) {
          if (bx !== mine || dead || my !== gen || mode !== 'ask') return; if (x) commit(x.ok); bx = null;
          if (!x) { if (!(vs && vs.on)) { now = null; gen++; return home(); } var o = ov('<div class="rc-pn rc-ask"><h2>対戦《たいせん》をやめる？</h2><p class="rc-hint">やめると、相手《あいて》とのつながりが切《き》れるよ</p><div class="rc-c"><button data-yes>やめる</button><button class="go">つづける</button></div></div>', 'mid ask'); mark(o.querySelector('.go')); o.querySelector('[data-yes]').onclick = function () { vs.quit(); }; o.querySelector('.go').onclick = function () { show(q, at, again, now && now.w); }; return; }
          var p;
          if (!ok) return next(); p = ov('<div class="rc-pn rc-ask">' + lamps(at) + '</div>', 'mid ask'); forward(p, log, function () { if (my === gen && mode === 'ask') next(); });
        }, function (e) { if (root.console) console.error(e); if (bx !== mine || dead || my !== gen) return; bx.close(); bx = null; opt.box = null; show(q, at, again, 0); });   // 箱が出せない時は、レースの画面で出す
      }
      function show(q, at, again, w, from) {
        if (small && !(q && q.small)) q = quiz('') || q;   // 小さい子には、残っていた小学生の問題を出さない（設定が変わった後の続き）。絵と声の問題に差し替える
        now = { q: q, at: at, again: again, w: w ? 1 : 0 }; hold(); if (opt.box && !small && q.sub === 'pk') { K = null; return box(q, at, again, w, from); }
        var t0 = Date.now(), t1 = t0, shut = false, z = shapeOf(q), fm = yo('form', [q], null), o = ov('<div class="rc-pn rc-ask' + (z.art ? ' rc-art' : '') + (z.long ? ' rc-long' : '') + (z.wide > 5 ? ' rc-wide' : z.wide > 3 ? ' rc-w4' : '') + (z.wide > 9 ? ' rc-tall' : '') + (z.fig ? ' rc-hasf' : '') + (z.pick ? ' rc-pickf' : '') + '">' + lamps(at) + '<p class="rc-no">' + (cup ? '第《だい》' + (cup.i + 1) + 'レース ' : '') + (again ? 'もう一度《いちど》' : (at + 1) + '問目《もんめ》') + '</p><b class="rc-big"></b><div class="rc-ans">' + q.c.map(function (c, i) { return '<button data-i="' + i + '"></button>'; }).join('') + '</div><p class="rc-say" role="status">' + (K && (K = null, true) ? '続《つづ》きからだよ' : 'ゆっくり考《かんが》えていいよ') + '</p><div class="rc-c">' + quitB() + '</div></div>', 'mid ask', vs && vs.on ? null : back0), b = [].slice.call(o.querySelectorAll('[data-i]')), over = false, pn = o.querySelector('.rc-pn'), big = o.querySelector('.rc-big');
        fill(q, big, b); if (fm) { pn.classList.add('rc-typ'); keypad(o.querySelector('.rc-ans'), q, fm, function (v) { answer(-1, v); }); b = []; if (seenPad) o.querySelector('[data-y="1"]').classList.add('rc-cur'); if (!K) o.querySelector('.rc-say').innerHTML = F('数字《すうじ》を押《お》して、決定《けってい》'); } else if (seenPad) b[0].classList.add('rc-cur'); var st = o.querySelector('[data-stop]'); if (st) vs.stop(st); function back0() { away(o, function () { t1 = Date.now(); if (over === 'done') next(); }); }
        talk(q.say);
        var W = fm || again || z.pick ? null : yo('wait', [q, 0], null); if (W) { shut = true; veil(q, W, pn, function () { shut = false; t1 = Date.now(); }); }
        b.forEach(function (x, i) { x.onclick = function () { answer(i, q.c[i]); }; });
        function answer(i, v) {
          if (over || shut || dead || my !== gen || Date.now() - t1 < 350) return; if (wants(q)) { var w = o.querySelector('.rc-say'); w.className = 'rc-say ng'; w.innerHTML = F('メモに書《か》いて計算《けいさん》してから、答《こた》えよう。'); return; } over = true; U.ans++; since = 0; var ok = fm ? !!yo('same', [v, q.a], false) : v === q.a, say = o.querySelector('.rc-say'); lit[at] = ok; now = null; var mw = missed(q, again) ? 1 : 0; log.push({ at: at, q: q, ok: ok, pick: v, again: again, w: mw }); if (!ok && !again) re.push({ q: q, at: at }); if (!(again && ok)) yo('log', [q, ok, fm ? 99 : (Date.now() - t0) / 1000, +again || 0]); hold();   // 答えを見た後の正解は数えない
          if (fm) { o.querySelector('.rc-key').classList.add(ok ? 'ok' : 'ng'); o.querySelectorAll('.rc-key button').forEach(function (y) { y.disabled = true; y.classList.remove('rc-cur'); }); }
          b.forEach(function (y, j) { y.disabled = true; y.classList.remove('rc-cur'); y.classList.toggle('ok', q.c[j] === q.a); y.classList.toggle('ng', j === i && !ok); });
          o.querySelector('.rc-lamps').outerHTML = lamps(at); snd(ok ? 'friend' : 'put'); if (opt.onAnswer) try { opt.onAnswer(q, ok && !again && !mw, { again: again, ok: ok, w: mw, pick: v, sec: Math.round((Date.now() - t0) / 1000) }); } catch (e) {}
          say.className = 'rc-say ' + (ok ? 'ok' : 'ng'); say.innerHTML = F(ok ? '正解《せいかい》！ 前《まえ》へ進《すす》むよ' : '答《こた》えは ') + (ok ? '' : told(q, i)); if (!again) shaped(q, ok); if (ok) talk('せいかい！'); else talk('こたえは ' + (!q.x ? q.a : (q.x.op.filter(function (o) { return o.a; })[0] || {}).say || 'これだよ')); if (ok) return forward(o, log, function () { if (my !== gen || mode !== 'ask') return; if (o.parentNode) next(); else over = 'done'; });
          o.querySelector('.rc-pn').classList.add('miss'); var c = o.querySelector('.rc-c'); c.innerHTML = F(quitB() + '<button class="go">次《つぎ》へ</button>'); exit(o); c.querySelector('.go').onclick = next; if (seenPad) c.querySelector('.go').classList.add('rc-cur');   // まちがえたときは、答えを見てから 自分で進む
        }
      }
      function all() { if (!g) { ready.then(function () { if (my === gen && mode === 'ask') all(); }, function () {}); return; } var k = lit.filter(Boolean).length, o = exit(ov('<div class="rc-pn rc-ask">' + lamps(-1) + '<h2>' + (k ? g.me.rank + '位《い》からスタート！' : '後《うし》ろから追《お》いぬこう！') + '</h2>' + rowOf(g.me.rank) + '<p class="rc-hint">' + (k && small ? '' : k ? '光《ひか》る門《もん》' + wide(lit).filter(Boolean).length + 'つで加速《かそく》！' : 'アイテムで追《お》いかけよう') + '</p><div class="rc-c">' + quitB() + '<button class="go">レースへ</button></div></div>', 'mid ask', vs && vs.on ? null : function () { away(o, function () { made = Date.now(); }); })), made = Date.now(); o.querySelector('.go').onclick = function () { if (Date.now() - made > 350) go(); }; }
    }
    // ---- ページを読み直しても 続きから：snap() を JSON で取っておき、Race.open({ from: それ }) で続ける ----
    // 続きが無いとき（結果が出たあと、2台の対戦）は null
    function snap() {
      if (dead || paid && !(cup && cup.i < 2) || vs && vs.on || pt && pt.on || mode === 'link') return null; if (from) return JSON.parse(JSON.stringify(from)); var m = mode === 'pause' || back ? 'race' : mode, go = m === 'count' || m === 'race' || m === 'goal', a = m === 'ask' || go;
      return JSON.parse(JSON.stringify({ S: S, want: want, cup: cup, at: now ? now.at : log.filter(function (x) { return !x.again; }).length, log: a ? log : [], q: m === 'ask' && now ? now.q : null, again: m === 'ask' && now && now.again || false, w: m === 'ask' && now && now.w ? 1 : 0, ask: m === 'ask', go: go, free: freeOn }));
    }
    // from から始める。走っていた途中なら、同じ門の光で スタート地点から（いきなり始まらないように、ボタンを1つはさむ）
    function resumeFrom(f) {
      var F0 = f.S || {}; if (COURSES.some(function (c) { return c[0] === F0.course; })) S.course = F0.course; if (LEVELS[F0.level]) S.level = F0.level; if (F0.assist in [0, 1, 2]) S.assist = +F0.assist; if (F0.auto != null) S.auto = +F0.auto; want = f.want && cupOf(f.want) ? f.want : null; if (f.cup && want === f.cup.id && Array.isArray(f.cup.ids) && f.cup.pts && f.cup.log) { cup = f.cup; if (okWho(cup.ids[0])) S.who = cup.ids[0]; } if (FORM.some(function (x) { return x[0] === F0.form; })) S.form = F0.form; var l = (f.log || []).filter(function (x) { return x && x.q && x.q.c && x.at >= 0 && x.at < ASKS; });
      if (cup && !f.ask && !f.go) return cupNext(); if (!f.ask && !f.go) return menu(); engine(false); hud(false); prepare(); if (!f.go) { var K1 = kept(); if (K1) return ask(K1.log, K1.now); return ask(l, f.q && f.q.c && f.at < ASKS ? { q: f.q, at: f.at, again: f.again || false, w: f.w } : null); }   // store のほうが新しい（snap は2秒おきに取る物なので、最後の答えが入っていないことがある）
      mode = 'ask'; now = null; log = l; lit = l.length ? [] : null; l.forEach(function (x) { lit[x.at] = x.ok; }); if (f.free) { freeOn = true; lit = [true, true, true, true]; } want1 = share(l); var o = ov('<div class="rc-pn rc-ask"><h2>続《つづ》きから</h2><p class="rc-hint">スタートから走《はし》るよ</p><div class="rc-c"><button class="go">レースへ</button></div></div>', 'mid ask', function () { away(o, function () {}); }); back = true; o.querySelector('.go').onclick = function () { back = false; start(); };
    }
    var back = false;
    var ready = null, seen = '';
    // コースとキャラを読む。前と同じ物は読み直さない
    function prepare() {
      var my = ++gen, k = S.course, duo = !!(vs && vs.on && vs.ids && mode !== 'menu'), many = pt && pt.on, ids = duo ? vs.ids : many ? pt.ids() : cast(); wait(true);
      ready = (maps[k] ? Promise.resolve(maps[k]) : fetch(BASE + 'm/' + k + '.json' + VER).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })).then(function (J) { maps[k] = J; if (my !== gen) return; return (seen === k ? Promise.resolve() : view.course(k, J).then(function () { seen = k; })).then(function () { if (my === gen) return view.racers(ids, duo, many ? pt.cols() : null, look()); }).then(function () { if (my !== gen || dead) return; view.reset(); g = build(ids, null, duo ? { host: vs.host } : null); drawMap(); wait(false); }); });
      ready.catch(function () { if (my !== gen || dead) return; seen = ''; wait(false); var o = ov('<div class="rc-pn"><h2>読《よ》みこめなかった</h2><p class="rc-hint">インターネットのつながりを確《たし》かめてください。</p><div class="rc-c"><button class="go">もう一度《いちど》</button></div></div>', 'mid', duo ? vs.quit : many ? menu : close); o.querySelector('.go').onclick = duo ? api2.begin : menu; });
      return ready;
    }
    function build(ids, light, net, clock, laps, grid) { var o = { laps: laps || 0, grid: grid, course: maps[S.course], racers: ids, level: S.level, assist: S.assist, auto: !!S.auto, lit: light, net: net, clock: clock }, m = pt && pt.on ? pt.core() : null; if (m) { o.humans = m.humans; o.grid = m.grid; o.lits = m.lits; o.assists = m.assists; o.auto = false; } return root.RaceCore.make(o); }
    function wait(on) { var w = $('.rc-load'); if (on && !w) { w = document.createElement('div'); w.className = 'rc-load'; w.innerHTML = '<span>' + F('読《よ》みこみ中《ちゅう》…') + '</span>'; el.insertBefore(w, $('.rc-hud')); w.style.background = 'rgba(40,90,150,.55)'; } else if (!on && w) w.remove(); }

    // ---- レース ----
    function hud(on) {
      if (pt && pt.on) return pt.hud(on);
      var h = $('.rc-hud'); if (h) h.remove(); if (!on) return; h = document.createElement('div'); h.className = 'rc-hud'; var pics = Object.keys(ITEM).map(function (k) { return '<img data-i="' + k + '" alt="' + ITEM[k] + '" src="' + BASE + 'm/icon_' + k + '.webp' + VER + '">'; }).join('');   // 絵は先に全部読んでおく
      h.innerHTML = F('<div class="rc-rank rc-out noruby"></div><div class="rc-info"><span class="rc-lap"></span><span class="rc-star">' + SVG.star + '<b>0</b></span></div><canvas class="rc-map" width="264" height="264"></canvas><button class="rc-ps" aria-label="止める">' + SVG.pause + '</button><div class="rc-msg rc-out" role="status"></div><div class="rc-warn rc-out">！ 後《うし》ろから来《く》る</div><div class="rc-touch"><div class="rc-stick"><div class="rc-ring">' + SVG.left + SVG.right + '<div class="rc-knob"></div></div></div><button class="rc-bt rc-bL" data-k="L"><strong>L</strong><em>アイテム</em>' + pics + '<span>' + pics.replace(/data-i/g, 'data-j') + '</span></button><button class="rc-bt rc-bR" data-k="R"><strong>R</strong><em>ドリフト</em>' + FG.replace(/^<i.*?<\/i>/, '') + '</button><button class="rc-bt rc-bX" data-k="X"><strong>X</strong><em>うしろ</em></button><button class="rc-bt rc-bB" data-k="B"><strong>B</strong><em>ブレーキ</em></button><button class="rc-bt rc-bA" data-k="A"><strong>A</strong><em>' + (S.auto ? 'じどう' : 'アクセル') + '</em>' + FG + '</button></div><div class="rc-pa"><strong>A</strong>' + FG + '</div><div class="rc-item"><b>L</b>' + pics + '<span>' + pics.replace(/data-i/g, 'data-j') + '</span></div><div class="rc-rr">R</div>');
      var o = $('.rc-ov'); el.insertBefore(h, o); h.appendChild(bk(leave)); touch(); if (opt.kami && opt.free && opt.free() && !(vs && vs.on)) { var kg = document.createElement('div'); kg.className = 'ygi rkm'; h.appendChild(kg); opt.kami(kg); clearInterval(kgT); kgT = setInterval(function () { if (!kg.isConnected) return clearInterval(kgT); opt.kami(kg); }, 15000); } mx = $('.rc-map').getContext('2d'); hudOld = {};
    }
    var mx = null, road = null, mp = null, hudOld = {}, kgT = 0;
    // スタートダッシュの手本：指の絵と「2」の札（動きは race.css の rcs-）
    var FG = '<i class="rc-n2" aria-hidden="true">2</i><svg class="rc-fh" viewBox="0 0 52 66" aria-hidden="true"><path d="M17 34V9a5 5 0 0 1 10 0v17l12 3c4 1 6 4 5 8l-3 13c-1 4-4 6-8 6H22c-3 0-5-1-7-4L5 38c-2-4 3-8 7-5z" fill="#fff" stroke="#2b2340" stroke-width="3.4" stroke-linejoin="round"/></svg>';
    function drawMap() { var P = maps[S.course].p, a = 1e9, b = -1e9, c = 1e9, d = -1e9; P.forEach(function (p) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[2]); d = Math.max(d, p[2]); }); var s = 226 / Math.max(b - a, d - c); mp = { s: s, x: 132 - (a + b) / 2 * s, y: 132 - (c + d) / 2 * s }; }
    function minimap() {
      if (!mx) return; var P = maps[S.course].p; mx.clearRect(0, 0, 264, 264);   // 道の形は1回だけ描いて、使い回す
      if (!road || road.id !== S.course) { road = document.createElement('canvas'); road.id = S.course; road.width = road.height = 264; var rx = road.getContext('2d'); rx.lineJoin = 'round'; rx.beginPath(); P.forEach(function (p, i) { rx[i ? 'lineTo' : 'moveTo'](p[0] * mp.s + mp.x, p[2] * mp.s + mp.y); }); rx.closePath(); rx.strokeStyle = 'rgba(43,35,64,.85)'; rx.lineWidth = 24; rx.stroke(); rx.strokeStyle = '#fff8e6'; rx.lineWidth = 13; rx.stroke(); } mx.drawImage(road, 0, 0);
      g.gates.forEach(function (G) { var q = g.T.at(G.s); mx.fillStyle = G.on || g.men.length > 1 ? '#ff8a1f' : '#a49db0'; mx.fillRect(q.x * mp.s + mp.x - 7, q.z * mp.s + mp.y - 7, 14, 14); });
      g.karts.slice().reverse().forEach(function (k) { mx.beginPath(); mx.arc(k.x * mp.s + mp.x, k.z * mp.s + mp.y, k.me ? 13 : 9, 0, 7); mx.fillStyle = view.paint(k.k); mx.fill(); mx.lineWidth = k.human ? 5 : 3; mx.strokeStyle = k.me ? '#fff' : k.human ? '#ff2e88' : '#2b2340'; mx.stroke(); });
    }
    function msg(t, cls, sec) { if (pt && pt.on) return pt.all(t, cls, sec); var m = $('.rc-msg'); if (!m) return; m.className = 'rc-msg rc-out ' + (cls || ''); m.style.setProperty('--d', (sec || 1.6) + 's'); m.innerHTML = F(t); void m.offsetWidth; m.classList.add('show'); }
    function set(k, v, f) { if (hudOld[k] !== v) { hudOld[k] = v; f(v); } }
    function draw(dt) {                                                         // 変わった所だけ書き直す
      if (pt && pt.on) { pt.draw(dt || 0); if (!V2) minimap(); V2 = (V2 + 1) % 3; return; }
      var k = g.me; set('rank', k.rank, function (v) { var r = $('.rc-rank'); r.innerHTML = v + '<small>' + (small ? 'い' : '位') + '</small>'; r.className = 'rc-rank rc-out r' + v; void r.offsetWidth; r.classList.add('pop'); });
      set('lap', g.lap(), function (v) { $('.rc-lap').innerHTML = F(v === g.laps ? '最後《さいご》の周《しゅう》' : v + '周目《しゅうめ》'); }); set('star', k.stars, function (v) { $('.rc-star b').textContent = v; });
      var see = function (n, a, it, roll) { set(n, it ? roll > 0 ? root.RaceCore.ITEMS[Math.floor(roll * 12) % 4] : it : '', function (v) { [].forEach.call(el.querySelectorAll('[data-' + a + ']'), function (m) { m.classList.toggle('see', m.getAttribute('data-' + a) === v); }); }); }; see('item', 'i', k.item, k.roll); see('item2', 'j', k.item2, k.roll2);
      set('has', !!k.item + '' + (k.roll > 0) + k.trail, function () { [].forEach.call(el.querySelectorAll('.rc-bL,.rc-item'), function (b) { b.classList.toggle('has', !!k.item); b.classList.toggle('roll', k.roll > 0); b.classList.toggle('hold', k.trail); }); $('.rc-ring').classList.toggle('hold', k.trail); });
      set('drift', k.drift ? k.lv : -1, function (v) { $('.rc-bR').className = 'rc-bt rc-bR' + (v > 0 ? ' l' + v : '') + (T.R ? ' dn' : ''); $('.rc-rr').className = 'rc-rr' + (v > 0 ? ' l' + v : ''); }); set('warn', g.warn > 0, function (v) { $('.rc-warn').classList.toggle('see', v); });
      if (!V2) minimap(); V2 = (V2 + 1) % 3;
    }
    var V2 = 0, press = null;
    // at：対戦で、2台がいっしょに始める時こく
    // pre：2台の対戦で、先に問題が終わった子が 1人で走っている間。'wait'＝練習（終わりなし。そろったら すぐ本番へ）、'solo'＝先に1レース（ゴールしたら また選ぶ）。相手には何も送らない・コインも記録も無し
    var pre = null;
    function duel() { return vs && vs.on && !pre; }
    function start(at) {
      if (+at || !(vs && vs.on)) pre = null; if (!pre && !okaOn && !(pt && pt.on)) drop(); t0 = vs && vs.on && +at || 0;
      var my = gen; (ready || prepare()).then(function () { if (my !== gen || dead) return; off(); clear(); release(); bgm(null); g = build(g.karts.map(function (k) { return k.id; }), lit && wide(lit), t0 ? { host: vs.host } : null, t0 ? clock : null, pre === 'wait' ? 99 : 0, lit ? [okaOn || freeOn ? 1 : share(log), t0 ? vs.far : 0] : null); view.notag = !!pre; view.reset(); hud(true); if (pre === 'wait') { $('.rc-hud').classList.add('dr'); $('.rc-hud').insertAdjacentHTML('beforeend', '<p class="rc-pre">れんしゅう中</p>'); }; ghostOn(); mode = 'count'; if (root.Pad) root.Pad.field = FIELD; events(); draw(); minimap(); engine(true); press = null; if (vs) vs.leave(); dashOn(); }, function () {});
    }
    var cd = 0, cn = 0;
    function count(n) { cn = n; cd = 0.95; msg(n, 'cnt' + (n === 2 ? ' two' : ''), 0.95); beep(n === 2 ? 660 : 392, n === 2 ? 0.3 : 0.16); cue(); }
    // ---- スタートダッシュの知らせ（本人 2026-12-28「ボタンを押したらスタートダッシュできるのを、子供がわかっていません」）----
    // 押す時機は「2」が出た時（0.5秒までが ぴったり）から、そのまま押しつづける。決まった回数（store の _sd）が EASY 回になるまでは、数える前に手本を見せ、指の絵を出し、早く押しても止まらない。慣れたら A が光るだけ
    var EASY = 3;
    function sdGet() { var m = null; try { m = store.get('_sd'); } catch (e) {} return m && typeof m === 'object' ? m : {}; }
    function sdKey(who) { return who ? 'w_' + who : 'n'; }                       // 1台を分ける時の2人目からは キャラごと
    function sdNew(who) { return (sdGet()[sdKey(who)] || 0) < EASY; }
    function sdNote(p, d, who) { var m = Object.assign({}, sdGet()), k = sdKey(who), n = m[k] || 0, z = d > 0 && p >= 0 ? Math.min(9, n + 1) : d < 0 ? Math.max(0, Math.min(n, EASY) - 1) : n; if (z !== n) { m[k] = z; try { store.set('_sd', m); } catch (e) {} } }
    // p＝「2」が出てから押すまでの秒（null＝押していない、マイナス＝「3」の間から押していた。早くても失敗にしない＝だれでも同じ）
    function dashOf(p, easy) { return p == null ? 0 : p < 0 ? 1 : p <= 0.5 ? 2 : p <= 1.2 || easy ? 1 : 0; }
    function voice(t) { var Y = root.Yomi; if (Y && Y.auto && (!Y.ok || Y.ok())) try { Y.say(t); } catch (e) {} }
    function lessons() { return !t0 && pre !== 'wait' && (pt && pt.on ? pt.newbie() : sdNew()); }
    function dashOn() { if (!lessons()) return count(3); cn = 4; cd = 3.4; var a = pt && pt.on ? 'ボタン' : 'A'; msg(a !== 'A' ? '「2」が出《で》たら ボタン<small>押《お》したままでダッシュ！</small>' : small ? '「2」で <b class="rc-ab">A</b>' : '「2」が出《で》たら <b class="rc-ab">A</b><small>押《お》したままでダッシュ！</small>', 'les', 3.3); voice(small ? '2が でたら、エーを おしたままに してね' : '2が 出たら、' + (a === 'A' ? 'エーを ' : '') + '押したままで、スタートダッシュ'); cue(); }
    // 光らせる所：s0＝まだ、s1＝いま押す、s2＝そのまま押しつづける、ls＝手本
    function cue() {
      var m = mode === 'count', st = !m ? '' : cn > 3 ? 'ls' : press != null ? 's2' : cn < 3 && (cn === 2 || cd > 0.7 || sdNew()) ? 's1' : 's0'; if (pt && pt.on) return pt.cue(m ? cn > 3 ? 'ls' : cn < 3 ? 's1' : 's0' : '');
      var h = $('.rc-hud'), c = 'rc-hud' + (m ? ' cd ' + st + (sdNew() ? ' nw' : '') : '') + (pre === 'wait' ? ' dr' : ''); if (h && h.className !== c) h.className = c;
    }
    function counting(dt) { if (t0) { var left = Math.max(0, -clock()), n = Math.max(1, Math.ceil(left / 0.95)); if (n < cn) count(n); cd = left - (n - 1) * 0.95; if (left > 0) return; cn = 1; } else cd -= dt; if (cd > 0) return; if (cn > 1) return count(cn - 1); mode = 'race'; cue(); dlOn(); if (pt && pt.on) { pt.go(); beep(784, 0.45); bgm('race'); return; } var d = dashOf(press, small || sdNew()); sdNote(press, d); g.go(d); if (d > 0) { view.burst(g.me.x, g.me.y, g.me.z, ['#ffd84a', '#ff8a1f', '#fff8ea'], 30, 8); voice('スタートダッシュ！'); } msg(d > 0 ? (d > 1 ? '<small>ぴったり！</small>' : '') + 'スタートダッシュ！' : d < 0 ? '早《はや》すぎた！<small>「2」で押《お》そう</small>' : pre === 'wait' ? 'れんしゅう！' : 'スタート！', d < 0 ? 'ng' : d > 0 ? 'ok dash' : 'ok', d > 0 ? 1.7 : 1.1); if (d > 0) { snd('dodge'); snd('friend'); } beep(784, 0.45); toot(); bgm('race'); }
    // A を押した時を おぼえる：「2」が出てから何秒か（出る前は マイナス）。はなしたら やり直し
    function ready2() { if (pt && pt.on) return pt.arm(cn > 3 ? null : cn === 3 ? -1 : (2 - cn) * 0.95 + 0.95 - cd); if (cn > 3 || !down('A')) { press = null; return cue(); } if (press == null) press = cn === 3 ? -1 : (2 - cn) * 0.95 + 0.95 - cd; cue(); }
    // あそぶページの Pad は、レースの間 休ませる（コントローラーの知らせや、下の画面のボタンが動くため）。「おわる」の箱（.ov）が出ている間だけ もどす
    var pm = root.Pad ? root.Pad.map : null, over = false;
    function rest() { over = !!document.querySelector('.ov'); if (root.Pad) root.Pad.map = over ? pm : null; if (over) gp = {}; return over; }
    function learn(id, v) { map[id] = v; if (pm) { pm[id] = v; if (root.Pad.onMap) root.Pad.onMap(pm); } }
    var FIELD = { dir: function () {}, a: function () {}, b: function () {}, x: function () {}, y: function () {}, plus: function () {} };   // Pad が、レース中に ほかの画面を動かさないようにする
    // ドリフトを教える（drift.js）。1人のレースだけ
    var dl = null; function dlOn() { if (dl) dl.end(); dl = root.RaceDrift && solo() && !pre ? root.RaceDrift.make({ get: function () { try { return store.get('_dr') || {}; } catch (e) { return {}; } }, set: function (m) { try { store.set('_dr', m); } catch (e) {} }, hud: function () { return $('.rc-hud'); }, F: F, small: small, voice: voice }) : null; if (dl) dl.start(); }
    function events() {
      g.events.forEach(function (e) {
        if (dl && (e.t === 'drift' || e.t === 'boost') && e.k === g.me.k) dl.event(e);
        var men = g.men.length, me = g.men[e.k] || g.me; if (men > 1) { pt.event(e); if (e.t === 'goal') return; }
        if (e.t === 'gate') { if (e.on) { snd('friend'); view.burst(me.x, me.y + 1, me.z, ['#ffd84a', '#fff8ea', '#ff8a1f'], 24, 6); } }
        else if (e.t === 'boost') { if (/drift|pad|draft|trick/.test(e.why)) snd('dodge'); if (e.why === 'draft') beep(520, 0.25, 0.05, 1040); }
        else if (e.t === 'star') beep(880 + e.n * 30, 0.1, 0.05, 1320 + e.n * 40); else if (e.t === 'box') { if (e.k < men) snd('get'); var q = g.T.pos(e.s, e.o); view.burst(q.x, q.y, q.z, ['#48c6e8', '#ff6fa5', '#fff8ea'], 10, 5); }
        else if (e.t === 'item') snd('heal'); else if (e.t === 'use' && e.k < men) { snd(e.item === 'shield' ? 'guard' : e.item === 'rocket' ? 'dodge' : 'hit'); }
        else if (e.t === 'hit') { var h = g.karts[e.k]; if (e.k < men) { snd('big'); view.shake(0.5, e.k); } else if (e.by != null && e.by < men) { snd('hit'); if (men < 2) msg('<small>当《あ》たった！</small>', 'ok', 0.9); } view.burst(h.x, h.y, h.z, ['#ffd84a', '#ffffff', '#ff6f61'], 14, 5); }
        else if (e.t === 'block') { if (e.k < men) { snd('guard'); if (men < 2) msg('<small>守《まも》った！</small>', 'ok', 0.9); } } else if (e.t === 'break') { var w = g.T.pos(e.s, e.o); view.burst(w.x, w.y, w.z, e.item === 'toy' ? ['#e8483f', '#2f86e8', '#ffc62e'] : ['#8e8698', '#a79fb2'], 12, 5); }
        else if (e.t === 'hop') beep(300, 0.08, 0.04, 480); else if (e.t === 'hold') beep(440, 0.08, 0.04); else if (e.t === 'trick') { beep(700, 0.18, 0.05, 1400); view.burst(me.x, me.y + 0.6, me.z, ['#ffd84a', '#ff6fa5', '#48c6e8'], 12, 5); } else if (e.t === 'charge') beep([0, 660, 880, 1175][e.lv], 0.09, 0.045); else if (e.t === 'jump') snd('dodge'); else if (e.t === 'land') snd('put'); else if (e.t === 'wall') snd('put'); else if (e.t === 'bop') { snd('put'); beep(300, 0.18, 0.05, 620); } else if (e.t === 'bump') { if (g.time - bell > 1) { bell = g.time; snd('put'); } }
        else if (e.t === 'lap' && men > 1) { if (e.lap === g.laps && !g.last) { g.last = true; bgm('race2'); } } else if (e.t === 'lap') { var lastLap = e.lap === g.laps; msg(lastLap ? '最後《さいご》の1周《しゅう》！' : e.lap + '周目《しゅうめ》', 'ok', 1.5); snd('win'); if (lastLap) bgm('race2'); }
        else if (e.t === 'goal' && e.k === 0) goal();
      }); g.events.length = 0;
    }
    function goal() { kiroku('goal'); if (dl) dl.end(); dl = null; if (okaOn) try { opt.okawari.use(true); } catch (e) {} mode = 'goal'; release(); engine(false); bgm(null); snd('friend'); toot(); view.confetti(g.me); if (duel()) { msg('ゴール！', 'ok top', 2.2); later(place, 700); } else { place(); talk(g.me.rank + 'いで ゴール！'); } $('.rc-touch').style.display = 'none'; later(function () { bgm('win'); }, 900); if ($('.rc-ov')) off(); later(pre ? function () { pre = null; mode = 'ask'; hud(false); bgm('town'); vs.ready(); } : duel() ? waitPeer : result, 2600); }
    // 決まった順位をすぐ出す（左上の数字も合わせる）。2台の対戦は、相手の着いた時こくが届くまで少し待つ
    function place() { draw(); msg(g.me.rank + '位《い》でゴール！', 'ok top', 2); }
    // 対戦：相手がゴールするまで待つ（長くても40秒）
    function waitPeer() { var o = null, n = 0; (function see() { var on = vs.on; if (!on || g.karts[1].done || ++n > 80) return result(); if (!o) { o = ov('<div class="rc-pn rc-ask"><h2>' + g.me.rank + '位《い》でゴール！</h2><p class="rc-hint">相手《あいて》がゴールするのを待《ま》っているところ…</p><div class="rc-c"><button data-no>対戦《たいせん》をやめる</button></div></div>'); vs.stop(o.querySelector('[data-no]')); } o.querySelector('h2').innerHTML = F(g.me.rank + '位《い》でゴール！'); later(see, 500); })(); }
    function tally(r, l) { r.log = l; r.right = l.filter(function (x) { return x.ok && !x.again && !x.w; }).length; r.total = l.filter(function (x) { return !x.again; }).length; r.course = S.course; r.level = S.level; r.free = freeOn; paid = true; done.push(r); return r; }
    // ---- 自分の記録とゴースト：1人のレースだけ。前の自分が、すけた車で いっしょに走る ----
    // 覚えるのは呼ぶ側： opt.store = { get: function (コース) { return 前に set した物 }, set: function (コース, { t: 秒, w: キャラ, p: 走った道 }) {} }。無ければ このページを開いている間だけ
    // p：0.25秒ごとに 進んだ長さと 横の位置（どちらも 0.1m 単位）を、36進数2文字ずつ
    var mem = {}, store = opt.store || { get: function (k) { return mem[k]; }, set: function (k, v) { mem[k] = v; } }, rec = null, old = null;
    function best(k) { var b = null; try { b = store.get(k); } catch (e) {} return b && b.t > 0 && typeof b.p === 'string' ? b : null; }
    function solo() { return !cup && !(vs && vs.on) && !(pt && pt.on); }
    function two(n) { n = Math.max(0, Math.min(1295, Math.round(n))); return (n < 36 ? '0' : '') + n.toString(36); }
    function ghostOn() {
      rec = old = null; if (!solo()) return view.ghost(null); var b = best(S.course); rec = { p: '', s: g.me.s, n: 0 }; if (!b || !mate()) return view.ghost(null);
      old = { t: b.t, l: [[g.me.s, g.me.o]] }; for (var i = 0, s = g.me.s; i + 4 <= b.p.length; i += 4) { s += parseInt(b.p.substr(i, 2), 36) / 10; old.l.push([s, parseInt(b.p.substr(i + 2, 2), 36) / 10 - 20]); }
      view.ghost(okWho(b.w) ? b.w : S.who).catch(function () { view.ghost(null); });
    }
    function ghostStep() {                                                       // 1/60秒ごと
      if (rec && !g.me.done) while (g.time >= (rec.n + 1) * 0.25) { var d = Math.max(0, Math.round((g.me.s - rec.s) * 10)); rec.s += d / 10; rec.p += two(d) + two((g.me.o + 20) * 10); rec.n++; }
      if (!old) return; var f = g.time / 0.25, i = Math.floor(f), a = old.l[i], b = old.l[i + 1]; if (!a || !b) { g.ghost = null; return; } f -= i; g.ghost = g.T.pos(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f);
    }
    function clockOf(t) { t = Math.round(t * 10); return Math.floor(t / 600) + '分《ふん》' + Math.floor(t % 600 / 10) + '.' + t % 10 + '秒《びょう》'; }
    // ゴールした時：新記録なら覚える。結果に出す文を返す
    function record(r) {
      if (!rec || !r.finished) return ''; var b = best(S.course), up = !b || r.time < b.t; if (up) try { store.set(S.course, { t: Math.round(r.time * 100) / 100, w: S.who, p: rec.p }); } catch (e) {} rec = null;
      return up && b ? '<p class="rc-rec up">自分《じぶん》の新記録《しんきろく》！</p>' : '';   // 前との差・おそかった事は出さない
    }
    // ---- カップ戦 ----
    function cupStart() {
      var K = kept('_tc'), c = K && K.cup;
      if (c && Array.isArray(c.ids) && c.pts && c.log && cupOf(c.id)) { cup = c; if (c.id === want) { if (okWho(c.ids[0])) S.who = c.ids[0]; S.course = cupOf(want).l[c.i]; prepare(); return ask(); } log = K.log; paid = false; drop(); cupEnd(); }   // 別のカップの途中が残っていたら、答えた分のごほうびを渡してから
      cup = { id: want, i: 0, ids: cast(), pts: [0, 0, 0, 0, 0, 0], log: [] }; S.course = cupOf(want).l[0]; prepare(); ask(); }
    function cupNext() { cup.i++; S.course = cupOf(cup.id).l[cup.i]; mode = 'ask'; engine(false); hud(false); bgm('town'); prepare(); ask(); }
    // 走ったコースの後の表：今のレースの点と、ここまでの合計。3レース目の後は 総合の順位
    function cupResult() {
      var K = cupOf(cup.id), r = g.result(), add = [], last = cup.i === K.l.length - 1, gift = null, miss = {};
      r.who.forEach(function (n, i) { add[n] = PT[i]; cup.pts[n] += PT[i]; }); cup.log = cup.log.concat(log); if (!last) paid = true; hud(false); mode = 'end';
      var l = cup.pts.map(function (p, n) { return n; }).sort(function (a, b) { return cup.pts[b] - cup.pts[a] || r.who.indexOf(a) - r.who.indexOf(b); }), my1 = l.indexOf(0) + 1, C0 = cup;
      if (last) { var T0 = { rank: my1, time: r.time, finished: true, stars: r.stars, order: l.map(function (n) { return cup.ids[n]; }), who: l, cup: cup.id, points: cup.pts }; tally(T0, cup.log); if (opt.onResult) try { gift = opt.onResult(T0); } catch (e) {} cup = null; ASKS = 4; C0.log.forEach(function (x) { if (!x.ok) miss[qid(x.q)] = x.q; }); if (my1 <= 3) { snd('win'); view.confetti(g.me); } }
      var o = ov('<div class="rc-pn rc-ct"><h2>' + (last ? (my1 <= 3 ? '<i class="rc-cu m' + my1 + '">' + SVG.cup + '</i>' : '') + '総合《そうごう》' + my1 + '位《い》' + (my1 === 1 ? '！ 優勝《ゆうしょう》！' : my1 <= 3 ? '！ すごい！' : '。最後《さいご》まで走《はし》った！') : '<small>' + (cup.i + 1) + '/3レース目《め》</small> ' + r.rank + '位《い》') + '</h2><ol>' + l.map(function (n, i) { return '<li class="' + (n ? '' : 'me') + '"><b>' + (i + 1) + '位《い》</b><i style="background:' + view.paint(n) + '"></i><span>' + (n ? NAME[C0.ids[n]] : 'あなた') + '</span>' + (last ? '' : '<em>＋' + add[n] + '</em>') + '<strong>' + C0.pts[n] + '点《てん》</strong></li>'; }).join('') + '</ol>' + (last && T0.total ? '<p class="rc-hint">問題《もんだい》は ' + T0.total + '問中《もんちゅう》' + T0.right + '問《もん》正解《せいかい》' + (gift ? '　' + esc(gift) : '') + '</p>' : '') + (Object.keys(miss).length ? '<p class="rc-hint">もう一度《いちど》見《み》てみよう<br><b>' + Object.keys(miss).slice(0, 3).map(function (k) { return esc(full(miss[k])); }).join('<br>') + '</b></p>' : '') + '<div class="rc-c">' + (last ? '<button data-cs>コースを選《えら》ぶ</button>' : '') + '<button class="go">' + (last ? 'もう1回《かい》' : '次《つぎ》は ' + COURSES.filter(function (c) { return c[0] === K.l[cup.i + 1]; })[0][1]) + '</button></div></div>', '', last ? home : function () { o.remove(); sure(home, function () { off(); el.appendChild(o); }); });
      if (last) o.querySelector('[data-cs]').onclick = function () { menu(); courses(menu); }; o.querySelector('.go').onclick = function () { if (last) { menu(); cupStart(); } else cupNext(); };
    }
    // 途中でやめた：答えた分のごほうびは わたす
    function cupEnd() { var c = cup, K = c && kept(); if (!c) return; cup = null; if (K) return; try { store.set('_tc', null); } catch (e) {} var l = c.log.concat(paid ? [] : log); if (!l.length) return; var r = tally({ rank: 0, time: 0, finished: false, stars: 0, order: [], who: [], cup: c.id }, l); if (opt.onResult) try { opt.onResult(r); } catch (e) {} log = []; }
    function result() {
      if (cup) return cupResult();
      var r = g.result(), mine = record(r), gift = null, miss = {}, l; r.oka = okaOn; tally(r, log); if (opt.onResult) try { gift = opt.onResult(r); } catch (e) {} hud(false); r.log.forEach(function (x) { if (!x.ok) miss[qid(x.q)] = x.q; }); l = Object.keys(miss).map(function (k) { return missLine(miss[k]); });
      var o = ov('<div class="rc-pn"><h2>' + (r.rank === 1 ? '1位《い》！ やったね！' : r.rank <= 3 ? r.rank + '位《い》！ すごい！' : r.rank + '位《い》でゴール！') + '</h2>' + (root.Densetsu ? '<p class="rc-hint">' + F(Densetsu.clear('race', small)) + '</p>' : '') + '<div class="rc-res"><ol>' + r.who.map(function (n, i) { var me = n === 0, id = g.karts[n].id, foe = !me && g.karts[n].human; return '<li class="' + (me ? 'me' : foe ? 'foe' : '') + '"><b>' + (i + 1) + '位《い》</b><i style="background:' + view.paint(n) + '"></i>' + (me ? 'あなた' : foe ? '<span>相手《あいて》' + (g.karts[n].done ? '' : '（走《はし》っている途中《とちゅう》）') + '</span>' : NAME[id]) + '</li>'; }).join('') + '</ol><div class="rc-st">' + (r.total ? '<p>正解《せいかい》</p><strong>' + r.right + ' 問《もん》</strong><p>' + r.total + '問中《もんちゅう》</p>' : '') + (gift ? '<p class="rc-gift">' + esc(gift) + '</p>' : '') + '<p>タイム ' + clockOf(r.time) + '</p>' + mine + (l.length ? '<p class="rc-re">もう一度《いちど》見《み》てみよう</p><ul>' + l.join('') + '</ul>' : '') + '</div></div><div class="rc-c">' + (vs && vs.on ? '<button data-no>対戦《たいせん》をやめる</button>' : '') + (vs && vs.on ? '' : '<button data-nx>次《つぎ》のコースへ</button>') + '<button class="go">もう1回《かい》</button></div></div>', '', vs && vs.on ? null : home);
      var end = o.querySelector('[data-no]'); o.querySelector('.go').onclick = function () { var on = vs && vs.on; menu(); if (!on) ask(); }; var nx = o.querySelector('[data-nx]'); if (nx) nx.onclick = function () { next(); menu(); ask(); }; if (end) vs.stop(end);
    }
    function pause() {
      if (mode === 'pause') return resume(); if (mode !== 'race' && mode !== 'count') return;
      if (vs && vs.on) {                                                          // 対戦は止められない。箱を出している間も レースは続く
        if ($('.rc-ov')) return off(); release(); var w = ov('<div class="rc-pn rc-ask"><h2>対戦中《たいせんちゅう》</h2><p class="rc-hint">対戦《たいせん》では、レースは止《と》まらない</p><div class="rc-c"><button data-quit>対戦《たいせん》をやめる</button><button class="go" data-back>つづける</button></div></div>', 'mid'); w.querySelector('.go').onclick = function () { off(); if (root.Pad) root.Pad.field = FIELD; }; vs.stop(w.querySelector('[data-quit]')); return;
      }
      stopNow(); var o = ov('<div class="rc-pn"><h2>一時停止《いちじていし》</h2><div class="rc-c"><button data-re>' + (since < SAI || okaOn ? '最初《さいしょ》から' : small ? 'もんだいから もういちど' : '問題《もんだい》から もう一度《いちど》') + '</button>' + (root.Annai && root.RaceBun ? '<button data-an>あそびかた</button>' : '') + '<button data-help>操作《そうさ》と技《わざ》</button><button class="go">つづける</button></div></div>', 'mid', function () { sure(quit, back); }); o.querySelector('.go').onclick = resume; var hp = o.querySelector('[data-help]'), an = o.querySelector('[data-an]'); if (hp) hp.onclick = function () { help(back); }; if (an) an.onclick = function () { root.Annai.again(guide(pt && pt.on ? 'party' : cup ? 'cup' : 'solo', pt && pt.on ? pt.men() : 1)).then(function (r) { if (dead) return; back(); if (r && r.go) resume(); }); };
      function back() { mode = was0; pause(); }
      o.querySelector('[data-re]').onclick = function () { if (pt && pt.on && pt.gone()) return; if (BGM) BGM.hush(false); kiroku('again'); if (since < SAI || okaOn) return start(); if (pt && pt.on) { settle(); off(); hud(false); bgm('town'); paid = false; since = 0; return pt.again(); } if (cup) cup.log = cup.log.concat(log); else settle(); gen++; clear(); hud(false); bgm('town'); prepare(); ask(); };   // 前の問題から SAI 秒より長く走っていたら、また4問から
    }
    var was0 = 'race';
    function quit() { if (BGM) BGM.hush(false); home(); }
    // 走っている途中の「もどる」：止めて、1回だけ聞く
    function leave() { if (mode === 'goal') return; if (vs && vs.on) return pause(); if (mode !== 'race' && mode !== 'count') return; stopNow(); sure(quit, resume); }
    function stopNow() {
      was0 = mode; mode = 'pause'; release(); engine(false); if (BGM) BGM.hush(true);
      resume = function () { if (pt && pt.on && pt.gone()) return; off(); mode = was0; engine(true); if (BGM) BGM.hush(false); if (root.Pad) root.Pad.field = FIELD; last = 0; };
    }
    var resume = function () {};
    function frame(ms) {
      if (dead) return; raf = requestAnimationFrame(frame); skip = view.half && /race|count|goal|end/.test(mode) && ms - drew < 20.5; if (!skip) { if (drew) koma(ms - drew); drew = ms; }   // skip＝30コマに そろえる段で、描くのを休むコマ（計算は続ける）。20.5：毎秒45回しか呼ばれない機械では休まない
      var j0 = performance.now(); if (rest()) { if (pt) pt.idle(); } else if (pt && pt.on) pt.pads(); else pad(); var dt = last ? Math.min(vs && vs.on ? 0.5 : 0.1, even((ms - last) / 1000)) : 0; last = ms; spend(dt); tick(dt); if (mode === 'race') { U.js += performance.now() - j0; }
    }
    // 1コマの長さを、画面の書きかえ（60分の1秒）の何回分かにそろえる。iPad は時こくを1000分の1秒に丸めて返すので、そのまま足すと 0歩のコマと2歩のコマがまざり、1秒60コマ出ていても ちょっとずつ進んで見える。ずれは rem にためて、大きくなったら足す
    var skip = false, drew = 0, held = 0, seenM = null;
    function paint(dt, m) { held += dt; seenM = m; if (skip) return; dt = held; held = 0; view.draw(g, dt, m); }   // 休んだコマの分も足して描く
    var rem = 0, NEAR = 1e-6;
    function even(d) { rem += d; var n = Math.round(rem * 60), s = n / 60; if (n < 1 || n > 6 || Math.abs(rem - s) > 0.004) s = rem; rem -= s; return s; }
    // 走っている間のコマ数。遅い端末では 絵の段を下げ（view.pace）、下げた段は store の _lv に残して 次は はじめからその段で始める（毎回 重い所から始めない）。次の日は1段だけ もどして試す
    function koma(ms) { if (document.hidden || ms > 1000) return; if (mode === 'ask' && calm > 60) { U.rn++; U.rm += ms; } if (mode !== 'race' && mode !== 'count') return; if (mode === 'race') { var v0 = view.info().level, s0 = U.st[v0] = U.st[v0] || [0, 0]; s0[0]++; s0[1] += ms; U.fr++; U.ms += ms; if (ms > (view.half ? 42 : 24)) U.slow++; U.h[ms < 20 ? 0 : ms < 29 ? 1 : ms < 38 ? 2 : ms < 55 ? 3 : ms < 100 ? 4 : 5]++; if (ms > U.top) U.top = ms; } if (view.pace(ms) && !(pt && pt.on)) try { store.set('_lv', { d: day(), v: view.info().level }); } catch (e) {} }
    function lvGet() { var o = null; try { o = store.get('_lv'); } catch (e) {} return !o || !(+o.v > 0) ? 0 : o.d === day() ? +o.v : Math.min(4, +o.v - 1); }
    // 問題を解いている間は、後ろの絵が動き終わったら描くのを休む（12-30。5〜10分 考えている間も描き続け、端末が熱くなって、その後のレースが遅くなる見立て）。選ぶ画面と結果は、1コマおきに描く（結果は、30コマの段なら frame の skip がもう休ませているので、ここでは休まない）
    var calm = 0, calmG = null, odd = 0;
    function yasumu(dt) {
      if (mode === 'ask') { if (calmG !== g || back) { calmG = g; calm = 0; } return ++calm > 45; }
      calm = 0; if (mode === 'menu' || mode === 'goal' && !view.half && $('.rc-ov')) { odd += dt; if (odd < 0.03) return true; } return false;
    }
    // ---- どこで何秒いたか・何問答えたか（呼ぶ側の記録に残す。画面には出さない）----
    // run＝走っている、ask＝問題の画面、etc＝選ぶ画面・一時停止・結果。区切り（やめた・走り直した・画面を閉じた など）ごとに opt.onRun へ渡して、0から数え直す
    // since＝前に問題を解いてから走った秒。「最初から」だけで、問題なしのまま何度も走れないように使う
    function U0() { return { run: 0, ask: 0, etc: 0, ans: 0, fr: 0, ms: 0, slow: 0, js: 0, rn: 0, rm: 0, st: {}, h: [0, 0, 0, 0, 0, 0], top: 0 }; }   // fr・ms・slow＝走っている間のコマの数・長さの合計・遅いコマの数
    var U = U0(), since = 0, SAI = 60;
    function spend(dt) { if (document.hidden) return; var on = mode === 'race' || mode === 'count' || pt && pt.on && pt.drill(); U[on ? 'run' : mode === 'ask' || mode === 'link' ? 'ask' : 'etc'] += dt; if (on && mode !== 'ask') since += dt; }
    // 遅い時に、どこが遅いかを後で分けるための数。計＝こちらの計算（1コマの平均ミリ秒）、休＝問題の間、何も描いていない時の1コマ（33なら 端末が30コマに止めている）、分＝1コマが 20・29・38・55・100ミリ秒までと、それより長いコマの割合、長＝いちばん長いコマ、別＝段ごとの1コマの平均
    var aa = true;   // 線のふちを なめらかにする計算（antialias）。前に いちばん軽い段まで下がった端末では、はじめから切る（作った後は変えられない）
    function more(u) { var n = u.fr, M = Math.round; if (n < 30) return ''; return '計' + (u.js / n).toFixed(1) + (u.rn > 20 ? ' 休' + M(u.rm / u.rn) : '') + ' 分' + u.h.map(function (x) { return M(x * 100 / n); }).join('-') + ' 長' + M(u.top) + (aa ? '' : ' ふち切') + ' 別' + Object.keys(u.st).map(function (k) { return k + ':' + M(u.st[k][1] / u.st[k][0]); }).join(','); }
    function kiroku(why) { var u = U; if (u.run + u.ask + u.etc < 3 && !u.ans) return; U = U0(); if (opt.onRun) try { opt.onRun({ why: why, course: S.course, form: cup ? 'cup' : vs && vs.on ? pre || 'vs' : pt && pt.on ? 'party' : 'solo', run: Math.round(u.run), ask: Math.round(u.ask), etc: Math.round(u.etc), ans: u.ans, fps: u.ms > 2000 ? Math.round(u.fr * 1000 / u.ms) : 0, slow: u.fr ? Math.round(u.slow * 100 / u.fr) : 0, lv: view && view.ok ? view.info().level : 0, more: more(u) }); } catch (e) {} }
    // 走り終わらずに やめた・走り直した時も、答えた分のごほうびは わたす（カップ戦は cupEnd）。問題の途中で もどった分は store に残っているので、わたさない
    function settle() { var l = log, K = pt && pt.on ? null : kept('_to'); if (cup || K) return; log = []; if (paid || !l.some(function (x) { return x.ok && !x.again && !x.w; })) return; var r = tally({ rank: 0, time: 0, finished: false, stars: 0, order: [], who: [] }, l); if (opt.onResult) try { opt.onResult(r); } catch (e) {} }
    // 走っている間は、かくれている後ろの画面（あそぶページの地図）を、端末が重ねて描かないようにする
    var ura = false; function uraOff(v) { if (v === ura) return; ura = v; var a = document.getElementById('app'); if (a) a.style.visibility = v ? 'hidden' : ''; }
    function tick(dt) {
      uraOff(mode === 'race' || mode === 'count');
      if (!g || !view.ok || mode === 'pause') return; if (mode === 'count') { ready2(); tap = {}; counting(dt); if (view) paint(dt, pt && pt.on ? pt.modes() : 'race'); return; }
      if (pt && pt.on) { if (mode === 'ask') pt.slide(dt); if (mode === 'race' || mode === 'end' || pt.drill()) { acc += dt; while (acc >= 1 / 60 - NEAR) { acc -= 1 / 60; g.step(1 / 60, pt.inputs(mode !== 'end' && !$('.rc-ov'))); if (mode === 'ask') g.events.length = 0; else events(); } if (mode === 'race') { hum(g.karts[0]); draw(dt); } else if (mode === 'ask') pt.draw(dt); } if (!pt.quiet()) paint(dt, pt.modes()); return; }
      if (mode === 'ask' && g.state === 'wait' && !back) { if (g.slide(0, want1, dt)) calm = 0; up(); }
      if (mode === 'race' || mode === 'goal') { acc += dt; var inp = mode === 'race' && acc >= 1 / 60 - NEAR && !$('.rc-ov') ? input() : {}; view.back = mode === 'race' && down('X'); while (acc >= 1 / 60 - NEAR) { acc -= 1 / 60; g.step(1 / 60, inp); ghostStep(); events(); } if (duel()) vs.tick(g, performance.now()); if (mode === 'race') { hum(g.me); draw(); if (dl && !$('.rc-ov')) dl.tick(g, dt); } }
      if (yasumu(dt)) return; dt = Math.max(dt, odd); odd = 0; paint(dt, mode === 'menu' ? 'menu' : mode === 'goal' ? 'goal' : 'race');
    }
    function size() { calm = 0; view.size(el.clientWidth, el.clientHeight); if (pt) pt.size(); } function hidden() { if (document.hidden) kiroku('hide'); if (!document.hidden || mode === 'pause') return; if (vs && vs.on) release(); else pause(); }
    function close() {
      if (!dead) { kiroku('close'); cupEnd(); settle(); }
      if (dead) return; uraOff(false); off(); dead = true; gen++; clear(); if (vs) vs.close(); if (pt) pt.close(); engine(false); cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKey, true); window.removeEventListener('resize', size); window.removeEventListener('blur', release); document.removeEventListener('visibilitychange', hidden); if (view) view.close(); el.remove(); if (root.Pad) { root.Pad.field = field0; root.Pad.map = pm; } if (BGM) { BGM.hush(false); BGM.play(song0); } finish(done);
    }
    var api = { S: S, el: el, get g() { return g; }, get view() { return view; }, get mode() { return mode; }, get vs() { return vs; }, get pt() { return pt; }, tick: tick, close: close, snap: snap, tell: kiroku, egaku: function () { if (!dead && g && view && view.ok && seenM) view.draw(g, 0, seenM); }, stop: function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () {}); frame = function () {}; } }; Race.now = api;   // 点検で使う。egaku＝いまの絵をもう1回描く（困った事を知らせるボタンが、画面を写す直前に呼ぶ。描くのを休んでいるコマでは、立体の絵が空で写るため）
    songs(); var ret = new Promise(function (ok) { finish = ok; });
    parts().then(function () {
      if (dead) return; view = root.RaceView.make($('canvas'), BASE, VER, aa = lvGet() < 4); $('canvas').addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (mode === 'race' || mode === 'count') pause(); }); view.still = !!opt.still || (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches); size(); view.level(lvGet());
      window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true); window.addEventListener('resize', size); window.addEventListener('blur', release); document.addEventListener('visibilitychange', hidden); $('.rc-load').remove(); if (from) resumeFrom(from); else menu(); from = null; raf = requestAnimationFrame(frame);
    }).catch(function (e) { if (root.console) console.error(e); if (dead) return; el.innerHTML = F('<div class="rc-ov mid"><div class="rc-pn"><h2>レースを開《ひら》けなかった</h2><div class="rc-c"><button class="go">もどる</button></div></div></div>'); el.querySelector('button').onclick = close; });
    return ret;
  }
  var Race = root.Race = { open: open, full: full };
})(window);
