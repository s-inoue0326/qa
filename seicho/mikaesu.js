// まちがいになった問題を、後から親が見返して「合っていた」に直す所（本人 2027-01-01「後で確認親ができるように」）。
// 一覧は、端末の控えに届いたくわしい記録（asobu/js/kiroku.js の w）から。直す合図は、親のリモコンの「いっしょに解いた」と同じ道（enSend の os）で iPad へ送る（中継は変えない）。
// 番号＝記録の時こく＋5兆（oshi.js の NAO）。iPad でゲームが開いている時に届き、くわしい記録に nao: 1 が付く。元の答えは消えない
(function (root) {
  'use strict';
  var NAO = 5e12, DAYS = 7, MAX = 10, TOP = 6, TOPM = 20, KEY = 'qa_nao';
  var plain = function (t) { return String(t == null ? '' : t).replace(/《[^》]*》/g, '').replace(/\s+/g, ' ').trim(); };
  function no(d) { return Date.parse(d + 'T00:00:00Z') / 864e5; }
  // 7日分のまちがい（新しい順）。字を書く問題（漢字・ひらがな）と、でたらめに入れた数字だけの物は入れない
  function list(days, today, clean) {
    var l = []; Object.keys(days).forEach(function (d) {
      if (no(today) - no(d) >= DAYS) return; days[d].forEach(function (e) {
        if (!e || !e.q || !Array.isArray(e.w) || e.ts || !/^(ma|pk|ri|sh|en|kk|q3)$/.test(e.b) && !e.a) return; var w = e.nao ? e.w0 || [] : e.w; if (clean) w = clean(Object.assign({}, e, { w: w })); var tn = Array.isArray(e.tn) ? e.tn.map(plain).filter(function (x, i, a) { return a.indexOf(x) === i; }) : []; if (!w.length && !tn.length) return;   // tn＝ヒントで数えた途中の数（まちがいに数えていない）
        l.push({ t: e.t, d: d, q: plain(e.q), a: plain(e.a), w: w.map(plain).filter(function (x, i, a) { return a.indexOf(x) === i; }), tn: tn, h: !!e.h, os: !!e.os, nao: !!e.nao, pt: plain(e.pt), pg: plain(e.pg), fig: !!(e.fg || e.see) });
      });
    }); return l.sort(function (a, b) { return b.t - a.t; });
  }
  // 送った物の控え（この端末の中だけ）。q＝{ '端末|だれ:時こく': 送った時こく（戻す時はマイナス） }。記録がその通りになったら消す
  function settle(q, key, l) { l.forEach(function (x) { var k = key + ':' + x.t; if (q[k] && q[k] > 0 === x.nao) delete q[k]; }); return q; }
  function wait(q, dev) { return Object.keys(q).filter(function (k) { return k.indexOf(dev + '|') === 0; }).length; }
  function sig(who, t, on, now) { var o = {}; o[who + ':' + (t + NAO)] = on ? now : -now; return { os: o }; }
  var X = { list: list, settle: settle, wait: wait, sig: sig, NAO: NAO, MAX: MAX };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Mikaesu = X;

  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }, open = false, err = {}, busy = {};
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(q) { try { localStorage.setItem(KEY, JSON.stringify(q)); } catch (e) { } }
  function when(t) { var d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  // x＝{ key: '端末|だれ', days }, o＝{ today, full: 送れるか, name: だれの, kids: お子さんを選ぶボタン（2人以上の時）, at: どこまで届いたか }。始めに出すのは、今日の分は全部（20問まで）、少なければ6問
  X.html = function (x, o) {
    var l = list(x.days, o.today, root.Tsurai && Tsurai.clean), q = settle(load(), x.key, l), dev = x.key.split('|')[0], full = wait(q, dev) >= MAX, TP = Math.max(TOP, Math.min(TOPM, l.filter(function (e) { return e.d === o.today; }).length)); save(q);
    var row = function (e) {
      var k = x.key + ':' + e.t, p = q[k] || 0, on = p ? p > 0 : e.nao, st = busy[k] ? '送っています…' : p ? '送りました。次に iPadで ゲームを開いた時に、' + (on ? '直ります' : '元に戻ります') : e.nao ? '「合っていた」に直しました' : '';
      return '<li' + (p || busy[k] ? ' class="wt"' : on ? ' class="ok"' : '') + '><div><p class="mq">' + esc(e.q) + '</p>' + (e.w.length ? '<p><span class="sub">お子さんの答え</span> <b>' + e.w.map(esc).join('、') + '</b></p>' : '') + (e.tn.length ? '<p><span class="sub">ヒントの途中で入れた数</span> <b>' + e.tn.map(esc).join('、') + '</b><br><span class="sub">（この数は、まちがいに数えていません' + (e.w.length ? '' : '。直す所はありません') + '）</span></p>' : '') + '<p><span class="sub">ゲームの答え</span> <b>' + esc(e.a) + '</b></p><p class="sub">' + [when(e.t), e.h && 'ヒントを見た', e.os && 'いっしょに解いた', e.fig && '絵や表のある問題', esc(e.pt), e.pg && esc(e.pg) + 'ページ'].filter(Boolean).map(function (s) { return '<span>' + s + '</span>'; }).join(' ') + '</p>' + (st ? '<p class="st">' + st + '</p>' : '') + (err[k] ? '<p class="er" role="alert">' + err[k] + '</p>' : '') + '</div>'
        + (o.full && e.w.length ? '<button data-nao="' + e.t + '" data-on="' + (on ? 0 : 1) + '"' + (busy[k] || full && !p ? ' disabled' : '') + '>' + (on ? '元に戻す' : '合っていた') + '</button>' : '') + '</li>';
    };
    return '<section id="mikaesu"><h2>まちがいになった問題' + (o.name ? '（' + esc(o.name) + '）' : '') + '</h2>' + (o.kids ? '<div class="kids" role="group" aria-label="だれの問題を見るか">' + o.kids + '</div>' : '') + '<p class="sub">この7日間の分です。答えが合っていたのに「ちがう」になった問題は、「合っていた」を押すと、次に iPadで ゲームを開いた時に記録が直ります。漢字やひらがなを書く問題は、この一覧には入りません。</p>' + (o.at ? '<p class="sub">' + esc(o.at) + ' までに、iPadから届いた分を出しています。</p>' : '') + (full ? '<p class="sub">まだ届いていない分が ' + MAX + '問あります。iPadでゲームを開いた後で、続きを直せます。</p>' : '')
      + (l.length ? '<ul class="mk">' + l.slice(0, TP).map(row).join('') + '</ul>' + (l.length > TP ? '<details' + (open ? ' open' : '') + '><summary>あと ' + (l.length - TP) + '問を見る</summary><ul class="mk">' + l.slice(TP).map(row).join('') + '</ul></details>' : '') : '<p>この7日は、ありません。</p>') + '</section>';
  };
  // 押した時。draw＝描き直す
  X.on = function (box, get, draw) {
    box.addEventListener('toggle', function (e) { if (e.target.closest && e.target.closest('#mikaesu')) open = e.target.open; }, true);
    box.addEventListener('click', async function (e) {
      var b = e.target.closest('[data-nao]'), x = b && get(); if (!x) return; var a = x.key.split('|'), t = +b.dataset.nao, on = b.dataset.on === '1', k = x.key + ':' + t, now = Date.now(), id = 'r' + now.toString(36) + Math.random().toString(36).slice(2, 7), g = [{ id: id, l: [{ dev: a[0], sig: sig(a[1], t, on, now) }] }]; if (busy[k]) return;
      busy[k] = 1; delete err[k]; draw();
      try { try { await Hikae.call('enSend', g); } catch (y) { if (/KEY_NG|違います|見つかりません/.test(y.message)) throw y; await Hikae.call('enSend', g); } var q = load(); q[k] = on ? now : -now; save(q); }   // 電波のせいなら、1回だけ送り直す（同じ番号なので2回は入らない）
      catch (y) { console.error(y); err[k] = '送れませんでした。電波を確かめて、もう一度押してください。'; } delete busy[k]; draw();
    });
  };
})(typeof window === 'undefined' ? globalThis : window);
