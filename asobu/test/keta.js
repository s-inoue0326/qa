// 数字のボタンの並び：どの大きさでも、1〜9・0 が続いて並び、「消す」が数字の間に入らない（見た目のレビュー 2026-12-29）
//   node asobu/test/keta.js . [写真の置き場]    本物の index.html のスタイルに、ボタンだけを置いて見る
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3];
const css = (fs.readFileSync(path.join(R, 'asobu/index.html'), 'utf8').match(/<style>[\s\S]*?<\/style>/g) || []).join(''), src = fs.readFileSync(path.join(R, 'asobu/js/ui.js'), 'utf8'), K = /K = dot \? (\[[^\]]*\]) : (\[[^\]]*\]);/.exec(src).slice(1).map(t => Function('return ' + t)());
let ng = 0; (async () => {
  const br = await chromium.launch(), p = await require('./chizu.js')(await br.newPage());
  for (const [w, h] of [[1024, 698], [1080, 810], [1180, 820], [768, 954], [810, 1010], [844, 390], [915, 412], [390, 760]]) for (const dot of [0, 1]) for (const box of ['', 'mm-on', 'snb']) {
    await p.setViewportSize({ width: w, height: h });
    const kb = '<div class="cmd"><div class="kyp"><div class="kyg' + (dot ? ' dot' : '') + '">' + K[dot ? 0 : 1].map(k => '<button data-y="' + k + '" class="' + (k === '決定' ? 'go' : k === '消す' ? 'er' : '') + '">' + k + '</button>').join('') + '</div></div></div>';
    await p.setContent('<!doctype html><meta charset="utf-8">' + css + '<body class="' + (box === 'mm-on' ? box : '') + '"><div id="app">' + (box === 'snb' ? '<div class="top"></div><div class="snb"></div>' + kb : '<div class="qd">' + kb + '</div>') + '</div>');
    const r = await p.evaluate(() => { const l = [].map.call(document.querySelectorAll('.kyg button'), e => { const b = e.getBoundingClientRect(); return [b.top, b.left, e.dataset.y]; }).sort((a, b) => Math.abs(a[0] - b[0]) > 5 ? a[0] - b[0] : a[1] - b[1]), rows = []; l.forEach(b => { const q = rows[rows.length - 1]; if (q && Math.abs(q[0][0] - b[0]) < 6) q.push(b); else rows.push([b]); }); return rows.map(q => q.map(b => b[2])); });
    const num = [].concat(...r).filter(k => /\d/.test(k)).join(''), mid = r.some(q => { const i = q.findIndex(k => /消す|決定/.test(k)); return i >= 0 && q.slice(i).some(k => /[\d.]/.test(k)); }), ok = num === '1234567890' && !mid; if (!ok) ng++;
    console.log(ok ? 'ok' : 'NG', w + 'x' + h, dot ? '小数' : '', box, ok ? r.length + '段' : r.map(q => q.join(' ')).join(' / ')); if (OUT && !dot && !box) await p.screenshot({ path: path.join(OUT, 'keta_' + w + 'x' + h + '.png') });
  }
  await br.close(); console.log(ng ? 'NG ' + ng : 'OK'); process.exit(ng ? 1 : 0);
})();
