// 楽譜を入れる口（決まりは gakufu.html の頭）。写真1枚＝1通。形は「！」の報告（js/houkoku.js）と同じ入れ物で、中の m.place が gakufu、番号が hkgf… で始まる
(function () {
  'use strict';
  var H = window.Hikae, V = document.getElementById('v'), OYA = location.hash === '#o', TM = window.PianoTameshi || /[?&]tameshi=1(&|$)/.test(location.search), MAX = 2000, DAY = 12, LS = 'kids_gakufu', IDLE = 180000, P = [], L = null, busy = false, away = 0;
  var N = { yura: 'ユラ', sena: 'セナ', kurea: 'ムギ', hibari: 'ヒバリ', fuka: 'フウカ', ruru: 'ルル', suzu: 'スズ', beni: 'アヤメ', kotori: 'コトリ' }, C = { yura: '#f0707c', sena: '#f2cf2f', kurea: '#ecd08a', hibari: '#ee7d20', fuka: '#8a63c9', ruru: '#f2d257', suzu: '#e0482a', beni: '#b8693a', kotori: '#bf2c5f' };
  var CAM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="4"/></svg>';
  function $(q) { return V.querySelector(q); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function who() { try { var t = /[?&]tameshi=1/.test(location.search) ? JSON.parse(sessionStorage.getItem('oya_piano')).qa_piano : localStorage.getItem('qa_piano'), i = JSON.parse(t).idol.now; return N[i] ? i : 'sena'; } catch (e) { return 'sena'; } }
  function back() { location.href = OYA ? '../../enkaku/' : 'index.html' + (/[?&]tameshi=1/.test(location.search) ? '?tameshi=1' : '') + (location.hash === '#m' ? '#m' : ''); }
  function show(h) { V.className = OYA ? 'oya' : ''; V.innerHTML = h; var x = $('#x'); if (x) x.onclick = back; V.querySelectorAll('input[type=file]').forEach(function (i) { i.onchange = function () { take([].slice.call(i.files)); i.value = ''; }; }); window.scrollTo(0, 0); }
  // 話す人。顔は f_○○.webp（3×2）の、右上＝笑っている
  function say(t) { var w = who(); return '<div class="ln"><div class="fc" role="img" aria-label="' + N[w] + '" style="--c:' + C[w] + ';background-image:url(idol/f_' + w + '.webp)"></div><p role="status"><small>' + N[w] + '</small>' + t + '</p></div>'; }
  function cam(t, c) { return '<label class="b ' + c + '">' + CAM + '<span>' + t + '</span><input type="file" accept="image/*"' + (OYA ? ' multiple' : ' capture="environment"') + '></label>'; }
  function ng(t) { return t ? '<p class="ng" role="alert">' + esc(t) + '</p>' : ''; }
  // ---- 送った数（1日）----
  function day() { return new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10); }
  function sent(n) { var o = {}; try { o = JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) {} if (o.d !== day()) o = { d: day(), n: 0 }; if (n) { o.n += n; try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) {} } return o.n; }
  // ---- 送れなかった写真を、届くまでこの端末に残す ---- L＝送り始めた組 { of, memo, set }（始めた後は、枚数・ひとこと・順番を変えない。1枚だけ届いたのに「届きました」と出さないため）
  function db(f) { return new Promise(function (ok, ng) { var q = indexedDB.open('kids_gakufu', 1); q.onupgradeneeded = function () { q.result.createObjectStore('q'); }; q.onerror = function () { ng(q.error); }; q.onsuccess = function () { var d = q.result, t = d.transaction('q', 'readwrite'), r = f(t.objectStore('q')); t.oncomplete = function () { d.close(); ok(r && r.result); }; t.onerror = t.onabort = function () { d.close(); ng(t.error); }; }; }); }
  // 残すのは、送り始めてから届くまでだけ。親と子は別の組。7日たった物・全部届いた物は、次に開いた時に消す。うまく残せたか（消せたか）を返す
  var KEY = OYA ? 'oya' : 'ko', held = false;
  function keep() { var on = !!(L && P.length); return db(function (s) { return on ? s.put({ at: L.at, P: P, L: L }, KEY) : s.delete(KEY); }).then(function () { return held = on; }, function (e) { console.error(e); held = false; return false; }); }
  async function load() { try { var x = await db(function (s) { return s.get(KEY); }); if (!x) return false; if (x.P && x.L && Date.now() - x.L.at < 7 * 864e5 && x.P.some(function (p) { return !p.ok; })) { P = x.P; L = x.L; return held = true; } await db(function (s) { return s.delete(KEY); }); } catch (e) { console.error(e); } return false; }
  // ---- 写真 ----（古い iPad でも止まらないよう、長い方を 2000 点に。音符の読める大きさ）
  async function jpg(f) {
    var b = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, MAX / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); b.close(); var u = c.toDataURL('image/jpeg', 0.85); if (u.length > 35e5) u = c.toDataURL('image/jpeg', 0.6); c.width = c.height = 0; if (!/^data:image\/jpeg;base64,/.test(u) || u.length < 2000 || u.length > 42e5) throw new Error('写真の形'); return u;
  }
  async function take(l) {
    if (!l.length || busy) return; busy = true; var N2 = OYA && !L ? P.slice() : [], was = P, bad = 0, over = 0, room = DAY - sent(), memo = $('#me') ? $('#me').value : ''; V.querySelectorAll('button,input').forEach(function (b) { b.disabled = true; });
    for (var i = 0; i < l.length; i++) if (N2.length >= room) over++; else try { N2.push({ u: await jpg(l[i]), id: 'hkgf' + Date.now().toString(36) + ('0' + Math.floor(Math.random() * 1296).toString(36)).slice(-2) }); } catch (e) { console.error(e); bad++; }
    if (N2.length || !was.length) { P = N2; L = null; await keep(); } busy = false; see(over ? (OYA ? '1日に送れるのは' + DAY + '枚までです。' + over + '枚は入っていません。' : 'きょうは もう いっぱいだよ。') : bad ? (OYA ? bad + '枚は、写真として開けませんでした。' : 'しゃしんが ひらけなかったよ。もう いちど とってね。') : '', memo);
  }
  // ---- 送る ----
  async function post(p, i) {
    var me = await H.me(), z = await H.pack(JSON.stringify({ m: { v: 1, at: Date.now(), dev: me.id, who: OYA ? 'oya' : 'ko', place: 'gakufu', no: i + 1, of: L.of, set: L.set, memo: L.memo, errs: [], taps: [] }, pic: null, gaku: p.u }));
    var r = await H.call('hkPut', [{ id: p.id, dev: me.id, enc: z.enc, z: z.z, voice: '', type: '' }]); if (!r || !r.ok) throw new Error('受け取れませんでした'); if (r.full) throw new Error('FULL'); p.ok = 1; sent(1); await keep();
  }
  async function send() {
    if (busy || !P.length) return; busy = true; var b = $('#g'), t0 = V.querySelectorAll('button,input,textarea'); t0.forEach(function (x) { x.disabled = true; }); L = L || { at: Date.now(), of: P.length, set: P[0].id, memo: $('#me') ? $('#me').value.trim().slice(0, 300) : '' }; await keep();
    try { for (var i = 0; i < P.length; i++) { b.textContent = OYA ? '送っています… ' + (i + 1) + ' / ' + P.length : 'わたして いるよ…'; if (!P[i].ok) await post(P[i], i); } busy = false; P = []; L = null; await keep(); done(); }
    catch (e) { console.error(e); busy = false; var f = e.message === 'FULL'; var k = P.filter(function (p) { return p.ok; }).length; see(OYA ? (k ? P.length + '枚のうち' + k + '枚だけ届きました。' : '送れませんでした。') + (f ? '今日は、受け取れる数がいっぱいです。' + (held ? '残りの写真はこのスマホに残るので、明日もう一度送ってください。' : 'この画面を閉じると写真は残りません。明日もう一度選んでください。') : '（' + H.why(e) + '）もう一度押してください。' + (held ? '写真はこのスマホに残っています。' : 'この画面を閉じると、写真は残りません。')) : f ? 'きょうは もう いっぱいだよ。また あした わたしてね。' : 'うまく わたせなかったよ。もう いちど おしてね。'); }
  }
  // ---- 画面 ----
  function done() {
    if (OYA) show('<h1>楽譜が届きました</h1><div class="card"><p>Claude が音符に写し、紙と数が合うかを確かめてから、お子さんの iPad へ届けます。だいたい1日かかります。</p><ul><li>届くと、「どこを ひく？」に曲が増えます。</li><li>読めない所があった時は、Claude のチャットで聞きます。</li></ul></div>' + cam('ほかの楽譜も入れる', '') + '<button class="sub" id="x">リモコンへもどる</button>');
    else show(say('ありがとう！<br>いっしょに がんばろうね！') + '<div class="ln"><p>おんぷに なったら、「どこを ひく？」に ならぶよ。</p></div><button class="go" id="x">もどる</button>' + (sent() < DAY ? cam('もう 1まい わたす', 'sub') : ''));
  }
  function see(e, memo) {
    if (!P.length) return first(e);
    var ph = '<div class="ph' + (P.length === 1 ? ' one' : '') + '">' + P.map(function (p, i) { return '<figure><img src="' + p.u + '" alt="' + (OYA ? '楽譜 ' : 'がくふ ') + (i + 1) + '">' + (p.ok ? '<figcaption>届いた</figcaption>' : OYA && !L ? '<button data-d="' + i + '">外す</button>' : '') + '</figure>'; }).join('') + '</div>';
    if (OYA && L) show('<h1>まだ届いていない楽譜があります</h1>' + ng(e) + ph + '<button class="go" id="g">残りの' + P.filter(function (p) { return !p.ok; }).length + '枚を送る</button><button class="sub" id="d">送るのをやめて、写真を消す</button><button class="sub" id="x">リモコンへもどる</button>');
    else if (OYA) { show('<h1>この楽譜を送りますか？</h1>' + ng(e) + ph + '<div class="card"><label for="me">ひとこと（なくても送れます）</label><textarea id="me" maxlength="300" placeholder="例：1だんめの 4小節だけ。右手から"></textarea></div><button class="go" id="g">' + P.length + '枚を送る</button>' + cam('写真を足す', 'sub') + '<button class="sub" id="x">やめる</button>'); $('#me').value = memo || ''; V.querySelectorAll('[data-d]').forEach(function (b) { b.onclick = function () { if (busy || L) return; var m = $('#me').value; P.splice(+b.dataset.d, 1); see('', m); }; }); }
    else show(say('おんぷは、ぜんぶ 入って いる？') + ng(e) + ph + '<button class="go" id="g">これを わたす</button>' + cam('とりなおす', 'sub') + '<button class="sub" id="x">やめる</button>');
    $('#g').onclick = send; if ($('#d')) $('#d').onclick = async function () { P = []; L = null; await keep(); first(''); }; else if (!L) $('#x').onclick = function () { P = []; back(); };
  }
  async function first(e) {
    if (TM) { show((OYA ? '' : say('ここから、あたらしい がくふを わたせるよ！')) + '<div class="ln"><p style="font-size:18px">お試しでは、写真は送りません。<br>下のボタンを押すと、お試しを終えて、本当に楽譜を送る画面を開きます。</p></div><button class="go" id="t">お試しを終えて、送る画面へ</button><button class="sub" id="x">もどる</button>'); $('#t').onclick = function () { window.top.location.href = new URL('gakufu.html#o', location.href).href; }; return; }
    var c = null; try { c = await H.cred(); } catch (x) { console.error(x); }
    if (!c) return show(OYA ? '<h1>このスマホからは送れません</h1><div class="card"><p>楽譜を送れるのは、勉強アプリを使っているスマホだけです。</p></div><button class="sub" id="x">リモコンへもどる</button>' : say('この iPadからは、まだ わたせないみたい。<br>おうちの 人に、がくふを 見せてね。') + '<button class="go" id="x">もどる</button>');
    if (!e && await load()) return see(OYA ? '前に送れなかった写真が残っています。' : 'まだ わたせて いない がくふが あるよ。');
    if (sent() >= DAY) return show(OYA ? '<h1>今日はここまでです</h1><div class="card"><p>1日に送れるのは' + DAY + '枚までです。続きは明日送ってください。</p></div><button class="sub" id="x">リモコンへもどる</button>' : say('きょうは いっぱい もらったよ！<br>また あした 見せてね。') + '<button class="go" id="x">もどる</button>');
    if (OYA) show('<h1>ピアノの楽譜を入れる</h1>' + ng(e) + '<div class="card"><p>楽譜の写真を送ると、音符になって、お子さんの iPad のピアノに曲が増えます。</p><ul><li>ページの端まで入れて、真上から、明るい所で撮ってください。</li><li>何枚かまとめて送れます。</li><li>写真は、ご自分の Google ドライブだけに入り、14日で消えます。</li></ul></div>' + cam('楽譜を撮る・写真を選ぶ', 'go') + '<button class="sub" id="x">リモコンへもどる</button>');
    else show(say('あたらしい がくふ、見せて！') + ng(e) + cam('がくふを とる', 'go') + '<button class="sub" id="x">もどる</button>');
  }
  // お子さんの画面は、3分さわらなければピアノへもどる（夜の終わり・リモコンの合図は、ピアノのページが見る）
  if (!OYA) { var t = function () { clearTimeout(away); away = setTimeout(function () { if (!busy) back(); }, IDLE); }; document.addEventListener('pointerdown', t, true); document.addEventListener('visibilitychange', t); t(); }
  window.addEventListener('beforeunload', function (e) { if (busy) { e.preventDefault(); e.returnValue = ''; } });
  first('');
})();
