// 字の道場。set は字の表またはそのファイル名、dir は dojo/ まで、v は ?v=…。
// rec は呼び出し元が持ち、変わるたび onRec(rec) に渡す。終了時も同じ記録を返す。
// row＝字の表の何番目の行か。pay(種類)＝ごほうびが付いた時（'kaku' 書けた／'ren' 練習）、coin()＝今のコイン、fin＝全部そろったら自分で閉じる。
// 線は KanjiVG © Ulrich Apel, CC BY-SA 3.0（data/kana.json の by 参照）。
(function () {
  'use strict';
  const css = `
.jid-root,.jid-root *{box-sizing:border-box}
.jid-root{position:absolute;inset:0;overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;background:#c9844b center top/cover;color:#482512;font-weight:700;text-align:center;--wood:repeating-linear-gradient(176deg,#ffffff09 0 2px,transparent 3px 8px,#71260007 9px 10px,transparent 11px 16px),linear-gradient(#ab5927,#7d3716)}
.jid-root button{position:relative;cursor:pointer;min-width:0;min-height:56px;font:inherit;font-size:clamp(17px,2.7vmin,25px);line-height:1.2;white-space:nowrap;color:#4e2814;padding:4px 10px;border-radius:14px;border:2px solid #683412;background:linear-gradient(#fffbed,#ffe0a6);box-shadow:inset 0 3px #fff9,0 4px #6b3014,0 7px 8px #45200750}
.jid-root button:active{box-shadow:inset 0 3px 6px #60290870}
.jid-root button:disabled{cursor:default;color:#785331;background:#e9cc9e}
.jid-root button:focus-visible{outline:4px solid #255690;outline-offset:3px}
.jid-root img{pointer-events:none;object-fit:contain}
.jid-home,.jid-work{height:100%;padding:clamp(10px,2vmin,22px);display:grid;justify-items:center;align-items:center}
.jid-home{grid-template-rows:auto auto minmax(0,1fr) auto;gap:1.5vmin;padding-bottom:7vh}
.jid-bar{width:100%;display:flex;align-items:center;justify-content:space-between}
.jid-purse,.jid-caption{font-size:clamp(15px,2.7vmin,24px);color:#fff4ce;background:var(--wood);border:2px solid #60280c;border-radius:12px;padding:.4em .7em;box-shadow:inset 0 2px #ebaa60,0 4px 6px #42190052;text-shadow:0 2px #60280c;white-space:nowrap}
.jid-home h1{margin:0;padding:.18em .7em;font-size:min(6vw,4.2vh,42px);line-height:1.25;letter-spacing:.06em;color:#fff4ce;background:var(--wood);border:2px solid #60280c;border-radius:12px;box-shadow:inset 0 2px #ebaa60,0 4px 6px #42190052;text-shadow:0 2px #60280c}
.jid-scene{width:min(100%,1000px);height:100%;min-height:0;display:grid;grid-template-columns:25% 50% 25%;grid-template-rows:100%;align-items:center}
.jid-kid,.jid-teacher{width:100%;height:100%;min-height:0;object-position:center bottom;align-self:end;filter:drop-shadow(0 7px 4px #52230944)}
.jid-scene .jid-kid{height:87%}
.jid-scroll{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;justify-self:center;width:min(100%,49vh);aspect-ratio:1.4;filter:drop-shadow(0 9px 5px #59240059);font-size:min(3.1vw,3.1vh,31px);line-height:1.5}
.jid-scroll:before{content:"";position:absolute;inset:10%;background:#ffefd2;z-index:-2}
.jid-scroll img{position:absolute;width:100%;height:100%;object-fit:fill;z-index:-1}
.jid-scroll strong{color:#ac3219;font-size:1.32em;white-space:nowrap}
.jid-scroll small{font-size:.8em;white-space:nowrap}
.jid-rack{display:grid;position:relative;width:min(95%,960px);grid-template-columns:repeat(5,1fr);gap:min(1.6vw,20px);padding:0 1.4vw}
.jid-rack:after{content:"";position:absolute;z-index:1;bottom:-1.8vh;left:0;right:0;height:2vh;background:var(--wood);border:2px solid #733515;border-top:4px solid #ecaa58;border-radius:5px;box-shadow:0 8px 10px #4c1d0077;pointer-events:none}
.jid-root .jid-tile{display:flex;flex-direction:column;align-items:center;justify-content:center;height:min(32vh,26vw,274px);padding:2px 0 6px;background:linear-gradient(90deg,#ebc28c,#fff4d9 12%,#fff9e6 72%,#f2d39c);border:clamp(3px,.65vmin,7px) solid #89451c;border-radius:14px 14px 6px 6px;box-shadow:inset 0 0 8px #ac602585,0 -2px #e69d53,0 6px 9px #562407b0}
.jid-tile span{font-size:min(5vw,7vh,55px);line-height:1.2}
.jid-tile svg{height:56%;max-width:100%;stroke:#ac8b69}
.jid-tile small{color:#ae3516;font-size:min(2.3vw,2.9vh,22px);height:1.25em}
.jid-tile[data-level="1"] svg{stroke:#502915}
.jid-root .jid-masu{stroke:#c9a67c;stroke-width:2;stroke-dasharray:5 5}
.jid-root .jid-tile[data-level="2"]{background:linear-gradient(125deg,#f39a0e,#fff9b3 34%,#ffc734 66%,#ffec7b);border-color:#a7570d}
.jid-tile[data-level="2"] svg{stroke:#96420a}
.jid-tile small img{height:100%}
.jid-tile.jid-today{box-shadow:inset 0 0 8px #ac602585,0 0 10px 3px #fffdf4;animation:jid-shine 1.4s ease-in-out 3}
@keyframes jid-shine{50%{filter:brightness(1.14)}}
.jid-point{position:absolute;top:65%;left:50%;width:clamp(60px,11vmin,100px);transform:translateX(-40%);z-index:2;animation:jid-tap 1.1s ease-in-out infinite}
@keyframes jid-tap{50%{transform:translate(-40%,-12%)}}
.jid-work{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr) auto auto auto;gap:clamp(8px,1.8vmin,20px);padding-bottom:max(3vh,24px)}
.jid-work .jid-quit{justify-self:start;grid-area:1/1}
.jid-caption{grid-area:1/1;justify-self:end}
.jid-prompt{display:grid;grid-template-columns:1fr auto 1fr;grid-template-rows:100%;align-items:center;width:min(100%,640px);height:100%;min-height:0;gap:1vw}
.jid-prompt .jid-kid{height:88%}
.jid-root .jid-voice{border-radius:25%;padding:.12em .21em;font-size:min(16vw,10vh,100px);background:linear-gradient(#fffefa,#ffedc2);border:3px solid #834318}
.jid-voice small{position:absolute;right:-.3em;top:-.3em;font-size:max(.36em,20px);line-height:1;padding:.18em;border-radius:50%;background:#fff8e6;border:2px solid #834318}
.jid-voice{display:flex;flex-direction:column;align-items:center;justify-content:center}
.jid-voice span{display:flex;align-items:center;gap:.1em;font-size:.34em;line-height:1.1;padding-bottom:.25em}
.jid-voice span i{width:1.05em;height:1.05em;border:.1em dashed #b13716;border-radius:.15em}
.jid-root .jid-tile small{font-size:min(3.1vw,3.6vh,28px)}
.jid-han{display:inline-block;width:1.15em;height:1.15em;line-height:1.15em;margin:0 .08em;vertical-align:top;font-weight:400}
b.jid-han{color:#fff3e0;background:radial-gradient(circle at 35% 30%,#e0533a,#b52a1c);border-radius:50%;text-align:center;box-shadow:0 1px 2px #6b1a0c80}
i.jid-han{border:2px dashed #c79a6b;border-radius:50%}
.jid-paper{position:relative;width:min(90vw,53vh,570px);aspect-ratio:1;background:#fffaf0;box-shadow:inset 0 0 24px #ce93483b,0 0 0 3px #58290e,0 0 0 8px #d18643,0 0 0 11px #71320f,0 15px 16px #56220c99;border-radius:5px;margin:13px;touch-action:none}
.jid-pad{display:block;width:100%;height:100%;touch-action:none;cursor:crosshair}
.jid-root svg{fill:none;stroke-width:6;stroke-linecap:round;stroke-linejoin:round}
.jid-ink{stroke:#2b2023}
.jid-model{stroke:#b13716}
.jid-guide{stroke:#c7b69d;stroke-width:8}
.jid-dots{fill:#a58a6c}
.jid-hand.jid-koko{animation:jid-koko 1.2s ease-in-out infinite}
@keyframes jid-koko{50%{transform:translate(-40%,3%)}}
.jid-hand{position:absolute;width:23%;transform:translate(-40%,-9%);pointer-events:none;filter:drop-shadow(1px 3px 2px #35200e50)}
.jid-tools{display:grid;grid-template-columns:1fr .85fr 1.12fr;gap:clamp(7px,1.5vmin,16px);width:min(100%,660px)}
.jid-tools button{height:clamp(56px,8.2vh,82px);padding:2px}
.jid-root .jid-submit:enabled{color:white;background:linear-gradient(#e26326,#b43610);text-shadow:0 2px #94300a}
.jid-submit .jid-point{top:36%;left:78%;width:clamp(48px,8vmin,72px)}
.jid-note{height:1.5em;color:#fff5de;text-shadow:0 2px 3px #512309;font-size:clamp(17px,3vmin,26px)}
.jid-me{transform:scale(1.3);transform-origin:50% 92%}
.jid-uchi .jid-quit{margin-left:max(70px,calc(80px - 2vmin))}
.jid-still *{animation:none!important}
@media(max-width:560px) and (orientation:portrait){
 .jid-home{padding-bottom:6vh;gap:2.4vh}
 .jid-rack{grid-template-columns:repeat(6,1fr);gap:2vh 3vw;padding:0 1vw}
 .jid-root .jid-tile{grid-column:span 2;height:min(20vh,41vw)}
 .jid-tile:nth-child(4){grid-column:2/span 2}
 .jid-tile span{font-size:min(8vw,4.4vh)}
 .jid-root .jid-tile small{font-size:min(5vw,2.6vh)}
 .jid-scroll{font-size:3.45vw}
 .jid-scene{grid-template-columns:21% 58% 21%}
 .jid-prompt{height:min(100%,39vw)}
 .jid-tools button{font-size:16px}
 .jid-work{gap:1.4vh}
}
@media(orientation:landscape){
 .jid-work{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;gap:1.6vmin;padding:3vmin}
 .jid-paper{grid-area:1/2/4/3;width:min(49vw,85vh,620px)}
 .jid-prompt{display:contents}
 .jid-prompt .jid-kid{grid-area:3/1;width:90%;height:32vh}
 .jid-prompt .jid-teacher{grid-area:1/3/3/4;height:min(32vh,27vw);align-self:center}
 .jid-root .jid-voice{grid-area:2/1;font-size:min(10vw,15vh,110px)}
 .jid-caption{grid-area:1/1;margin-top:69px;justify-self:center;max-width:100%;font-size:min(2.4vw,3.5vh);padding:.36em .45em}
 .jid-work .jid-quit{align-self:start}
 .jid-tools{grid-area:3/3;grid-template-columns:1fr;align-self:end;gap:clamp(9px,2vh,20px);max-width:220px}
 .jid-tools button{height:clamp(56px,9vh,84px);font-size:min(3vw,4.5vh,26px)}
 .jid-note{grid-area:2/3;align-self:end;font-size:min(1.85vw,3.2vh);white-space:nowrap}
 .jid-submit .jid-point{top:40%;left:76%}
}
@media(max-height:480px) and (orientation:landscape){
 .jid-home{gap:1vh;padding-bottom:6vh}
 .jid-home h1{grid-area:1/1;font-size:2.9vw;pointer-events:none;margin-right:12vw}
 .jid-home .jid-bar{grid-area:1/1}
 .jid-home{grid-template-rows:auto 1fr auto}
 .jid-scene{width:62vw}
 .jid-scroll{width:49vh;font-size:3.4vh}
 .jid-tile span{font-size:6vh}
 .jid-root .jid-tile small{font-size:4.2vh}
 .jid-root .jid-tile{height:32vh}
 .jid-scroll small{font-size:.85em}
 .jid-rack{width:87%}
 .jid-paper{width:min(47vw,85vh)}
 .jid-root .jid-voice{font-size:11vh}
 .jid-caption{margin-top:63px}
 .jid-note{font-size:1.9vw;white-space:nowrap}
 .jid-work{padding:10px;gap:5px}
 .jid-prompt .jid-teacher{height:30vh;align-self:start}
 .jid-submit .jid-point{top:30%}
 .jid-uchi .jid-work .jid-quit{font-size:15px;padding:.5em .45em;white-space:nowrap}
 .jid-uchi .jid-work .jid-voice{margin-top:10px}
}
`;

  let current, hold = null;
  function close() {
    if (current) current();
  }

  // write.js と同じ 109 四方の座標で、隣り合う点の中間を通す。
  function curve(line) {
    let d = 'M' + line[0].join(' ');
    for (let i = 1; i < line.length - 1; i++) {
      const [x, y] = line[i], next = line[i + 1];
      d += 'Q' + x + ' ' + y + ' ' + (x + next[0]) / 2 + ' ' + (y + next[1]) / 2;
    }
    return d + (line.length === 1 ? 'l.1 0' : 'L' + line[line.length - 1].join(' '));
  }
  function paths(lines) {
    return lines.map(l => '<path d="' + curve(l) + '"/>').join('');
  }
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // なぞるときに限り、書き出しと進む向きを見る。短い点も逆向きを見分ける。
  function follows(line, sample) {
    if (distance(line[0], sample[0]) > 22) return false;
    const a = Kanji.even(line, 12), b = Kanji.even(sample, 12);
    const gap = points => points.reduce((sum, p, i) => sum + distance(p, b[i]), 0);
    const forward = gap(a);
    return forward < 12 * 20 && forward < gap(a.reverse());
  }

  function play(o) {
    close();
    const url = name => (o.dir || '') + name + (o.v || '');
    const rec = o.rec || {};
    // 開いたまま朝になる事があるので、日付は 一覧を出す時・書けた時に 毎回聞き直す（古い日のままだと、同じ朝の2回で金色になる）
    const date = () => String((typeof o.day === 'function' ? o.day() : o.day) ?? new Date().toDateString());
    let day = date();
    const saki = new Set();   // 今回「もどる」で はなれた字。一覧の指は、ほかの字を先にさす
    rec.letters ||= {};
    rec.coin ||= 0;
    rec.xp ||= 0;
    const root = document.createElement('section');
    root.className = 'jid-root' + (o.still ? ' jid-still' : '') + (o.home ? ' jid-uchi' : '');   // home＝左上に ゲームの「ホーム」がある
    o.box.replaceChildren(root);
    const $ = q => root.querySelector(q);
    const life = new AbortController();
    let screen, timer, frame, cancelVoice, set, chars, rivals;
    // 止める（ホームの確かめ・休けいなど）：時計と、先へ進む予約を止める。動くお手本は その場で止まる
    const holds = new Set();
    let since = 0, lost = 0, kept = null;
    const clock = () => (holds.size ? since : performance.now()) - lost;
    function later(fn, ms) {
      kept = null;
      timer = setTimeout(() => { if (holds.size) kept = fn; else fn(); }, ms);
    }
    hold = (key, on) => {
      const was = holds.size;
      if (on) holds.add(key); else holds.delete(key);
      if (!was && holds.size) { since = performance.now(); quiet(); }
      if (was && !holds.size) { lost += performance.now() - since; const fn = kept; kept = null; if (fn) fn(); }
    };
    const image = name => url('img/' + name + '.webp');
    const save = () => { if (o.onRec) o.onRec(rec); };
    function quiet() {
      if (!cancelVoice) return;
      try { cancelVoice(); } catch (_) {}
      cancelVoice = null;
    }
    function sound(key) {
      try { if (o.sound) Promise.resolve(o.sound(key)).catch(() => {}); } catch (_) {}
    }
    function say(text) {
      quiet();
      if (!o.say) return;
      try {
        cancelVoice = () => o.say.cancel ? o.say.cancel() : window.speechSynthesis?.cancel();
        const result = o.say(text);
        if (typeof result === 'function') cancelVoice = result;
        else Promise.resolve(result).catch(() => {});
      } catch (_) {}
    }
    function clearScreen() {
      screen?.abort();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      kept = null;
      quiet();
    }
    function show(name, html) {
      clearScreen();
      screen = new AbortController();
      root.dataset.step = name;
      root.innerHTML = html;
    }
    function listen(el, event, fn) {
      el.addEventListener(event, fn, {signal:screen.signal});
    }
    function img(name, cls) {
      return '<img class="jid-' + cls + '" alt="" src="' + image(name) + '">';
    }
    const quit = '<button class="jid-quit">🚪 やめる</button>';
    // かくす字が、言葉の中に見えないようにする（が・ぎ なども か・き と同じに見る）
    const plain = t => t.normalize('NFD').replace(/[\u3099\u309a]/g, '');
    const mieru = (t, l) => l.some(c => plain(t).includes(c));
    const point = '<img class="jid-point" alt="" src="' + url('../img/shizu/yubi.webp') + '">';
    const kid = happy => o.me ? '<img class="jid-kid jid-me" alt="" src="' + (happy ? o.me.joy : o.me.idle) + '">' : img(happy ? 'ko_joy' : 'ko_idle', 'kid');
    const teacher = happy => img(happy ? 'sen_joy' : 'sen_idle', 'teacher');
    function word(item) {
      return item.kotoba[0];
    }
    function home(result) {
      rec.at = null;
      day = date();
      const list = set.list, records = rec.letters;
      const remaining = list.filter(x => !records[x.s]?.clear).length;
      const next = list.find(x => records[x.s]?.first && !records[x.s].clear && records[x.s].last !== day)
        || list.find(x => !records[x.s]?.first && !saki.has(x.s)) || list.find(x => !records[x.s]?.first);
      // まだの字と、別の日の確かめを待つ字は、題や巻き物の言葉の中にも出さない（「あぎょう」の あ、「どうじょう」の う など）
      const kakure = list.map(x => x.s).filter(c => !records[c]?.clear && records[c]?.last !== day);
      const jika = (t, e) => mieru(t, kakure) ? e : t;
      const joy = !!result || !remaining;
      const tiles = list.map((x, i) => {
        const r = records[x.s], level = r?.clear ? 2 : r?.first ? 1 : 0;
        const mark = level === 2 ? img('maki', 'prize') : level === 1 ? '<b class="jid-han">✿</b><i class="jid-han"></i>' : '<i class="jid-han"></i><i class="jid-han"></i>';
        return '<button class="jid-tile' + (r?.last === day ? ' jid-today' : '') +
          '" data-index="' + i + '" data-level="' + level + '" aria-label="' + x.s + ' ' +
          (level === 2 ? 'できた' : level ? 'はんこ ひとつ' : '') + '"><span>' + word(x).e + '</span>' +
          // まだの字と、別の日の確かめを待つ字は、ますだけ見せる（一覧で見てすぐ写すと、覚えたかが分からない）
          '<svg viewBox="0 0 109 109">' + (level === 2 || r?.last === day ? paths(chars[x.s].s) : '<path class="jid-masu" d="M8 8H101V101H8ZM54 8V101M8 54H101"/>') + '</svg><small>' + mark +
          '</small>' + (!result && next === x ? point : '') + '</button>';
      }).join('');
      // はんこは1字に2つ（別の日に1つずつ）。1つ書けるたびに、残りの数が必ずへる。
      const left = list.reduce((n, x) => n + (records[x.s]?.clear ? 0 : records[x.s]?.first ? 1 : 2), 0);
      const han = '<b class="jid-han">✿</b> ';
      const message = !remaining ? set.group + 'の わざ' : !next ? 'きょうの ぶん できた！' : kakure.some(c => 'あとこ'.includes(c)) ? han + '× ' + left : 'あと ' + han + left + 'こ！';
      show('home', '<div class="jid-home"><div class="jid-bar">' + quit +
        '<div class="jid-purse">🪙 ' + (o.coin ? o.coin() : rec.coin + '　🌱 けいけんち ' + rec.xp) + '</div></div>' +
        '<h1>' + jika(set.title, '✏️ 🥋') + '</h1><div class="jid-scene">' + kid(joy) +
        '<div class="jid-scroll">' + img('hiraku', 'roll') +
        (remaining ? '<b>' + jika(set.group, word(list[0]).e + ' 〜 ' + word(list[list.length - 1]).e) + '</b>' : '') +
        '<strong>' + message + '</strong>' + (result ? '<small>' + result.map(t => jika(t, '💮')).join('<br>') + '</small>' : '') +
        '</div>' + teacher(joy) + '</div><div class="jid-rack">' + tiles + '</div></div>');
      if (result && !remaining && o.fin) later(close, 2600);
      if (result) say(remaining ? result[0] : message);
      listen($('.jid-rack'), 'click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        sound('tap');
        const item = list[b.dataset.index];
        rec.at = {s:item.s, day, step:'try', misses:0, ink:[]};
        save();
        write(item);
      });
    }

    // 一回の選択で一字。初めて自力で読める形になった日を残す。
    function passed(s) {
      day = date();
      const r = rec.letters[s] ||= {};
      const fresh = r.last !== day, coin = r.practice === day ? 2 : 3;   // 1字1日に 合わせて3枚。先に練習でもらった1枚は引く
      if (!r.first) r.first = day;
      else if (r.first !== day) r.clear = true;
      r.last = day;
      if (fresh) {
        rec.coin += coin;
        rec.xp += 5;
        o.pay?.('kaku', coin);
      }
      rec.at = null;
      save();
      sound('get');
      home([r.clear ? 'かんせい！' : fresh ? 'いっかいめ できた！' : 'かけた！'].concat(fresh ? '🪙+' + coin + ' 🌱+5' : []));
    }

    function write(item) {
      const a = rec.at, s = item.s, tpl = chars[s].s, hint = word(item);
      a.ink ||= [];
      const step = a.step, demo = step === 'model', trace = step === 'trace';
      const label = {try:'かけるかな', model:'みてね', trace:'なぞってね', dots:'てんを たよりに', free:'かけるかな'};
      let guide = '';
      if (trace || demo) guide = '<g class="jid-' + (trace ? 'guide' : 'model') + '">' + paths(tpl) + '</g>';
      if (step === 'dots') {
        guide = '<g class="jid-dots">' + tpl.map(l => Kanji.even(l, Math.max(3, Math.round(l.reduce((n, p, i) => i ? n + distance(p, l[i - 1]) : 0, 0) / 8)))
          .map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.9"/>').join('')).join('') + '</g>';
      }
      // 「お」の腕試しで「おてほん」が答えにならないようにする。
      // 書く字が、ボタンや札の言葉の中に見えないようにする（か・き・け など）。絵は残るので押せる。
      const kakusu = t => mieru(t, [s]) ? '' : ' ' + t;
      const help = 'おてほん'.includes(s) ? 'みほん' : 'おてほん';
      show(step, '<div class="jid-work"><button class="jid-quit jid-back">⬅' + kakusu('もどる') + '</button><div class="jid-caption">' + (kakusu(label[step]) || '✏️') +
        '</div><div class="jid-prompt">' + kid(false) +
        '<button class="jid-voice" aria-label="きく">' + hint.e + '<small>🔊</small><span>' + hint.w.replace(s, '<i></i>') + '</span></button>' +
        teacher(false) + '</div><div class="jid-paper"><svg class="jid-pad" viewBox="0 0 109 109">' +
        guide + '<g class="jid-ink">' + paths(a.ink) + '</g></svg></div>' +
        '<div class="jid-note" role="status"></div><div class="jid-tools">' +
        '<button class="jid-help">👀 ' + help + '</button><button class="jid-erase">🧽' + kakusu('けす') + '</button>' +
        '<button class="jid-submit">💮' + kakusu('できた') + '</button></div></div>');
      const pad = $('.jid-pad'), ink = $('.jid-ink'), note = $('.jid-note');
      const submit = $('.jid-submit'), erase = $('.jid-erase'), peek = $('.jid-help');
      const speak = () => say(hint.w + 'の ' + s);
      listen($('.jid-voice'), 'click', speak);
      // 「もどる」＝一覧へ。書けない字で行き止まりにしない（はんこと練習の記録は残る）
      listen($('.jid-back'), 'click', () => { sound('tap'); saki.add(s); home(); save(); });
      speak();
      function change(next, misses = 0) {
        Object.assign(a, {step:next, misses, ink:[]});
        save();
        write(item);
      }
      function hand() {
        const h = document.createElement('img');
        h.alt = '';
        h.src = url('../img/shizu/yubi.webp');
        h.className = 'jid-hand';
        $('.jid-paper').append(h);
        return h;
      }
      function place(h, p) {
        h.style.left = p.x / 1.09 + '%';
        h.style.top = p.y / 1.09 + '%';
      }
      if (demo) {
        peek.disabled = erase.disabled = submit.disabled = true;
        const lines = [...root.querySelectorAll('.jid-model path')];
        if (o.still) {
          later(() => change('trace'), 1000);
          return;
        }
        const h = hand();
        for (const path of lines) path.style.visibility = 'hidden';
        function draw(i) {
          const path = lines[i], len = path.getTotalLength(), start = clock();
          path.style.strokeDasharray = len + 1;
          path.style.visibility = '';
          function move() {
            const t = Math.min(1, Math.max(0, clock() - start) / Math.max(600, len * 11));
            path.style.strokeDashoffset = (1 - t) * (len + 1);
            place(h, path.getPointAtLength(t * len));
            if (t < 1) frame = requestAnimationFrame(move);
            else if (i + 1 < lines.length) later(() => draw(i + 1), 220);
            else later(() => change('trace'), 500);
          }
          move();
        }
        draw(0);
        return;
      }

      let cur = {}, pen = 0, locked = false;   // cur＝指の1本ごとの線（js/write.js と同じ持ち方）
      function buttons() {
        erase.disabled = submit.disabled = !a.ink.length;
        submit.querySelector('.jid-point')?.remove();
        if (a.ink.length >= tpl.length) submit.insertAdjacentHTML('beforeend', point);
      }
      function stopHand() {
        cancelAnimationFrame(frame);
        $('.jid-hand')?.remove();
      }
      function prompt() {
        buttons();
        stopHand();
        // まっさらな紙では「ここに かく」を、紙をとんとんする指で伝える。書き始めの場所は教えない（まん中だけ）。
        if (!trace && step !== 'dots' && !a.ink.length) { const k = hand(); k.classList.add('jid-koko'); place(k, {x:54, y:54}); }
        if (!trace || !tpl[a.ink.length]) return;
        const path = $('.jid-guide').children[a.ink.length], h = hand();
        const start = clock(), len = path.getTotalLength();
        function move() {
          const t = Math.max(0, clock() - start) % 2500;
          place(h, path.getPointAtLength(len * Math.min(1, Math.max(0, (t - 500) / 1600))));
          if (!o.still) frame = requestAnimationFrame(move);
        }
        move();
      }
      function clear() {
        cur = {};
        ink.replaceChildren();
        a.ink = [];
        note.textContent = '';
        prompt();
        save();
      }
      function miss() {
        // 腕試しは一度だけ。練習後は二度続いたら一段だけ手がかりを戻す。
        if (step === 'try') return change('model');
        if (++a.misses >= 2) return change({free:'dots', dots:'trace', trace:'model'}[step]);
        clear();
        note.textContent = kakusu('また かけるよ') || '✏️';
      }
      function practiced() {
        locked = true;
        stopHand();
        peek.disabled = erase.disabled = submit.disabled = true;
        submit.querySelector('.jid-point')?.remove();
        day = date();
        const r = rec.letters[s] ||= {}, gift = r.practice !== day && r.last !== day;
        if (gift) { rec.coin++; o.pay?.('ren'); }
        r.practice = day;
        sound('get');
        $('.jid-kid').src = o.me ? o.me.joy : image('ko_joy');
        $('.jid-teacher').src = image('sen_joy');
        note.textContent = (kakusu('れんしゅう できた') || '💮') + (gift ? ' 🪙+1' : '');
        say('れんしゅう できた');
        // ほめている間に閉じても、再開するのは次の段から。
        Object.assign(a, {step:trace ? 'dots' : 'free', misses:0, ink:[]});
        save();
        later(() => write(item), 1300);
      }
      listen(peek, 'click', () => change('model'));
      listen(erase, 'click', clear);
      listen(submit, 'click', () => {
        if (locked || !a.ink.length) return;
        drop();
        if (Kanji.judge(tpl, a.ink, rivals).g === 'miss') return miss();
        if (trace || step === 'dots') return practiced();
        passed(s);
      });

      function at(e) {
        const r = pad.getBoundingClientRect();
        return [(e.clientX - r.left) * 109 / r.width, (e.clientY - r.top) * 109 / r.height];
      }
      const span = l => Math.max(...[0, 1].map(k => Math.max(...l.map(p => p[k])) - Math.min(...l.map(p => p[k]))));
      // まだ決まっていない線を捨てる（向きが変わった・画面がかくれた・手のひら）
      function drop(id) {
        for (const k of id === undefined ? Object.keys(cur) : [id]) {
          cur[k]?.path.remove();
          delete cur[k];
        }
      }
      // 1画を決める。書いた線がますに入ったら true
      function commit(id) {
        const c = cur[id];
        if (!c) return;
        delete cur[id];
        if (c.palm || c.line.length < 2) c.path.remove();
        else if (trace && (a.ink.length >= tpl.length || !follows(c.line, tpl[a.ink.length]))) {
          c.path.remove();
          if (a.ink.length < tpl.length && ++a.misses >= 2) return change('model');
        } else {
          a.ink.push(c.line);
          if (trace) a.misses = 0;
        }
        if (Object.values(cur).some(x => !x.palm)) buttons();
        else prompt();
        save();
      }
      listen(pad, 'pointerdown', e => {
        if (locked || holds.size || e.button !== 0) return;
        e.preventDefault();
        if (e.pointerType === 'pen') { if (!pen) drop(); pen = Date.now(); }
        else if (pen && Date.now() - pen < 5000 && e.pointerType === 'touch') return;   // ペンの間は、ついた手を無視する
        // 1本目の指が来た＝前の指は、もう全部はなれている。「はなした」が届かなかった線は捨てる
        if (e.isPrimary) for (const k of Object.keys(cur)) if (cur[k].kind === e.pointerType) drop(k);
        if (trace && a.ink.length >= tpl.length) return;
        stopHand();
        note.textContent = '';
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        cur[e.pointerId] = {line:[at(e)], path, kind:e.pointerType};
        ink.append(path);
        try { pad.setPointerCapture(e.pointerId); } catch (_) {}
      });
      function move(e) {
        const c = cur[e.pointerId];
        if (!c) return;
        if (c.kind === 'pen') pen = Date.now();
        const l = c.line;
        for (const x of (e.getCoalescedEvents?.() || []).concat(e)) {
          const p = at(x);
          if (distance(p, l[l.length - 1]) > .7) l.push(p);
        }
        c.path.setAttribute('d', curve(l));
        // 1本が動いている間、じっとしている物は手のひら
        if (!c.big && span(l) > 10) {
          c.big = true;
          for (const x of Object.values(cur)) if (x !== c && span(x.line) < 5) { x.palm = true; x.path.style.display = 'none'; }
        }
      }
      listen(pad, 'pointermove', move);
      listen(pad, 'pointerup', e => { move(e); commit(e.pointerId); });
      for (const event of ['pointercancel','lostpointercapture']) listen(pad, event, e => { if (cur[e.pointerId]) { drop(e.pointerId); if (!Object.keys(cur).length) prompt(); } });
      // 向きが変わると ますの大きさも変わる。途中の1画だけ捨てて、書けた線は残す
      const break1 = () => { if (Object.keys(cur).length) { drop(); prompt(); } };
      listen(window, 'resize', break1);
      listen(document, 'visibilitychange', break1);
      prompt();
    }

    async function load(file) {
      const response = await fetch(url(file), {signal:life.signal});
      if (!response.ok) throw new Error(file + ' ' + response.status);
      return response.json();
    }
    async function start() {
      if (!document.getElementById('jid-css')) {
        const style = document.createElement('style');
        style.id = 'jid-css';
        style.textContent = css;
        document.head.append(style);
      }
      root.style.backgroundImage = 'url("' + image('haikei') + '")';
      root.addEventListener('error', e => {
        if (e.target.tagName === 'IMG') e.target.style.visibility = 'hidden';
      }, {capture:true, signal:life.signal});
      root.addEventListener('click', e => {
        if (e.target.closest('.jid-quit:not(.jid-back)')) close();
      }, {signal:life.signal});
      show('loading', '<div class="jid-home">' + quit + '</div>');
      set = typeof o.set === 'object' ? o.set : await load(o.set || 'ji_hira.json');
      if (set.rows) set = Object.assign({}, set, set.rows[o.row || 0]);
      const data = await load(set.source || '../data/kana.json');
      if (life.signal.aborted) return;
      chars = set.kanji ? Kanji.load(data) : Kanji.kana(data).ch;
      rivals = Object.values(chars).map(x => x.s);
      const item = rec.at?.day === day && set.list.find(x => x.s === rec.at.s);
      if (item) write(item);
      else home();
    }
    return new Promise((resolve, reject) => {
      current = function () {
        current = hold = null;
        life.abort();
        clearScreen();
        root.remove();
        resolve(rec);
      };
      start().catch(e => {
        if (life.signal.aborted) return;
        reject(e);
        close();
      });
    });
  }
  // pause(名前, true/false)：ゲームの ほかの窓が出ている間、止める
  window.JiDojo = {play, close, pause:(key, on) => { if (hold) hold(key, on); }};
})();
