// 計算用の手書きメモ。数の出てくる問題が画面にある間だけ、鉛筆のボタンを出す。採点はしない
// 問題の出し方には手を入れず、画面を見張って問題の文を見つける。戦い・宿題・特訓・3問だけ・ダンジョン・ゲームセンター・レースで同じボタンになる
// 新しい場所を足すときは Q に「問題の文」と「問題の箱」を1行足す。式が絵の中にある画面（短い授業など）は、問題を聞く箱に data-memo="31 − 5" と書くだけでよい（消すと、鉛筆も消える。README「ほかの画面でメモを使う」）
// 記録との受け渡し：Memo.keep = function (メモ または null) {}（書くたびに呼ぶ）、Memo.back(メモ)（読み直した後に戻す）。メモ＝{ k: 問題の文, w, h, l: 線, o: 開いているか }
(function (root) {
  'use strict';
  var Q = [['.cmd:not(:has(.yjk)) .qz', '.cmd'], ['.qd:not(:has(.yjk)) .qz', '.panel'], ['.mi-ask .mi-q', '.mi-pn'], ['.rc-ask .rc-big', '.rc-pn'], ['[data-memo]:not([data-memo=""])', '[data-memo]']], NS = 'http://www.w3.org/2000/svg', MAX = 400;
  var CSS = '.mm{position:fixed;z-index:65;display:none;pointer-events:none}.mm.s{display:block}.mm .mp{position:absolute;inset:0;display:none;pointer-events:auto;touch-action:none;-webkit-user-select:none;user-select:none;background:#fffdf4;background-image:linear-gradient(#dbe7f5 1px,transparent 1px),linear-gradient(90deg,#dbe7f5 1px,transparent 1px);background-size:32px 32px;border:3px solid #2b2440;border-radius:12px;overflow:hidden;cursor:crosshair}'
    + '.mm.op .mp{display:block}.mm.see .mp{background-color:rgba(255,253,244,.25);background-image:none}.mm .mp svg{width:100%;height:100%;display:block}.mm path{fill:none;stroke:#1c2f7a;stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round}.mm path.red{stroke:#d6182b}'
    + '.mm .mmz{position:absolute;right:8px;bottom:8px;display:none;flex-direction:column;gap:8px}.mm.op .mmz{display:flex}.mm:not(.tl):not(.zl) .mmz{bottom:74px}.mm.zl:not(.tl) .mmz{bottom:auto;top:8px}.mm.zl .mmz{flex-direction:row}.mm .mmz button{width:48px;height:48px;border-radius:50%}.mm:not(.tl) .mmz [data-m=h]{order:9}.mm.zf .mmz [data-m=h]{background:#d8f3dc}.mm.ze .mmz [data-m=d]{background:#ffd84d}.mm.nr .mmz button{width:44px;height:44px}'
    + '.mm .mb{position:absolute;right:8px;bottom:8px;display:flex;gap:10px}.mm button{pointer-events:auto;width:54px;height:54px;min-width:0;min-height:0;padding:0;display:grid;place-items:center;background:#fff;color:#2b2440;border:3px solid #2b2440;border-radius:14px;box-shadow:0 3px 0 rgba(0,0,0,.4);touch-action:manipulation}.mm button svg{width:34px;height:34px;display:block}.mm button:disabled{opacity:.35}.mm [data-m=u],.mm [data-m=c],.mm [data-m=e]{display:none}.mm.op [data-m]{display:grid}.mm.op:not(.zf) .mmz [data-m=h]{display:none}.mm [data-m=k] .d2,.mm [data-m=k].k2 .d1{display:none}.mm [data-m=k].k2 .d2{display:inline}.mm.mm .mmz [data-m=y]{order:-2;width:56px;height:62px;margin-right:-4px;border-radius:14px;background:#ff8a1f;color:#fff;grid-auto-flow:row;align-content:center}.mmz [data-m=y] svg{width:28px;height:28px}.mmz [data-m=y] b{font-size:14px;line-height:1.1;color:#fff;white-space:nowrap}.mm.zs .mmz [data-m=y]{width:56px;height:40px;margin:0;border-radius:11px}.mm.zs .mmz [data-m=y] svg{display:none}.mm.mm .mmz [data-m=k]{order:-1;border-radius:14px;background:#fff3c4}.mm.op:not(.er) [data-m=p],.mm.op.er [data-m=e]{background:#ffd84d}.mm.op.er .mp{cursor:cell}.mm .mp circle{fill:rgba(255,140,150,.28);stroke:#c8372d;stroke-width:2}.mm.nr .mb{gap:5px;right:5px}.mm.nr.tl .mb{left:5px}'
    + '.mm.zs.op .mp{top:48px;border-radius:0 0 14px 14px;border-top-width:1px}.mm.zs.op::before{content:"";position:absolute;left:0;right:0;top:0;height:50px;box-sizing:border-box;background:#fffdf4;border:3px solid #2b2440;border-bottom:0;border-radius:14px 14px 0 0;pointer-events:auto}'
    + '.mm.zs.zs.op .mb,.mm.zs.zs.op .mmz{top:5px;bottom:auto;gap:3px}.mm.zs.zs.op .mb{left:5px;right:auto;flex-direction:row-reverse}.mm.zs.zs.op .mmz{right:5px;left:auto;flex-direction:row}.mm.zs.zs.op .mb button{width:40px;height:40px;border-radius:11px}.mm.zs.zs.op .mmz button{width:36px;height:40px;border-radius:11px}.mm.zs.zs.zf.op .mmz [data-m=s]{display:none}.mm.zs.op button svg{width:26px;height:26px}.mm.zs.zs.op .sasc{top:3px;bottom:auto;left:8px;right:8px;font-size:16px}'
    // 縦の小さい画面では、問題の箱の下の空きをつめて、その分を紙にする
    + '@media(max-height:760px) and (orientation:portrait){.mm-on .arena+.cmd:has(.kyp),.mm-on .arena+.cmd:has(.g4.g3){flex:none!important;height:auto!important;min-height:0!important;max-height:calc(100% - 200px)!important}.mm-on .arena+.cmd .g4.g3{flex:0 0 auto}.mm-on .arena+.cmd .g4.g3 button{min-height:64px}}'
    // 縦の小さいスマホの戦い：紙を開いている間は、上の数と、使っていない上のメモのますを休ませる（紙と問題の文にある）。休ませないと「6〜0・決定」が下で切れる（Fable の写真点検 2026-12-30）
    + '@media(max-height:760px) and (orientation:portrait){.mm-on .arena+.cmd .hsn .o,.mm-on .arena+.cmd .hsn hr,.mm-on .arena+.cmd .hsn:not(:has(button.m1.on,button.m1:not(:empty))) .m1{display:none!important}.mm-on .arena+.cmd:has(.kyp){gap:5px}.mm-on .arena+.cmd:has(.kyp) .hd .grow.grow{display:none}.mm-on .arena+.cmd:has(.kyp) .hd{justify-content:flex-end;gap:4px 6px}.mm-on .arena+.cmd:has(.kyp) .qz.qz:not(.lg){font-size:26px;line-height:1.25}.mm-on .arena+.cmd:has(.kyp) .qn.qn:not(.sim){font-size:15px;line-height:1.35}}'
    // 開いている間は、問題の箱を下へ寄せて 書く所を広くする
    + '.mm-on .rc-ov.mid.ask{align-items:flex-end;padding-bottom:calc(8px + var(--b))}.mm-on .rc-ask .rc-lamps,.mm-on .rc-ask .rc-no,.mm-on .rc-ask .rc-say:not(.ok):not(.ng){display:none}.mm-on .ov.qd{align-items:flex-end;padding-bottom:8px}.mm.tl .mb{right:auto;bottom:auto;left:8px;top:8px;flex-direction:row-reverse}'
    // 横向きの iPad：問題と答えを左の帯に集め、右を上から下まで紙にする（本人 2026-12-28「横向きのとき計算スペースが狭い」）。右手で書いても、問題が手で隠れない側
    + '@media(min-height:481px) and (orientation:landscape){.mm-on .arena+.cmd,.mm-on .snb+.cmd{position:fixed;z-index:30;left:0;top:70px;bottom:0;width:39%;height:auto!important;min-height:0!important;max-height:none!important;overflow-y:auto;padding-left:54px;border-radius:0 14px 0 0}.mm-on .ov.qd,.mm-on .rc-ov.mid.ask{justify-content:flex-start;align-items:center}.mm-on .mi-ov:has(.mi-ask){justify-items:start}.mm-on .qd .panel,.mm-on .rc-pn.rc-ask,.mm-on .mi-pn.mi-ask{width:36%;min-width:0;max-width:36%;margin:60px 0 0 46px;max-height:calc(100% - 68px);overflow-y:auto}'
    + '.mm-on .cmd .hd{flex-wrap:wrap!important}.mm-on .cmd .hd .grow{flex-basis:100%}.mm-on .cmd .g4.g3{grid-template-columns:1fr;grid-auto-rows:minmax(56px,88px);align-content:start}.mm-on .cmd .g4.g3 button{min-height:56px;max-height:none}.mm-on.mm-2 .cmd .g4.g3{grid-template-columns:1fr 1fr}.mm-on.mm-f .cmd .hd{flex-wrap:nowrap!important;min-height:0}.mm-on.mm-f .cmd .hd .grow{flex-basis:0;min-width:0;font-size:14px}.mm-on.mm-f .cmd{gap:4px}.mm-on.mm-f .cmd .qz.lg{font-size:19px;line-height:1.35}.mm-on.mm-f .cmd .g4.g3{grid-auto-rows:48px;gap:6px;position:sticky;bottom:0;z-index:1;background:#3a2f55}.mm-on.mm-f .cmd .g4.g3 button{min-height:48px;padding-top:2px;padding-bottom:2px}.mm-on .cmd .qz:not(.lg){font-size:36px}.mm-on .cmd .kyg,.mm-on .cmd .kyg.dot{grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:56px}.mm-on .cmd .qn:not(.sim){position:static;height:auto;font-size:19px}.mm-on .cmd:has(.qn:not(.sim)) .hd .grow{visibility:visible}}'
    // 横向きのスマホ：上は狭いので、問題の箱を右の半分へ寄せて 左に書く
    // 閉じている時のボタンは「✏ メモ」。数字のボタンで答える問題では、答えの枠（.kyd）のすぐ横に場所（.mmk）を空けて、そこへ重ねる（本人 2026-12-30「メモ欄がないのはなんで？」。前は左上のすみで、字も無かった）
    + '.mm [data-m=p] b{display:none}.mm:not(.op) [data-m=p]{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;overflow:visible}.mm:not(.op) [data-m=p] b{display:block;font-size:13px;line-height:1.1;font-weight:800;white-space:nowrap}.mm:not(.op) [data-m=p] svg{width:27px;height:27px;flex:none}'
    + '.mmk{order:7;flex:none;width:54px;height:46px}.mm-on .mmk{display:none}.mm.mbar:not(.op) .mb{left:0;top:0;right:0;bottom:0;display:block}.mm.mbar:not(.op) [data-m=p]{width:100%;height:100%}.mm.mbar:not(.op) [data-m=p] svg{width:24px;height:24px}'
    + '@media(min-width:600px) and (min-height:501px){.mmk{width:112px;height:50px}.mm.mbar:not(.op) [data-m=p]{flex-direction:row;gap:6px}.mm.mbar:not(.op) [data-m=p] b{font-size:19px}.mm.mbar:not(.op) [data-m=p] svg{width:30px;height:30px}}'
    + '.kyd .mmk.mmk{width:112px;height:48px;margin-left:8px}.kyd:has(.hsn) .mmk.mmk{width:60px;height:62px}.mm.mbar.mkt:not(.op) [data-m=p]{flex-direction:row;gap:5px;background:#ffd84d}.mm.mbar.mkt:not(.op) [data-m=p] b{font-size:19px}.mm.mbar.mkt.mks:not(.op) [data-m=p]{flex-direction:column;gap:0}.mm.mbar.mkt.mks:not(.op) [data-m=p] b{font-size:15px}@media(max-height:500px){.kyd .mmk.mmk{width:92px;height:36px}.kyd:has(.hsn) .mmk.mmk{width:52px;height:50px}.mm.mbar.mkt:not(.op) [data-m=p] b{font-size:16px}}'
    + '.qz .mmk.mmk{float:right;width:112px;height:48px;margin-left:10px}.qz .mmk.mmk.mmn{position:absolute;right:0;top:50%;margin:-24px 0 0}html:not(.mm-on) .cmd .qz:has(.mmk){position:relative;display:flow-root;min-height:50px}@media(min-width:600px) and (min-height:501px){.qz .mmk.mmk.mky:not(.mmn){margin-left:64px}}@media(max-width:599px){.qz .mmk.mmk{width:54px;height:48px}}@media(max-height:500px){.qz .mmk.mmk{width:92px;height:36px}.qz .mmk.mmk.mmn{margin-top:-18px}html:not(.mm-on) .cmd .qz:has(.mmk){min-height:38px}}'
    + '.g4.g3.ko2,.rc .rc-ans.ko2,.mi .mi-ans.ko2{grid-template-columns:1fr 1fr!important}.g4.g3.ko1,.rc .rc-ans.ko1,.mi .mi-ans.ko1{grid-template-columns:1fr!important}'
    + '@media(max-height:480px) and (orientation:landscape){.mm-on .ov.qd,.mm-on .rc-ov.mid.ask{justify-content:flex-end}.mm-on .mi-ov:has(.mi-ask){justify-items:end}.mm-on .qd .panel,.mm-on .rc-pn.rc-ask,.mm-on .mi-pn.mi-ask{width:54%;min-width:0;max-width:54%}}'
    // スマホの小さい箱（レースの前・ゲームセンターの前）で紙を開いている間：見出しの字と「あと何枚」を休ませ（紙をとじれば 出る）、ボタン・問題・数字を切らさない（公開係の写真点検 2026-12-30）。上のメモのますは、選んでいるか 数が入っている間は出したまま。紙を閉じている時も、縦のかけ算の絵（.kzin）がある箱だけは「あと何枚」の字を休ませる（決定が下で切れるため）
    // 「小さく 分けた問題」だけは、紙を開いていても出す（元の計算と数字が変わったわけ）。1行を使い、ボタンの上に置く
    + '@media(max-width:560px) and (orientation:portrait),(max-height:480px) and (orientation:landscape){.mm-on .qd .cmd.cmd.cmd.cmd .hd.hd>.grow.grow.grow:has(.buh){display:block;flex:1 0 100%;order:-3;height:auto;visibility:visible;overflow:visible;font-size:14px;line-height:1.3;padding:0}}'
    + '@media(max-height:480px) and (orientation:landscape){.mm-on .qd .lk.mdlr span,.mm-on .qd .cmd.cmd .hd>.grow.grow{display:none}.mm-on .qd .cmd.cmd.cmd .hd.hd{flex-wrap:wrap!important;justify-content:flex-end;gap:4px 6px;min-height:0}.mm-on .qd .cmd.cmd.cmd .hd>.qn.qn.qn.qn:not(.sim){flex:1 0 100%;width:100%;min-height:0;font-size:14px;line-height:1.3;order:-2;padding:0;justify-content:flex-start}.mm-on .qd .cmd .hd .kzbt.kzbt{padding:2px 8px;font-size:15px;gap:4px;margin-right:auto}.mm-on .qd .cmd .hd .kzbt img{width:22px;height:22px}.mm-on .qd .cmd .hd button.zbk{padding:2px 9px;font-size:15px}.mm-on .qd .cmd .hd.hd button{min-height:40px}.mm-on .qd .cmd .qz.qz.lg{font-size:16px;line-height:1.35}.mm-on .qd .cmd .qz.qz:not(.lg){font-size:24px;line-height:1.25}}'
    // 戦いも、紙が上の細い帯にならないように、問題を右の半分へ
    + '@media(max-height:480px) and (orientation:landscape){.mm-on .arena+.cmd.cmd{position:fixed;z-index:30;left:auto;right:0;top:64px;bottom:0;width:50%;height:auto!important;min-height:0!important;max-height:none!important;overflow-y:auto;padding:6px 8px;gap:5px;box-sizing:border-box;border-radius:14px 0 0 0}.mm-on .arena+.cmd.cmd .hd.hd{flex-wrap:wrap!important;justify-content:flex-end;gap:4px 6px;min-height:0}.mm-on .arena+.cmd.cmd .hd>.grow.grow{display:none}.mm-on .arena+.cmd.cmd.cmd .hd>.qn.qn.qn.qn:not(.sim){flex:1 0 100%;min-height:0;font-size:15px;line-height:1.3;order:-2}.mm-on .arena+.cmd .hd.hd button{min-height:40px;padding-top:2px;padding-bottom:2px}.mm-on .arena+.cmd .qz.qz:not(.lg){font-size:24px;line-height:1.25}.mm-on .arena+.cmd .qz.qz.lg{font-size:16px;line-height:1.35}.mm-on .arena+.cmd .g4.g3{grid-auto-rows:minmax(48px,72px)}.mm-on .arena+.cmd .kyg.kyg:not(.dot){grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:42px;gap:5px}.mm-on .arena+.cmd .kyg.kyg.dot{grid-template-columns:repeat(7,minmax(0,1fr));grid-auto-rows:42px;gap:4px}.mm-on .arena+.cmd .kyg.kyg button{line-height:1}.mm-on .arena+.cmd .kyg .er,.mm-on .arena+.cmd .kyg [data-y="決定"]{order:0;font-size:15px;white-space:nowrap}.mm-on .arena+.cmd .kyp:has(.hsn){flex-direction:column;gap:5px}.mm-on .arena+.cmd .kyp:has(.hsn) .kyg{width:100%;flex:none}}'
    // 小さい紙の道具の列には、「たすけ」と「だん」まで並ばない（字も切れる）。その2つだけ、列の下の右すみへ（大きくした・下へ送った間は、ますに当たるので休む）
    + '.mm.zs.zs.op .mmz [data-m=y],.mm.zs.zs.op .mmz [data-m=k]{position:absolute;right:0;top:50px}.mm.zs.zs.op .mmz [data-m=y]{width:58px}.mm.zs.zs.op .mmz [data-m=k]{top:92px}.mm.zs.zf.op .mmz [data-m=y],.mm.zs.zf.op .mmz [data-m=k]{display:none!important}'
    + '@media(max-width:620px) and (orientation:landscape){.mm.zs.zs.op .mb [data-m]{width:34px}.mm.zs.zs.op .mmz [data-m]:not([data-m=y]){width:32px}}'   // 紙の幅が293pxより せまい時も、道具が重ならない
    + '@media(max-height:480px) and (max-width:760px) and (orientation:landscape){.mm-on .qd .cmd .hd button.zbk:has(svg){font-size:0;padding:2px 10px}.mm-on .arena+.cmd.cmd .hd.hd{gap:4px}.mm-on .arena+.cmd .hd.hd button{padding:2px 5px;font-size:14px;gap:3px}.mm-on .arena+.cmd .hd .kzbt img{width:20px;height:20px}}'
    + '@media(max-height:700px) and (orientation:portrait){.mm-on .qd .lk.mdlr,.mm-on .qd .cmd .kzin,.mm-on .qd .cmd .kzmi,.mm-on .qd .cmd .hsn .o,.mm-on .qd .cmd .hsn hr,.mm-on .qd .cmd .hsn:not(:has(button.m1.on,button.m1:not(:empty))) .m1{display:none!important}.mm-on .qd .cmd.cmd:has(.kzin) .hd .kzbt{display:inline-flex}.mm-on .qd .cmd{gap:4px}.mm-on .qd .cmd .qz.qz.lg{font-size:17px;line-height:1.4}.mm-on .qd .cmd .qz.qz:not(.lg){font-size:26px;line-height:1.25}.mm-on .qd .cmd .qn.qn:not(.sim){font-size:15px;line-height:1.35}html:not(.mm-on) .qd:has(.kzin) .lk.mdlr span{display:none}html:not(.mm-on) .qd .cmd:has(.kzin){gap:5px}}';
  var IC = { p: '<path d="M6 34l3-10L27 6l7 7-18 18z" fill="#ffb52e" stroke="#2b2440" stroke-width="2.4" stroke-linejoin="round"/><path d="M23 10l7 7" stroke="#2b2440" stroke-width="2.4"/><path d="M6 34l1.6-5 3.6 3.4z" fill="#2b2440"/>', u: '<path d="M14 8L6 16l8 8M7 16h16a9 9 0 0 1 0 18h-7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>', c: '<path d="M7 11h26M16 11V6h8v5M10 11l2 23h16l2-23M17 17v11M23 17v11" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' };
  IC.e = '<path d="M5 26L20 9a3 3 0 0 1 4.4-.2l9 8.4a3 3 0 0 1 .2 4.2L22 34H12z" fill="#fff" stroke="#2b2440" stroke-width="2.6" stroke-linejoin="round"/><path d="M20 9a3 3 0 0 1 4.4-.2l9 8.4a3 3 0 0 1 .2 4.2l-6.8 7.4L13 16.8z" style="fill:#ff8f9c" stroke="#2b2440" stroke-width="2.6" stroke-linejoin="round"/><path d="M4 35.5h32" stroke="#2b2440" stroke-width="2.6" stroke-linecap="round"/>';
  var LENS = '<circle cx="17" cy="17" r="12" fill="#fff" stroke="currentColor" stroke-width="3.4"/><path d="M26 26l9 9" style="stroke:currentColor;stroke-width:5"/>';
  IC.b = LENS + '<path d="M11 17h12M17 11v12" style="stroke:currentColor"/>'; IC.s = LENS + '<path d="M11 17h12" style="stroke:currentColor"/>'; IC.d = '<path d="M20 5v25M9 20l11 11 11-11" style="stroke:currentColor;stroke-width:5"/>'; IC.h = '<path d="M8 6h24M20 35V13M10 22l10-10 10 10" style="stroke:currentColor;stroke-width:4.4"/>';
  IC.y = '<path d="M31 34L14 12" style="stroke:currentColor;stroke-width:5"/><path d="M8 4l13 5-10 9z" style="fill:currentColor;stroke:currentColor;stroke-width:2;stroke-linejoin:round"/>';   // 矢印で1手ずつ助ける（yajirushi.js）
  IC.k = '<path class="d1" d="M9 8h22M9 14h22M9 20h22M9 26h22" style="stroke:currentColor;stroke-width:3"/><path class="d2" d="M9 13h22M9 22h22" style="stroke:currentColor;stroke-width:3"/><path d="M7 33.500h26" style="stroke:#d98a00;stroke-width:5"/>';   // 途中の段：4本＝1つずつ、2本＝学校の形。下の太い線＝答え
  var ZMIN = 0.5, ZMAX = 3, G = null, dead = {}, tw = 0;   // G＝2本指で動かしている間の始まり、dead＝その後、はなすまで線にしない指、tw＝動く途中の番号
  var ER = 15;                                  // 消しゴムの大きさ（中心からの長さ）
  var rub = false, H = [];                      // rub＝消しゴムを持っている、H＝「1つ戻す」で戻る、前の紙（線の並び）
  var el, pad, svg, ink, now = null, box = null, M = null, held = null, cur = {}, pen = 0, tm = 0, dt = 0, gone = '', wait = false, ro = null;
  function btn(k, t) { return '<button data-m="' + k + '" aria-label="' + t + '"><svg viewBox="0 0 40 40" aria-hidden="true">' + IC[k] + '</svg>' + (k === 'p' ? '<b>メモ</b>' : k === 'y' ? '<b>たすけ</b>' : '') + '</button>'; }
  function build() {
    css(); el = document.createElement('div'); el.className = 'mm noruby novb';
    el.innerHTML = '<div class="mp"><svg preserveAspectRatio="xMinYMin meet"><g></g></svg></div><div class="mb">' + btn('u', '1つ戻す') + btn('c', '全部消す') + btn('e', '消しゴム') + btn('p', '書いて計算する') + '</div><div class="mmz">' + btn('y', 'やじるしで たすけてもらう') + btn('k', '途中の だんの 数を かえる') + btn('h', 'はじめの所へもどす') + btn('b', '大きくする') + btn('s', '小さくする') + btn('d', '下へ') + '</div>'; document.body.appendChild(el); pad = el.querySelector('.mp'); svg = pad.firstChild; ink = svg.firstChild;
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-m]'); if (!b || !M) return; if (root.Sound) { Sound.unlock(); Sound.play('tap'); } var k = b.dataset.m; if (k === 'y') { var yn = root.Yajirushi && Yajirushi.now; return void (yn && yn.f()); } if (k === 'k') return void (root.Sasoi && Sasoi.kae()); if (k === 'b' || k === 's' || k === 'd' || k === 'h') return go(k); if (k === 'u' || k === 'c') lift(); if (k === 'p' && M.o && rub) tool(false); else if (k === 'p') { M.o = !M.o; if (M.o) delete M.v; tool(false); open(); if (root.Sasoi) Sasoi.tap(M.o); } else if (k === 'e') tool(!rub); else if (k === 'u') { if (H.length) { var o = H.pop(); M.l = o.l; M.w = o.w; M.h = o.h; M.zs = o.zs; M.n = o.n; place(); } else M.l.pop(); draw(); } else { past(); M.l = []; tw++; delete M.v; place(); draw(); } save(); });
    ['touchstart', 'touchmove', 'gesturestart'].forEach(function (k) { pad.addEventListener(k, function (e) { e.preventDefault(); }, { passive: false }); });   // 書いている間に、画面が動いたり 大きくなったりしない
    // 指の1本ごとに線を持つ（cur[指の番号]）。手のひらや ほかの指が先に触れていても、書いている指の線はいつでも引ける。
    // 前は1本だけを見ていたので、その1本の「はなした」が届かないと、ずっと書けなくなった（本人の指摘 2026-12-27）
    pad.addEventListener('pointerdown', function (e) {
      e.preventDefault(); if (root.MemoYubi) MemoYubi.down(); if (e.pointerType === 'pen') { if (!pen) lift(); pen = Date.now(); } else if (e.pointerType === 'touch' && penOn()) return;   // ペンで書いている間は、画面についた手を無視する
      if (e.isPrimary) { stop(null, e.pointerType); G = null; dead = {}; } if (G) { dead[e.pointerId] = 1; return; } tw++;   // 1本目の指が来た＝前の指は、もう全部はなれている。「はなした」が届かなかった線を しまう
      stop(e.pointerId); if (!rub && M.l.length >= MAX) return; try { pad.setPointerCapture(e.pointerId); } catch (x) {} var p = at(e), c = cur[e.pointerId] = { l: [p], p: rub ? ring(p) : line([p]), t: Date.now(), k: e.pointerType, m: M, e: rub, n: 0, at: [e.clientX, e.clientY], from: [e.clientX, e.clientY] }; Object.keys(cur).forEach(function (k) { if (cur[k] !== c && c.k === 'touch' && cur[k].k === 'touch') { c.mate = cur[k]; cur[k].mate = c; } }); if (e.pointerType === 'touch' && Object.keys(cur).length > 1 && Math.max(e.width, e.height) > 90) { c.wide = 1; palm(c); }   // ほかの指が触れている時の、広い当たり
    });
    pad.addEventListener('pointermove', function (e) {
      if (G) return pinch(e); var u = cur[e.pointerId]; if (!u) return; e.preventDefault(); u.at = [e.clientX, e.clientY]; if (two(u)) return; if (u.k === 'pen') pen = Date.now(); var c = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (c.length ? c : [e]).forEach(function (v) { var p = at(v), z = u.l[u.l.length - 1]; if (Math.hypot(p[0] - z[0], p[1] - z[1]) > 2 / eye().z) u.l.push(p); }); if (u.e) { move(u); if (!u.palm && span(u) > 6) wipe(u); } else u.p.setAttribute('d', path(u.l));
      if (span(u) > 12 && !(u.mate && far(u.mate) > 5) && root.MemoYubi) MemoYubi.fade(true); if (span(u) <= 16) return; if (u.palm && !u.wide) { u.palm = 0; u.p.style.display = ''; } if (!u.palm) Object.keys(cur).forEach(function (k) { if (cur[k] !== u && span(cur[k]) < 12) palm(cur[k]); });   // 1本が動いている間、じっとしている物は手のひら。動き出したら、書いている指にもどす
    });
    // 「はなした」は、紙の外や システムの操作で届かないことがあるので、画面全体と いくつもの合図で聞く
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { root.addEventListener(k, function (e) { stop(e.pointerId, null, k !== 'pointerup'); }, true); });
    ['touchend', 'touchcancel'].forEach(function (k) { root.addEventListener(k, function (e) { if (!e.touches.length) setTimeout(function () { stop(null, 'touch'); }, 0); }, true); });
    root.addEventListener('blur', function () { G = null; stop(); });
  }
  function penOn() { return pen && Date.now() - pen < 5000; }   // ペンを使った後5秒は、指を手のひらと見る。その後は指でも書ける
  function span(c) { var a = [0, 1].map(function (i) { var v = c.l.map(function (p) { return p[i]; }); return Math.max.apply(null, v) - Math.min.apply(null, v); }); return Math.max(a[0], a[1]) * eye().z; }   // 画面の上での長さ
  function palm(c) { c.palm = 1; c.p.style.display = 'none'; }
  function lift() { Object.keys(cur).forEach(function (k) { cur[k].p.remove(); }); cur = {}; }
  // 線を書き終える。id が無ければ、触れている物を全部（kind＝指かペンか だけ）。手のひら、長く置いただけの点、途中で切れた点は残さない
  function stop(id, kind, cut) {
    if (id != null) { delete dead[id]; if (G && G.id.indexOf(id) >= 0) { var ot = G.id[G.id[0] === id ? 1 : 0], v0 = G.v; G = null; dead[ot] = 1; save(); if (root.MemoYubi) MemoYubi.moved(v0, eye()); } }
    var n = 0; (id == null ? Object.keys(cur) : [id]).forEach(function (k) {
      var c = cur[k]; if (!c || kind && c.k !== kind) return; delete cur[k]; if (c.k === 'pen') pen = Date.now();
      if (c.palm || c.m !== M || span(c) < 5 && (cut || Date.now() - c.t > 500)) c.p.remove(); else if (c.mate && far(c) > 10 && far(c.mate) > 10 && root.MemoYubi && MemoYubi.on) { c.p.remove(); MemoYubi.miss(); }   // 2本指の練習中に、2本を ばらばらに置いた時の線は残さない
      else if (c.e) { c.p.remove(); wipe(c); n++; } else { past(); M.l.push(c.l); n++; }
    }); if (n) { state(); near(); save(); dots(); if (root.MemoYubi) MemoYubi.wrote(); }
  }
  // 手や指が当たっただけの点を片づける（本人の写真 2026-12-28、点が6つ）。手が2.5秒止まった時に、40px 以内に線も点も無い点だけを消す。小数点・÷ の点・数えるために並べた点は残る。片づけた点は「1つ戻す」でも出てこない
  function dots() {
    clearTimeout(dt); dt = setTimeout(function () {
      if (!M || Object.keys(cur).length) return; var d = 40 / eye().z, x = M.l.filter(function (c) { return c.length === 1 && !M.l.some(function (l) { return l !== c && l.some(function (q, i) { return off(c[0], q, l[i + 1] || q) < d; }); }); }); if (!x.length) return;
      var rest = function (l) { return l.filter(function (c) { return x.indexOf(c) < 0; }); }, same = function (a, b) { return a.length === b.length && a.every(function (l, i) { return l === b[i]; }); }; M.l = rest(M.l); H.forEach(function (h) { h.l = rest(h.l); }); H = H.filter(function (h, i) { return !same(h.l, i + 1 < H.length ? H[i + 1].l : M.l); }); draw(); near(); save();
    }, 2500);
  }
  function tool(v) { rub = v; el.classList.toggle('er', v); }
  function past() { H.push({ l: M.l.slice(), w: M.w, h: M.h, zs: M.zs, n: M.n }); if (H.length > 60) H.shift(); }
  function ring(p) { var c = document.createElementNS(NS, 'circle'); c.setAttribute('r', ER / eye().z); c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); ink.appendChild(c); return c; }
  function move(c) { var p = c.l[c.l.length - 1]; c.p.setAttribute('cx', p[0]); c.p.setAttribute('cy', p[1]); }
  // 消しゴム：なぞった所に かかった線だけを切り取る。線の残りは、2本に分かれて残る。1回なぞった分が「1つ戻す」の1回分
  function wipe(c) {
    var ER1 = ER / eye().z, a = c.l.slice(Math.max(0, c.n - 1)), hit = false, out = []; c.n = c.l.length;
    function on(p) { for (var i = 0; i < a.length; i++) if (off(p, a[i], a[i + 1] || a[i]) < ER1) return true; return false; }
    M.l.forEach(function (l) {
      var x = l.map(function (p) { return p[0]; }), y = l.map(function (p) { return p[1]; }), near = a.some(function (p, i) { var q = a[i + 1] || p; return Math.min(p[0], q[0]) - ER1 < Math.max.apply(null, x) && Math.max(p[0], q[0]) + ER1 > Math.min.apply(null, x) && Math.min(p[1], q[1]) - ER1 < Math.max.apply(null, y) && Math.max(p[1], q[1]) + ER1 > Math.min.apply(null, y); }) || l.length === 1;
      if (!near) return out.push(l); var d = fine(l), part = [], cut = false, got = []; d.forEach(function (p) { if (on(p)) { cut = true; if (part.length > 1) got.push(part); part = []; } else part.push(p); }); if (!cut) return out.push(l); if (part.length > 1) got.push(part); hit = true; out = out.concat(got);
    });
    if (!hit) return; if (!c.h) { c.h = 1; past(); } M.l = out; draw(); save();
  }
  function off(p, a, b) { var x = b[0] - a[0], y = b[1] - a[1], n = x * x + y * y, k = n ? Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / n)) : 0; return Math.hypot(p[0] - a[0] - x * k, p[1] - a[1] - y * k); }
  function fine(l) { var o = [l[0]]; for (var i = 1; i < l.length; i++) { var a = l[i - 1], b = l[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (var k = 1; k <= n; k++) o.push([Math.round((a[0] + (b[0] - a[0]) * k / n) * 10) / 10, Math.round((a[1] + (b[1] - a[1]) * k / n) * 10) / 10]); } return o; }
  // ---- 広げる・縮める・下へ（本人 2026-12-28） ----
  // M.v＝{ x, y: 見えている左上, z: 大きさ }。無ければ、はじめの見え方。紙は下へ続き、書いた所の下に いつも1画面分の白い所が残る
  // はじめの見え方は、紙の左右の真ん中。書いた後に端末を回して 紙の形が変わっても、筆算が左へ寄らない（本人 2026-12-30「真ん中って言いましたよね」）
  // 見えている幅が紙より広い間は、下へ送っても・小さくしても・後から回しても、いつも真ん中（Astra3 2026-12-30）
  function mid(z) { if (!M || !M.w || !M.h) return 0; var r = svg.getBoundingClientRect(); return r.width ? (M.w - r.width * Math.max(M.w / r.width, M.h / (r.height || 1)) / z) / 2 : 0; }   // 紙の余り（左右の片側）。負なら、見えている幅の方が広い
  function eye() { var v = M && M.v, m = mid(v ? v.z : 1); return { x: m < 0 ? m : v ? Math.max(0, Math.min(2 * m, v.x)) : 0, y: v ? v.y : 0, z: v ? v.z : 1 }; }
  function ppx() { var r = svg.getBoundingClientRect(), v = eye(); return { r: r, k: Math.max(M.w / v.z / (r.width || 1), M.h / v.z / (r.height || 1)) }; }   // k＝画面の1px が、紙のいくつ分か
  function spot(X, Y) { var o = ppx(), v = eye(); return [v.x + (X - o.r.left) * o.k, v.y + (Y - o.r.top) * o.k]; }
  function at(e) { return spot(e.clientX, e.clientY).map(function (n) { return Math.round(n * 10) / 10; }); }
  function foot() { var y = 0; M.l.forEach(function (l) { l.forEach(function (p) { if (p[1] > y) y = p[1]; }); }); return y; }
  function see(x, y, z) {
    z = Math.max(ZMIN, Math.min(ZMAX, z)); if (Math.abs(z - 1) < 0.04) z = 1; var o = ppx(), h = o.r.height * o.k * eye().z / z, w = o.r.width * o.k * eye().z / z, low = Math.max(M.h * 2, foot() + h) - h;
    x = M.w < w ? (M.w - w) / 2 : Math.max(0, Math.min(M.w - w, x)); y = Math.max(0, Math.min(Math.max(0, low), y)); if (x < 1 && y < 1 && z === 1) delete M.v; else M.v = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, z: Math.round(z * 1000) / 1000 }; view();
  }
  function go(k) {
    if (!M || !M.w) return; stop(); G = null; var v = eye(), o = ppx(), w = o.r.width * o.k, h = o.r.height * o.k, z = k === 'b' ? v.z * 1.4 : k === 's' ? v.z / 1.4 : k === 'h' ? 1 : v.z; z = Math.max(ZMIN, Math.min(ZMAX, z)); if (Math.abs(z - 1) < 0.1) z = 1;
    var r = v.z / z, to = k === 'h' ? [0, 0] : k === 'd' ? [v.x, v.y + h * 0.6] : [v.x + w * (1 - r) / 2, v.y + h * (1 - r) / 2], me = ++tw, t0 = 0; if (k === 's' && z <= 1 && v.x < 1) to[0] = 0;
    (function run(t) { if (me !== tw || !M) return; t0 = t0 || t; var p = Math.min(1, Math.max(0, (t - t0) / 180)); see(v.x + (to[0] - v.x) * p, v.y + (to[1] - v.y) * p, v.z + (z - v.z) * p); if (p < 1) return requestAnimationFrame(run); save(); if (k !== 'h' && root.MemoYubi) MemoYubi.moved(v, eye()); })(performance.now());
  }
  // 2本指：ほぼ同時に置いた細い2本が、どちらも動いた時だけ。手のひら（先に置いてある・広い・じっとしている）では動かない
  function far(c) { return Math.hypot(c.at[0] - c.from[0], c.at[1] - c.from[1]); }
  function two(u) {
    if (u.k !== 'touch' || u.wide || u.palm) return false; var ids = Object.keys(cur).filter(function (k) { return cur[k].k === 'touch' && !cur[k].wide && !cur[k].palm; }); if (ids.length !== 2) return false; var a = cur[ids[0]], b = cur[ids[1]];
    if (Math.abs(a.t - b.t) > 350 || Math.max(far(a), far(b)) < 10 || Math.min(far(a), far(b)) < 5) return false;
    var A = a.at, B = b.at; G = { id: ids.map(Number), p: {}, v: eye(), z: false }; G.p[ids[0]] = A; G.p[ids[1]] = B; G.d = Math.max(20, Math.hypot(A[0] - B[0], A[1] - B[1])); G.c = spot((A[0] + B[0]) / 2, (A[1] + B[1]) / 2); lift(); return true;
  }
  function pinch(e) {
    if (!G.p[e.pointerId]) return; e.preventDefault(); G.p[e.pointerId] = [e.clientX, e.clientY]; var a = G.p[G.id[0]], b = G.p[G.id[1]], l = Math.hypot(a[0] - b[0], a[1] - b[1]), q = l / G.d; if (Math.abs(q - 1) > 0.12 && Math.abs(l - G.d) > 30) G.z = true;   // 少しのちがいは、動かすだけ
    var z = Math.max(ZMIN, Math.min(ZMAX, G.z ? G.v.z * q : G.v.z)), o = ppx(), k = o.k * eye().z / z; see(G.c[0] - ((a[0] + b[0]) / 2 - o.r.left) * k, G.c[1] - ((a[1] + b[1]) / 2 - o.r.top) * k, z);
  }
  function path(l) { if (l.length < 3) return 'M' + l.map(function (p) { return p.join(' '); }).join('L') + (l.length === 1 ? 'l.1 0' : ''); var d = 'M' + l[0].join(' '); for (var i = 1; i < l.length - 1; i++) d += 'Q' + l[i].join(' ') + ' ' + (l[i][0] + l[i + 1][0]) / 2 + ' ' + (l[i][1] + l[i + 1][1]) / 2; return d + 'L' + l[l.length - 1].join(' '); }
  function line(l) { var p = document.createElementNS(NS, 'path'); p.setAttribute('d', path(l)); if (root.Sasoi && Sasoi.red && Sasoi.red(l[0])) p.setAttribute('class', 'red'); ink.appendChild(p); return p; }
  function state() { el.querySelector('[data-m=c]').disabled = !M.l.length; el.querySelector('[data-m=u]').disabled = !M.l.length && !H.length; }
  function draw() { ink.innerHTML = ''; M.l.forEach(line); Object.keys(cur).forEach(function (k) { if (cur[k].m === M) ink.appendChild(cur[k].p); }); state(); }
  // zs＝小さいスマホ：道具を小さく1列にして、紙はその下から始める（大きくしても動かしても、字と ますが 道具の下に入らない）
  // n＝ますの置き方の版。2＝左右の真ん中。前の版で書いた字が残っている紙（n が無い）には、ますを出さない（字と ますが ずれるため）。全部消せば 出る。ますの置き方を変えたら、memo_sasoi.js の size と いっしょに上げる
  // zs にするかは、ここだけで決めて M.zs に持つ（ますを置く memo_sasoi.js の grid は、それを読むだけ）。字がある間は、書き始めた時の zs を外さない：外すと道具が紙の中へもどり、ますに重なる
  function size() {
    var e = el.getBoundingClientRect(), z = M.o && e.height < 312 && e.width < 420, wr = M.l.length && M.w; el.classList.toggle('zs', !!(z || M.o && wr && M.zs));
    if (!wr) { M.n = 2; var r = svg.getBoundingClientRect(); if (r.width) { M.w = Math.round(r.width); M.h = Math.round(r.height); M.zs = z ? 1 : 0; } } view();
  }   // 書き始めの大きさを覚えておき、画面の向きが変わっても 全体が見えるようにする
  // 紙の目もり（viewBox）は、必ず M.w・M.h とそろえる。前は「全部消す」で M.w だけが変わり、指から2〜3cm以上はなれた所に線が出た（本人の指摘 2026-12-28、点検 test/zure.js）
  function view() {
    var v = eye(), w = M.w || 1, h = M.h || 1; svg.setAttribute('viewBox', [v.x, v.y, w / v.z, h / v.z].join(' ')); var o = ppx(), s = 1 / o.k; if (!o.r.width) return; pad.style.backgroundSize = 32 * s + 'px ' + 32 * s + 'px'; pad.style.backgroundPosition = -v.x * s + 'px ' + -v.y * s + 'px';   // ます目も、いっしょに動く
    el.classList.toggle('zf', !!M.v); el.classList.toggle('zl', o.r.height < 300 || M.l.length > 0 && M.h < 300);   // 字がある間は、書き始めた時の道具のならびのまま
    near(); if (root.Sasoi && Sasoi.ue) Sasoi.ue(v);
  }
  function near() { var v = eye(), o = ppx(); el.classList.toggle('ze', M.l.length > 0 && foot() > v.y + o.r.height * o.k * 0.8); }   // 下の方まで書いたら、「下へ」を光らせる
  function taka() { if (root.Kakudai && Kakudai.room) requestAnimationFrame(Kakudai.room); }   // 箱の高さの見直し（kakudai.js）
  function open() { el.classList.toggle('op', M.o); document.documentElement.classList.toggle('mm-on', M.o); if (!M.o) stop(); place(); if (!M.o) taka(); }   // 回した後に閉じた時も、答えの札が下で切れないように箱の高さを見直す
  // いまの問題のメモに、字らしい物があるか（点・短い線・まっすぐな1本線だけなら false）。正しさは見ない
  function wrote() {
    if (!now || !M) return false; var z = eye().z, n = 0, bent = false;
    M.l.forEach(function (l) { if (span({ l: l }) < 12) return; n++; for (var i = 1, s = 0; i < l.length; i++) s += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); var e = l[l.length - 1]; if (s * z > 30 && s > 1.25 * Math.hypot(e[0] - l[0][0], e[1] - l[0][1])) bent = true; }); return n > 1 || bent;
  }
  // 途中で「もどる」を押しても、同じ問題がまた出たら、書いた物を戻す（本人 2026-12-28）。今日の最後の1問だけ、tochu.js に残す。解けた問題は残さない
  function back(q) { var v = root.Tochu && Tochu.get('memo'); return v && v.q === q && v.l && v.l.length ? { k: q, w: v.w, h: v.h, zs: v.zs, n: v.n, l: v.l, o: true } : null; }
  function save() { clearTimeout(tm); var v = M && (M.l.length || M.o) ? M : null; if (root.Tochu && M && M.k !== gone) { if (M.l.length) Tochu.put('memo', { q: M.k, l: M.l, w: M.w, h: M.h, zs: M.zs, n: M.n }); else { var o = Tochu.get('memo'); if (o && o.q === M.k) Tochu.del('memo'); } } tm = setTimeout(function () { if (API.keep) API.keep(v && JSON.parse(JSON.stringify(v))); }, 250); }
  function css() { if (document.getElementById('mmcss')) return; var c = document.createElement('style'); c.id = 'mmcss'; c.textContent = CSS; document.head.appendChild(c); }
  // 答えの字が 選ぶボタンからはみ出す時は、列をへらし、それでも入らなければ字を小さくする（本人の写真 2026-12-28、497×7 で4けたの答えが となりに重なった）。戦い・ゲームセンター・レースの全部で、メモを閉じている時も見る
  function kotae() {
    [].forEach.call(document.querySelectorAll('.g4.g3,.rc-ans,.mi-ans'), function (g) {
      var key = function () { return [g.clientWidth, innerWidth, innerHeight, document.documentElement.className, g.textContent].join('|'); }; if (!g.clientWidth || g._k === key()) return; css();
      var b = [].slice.call(g.children), over = function () { return b.some(function (x) { var r = document.createRange(); r.selectNodeContents(x); var a = r.getBoundingClientRect(), q = x.getBoundingClientRect(); return a.width > q.width - 8 || a.height > q.height - 2; }); }, tall = function () { var e = g.closest('.cmd,.panel,.mi-pn,.rc-pn'); return e && e.scrollHeight - e.clientHeight > 1; }, was = tall(), cols = function () { return getComputedStyle(g).gridTemplateColumns.split(' ').length; };
      var font = function (min) { b.forEach(function (x) { x.style.fontSize = ''; }); for (var z = b.length ? parseFloat(getComputedStyle(b[0]).fontSize) : 0; z > min && over();) { z -= 1; b.forEach(function (x) { x.style.fontSize = z + 'px'; }); } };
      g.classList.remove('ko2', 'ko1'); b.forEach(function (x) { x.style.fontSize = ''; x.style.whiteSpace = /^[0-9０-９.,．／\/]+\S{0,5}$/.test(text(x)) ? 'nowrap' : ''; });   // 数の途中で行を分けない
      if (over() && cols() > 2) { g.classList.add('ko2'); if (tall() && !was) g.classList.remove('ko2'); } if (over()) font(20); if (over() && cols() > 1) { g.classList.remove('ko2'); g.classList.add('ko1'); } if (over()) font(15); g._k = key();
    });
  }
  // 長い問題で箱があふれる時だけ、字と間をつめる（mm-f）。字の形は端末でちがうので、文字の数でなく、本当の高さで決める。それでも入らない時は、答えが下にとどまり、問題の文の方が動く
  function fit() { var c = document.documentElement.classList; c.remove('mm-f'); if (M.o && box.querySelector('.g4.g3,.kyp') && box.scrollHeight > box.clientHeight + 1) c.add('mm-f'); }
  // 閉じている時の「✏ メモ」の席：数字のボタンで答える問題は、答えの枠のすぐ横（本人 2026-12-30「メモの鉛筆が離れすぎててわかりにくい」。1行目 .hd は、ヒントやまちがいの一言でこみ合うので使わない）。ほかの問題では、前と同じ紙のすみ
  // 戦い（.arena+.cmd）の選ぶ問題では、問題の文の右はし。前は左上のすみで、大ボスの時に太陽神のライオンの顔を隠した（本人 2027-01-01「隠れてます。」）
  function seki() { return box.querySelector('.kyp .kyd:not(.kyw)') || box.matches('.arena+.cmd') && box.querySelector('.qz'); }
  // 問題の字が真ん中のまま横に置けるなら そのまま（mmn）、当たるなら字の方をよけさせる（回りこみ）
  function yoke(h, k) {
    var was = k.className, y = el.classList.contains('sas') ? ' mky' : ''; k.className = 'mmk mmn' + y; var m = k.getBoundingClientRect(), g = document.createRange(), i, n = h.childNodes, hit = false;
    for (i = 0; i < n.length; i++) if (n[i] !== k) { g.selectNode(n[i]); hit = hit || [].some.call(g.getClientRects(), function (r) { return r.right > m.left - (!y || innerWidth < 600 || innerHeight <= 500 ? 8 : 62) && r.width; }); } if (hit) k.className = 'mmk' + y; if (k.className !== was) taka();   // mky＝さそいの指が出る時だけ、指の分も空ける
  }
  // 問題の箱のまわりで、いちばん広く空いている所へ置く
  function place(again) {
    if (!now) return; var B = document.documentElement.classList.contains('kkd') ? document.body.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight }, sc = B.width ? B.width / document.body.offsetWidth : 1, b = box.getBoundingClientRect(), W = B.right, H = B.bottom, bar = [].reduce.call(document.querySelectorAll('.top,#end'), function (m, e) { var r = e.getBoundingClientRect(); return r.height && r.top - B.top < 40 ? Math.max(m, r.bottom) : m; }, B.top) + 6, g = 6, x0 = B.left + g;   // B＝見えている画面。kakudai.js が体ごと ずらしたり縮めたりしている時（kkd）は、その分をもどして置く
    var tl = !!document.querySelector('.arena') && !document.querySelector('.mi,.rc'), k = null;
    if (!M.o && (k = seki())) { var h = k; [].forEach.call(box.querySelectorAll('.mmk'), function (x) { if (x.parentNode !== h) x.remove(); }); el.classList.add('mkt'); el.classList.toggle('mkq', h.matches('.qz')); el.classList.toggle('mks', !!h.querySelector('.hsn') || h.matches('.qz') && innerWidth < 600); if (!(k = h.querySelector('.mmk'))) { k = document.createElement('span'); k.className = 'mmk'; if (h.matches('.qz')) h.insertBefore(k, h.firstChild); else h.appendChild(k); } if (h.matches('.qz')) yoke(h, k); k = k.getBoundingClientRect(); if (!k.width) k = null; }
    el.classList.toggle('mbar', !!k); if (k) { kotae(); fit(); kotae(); k = box.querySelector('.mmk').getBoundingClientRect(); seat([k.left, k.top, k.right, k.bottom], true); k = box.querySelector('.qz .mmk'); if (k && !again && k.classList.contains('mky') !== el.classList.contains('sas')) return place(true); return ride(); }   // さそいの指が出るかは seat の中（memo_sasoi.js）で決まるので、変わった時だけ1回置き直す
    el.style.visibility = '';
    var L = [[x0, bar, W - g, b.top - g], [x0, bar, b.left - g, H - g], [b.right + g, bar, W - g, H - g], [x0, Math.max(bar, b.bottom + g), W - g, box.closest('.qd') && b.top - bar > 60 ? 0 : H - g]].map(function (r) { return { r: r, v: Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]) * (r[2] - r[0] < 180 || r[3] - r[1] < 90 ? 0.01 : M.o && innerWidth > innerHeight && r[3] - r[1] < 200 ? 0.6 : 1) }; }).sort(function (x, y) { return y.v - x.v; })[0].r;
    if (!M.o && !tl) { if (L[1] >= b.bottom) { L[3] = Math.min(L[3], b.bottom + g + 68 * sc); L[2] = Math.min(L[2], b.right); } else if (L[3] <= b.top) L[2] = Math.min(L[2], b.right); else { L[3] = Math.min(L[3], b.bottom); if (L[0] >= b.right) L[2] = Math.min(L[2], b.right + g + 130 * sc); } }   // 閉じている時の鉛筆は、問題の箱のすぐそばに（画面のすみでは気づかない）
    document.documentElement.classList.toggle('mm-2', [].every.call(box.querySelectorAll('.g4.g3 button'), function (x) { return text(x).length < 7; }));   // 短い答えは、横向きの帯の中で2つずつ並べる（4択でも下が切れない）
    kotae(); fit(); kotae();
    seat(L);
    function seat(L, k) {
      el.style.left = (L[0] - B.left) / sc + 'px'; el.style.top = (L[1] - B.top) / sc + 'px'; el.style.width = (L[2] - L[0]) / sc + 'px'; el.style.height = Math.max(k ? 0 : 62, (L[3] - L[1]) / sc) + 'px'; el.classList.toggle('tl', tl); el.classList.toggle('nr', L[2] - L[0] < 290); el.classList.toggle('see', !!document.querySelector('.snf:not(.no)')); size(); if (root.Sasoi) Sasoi.look(el, M, box); if (root.MemoYubi) MemoYubi.look(el, M);   // 使い方のさそい（memo_sasoi.js）と、2本指の見本（memo_yubi.js）
    }
  }
  // 問題の箱が中で動いた時（小さい画面の扉など）：閉じたボタンも、1行目といっしょに動く。1行目が箱の外へ出たら見せない
  function ride() {
    var k = now && !M.o && el.classList.contains('mbar') && box.querySelector('.mmk'), b, c, p, sc; if (!k) { if (el) el.style.visibility = ''; return; }
    b = k.getBoundingClientRect(); c = el.getBoundingClientRect(); sc = document.documentElement.classList.contains('kkd') ? document.body.getBoundingClientRect().width / document.body.offsetWidth || 1 : 1; el.style.left = parseFloat(el.style.left) + (b.left - c.left) / sc + 'px'; el.style.top = parseFloat(el.style.top) + (b.top - c.top) / sc + 'px';
    for (p = k.parentNode; p && p !== document.body && !(p.scrollHeight - p.clientHeight > 1 && /auto|scroll|hidden/.test(getComputedStyle(p).overflowY)); p = p.parentNode); c = p && p !== document.body && p.getBoundingClientRect(); el.style.visibility = c && (b.top < c.top - b.height / 3 || b.bottom > c.bottom + b.height / 3) ? 'hidden' : '';
  }
  function text(e) { var c = e.cloneNode(true); [].forEach.call(c.querySelectorAll('rt,rp'), function (r) { r.remove(); }); return c.textContent.trim(); }
  function find() {
    var i, l, e, o, t, ov = [].slice.call(document.querySelectorAll('.ov')).pop();
    for (i = Q.length - 1; i >= 0; i--) { l = document.querySelectorAll(Q[i][0]); if (!(e = l[l.length - 1]) || ov && !ov.contains(e)) continue; if (!ov) { o = [].slice.call(document.querySelectorAll('.mi-ov,.rc-ov')).pop(); if (o && !o.contains(e)) return null; }   // .ov は、ゲームセンターやレースの箱（.mi-ov・.rc-ov）より上に出る（遊ぶ前・遊びの途中の紙の問題）
      t = e.dataset.memo || text(e); if (!/[0-9０-９]/.test(t)) return null; return { e: e, t: t, b: e.closest(Q[i][1]), done: !!e.querySelector('.xp') || /^(正解|できた)！/.test(t) }; }
    return null;
  }
  function look() {
    wait = false; var f = find();
    if (f && root.Tochu && (f.done || f.b && f.b.querySelector('.rc-ans .ok,.mi-ans .ok') && !f.b.querySelector('.ng'))) { if (M && M.k) Tochu.del('memo'); gone = M && M.k; }   // 解けた問題の線は残さない（戦いでは、正解すると問題の文が「正解！」に替わる）
    if (f && f.done) { if (M && M.k) { M = null; save(); } f = null; }
    if (!f) { kotae(); if (now) { stop(); now = null; if (root.Sasoi) Sasoi.look(el, null); if (root.MemoYubi) MemoYubi.look(el, null); el.classList.remove('s'); document.documentElement.classList.remove('mm-on'); if (ro) ro.disconnect(); } return; }
    if (!el) build();
    if (!M || M.k !== f.t) { var was = M && M.o; gone = ''; M = held && held.k === f.t ? held : back(f.t) || { k: f.t, w: 0, h: 0, l: [], o: !!was }; held = null; ink.innerHTML = ''; H = []; tool(false); save(); }   // 次の問題では白い紙に。開いたままなら、開いておく
    if (now !== f.e || box !== f.b) { now = f.e; box = f.b; if (root.ResizeObserver) { if (ro) ro.disconnect(); ro = new ResizeObserver(function () { place(); }); ro.observe(box); } }
    el.classList.add('s'); open(); draw();
  }
  function soon() { if (!wait) { wait = true; requestAnimationFrame(look); } }
  var API = root.Memo = { keep: null, tasuke: function (on) { if (el) el.querySelector('[data-m=y]').style.display = on ? '' : 'none'; }, dan: function (k) { if (el) { var b = el.querySelector('[data-m=k]'); b.style.display = k ? '' : 'none'; b.classList.toggle('k2', k === 1); } }, tint: function () { if (M) draw(); }, wrote: wrote, home: function () { go('h'); }, busy: function () { return !!(root.Yomi && Yomi.busy() || API.quiet && API.quiet()); }, sasou: function (t) { if (root.Sasoi && M) Sasoi.sasou(t); }, back: function (m) { held = m && m.k && m.l ? m : null; M = null; if (held) soon(); }, clear: function () { held = M = null; }, open: function (v) { if (!M || M.o === v) return; M.o = v; tool(false); open(); save(); }, get now() { return M; } };
  document.addEventListener('DOMContentLoaded', function () { new MutationObserver(function (l) { if (!el || l.some(function (r) { return !el.contains(r.target); })) soon(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-memo'] }); document.addEventListener('scroll', function (e) { if (now && e.target.contains && e.target.contains(box)) ride(); }, true); addEventListener('resize', function () { if (now) place(); else kotae(); }); new MutationObserver(function () { if (now) place(); }).observe(document.body, { attributes: true, attributeFilter: ['style'] }); });   // 体のずれ（kakudai.js）が変わった時も、置き直す
})(window);
