// 字の順番（jugyou/moji_jun.json）の点検：全部の字が1回ずつ出るか、似た字が同じ回・となりの回に無いか。node asobu/test/moji_jun.js <qa の場所>
const J = JSON.parse(require('fs').readFileSync((process.argv[2] || '.') + '/asobu/jugyou/moji_jun.json')); let bad = 0; const ng = m => { bad++; console.log('NG', m); };
const HI = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん', KA = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン';
[[J.kai, HI], [J.kata, KA]].forEach(([l, all]) => { const s = l.join(''); [...all].forEach(c => { const n = s.split(c).length - 1; if (n !== 1) ng(c + ' が ' + n + '回'); }); if (s.length !== all.length) ng('字の数 ' + s.length);
  l.forEach((x, i) => J.nita.forEach(g => { const a = [...x].filter(c => g.includes(c)), b = [...(l[i + 1] || '')].filter(c => g.includes(c)); if (a.length > 1) ng('同じ回 ' + a); if (a.length && b.length) ng('となり ' + a + '-' + b); })); });
console.log('回数', J.kai.length, J.ten.length, J.chiisai.length, J.kata.length, J.kataten.length, '計', [J.kai, J.ten, J.chiisai, J.kata, J.kataten].reduce((n, l) => n + l.length, 0)); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
