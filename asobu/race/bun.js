// レースの始まりの案内（声で読む文と、動きの手本の絵）。出し方の部品は ../js/annai.js、文の決まりも同じ：
//   やること＝何を・いくつ・どうなったら勝ちか。うごかしかた＝どこを・どうする。答えやコツの数字は書かない。声で15秒まで（test/annai.js が長さを見る）
//   of(遊び方, { n: 人数, auto: アクセルが自動か, pad: コントローラーがあるか })。遊び方は solo・cup・small（5・6さい）・party（1台で2〜4人）・vs（2台）
(function (root) {
  'use strict';
  var IRE = '正解《せいかい》して 光《ひか》った 門《もん》を 通《とお》ると、速《はや》く なるよ。';
  function how(o) { return (o.auto ? '' : 'Aで 進《すす》む。') + (o.pad ? 'スティックで 曲《ま》がって、Lで アイテムを 使《つか》おう。' : '左《ひだり》の 丸《まる》で 曲《ま》がって、上《うえ》の Lで アイテムを 使《つか》おう。'); }
  var B = {
    solo: function (o) { return ['コースを 3周《しゅう》 走《はし》って、1位《い》を めざそう。' + IRE, how(o)]; },
    cup: function (o) { return ['3つの コースを 走《はし》って、点《てん》の 合計《ごうけい》で 競《きそ》おう。' + IRE, how(o)]; },
    small: function (o) { return ['コースを 3しゅう はしって、1ばんを めざそう。はじめに もんだいが 3つ あるよ。', 'くるまは じぶんで はしるよ。' + (o.pad ? 'スティックで' : 'ひだりの まるで') + ' まがれるよ。']; },
    party: function (o) { return [(o.n === 2 ? '2人《ふたり》' : o.n + '人《にん》') + 'で 3周《しゅう》 走《はし》って、1番《ばん》に ゴールしよう。' + IRE, 'Aで 進《すす》んで、スティックで 曲《ま》がるよ。', '自分《じぶん》の 色《いろ》の 画面《がめん》を 見《み》てね。']; },
    vs: function (o) { return ['3周《しゅう》 走《はし》って、相手《あいて》より 先《さき》に ゴールしよう。' + IRE, how(o)]; }
  };
  function of(k, o) { var b = B[k] && B[k](o || {}); return b ? { goal: b[0], how: b[1], more: b[2] || '' } : null; }

  // 手本の絵：左の丸を動かすと車が曲がる → 丸の上の L でアイテムが飛ぶ（動きは race.css の rcd-）。本物の画面と同じ並び
  function put(A) {
    if (A.TE.race) return; var L = ' stroke="#2b2340" stroke-width="3" stroke-linejoin="round"', hand = (A.demo({ k: 'aruku' }).match(/<path d="M17 34V9[^>]*>/) || [''])[0];
    A.TE.race = function (m) {                                                     // m＝[Lを描くか 'L', 'pad' なら 指を描かない（コントローラーでは 画面のボタンが出ない）]
      var noL = m[0] !== 'L', pad = m[1] === 'pad';
      return '<path d="M0 60h280v115H0z" fill="#8fd07a"/><path d="M158 60h44l62 115H96z" fill="#7b7690"/><path d="M180 66v14M180 92v18M180 124v24" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'
        + (noL ? '' : '<g class="rcd-shot"><path d="M180 84l9 12v12h-18V96z" fill="#ff5a4d"' + L + '/></g>')
        + '<g class="rcd-car"><rect x="148" y="128" width="16" height="26" rx="5" fill="#2b2340"/><rect x="196" y="128" width="16" height="26" rx="5" fill="#2b2340"/><rect x="156" y="118" width="48" height="28" rx="7" fill="#3f8fd0"' + L + '/><rect x="168" y="96" width="24" height="24" rx="6" fill="#5b3a21"' + L + '/><path d="M150 116h60" stroke="#2b2340" stroke-width="7" stroke-linecap="round"/><rect x="161" y="132" width="10" height="6" rx="2" fill="#ff5a4d"/><rect x="189" y="132" width="10" height="6" rx="2" fill="#ff5a4d"/></g>'
        + (noL ? '' : '<g class="rcd-l"><rect x="22" y="34" width="60" height="42" rx="13" fill="#fff8e6"' + L + '/><text x="52" y="64" text-anchor="middle" font-size="26" font-weight="800" fill="#2b2340">L</text></g>')
        + '<circle cx="52" cy="124" r="34" fill="rgba(58,47,85,.6)" stroke="#fff8e6" stroke-width="4"/><path d="M27 116l-8 8 8 8zM77 116l8 8-8 8z" fill="#fff8e6"/><g class="rcd-knob"><circle cx="52" cy="124" r="15" fill="#fff8e6"' + L + '/></g>' + (pad ? '' : '<g class="' + (noL ? 'rcd-h1' : 'rcd-h2') + '">' + hand + '</g>');
    };
  }
  root.RaceBun = { of: of, put: put, all: Object.keys(B) };
  if (typeof module !== 'undefined') module.exports = root.RaceBun;
})(typeof window === 'undefined' ? globalThis : window);
