// node asobu/mini/test/picnic.js … あつめて ピクニックの注文の点検（合う選び方があるか・でたらめに2つ集めて合う割合）
require('../picnic_core.js'); const C = globalThis.PicnicCore, A = require('assert');
for (const lv of Object.keys(C.STEP)) {
  const by = [], ex = []; let two = 0, n = 0;
  for (let no = 0; no < C.ORDERS; no++) { let luck = 0, all = 0; for (let g = 0; g < 800; g++) {
    const o = C.make(lv, no, null); n++; if (g < 1) ex.push((o.k === 'cnt' ? '' : o.k === 'mul' ? '×' : '＋') + o.t + '〔' + o.v + '〕');
    if (o.k === 'cnt') { A(o.v.length === o.t + 2 && C.judge(o, o.v.map((_, i) => i).slice(0, o.t)).ok); continue; }
    const w = C.ways(o); A(w.length >= 1 && w.length <= 2, lv + JSON.stringify(o)); if (w.length > 1) two++; A(new Set(o.v).size === o.v.length && o.v.every(x => Number.isInteger(x) && x > 0)); A(C.judge(o, w[0]).ok);
    luck += w.length; all += C.picks(o.v, o.need).length;
  } if (all) { by.push(Math.round(luck / all * 100) + '%'); A(luck / all < 0.25, lv + no + ' でたらめで合いすぎ ' + luck / all); } }
  console.log(lv, 'でたらめで1回目に合う', by.join(' ') || '（数える）', ' 2とおりある', Math.round(two / n * 100) + '%', ' 例', ex.join(' '));
}
console.log('OK');
