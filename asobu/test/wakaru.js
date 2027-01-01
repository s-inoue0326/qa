// 点検用：「わかった！」（ui.js の waku）を自動で押す。はじめに require('./wakaru.js') と書くと、その台本が開く画面の全部に入る。札が出た直後の0.25秒は答えにならないので、その間は札をかくしておく。「わかった！」そのものの点検は yonde_look.js
require('./tobasu.js');
var pw = require(process.env.PLAYWRIGHT || 'playwright'), L = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async function (o) { var b = await L(o), N = b.newContext.bind(b); b.newContext = async function (c) { var x = await N(c); await x.addInitScript(function () { setInterval(function () { var b = document.querySelector('.wkr'); if (!b) return; var g = document.querySelectorAll('.g4,.rc-ans,.mi-ans'); b.click(); g.forEach(function (x) { x.style.visibility = 'hidden'; }); setTimeout(function () { g.forEach(function (x) { x.style.visibility = ''; }); }, 320); }, 60); });
  // 小さい問い（HintBox.mashi）は、まちがえても押し続けるだけでは進まない。ほかの点検は、そこを通りすぎるだけなので、1回まちがえたら合った事にする（MASHI=1 で、本当の動きのまま。中身は mashi.js・hint_zenbu_play.js が見る）
  if (!process.env.MASHI) await x.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () { if (window.HintBox) HintBox.mashi = function (b, a, n, o) { o.ok(); }; }); });
  return x; }; b.newPage = async function (c) { return (await b.newContext(c)).newPage(); }; return b; };
