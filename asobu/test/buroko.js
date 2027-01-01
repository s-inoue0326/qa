// node asobu/test/buroko.js。描画先だけ代用。立体・体力・正解とブロックの記録には本編を使う。
'use strict';
const rules = require('../data/rules.json'), per = rules.zai.brick.per;
const game = require('../js/core.js').make(rules, require('../js/engine.js'), require('../data/town.json'), require('../js/kyouka.js'));
global.window = global;
require('../../game/gm3d_lib.js');
const C = require('../tochi/core.js'), M = require('../tochi/machi.js'), S = require('../tochi/soto.js'), B = require('../tochi/buroko.js');
require('../tochi/view.js');
const T = GM_THREE.THREE, ctx = new Proxy({}, { get: () => () => {} });
function element() {
  return { style: {}, classList: { toggle() {} }, remove() {}, insertBefore() {}, insertAdjacentHTML() {}, lastChild: { firstChild: { style: {} } },
    getContext: () => ctx, toDataURL: () => 'picture', animate() {} };
}
global.getComputedStyle = () => ({ visibility: 'visible' });
global.document = { createElement: element };
let bad = 0, tests = 0;
function check(title, ok) { tests++; if (!ok) { bad++; console.log('NG', title); } }
const scene = new T.Scene(), V = TochiView.make(T, scene, true), SO = S.run({ T3: T, C, scene, V, opt: {} });
const W = C.make(); W.stamp(C.start()); V.use(W); V.flush();
function triangles(g) {
  let n = 0;
  g.traverse(m => { if (m.isMesh) n += (m.geometry.index || m.geometry.attributes.position).count / 3; });
  return n;
}
const base = V.tris() + triangles(V.fence) + triangles(V.road(M.LOTS)) +
  M.LOTS.reduce((a, l) => a + V.lot(M.cells(M.KIND[l.i].k, l.r, 3)).tris, 0);
