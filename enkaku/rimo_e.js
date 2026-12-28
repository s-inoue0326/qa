// 親のリモコンの絵（2026-12-28、本人依頼「リモコンも文字を読むのは大変なので、アイコンでわかるようにしてください」）。rimo.js より先に読む
// ・ボタンは「大きい絵＋短い言葉1つ」。長い説明は「？」（HELP）の中だけに置く。色は、止める＝紺・赤、続ける＝緑、知らせる＝白
(function (root) {
  'use strict';
  function s(p, v) { return '<svg viewBox="0 0 ' + (v || '48 48') + '" aria-hidden="true">' + p + '</svg>'; }
  function l(p, c, w) { return '<g fill="none" stroke="' + (c || 'currentColor') + '" stroke-width="' + (w || 3.5) + '" stroke-linecap="round" stroke-linejoin="round">' + p + '</g>'; }
  var SK = '#f2c094', HA = '#5b3a24', PAD = '#7d8aa3', RED = '#e2483d', CL = '#4a7fd0';
  function spike(x, y, r) { var a = [], i; for (i = 0; i < 24; i++) { var q = i * Math.PI / 12, d = i % 2 ? r : r * 1.32; a.push((x + d * Math.sin(q)).toFixed(1) + ' ' + (y - d * Math.cos(q)).toFixed(1)); } return '<path d="M' + a.join('L') + 'z" fill="#ff5a3c"/>'; }
  var I = {
    // 怒った赤い玉 → 静かな青い玉（iPad に出る画面と同じ）
    stop: s(spike(24, 24, 16) + l('<path d="M14 17l7 4M34 17l-7 4"/><path d="M18 33q6-6 12 0"/>', '#5a0f05', 3) + '<circle cx="19" cy="25" r="2.300" fill="#5a0f05"/><circle cx="29" cy="25" r="2.300" fill="#5a0f05"/>' + l('<path d="M52 24h14M60 17l7 7-7 7"/>', '#fff', 4) + '<circle cx="94" cy="24" r="17" fill="#7fc0ff"/>' + l('<path d="M83 23q3.500 3.500 7 0M98 23q3.500 3.500 7 0M88 31q6 5 12 0"/>', '#123a66', 3), '116 48'),
    go: s('<path d="M13 7l28 17-28 17z" fill="currentColor"/>'),
    good: s('<path d="M24 42 6 24a10.500 10.500 0 0 1 18-12 10.500 10.500 0 0 1 18 12z" fill="#ff7f9c"/>' + l('<path d="M16 23q3 3 6 0M27 23q3 3 6 0M19 29q5 4.500 10 0"/>', '#7a1733', 2.6)),
    // 眠っている iPad
    end: s('<rect x="5" y="9" width="38" height="31" rx="5" fill="#1b2340" stroke="currentColor" stroke-width="2.500"/><path d="M25 32.500A9 9 0 1 1 20.500 16a7.500 7.500 0 0 0 9.500 10.500 9 9 0 0 1-5 6z" fill="#ffd95e"/>' + l('<path d="M31 15h6l-6 7h6"/>', '#fff', 2.4)),
    play: s('<path d="M14 15h20c7 0 10 7 10 14 0 5-2 7-5 7-4 0-5-5-8-5H17c-3 0-4 5-8 5-3 0-5-2-5-7 0-7 3-14 10-14z" fill="#2fa564"/>' + l('<path d="M15 19v8M11 23h8"/>', '#fff', 3) + '<circle cx="31" cy="21" r="2.300" fill="#fff"/><circle cx="36" cy="25" r="2.300" fill="#fff"/>'),
    off: s('<rect x="6" y="10" width="36" height="28" rx="5" fill="none" stroke="currentColor" stroke-width="3" opacity=".45"/>' + l('<path d="M17 24h14"/>', '', 3).replace('<g', '<g opacity=".45"')),
    calm: s('<circle cx="24" cy="24" r="17" fill="#6db4f8"/>' + l('<path d="M13 23q3.500 3.500 7 0M28 23q3.500 3.500 7 0M18 31q6 5 12 0"/>', '#123a66', 3)),
    all: s('<g fill="currentColor"><circle cx="12" cy="17" r="5.500"/><circle cx="36" cy="17" r="5.500"/><path d="M2 38q0-13 10-13 4 0 6 2-5 4-5 11zM46 38q0-13-10-13-4 0-6 2 5 4 5 11z"/><circle cx="24" cy="18" r="7"/><path d="M13 42q0-14 11-14t11 14z"/></g>'),
    near: s('<rect x="35" y="6" width="6" height="27" rx="2.500" fill="' + PAD + '"/><circle cx="21" cy="19" r="12" fill="' + SK + '"/><path d="M27 8.500A12 12 0 0 0 9.500 22q5-1 6.500-7 7 1 11-6.500z" fill="' + HA + '"/><circle cx="28" cy="19" r="1.900" fill="#222"/>' + l('<path d="M9 41h30M14 36.500 9 41l5 4.500M34 36.500l5 4.500-5 4.500"/>', RED, 3.2)),
    back: s('<path d="M11 45V31M9 33h20v12" fill="none" stroke="#a5794f" stroke-width="3" stroke-linecap="round"/>' + l('<path d="M14 30h15l1 11"/>', CL, 7) + l('<path d="M13 29Q7 15 22 13"/>', RED, 6.500) + '<circle cx="27" cy="13" r="7.500" fill="' + SK + '"/><path d="M33.500 9A7.500 7.500 0 0 0 20 15q4-1 5-4 4 1 8.500-2z" fill="' + HA + '"/>' + l('<path d="M18 20l12 5"/>', SK, 4) + '<rect x="30" y="18" width="4.500" height="12" rx="2" transform="rotate(28 32 24)" fill="' + PAD + '"/>'),
    lie: s('<rect x="2" y="38" width="44" height="5" rx="2.500" fill="#a5794f"/>' + l('<path d="M20 32h11"/>', CL, 9) + l('<path d="M34 33h10"/>', '#46536e', 6) + '<circle cx="11" cy="29" r="7.500" fill="' + SK + '"/><path d="M3.500 29A7.500 7.500 0 0 0 15 35q-4-2-4-6t-3-6.800A7.500 7.500 0 0 0 3.500 29z" fill="' + HA + '"/>' + l('<path d="M21 29l-1-13"/>', SK, 4) + '<rect x="8" y="9" width="18" height="5" rx="2.200" fill="' + PAD + '"/>'),
    time: s('<circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="3.500"/>' + l('<path d="M24 13v11l7 5"/>')),
    x: s(l('<path d="M12 12l24 24M36 12 12 36"/>', '', 4.500)),
    waku: s('<circle cx="24" cy="25" r="7" fill="#ffb52e"/>' + l('<path d="M24 8v4M12 13l3 3M36 13l-3 3M7 25h4M37 25h4"/>', '#ffb52e') + l('<path d="M5 39h38"/>', 'currentColor')),
    v0: s('<path d="M7 18h8l11-9v30L15 30H7z" fill="currentColor"/>' + l('<path d="M33 19l10 10M43 19 33 29"/>', RED, 4)), v1: s('<path d="M7 18h8l11-9v30L15 30H7z" fill="currentColor"/>' + l('<path d="M32 19q4 5 0 10"/>')), v2: s('<path d="M7 18h8l11-9v30L15 30H7z" fill="currentColor"/>' + l('<path d="M32 19q4 5 0 10M37 13q8 11 0 22"/>')),
    kami: s('<path d="M12 4h17l9 9v31H12z" fill="#fff" stroke="#5b6577" stroke-width="2.500" stroke-linejoin="round"/>' + l('<path d="M18 19h14M18 26h14M18 33h8"/>', '#7d8aa3', 2.6)),
    machi: s('<path d="M5 42V23l9-7 9 7v19z" fill="#f39a4a"/><path d="M24 42V9h18v33z" fill="#5b9be8"/><path d="M29 15h3v4h-3zM35 15h3v4h-3zM29 23h3v4h-3zM35 23h3v4h-3zM29 31h3v4h-3zM35 31h3v4h-3zM11 32h6v10h-6z" fill="#fff"/>'),
    na: s('<rect x="4" y="12" width="40" height="25" rx="5" fill="#fff" stroke="#5b6577" stroke-width="2.500"/><circle cx="15" cy="22" r="4" fill="#5b6577"/><path d="M8.500 33q0-6 6.500-6t6.500 6z" fill="#5b6577"/>' + l('<path d="M27 21h11M27 28h8"/>', '#7d8aa3', 2.8)),
    wait: s('<circle class="sp" cx="24" cy="24" r="16" fill="none" stroke="currentColor" stroke-width="7" stroke-dasharray="66 40" stroke-linecap="round"/>'), ok: s(l('<path d="M11 25l9 9 17-19"/>', '', 7)), ng: s(l('<path d="M24 9v18"/>', '', 7) + '<circle cx="24" cy="38" r="4.200" fill="currentColor"/>')
  };
  // 分数の絵。60分の時計を、その分だけぬる（60分より長い時は全部ぬる）
  function pie(m) { var a = Math.min(m, 59.99) / 60 * 2 * Math.PI; return s('<circle cx="24" cy="24" r="19" fill="#fff" stroke="#5b6577" stroke-width="2.500"/><path d="M24 24V7a17 17 0 ' + (a > Math.PI ? 1 : 0) + ' 1 ' + (17 * Math.sin(a)).toFixed(2) + ' ' + (17 - 17 * Math.cos(a)).toFixed(2) + 'z" fill="' + RED + '"/><circle cx="24" cy="24" r="2.400" fill="#5b6577"/>'); }
  var HELP = [['stop', 'しずめる', 'iPadが、赤い玉の静かな画面になります。終わると、続きから遊べます。'], ['go', 'つづける', 'しずめる画面を終わりにして、続きから遊びます。'], ['good', 'おちつけた', '落ち着けた時に押します。仲間がほめて、ハートが少しふえます。1日1回です。しずめる画面を出した後、30分だけ出ます。'], ['5', '5分など', '押すとすぐ始まり、残りの時間が赤い時計で出ます。0になると、区切りのよい所で終わります。'], ['time', '時刻', '「9時10分まで」のように、時刻で決めます。'], ['near', '近い', '顔が近い時に。iPadに、声かけが出ます。親が押したとは出ません。「背中」「寝ころび」も同じです。'], ['end', 'おしまい', '区切りのよい所で終わり、明日の朝まで遊べません。もう一度押すと、取り消せます。'], ['star', '習慣', 'その日にできたら押します。もう一度押すと、取り消せます。'], ['waku', '時間', '毎日、遊べる時間を決めます。'], ['word', '言葉', '終わった時に画面と声で出す言葉と、終わった後のピアノを決めます。'], ['v2', '音', 'iPadのゲームの音の大きさです。'], ['kami', '宿題', '宿題が少ない日・ない日の紙を、見て印刷します。'], ['machi', '街', '習慣を決めたり、家族の街を見たりします。'], ['ok', '印', '回る輪は「送っています」、✓は「届きました」、！は「まだ届いていません」です。']];
  root.RimoE = { I: I, pie: pie, HELP: HELP };
})(typeof window === 'undefined' ? globalThis : window);
if (typeof module !== 'undefined') module.exports = globalThis.RimoE;
