// スマホのホーム画面に「しずめる」ボタンを置く（2026-12-30、本人依頼「ページを開かずに、ボタンを押すだけで反応するように」）
// ・押す物は、Android＝無料アプリ HTTP Shortcuts、iPhone＝初めから入っている「ショートカット」。どちらも、中継へ ?osu=<ボタンの鍵> を POST するだけ（中継の しずめるボタン.gs）
// ・ボタンの鍵でできるのは、決まったお子さんの iPad に「しずめる」を出す事だけ。鍵も名前も、このファイルには書かない。スマホの中のファイルとショートカットにだけ入る
// ・送るのは POST だけ。GET にすると、アドレスを人に送った時に、先読みだけで合図が出てしまう
(function (root) {
  'use strict';
  var OS = {}, O = null, box = null, K = null, who = 'all', os = '', busy = false, open = 0, PIC = ['heart', 'star', 'flower', 'rainbow', 'cloud'];
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function uuid(d) { return '5a1b0000-0000-4000-8000-' + (d === 'all' ? '000000000001' : d); }   // 作り直して取り込んだ時に、同じボタンが置きかわるように、いつも同じ番号
  OS.url = function (api, k) { return api + '?osu=' + k; };
  OS.name = function (x) { return x.label + ' しずめる'; };   // 名前が先。ホーム画面で後ろが切れても、だれのボタンか分かるように
  // HTTP Shortcuts の「ファイルからインポート」で読める形。l＝[{ key, label }]、k＝{ key: 鍵 }。トーストだけを使うと、アプリの画面を開かずに送れる
  OS.file = function (api, l, k) {
    return { version: 90, compatibilityVersion: 80, categories: [{ id: uuid('000000000002'), name: 'リモコン', shortcuts: l.filter(function (x) { return k[x.key]; }).map(function (x, i) {
      return { id: uuid(x.key), executionType: 'app', name: OS.name(x), description: '', iconName: 'flat_color_' + (x.key === 'all' ? 'stop' : PIC[i % PIC.length]), method: 'POST', url: OS.url(api, k[x.key]), timeout: 30000, requestBodyType: 'custom_text', contentType: 'text/plain', bodyContent: '1', authentication: 'none', followRedirects: true, launcherShortcut: true, quickSettingsTileShortcut: true, responseHandling: { uiType: 'toast', successOutput: 'response', failureOutput: 'simple' } };
    }) }], variables: [] };
  };
  if (typeof module !== 'undefined') { module.exports = OS; return; }
  root.Osu = OS;
  function list() { var l = O.kids(); return (l.length > 1 ? [{ key: 'all', label: 'みんな' }] : []).concat(l.map(function (k) { return { key: k.key, label: k.label }; })).filter(function (x) { return !K || K[x.key]; }); }
  function step(l) { return '<ol>' + l.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>'; }
  var TRY = '<b>落ち着いている時に、ホーム画面のボタンを1回押して試してください。</b>10秒ほどで、iPadに「しずめる」の画面が本当に出ます。リモコンの「つづける」で終わります。';
  function android() {
    return '<p>無料のアプリ「HTTP Shortcuts」に、ボタンのファイルを読ませます。初めの1回だけです。</p>' + step([
      '下の青いボタンでアプリを入れます。<a class="b go wide" target="_blank" rel="noopener" href="https://play.google.com/store/apps/details?id=ch.rmy.android.http_shortcuts">Google Play で入れる</a>',
      'このページにもどって押します。スマホの「ダウンロード」に、名前が「shizumeru」で始まるファイルができます。<button class="go wide" data-f>ボタンのファイルを保存</button>',
      '「HTTP Shortcuts」を開き、右上の <b>⋮</b> →<b>「インポート／エクスポート」</b>→<b>「ファイルからインポート」</b>→「shizumeru」で始まるファイルを選びます。いくつもある時は、いちばん新しい物です。',
      'アプリの初めの画面にもどり、「○○ しずめる」を<b>長く押し</b>→<b>「ホーム画面に追加」</b>。確かめる画面が出たら、もう一度追加を押します。置きたい人の分だけ、くり返します。<br><b>短く押すと、本当に送られます。</b>',
      TRY
    ]);
  }
  function iphone() {
    var l = list(); if (!l.some(function (x) { return x.key === who; })) who = l[0].key; var n = esc(OS.name(l.filter(function (x) { return x.key === who; })[0]));
    return '<p>初めから入っているアプリ「ショートカット」で作ります。だれの iPad のボタンか、先に選んでください。</p><div class="op">' + l.map(function (x) { return '<button data-w="' + esc(x.key) + '" aria-pressed="' + (x.key === who) + '">' + esc(x.label) + '</button>'; }).join('') + '</div>' + step([
      '押すと、ボタンの送り先がコピーされます。<button class="go wide" data-c>送り先をコピー（' + n + '）</button>',
      '「ショートカット」を開き、下の「ライブラリ」（無ければ「ショートカット」）→右上の <b>＋</b> を押します。',
      '「アクションを検索」に <b>URLの内容</b> と入れ、<b>「URLの内容を取得」</b>を選びます。',
      '青い「URL」の所を押し、もう一度押して<b>「ペースト」</b>します。',
      '同じ箱の<b>「表示を増やす」</b>（右向きの矢印のこともあります）を押し、<b>「方法」</b>を GET から<b>「POST」</b>に変えます。',
      'もう一度「アクションを検索」に <b>通知</b> と入れ、<b>「通知を表示」</b>を選びます。文の所を押して消し、キーボードの上に出る<b>「URLの内容」</b>を選びます。',
      '一番上の名前を押し、<b>「名称を変更」</b>で「' + n + '」にします。',
      'もう一度、名前を押して<b>「ホーム画面に追加」</b>→<b>「追加」</b>を押します。',
      TRY + '「接続を許可しますか」のように聞かれたら、<b>「常に許可」</b>を選びます。',
      'ほかのお子さんの分も置く時は、上で名前を選び直して、1番からくり返します。'
    ]);
  }
  function draw(note) {
    var h = '<div class="box osb"><b>ホーム画面に「しずめる」を置く</b><p class="sub">このページを開かずに、1回押すだけで「しずめる」が出ます。iPadに出るまで10秒ほどかかります。</p><div class="op">' + [['a', 'Android'], ['i', 'iPhone']].map(function (x) { return '<button data-os="' + x[0] + '" aria-pressed="' + (os === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' + (K ? os === 'a' ? android() : iphone() : '<p>' + esc(note || '作っています…') + '</p>' + (note && !busy ? '<button class="go wide" data-again>もう一度</button>' : ''))
      + (K ? '<p class="sub">このボタンでできるのは「しずめる」だけです。スマホをなくした時は、下を押すと、ご夫婦どちらのスマホに置いたボタンも、全部使えなくなります。</p><button data-new>ボタンを全部作り直す</button>' : '') + '<p class="ok" role="status">' + esc(K && note || '') + '</p></div>'; box.innerHTML = h;
  }
  async function load(fresh) {
    if (busy) return; var l = O.kids().map(function (k) { return k.key; }), me = open; if (!l.length) return draw('お子さんの iPad が、まだ見つかりません。少し待ってください。'); busy = true; K = null; draw(fresh ? '作り直しています…' : '');
    var note = ''; try { K = await O.call('enOsu', [{ l: l, fresh: fresh ? 1 : 0 }]); if (fresh) note = '作り直しました。ホーム画面のボタンも、上の手順でもう一度作ってください。'; } catch (e) { note = /使えない操作|KEY_NG/.test(String(e && e.message)) ? '受け取り側が、まだ新しくなっていません。' : fresh ? '作り直せたか分かりません。スマホの電波を確かめて、「もう一度」を押し、手順の1番からボタンを作ってください。' : 'いま作れません。スマホの電波を確かめてください。'; }
    busy = false; if (!box.innerHTML) K = null; else if (me === open) draw(note); else load();   // 待っている間に閉じた時は、描かない
  }
  // o＝{ kids(): [{ key, label }], call(名前, 引数), api(): 中継の送り先 }
  OS.start = function (btn, b, o) {
    O = o; box = b; os = /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 'i' : 'a'; btn.hidden = false;
    btn.addEventListener('click', function () { open++; if (box.innerHTML) { box.innerHTML = ''; K = null; } else { draw(); load(); } btn.setAttribute('aria-expanded', !!box.innerHTML); if (box.innerHTML) box.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
    box.addEventListener('click', async function (e) {
      var t = e.target.closest('button'); if (!t) return; var s = t.dataset; if ('again' in s) return load(); if (s.os) { os = s.os; return draw(); } if (s.w) { who = s.w; return draw(); }
      if ('f' in s) { var a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(OS.file(O.api(), list(), K))], { type: 'application/json' })); a.href = u; var d = new Date(); a.download = 'shizumeru-' + [d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()].map(function (n) { return ('0' + n).slice(-2); }).join('') + '.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); t.textContent = '保存しました（もう一度保存する）'; return; }
      if ('c' in s) { try { await navigator.clipboard.writeText(OS.url(O.api(), K[who])); t.textContent = 'コピーしました'; } catch (x) { if (t.nextSibling && t.nextSibling.tagName === 'INPUT') t.nextSibling.remove(); t.insertAdjacentHTML('afterend', '<input readonly aria-label="ボタンの送り先" value="' + esc(OS.url(O.api(), K[who])) + '">'); t.nextSibling.select(); } return; }
      if ('new' in s) { if (t.dataset.new !== '1') { t.dataset.new = '1'; t.textContent = 'ご夫婦どちらのボタンも使えなくなります。もう一度押すと作り直します'; return; } load(true); }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
