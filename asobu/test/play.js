// 点検用：実際の画面で、問題に答える・漢字を書く・ふりがなを除いた文を読む（shots.js・resume.js から使う）
module.exports = async function (p, packs) {
  if (packs !== false) await p.route('**/packs.json', function (r) { return r.fulfill({ json: packs || { v: 1, packs: [] }, headers: { 'Access-Control-Allow-Origin': '*' } }); });   // 写真の問題は、点検では空にする（false＝点検の側で返す）
  // 今日のニュースは、点検では空にする（出る所は jiji.js が見る。JIJI=1 で、点検の側で返す）
  if (!process.env.JIJI) await p.route('**/jiji.json', function (r) { return r.fulfill({ json: { v: 1, l: [] }, headers: { 'Access-Control-Allow-Origin': '*' } }); });
  // 変わった所のお知らせも、点検では空にする（kawatta.js が見る）
  if (!process.env.KAWATTA) await p.route('**/data/kawatta.js*', function (r) { return r.fulfill({ body: '', contentType: 'text/javascript' }); });
  // 点検では、答え方をいつも「選ぶ」にする（IN=1 で、本当の決まりのまま）
  if (!process.env.IN) await p.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () { if (!window.GameCore) return; var m = GameCore.make; GameCore.make = function () { var C = m.apply(this, arguments); C.askIn = function () { return false; }; return C; }; }); });
  // 指で線を引く遊びの始まりの案内は、見た後にしておく（案内そのものは yubi_look.js が見る）
  await p.addInitScript(function () { try { if (localStorage.getItem('annai')) return; var m = {}; ['ten', 'musubi', 'meiro'].forEach(function (k) { m[k] = { n: 1, d: Date.now() }; }); localStorage.setItem('annai', JSON.stringify(m)); } catch (e) {} });
  // 線つなぎの、やる前の動く見本も出さない（見本そのものは yubi_ikkai_look.js が window.__tame で見る）
  await p.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () { if (window.Yubi) ['one', 'play'].forEach(function (k) { var f = Yubi[k]; if (f) Yubi[k] = function (o) { o.tame = o.tame && !!window.__tame; return f(o); }; }); }); });
  // たまごの授業のさそい（1日1回の札）も出さない。札が前に出ている間は 後ろのボタンを押せないため。HODO=1 で本当の決まりのまま（hodo.js・hodo_moji.js が見る）
  if (!process.env.HODO) await p.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () { if (!window.GameCore) return; var m = GameCore.make; GameCore.make = function () { var C = m.apply(this, arguments); C.hdAsk = function () { return null; }; return C; }; }); });
  // 世界の伝説（densetsu.js）も、見た後にしておく（文と画面は test/densetsu.js が見る）
  await p.addInitScript(function (ids) { try { if (localStorage.getItem('densetsu')) return; var m = {}; ids.forEach(function (k) { m[k] = 1; }); localStorage.setItem('densetsu', JSON.stringify(m)); } catch (e) {} }, Object.keys(require('../js/densetsu.js').all));
  // 問題を1つ選ぶ前に候補をたくさん作るので、答えは、選ばれた問題から取る
  await p.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () { if (!window.GameCore) return; var m = GameCore.make; GameCore.make = function () { var C = m.apply(this, arguments); ['maMake', 'subMake'].forEach(function (k) { var f = C[k]; C[k] = function () { var z = f.apply(this, arguments), l = window.__q; if (k === 'maMake' && l) z = { step: z.step, x: JSON.parse(JSON.stringify(l[(window.__qi = (window.__qi || 0) + 1) % l.length][2])) }; if (z) window.__ans = z.x.a; return z; }; }); return C; }; }); });
  await p.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () {
    // window.__q＝決まった問題を順に出す（input_look.js）
    if (!window.Quiz) return; [Quiz, window.QuizKyouka, window.Pack].forEach(function (Q) { if (Q) ['make', 'again', 'similar'].forEach(function (k) { var f = Q[k]; if (!f) return; Q[k] = function () { var x = f.apply(this, arguments); if (x) window.__ans = x.a; return x; }; }); });
    var w = Write.ask; Write.ask = function (o) { window.__kan = o; return w(o); };
  }); });
  var now = function () { return p.evaluate(async function () { var s = await GameSave.load().catch(function () {}), q = s && s.live && s.live.q; return q ? q.x.a : window.__ans; }); };   // 読み直した後は、前と同じ問題が出る（s.live.q）
  var H = {
    text: function (sel) { return p.evaluate(function (q) { var e = Array.prototype.slice.call(document.querySelectorAll(q)).pop(); if (!e) return ''; e = e.cloneNode(true); e.querySelectorAll('rt').forEach(function (x) { x.remove(); }); return e.textContent; }, sel); },
    // 問題に答える。miss＝1回まちがえてから解き直す
    quiz: async function (miss) {
      await p.waitForSelector('.cmd [data-h],.cmd [data-b],.cmd [data-q]:not([disabled]),.cmd [data-y]:not([disabled])'); await H.fill(); if (await p.locator('.cmd .wkr').count()) await p.click('.cmd .wkr').catch(function () {}); if (await p.locator('.cmd [data-h]').count()) await p.click('.cmd [data-h]');   // 「答えを思いうかべたら、ここを押す」
      await p.waitForSelector('.cmd [data-q]:not([disabled]),.cmd [data-y]:not([disabled])'); if (await p.locator('.cmd .kyp').count()) return H.type(await now(), miss); var a = await now();
      if (miss) { await H.tap('.cmd [data-q]:not([data-q="' + a + '"])'); await p.waitForSelector('.cmd .qn,.cmd [data-n]'); await H.fill(); if (await p.locator('.cmd [data-n]').count()) { await H.ready(); await p.click('.cmd [data-n]'); } await p.waitForSelector('.cmd [data-q]:not([disabled])', { state: 'attached' }); await H.ready(); if (await p.locator('.cmd .kyp').count()) return H.type(a); }
      await H.tap('.cmd [data-q="' + a + '"]');
    },
    // 答えの札を押す。問題を読む間は札が伏せてあり（ui.js の fuse）、開いた直後の0.25秒も答えにならないので、答えになる（押せなくなる・消える）まで押し直す
    tap: async function (q) { await H.ready(); var id = await p.evaluate(function (q) { var b = document.querySelector(q + ':not([disabled])'); if (b) b.setAttribute('data-tap', '1'); return !!b; }, q); if (!id) return p.click(q + ':not([disabled])'); for (var i = 0; i < 20; i++) { if (!await p.locator('[data-tap]:not([disabled])').count()) return; await p.click('[data-tap]:not([disabled])', { timeout: 1500 }).catch(function () {}); await p.waitForTimeout(100); } throw new Error('札を押しても答えにならない ' + q); },
    // まちがえた後の「空いている所をうめよう」。出ていれば、合うまで選ぶ
    ready: function () { return p.waitForFunction(function () { return !document.querySelector('.cmd.hold'); }); },   // まちがえた後の、押せない数秒を待つ
    fill: async function () { await H.ready(); while (await p.locator('.cmd [data-b]:not([disabled])').count()) await p.locator('.cmd [data-b]:not([disabled])').first().click(); if (await p.locator('.cmd [data-b]').count()) await p.waitForSelector('.cmd [data-b]', { state: 'detached' }); },
    // 数字のボタンで答える。miss＝まちがった数を入れる
    type: async function (a, miss) { await H.ready(); var n = a.replace(/《[^》]*》/g, '').match(/\d+(\.\d+)?/g); if (miss) n[0] = n[0] === '1' ? '2' : '1'; if (await p.locator('.cmd .hsn').count()) n[0] = n[0].split('').reverse().join(''); for (var v of n) { for (var c of v) await p.click('.cmd [data-y="' + c + '"]'); await p.click('.cmd [data-y="決定"]'); } },
    // 漢字を書く。mess＝でたらめに書く（ちがう と判定される）
    draw: async function (mess) {
      var S = mess ? [[[10, 10], [100, 12]], [[12, 100], [98, 96]], [[10, 20], [14, 90]]] : await p.evaluate(function () { return window.__kan.x.s; }), b = await p.locator('.wb').boundingBox();
      for (var st of S) for (var j = 0; j < st.length; j++) { var x = b.x + st[j][0] / 109 * b.width, y = b.y + st[j][1] / 109 * b.height; await p.mouse.move(x, y); if (!j) await p.mouse.down(); if (j === st.length - 1) await p.mouse.up(); }
    },
    write: async function (mess) { await p.waitForSelector('.wr .wb'); for (var i = 0, last = null; i < 160 && await p.locator('.wr').count(); i++) { var k = await p.evaluate(function () { return !document.querySelector('.wr') || document.querySelector('.wr.dn') ? null : [].indexOf.call(document.querySelectorAll('.wr .bx b'), document.querySelector('.wr .bx .on')); }).catch(function () { return null; }); if (k !== null && (k !== last || await p.locator('.wr:not(.dn) .wn', { hasText: 'なぞろう' }).count() && !await p.locator('.wr .ik path').count())) { await p.waitForTimeout(80); await H.draw(mess); await p.locator('.wr [data-w=ok]').click(); last = k; } if (await p.locator('.wr .wk button').count() === 1) await p.locator('.wr .wk button').click({ timeout: 500 }).catch(function () {}); await p.waitForTimeout(60); } }
  };
  return H;
};
