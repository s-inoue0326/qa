// 点検用：お話（js/story.js）の待ち時間を無くし、「ぜんぶ とばす」をいつも出す。はじめに require('./tobasu.js') と書く（wakaru.js にも入っている）。1場面ずつ進む本当の動きは story_look.js が見る
var pw = require(process.env.PLAYWRIGHT || 'playwright'), L = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async function (o) { var b = await L(o), N = b.newContext.bind(b); b.newContext = async function (c) { var x = await N(c); await x.addInitScript(function () {
  document.addEventListener('DOMContentLoaded', function () { if (window.Story) Story.min = 0; }); var on = 0;
  document.addEventListener('click', function (e) { var k = e.target.closest && e.target.closest('.story .skip'); if (!k || on) return; on = 1; for (var w = k.closest('.story'), n = 0; w.isConnected && n < 40; n++) k.click(); on = 0; });
}); return x; }; b.newPage = async function (c) { return (await b.newContext(c)).newPage(); }; return b; };