async function play(small) {
  game.ieNow = () => true; const s = game.newSave(5), q = { x: 2.5, y: 0, z: 11 }, A = { player: q, camera: new T.PerspectiveCamera(55, 360 / 640, 0.2, 260) };
  if (small) s.small = { age: 5 };
  A.camera.position.set(2.5, 4.4, 16.6); A.camera.lookAt(2.5, 1.6, 10);
  let pick, msg, loot = [], plus = [], seen = 0, have = {}, calls = 0;
  global.Loot = { play(list) { loot.push(list); } };
  const buttons = [[0, 0, 360, 142], [5, 150, 300, 215], [16, 342, 164, 490], [158, 394, 234, 470], [246, 394, 342, 490], [0, 496, 360, 640]]
    .map(([left, top, right, bottom]) => ({ getBoundingClientRect: () => ({ left, top, right, bottom, width: right - left, height: bottom - top }) }));
  const el = { style: { getPropertyValue: () => '' }, clientWidth: 360, clientHeight: 640, querySelectorAll: selector => selector.includes('.tc-top') ? buttons : [], appendChild(e) { if (e.textContent) plus.push(e.textContent); } };
  const b = B.run({ el, T3: T, C, SO, V, scene, opt: { small, have, nextBox: () => game.zaiNext(s, '2027-01-01'), arrivals() {
      const boxes = {};
      while (seen < game.zaiBox(s)) { const z = game.zaiAt(seen++, s); boxes[z.k] = z.n; }
      return boxes;
    } }, refresh() {}, land: () => W, F: t => t, kana: t => t.replace(/[一-龥]+《([^》]+)》/g, '$1'),
    copy: element, snd() {}, msg(t) { msg = t; }, select(k) { pick = k; }, seen: () => [90, 270] });
  const tick = () => b.tick(A, 0.04);
  tick();
  const [f, town, special] = b.kids, start = game.bricks(s, W.used()), sum = () => game.bricks(s, W.used()) - start;
  check('特別な材料の子が次の箱を知らせる', special.b.k === game.zaiNext(s).k && special.tag.innerHTML.includes('あと5'));
  check('庭と町と特別な材料', b.kids.length === 3 && f.z < 16 && town.z > 18 && !f.tag.hidden && f.hp === 4);
  check('5歳はかな、小学生はふりがな', f.tag.innerHTML.includes(small ? 'きの ブロック' : '木《き》の ブロック'));
  check('この距離では体力をかくす', f.bar.hidden);
  const x0 = f.x, z0 = f.z;
  for (let i = 0; i < 15; i++) tick();
  check('近くでも進む方を向く', Math.cos(f.m.g.rotation.y) * f.dir > 0.99);
  check('庭で歩く、近くに来るまで問題は出さない', x0 === f.x && z0 !== f.z && !b.hit(q) && !calls);
  const add = triangles(f.m.g) + triangles(town.m.g) + triangles(special.m.g);
  if (!small) console.log('家・囲い・道・16区画レベル1と3体', base, '→', base + add, '(+' + (100 * add / base).toFixed(2) + '%)');
  check('三角形の増分は1割未満', add > 0 && add < base * 0.1);
  q.x = f.x + 1; q.z = f.z + 2; tick();
  check('近づくと体力を出す', b.hit(q) === f && !f.bar.hidden);
  const [left, top] = f.tag.style.transform.match(/-?\d+/g).map(Number);
  check('360×640で札と体力がボタンに重ならない', !f.tag.hidden && left >= 0 && top >= 0 && left + 190 <= 360 && top + 49 <= 640 &&
    buttons.every(button => {
      const r = button.getBoundingClientRect();
      return left >= r.right || left + 190 <= r.left || top >= r.bottom || top + 49 <= r.top;
    }));
  const answer = (right, k, target = f) => b.fight(target, flag => {
    calls++; check('戦いの1問', flag.teki === 1);
    const before = sum();
    game.solved(s, { sub: small ? undefined : 'pk', small: small ? 'kazu' : undefined, right, k }, '2027-01-01');
    return { ok: right, n: sum() - before };
  }, q);
  await b.fight(f, () => ({ photo: true }), q); await b.fight(f, () => null, q);
  check('紙なし、やめた時は何も変えない', f.hp === 4 && !sum() && !loot.length);
  await answer(true, 'p:1'); tick();
  check('1回目で合う', sum() === per && f.n === per && f.hp === 2 && plus.join() === '＋' + per);
  let resume;
  const h = f.hit, waiting = b.fight(f, () => new Promise(done => { resume = done; }), q);
  await answer(true, 'ignored'); tick();
  check('1問の間は止まる', f.hit === h);
  check('連打しても増えない', calls === 1 && sum() === per);
  resume(null); await waiting;
  b.tick(null); check('建てる画面は消える', f.tag.hidden && !f.m.g.visible && !b.hit(q));
  q.z = -30; tick(); check('遠くでは動かない', f.hit === h && !f.m.g.visible);
  q.z = f.z + 2; tick(); await b.fight(f, () => ({ quit: true }), q);
  check('もどっても残る', b.hit(q) === f && f.hp === 2 && sum() === per);
  await answer(false, 'p:2'); check('2回目で解けた', f.hp === 1 && sum() === per && plus.length === 1);
  const done = answer(true, 'p:3'); await Promise.resolve();
  check('最後の問題の分だけ増える', sum() === 2 * per && f.hp === 0 && !b.hit(q) && pick === f.b);
  for (let i = 0; i < 20; i++) tick();
  check('目と足が消えて、同じブロックだけ残る', !f.m.parts.visible && f.m.g.visible);
  for (let i = 0; i < 20; i++) tick();
  check('飛んで来て終わる', !f.done && !f.m.g.visible);
  await done;
  check('絵・名前・合計が1度だけ', loot.length === 1 && loot[0].length === 1 && loot[0][0].img && loot[0][0].name.includes('ブロック') && loot[0][0].n === 2 * per && sum() === 2 * per);
  check('40秒待ち', f.back > Date.now() + 39000 && f.back <= Date.now() + 40000);
  f.back = Date.now() - 1; tick();
  const fresh = b.kids[0];
  check('別の場所、別の材料', fresh.path !== f.path && fresh.b !== f.b && fresh.hp === 4);
  q.x = fresh.x + 1; q.z = fresh.z + 2; tick();
  for (let i = 0; i < 4; i++) await answer(false, 'p:4', fresh);
  check('合計0なら元気に戻る', fresh.hp === 4 && !fresh.die && /たたかおう/.test(msg) && loot.length === 1 && sum() === 2 * per);
  if (!small) {
    const old = sum();
    for (let i = 0; i < 2; i++) await answer(true, 'p:1', fresh);
    check('同じ問題でも増えない', fresh.hp === 4 && old === sum() && loot.length === 1);
  }
  b.welcome(per, { tairu: 6 });
  check('届いた材料を絵と名前で', loot[1].length === 2 && loot[1][1].n === 6 && loot[1][1].name.includes('タイル'));
  game.tane(s, '', '2027-01-01');
  await answer(true, 'p:5', fresh);
  const end = answer(true, 'p:6', fresh); await Promise.resolve();
  for (let i = 0; i < 40; i++) tick();
  check('2体目の変化完了', !fresh.done);
  await end;
  const z = game.zaiAt(0);
  check('5問目の特別な材料は同じLootに1度だけ', game.zaiBox(s) === 1 && have[z.k] === z.n && game.zaiHave(s)[z.k] === z.n &&
    loot.length === 3 && loot[2].length === 2 && loot[2][0].n === per * 2 && loot[2][1].n === z.n);
  check('5問で次の材料に変わる', b.kids[2].b.k === game.zaiNext(s).k && special !== b.kids[2]);
  for (const k of ['shimo', 'kin']) {
    game.zaiChoose(s, k, '2027-01-01'); tick();
    check('箱を選び直すと子と札が変わる ' + k, b.kids[2].b.k === k);
  }
  const path = town.path;
  q.x = town.x + 1; q.z = town.z + 2; tick();
  check('町でもたたける', b.hit(q) === town && path !== fresh.path);
  b.close(); check('閉じた後は立体を残さない', !fresh.m.g.parent && !town.m.g.parent);
}
(async () => {
  await play(false); await play(true);
  console.log(tests + '件 NG ' + bad); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
