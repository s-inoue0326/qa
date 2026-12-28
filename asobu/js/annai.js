// 遊びの始まりの案内（全部のミニゲームで共通）。「やること（何を・いくつ）」と「うごかしかた」を、短い動きの手本を見せながら声で流す。
// 本人の依頼（2026-12-27）「ミニゲームは音声で具体的な目的やゲームの解説を流してください」。
// 使い方：
//   Annai.start({ id, t, img, te, goal, how, more, back, ov, F, small, still }).then(function () { 遊びを始める })
//     id   … 遊びの名前（何回目かを端末におぼえる鍵。あそぶページの記録には入れない）
//     key  … 何回目かを おぼえる鍵を、id と別にしたい時（案内の中身を大きく変えた時。前の案内を見た子にも、1回だけ全部を見せる）。無ければ id
//     t    … 題 ／ img … 見出しの絵の場所
//     te   … 手の動きの手本。{ k: 'hajiku' はじく|'tataku' タッチ|'nazoru' なぞる|'hakobu' 動かして きめる|'erabu' えらんで ボタン|'futatsu' 2つを順にタッチ|'noru' 乗った時に 画面をタッチ|'aruku' 左で歩いて 右のボタン, m: [物, …] }。物の名前は下の MONO（頭に ! を付けると うすくしない）
//     nin  … 何人で・何を使って遊べるかの行（HTML。ミニゲームは tobira.js の row。無くてよい）
//     dou  … 遊んでいる所の動画 { src, at:[場面の区切りの秒], s:[場面ごとの文] }（ミニゲームは douga.js。無くてよい）。ある時は、絵と手本の かわりに動画を出し、場面の文を1つずつ声で読みながら その場面を流す。場面の文を おすと、そこだけ見直せる。動画が出ない端末では、今までの絵と手本にもどる
//     goal … やること。「何を・いくつ・どうなったら終わりか勝ちか」を1文か2文で ／ how … うごかしかた ／ more … 人数の決まりなど（無くてよい）
//     back … 「もどる」を押した時にする事
//     ov   … 箱を出す関数（ミニゲームは X.ov）。無ければ、ここが画面いっぱいの箱を出す ／ F … 「漢字《かんじ》」を ふりがなにする関数
//   Annai.kime(同じ物＋{ me: だれか, ato: もどるボタンの言葉 }).then(function (やるか) {}) … 遊ぶ前に「やるか、ほかを見るか」を決める札（ミニゲーム）。3回遊んだら出さない（14日あいたら1回だけ出す。動画をまだ見ていない子にも1回だけ出す）。数えるのは「やる」を押した時だけ、お子さんごと・遊びごと
//   Annai.naka(同じ物) … 選んだ場所で する事が変わる遊びの、短い札。はじめての場所で1回だけ
//   Annai.again(同じ物).then(…) … 遊びの途中で もう一度見せる（ひと休みの「あそびかた」）。始めるボタンは「つづける」になる
// 出し方の決まり：
//   ・1回目＝札（目的・動かし方・手本）を声で全部読む。目的を聞き終わる前に始めた子には、つぎも札を出す（2回まで）
//   ・2回目から＝目的だけを大きく出して声で読み、読み終わったら自動で始まる。14日あいたら、また1回目と同じ
//   ・いつでも「あそぶ」でとばせる。声が出ない端末でも、文と手本で分かる
//   ・文は声で15秒まで（test/annai.js が長さを見る）。答え・きまりの中身・コツの数字は書かない（考える所を教えない）
(function (root) {
  'use strict';
  var KEY = 'annai', DAY = 864e5, AGAIN = 14, HAND = '<path d="M17 34V9a5 5 0 0 1 10 0v17l12 3c4 1 6 4 5 8l-3 13c-1 4-4 6-8 6H22c-3 0-5-1-7-4L5 38c-2-4 3-8 7-5z" fill="#fff" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/>';
  function ruby(s) { return String(s).replace(/([一-龥々]+)《([^》]+)》/g, '<ruby>$1<rt>$2</rt></ruby>'); }

  // ---- 何回目か ----
  function memo(id, v) { var m = {}; try { m = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {} if (v) { m[id] = v; try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} } return m[id] || { n: 0, d: 0 }; }
  function first(id) { var m = memo(id); return m.n < 1 || Date.now() - m.d > AGAIN * DAY; }
  function done(id, heard) { var m = memo(id), n = Date.now() - m.d > AGAIN * DAY ? 0 : m.n; memo(id, { n: heard ? Math.max(1, Math.floor(n) + 1) : n + 0.5, d: Date.now() }); }

  // ---- 手本の絵（280×175）。物は ここの部品を組み合わせる。答えが分かる絵は描かない ----
  function box(x, y, w, h, c, r) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r == null ? 5 : r) + '" fill="' + c + '" stroke="#2b2340" stroke-width="3"/>'; }
  function ball(c) { return '<circle r="17" fill="' + c + '" stroke="#2b2340" stroke-width="3"/><path d="M-9-6a11 11 0 0 1 8-6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'; }
  var MONO = {   // まん中が 0,0。だいたい 44×44
    ball: ball('#ff6b57'), snow: ball('#ffffff'),
    pins: [-22, 0, 22].map(function (x) { return box(x - 7, -20, 14, 38, '#fff') + '<rect x="' + (x - 5.5) + '" y="-11" width="11" height="5" fill="#ff5a4d"/>'; }).join(''),
    kodo: '<path d="M0 21-21 1V-11L-13-19-5-17 0-10 5-17 13-19 21-11V1z" fill="#ff4f6d" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/>',
    drum: box(-26, -12, 52, 30, '#ff8a4d') + '<ellipse cy="-12" rx="26" ry="9" fill="#fff8e6" stroke="#2b2340" stroke-width="3"/>',
    block: box(-22, -22, 44, 44, '#7ccf5a') + '<path d="M-20-9h40" stroke="#4f9a3a" stroke-width="4"/>',
    map: box(-28, -24, 56, 48, '#fff8e6') + '<path d="M-28-8h56M-28 8h56M-9-24v48M9-24v48" stroke="#d9c9a0" stroke-width="2"/><path d="M-7-7 7 7M7-7-7 7" stroke="#ff3d5a" stroke-width="6" stroke-linecap="round"/>',
    course: '<path d="M-46 8h92" stroke="#fff" stroke-width="13" stroke-linecap="round"/><path d="M-46 8h92" stroke="#2b2340" stroke-width="4" stroke-linecap="round"/><path d="M-46-3v22M46-3v22" stroke="#2b2340" stroke-width="4" stroke-linecap="round"/><circle cy="8" r="9" fill="#ff2e88" stroke="#fff" stroke-width="3"/>',
    door: box(-22, -28, 44, 54, '#ffcf4a') + '<circle cx="11" cy="2" r="4" fill="#2b2340"/>',
    cup: '<path d="M-20-20h40l-6 40h-28z" fill="#d5f1ff" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/><path d="M-17 0h34l-3 19h-28z" fill="#ffb347"/>',
    ticket: box(-20, -26, 40, 52, '#fff8e6') + '<rect x="-12" y="-17" width="24" height="16" rx="3" fill="#58b7f2"/><path d="M-12 8h24M-12 16h16" stroke="#2b2340" stroke-width="3"/>',
    card: box(-20, -26, 40, 52, '#fff8e6') + '<rect x="-12" y="-14" width="12" height="24" fill="#ff8a1f"/><rect x="0" y="-14" width="12" height="24" fill="#ffb45e"/>',
    tile: box(-26, -13, 26, 26, '#ff8a1f', 0) + box(0, -13, 26, 26, '#ff8a1f', 0), flag: '<path d="M-6 26v-52" stroke="#2b2340" stroke-width="5" stroke-linecap="round"/><path d="M-4-25l28 10-28 11z" fill="#ff3d5a" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/>',
    apple: '<circle r="17" cy="3" fill="#ff5a4d" stroke="#2b2340" stroke-width="3"/><path d="M0-14c0-6 4-10 10-10" fill="none" stroke="#3c8f3a" stroke-width="5" stroke-linecap="round"/>', mat: box(-34, -18, 68, 36, '#ff9a3d', 3) + '<path d="M-32-16h21v16h-21zM10-16h22v16H10zM-11 0h21v16h-21z" fill="#ffc27a"/>',
    lump: box(-20, -20, 40, 40, '#ffe9a8', 8) + '<path d="M-12-10h12" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    plus: box(-34, -24, 68, 48, '#fff8e6', 10) + '<path d="M-22 0h16M-14-8V8" stroke="#ff5a4d" stroke-width="6" stroke-linecap="round"/><path d="M2-13h22l-4 26H6z" fill="#ffb347" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/>',
    kid: box(-13, -26, 26, 24, '#ffd9b3', 6) + '<path d="M-13-16v-6q0-6 6-6h14q6 0 6 6v6z" fill="#5b3a21"/><circle cx="-5" cy="-10" r="2.4" fill="#2b2340"/><circle cx="5" cy="-10" r="2.4" fill="#2b2340"/>' + box(-11, -2, 22, 22, '#3f8fd0', 4),
    seed: '<path d="M0-22 7-7l16 2-12 11 3 16L0 14l-14 8 3-16L-23-5l16-2z" fill="#ffe14d" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/>', ring: '<circle r="24" fill="none" stroke="#2b2340" stroke-width="13"/><circle r="24" fill="none" stroke="#ffd84d" stroke-width="8"/>',
    jump: '<path d="M0 12v-24M-10-3 0-13 10-3" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>', fast: '<path d="M-11-10-1 0-11 10M2-10 12 0 2 10" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>', check: '<path d="M-12 1-3 10 13-9" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
    play: '<path d="M-7-10 10 0-7 10z" fill="#fff"/>'
  };
  function at(x, y, k, cls) { return '<g transform="translate(' + x + ' ' + y + ')"><g class="' + (cls || '') + '">' + (MONO[k] || k) + '</g></g>'; }
  function hand(cls) { return '<g class="an-h ' + cls + '"><g transform="translate(-22 -4)">' + HAND + '</g></g>'; }
  function btn(x, y, k) { return at(x, y, '<rect x="-30" y="-19" width="60" height="38" rx="10" fill="#ff8a1f" stroke="#7a3600" stroke-width="3"/>' + MONO[k], 'an-b2'); }
  var TE = {
    hajiku: function (m) { return at(140, 38, m[1] || 'pins', 'an-fall') + at(140, 132, m[0] || 'ball', 'an-shot') + hand('an-flick'); },
    tataku: function (m) { return at(62, 88, (m[1] || m[0]).replace('!', ''), /^!/.test(m[1]) ? '' : 'an-dim') + at(218, 88, m[2] || m[0], 'an-dim') + '<circle class="an-ring" cx="140" cy="88" r="30" fill="none" stroke="#ff2e88" stroke-width="6"/>' + at(140, 88, m[0], 'an-hit') + hand('an-tap'); },
    nazoru: function (m) { if (m[1] === '') return '<g transform="translate(0 -28)"><path class="an-line" pathLength="100" d="M52 116H228" fill="none" stroke="#ff2e88" stroke-width="12" stroke-linecap="round"/>' + at(52, 116, m[0]) + at(228, 104, m[2]) + hand('an-trace an-flat') + '</g>'; return '<path class="an-line" pathLength="100" d="M52 116 140 62 228 116" fill="none" stroke="#ff2e88" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>' + at(52, 116, m[0]) + at(140, 62, m[1] || m[0]) + at(228, 116, m[2] || m[0]) + hand('an-trace'); },
    hakobu: function (m) { return '<g transform="translate(194 72)">' + box(-52, -39, 104, 78, '#e9f7dc', 0) + '<path d="M-26-38v76M0-38v76M26-38v76M-51-13H51M-51 13H51" stroke="#9dbf86" stroke-width="2"/></g>' + at(58, 72, m[0], 'an-dim') + at(58, 72, m[1] || m[0], 'an-drag') + btn(140, 146, 'play') + hand('an-drag2'); },
    erabu: function (m) { return at(84, 66, m[0], 'an-pick') + (m[1] === '' ? '' : at(168, 66, m[1] || m[0], 'an-dim')) + btn(222, 138, m[2] || 'play') + hand('an-pick2'); },
    futatsu: function (m) { return at(84, 66, m[0], 'an-pick') + (m[2] ? at(152, 104, m[2], 'an-dim') : '') + at(222, 138, m[1], 'an-b2') + hand('an-pick2'); },
    noru: function (m) { return at(140, 104, m[1] || 'drum', 'an-hit') + at(52, 110, 'tile', 'an-dim') + at(52, 74, m[0] || 'kid', 'an-on') + '<circle class="an-ring an-r2" cx="224" cy="92" r="26" fill="none" stroke="#ff2e88" stroke-width="6"/>' + hand('an-tap an-t2'); },
    aruku: function (m) { return '<path d="M20 86h240" stroke="#9dbf86" stroke-width="6" stroke-linecap="round"/>' + at(200, 48, m[1] || 'seed', m[2] === 'check' ? '' : 'an-dim') + at(84, 62, m[2] === 'check' ? '<g class="an-grow">' + MONO[m[0]] + '</g>' : m[0] || 'kid', m[2] === 'jump' ? 'an-walk an-hop' : 'an-walk') + '<circle cx="58" cy="124" r="27" fill="rgba(255,255,255,.75)" stroke="#2b2340" stroke-width="3"/><g class="an-knob"><circle cx="58" cy="124" r="13" fill="#58b7f2" stroke="#2b2340" stroke-width="3"/></g>' + at(226, 124, '<circle r="24" fill="#ff8a1f" stroke="#7a3600" stroke-width="3"/>' + MONO[m[2] || 'jump'], 'an-b3') + hand('an-stick'); }
  };
  function demo(te) { return te && TE[te.k] ? '<svg class="an-te" viewBox="0 0 280 175" aria-hidden="true">' + TE[te.k]([].concat(te.m || [])) + '</svg>' : ''; }

  // ---- 見た目（箱は .an。ミニゲームの中では .mi-pn と重ねて使う） ----
  var T = '3.4s ease-in-out infinite', CSS = '.an-own{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:12px;background:rgba(28,20,60,.45);overflow:auto;color:#2b2340;font:700 18px/1.45 "Hiragino Maru Gothic ProN","Hiragino Sans","BIZ UDPGothic","Noto Sans JP",system-ui,sans-serif;word-break:keep-all;touch-action:pan-y}'
    + '.an-own .an{background:#fff8e6;border:4px solid #4a3a2a;border-radius:18px;padding:16px 20px 18px;width:100%;box-sizing:border-box;box-shadow:0 8px 0 rgba(43,28,12,.35);text-align:center}.an-own button{font:inherit;color:#2b2340;background:#fff8e6;border:3px solid #4a3a2a;border-radius:12px;min-height:50px;padding:4px 16px;box-shadow:0 5px 0 rgba(43,28,12,.55);cursor:pointer;touch-action:manipulation}.an-own button.go{background:#ff8a1f;border-color:#7a3600;color:#fff;font-size:24px;min-height:62px;padding:6px 38px;text-shadow:0 2px 0 #b85400}'
    + '.an-own .an-bk{position:fixed;z-index:1;right:calc(10px + env(safe-area-inset-right,0px));top:calc(8px + env(safe-area-inset-top,0px));min-height:48px;background:#d7ecff;color:#12406b;border-color:#12406b}'
    + '.an.an.an{max-width:900px}.an h2{margin:0 0 10px;font-size:26px;line-height:1.25}.an-g{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:16px;align-items:center;text-align:left}.an-s{position:relative;aspect-ratio:8/5;border:3px solid #4a3a2a;border-radius:14px;overflow:hidden;background:#cfeeff}.an-s img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.an-s:has(svg) img{opacity:.22}.an-te{position:absolute;inset:0;width:100%;height:100%}'
    + '.an p.an-l{margin:0 0 8px;padding:8px 12px;border-radius:12px;font-size:20px;line-height:1.55;background:#fff;border:3px solid transparent;text-align:left}.an p.an-l:last-child{margin:0}.an p.an-l b{display:table;margin:0 0 2px;padding:0 10px;border-radius:99px;font-size:14px;line-height:1.7;color:#fff;background:#d6336c}.an p.an-l.h b{background:#1c6fb5}.an p.an-l.m{font-size:16px;padding:4px 12px}.an p.an-l.von{border-color:#ff2e88;background:#fff3b8}'
    + '.an-c{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;align-items:center;margin-top:14px}.an-c .go.an-now{animation:an-now .9s ease-in-out infinite alternate}@keyframes an-now{to{transform:scale(1.07)}}'
    + '.an.an.an.an-2{max-width:560px}.an-2 .an-s{width:min(300px,34vh*1.6);margin:0 auto 12px}.an-2 p.an-l{font-size:26px;text-align:center}.an-2 p.an-l b{margin:0 auto 2px}'
    + '.an-s video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.an.an.an.an-v{max-width:1000px}.an-v .an-g{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)}.an p.an-l.v{display:flex;gap:10px;align-items:center;cursor:pointer;font-size:18px;line-height:1.45;padding:8px 10px;opacity:.72}.an p.an-l.v i{flex:none;width:32px;height:32px;border-radius:50%;background:#1c6fb5;color:#fff;font-style:normal;font-weight:900;font-size:18px;display:grid;place-items:center}.an p.an-l.v.now{opacity:1;border-color:#ff2e88;background:#fff3b8}.an p.an-l.v.now i{background:#d6336c}'
    + '.an.an .an-big{position:absolute;inset:0;margin:auto;width:96px;height:96px;min-height:0;padding:0;border:5px solid #fff;border-radius:50%;background:rgba(214,51,108,.92);box-shadow:0 4px 12px rgba(20,12,40,.45);display:grid;place-items:center}.an.an .an-big[hidden]{display:none}.an-big svg{width:60px;height:60px}'
    + '@media (max-width:820px) and (min-height:621px){.an-v .an-g{grid-template-columns:1fr;gap:10px}.an-v .an-g .an-s{width:100%}}'
    + '@media (max-width:620px){.an-g{grid-template-columns:1fr;gap:10px}.an h2{font-size:20px;text-align:left;padding-right:92px}.an-c{gap:8px}.an-c button{padding-left:10px!important;padding-right:10px!important;font-size:16px!important;white-space:nowrap}.an-c .go{flex:1 1 150px;font-size:22px!important}.an-g .an-s{width:min(100%,27vh*1.6);margin:0 auto}.an p.an-l{font-size:17px}.an-2 p.an-l{font-size:20px}.an p.an-l.v{font-size:16px;padding:5px 8px;margin-bottom:5px}}@media (max-height:480px){.an-v .an-g{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr)}.an p.an-l.v{font-size:13px!important;padding:2px 6px!important}.an p.an-l.v i{width:22px;height:22px;font-size:13px}}@media (max-height:480px){.an h2{font-size:18px;margin:0 0 4px;padding-right:0}.an p.an-l{font-size:15px;line-height:1.4;padding:4px 10px;margin-bottom:4px}.an p.an-l b{font-size:12px}.an-c{margin-top:6px}.an-2 .an-s{display:none}}'
    + '.an-te *{transform-box:view-box;transform-origin:0 0}.an-h{animation:' + T + '}.an-dim{opacity:.45}'
    + '.an-flick{transform:translate(140px,132px);animation-name:an-flick}@keyframes an-flick{0%,18%{transform:translate(140px,134px)}38%{transform:translate(140px,84px);opacity:1}48%,92%{transform:translate(150px,70px);opacity:0}100%{transform:translate(140px,134px);opacity:1}}.an-shot{animation:an-shot ' + T + '}@keyframes an-shot{0%,28%{transform:none}62%,90%{transform:translateY(-104px) scale(.6)}91%,100%{transform:none}}.an-fall{animation:an-fall ' + T + '}@keyframes an-fall{0%,58%{transform:none;opacity:1}72%,90%{transform:translateY(-10px) rotate(24deg);opacity:.35}96%,100%{transform:none;opacity:1}}'
    + '.an-tap{transform:translate(142px,104px);animation-name:an-tap}@keyframes an-tap{0%{transform:translate(182px,140px)}35%{transform:translate(146px,110px)}44%,52%{transform:translate(142px,96px)}66%,100%{transform:translate(182px,140px)}}.an-ring{opacity:0;animation:an-ring ' + T + ';transform-origin:140px 88px!important}@keyframes an-ring{0%,43%{opacity:0;transform:scale(.7)}48%{opacity:1}68%,100%{opacity:0;transform:scale(1.5)}}.an-hit{animation:an-hit ' + T + '}@keyframes an-hit{0%,42%,60%,100%{transform:none}49%{transform:scale(.86)}}'
    + '.an-trace{transform:translate(228px,116px);animation-name:an-trace}@keyframes an-trace{0%,10%{transform:translate(52px,116px)}35%{transform:translate(140px,62px)}60%,80%{transform:translate(228px,116px)}90%,100%{transform:translate(52px,116px)}}.an-line{stroke-dasharray:100;animation:an-line ' + T + '}@keyframes an-line{0%,10%{stroke-dashoffset:100}35%{stroke-dashoffset:50}60%,82%{stroke-dashoffset:0;opacity:1}88%{stroke-dashoffset:0;opacity:0}89%,100%{stroke-dashoffset:100;opacity:0}}'
    + '.an-flat{transform:translate(228px,116px);animation-name:an-flat}@keyframes an-flat{0%,10%{transform:translate(52px,116px)}60%,80%{transform:translate(228px,116px)}90%,100%{transform:translate(52px,116px)}}'
    + '.an-t2{transform:translate(224px,108px);animation-name:an-t2}@keyframes an-t2{0%,28%{transform:translate(236px,122px)}43%,52%{transform:translate(224px,98px)}66%,100%{transform:translate(236px,122px)}}.an-r2{transform-origin:224px 92px!important}.an-on{animation:an-on ' + T + '}@keyframes an-on{0%,16%{transform:none}30%{transform:translate(44px,-48px)}44%,88%{transform:translate(88px,-10px)}94%,100%{transform:none}}.an-grow{animation:an-grow ' + T + '}@keyframes an-grow{0%,46%{transform:scale(.7)}56%,88%{transform:scale(1.2)}94%,100%{transform:scale(.7)}}'
    + '.an-drag{animation:an-drag ' + T + '}@keyframes an-drag{0%,12%{transform:none}42%,90%{transform:translate(123px,-13px)}91%,100%{transform:none}}.an-drag2{transform:translate(181px,59px);animation-name:an-drag2}@keyframes an-drag2{0%,12%{transform:translate(58px,72px)}42%,50%{transform:translate(181px,59px)}68%{transform:translate(142px,150px)}74%{transform:translate(142px,142px)}90%{transform:translate(142px,150px)}100%{transform:translate(58px,72px)}}'
    + '.an-pick{animation:an-pick ' + T + '}@keyframes an-pick{0%,20%{transform:none}30%,90%{transform:translateY(-8px) scale(1.18)}100%{transform:none}}.an-pick2{transform:translate(222px,142px);animation-name:an-pick2}@keyframes an-pick2{0%{transform:translate(84px,96px)}20%,34%{transform:translate(84px,74px)}58%{transform:translate(222px,150px)}66%{transform:translate(222px,138px)}86%{transform:translate(222px,150px)}100%{transform:translate(84px,96px)}}.an-b2{animation:an-b2 ' + T + '}@keyframes an-b2{0%,62%,76%,100%{transform:none}68%{transform:scale(.88)}}'
    + '.an-knob{animation:an-knob ' + T + '}@keyframes an-knob{0%,10%{transform:none}25%,55%{transform:translateX(15px)}70%,100%{transform:none}}.an-walk{animation:an-walk ' + T + '}@keyframes an-walk{0%,14%{transform:none}55%,88%{transform:translateX(104px)}92%,100%{transform:none}}.an-walk.an-hop{animation-name:an-hop}@keyframes an-hop{0%,14%{transform:none}52%{transform:translateX(84px)}66%{transform:translate(104px,-26px)}78%,88%{transform:translateX(116px)}92%,100%{transform:none}}.an-stick{transform:translate(58px,122px);animation-name:an-stick}@keyframes an-stick{0%,10%{transform:translate(58px,122px)}25%,46%{transform:translate(73px,122px)}58%{transform:translate(226px,130px)}64%{transform:translate(226px,120px)}84%{transform:translate(226px,130px)}100%{transform:translate(58px,122px)}}.an-b3{animation:an-b3 ' + T + '}@keyframes an-b3{0%,58%,74%,100%{transform:none}65%{transform:scale(.84)}}'
    + '.mi:has(.an) .mi-vo{display:none}.an.still *{animation:none!important}@media (prefers-reduced-motion:reduce){.an *{animation:none!important}}';
  function css() { if (document.getElementById('an-css')) return; var s = document.createElement('style'); s.id = 'an-css'; s.textContent = CSS; document.head.appendChild(s); }

  // ---- 声。共通の部品 yomi.js が無いページでは、端末の声を直接使う ----
  var no = 0;
  // 声に渡す文。漢字1字の言葉（札・金・空・門 など）は 声が読みをまちがえやすいので ふりがなで、2字からの言葉と 数のうしろの字（5回・1人）は 漢字のまま渡す
  function plain(s) { return String(s).replace(/(^|[^0-9一-龥々])([一-龥々])《([^》]+)》/g, '$1$3').replace(/([一-龥々]+)《[^》]+》/g, '$1').replace(/<br>/g, '。').replace(/<[^>]*>/g, ''); }
  function able() { return root.Yomi ? Yomi.ok() : !!(root.speechSynthesis && root.SpeechSynthesisUtterance); }
  function hush() { no++; try { if (root.Yomi) Yomi.stop(); else if (root.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} }
  function one(t, el) {   // 1文を読む。最後まで読めたら true、止められたら false、声が出ていなければ 'mute'（2秒たっても話し始めない・すぐ失敗した）
    var t0 = Date.now(), off = false, dumb = new Promise(function (ok) { setTimeout(function () { var y = root.speechSynthesis; if (!off && y && !y.speaking && !y.pending) ok('mute'); }, 2000); });
    return Promise.race([dumb, speak(t, el).then(function (r) { off = true; return r && Date.now() - t0 < t.length * 35 ? 'mute' : r; })]);
  }
  function speak(t, el) {
    if (root.Yomi) return Yomi.say([{ t: t, el: el }]);
    return new Promise(function (ok) { var u = new SpeechSynthesisUtterance(t), end = false, f = function () { if (end) return; end = true; el.classList.remove('von'); ok(true); }; u.lang = 'ja-JP'; u.rate = 0.9; u.onend = u.onerror = f; setTimeout(f, 2500 + t.length * 420); speak.u = u; el.classList.add('von'); speechSynthesis.speak(u); });
  }
  async function say(l, onEach) { hush(); var me = no; for (var i = 0; i < l.length; i++) { if (!l[i].el.isConnected) return false; var r = await one(l[i].t, l[i].el); if (me !== no || !r) return false; if (r === 'mute') { hush(); return r; } if (onEach) onEach(i); } return true; }
  function rest(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  var bad = {};   // 出せなかった動画
  function show(q, full, label, ato) {
    css(); hush(); var F = q.F || ruby, V = full && q.dou && !bad[q.dou.src] ? q.dou : null, L = V ? V.s.map(function (s) { return ['v', '', s]; }) : [['g', 'やること', q.goal]]; if (full && !V) { L.push(['h', 'うごかしかた', q.how]); } if (full && q.more) L.push(['m', '', q.more]);
    var lines = L.map(function (x, i) { return '<p class="an-l ' + x[0] + '" data-an="' + x[0] + '">' + (x[0] === 'v' ? '<i>' + (i + 1) + '</i>' : '') + (x[1] ? '<b>' + x[1] + '</b>' : '') + '<span>' + F(x[2]) + '</span></p>'; }).join('');
    var stage = '<div class="an-s">' + (q.img ? '<img src="' + q.img + '" alt="">' : '') + (full && !V ? demo(q.te) : '') + (V ? '<video src="' + V.src + '" muted playsinline webkit-playsinline preload="auto" disableremoteplayback></video><button class="an-big" aria-label="どうがを みる" hidden><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="#fff"/></svg></button>' : '') + '</div>';
    var html = '<div class="mi-pn an' + (full ? '' : ' an-2') + (V ? ' an-v' : '') + (q.still ? ' still' : '') + ' novb">' + (full ? '<h2>' + F(q.t) + '</h2>' + (q.nin ? F(q.nin) : '') + '<div class="an-g">' + stage + '<div>' + lines + '</div></div>' : stage + lines)
      + '<div class="an-c"><button data-back data-bk' + (ato ? ' class="an-ato"' : q.ov ? ' hidden' : ' class="an-bk"') + '>' + (ato || 'もどる') + '</button>' + (full ? (root.Densetsu && Densetsu.has(q.id) ? '<button data-dn>ものがたり</button>' : '') + (able() || V ? '<button data-re>' + (V ? 'もういちど みる' : 'もういちど きく') + '</button>' : '') : '<button data-full>あそびかた</button>') + '<button class="go">' + label + '</button></div></div>';
    var o; if (q.ov) o = q.ov(html); else { o = document.createElement('div'); o.className = 'an-own'; o.innerHTML = html; document.body.appendChild(o); }
    var rest0 = function () {}, dn = o.querySelector('[data-dn]'); if (dn) dn.onclick = function () { rest0(); hush(); root.Densetsu.open(q.id, { small: /_k$/.test(q.id), img: q.img, still: q.still }); };
    return new Promise(function (ok) {
      rest0 = function () { turn++; if (vd) { vd.pause(); big.hidden = false; go.classList.add('an-now'); } };   // ものがたりを開く時：動画も、次の文も止める
      var over = false, turn = 0, need = 1800 + plain(q.goal).length * 130, heard = !able(), t0 = Date.now(), go = o.querySelector('.go'), ls = [].map.call(o.querySelectorAll('.an-l'), function (e, i) { return { t: plain(L[i][2]), el: e }; }), nn = o.querySelector('.to-a'); if (nn) ls.push({ t: [].map.call(nn.querySelectorAll('em'), function (e) { var c = e.cloneNode(true); c.querySelectorAll('rt').forEach(function (x) { x.remove(); }); return c.textContent; }).join('。'), el: nn });   // 何人で遊べるかは、さいごに読む
     
      function end(v) { if (over) return; over = true; hush(); if (vd) { vd.onerror = null; vd.pause(); vd.removeAttribute('src'); vd.load(); } if (o.isConnected) o.remove(); ok(v.redo ? show(q, full, label, ato) : v); }
      function live() { return !over && o.isConnected; }
      // 動画：場面と その文を そろえて進める。文が長い時は 場面の終わりで止まって待ち、場面が長い時は 終わるまで待つ
      var vd = o.querySelector('video'), big = o.querySelector('.an-big'), rows = V ? [].slice.call(o.querySelectorAll('.an-l.v')) : [], wait1 = false, refuse = false; if (vd) { vd.muted = true; vd.onerror = drop; if (q.still) wait1 = true; vd.onclick = big.onclick = function () { refuse = false; roll(0, rows.length); }; rows.forEach(function (e, i) { e.onclick = function () { refuse = false; roll(i, i + 1); }; }); }
      function drop() { if (!live()) return; bad[V.src] = 1; end({ redo: true }); }   // 動画が届かない・出せない：今までの絵と手本へ
      function scene(i) { return new Promise(function (ok) {
        var a = V.at[i], b = V.at[i + 1], me = turn, t1 = Date.now(), t2 = 0, p; rows.forEach(function (e, j) { e.classList.toggle('now', j === i); }); if (Math.abs(vd.currentTime - a) > 0.3) vd.currentTime = a + 0.02;
        big.hidden = !refuse; if (refuse) return ok(); p = vd.play(); if (p && p.catch) p.catch(function (e) { if (live() && me === turn && e && e.name === 'NotAllowedError') { refuse = true; t2 = 1; big.hidden = false; ok(); } });   // 自動で流せない設定の時は、大きい ▶ を出して、声だけ先へ進める
        (function f() { if (!live() || me !== turn || t2 === 1) return ok(); if (vd.readyState < 2) { if (Date.now() - t1 > 5000) return drop(); return setTimeout(f, 60); } t1 = Date.now(); if (!t2) t2 = t1; if (vd.currentTime >= b - 0.07) { vd.pause(); return ok(); } if (Date.now() - t2 > (b - a) * 1000 + 2500) { vd.pause(); return ok(); } setTimeout(f, 30); })();
      }); }
      async function roll(from, to) { var me = ++turn; go.classList.remove('an-now'); hush(); vd.pause(); for (var i = from; i < to; i++) { var s = scene(i); if (able()) { if (await say([ls[i]]) === false && me !== turn) return; } else await rest(900 + ls[i].t.length * 110); await s; if (!live() || me !== turn) return; if (!i) heard = true; } heard = true; if (to === rows.length && to - from > 1 && ls[to] && able()) await say(ls.slice(to)); if (live() && me === turn) go.classList.add('an-now'); }
      function talk() { if (V) return roll(0, V.s.length); var me = ++turn; go.classList.remove('an-now'); say(ls, function (i) { if (!i) heard = true; }).then(function (r) { if (!live() || me !== turn) return; go.classList.add('an-now'); if (full) return; if (r === 'mute') need += 600; next(r === false); }); }   // 目的だけの札は、さわって声を止めても始まる
      function next(tap) { rest(tap ? 300 : Math.max(700, need - (Date.now() - t0))).then(function () { if (!live()) return; if (document.hidden) return next(); end({ go: true, heard: true }); }); }   // 目的だけの札は、読み終わったら自動で始まる（画面が隠れている間は待つ）
      go.onclick = function () { end({ go: true, heard: able() ? heard || Date.now() - t0 > need + 2000 : Date.now() - t0 > 2500 }); }; o.querySelector('[data-bk]').onclick = function () { end({ go: false }); };
      var re = o.querySelector('[data-re]'), fu = o.querySelector('[data-full]'); if (re) re.onclick = function () { refuse = false; talk(); }; if (fu) fu.onclick = function () { end({ full: true }); };
      rest(450).then(function () { if (!live()) return; if (wait1) { big.hidden = false; say([ls[0]]); go.classList.add('an-now'); } else if (able() || V) talk(); else { go.classList.add('an-now'); if (!full) next(); } });
    });
  }
  function start(q) { var D = root.Densetsu; return D ? D.start(q.id, { small: /_k$/.test(q.id), img: q.img, still: q.still }).then(function () { return go(q); }) : go(q); }   // はじめて来た世界だけ、先に伝説（densetsu.js）
  function go(q) {
    var key = q.key || q.id, full = first(key);
    return show(q, full, 'あそぶ').then(function (r) { return r.full ? show(q, true, 'あそぶ') : r; }).then(function (r) { if (r.go) { done(key, r.heard); return true; } if (q.back) q.back(); return new Promise(function () {}); });   // もどった時は、始まりを待っている方へは何も返さない
  }
  // 遊ぶ前の説明。見て「やる」か「ほかを みる」かを決める
  var KIME = 3;
  function mine(q) { return (q.me ? q.me + ':' : '') + q.id; }
  function known(q) { var m = memo(mine(q)); return m.n >= KIME && Date.now() - m.d <= AGAIN * DAY && (!q.dou || m.v >= 1); }   // 動画ができる前に3回遊んだ子にも、動画を1回は見せる（v＝動画の札を見た）
  function kazoe(q) { var k = mine(q), m = memo(k); memo(k, { n: m.n + 1, d: Date.now(), v: q.dou ? 1 : m.v }); }
  function kime(q, force) {
    var D = root.Densetsu; if (!force && known(q)) { kazoe(q); return Promise.resolve(true); }
    return (D ? D.start(q.id, { small: /_k$/.test(q.id), img: q.img, still: q.still }) : Promise.resolve()).then(function () { return show(q, true, 'やる', q.ato || 'ほかを みる'); }).then(function (r) { if (r.go) kazoe(q); return r.go; });
  }
  function naka(q) { var k = mine(q); if (memo(k).n) return Promise.resolve(true); return show(q, true, 'あそぶ').then(function (r) { if (r.go) memo(k, { n: 1, d: Date.now() }); return r.go; }); }
  function again(q) { return show(q, true, 'つづける'); }
  var Annai = { start: start, again: again, kime: kime, naka: naka, known: known, first: first, demo: demo, stop: hush, plain: plain, MONO: MONO, TE: TE };
  if (typeof module !== 'undefined') { module.exports = Annai; return; }
  root.Annai = Annai;
})(typeof window === 'undefined' ? globalThis : window);
