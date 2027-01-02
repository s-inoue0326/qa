// 自分の土地：ブロックを置いて、自分の家を作って、中を歩く。負けも時間の制限も無い。計算は core.js、絵は view.js、歩く部分は ../js/aruku3d.js
//   外の広い世界：soto: { gift: { 土地: 材料の名前 }, foes: function (土地) { return [{ id, img }]; }, has: function (土地) 宝箱に中身があるか, open: function (土地) → { k, n }, fight: true, calm: 戦う前に聞く }、at: { x, y, z, yaw } 外から始める、got: { k, n } 戦いでもらった物。モンスターに触れると閉じて、open の答えが { fight: id, b: 土地, at } になる
//   特別な材料：have に { 名前: 数 }（core.js の zai の物）、next: 次の箱 { k, n, per, on }、news: 新しくとどいた時 true、town.gift(渡すか) → 注文のお礼 { k, n }、town.day＝今日
//   町（家のまわり）：town: { d: 前の記録, power: C.machi(s)（引き継ぎ用）, tane: 正解総数を返す関数, rule: R.machi, lv: 0〜4, people: function (名前) { return { idle, joy }; }, onSave: function (d) {} }。無ければ町は出ない。計算は machi.js
//   Tochi.open({ data: 前の記録（無ければ null）, have: 家具屋で買った数 { 名前: 数 }（core.js の buy の物。渡さなければ全部いくつでも）, old: 1つ前に かたづけた土地, pal: 仲間の絵 { idle, joy, flip }, onOld: かたづける前の土地を残す関数, onRest: ベッドで休む時の関数（言葉を返す）, small: 5・6さいか, still, who: 歩く人（asobu/aruku/w_<名前>.glb の名前）, onSave: function (記録の文字) {} }).then(function () { もどった })
// 保存は onSave を呼ぶだけ（変えて0.4秒後と、閉じる時・画面を隠した時）。あそぶページの Sound・Bgm・Pad・Ruby・Yomi があれば使う
(function (root) {
  'use strict';
  var ME = document.currentScript, BASE = (ME && ME.src || '').replace(/[^/]*$/, ''), VER = (ME && (ME.src.match(/\?.*$/) || [''])[0]) || '';
  function F(s) { var on = !root.Ruby || root.Ruby.on !== false; return String(s).replace(/([一-龥々]+)《([^》]+)》/g, on ? '<ruby>$1<rt>$2</rt></ruby>' : '$1'); }
  function kana(s) { return String(s).replace(/<b class="tc-hue"[^>]*><\/b>/g, '').replace(/[一-龥々]+《([^》]+)》/g, '$1').replace(/<[^>]*>/g, ''); }
  function script(u, k) { return root[k] ? Promise.resolve() : new Promise(function (ok, ng) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = function () { s.remove(); ng(new Error('読めない: ' + u)); }; document.head.appendChild(s); }); }
  function css() { if (document.getElementById('tc-css')) return Promise.resolve(); return new Promise(function (ok, ng) { var l = document.createElement('link'); l.id = 'tc-css'; l.rel = 'stylesheet'; l.href = BASE + 'tochi.css' + VER; l.onload = ok; l.onerror = function () { l.remove(); ng(new Error('tochi.css')); }; document.head.appendChild(l); }); }
  function parts() { return Promise.all([css(), script(BASE + '../../game/gm3d_lib.js', 'GM_THREE'), script(BASE + '../js/aruku3d.js' + VER, 'Aruku3D').catch(function (e) { console.error(e); }), script(BASE + '../js/nakama3d.js' + VER, 'Nakama3d'), script(BASE + 'core.js' + VER, 'TochiCore').then(function () { return Promise.all([script(BASE + 'view.js' + VER, 'TochiView'), script(BASE + 'buroko.js' + VER, 'TochiBuro').catch(function (e) { console.error(e); }), script(BASE + 'machi.js' + VER, 'TochiMachi'), script(BASE + 'monster_house.js' + VER, 'TochiMonsterHouse'), script(BASE + 'matome.js' + VER, 'TochiMatome'), script(BASE + 'chika.js' + VER, 'TochiChika').catch(function (e) { console.error(e); }), script(BASE + 'noriba.js' + VER, 'TochiNoriba').catch(function (e) { console.error(e); }), script(BASE + 'yuku.js' + VER, 'TochiYuku').then(function () { return script(BASE + 'tabi.js' + VER, 'TochiTabi'); }).catch(function (e) { console.error(e); }), script(BASE + 'naka.js' + VER, 'TochiNaka').catch(function (e) { console.error(e); }).then(function () { return Promise.all([script(BASE + 'umi.js' + VER, 'TochiUmi').catch(function (e) { console.error(e); }), script(BASE + 'umiie.js' + VER, 'TochiUmiie').catch(function (e) { console.error(e); })]); }).then(function () { return script(BASE + 'soto.js' + VER, 'TochiSoto'); }).catch(function (e) { console.error(e); })]); })]); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ic(p, o) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"' + (o || '') + '>' + p + '</svg>'; }
  var I = {
    kai: ic('<path d="M12 20C6 17 3 12 4 7c3-3 13-3 16 0 1 5-2 10-8 13z" fill="#ffb3cf"/><path d="M12 20V5M12 20L7.500 5.700M12 20l4.500-14.300"/>'),
    light: ic('<path d="M9 21h6M9.500 18h5"/><path d="M12 3a6 6 0 0 0-3.500 10.900V15h7v-1.100A6 6 0 0 0 12 3z" fill="#ffe27a"/>'),
    yomi: ic('<path d="M4 9.5v5h3.500L12 18.500v-13L7.500 9.500z" fill="#ffd84d"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'),
    cam: ic('<path d="M3 7.500h4l2-3h6l2 3h4v12H3z" fill="#fff"/><circle cx="12" cy="13" r="3.600"/>'),
    atsu: ic('<path d="M3 13.500l6-3 6 3v6l-6 3-6-3z" fill="#ffb84d"/><path d="M3 13.500l6 3 6-3M9 16.500v6M18 2v8M14 6h8"/>'),
    put: ic('<path d="M12 9.5l7 3.6v5.6l-7 3.6-7-3.6v-5.6z" fill="#ffb84d"/><path d="M5 13.1l7 3.6 7-3.6M12 16.7v5.6"/><path d="M12 1.5v5M9.6 4.4L12 6.8l2.4-2.4"/>'),
    many: ic('<path d="M3 14h6v6H3zM9 14h6v6H9zM15 14h6v6h-6zM3 8h6v6H3zM9 8h6v6H9z" fill="#ffb84d"/><path d="M18 3v7M14.500 6.500h7"/>'),
    cut: ic('<path d="M13.5 9.5L4 19l2 2 9.5-9.5" fill="#c98a4b"/><path d="M8 4c5-2 10 1 13 9-3-3-6-4.5-8.5-4.5z" fill="#c3c9d6"/>'),
    map: ic('<path d="M3 6l6-2.500 6 2.500 6-2.500V18l-6 2.500L9 18l-6 2.500z" fill="#c9f0a8"/><path d="M9 3.500V18M15 6v14.500"/>'),
    chest: ic('<path d="M3.500 11V8.500a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4V11z" fill="#ffb84d"/><path d="M3.500 11h17v9h-17z" fill="#c98a4b"/><path d="M10.500 9.500h3v4h-3z" fill="#ffe36e"/>'),
    order: ic('<path d="M5 4.500h14V21H5z" fill="#fff6e4"/><path d="M9 2.500h6v4H9z" fill="#ffb84d"/><path d="M8.500 17v-5l3.500-2.500 3.500 2.500v5z" fill="#ff93c0"/>'),
    town: ic('<path d="M2.500 12L10 5l7.500 7"/><path d="M4.500 11v9h11v-9" fill="#fff6e4"/><path d="M8.500 20v-5h3v5M19 2.500v7M15.500 6h7"/>'), ok: ic('<path d="M4 13l5.500 5.500L20.500 6" stroke-width="3.600"/>'),
    kuru: ic('<path d="M20.500 12a8.500 8.500 0 1 1-3.200-6.600"/><path d="M18 1.500v4.700h-4.700"/>'),
    turn: ic('<path d="M19.5 12a7.5 7.5 0 1 1-2.5-5.600"/><path d="M17.5 2.5v4.5H13"/><path d="M9.5 13l3-3 3 3v3h-6z" fill="#ffb84d"/>'),
    dye: ic('<path d="M14 3.5l6.5 6.5-7 7H7L4 14z" fill="#ff93c0"/><path d="M4 14l3 3M9 8.5l6.5 6.5M4.5 20.5h15"/>'), redo: ic('<path d="M16 4l4.5 4.5L16 13"/><path d="M20 8.5h-9.5a5.5 5.5 0 0 0 0 11H16"/>'), bed: ic('<path d="M3 5v15M3 16h18v4M21 16v-3a3 3 0 0 0-3-3h-7v6" /><circle cx="7" cy="12" r="2" fill="#ffd84d"/>'),
    dome: ic('<path d="M2.500 20a9.500 9.500 0 0 1 19 0z" fill="#a8e8ff"/><path d="M8 20v-5l4-3.500 4 3.500v5z" fill="#ff93c0"/><path d="M3 5c1.500-1.500 3-1.500 4.500 0s3 1.500 4.500 0 3-1.500 4.500 0 3 1.500 4.500 0" stroke="#1f8fd6"/>'),
    eki: ic('<path d="M3 16c1-6 5-9 10-9h8v9z" fill="#fff"/><path d="M4 13.500h17M8.500 9.500V12h4V7.500M2.500 20h19"/>'), kuko: ic('<path d="M21.500 12c-1-2-4-2-6.500-2L10 3H7.500l2 7H6L4 7.500H2.500L4 12l-1.500 4.500H4L6 14h3.500l-2 7H10l5-7c2.500 0 5.500 0 6.500-2z" fill="#fff"/>'), kokoro: ic('<path d="M4 4h16v16H4z" fill="#fff"/><path d="M9 9h6v6H9z" fill="#ffd34a"/>'),
    r: ic('<path d="M5 12h14M13 6l6 6-6 6"/>'), x: ic('<path d="M6 6l12 12M18 6L6 18"/>'), skip: ic('<path d="M4 5.5l7 6.500-7 6.500zM12 5.5l7 6.500-7 6.500z" fill="#ffd84d"/>'),
    undo: ic('<path d="M8 4L3.5 8.5 8 13"/><path d="M4 8.5h9.5a5.5 5.5 0 0 1 0 11H8"/>'),
    walk: ic('<path d="M7 3.5c2.5 0 3.5 2.5 3.200 5.200L9.600 12H6L5 8.200C4.5 5.5 5 3.5 7 3.5zM6.200 14.200h3.300l-.3 2a1.600 1.600 0 0 1-3 0z" fill="currentColor" stroke="none"/><path d="M17 7.5c-2.5 0-3.5 2.5-3.200 5.200l.6 3.300H18l1-3.800c.5-2.700 0-4.700-2-4.700zM17.800 18.200h-3.300l.3 2a1.600 1.600 0 0 0 3 0z" fill="currentColor" stroke="none"/>'),
    moon: ic('<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" fill="#ffd84d"/>'), sun: ic('<circle cx="12" cy="12" r="4.5" fill="#ffb02e"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.700 1.700M17.300 17.300L19 19M19 5l-1.700 1.700M6.700 17.300L5 19"/>'),
    inside: ic('<path d="M4 11.5V20h16v-8.5"/><path d="M4 11.5h16" stroke-dasharray="2 3.400"/><path d="M12 3v5M9.5 5.5L12 3l2.5 2.5"/><rect x="8" y="14.5" width="4" height="5.5" fill="#ffb84d"/>'),
    trash: ic('<path d="M4 6.5h16M9 6V3.5h6V6M6 6.5l1 14h10l1-14M10 10.5v6M14 10.5v6"/>'), l: ic('<path d="M19 12H5M11 6l-6 6 6 6"/>'), r: ic('<path d="M5 12h14M13 6l6 6-6 6"/>'), u: ic('<path d="M12 19V5M6 11l6-6 6 6"/>'), d: ic('<path d="M12 5v14M6 13l6 6 6-6"/>'),
    ccw: ic('<path d="M4.5 12a7.5 7.5 0 1 0 2.5-5.600"/><path d="M6.5 2.5v4.5H11"/>'), cw: ic('<path d="M19.5 12a7.5 7.5 0 1 1-2.5-5.600"/><path d="M17.5 2.5v4.5H13"/>'), plus: ic('<path d="M12 5v14M5 12h14"/>'), minus: ic('<path d="M5 12h14"/>'), home: ic('<path d="M3.5 11.5L12 4l8.5 7.5M6 10v10h12V10"/>')
  };

  // 子の記録に入れるのは「できた」だけ。音声と「わかった」は今の場所を出るまで。
  function guideState(seen, save) {
    var at, mute = {}, voiced = {};
    return {
      enter: function (area) {
        if (area === at) return false;
        at = area; mute = {}; voiced = {};
        return true;
      },
      next: function (items) { return items.find(function (t) { return t && t[1] && !seen['dk_' + t[0]] && !mute[t[0]]; }); },
      skip: function (key) { mute[key] = true; },
      voice: function (key) { if (voiced[key]) return false; voiced[key] = true; return true; },
      done: function (key) {
        key = 'dk_' + key;
        if (seen[key]) return;
        seen[key] = 1; if (save) save();
      }
    };
  }
  // 操作のすぐ上か下、左右、空いている帯の順に探す。
  function guideFit(w, h, bw, bh, target, avoid) {
    var x = (target.left + target.right) / 2, y = (target.top + target.bottom) / 2, best, score = Infinity;
    function test(left, top) {
      left = clamp(left, 6, w - bw - 6); top = clamp(top, 6, h - bh - 6);
      if (avoid.some(function (a) { return a.left < left + bw + 5 && a.right > left - 5 && a.top < top + bh + 5 && a.bottom > top - 5; })) return;
      var d = Math.hypot(left + bw / 2 - x, top + bh / 2 - y);
      if (d < score) { score = d; best = { left: left, top: top }; }
    }
    test(x - bw / 2, target.top - bh - 10); test(x - bw / 2, target.bottom + 10);
    test(target.left - bw - 10, y - bh / 2); test(target.right + 10, y - bh / 2);
    if (!best) avoid.forEach(function (a) {
      [a.top - bh - 7, a.bottom + 7].forEach(function (t) { test(x - bw / 2, t); test(6, t); test(w - bw - 6, t); });
    });
    return best;
  }
  function open(opt) {
    opt = opt || {}; var el = document.createElement('div'), dead = false, finish; el.className = 'tc noruby novb'; el.innerHTML = '<canvas></canvas><div class="tc-load">' + (opt.iri ? '<div class="tc-iri"><img src="' + opt.iri.hole + '" alt=""><i><img src="' + opt.iri.who + '" alt=""></i></div>' : '') + '<span>' + F('読《よ》みこみ中《ちゅう》…') + '</span>' + '</div>'; var T00 = Date.now(); document.body.appendChild(el);
    // 8秒たっても読みこみ中なら「もどる」を出す（通信の返事が来ないと、ずっと この画面のままになるため）
    setTimeout(function () { var l = $('.tc-load'), b; if (dead || !l) return; b = document.createElement('button'); b.innerHTML = I.l + '<b>もどる</b>'; b.onclick = function () { close(); }; l.appendChild(b); }, 8000);
    var $ = function (q) { return el.querySelector(q); }, $$ = function (q) { return [].slice.call(el.querySelectorAll(q)); }, SND = root.Sound, BGM = root.Bgm, field0 = root.Pad ? root.Pad.field : null, song0 = BGM && BGM.want ? BGM.want() : null; if (root.Pad) root.Pad.field = null;
    var C, T3, W, V, ren, scene, cam, raf = 0, last = 0, tool = 'put', grp = 'ie', pick = 9, day = true, cap = 0, A = null, need = 2, saveT = 0, msgT = 0, body = null, lv = 0, slow = 0;
    var RATIO = [1.5, 1.15, 0.85], K = { x: -0.5, y: 1.5, z: 0, a: 0.5, p: 0.72, d: 21 }, G0 = Object.assign({}, K), goal = null;                               // K＝建てる時のカメラ（見ている所・まわり・かたむき・遠さ）
    function snd(k) { if (SND) { SND.unlock(); SND.play(k); } }
    function say(s) { var Y = root.Yomi; if (Y && Y.ok() && (opt.small || Y.auto)) Y.say(kana(s)); }
    var guide = guideState(opt.seen || (opt.seen = {}), opt.saveSeen), card, guideAt = 0, guideTopic;
    function learned(key) {
      guide.done(key);
      if (card && card.dataset.lesson === key) hideGuide();
    }
    function hideGuide() { if (card) card.remove(); card = null; }
    // 出入りはボタンを切り替えるたびに記録する。案内の位置を測り直す間隔とは分ける。
    function guidePlace(area) {
      if (guide.enter(area)) { hideGuide(); guideAt = 0; }
    }
    function aim(x, y) { return { left: x - 14, top: y - 14, right: x + 14, bottom: y + 14 }; }
    function showGuide() {
      if (dead || !W || !ren || deep || busy || going || MT || ride || document.hidden || $('.tc-load') || document.querySelector('body > .ov')) return hideGuide();
      var w = el.clientWidth, h = el.clientHeight, ov = $('.tc-ov'), town = A && el.classList.contains('town');
      var options = [], scope = el;
      if (ov) {
        scope = ov;
        ov.querySelectorAll('[data-guide]').forEach(function (b) { options.push([b.dataset.guide, b, b.dataset.tip, b.dataset.icon]); });
      } else if (editor) {
        scope = $('.tc-r4'); options = editor.lessons();
      } else if (!inside() && (!A || !SO || !SO.out(A.player))) {
        if (town) {
          if (opt.town.monsterHouse && !opt.seen.dk_mhVisit) {
            options.push(['mhVisit', $('.tc-r4open:not([hidden])'), 'まちを つくる から ドームへ いけるよ', 'dome']);
          }
          options.push(['town', $('.tc-r4open:not([hidden])'), 'まちを つくろう', 'town']);
          if (opt.toi && spotT && spotT.job && spotT.k !== 'road') options.push(['sign', $('.tc-act'), 'かんばんで 1もん とこう', 'atsu'], ['finish', opt.seen.dk_sign && $('.tc-act'), 'できるまで といてみよう', 'town']);
          if (!opt.seen.dk_trade && spotT && spotT.i === 'yomi' && canTrade(TM.get(parseInt(spotT.k, 10)))) options.push(['trade', $('.tc-act'), 'はなして こうかんしよう', 'kuru']);
        }
        if (!opt.seen.dk_hit && fieldKids() && BU.hit(A.player)) options.push(['hit', $('.ar-a'), 'ブロックの こを たたこう', 'put']);
        if (!town) {
          if (!opt.seen.dk_block && tool === 'put' && W.rest() > 0) options.push(['block', aim(w / 2, h * 0.52), 'じめんを おして おこう', 'put']);
          options.push(['want', $('.tc-tab .tc-r5box'), 'つぎの はこを えらぼう', 'chest']);
          if (opt.toi) options.push(['gather', $('.tc-br'), 'といて ブロックを あつめよう', 'atsu']);
        }
      }
      var item = guide.next(options.filter(function (a) {
        if (!a[1] || opt.seen['dk_' + a[0]]) return false;
        if (!a[1].getBoundingClientRect) return true;
        var r = a[1].getBoundingClientRect();
        return r.width && r.right > 0 && r.left < w && r.bottom > 0 && r.top < h;
      }));
      if (!item) return hideGuide();
      var key = item[0], button = item[1], text = item[2], rect = button.getBoundingClientRect ? button.getBoundingClientRect() : button;
      if (rect.right <= 0 || rect.left >= w || rect.bottom <= 0 || rect.top >= h || rect.width === 0) return hideGuide();
      if (!card || key !== card.dataset.lesson || text !== guideTopic) {
        hideGuide(); guideTopic = text;
        card = document.createElement('div'); card.className = 'tc-dk'; card.dataset.lesson = key;
        card.innerHTML = '<i><b>👆</b></i>' + (I[item[3]] || I.town) + '<span>' + text + '</span><button aria-label="もういちど きく">🔊</button><button>わかった</button>';
        card.querySelector('button').onclick = function () { if (root.Yomi) root.Yomi.say(text); };
        card.lastChild.onclick = function () { guide.skip(key); hideGuide(); };
        el.appendChild(card);
      }
      // 看板では文と操作の間、満杯の地図では下の空に、案内の高さだけ場所をとる。
      var dock = ov ? ov.hasAttribute('data-job') && h > 480 && ov.querySelector('.c') :
        editor && TM.count() >= TM.rule.limit && scope.querySelector('section');
      if (dock) {
        if (card.nextSibling !== dock) {
          card.style.left = card.style.top = '';
          dock.before(card);
          if (!ov) editor.resize();
        }
        if (button.getBoundingClientRect) rect = button.getBoundingClientRect();
      } else {
        if (card.parentNode !== el) el.appendChild(card);
        var pos = guidePosition(scope, ov, w, h, rect);
        if (!pos) return hideGuide();
        card.style.left = pos.left + 'px'; card.style.top = pos.top + 'px';
      }
      var finger = card.firstChild.getBoundingClientRect();
      var angle = Math.atan2(rect.bottom + rect.top - finger.top - finger.bottom, rect.right + rect.left - finger.left - finger.right);
      card.firstChild.style.transform = 'rotate(' + (angle + Math.PI / 2) + 'rad)';
      if (root.Yomi && root.Yomi.ok() && !root.Yomi.busy() && guide.voice(key)) root.Yomi.say(text);
    }
    function guidePosition(scope, ov, w, h, rect) {
      var avoid = [rect];
      scope.querySelectorAll('button,.tc-ov p,.ar-s,.tc-r4area,.ar-b,.obi,.tc-msg.on,.tc-buro,.tc-machiinfo,.tc-r4 footer,.tc-r4 section,.tc-r4 header').forEach(function (b) {
        if (card.contains(b) || b.hidden || !b.offsetWidth || getComputedStyle(b).visibility === 'hidden') return;
        var r = b.getBoundingClientRect();
        if (r.right > 0 && r.bottom > 0 && r.left < w && r.top < h) avoid.push(r);
      });
      var warn = document.getElementById('warn'); if (warn && warn.offsetWidth) avoid.push(warn.getBoundingClientRect());   // 保存できない時の赤い帯の下には 出さない
      // 左上の「ホーム」・題・太陽神も、よけられる時は よける（よける場所が無ければ 今までどおり出す）
      var more = [document.getElementById('end'), $('.tc-ttl'), $('.ygi.ob'), ov && ov.querySelector('.pc')].filter(function (b) { return b && b.offsetWidth; }).map(function (b) { return b.getBoundingClientRect(); });
      var clear = guideFit(w, h, card.offsetWidth, card.offsetHeight, rect, avoid.concat(more)); if (clear) return clear;
      var bw = card.offsetWidth, bh = card.offsetHeight, pic = ov && ov.querySelector('.pc');
      if (pic) {
        var pos = guideFit(w, h, bw, bh, rect, avoid.concat(pic.getBoundingClientRect()));
        if (pos || ov.hasAttribute('data-job')) return pos;
      }
      return guideFit(w, h, bw, bh, rect, avoid);
    }
    function teachButton(index, key, text, icon) {
      var b = $('.tc-ov [data-i="' + index + '"]');
      if (b) { b.dataset.guide = key; b.dataset.tip = text; b.dataset.icon = icon; }
    }
    var tips = {};
    function first(k) { if (tips[k]) return false; tips[k] = 1; return true; }
    function outsideTip(s, ms) { if (first(s.indexOf('まもっている') >= 0 ? 'guard' : 'area' + kana(s))) msg(s, ms); }
    function msg(s, ms) { var m = $('.tc-msg'); m.innerHTML = F(s); m.classList.add('on'); clearTimeout(msgT); msgT = setTimeout(function () { m.classList.remove('on'); }, ms || 2200); if (opt.small) say(s); }
    // 置いた数を 日ごとに1回分だけ残す（旅の材料を 本当に使っているかを見るため）：[大谷石ぜんぶ, そのうち けずった形, ふつうのブロック]。40日分まで
    function kazu() { var g = opt.tabi && opt.tabi.d && opt.tabi.d.go, n = 0, k = 0, u, l; if (!g || !g.ok) return; RULE.all(LAND).forEach(function (w) { for (var i = 0, a = w.a; i < a.length; i++) { var b = a[i] >> 2; if (b >= 150 && b < 154) { n++; if (b > 150) k++; } } }); u = [n, k, LAND.used()]; g.u = g.u || {}; if (String(g.u[opt.tabi.now]) === String(u)) return; g.u[opt.tabi.now] = u; l = Object.keys(g.u).sort(); while (l.length > 40) delete g.u[l.shift()]; opt.tabi.onSave(opt.tabi.d); }
    function store(now) { clearTimeout(saveT); saveT = 0; if (now && deep === 3) { opt.tabi.d[YK.land.id] = YK.save(); opt.tabi.onSave(opt.tabi.d); } else if (now && deep === 2) opt.umi.ie.onSave(W.pack()); else if (now && deep) opt.chika.onSave(W.pack(), opt.chika.now); else if (now) { if (opt.onSave) opt.onSave(W.pack(), { blocks: W.blocks, kagu: W.kagu }); kazu(); } else saveT = setTimeout(function () { store(true); }, 400); }
    function flush() { if (editor) editor.finish(); if (saveT) store(true); }
    function hid() { if (document.hidden && W) flush(); last = 0; P = {}; need = 2; }

    // 冒険と同じ表示（レベル・HP・太陽神）。歩いている時だけ出す。町のしるし（.tc-q）は、その右へよける
    function obi() { var o = opt.status && opt.status(el, { coin: false }); if (!o) return; el.classList.add('tc-ob'); var f = function () { el.style.setProperty('--ob', o.box.offsetWidth + 8 + 'px'); }; f(); if (root.ResizeObserver) new ResizeObserver(f).observe(o.box); }

    // ---- 画面 ----
    function ui() {
      var t = function (k, n, c) { return '<button data-t="' + k + '" class="' + (c || '') + '">' + I[k] + '<span>' + F(n) + '</span></button>'; }, m = function (k, n) { return '<button data-c="' + k + '" aria-label="' + n + '">' + I[k] + '</button>'; }, h = document.createElement('div'); h.innerHTML =
        '<div class="tc-top"><button data-x="day" aria-label="夜にする"></button><button data-x="in" class="tc-hid" aria-label="中を見る">' + I.inside + '</button>' + '<button data-x="new" class="tc-hid" aria-label="まっさらにする">' + I.trash + '</button>' + '<button data-x="map" aria-label="地図を見る">' + I.map + '</button><button data-x="walk" class="tc-go"></button><button data-x="back">' + I.l + 'もどる</button></div>'
        + '<div class="tc-tool">' + t('put', '置《お》く') + (opt.pool ? t('many', 'まとめて') : '') + t('dye', 'ぬる') + t('cut', 'こわす', 'cut') + t('turn', '向《む》き') + '<button data-x="undo">' + I.undo + '<span>' + F('1つもどす') + '</span></button><button data-x="redo">' + I.redo + '<span>やりなおす</span></button></div><button class="tc-bed go" data-x="rest" hidden>' + I.bed + '<span>' + F('休《やす》む') + '</span></button><button class="tc-bed tc-act" data-x="act" hidden></button><button class="tc-q" data-x="look" hidden></button><button class="tc-q tc-g" data-x="goto" hidden aria-label="町の あいている場所へ行く"></button>'
        + '<div class="tc-ttl">' + I.put + '<span>' + F('家《いえ》を 建《た》てる') + '</span></div><button class="tc-hb" data-x="near" hidden>' + I.home + '<span>' + F(opt.small ? 'いえへ もどる' : '家《いえ》へ もどる') + '</span></button>'
        + '<div class="tc-cam">' + m('ccw', '左へまわす') + m('u', '奥へ') + m('cw', '右へまわす') + m('l', '左へ') + m('home', 'はじめの向き') + m('r', '右へ') + m('minus', '遠く') + m('d', '手前へ') + m('plus', '近く') + '</div>'
        + '<div class="tc-bar"><div class="tc-tab">' + C.GROUPS.map(function (g) { return '<button data-g="' + g.k + '"><i></i>' + F(g.n) + '</button>'; }).join('') + (opt.pool ? '<button class="tc-br" data-x="bricks" aria-label="ブロックを集める"></button>' : '') + '</div><div class="tc-pal"></div></div><div class="tc-msg"></div>';
      if (opt.town) h.insertAdjacentHTML('beforeend', '<div class="tc-r4area" hidden></div><button class="tc-r4open" data-x="makeTown" hidden>' + I.town + F(opt.small ? 'まちを つくる' : '町《まち》を つくる') + '</button>');
      if (opt.chooseBox && opt.town) {
        var box = document.createElement('button'); box.dataset.x = 'box';
        h.querySelector('.tc-tab').appendChild(box); boxIcon(box); el.classList.add('tc-r5');
      }
      while (h.firstChild) el.appendChild(h.firstChild);
      $$('[data-g] i').forEach(function (n, i) { var c = document.createElement('canvas'); c.width = c.height = 56; c.getContext('2d').drawImage(pics[[16, 20, 6, 41, 94][i]], 0, 0, 56, 56); n.appendChild(c); });
      ['pointerdown', 'scroll'].forEach(function (k) { el.addEventListener(k, function () { if (!A) handT = 4; }, { capture: true, passive: true }); });   // 建てる画面：棚を横に動かしている間（指をはなした後の すべりも）は、手が止まったと見ない
      el.addEventListener('click', function () { handT = 4; var a = document.activeElement; if (a && el.contains(a) && a.blur) a.blur(); });   // 跳ぶ（Space・Enter）で、前に押したボタンが もう一度押されないように
      $$('[data-t]').forEach(function (b) { b.addEventListener('click', function () { tool = b.dataset.t; snd('tap'); if (tool === 'many') return many(); less(); if (tool === 'dye' && grp === 'kagu') { grp = 'iro'; pick = 20; pal(); } marks(); say({ put: 'おく', dye: 'ぬる', cut: 'こわす', turn: 'むきを かえる' }[tool]); }); });
      $$('[data-g]').forEach(function (b) { b.addEventListener('click', function () { grp = b.dataset.g; snd('tap'); pal(); marks(); }); });
      $$('[data-x]').forEach(function (b) { b.addEventListener('click', function () { snd('tap'); DO[b.dataset.x](); }); });
      $$('[data-c]').forEach(function (b) { b.addEventListener('pointerdown', function (e) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} held = b.dataset.c; if (held === 'home') { goal = Object.assign({}, G0); held = ''; } need = 2; }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { b.addEventListener(k, function () { if (held) handT = 4; held = ''; }); }); b.addEventListener('contextmenu', function (e) { e.preventDefault(); }); });
      pal(); marks();
    }
    var held = '', pics = {}, RULE = { have: opt.have };
    function photo() {                                                          // 選ぶボタンの絵を、同じ立体から作る
      var s = new T3.Scene(), c = new T3.OrthographicCamera(-0.88, 0.88, 0.88, -0.88, 0.1, 20), n = 112; c.position.set(3.2, 3.3, 4.6); c.lookAt(0, 0, 0); ren.setPixelRatio(1); ren.setSize(n, n, false);
      C.LIST.forEach(function (b) { var g = V.item(b.id); if (b.k === 'oya_arch') { var g2 = V.item(b.id), gg = new T3.Group(); g2.rotation.y = Math.PI; g.position.set(-0.33, 0, 0.1); g2.position.set(0.33, 0, 0.1); g.scale.setScalar(0.66); g2.scale.setScalar(0.66); gg.rotation.y = 0.35; gg.add(g, g2); g = gg; }   /* 2つ ならべると 門になる絵 */ s.add(g); ren.render(s, c); var o = document.createElement('canvas'); o.width = o.height = n; o.getContext('2d').drawImage(ren.domElement, 0, 0); pics[b.id] = o; s.remove(g); g.traverse(function (m) { if (m.geometry) m.geometry.dispose(); }); });
    }
    function copy(id) { var o = document.createElement('canvas'); o.width = o.height = pics[id].width; o.getContext('2d').drawImage(pics[id], 0, 0); return o; }
    function pal() {
      var p = $('.tc-pal'); p.innerHTML = ''; C.LIST.filter(function (b) { return !b.of && (grp === 'zai' ? b.zai : b.g === grp && !b.zai) && (!b.buy && !b.zai || !opt.have || opt.have[b.k] > 0); }).sort(function (a, b) { return opt.have ? (b.buy || 0) - (a.buy || 0) || a.id - b.id : a.id - b.id; }).forEach(function (b) { var x = document.createElement('button'); x.dataset.b = b.id; x.appendChild(pics[b.id]); var n = document.createElement('span'); n.innerHTML = F(b.n); x.appendChild(n); if ((b.buy || b.zai) && opt.have) x.appendChild(document.createElement('em')); x.setAttribute('aria-label', kana(b.n)); x.addEventListener('click', function () { pick = b.id; if (MT && !W.basic(pick)) less(); if (tool === 'many') { snd('tap'); marks(); return; } if (tool !== 'dye' || b.g === 'kagu') tool = 'put'; snd('tap'); say(b.n); marks(); }); p.appendChild(x); }); if (grp === 'zai' && opt.next) { var nx = document.createElement('button'), nb = C.KEY[opt.next.k], d = opt.next.per - opt.next.on; nx.className = 'tc-nx'; nx.dataset.x = 'next'; nx.appendChild(copy(nb.id)); nx.appendChild(dots(opt.next.per, opt.next.on)); nx.insertAdjacentHTML('beforeend', '<span>' + F('次《つぎ》は これ') + '</span>'); nx.addEventListener('click', function () { snd('tap'); msg('家《いえ》で 問題《もんだい》に あと' + d + '問《もん》 正解《せいかい》すると、<br>' + nb.n + 'が ' + opt.next.n + 'こ もらえるよ。', 4500); }); p.insertBefore(nx, p.firstChild); }
      p.scrollLeft = 0; $$('.tc-pal span').forEach(function (n) { var w = n.scrollWidth, m = n.parentNode.clientWidth - 4; if (w > m) n.style.transform = 'scale(' + m / w + ')'; });
    }
    function marks() {
      tagTime = 0;
      if (opt.chooseBox) boxIcon($('.tc-tab .tc-r5box'));
      chip(); kzs(); mws(); if (opt.pool) { var br = $('.tc-br'), re = W.rest(); if (!br.firstChild) { br.appendChild(copy(10)); br.appendChild(document.createElement('b')); if (opt.toi) br.insertAdjacentHTML('beforeend', '<em>' + I.atsu + '<span>' + F('集《あつ》める') + '</span></em>'); } br.querySelector('b').textContent = re; br.classList.toggle('none', !re); }
      $$('[data-t]').forEach(function (b) { b.classList.toggle('on', b.dataset.t === tool); }); $$('[data-g]').forEach(function (b) { b.classList.toggle('on', b.dataset.g === grp); }); $$('[data-b]').forEach(function (b) { b.classList.toggle('on', +b.dataset.b === pick && (tool === 'put' || tool === 'dye' || tool === 'many')); });
      $$('.tc-pal em').forEach(function (n) { var k = W.left(+n.parentNode.dataset.b); n.textContent = k; n.parentNode.classList.toggle('none', !k); });   // 買った家具の、あと置ける数
      $('[data-x="undo"]').disabled = !W.steps(); $('[data-x="redo"]').disabled = !W.again(); $('[data-x="in"]').classList.toggle('on', !!cap); $('[data-x="day"]').innerHTML = day ? I.moon : I.sun; $('[data-x="walk"]').innerHTML = A && (deep === 1 || deep === 3 || !inland(A.player.x, A.player.z)) ? I.home + '<span>' + F(opt.small ? 'いえへ' : '家《いえ》へ') + '</span>' : A ? I.put + '<span>' + F('建《た》てる') + '</span>' : I.walk + '<span>' + F('歩《ある》く') + '</span>'; $('[data-x="walk"]').hidden = !root.Aruku3D; el.classList.toggle('walk', !!A);
    }
    // 聞く。字が読めない子のために、絵と、声のボタンを付ける。l＝[[絵, 言葉]…]
    function ask(q, l, pic) {
      return new Promise(function (ok) {
        hideGuide(); $('.tc-msg').classList.remove('on'); var o = document.createElement('div'), Y = root.Yomi, all = q + '。' + l.map(function (t) { return t.voice || t[1]; }).join('。'); o.className = 'tc-ov';
        o.innerHTML = '<div>' + (Y && Y.ok() ? '<button class="yo" aria-label="読み上げる">' + I.yomi + '</button>' : '') + '<p>' + F(q) + '</p><div class="c">' + l.map(function (t, i) { return '<button data-i="' + i + '"' + (t[3] ? ' class="' + (t[3] > 1 ? 'tc-num' : 'lit') + '"' : i || t[2] ? '' : ' class="go"') + '>' + (I[t[0]] || '') + F(t[1]) + '</button>'; }).join('') + '</div></div>'; if (pic) { o.firstChild.className = 'pic'; pic.classList.add('pc'); o.querySelector('p').before(pic); } l.forEach(function (t, i) { if (t[2]) { var b = o.querySelector('[data-i="' + i + '"]'); b.classList.add('big'); b.insertBefore(t[2], b.firstChild); } }); el.appendChild(o);
        [].forEach.call(o.querySelectorAll('[data-i]'), function (b) { b.addEventListener('click', function () { snd('tap'); o.remove(); ok(+b.dataset.i); }); }); if (o.querySelector('.yo')) o.querySelector('.yo').addEventListener('click', function () { Y.say(kana(all)); }); say(all);
      });
    }
    var DO = {
      undo: function () { less(); var r = W.undo(); if (r.why) return no(r.why); if (r.ok) { snd('dodge'); r.cells.slice(0, 1).forEach(function (c) { V.flash(c[0], c[1], c[2], '#8fe0ff'); }); done(); } },
      redo: function () { less(); var r = W.redo(); if (r.why) return no(r.why); if (r.ok) { snd('dodge'); done(); } },
      rest: async function () { if (resting) return; resting = true; $('.tc-bed').hidden = true; var n = document.createElement('div'); n.className = 'tc-nite'; el.appendChild(n); setTimeout(function () { n.classList.add('on'); }, 30); snd('heal'); var t = ''; try { t = opt.onRest && opt.onRest(); } catch (x) { console.error(x); } await new Promise(function (ok) { setTimeout(ok, 1500); }); if (dead) return; n.classList.remove('on'); setTimeout(function () { n.remove(); resting = false; }, 600); if (mate) mate.joy = 2; msg(t || 'よく休《やす》んだ！', 3000); },
      day: function () { day = !day; V.day(day); if (NB) NB.day(day); if (SO) SO.day(day); if (NK) NK.look(); if (UM) UM.look(); if (deep === 2) UI.look(); lamp(); need = 2; marks(); if (!day && !hasLamp()) msg('ランプを置《お》くと、明《あか》るくなるよ。', 3000); },
      in: function () { less(); cap = !cap ? C.BASE + 3 : cap === C.BASE + 3 && tallest() > C.BASE + 7 ? C.BASE + 7 : 0; V.cap(cap); need = 2; marks(); msg(cap ? '上《うえ》を かくして、中《なか》を見《み》ているよ。' : '全部《ぜんぶ》 見《み》えるよ。'); },
      new: async function () {
        var i = ask('何《なに》も無《な》い土地《とち》にする？<br>今《いま》の家《いえ》は しまっておくよ。', [['', 'このまま', copy(C.KEY.door.id)], ['', '何《なに》も無《な》い土地《とち》', copy(C.KEY.kusa.id)]].concat(old ? [['', 'しまった家《いえ》にもどす', copy(C.KEY.renga.id)]] : [])); $('.tc-ov').classList.add('del'); i = await i; if (!i || dead) return; var was = W.pack(), full = W.blocks + W.kagu > 0, back = i === 2 && C.make(old, RULE); if (back && back.broken) return msg('しまった家《いえ》を 読《よ》めなかった。', 3000); if (back && back.over()) return snd('guard'), msg('もどすには ブロックや 材料《ざいりょう》、家具《かぐ》が 足《た》りないよ。<br>しまった 家《いえ》は そのまま あるよ。', 5000);
        if (full) { var o0 = old && !back && C.make(old, RULE), keep = o0 && !o0.broken && o0.blocks + o0.kagu > W.blocks + W.kagu; var pre = old; if (!keep) old = was; if (opt.onOld) opt.onOld(old, keep ? was : pre && !back && pre !== was ? pre : null); }   /* 2回続けて まっさらにしても、大きい方の家を「しまった家」に残す */ if (back) { W = LAND = back; V.use(W); if (cap) V.cap(cap = 0); } else W.clear(); snd('big'); done(); flush();
      },
      act: function () { if (spotT) spotT.f(); }, map: function () { if (!$('.tc-ov')) chart(); }, look: function () { asked(); }, goto: function () { visit(); }, makeTown: function () { editTown(); if (editor) learned('town'); },
      box: boxMenu, bricks: function () { gather(); }, near: function () { goal = Object.assign({}, G0); need = 2; },
      walk: function () { var t = Date.now(); if (t - turned < 700 || ride) return; turned = t; less(); if (deep === 3) goHome(); else if (deep === 1) out1(); else if (A && !inland(A.player.x, A.player.z)) homeward(); else if (A) stand(); else stroll(deep ? { at: [root.TochiUmiie.IN[0], 0.02, root.TochiUmiie.IN[1]], yaw: 0 } : null); }, back: function () { close(); }
    };
    function hasLamp() { for (var i = 0; i < W.a.length; i++) { var b = C.BY[W.a[i] >> 2]; if (b && b.lamp) return true; } return false; }
    function tallest() { for (var i = W.a.length - 1; i >= 0; i--) if (W.a[i]) return Math.floor(i / (C.W * C.D)); return 0; }
    // ---- けずる（大谷石）：置いた石・「向き」でさわった石に、形の絵が出る。さわると その場で形が変わり、いつでも四角にもどせる。次に置く石も 同じ形になる ----
    var KZ = null, kzk = 'oya', KZL = [['oya', 'しかく'], ['oya_dan', 'かいだん'], ['oya_hashira', 'はしら'], ['oya_arch', 'アーチ']];
    function kz(c) {                                                             // c＝石のます（無ければ しまう）
      var b = c && W.info(c[0], c[1], c[2]), o = $('.tc-kz'); if (!b || (b.of || b.k) !== 'oya' || deep === 3) { KZ = null; if (o) o.remove(); return; } KZ = c;
      if (!o) { o = document.createElement('div'); o.className = 'tc-kz'; KZL.forEach(function (l) { var x = document.createElement('button'); x.dataset.k = l[0]; x.appendChild(copy(C.KEY[l[0]].id)); x.insertAdjacentHTML('beforeend', '<span>' + l[1] + '</span>'); x.setAttribute('aria-label', l[1]); x.addEventListener('click', function () { shape(l[0]); say(l[1]); }); o.appendChild(x); }); var t = document.createElement('button'); t.dataset.k = 'turn'; t.innerHTML = I.turn + '<span>まわす</span>'; t.addEventListener('click', function () { if (!KZ) return; var i = W.info(KZ[0], KZ[1], KZ[2]); if (!i || !i.s) return snd('guard'), msg('四角《しかく》は どちらから 見《み》ても 同《おな》じだよ。'); var r = W.turn(KZ[0], KZ[1], KZ[2]); if (r.ok) { snd('tap'); say('まわす'); V.flash(KZ[0], KZ[1], KZ[2], '#ffd84d'); done(); } }); o.appendChild(t); el.appendChild(o); if (!el.dataset.kz) { el.dataset.kz = 1; msg('この石《いし》は けずれるよ。<br>形《かたち》を えらんでね！', 4000); } }
      [].forEach.call(o.children, function (x) { x.classList.toggle('on', x.dataset.k === b.k); });
    }
    function shape(k) { if (!KZ) return; var c = KZ, r = W.kezu(c[0], c[1], c[2], k); kzk = k; if (!r.ok) return snd('tap'); snd('dig'); V.puff(c[0], c[1], c[2], '#d9d6b4', 8); V.flash(c[0], c[1], c[2], '#ffd84d'); done(); kz(c); }
    function kzs() { if (!KZ) return; var b = W.info(KZ[0], KZ[1], KZ[2]); if (!b || (b.of || b.k) !== 'oya' || tool !== 'put' && tool !== 'turn' || tool === 'put' && C.BY[pick].k !== 'oya') kz(); else [].forEach.call($('.tc-kz').children, function (x) { x.classList.toggle('on', x.dataset.k === b.k); }); }
    // ---- 家具のそばの「回す」ボタン：家具（とやね）を置いた時・置いた家具をさわった時に、そのすぐ上に出る。道具を選び直さなくてよい。回した向きは、次に置く同じ物にも使う ----
    var MWX = '.obi,.obi *,.tc-top>*,.tc-tool button,.tc-cam button,.tc-bar,.tc-kz,.tc-q,.tc-bed,.tc-ttl,.tc-hb,.tc-msg.on,.ar-a,.ar-j,.ar-s,.tc-dv', MW = null, mwt = 0, mwr = null, mwn = 0, mws1 = '', muki = null, same = {};
    function kawaru(b) {                                                         // 回すと見た目が変わる物か（花・うえ木などは どちらから見ても同じ）
      if (!b || !b.s || b.nat || (b.of || b.k) === 'oya') return false; if (same[b.k] == null) { var f = function (l) { return l.map(function (s) { return s.map(function (v) { return typeof v === 'number' ? Math.round(v * 10) : v; }).join(); }).sort().join('/'); }; same[b.k] = !b.long && f(b.s) === f(b.s.map(function (s) { return [s[2], s[1], 16 - s[3], s[5], s[4], 16 - s[0]].concat(s.slice(6)); })); } return !same[b.k];
    }
    function mw(c) {                                                             // c＝家具のます（無ければ しまう）
      var o = $('.tc-mw'); c = c && W.root(c[0], c[1], c[2]); if (!c || deep === 3 || !kawaru(W.info(c[0], c[1], c[2]))) { MW = muki = null; if (o) o.hidden = true; return; } MW = c; mwr = null; if (muki && muki.id === W.id(c[0], c[1], c[2])) muki.r = W.rot(c[0], c[1], c[2]); else muki = null;   /* 向きを覚えるのは、ボタンが出ている間だけ */
      if (!o) { o = document.createElement('button'); o.className = 'tc-mw'; o.innerHTML = '<i>' + I.kuru + '</i><span>まわす</span>'; o.setAttribute('aria-label', 'まわす'); var oshi = 0, osu = function () { if (!MW) return; mwt = Date.now() + 1500; mawasu(MW); }; o.addEventListener('click', function () { if (Date.now() - oshi > 400) osu(); }); var dn = null, p0 = null; o.addEventListener('pointerdown', function (e) { p0 = e; dn = A ? null : e; }); o.addEventListener('pointercancel', function () { dn = null; }); o.addEventListener('pointerup', function (e) { var d = p0; dn = p0 = null; if (d && e.pointerType === 'touch' && e.pointerId === d.pointerId && Math.hypot(e.clientX - d.clientX, e.clientY - d.clientY) < 24) { oshi = Date.now(); osu(); } });   /* 指が少しぶれると click が来ないので、はなした時に回す */
        o.addEventListener('pointermove', function (e) { if (!dn || e.pointerId !== dn.pointerId || !e.buttons || Math.hypot(e.clientX - dn.clientX, e.clientY - dn.clientY) < 24) return; var cv = $('canvas'), s = dn; dn = null; try { cv.setPointerCapture(e.pointerId); [['pointerdown', s], ['pointermove', e]].forEach(function (v) { cv.dispatchEvent(new PointerEvent(v[0], { pointerId: e.pointerId, pointerType: e.pointerType, clientX: v[1].clientX, clientY: v[1].clientY, button: 0, buttons: 1, isPrimary: e.isPrimary, bubbles: true })); }); } catch (z) {} });   /* 建てる画面：ボタンの上から なぞった時は、景色を回す方へ渡す。動いた所まで渡すので、はなしても 物は置かれない */
        el.appendChild(o); } var bi = W.info(c[0], c[1], c[2]).id; if (o.dataset.kagu !== '' + bi) { o.dataset.kagu = bi; var oc = o.querySelector('canvas'); if (oc) oc.replaceWith(copy(bi)); else o.firstChild.appendChild(copy(bi)); } o.hidden = false; if (first('turn')) { say('この ボタンで、むきが かわるよ'); } mwAt();
    }
    function mws() { if (!MW) return; mw(tool === 'put' || tool === 'turn' ? MW : null); }
    function mawasu(c) {
      var p = W.root(c[0], c[1], c[2]), b = W.info(p[0], p[1], p[2]), r = W.turn(p[0], p[1], p[2]); handT = 4; if (!r.ok) return no(r.why, c); r.cells.forEach(function (q) { if (W.info(q[0], q[1], q[2]) === b) p = q; }); muki = { id: b.id, r: W.rot(p[0], p[1], p[2]) }; snd('tap'); V.flash(p[0], p[1], p[2], '#ffd84d', b.tall ? 2 : 1); mw(p); done();
    }
    // ボタンの場所：家具のすぐ上。道具・歩く輪などに かさなる時は、右・左・下の順に あいている所へ
    function mwAt() {
      var o = $('.tc-mw'), c = A ? A.camera : cam, b = MW && W.info(MW[0], MW[1], MW[2]); if (!o || !b || Date.now() < mwt) return;   /* 続けて押している間は 動かさない（ベッドは回すと中心がずれ、2回目が地面に当たって 物を置いてしまう） */ var q = MW.slice(), w = el.clientWidth, h = el.clientHeight, s = o.offsetWidth / 2, l, i;
      if (b.long) { var u = [[0, 1], [1, 0], [0, -1], [-1, 0]][W.rot(q[0], q[1], q[2])]; q[0] -= u[0] / 2; q[2] -= u[1] / 2; } var ht = b.tall ? 2 : 1; while (ht < 4 && W.id(MW[0], MW[1] + ht, MW[2])) ht++; var f = function (y) { var v = new T3.Vector3(q[0] - 15.5, q[1] - C.BASE + y, q[2] - 15.5).project(c); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h, v.z]; }, a = f(ht), z = f(0), m = q.slice(), ue = a[1], g = Math.max(26, Math.abs(z[1] - a[1]) * 0.8);
      if (a[2] > 1 || a[0] < 0 || a[0] > w || a[1] < 0 || a[1] > h) { o.style.visibility = 'hidden'; return; }
      for (i = 0; i < 4; i++) { q[0] = m[0] + (i & 1 ? 0.5 : -0.5) * (b.long && u[0] ? 2 : 1); q[2] = m[2] + (i & 2 ? 0.5 : -0.5) * (b.long && u[1] ? 2 : 1); ue = Math.min(ue, f(ht)[1]); }   // 上の面に かからない高さ（面をさわると、物をのせられる）
      if (!mwr || Date.now() - mwn > 1000) { mwn = Date.now(); var e0 = el.getBoundingClientRect(); mwr = $$(MWX).map(function (e) { var k = e.getBoundingClientRect(); return [k.left - e0.left, k.top - e0.top, k.right - e0.left, k.bottom - e0.top]; }).filter(function (k) { return k[2] > k[0]; }); }
      l = [[a[0], ue - s - 8], [a[0] + g + s + 14, (a[1] + z[1]) / 2], [a[0] - g - s - 14, (a[1] + z[1]) / 2], [a[0], z[1] + s + 22]]; var ok = function (p) { return p[0] > s + 4 && p[0] < w - s - 4 && p[1] > s + 4 && p[1] < h - s - 4 && !mwr.some(function (k) { return p[0] + s > k[0] && p[0] - s < k[2] && p[1] + s > k[1] && p[1] - s < k[3]; }); };
      for (i = 0; i < 4 && !ok(l[i]); i++); if (i > 3) { l[0] = [clamp(l[0][0], s + 4, w - s - 4), clamp(l[0][1], s + 4, h - s - 4)]; i = 0; } s = 'translate(' + Math.round(l[i][0] - s) + 'px,' + Math.round(l[i][1] - s) + 'px)'; if (o.style.visibility) o.style.visibility = ''; if (s !== mws1) o.style.transform = mws1 = s;
    }
    // はねるゴム：落ちた速さで はねる。「とぶ」を押していれば 少し高く（上限あり）、押していなければ だんだん小さくなって止まる
    var bon = 0; function landed(p) { var w = 0.28, b = [[0, 0], [w, w], [-w, w], [w, -w], [-w, -w]].some(function (d) { var i = !(NK && NK.room) && inland(p.x + d[0], p.z + d[1]) && W.info(Math.floor(p.x + d[0]) + 16, Math.floor(p.y - 0.1) + C.BASE, Math.floor(p.z + d[1]) + 16); return i && i.hazumu; }), v = p.land * 14; if (b) bon = A.pad.jump ? Math.min(15, Math.max(11.2, v * 1.12 + 0.6)) : v > 5 ? v * 0.72 : 0; }
    function bounce() { if (!bon) return; var q = A.player; q.hop(bon); snd('dodge'); V.puff(q.x + 15.5, q.y + C.BASE - 0.4, q.z + 15.5, '#f0cf96', 5); bon = 0; }
    function done() { if (BU) BU.changed(); marks(); need = 2; store(); if (mate && mate.joy < 0.3) mate.joy = 0.7; if (A) loose(); }
    // 歩いている時に、もどす・向き などで体がブロックに うまったら、すぐ上の空いた所へ出す
    function loose() { var q = A.player, y = q.y; if (q.free(q.x, y, q.z)) return; if (deep === 1) { var k = Math.floor(y + 0.1) + C.BASE; return at1([15, 15], k > 11 ? 0 : k > 6 ? 1 : 2); } for (y = Math.floor(y); y < C.H + 2; y++) if (q.free(q.x, y + 0.01, q.z)) return q.put(q.x, y + 0.01, q.z); }
    var old = opt.old || null, turned = 0, resting = false, mate = null;

    // ---- 置く・こわす・向きを変える ----
    var why = { have: 'これは、持《も》っている分《ぶん》を 全部《ぜんぶ》 置《お》いたよ。', space: 'そこには置《お》けないよ。', out: '土地《とち》の外《そと》には置《お》けないよ。', body: '自分《じぶん》が立《た》っている所《ところ》だよ。', full: 'ブロックは、ここまで。<br>いらない所《ところ》を こわすと、また置《お》けるよ。', kagu: '家具《かぐ》は、ここまで。<br>いらない物《もの》を こわすと、また置《お》けるよ。', dye: 'ブロックを さわると、色《いろ》が変《か》わるよ。', pick: '色《いろ》や ブロックを 選《えら》んでね。', same: '', hard: 'ここは こわせないよ。', way: 'はしごの前《まえ》は、あけておこう。', door: 'ドアの前《まえ》は、あけておこう。', dome: 'ガラスの 外《そと》には 置《お》けないよ。', ore: '光《ひか》る石《いし》は、「こわす」か 「たたく」で とれるよ。', floor: 'これより下《した》は ほれないよ。', none: '' };
    function no(w, c) { snd('guard'); if (deep === 2 && w === 'way') w = 'door'; if (w === 'brick') return out(); if (c) V.flash(c[0], c[1], c[2], '#ff5a4d'); need = 2; if (why[w]) msg(why[w]); else if (tool === 'turn') msg('家具《かぐ》と やねの向《む》きを変《か》えられるよ。'); }
    // ---- まとめて建てる（matome.js） ----
    var MT = null, ghost = null;
    function less() { if (MT) MT.close(); if (tool === 'many') tool = 'put'; }
    function many() {
      if (MT) return less(); if (A) stand(); if (cap) { cap = 0; V.cap(0); } if (!W.basic(pick)) { grp = 'ie'; pick = 10; pal(); } tool = 'many'; el.classList.add('tc-mo'); marks();
      var cx = clamp(Math.floor(K.x) + 16, 3, 28), cz = clamp(Math.floor(K.z) + 16, 3, 28), ax = function () { var s = Math.sin(K.a), c = Math.cos(K.a); return Math.abs(c) >= Math.abs(s) ? [[c > 0 ? 1 : -1, 0], [0, c > 0 ? -1 : 1]] : [[0, s > 0 ? -1 : 1], [s > 0 ? -1 : 1, 0]]; };
      MT = root.TochiMatome.ui({ gather: gather, el: el, F: F, I: I, lv: opt.town ? opt.town.lv : opt.small ? 0 : 2, snd: snd, msg: msg, say: say, axes: ax, rest: function () { return W.rest(); }, fits: function (l) { return W.fits(l, pick); },
        start: function (s, at) { var L = root.TochiMatome, q = ax(), best = null, bd = 1e9; for (var x = 0; x < 32; x++) for (var z = 0; z < 32; z++) { var d = at ? Math.hypot(x - at[0], z - at[2]) : Math.hypot(x - cx, z - cz) + (gate(L.cells(s, [x, C.BASE, z], q[0], q[1])) ? 60 : 0); if (d < bd && W.fits(L.cells(s, [x, C.BASE, z], q[0], q[1]), 10)) { bd = d; best = [x, C.BASE, z]; } } return best || at || [cx, C.BASE, cz]; },
        show: function (l, ok) { if (ghost) { scene.remove(ghost); ghost.geometry.dispose(); ghost.material.dispose(); ghost.dispose(); ghost = null; } if (l) { ghost = new T3.InstancedMesh(new T3.BoxGeometry(0.96, 0.96, 0.96), new T3.MeshBasicMaterial({ color: ok ? '#ffe04a' : '#ff5a4d', transparent: true, opacity: 0.62, depthWrite: false }), l.length); var m = new T3.Matrix4(); l.forEach(function (c, i) { ghost.setMatrixAt(i, m.makeTranslation(c[0] - 15.5, c[1] - C.BASE + 0.5, c[2] - 15.5)); }); ghost.frustumCulled = false; scene.add(ghost); } need = 2; },
        build: function (l) { var r = W.many(l, pick, 0); if (r.ok) { if (!deep) learned('block'); snd('win'); done(); if (mate) mate.joy = 2; } return r.ok; }, ask: ask, off: function () { MT = null; if (tool === 'many') tool = 'put'; el.classList.remove('tc-mo'); marks(); size(); } });
      var mc = MT.cells, mx = 0, mz = 0; mc.forEach(function (c) { mx += c[0] - 15.5; mz += c[2] - 15.5; }); goal = Object.assign({}, K, { x: clamp(mx / mc.length, -16, 16), z: clamp(mz / mc.length, -16, 16) }); need = 2;   // 見本が まん中に来るように
      size(); msg('大《おお》きさを 決《き》めて、<br>「建《た》てる」を おそう。', 3500);
    }
    // ドアの前（帰ってきた時に立つ所と、その後ろのカメラの所）に かかるか。はじめに見せる場所は ここを さける
    function gate(l) { var ds = []; for (var i = C.BASE * C.W * C.D; i < W.a.length; i++) if (W.a[i] >> 2 === 40) ds.push([i % C.W, Math.floor(i / C.W) % C.D, C.DIR[W.a[i] & 3]]); return ds.some(function (g) { return l.some(function (c) { var x = c[0] - g[0], z = c[2] - g[1], f = x * g[2][0] + z * g[2][2], s = Math.abs(x * g[2][2] - z * g[2][0]); return f > 0 && f < 13 && s < 3; }); }); }
    // ブロックの残りと、ふやし方
    // 紙（宿題）の問題を1問（ui.js の kamiPop）。記録とブロックは向こうで付くので、ここでは増えた分を読み直すだけ（二重に足さない）。紙が無い時は null
    async function kami() { var b = W.rest(), r = await opt.kami({ stop: 'もどる', ie: 1 }); if (dead || !r) return null; if (r.quit) return r; if (opt.pool) RULE.pool = opt.pool(W.used()); marks(); return { ok: r.ok, n: Math.max(0, W.rest() - b) }; }
    // 材料を集める：問題を1つ解くごとに ブロックが per こ ふえる（1回目で合った時）。出す問題は ui.js の zaiPop（小学生は紙、5歳はゲームの問題）
    // 返す物＝{ ok, n: ふえた数 }。やめた・紙が無い時は null（紙が無い時は、撮る所へ案内する）
    async function toi(B, f) {                                                     // B＝戦いの記録（たまごの出やすさに使う。ui.js が書きこむ）
      var b = W.rest(), r = await (f || opt.toi)(B); if (dead || !r || r.quit) return null;
      if (r.photo) { if (!await ask('問題《もんだい》の 紙《かみ》が 無《な》いよ。<br>宿題《しゅくだい》の 紙《かみ》を 撮《と》ると、<br>材料《ざいりょう》を 集《あつ》められるよ。', [['cam', '紙《かみ》を 撮《と》る'], ['l', 'あとで']]) && !dead) { flush(); opt.toru(); } return null; }
      if (B && B.machi) return { ok: r.ok, n: 0 };
      if ((!B || !B.teki) && opt.arrivals && opt.nextBox && opt.have) {
        var boxes = opt.arrivals();
        opt.next = opt.nextBox();
        Object.keys(boxes).forEach(function (k) { opt.have[k] = (opt.have[k] || 0) + boxes[k]; });
        if (Object.keys(boxes).length) { pal(); if (BU) BU.welcome(0, boxes); }
      }
      if (opt.pool) RULE.pool = opt.pool(W.used()); marks(); return { ok: r.ok, n: Math.max(0, W.rest() - b) };
    }
    var going = false;
    async function gather() {
      if (going || !opt.toi) return; going = true; var all = 0, r;
      try { while ((r = await toi({ atsu: 1 }))) { learned('gather'); all += r.n; snd(r.n ? 'get' : 'tap'); if (await ask((r.n ? 'ブロックが ' + r.n + 'こ ふえた！' : r.ok ? 'できたね！<br>同《おな》じ問題《もんだい》では、ふえないよ。' : '1回目《かいめ》で 合《あ》うと、' + opt.per + 'こ ふえるよ。') + '<br>いま ' + W.rest() + 'こ。', [['atsu', 'もう1問《いちもん》'], ['ok', 'おわり']], r.n ? prize({ k: C.BY[10].k, n: r.n }) : null) || dead) break; } } finally { going = false; } if (dead) return; if (all && mate) mate.joy = 2; need = 2;
    }
    function out() { ask('ブロックを 全部《ぜんぶ》 使《つか》ったよ。<br>' + '問題《もんだい》を 1つ 解《と》くと、' + (opt.per || '') + 'こ ふえるよ。', [['atsu', '集《あつ》める'], ['ok', 'とじる']]).then(function (i) { if (!dead && !i) gather(); }); }
    // 問題を出してよい区切りか。建てている時も出す（本人 12-29 のカード「手が止まった時に1問」。12-28 の「建てる時は出さない」は終わり）：指がはなれていて、最後にさわって4秒（問題の間の calm 秒を ふくむ）
    var toiOn = false; function rest1() { if (!A || editor || busy || going || $('.tc-ov') || document.querySelector('body > .ov')) return false;   /* 「集める」などの画面が 上に出ている間は 出さない */
      return A ? !sw && !handT && A.player.on : handT <= 0.5 && !pts().length && !held; }
    // 問題の間（js/aida.js）：問題なしが90秒続くと、モンスターが1問を持って来る。handT＝ブロックを置いた・こわした直後は 待つ
    var AI = opt.aida && opt.aida('ie'), handT = 0; if (AI) { AI.basho = function () { return A && !editor ? { T3: T3, scene: A.scene, cam: A.camera, p: A.player, draw: A.draw, hashi: true, te: handT > 0 } : null; }; AI.moratta = function () { if (opt.pool) RULE.pool = opt.pool(W.used()); marks(); }; }
    function touch(px, py) {
      if (plaza || editor || busy && going) return;
      if (A && TM && !deep && !busy && !inland(A.player.x, A.player.z) && !inside() && !$('.tc-ov') && (Object.keys(signs).length || opt.town.monsterHouse || opt.town.decorate && !el.classList.contains('out'))) {
        var box = el.getBoundingClientRect(), ray = new T3.Raycaster();
        ray.setFromCamera({ x: (px - box.left) * 2 / box.width - 1, y: 1 - (py - box.top) * 2 / box.height }, A.camera);
        var hit = ray.intersectObjects(Object.values(signs), false)[0];
        if (hit) return solveSign(hit.object.userData.lot);
        if (opt.town.monsterHouse && BD && ray.intersectObject(BD.group).length) return toPlaza();
      }
      if (A && BU && fieldKids() && !busy && BU.over(px, py)) { if (BU.hit(A.player)) tapped = true; return; }   // ブロックの子を さわった：そばなら たたく。遠い時も、そこにブロックは置かない
      if (ray && opt.town.decorate && !el.classList.contains('out')) {
        var meshes = [];
        Object.values(lots).forEach(function (g) {
          if (g.visible) g.children.forEach(function (m) { if (m.visible && m.isMesh) meshes.push(m); });
        });
        var wall = ray.intersectObjects(meshes, false)[0];
        var building = wall && TM.get(wall.object.parent.userData.lot);
        if (TM.patterns(building)) return manage(building);
      }
      handT = 4; if (deep === 3) return tap3(px, py);
      if (A && SO && !deep && !busy && !$('.tc-ov') && SO.hit(A.player)) { tapped = true; return; }   // 敵のそばでは、画面をさわっても たたく
      if (A && !inland(A.player.x, A.player.z)) { if (spotT && spotT.k !== 'umigo' && !(spotT.nori && GO && GO.d.ok) && !$('.tc-ov')) { snd('tap'); spotT.f(); } return; }   // 町の中では 置かない（道具も かくれている）。さわると、近くの人と話す。乗り物だけは「乗る」ボタンを押した時だけ（旅から帰った所が のりばの すぐ前なので、画面をさわっただけで また出発していた。2026-12-31）
      var c = A ? A.camera : cam, r = el.getBoundingClientRect(), v = new T3.Vector3((px - r.left) / r.width * 2 - 1, -(py - r.top) / r.height * 2 + 1, 0.5).unproject(c), o = c.position, d = v.sub(o).normalize(), h = W.ray([o.x + C.W / 2, o.y + C.BASE, o.z + C.D / 2], [d.x, d.y, d.z], tool === 'cut' || tool === 'dye', A ? roof : cap, deep === 1 ? roof - 1 : 0); if (!h) return; if (MT) return MT.tap(h.cell.map(function (x, i) { return x + h.n[i]; }));
      if (A && Math.hypot(h.cell[0] - 15.5 - A.player.x, h.cell[2] - 15.5 - A.player.z) > 9) return msg('もう少《すこ》し 近《ちか》くへ行《い》こう。'); var q = h.cell, R, nt = deep === 1 && W.info(q[0], q[1], q[2]);
      if (nt && nt.nat && !nt.hard && (nt.ore || tool === 'cut' || tool === 'put' && h.n[1] > 0 && q[1] >= roof - 2)) { var fy = Math.floor(A.player.y + 0.1) + C.BASE; if (Math.hypot(q[0] - 15.5 - A.player.x, q[2] - 15.5 - A.player.z) > 4) return msg('もう少《すこ》し 近《ちか》くへ行《い》こう。'); if (q[1] === fy || q[1] === fy + 1) { dig(q[0], fy, q[2]); return; } if (nt.ore) return no('ore', q); }
      if (tool === 'put') {
        var rt = W.root(q[0], q[1], q[2]), it = W.info(rt[0], rt[1], rt[2]); if (C.BY[pick].g === 'kagu' && it && it.g === 'kagu' && kawaru(it) && !(MW && MW.join() === rt.join())) { snd('tap'); V.flash(rt[0], rt[1], rt[2], '#ffd84d', it.tall ? 2 : 1); mwt = 0; mw(rt); return; }   // 家具を持っている時に 置いてある家具をさわると、まず「回す」が出る（ブロックを持っている時は、今までどおり すぐ置く。ボタンが出ている間は、同じ家具をさわると 今までどおり その上や となりに置く）
        if (A && q[1] + h.n[1] >= roof) return snd('guard'), msg(deep ? 'ここより 上《うえ》には 置《お》けないよ。' : 'ここから上《うえ》は、かくれているよ。<br>「建《た》てる」で 置《お》こう。', 3000);
        var b = C.BY[pick].k === 'oya' ? C.KEY[kzk] : C.BY[pick], n = q.map(function (x, i) { return x + h.n[i]; }); if (b.tall && h.n[1] < 0) n[1]--; if (cap && n[1] >= cap && !A) { cap = 0; V.cap(0); }
        var f = Math.abs(d.x) > Math.abs(d.z) ? (d.x > 0 ? 3 : 1) : (d.z > 0 ? 2 : 0); if (muki && muki.id === b.id) f = muki.r; R = W.put(n[0], n[1], n[2], b.id, f, body); if (!R.ok) return no(R.why, n); if (!deep) learned('block'); snd('put'); V.flash(n[0], n[1], n[2], '#ffffff', b.tall ? 2 : 1); kz(n); mwt = 0; if (kawaru(b)) { if (muki && muki.id !== b.id) muki = null; mw(n); } else if (MW && Math.max(Math.abs(MW[0] - n[0]), Math.abs(MW[1] - n[1]), Math.abs(MW[2] - n[2])) > 2) mw();   /* ランプやブロックを そばに置いている間は、選んだ家具のまま */
        if (!A && (n[1] - C.BASE > K.y + 3 || n[1] - C.BASE < K.y - 4)) goal = Object.assign({}, K, { y: clamp(n[1] - C.BASE - 2, 1, 12) });   // 高く積んだら、カメラも上へ
      } else if (tool === 'dye') { R = W.dye(q[0], q[1], q[2], pick); if (!R.ok) return R.why === 'same' ? snd('tap') : no(R.why, q); snd('get'); V.flash(q[0], q[1], q[2], '#ffd84d');
      } else if (tool === 'cut') { R = W.cut(q[0], q[1], q[2]); if (!R.ok) return no(R.why, q); snd('dig'); V.puff(q[0], q[1], q[2], root.TochiView.puff(R.id), 7); } else { var oi = W.info(q[0], q[1], q[2]); if (oi && (oi.of || oi.k) === 'oya') { var kq = KZ && KZ.join() === q.join(); kz(q); snd('tap'); V.flash(q[0], q[1], q[2], '#ffd84d'); if (!kq || !oi.s) return; } return mawasu(q); }
      done();
    }

    // ---- 指：1本でなぞる＝まわす、2本＝近づける・動かす、ちょんとさわる＝置く ----
    var P = {}, two = null, moved = false;
    function pts() { return Object.keys(P).map(function (k) { return P[k]; }); }
    function down(e) { if (A || dead) return; if (e.isPrimary) P = {}; P[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: Date.now(), still: !Object.keys(P).some(function (k) { return P[k].far; }) }; try { e.target.setPointerCapture(e.pointerId); } catch (x) {} var l = pts(); if (l.length === 1) moved = false; else { moved = true; two = mid(l); } goal = null; }
    function mid(l) { return { x: (l[0].x + l[1].x) / 2, y: (l[0].y + l[1].y) / 2, d: Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) }; }
    function pan(dx, dy) { var s = Math.sin(K.a), c = Math.cos(K.a); K.x = clamp(K.x + dx * c + dy * s, -16, 16); K.z = clamp(K.z - dx * s + dy * c, -16, 16); need = 2; }
    function move(e) {
      var p = P[e.pointerId]; if (!p) return; if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) >= 12) p.mv = true; if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) >= 30) p.far = true; if (pts().length > 1 && !pts().some(function (q) { return q.mv; })) return; var dx = e.clientX - p.x, dy = e.clientY - p.y, l; if (!moved && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 12) return; if (!moved) { moved = true; dx = dy = 0; } p.x = e.clientX; p.y = e.clientY; l = pts();
      if (l.length === 1) { K.a -= dx * 0.008; K.p = clamp(K.p + dy * 0.006, 0.12, 1.5); } else { var m = mid(l), k = K.d / el.clientHeight * 0.95; pan(-(m.x - two.x) * k, -(m.y - two.y) * k); K.d = clamp(K.d * two.d / Math.max(20, m.d), 7, 46); two = m; } need = 2;
    }
    function up(e) { var p = P[e.pointerId]; if (!p) return; handT = 4; delete P[e.pointerId]; var l = pts(); if (e.type !== 'pointerup' || p.mv) return; if (!l.length ? !moved || p.still && !p.two : p.still && Date.now() - p.t < 450 && !l[0].far) { if (l.length) l[0].two = true; touch(p.x0, p.y0); } }   // 持つ手の親指が ふれたままでも、もう1本で ちょんとさわれば置ける
    function wheel(e) { if (A) return; e.preventDefault(); K.d = clamp(K.d * (1 + e.deltaY * 0.001), 7, 46); need = 2; }

    // 歩いている時も、2本指で 引く・近づける（本人 12-29「上からもっと引いてみたい」）。引くほど 上から見る。選んだ遠さは、歩いても・家の中へ入っても そのまま。中身は 3Dの遊び共通の js/aruku3d.js（camera の zoom と pad の2本指）
    var ZM = root.Tochi.ZM = root.Tochi.ZM || { min: 0.65, max: 3.4, aim: 3.4, amin: 0.65, tilt: 0, v: 1 };

    // ---- 歩く（../js/aruku3d.js）。建てる所へ もどる時は、立っている所を見る ----
    function door() {                                                          // 帰ってきた時は、家の全体が見えるように、ドアから少しはなれて立つ
      // see＝後ろのカメラが、かべに うまらない所だけ。どこにも無い時だけ、うまってもよい所から選ぶ
      for (var see = 1; see >= 0; see--) {
        for (var i = C.BASE * C.W * C.D; i < W.a.length; i++) if (W.a[i] >> 2 === 40) for (var f = 6; f > 1; f--) { var d = C.DIR[W.a[i] & 3], x = i % C.W - 16 + d[0] * f, z = Math.floor(i / C.W) % C.D - 16 + d[2] * f, y = Math.floor(i / C.W / C.D) - C.BASE; if (Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) < 16 && !W.solidAt(x, y, z) && !W.solidAt(x, y + 1, z) && W.solidAt(x, y - 1, z) && leads(x, z) && (!see || open(x, y, z, W.a[i] & 3))) return { at: [x + 0.5, y, z + 0.5], yaw: (W.a[i] & 3) * Math.PI / 2 }; }
        for (var r = 0; r < 32; r++) for (x = -r; x <= r; x++) for (z = -r; z <= r; z++) if (Math.max(Math.abs(x), Math.abs(z)) === r && inland(x + 0.5, z + 6.5) && (y = floorAt(x + 0.5, z + 6.5)) < 2 && leads(x, z + 6)) for (f = 0; f < 4; f++) if (!see || open(x, y, z + 6, f)) return { at: [x + 0.5, y, z + 6.5], yaw: f * Math.PI / 2 };   // ドアの前が ふさがっている時は、近くの 外へ出られる所
      }
      return null;
    }
    // 後ろ（カメラの方）が 7マス先まで空いているか。向き k は C.DIR の番号
    function open(x, y, z, k) { var d = C.DIR[k]; for (var q = 1; q < 8; q++) for (var s = -1; s < 2; s++) for (var h = 1; h < 5; h++) if (W.solidAt(x + d[0] * q + d[2] * s, y + h, z + d[2] * q + d[0] * s) && inland(x + d[0] * q, z + d[2] * q)) return false; return true; }
    // そこから 土地の外まで歩いて行けるか（自分で建てた かべの中に、閉じこめない）。跳べるのは2段まで
    function leads(x, z) {
      var seen = {}, q = [[x, z]]; seen[x + ',' + z] = 1;
      while (q.length) { var c = q.pop(), h = floorAt(c[0] + 0.5, c[1] + 0.5); if (Math.max(Math.abs(c[0] + 0.5), Math.abs(c[1] + 0.5)) > 15) return true; for (var i = 0; i < 4; i++) { var d = C.DIR[i], a = c[0] + d[0], b = c[1] + d[2], k = a + ',' + b; if (!seen[k] && floorAt(a + 0.5, b + 0.5) - h < 3) { seen[k] = 1; q.push([a, b]); } } } return false;
    }
    async function stroll(at) {
      if (cap) { cap = 0; V.cap(0); } var s = at ? at.at : spot(), yaw = at ? at.yaw : K.a; var mp = man(), who = await Promise.race([mp, wait(5000)]); if (dead || A) return; var bx = document.createElement('div'); bx.className = 'tc-pad'; el.appendChild(bx);
      var ao; A = root.Aruku3D.make(ao = { canvas: $('canvas'), el: bx, ren: ren, scene: scene, solidAt: function (x, y, z) { return !(eye && y >= 0 && roof < C.H) && ground(x, y, z, eye); }, start: s, yaw: yaw, who: who || {}, still: opt.still, act: true, dist: 6.5, dead: UM ? -16 : -6, onFall: function (p) { p.back(); }, onLand: landed, onTap: touch, on: function () { return !editor && !$('.tc-ov'); }, zoom: ZM, onHiki: function () { if (first('zoom')) msg('2本《ほん》の 指《ゆび》を 近《ちか》づけると、遠《とお》くまで 見《み》えるよ。', 5000); } }); A.box = bx; A.o = ao; if (!who) { var hi = A.hito; men = null; mp.then(function (r) { if (r && !dead) { hi.wear(r); need = 2; } }); } /* 人の立体が 5秒で来ない時は、先に歩けるようにして、来たら着せる */ if (UM) UM.wear(A); roof = C.H; under = 0; var tk = A.cam.tick; A.cam.tick = function (dt, x) { eye = true; A.cam.zaim = UM && UM.under && !deep ? 1 : 0; tk(dt, x); eye = false; }; lamp(); if (mate) mate.trail = [];
      body = function (x, y, z) { var q = A.player; x -= C.W / 2; y -= C.BASE; z -= C.D / 2; return q.x + 0.3 > x && q.x - 0.3 < x + 1 && q.z + 0.3 > z && q.z - 0.3 < z + 1 && q.y + 1.7 > y && q.y < y + 1; }; marks();
    }
    // 土地の中は W、外は町。カメラ（see）は、まわりの さくを素通しする
    function inland(x, z) { return x >= -16 && x < 16 && z >= -16 && z < 16; }
    function ground(x, y, z, see) { if (deep === 3) return inland(x, z) ? W.solidAt(x, y, z) : !see || y < 0; if (deep === 1) return !see && W.solidAt(x, y, z); if (deep) return root.TochiUmiie.wall(x, y, z) ? !see : inland(x, z) ? W.solidAt(x, y, z) : y < 0; if (inland(x, z)) return W.solidAt(x, y, z); if (NB && root.TochiNoriba.solid(C, x, y, z)) return true; if (NK && x > root.TochiNaka.IN - 100) return !see && NK.solid(x, y, z); if (!TM) return see && y >= 0 ? false : W.solidAt(x, y, z); if (SO && Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) > 38) return SO.solid(x, y, z, see); if (see && y >= 0 && (!SO && Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) > 37 || x >= -17 && x <= 16 && z >= -17 && z <= 16)) return false; return TM.solid(x, y, z); }
    // 歩く人の立体。無い服の時は いつもの服、それも読めなければ 人なしで歩く
    var eye = false, roof = 99, under = 0;                                        // roof＝家の中にいる時、ここから上は描かず、カメラも通す
    function bright() { return day || deep === 1 || deep === 3 || !!(NK && NK.room); }                          // へやの中は いつも明るい
    function lamp() { if (!A) return; var day = bright(); A.stage.hemi.intensity = day ? 2.7 : 1.15; A.stage.sun.intensity = day ? 2.4 : 0.5; A.stage.hemi.color.set(day ? '#ffffff' : '#aab6ff'); }
    function indoor(dt) {
      if (deep === 1) { var dy = Math.min(C.H, Math.floor(A.player.y + 0.1) + C.BASE + 2); if (dy !== roof && (A.player.on || dy < roof - 3)) { roof = dy; V.cap(roof); } $('.tc-bed').hidden = true; return; }   // 地下は、頭より上を いつも かくす
      if (deep === 3) { $('.tc-bed').hidden = true; return; }
      if (!inland(A.player.x, A.player.z)) { $('.tc-bed').hidden = true; under = 0; if (roof !== C.H) { roof = C.H; V.cap(0); A.cam.aim = null; } return; }
      var q = A.player, X = Math.floor(q.x + 16), Z = Math.floor(q.z + 16), Y = Math.floor(q.y + 0.1) + C.BASE, n = 0, x, y, z, i; for (x = X - 1; x <= X + 1; x++) for (z = Z - 1; z <= Z + 1; z++) for (y = Y + 2; y < C.H; y++) if (W.solidAt(x - 16, y - C.BASE, z - 16)) { i = W.info(x, y, z); if (!i || i.k !== 'ha') n++; break; }
      var hit = n >= 7;                                                       // 頭の上と まわりが ほとんど屋根なら「家の中」。のき下・ドア・木の下は 外
      under = clamp(under + (hit ? dt : -dt), 0, 0.4); var want = under > 0.3 ? Math.min(C.H, Y + 2) : under < 0.1 ? C.H : roof; if (want !== roof && (q.on || want === C.H)) { roof = want; V.cap(roof === C.H ? 0 : roof); A.cam.aim = roof === C.H ? null : { pitch: 1.12, dist: el.clientWidth < el.clientHeight ? 9.5 : 7.5 }; }
      var b = false; for (x = X - 1; x <= X + 1; x++) for (z = Z - 1; z <= Z + 1; z++) for (y = Y - 1; y <= Y; y++) { var r = W.root(x, y, z); i = r && W.info(r[0], r[1], r[2]); if (i && i.k === 'bed') b = true; }   // ベッドの上に乗っていても休める
      $('.tc-bed').hidden = !b || resting || !opt.onRest;
    }
    // ---- 仲間：建てている時は家の前、歩いている時は うしろから ついてくる（歩いた道を たどるので、かべに入らない） ----
    function friend() {
      if (!opt.pal) return; var im = {}, n = 0; ['idle', 'joy'].forEach(function (k) { var i = new Image(); i.onload = function () { im[k] = i; if (++n === 2 && !dead) root.Nakama3d.load(opt.pal.d3).then(function (d) { if (!dead) born(d); }); }; i.src = opt.pal[k]; });
      function born(d) {
        var tx = {}; ['idle', 'joy'].forEach(function (k) { var c = document.createElement('canvas'), i = im[k], m = Math.min(1, 320 / i.height); c.width = i.width * m; c.height = i.height * m; var g = c.getContext('2d'); if (opt.pal.flip) { g.translate(c.width, 0); g.scale(-1, 1); } g.drawImage(i, 0, 0, c.width, c.height); tx[k] = new T3.CanvasTexture(c); tx[k].colorSpace = T3.SRGBColorSpace; tx[k].w = c.width / c.height; });
        var b = root.Nakama3d.make({ T3: T3, data: d, tx: tx, still: opt.still, tall: palTall(d, im.idle) }); scene.add(b.o); var h = home(); mate = { b: b, k: 1, see: 1, rx: 0, rz: 0, x: h[0], y: h[1], z: h[2], joy: 2.5, t: 0, trail: [] }; need = 2;
      }
    }
    // 進化した子ほど大きい（ookisa.js）。家・建物・地下の中では、天井と通り道に合わせて 小さくなる。主人公とカメラの間に来た時は すけさせる
    function palTall(d, im) { var O = root.Ookisa; return !O ? undefined : d ? O.tall(opt.pal.st) : O.size(im, opt.pal.st, 'sen', 1.7); }
    function inside() { return deep ? deep !== 3 : roof < C.H && roof > 0 && roof !== 99 || !!(NK && NK.room); }
    function hides(p, c, q) { if (p.b.h * p.k < 1.5) return false; var ax = q.x - c.x, az = q.z - c.z, u = ((p.x - c.x) * ax + (p.z - c.z) * az) / (ax * ax + az * az || 1); return u > 0.05 && u < 0.97 && Math.hypot(c.x + ax * u - p.x, c.z + az * u - p.z) < 0.5 + p.b.h * 0.35; }
    function home() { for (var i = 0, l = [[17.4, 21.7], [13.5, 21.7], [20.5, 18.5], [10.5, 18.5]]; i < l.length; i++) { var y = floorAt(l[i][0] - 16, l[i][1] - 16); if (y < 2) return [l[i][0] - 16, y, l[i][1] - 16]; } return [-2.5, floorAt(-2.5, 2.5), 2.5]; }
    function floorAt(x, z) { for (var y = C.H - C.BASE; y > -C.BASE; y--) if (W.solidAt(Math.floor(x), y - 1, Math.floor(z))) return y; return 0; }
    function follow(dt) {
      var p = mate, mv = p.joy > 0, y, dx = 0, dz = 0, u, k1 = A && inside() ? Math.min(1, 1.35 / p.b.h) : 1, s1 = A && hides({ b: p.b, k: p.k, x: p.x + p.rx, z: p.z + p.rz }, A.camera.position, A.player) ? 0.35 : 1; p.k += (k1 - p.k) * Math.min(1, dt * 6); if (Math.abs(s1 - p.see) > 0.01) { p.see += (s1 - p.see) * Math.min(1, dt * 8); if (Math.abs(s1 - p.see) < 0.02) p.see = s1; p.b.fade(p.see); mv = true; } p.t += dt; p.joy = Math.max(0, p.joy - dt); p.b.tint(bright() ? '#ffffff' : '#8f96c8');
      if (A) { var q = A.player, l = p.trail, e = l[l.length - 1]; if (!e || Math.hypot(e[0] - q.x, e[2] - q.z) > 0.25 || UM && UM.on && Math.abs(e[1] - q.y) > 0.3) l.push([q.x, q.y, q.z]); if (!e && Math.hypot(p.x - q.x, p.z - q.z) > 5) { p.x = q.x; p.y = q.y; p.z = q.z; } var far = p.k > 0.9 && p.b.h > 1.7 ? 7 : 6; if (l.length > far) { var g = l[0], d = Math.hypot(g[0] - p.x, g[2] - p.z), v = (4 + (l.length - far + 6) * 0.35) * dt; p.y += (g[1] - p.y) * Math.min(1, dt * 12); if (d <= v) { p.x = g[0]; p.z = g[2]; l.shift(); } else { p.x += (g[0] - p.x) / d * v; p.z += (g[2] - p.z) / d * v; } } mv = true; }
      else { y = floorAt(p.x, p.z); if (Math.abs(y - p.y) > 0.01) { p.y = y; need = 2; } }
      if (p.dash) { u = p.dash[2] += dt / 0.55; if (u >= 1 || opt.still) p.dash = null; else { u = Math.sin(u * Math.PI) * 0.8; dx = (p.dash[0] - p.x) * u; dz = (p.dash[1] - p.z) * u; } }   // 主人公が たたいた相手へ、いっしょに とびかかる
      // 大きい仲間は、外では主人公のななめ後ろ（画面の右。通れない時は左）を歩く。まうしろだと、主人公をかくすか、画面の外へ出てしまうため
      var rx = 0, rz = 0; if (A && opt.pal.st > 1 && k1 === 1) { var cy = A.cam.yaw, R1 = 0.9 + p.b.h * 0.28, ok = [1, -1].filter(function (g) { var X = p.x + Math.cos(cy) * R1 * g, Z = p.z - Math.sin(cy) * R1 * g; return !ground(Math.floor(X), Math.floor(p.y + 0.3), Math.floor(Z)) && !ground(Math.floor(X), Math.floor(p.y + 1.3), Math.floor(Z)) && ground(Math.floor(X), Math.floor(p.y - 0.4), Math.floor(Z)); })[0] || 0; rx = Math.cos(cy) * R1 * ok; rz = -Math.sin(cy) * R1 * ok; }
      p.rx += (rx - p.rx) * Math.min(1, dt * 4); p.rz += (rz - p.rz) * Math.min(1, dt * 4); dx += p.rx; dz += p.rz;
      if (p.b.tick(dt, { x: p.x + dx, y: p.y, z: p.z + dz, look: A ? [A.player.x, A.player.z] : null, joy: p.joy, k: p.k }) || mv) need = 2;
    }
    var men = null; function man() { return men = men || [opt.who, /girl/.test(opt.who || '') ? 'girl_fudan_bob' : 'boy_fudan'].filter(Boolean).reduce(function (p, n) { return p.then(function (r) { return r || glb(BASE + '../aruku/w_' + n + '.glb'); }); }, Promise.resolve(null)).then(function (r) { if (!r) men = null; return r; }); }
    function glb(u) { return new Promise(function (ok) { new root.GM_THREE.GLTFLoader().load(u, function (g) { var r = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(function (m) { if (m.isMesh) r[m.name] = { g: m.geometry, m: m.matrixWorld.clone() }; }); ok(r); }, null, function () { ok(null); }); }); }
    function stand() { if (BU) BU.tick(null); kz(); mw(); var q = A.player; if (NK) NK.leave(A); if (UM && !deep) UM.off(); if (sw) { sw = 0; scene.remove(swR); } K.x = q.x; K.z = q.z; K.y = clamp(q.y + 1, 1, 12); A.box.remove(); A.close(); A = null; body = null; $('.tc-bed').hidden = $('.tc-act').hidden = true; spotT = null; el.classList.remove('town'); K.x = clamp(K.x, -16, 16); K.z = clamp(K.z, -16, 16); if (deep) Object.assign(K, G0, { d: K.d, z: 1 }); if (roof < C.H) V.cap(0); roof = 99; if (mate) { var h = home(); mate.x = h[0]; mate.y = h[1]; mate.z = h[2]; } shut(); size(); marks(); need = 2; }
    function spot() { var l = []; for (var x = -16; x < 16; x++) for (var z = -16; z < 16; z++) for (var y = -1; y < 15; y++) if (W.solidAt(x, y - 1, z) && !W.solidAt(x, y, z) && !W.solidAt(x, y + 1, z)) { l.push([Math.hypot(x + 0.5 - K.x, z + 0.5 - K.z) + Math.abs(y) * 2 + (W.solidAt(x, y + 2, z) ? 1 : 0), x + 0.5, y, z + 0.5]); break; } l.sort(function (a, b) { return a[0] - b[0]; }); return l.length ? l[0].slice(1) : [0.5, 16, 0.5]; }
    var opened = [];
    function shut() { opened.forEach(function (d) { V.door(d[0], d[1], d[2], false); }); opened = []; }
    function doors() { var q = A.player, X = Math.floor(q.x + 16), Z = Math.floor(q.z + 16), Y = Math.floor(q.y + 0.1) + C.BASE; for (var x = X - 1; x <= X + 1; x++) for (var z = Z - 1; z <= Z + 1; z++) { var b = W.info(x, Y, z); if (b && b.door && V.door(x, Y, z, true)) { opened.push([x, Y, z]); snd('tap'); } } opened = opened.filter(function (d) { if (Math.hypot(d[0] - 15.5 - q.x, d[2] - 15.5 - q.z) < 1.9) return true; V.door(d[0], d[1], d[2], false); return false; }); }

    // 建物番号をキーに、変わった所だけ歩行用の立体を入れ替える。
    var TM = null, spotT = null, lots = {}, folk = {}, signs = {}, editor = null;
    function town() {
      if (!opt.town || !root.TochiMachi || TM) return;
      var t = opt.town;
      TM = root.TochiMachi.make(t.d ? JSON.parse(JSON.stringify(t.d)) : null, t.power, t.lv, null, t.rule);
      if (t.fresh || JSON.stringify(t.d) !== JSON.stringify(TM.d)) keepTown();   /* fresh＝町の新しい置き場所に、まだ何も無い。中身が同じでも必ず移す */
      way(); if (TM.d.roadJob) sign(null); TM.lots().forEach(function (l) { lot(l.i); }); board();
    }
    function changeTown(i) {
      tagTime = 0; lot(i); neighbours(); gt = null; spotT = null; if (BU) BU.changed();
      board(); keepTown(); chip();
      var q = A && !deep && A.player, l = TM.get(i);
      if (q && l && !l.stored && Math.abs(q.x - l.x - 4.5) < 5 && Math.abs(q.z - l.z - 4.5) < 5 && !q.free(q.x, q.y, q.z)) toLot(l, 0);
      if (editor) editor.refresh();
    }
    var ways = null, BD = null, walkers = [], walkT = 0, GUEST = ['kodomo', 'osa', 'tabi', 'hoshi', 'tsuri', 'hiko', 'sensei', 'yukiko', 'shonin', 'pati', 'kagu', 'mise'];
    function way() {
      if (ways) { scene.remove(ways); ways.geometry.dispose(); }
      ways = V.road(Object.assign({}, TM.fixed, TM.d.paths));
    }
    var townModels = [];
    function nearLots() {
      if (!TM || deep) return walkName(null);
      var nearest, front, distance = 6;
      townModels.length = 0;
      TM.lots().forEach(function (l) {
        if (lots[l.i]) townModels.push(lots[l.i]);
        if (!l.n || l.job) return;
        var f = root.TochiMachi.front(l), d = Math.hypot(A.player.x-f[0], A.player.z-f[1]);
        if (d <= distance) { distance = d; nearest = l; front = f; }
      });
      V.townDetail(townModels, A.camera.position, nearest && lots[nearest.i]);
      walkName(nearest, front);
    }
    function board() {                                                           // 看板：数と、人の顔（10人で1列）。字が読めなくても、ふえたのが分かる
      if (!TM) return; walkers = walkers.filter(function (o) { if (!o.who || !TM.lots().some(function (l) { var b = TM.at(l.i); return b && b.kind.who === o.who; })) return true; o.out = true; if (o.s) scene.remove(o.s); return false; });   /* 住むことになった人は、道を歩く人から外す */
      var n = TM.pop(), S1 = root.TochiMachi.SIGN, x, i, X, Y, HUE = ['#ea4b45', '#3f74e0', '#4fbf52', '#ff9632', '#9a62dc', '#ff93c0', '#3aa7a0'];
      if (!BD) { var o = {}, g, c = document.createElement('canvas'); c.width = 512; c.height = 341; for (i = 0; i < 3; i++) { o[i + ',1,0'] = o[i + ',2,0'] = C.KEY.ita.id * 4; if (i !== 1) o[i + ',0,0'] = C.KEY.maruta.id * 4; } g = V.lot(o, 0, [1.5, 1, 2]); g.position.set(S1[0], 0, S1[1]); scene.add(g); BD = { group: g, c: c, t: new T3.CanvasTexture(c), n: -1 }; BD.t.colorSpace = T3.SRGBColorSpace; BD.t.anisotropy = 4; BD.m = new T3.MeshBasicMaterial({ map: BD.t }); [0, 1].forEach(function (b) { var p = new T3.Mesh(new T3.PlaneGeometry(2.76, 1.76), BD.m); p.position.set(1.5, 2, b ? 1.02 : -0.02); p.rotation.y = b ? 0 : Math.PI; g.add(p); }); }
      if (BD.n === n) return; BD.n = n; x = BD.c.getContext('2d'); x.fillStyle = '#f6e6bf'; x.fillRect(0, 0, 512, 341); x.fillStyle = '#e9d29c'; for (i = 1; i < 4; i++) x.fillRect(0, i * 85, 512, 4); x.strokeStyle = '#7a4a22'; x.lineWidth = 16; x.strokeRect(8, 8, 496, 325);
      var head = function (X, Y, r, c) { x.fillStyle = c; x.fillRect(X - r * 1.15, Y + r * 0.9, r * 2.3, r * 1.3); x.fillStyle = '#ffd9b0'; x.fillRect(X - r, Y - r, r * 2, r * 2); x.fillStyle = '#5b3a1e'; x.fillRect(X - r, Y - r, r * 2, r * 0.6); x.fillRect(X - r * 0.55, Y + r * 0.05, r * 0.35, r * 0.4); x.fillRect(X + r * 0.2, Y + r * 0.05, r * 0.35, r * 0.4); };
      x.textBaseline = 'alphabetic'; x.fillStyle = '#5b3a1e'; x.textAlign = 'right'; x.font = '900 118px sans-serif'; x.fillText(n, 268, 122); x.textAlign = 'left'; x.font = '900 58px sans-serif'; x.fillText('にん', 288, 116); x.font = '900 30px sans-serif'; x.fillText(kana(TM.rule.name[TM.d.rank]), 285, 54);
      var R = Math.max(1, Math.ceil(n / 10)), dy = Math.min(62, 184 / R), r = Math.min(17, dy * 0.3); for (i = 0; i < n; i++) { X = 40 + (i % 10) * 48; Y = 233 - (R - 1) * dy / 2 + Math.floor(i / 10) * dy - r * 0.6; head(X, Y, r, HUE[(i * 5 + Math.floor(i / 10)) % HUE.length]); } BD.t.needsUpdate = true;
    }
    function visitors(dt) {
      Object.keys(folk).forEach(function (i) {
        var o = folk[i], l = TM.get(i), q = A.player;
        if (o.child) o.child.visible = !!day;
        if (!l || !day || opt.still || o.joy > 0) return;
        var paired = o.paired, t = o.w += dt, u = t % 9;
        var wave = paired && u > 3 && u < 5.5;
        var offset = paired ? 1.55 * Math.min(1, Math.max(0, 1 - u / 3, (u - 5.5) / 3)) : Math.sin(t * 0.5) * 1.3;
        var dist = Math.hypot(q.x - o.x, q.z - o.z);
        if (paired || dist >= 5) {
          o.s.position.x = o.x + (o.r % 2 ? 0 : offset);
          o.s.position.z = o.z + (o.r % 2 ? offset : 0);
          o.s.position.y = wave ? 0 : Math.abs(Math.sin(t * 5)) * 0.07;
        }
        if (wave) o.s.material.map = Math.sin(9 * u) > -0.6 ? o.tx.joy : o.tx.idle;
        if (o.child) {
          var s = o.child, phase = t * 2, z = paired ? Math.sin(phase) * 1.9 : 0;
          s.position.set(l.x + 4.5 + [0, z, 0, -z][l.r], paired ? Math.abs(Math.sin(phase * 2)) * 0.42 : 0, l.z + 4.5 + [z, 0, -z, 0][l.r]);
          s.material.map = paired && z > 0.8 ? o.kid.joy : o.kid.idle;
        }
      });
    }
    function neighbours() {
      Object.keys(folk).forEach(function (i) { folk[i].paired = false; });
      TM.links().forEach(function (pair) {
        [pair.a, pair.b].forEach(function (l) { if (folk[l.i]) folk[l.i].paired = true; });
      });
    }
    function life(dt) {                                                          // 昼は 住人が家の前を行ったり来たりし、ふえた分の人が 道を歩く。夜は 家へ帰って、まどに明かりがつく
      if (!TM || !A) return; if (!opt.still) walkT += dt; var q = A.player, w = Math.min(6, Math.floor(TM.pop() / 5)), i, o, d, k, X, Z; if (BD && BD.day !== day) { BD.day = day; BD.m.color.set(day ? '#ffffff' : '#c3c6de'); }
      visitors(dt);
      while (walkers.length < w) (function (k) { o = { d: k * 24, s: null }; walkers.push(o); var O = o; var live = TM.lots().map(function (l) { var b = TM.at(l.i); return b && b.kind.who; }), on = walkers.map(function (z) { return z.who; }); o.who = GUEST.filter(function (g) { return live.indexOf(g) < 0 && on.indexOf(g) < 0 && opt.town.people && opt.town.people(g); })[0]; if (o.who) person(o.who, function (tx) { if (dead || O.out) return; O.s = new T3.Sprite(new T3.SpriteMaterial({ map: tx.idle, transparent: true, alphaTest: 0.3 })); O.s.center.set(0.5, 0.066); O.k = O.who === 'kodomo' ? 1.55 : 2; O.s.scale.set(O.k, O.k, 1); O.s.visible = false; scene.add(O.s); }); })(walkers.length);
      for (i = 0; i < walkers.length; i++) { o = walkers[i]; if (!o.s) continue; o.s.visible = day; if (!day) continue; d = o.s.position; if (!opt.still && Math.hypot(q.x - d.x, q.z - d.z) > 1.8) o.d = (o.d + dt * (i ? 1 : 1.5)) % 144; k = o.d % 36; w = Math.floor(o.d / 36); X = [k - 18, 18, 18 - k, -18][w]; Z = [18, 18 - k, -18, k - 18][w]; d.set(X, opt.still ? 0 : Math.abs(Math.sin(o.d * 4)) * 0.08, Z); }
    }
    // ---- 町の外の世界（soto.js） ----
    var SO = null, result = null, BU = null;
    function fieldKids() { return BU && A && opt.toi && !deep && !inside() && !ride && !going && !resting && !MT && !MW && !KZ && !SO.out(A.player) && !$('.tc-ov'); }
    function wild() { if (opt.soto && TM && root.TochiSoto && root.Aruku3D) { SO = root.TochiSoto.run({ T3: T3, scene: scene, V: V, C: C, opt: opt.soto, still: opt.still, small: opt.small, snd: snd, msg: outsideTip, pics: pics }); el.classList.add('so'); }
      if (SO && root.TochiBuro) BU = root.TochiBuro.run({ T3: T3, scene: scene, V: V, C: C, SO: SO, el: el, opt: opt, solid: ground, land: function () { return LAND; }, copy: copy, F: F, kana: kana, seen: seen3, snd: snd, msg: msg, te: root.Aruku3D.HIT, onHit: function () { learned('hit'); },
        refresh: function () { if (grp === 'zai') pal(); marks(); },
        select: function (b) { grp = b.g; pick = b.id; tool = 'put'; pal(); marks(); if (mate) mate.joy = 2; } });
      if (SO && TM && opt.tabi && root.TochiNoriba && root.TochiYuku && root.TochiTabi) NB = root.TochiNoriba.make({ T3: T3, scene: scene, V: V, C: C });
      if (SO && root.TochiUmi) UM = root.TochiUmi.run({ T3: T3, scene: scene, V: V, C: C, still: opt.still, snd: snd, msg: msg, opt: opt.umi, top: root.TochiSoto.top, hash: root.TochiSoto.hash, far: SO.wet, day: function () { return day; }, sky: function () { V.day(day); } });
      if (SO && root.TochiNaka) { tw = root.TochiSoto.tower(); NK = root.TochiNaka.make({ T3: T3, scene: scene, V: V, C: C, still: opt.still, snd: snd, msg: msg, day: function () { return day; }, tall: function () { return el.clientWidth < el.clientHeight; }, fade: fade, lamp: lamp, top: tw.top, img: BASE + '../img/', michi: function (t) { (t === 'ie' ? toIe : mura)(); }, moved: function () { if (mate) { mate.trail = []; mate.x = A.player.x; mate.y = A.player.y; mate.z = A.player.z; } spotT = null; } }); } }
    // ---- 建物の中（naka.js）：ドアまで歩くと入る ----
    var UM = null, NK = null, tw = null, veil = null, near1 = null;
    function fade(f, no) { if (!veil) { veil = document.createElement('div'); veil.className = 'tc-veil'; el.appendChild(veil); } void veil.offsetWidth; veil.classList.add('on'); setTimeout(function () { try { if (!dead && A) f(); else { busy = false; if (no) no(); }   /* 幕の間に「建てる」へ かわって f を呼ばなかった時も、動けるように */ } finally { setTimeout(function () { if (veil) veil.classList.remove('on'); }, 90); } }, opt.still ? 40 : 240); }
    // ---- 地下（chika.js）：外の道の はしごから入る。土地（W）を 地下の世界に入れかえるので、置く・こわす・ぬる・もどす は そのまま使える ----
    var CAVE = null, SEA = null, UI = null, tellT = 0, LAND = null, deep = 0, hid1 = [], hold2 = null, dugN = 0;   // hold2＝着いてから、まだ左の輪を はなしていない（たおしたままで 次々に下りてしまわないように）。はしごの上で はなした時は 2＝もう一度 0.4秒 たおし続けたら はしごを使う
    function cave(d) { var o = {}; Object.keys(RULE).forEach(function (k) { o[k] = RULE[k]; }); Object.defineProperty(o, 'pool', { get: function () { return RULE.pool; } }); Object.defineProperty(o, 'traded', { get: function () { return RULE.traded; } }); var K1 = root.TochiChika || { fill: function () {} }; o.cave = K1.fill; o.way = K1.way; return C.make(d || null, o); }
    function hatch() { var H = root.TochiChika && NK && opt.chika && root.TochiChika.HATCH, g, a; if (!H) { if (opt.chika) opt.chika = null; return; } g = V.item(C.KEY.n_shita.id); g.scale.setScalar(1.35); g.position.set(H[0], 0.72, H[1]); scene.add(g); NK.board('ちかへ', 1, H[0], 1.75, H[1], scene); }
    // ---- 海の中の家（umiie.js）：海の底の 小さいドームから入る。地下と同じく W を入れかえる。deep＝0 外、1 地下、2 海の中の家 ----
    function sea1(d) { var o = {}, H = root.TochiUmiie || { fill: function (C, a) { a.fill(0); } }; Object.keys(RULE).forEach(function (k) { o[k] = RULE[k]; }); Object.defineProperty(o, 'pool', { get: function () { return RULE.pool; } }); Object.defineProperty(o, 'traded', { get: function () { return RULE.traded; } }); o.fill = H.fill; o.dome = H.dome; o.way = H.way; return C.make(d || null, o); }
    function bay() { if (!root.TochiUmiie || !NK || !UM || !opt.umi || !opt.umi.ie) return; UI = root.TochiUmiie.make({ T3: T3, scene: scene, V: V, C: C, NK: NK, top: root.TochiSoto.top, hash: root.TochiSoto.hash, still: opt.still, day: function () { return day; } }); UI.mini(SEA); if (!SEA && opt.go !== 'umi') setTimeout(function tell() { if (dead || SEA) return; if (!A || deep || busy || $('.tc-ov') || $('.tc-msg.on') || !inland(A.player.x, A.player.z)) return setTimeout(tell, 1000); if (first('gate')) msg('家《いえ》の 前《まえ》に、<br><b>「うみの いえ」</b>の 入口《いりぐち》が あるよ！', 5000); tellT = 14; }, 3000); }
    function pals() { if (mate) { var q = A.player; mate.trail = []; mate.x = q.x - 0.9; mate.y = q.y; mate.z = q.z + 0.6; } }
    function dive2() {
      if (busy || !UI) return; busy = true; snd('dodge'); fade(function () { busy = false; if (!SEA) SEA = sea1(null); var H = root.TochiUmiie; A.player.put(H.IN[0], 0.02, H.IN[1], 0); UM.tick(0.001); A.player.step(0.001, 0, 0, false); swap(2); A.cam.snap(0); pals(); if (first('dome')) { msg('海《うみ》の中《なか》の 家《いえ》だよ。<br>ここにも 家《いえ》を 建《た》てられるよ！', 4500); } });
    }
    function rise() {
      if (busy) return; busy = true; snd('dodge'); fade(function () { busy = false; swap(0); UI.mini(SEA); var D = root.TochiUmiie.DOOR; A.player.put(D[0] - 6.8, root.TochiSoto.top(Math.floor(D[0] - 6.8), D[1]) + 2.2, D[1] + 0.5, 0); A.player.step(0.001, 0, 0, false); UM.tick(0.001); A.cam.snap(0); hold3 = true; pals(); marks(); });
    }
    var hold3 = false;   // 海の家から出た直後：押したままの指をはなすか、はなれるまで、入口は効かない（すぐ もどされないように）
    function ashore() { if (busy) return; busy = true; snd('tap'); fade(function () { busy = false; swap(0); UI.mini(SEA); var G = root.TochiUmiie.GATE; A.player.put(G[0] + 2.4, 0.03, G[1], 0); A.cam.snap(0); hold3 = true; pals(); marks(); }); }   // 「いえへ」の ドア：家の前の入口へ
    function look2() { if (A) A.cam.aim = { yaw: 0, pitch: 1.02, dist: el.clientWidth < el.clientHeight ? 9.5 : 7.6 }; }
    function swap(on) { kz(); mw();                                                         // 地下と 外を入れかえる。外の物は けさずに かくすだけ
      flush(); on = +on; deep = on; W = on === 3 ? YK.W : [LAND, CAVE, SEA][on]; opened = []; spotT = null; tapped = false; if (on) { var keep = [V.land, A.hito && A.hito.root, mate && mate.b.o]; hid1 = scene.children.filter(function (c) { return c.visible && keep.indexOf(c) < 0 && !c.isLight && c !== A.shade; }); hid1.forEach(function (c) { c.visible = false; }); } else { hid1.forEach(function (c) { c.visible = true; }); hid1 = []; }
      el.classList.toggle('deep', on === 1); el.classList.toggle('umie', on === 2); el.classList.toggle('town', !on || on === 3); el.classList.toggle('tabi', on === 3); V.fence.visible = on < 2; if (UI) UI.g.visible = on === 2; if (MD) MD.visible = false; V.use(W, on === 1); if (on === 1 || on === 3 && YK.land.cave) V.cave(); else { V.day(day || on === 3); if (on === 2) UI.look(); roof = C.H; V.cap(0); A.cam.aim = null; } tool = 'put'; lamp(); marks();
    }
    function at1(c, f) { var q = A.player; q.put(c[0] - 15.5, root.TochiChika.FL[f] - C.BASE + 0.02, c[1] - 15.5, 0); roof = root.TochiChika.FL[f] + 2; V.cap(roof); if (MD) MD.visible = !f; look2(); A.cam.snap(0); hold2 = 1; if (mate) { mate.trail = []; mate.x = q.x; mate.y = q.y; mate.z = q.z; } }
    function down0() { var K1 = root.TochiChika; if (!CAVE) CAVE = cave(null); if (opt.chika.day !== opt.chika.now) { K1.grow(C, CAVE, +String(opt.chika.now).replace(/\D/g, '') || 1); opt.chika.day = opt.chika.now; } swap(true); store(); }
    function inn() {
      var K1 = root.TochiChika; busy = true; snd('tap'); fade(function () { busy = false; down0(); at1([15, 15], 0); msg('家《いえ》の 地下《ちか》だよ。<br>「たたく」で かべを ほろう！', 4200); });
    }
    // ---- 村と家を つなぐ地下の道（naka.js の MICHI）：村の入口 ⇔ 道 ⇔ 家の地下1階の とびら。村が無い所（試すページ）では出さない ----
    var MD = null, mdn = 0, mdh = false;                                                    // MD＝地下1階の とびら、mdh＝道から着いて、まだ左の輪を はなしていない（たおしたままで 村へ もどってしまわないように）、mdn＝とびらの方へ 歩き続けたコマ数
    function murado() { if (!opt.mura || !NK || !opt.chika || !root.TochiChika) return; var K1 = root.TochiChika, x = K1.MURA[0] - 15.5, y = K1.FL[0] - C.BASE, z = K1.MURA[1] - 16, d = V.item(C.KEY.door.id); MD = new T3.Group(); d.scale.setScalar(1.1); d.position.set(x, y + 1.1, z + 0.12); MD.add(d); NK.picture('machi.webp', x, y + 2.5, z + 0.1, 0.85, MD); MD.visible = false; scene.add(MD); }
    function toIe() { if (busy) return; busy = true; snd('tap'); fade(function () { busy = false; var K1 = root.TochiChika, b = K1.BY, y = K1.FL[0]; NK.leave(A); down0(); at1(CAVE.id(b[0], y, b[1]) || CAVE.id(b[0], y + 1, b[1]) ? [15, 15] : b, 0); mdh = true; mdn = 0; msg('家《いえ》の 地下《ちか》に ついたよ！', 3200); }); }
    function mura() { if (busy) return; busy = true; snd('tap'); fade(function () { result = { go: 'mura' }; close(); }); }
    function toMura() { busy = true; snd('tap'); fade(function () { busy = false; swap(false); NK.start(A, 'ie'); marks(); }); }
    function mdoor() { if (!MD || busy) return; var K1 = root.TochiChika, q = A.player, m = K1.MURA, h = q.y - K1.FL[0] + C.BASE, full = function (z) { return CAVE.id(m[0], K1.FL[0], z) || CAVE.id(m[0], K1.FL[0] + 1, z); }, r = full(m[1] + 1) ? 2.1 : full(m[1]) ? 1.1 : 0.75, on = Math.abs(h) < 1 && Math.abs(q.x - m[0] + 15.5) < 0.75 && Math.abs(q.z - m[1] + 15.5) < r;   /* とびらの前に 前からブロックがある家では、手前で とびらが開く */
      MD.visible = h > -2.5; if (mdh) { if (Math.hypot(A.pad.x, A.pad.y) < 0.2) mdh = false; return; } mdn = on && Math.hypot(A.pad.x, A.pad.y) > 0.2 && Math.cos(q.yaw) > 0.5 ? mdn + 1 : 0; if (mdn > 6) { mdn = 0; toMura(); } }
    // ---- 旅先の土地（yuku.js・tabi.js）：駅や空港から行く。deep＝3。ここでは 置けない。「たたく」か さわると、何でも ほれる（ふえない）。光る物は 問題を1つ解くと取れる ----
    var NB = null, YK = null, ride = false, hold4 = false, ektx = null;                              // ride＝乗り物の画面・行き来の幕の間（家の側は 描くのも 動くのも止める）、hold4＝着いてから、まだ帰る所を はなれていない
    // 旅の側にわたす物。sc＝その土地だけの入れ物（中の物は、帰る時に ここで片づける）。土地の中の座標は W と同じ 0〜31 のます、at()＝主人公のいるます。駅と空港（sc なし）は 外の座標のまま
    function ctx(sc) { return { T3: T3, scene: sc || scene, V: V, C: C, get W() { return W; }, get player() { return A && A.player; }, get cam() { return A && A.camera; }, at: function () { var q = A.player; return [q.x + C.W / 2, q.y + C.BASE, q.z + C.D / 2]; }, el: el, ren: ren, still: opt.still, small: opt.small, snd: snd, msg: function (t, sec) { msg(t, (sec || 3) * 1000); }, ask: ask, say: say }; }
    function shut3() { var o = YK; if (!o) return; try { if (o.land.close) o.land.close(o.ctx); } catch (e) { console.error(e); } scene.remove(o.g); o.g.traverse(function (m) { if (m.geometry) m.geometry.dispose(); [].concat(m.material || []).forEach(function (k) { if (k.map) k.map.dispose(); k.dispose(); }); }); YK = null; }
    // 行く（id）・家へもどる（null）。着いたら終わる Promise を返す。o.onHome()＝帰る所に来た時に呼ぶ（帰りの乗り物を見せてから、旅の側が tabi(null) を呼ぶ）。無ければ すぐ家へ
    function tabi(id, o) {
      var T = root.TochiTabi, land = id && T && T.LAND[id]; if (!A || dead || !opt.tabi || !root.TochiYuku || id && !land || !id && deep !== 3 || busy && !ride) return Promise.resolve(false); ride = busy = true; flush();
      return new Promise(function (ok) { fade(function () {
        try { if (id) come(land, o || {}); else gone(); } catch (e) { console.error(e); if (deep === 3) swap(0); shut3(); }
        ride = busy = false; size(); ok(true);
      }, function () { ride = false; ok(false); }); });   // 幕の間に 閉じた・建てる画面にかわった時も、待ちを残さない
    }
    function come(land, o) {
      if (deep) swap(0); if (YK) shut3(); if (NK) NK.leave(A); if (UM) UM.hide(); var q = A.player, R3 = { all: function () { return RULE.all(LAND); }, have: RULE.have, get pool() { return RULE.pool; } }, a = land.at;
      YK = root.TochiYuku.make(C, land, opt.tabi.d[land.id], opt.tabi.now, R3); YK.o = o; YK.at = [q.x, q.y, q.z, A.cam.yaw]; YK.g = new T3.Group(); YK.g.position.set(-C.W / 2, -C.BASE, -C.D / 2); swap(3); scene.add(YK.g); YK.ctx = ctx(YK.g); if (!land.cave) { V.ground.visible = true; if (land.sky) { scene.background = new T3.Color(land.sky); scene.fog.color.set(land.sky); } }
      q.put(a[0] - 16, a[1] - C.BASE + 0.03, a[2] - 16, a[3]); A.cam.snap(a[3]); hold4 = true; pals(); V.flush(); msg(land.n + 'に ついたよ！<br>光《ひか》る わくを さがして 「たたく」！', 5000);
    }
    function gone() { if (!YK) return; var t = YK, g = t.gift(opt.tabi.now); if (g) { opt.tabi.d[t.land.id] = t.save(); g = opt.tabi.gift(g.k, g.n, opt.tabi.d) || g; } swap(0); shut3(); A.player.put(t.at[0], t.at[1] + 0.03, t.at[2], t.at[3]); A.cam.snap(t.at[3]); pals(); marks(); if (g) setTimeout(function () { if (!dead && A) mote(g, 0, t.land); }, 400); }
    function goHome() { if (busy || deep !== 3) return; snd('tap'); if (!YK.o.onHome) { tabi(null); return; } ride = busy = true; flush(); try { YK.o.onHome(); } catch (e) { console.error(e); tabi(null); } }
    // 旅の部品（乗り物・出会い・地図）は、家が出てから うしろで読む。読めなければ、駅で押した時に もう一度
    var GO = null, going3 = false, goT = 0; function tabigo() {
      if (GO || going3 || dead) return; going3 = true; var N = BASE + '../mini/', J = function (l) { return l.reduce(function (p, q) { return p.then(function () { return script(q[0] + VER, q[1]); }); }, Promise.resolve()); };
      Promise.all([J([[N + 'nihon_map.js', 'NihonMap'], [BASE + 'henkei.js', 'TochiHenkei'], [BASE + 'tetsu.js', 'TochiTetsu']]), J([[BASE + 'tobu_map.js', 'TobuMap'], [BASE + 'tobu.js', 'TochiTobu']]), J([[N + 'nihon_core.js', 'NihonCore'], [N + 'sekai_map.js', 'SekaiMap'], [N + 'sekai_core.js', 'SekaiCore'], [BASE + 'chiri.js', 'TochiChiri']]).catch(function (e) { console.error(e); }), J([[BASE + 'deai.js', 'TochiDeai'], [BASE + 'tabi_go.js', 'TochiGo']]), glb(N + 'm/norimono.glb' + VER)]).then(function (r) {
        if (dead) return; var n = document.createElement('div'); n.className = 'tc-noru'; el.appendChild(n); GO = root.TochiGo.make({ d: opt.tabi.d.go = opt.tabi.d.go || {}, save: function () { opt.tabi.onSave(opt.tabi.d); }, day: function () { return opt.tabi.now; }, part: r[4], ekiAt: root.TochiNoriba.ROBO, kukoAt: root.TochiNoriba.KROBO, small: opt.small, still: opt.still, F: F, say: say, noru: n, home: { tabi: tabi, walk: function () { return A; }, get deep() { return deep; } } });
      }).catch(function (e) { console.error(e); goT = -20; }).then(function () { going3 = false; });
    }
    // 駅（eki）・空港（kuko）で押した時。行って帰るまでが 1つの Promise。土地を歩いている間は ride を外す（tabi の中）
    async function noriba(k) { if (busy) return; if (!GO) return tabigo(), msg('いま 準備《じゅんび》しているよ。<br>ちょっと まってね。');  ride = busy = true; snd('tap'); flush(); try { await GO[k](ektx = ektx || ctx()); } catch (e) { console.error(e); } if (dead) return; if (deep === 3) { ride = true; await tabi(null); } ride = busy = false; if (!dead) size(); }
    function near3() { var b = YK.land.back, q = A.player; return Math.hypot(q.x + 16 - b[0], q.z + 16 - b[1]) < b[2]; }   // land.kaeru＝ふんでも帰らず、乗り物の前で「帰る」のボタンを出す（後ろへ下がっただけで 帰りが始まらないように）
    function back3() { if (YK.land.kaeru) return; var b = YK.land.back, q = A.player, on; if (!b || busy) return; on = Math.hypot(q.x + 16 - b[0], q.z + 16 - b[1]) < b[2]; if (hold4) { if (!on && Math.hypot(A.pad.x, A.pad.y) < 0.2) hold4 = false; return; } if (on) goHome(); }
    // 向いている方の、いちばん近い ほれる所：1マス先の 足もと・頭の高さ。光る物は、1つ下の段でも 取れる
    // 光る物の そばにいる（2マスほど。手前に立っている時だけ）。今日 まだ1つも取っていない子は、向きに関係なく「たたく」で取れる（最初の1つで つまずかないように）
    function soba3() {
      if (!A || deep !== 3 || !YK) return null; var q = A.player, x = q.x + 16, z = q.z + 16, y = q.y + C.BASE, b = null, d = 2.8;
      YK.ore.forEach(function (g) { var p = g.at, a = p[0] + 0.5, c = p[2] + 0.5, e = Math.hypot(a - x, c - z); if (e < d && Math.abs(p[1] - y) < 2.2 && [0.3, 0.5, 0.7].every(function (k) { var u = Math.floor(a + (x - a) * k), v = Math.floor(c + (z - c) * k); return u === p[0] && v === p[2] || !W.id(u, p[1], v); })) { d = e; b = g; } }); return b;
    }
    function face3() {
      if (!A || deep !== 3) return null; var s3 = !YK.rec.l.length && soba3(); if (s3) return { g: s3 }; var q = A.player, fx = -Math.sin(q.yaw), fz = -Math.cos(q.yaw), y = Math.floor(q.y + 0.1) + C.BASE, X = Math.floor(q.x + 16), Z = Math.floor(q.z + 16), h = Math.abs(fx) > Math.abs(fz), l = [[X + (h ? Math.sign(fx) : 0), Z + (h ? 0 : Math.sign(fz))], [X + (h ? 0 : Math.sign(fx)), Z + (h ? Math.sign(fz) : 0)]];
      for (var i = 0; i < 2; i++) { var a = [0, 1].map(function (j) { return [l[i][0], y + j, l[i][1]]; }), g = a.concat([[l[i][0], y - 1, l[i][1]]]).filter(function (p) { return YK.gem(p[0], p[1], p[2]); })[0], r = a.filter(function (p) { return YK.can(p[0], p[1], p[2]); }); if (g) return { g: YK.gem(g[0], g[1], g[2]) }; if (r.length) return { l: r }; } return null;
    }
    function hew(l) { var r = YK.dig(l); if (!r.length) return snd('guard'); snd('dig'); r.forEach(function (c) { V.puff(c.at[0], c.at[1], c.at[2], root.TochiView.puff(c.id), r.length > 1 ? 5 : 8); }); if (mate && mate.joy < 0.3) mate.joy = 0.7; need = 2; store(); loose(); }
    function dig3() { swT = 0.3; sw = 0.0001; if (!swM) ring(); scene.add(swR); var f = face3(); if (!f) return rustle(); if (f.g) gem3(f.g); else hew(f.l); }
    function tap3(px, py) {
      if (busy || !A || $('.tc-ov')) return; var r = el.getBoundingClientRect(), c = A.camera, v = new T3.Vector3((px - r.left) / r.width * 2 - 1, -(py - r.top) / r.height * 2 + 1, 0.5).unproject(c), o = c.position, d = v.sub(o).normalize(), h = W.ray([o.x + C.W / 2, o.y + C.BASE, o.z + C.D / 2], [d.x, d.y, d.z], false, 0, 0); if (!h) return;
      var p = h.cell, q = A.player, g = YK.gem(p[0], p[1], p[2]), s3 = !g && !YK.rec.l.length && soba3(); if (s3 && Math.abs(s3.at[0] - p[0]) < 2 && Math.abs(s3.at[1] - p[1]) < 3 && Math.abs(s3.at[2] - p[2]) < 2) g = s3; if (Math.hypot(p[0] - 15.5 - q.x, p[2] - 15.5 - q.z) > 4 || Math.abs(p[1] - C.BASE - q.y) > 4.5) return msg('もう少《すこ》し 近《ちか》くへ行《い》こう。'); if (g) return gem3(g); if (YK.can(p[0], p[1], p[2])) hew([p]); else no('hard', p);
    }
    var gem3s = {};
    async function gem3(g) {                                                      // 光る物：問題を1つ解くと 取れる。やめたら そのまま（途中から続けられる）
      if (busy) return; busy = true; var t = YK, key = t.land.id + g.i, p = g.at; try {
        V.flash(p[0], p[1], p[2], '#ffe46b'); snd('hit'); await wait(opt.still ? 60 : 300); if (dead) return; var B = gem3s[key] = gem3s[key] || {}, r = await toi(B, opt.chiri && root.TochiChiri && root.TochiChiri.L[t.land.id] ? function (b) { return opt.chiri(b, t.land.id); } : null); if (dead || !A || !r || YK !== t) return; if (t.ore.indexOf(g) < 0) return; var fin = function () { t.take(g); opt.tabi.d[t.land.id] = t.save(); return opt.tabi.d; }, m = opt.tabi.take(B, t.land.ore, t.land.per, fin) || { k: t.land.ore, n: t.land.per }; if (t.ore.indexOf(g) >= 0) fin();   /* 材料と「取った」を 1回の保存に まとめる（片方だけ残ると、同じ物が もう一度出る）。fin は、材料が入った後に呼ばれる */
         store(true); delete gem3s[key]; V.puff(p[0], p[1], p[2], t.land.iro || '#7fe9ff', 14); snd('win');
        if (t.land.onOre) try { t.land.onOre(t.ctx, p); } catch (e) { console.error(e); } if (mate) mate.joy = 2; await mote(m, r.n, t.land, seen3(p[0] - 15.5, p[1] - C.BASE + 1, p[2] - 15.5));
      } finally { busy = false; }
    }
    // もらった物を見せる（材料は、もう 記録に入っている）。r＝いっしょに増えたブロックの数
    async function mote(m, r, land, from) {
      if (opt.have) opt.have[m.k] = (opt.have[m.k] || 0) + m.n; grp = 'zai'; pal(); marks(); if (r) chip(); var b = C.KEY[m.k], l = [{ img: pics[b.id].toDataURL(), n: m.n, name: F(b.n), use: F(from ? '家《いえ》に おける' : land.n + 'の おみやげ'), snd: 'item' }]; if (r) l.push({ img: pics[10].toDataURL(), n: r, name: 'ブロック', use: F('家《いえ》を 建《た》てる'), snd: 'item' }); if (root.Loot) await root.Loot.play(l, { from: from || seen3(A.player.x, A.player.y + 1, A.player.z), box: el, still: opt.still });
    }
    function out1() { if (deep !== 1 || busy) return; busy = true; snd('tap'); fade(function () { busy = false; swap(false); var H = root.TochiChika.OUT; A.player.put(H[0], 0.03, H[1], 0); A.cam.snap(0); near1 = 'h'; if (mate) { mate.trail = []; mate.x = H[0] - 0.9; mate.y = 0; mate.z = H[1]; } marks(); }); }
    function stairs(dt) {                                                         // はしごに ふれたら、上の階・下の階へ
      if (busy) return; var on1 = Math.hypot(A.pad.x, A.pad.y) > 0.2, K1 = root.TochiChika, q = A.player, x = q.x + 16, z = q.z + 16, f = K1.FL.indexOf(Math.floor(q.y + 0.1) + C.BASE), u = Math.hypot(x - K1.UP[0] - 0.5, z - K1.UP[1] - 0.5) < 0.8, d = f < 2 && Math.hypot(x - K1.DN[0] - 0.5, z - K1.DN[1] - 0.5) < 0.7; if (f < 0 || !u && !d) { if (!on1 || hold2 > 1) hold2 = null; return; } if (hold2) { if (hold2 === 1) hold2 = on1 ? 1 : 2; else if (on1) hold2 += dt; if (hold2 < 2.4) return; hold2 = null; } if (u && !f) return out1();
      busy = true; snd('tap'); fade(function () { busy = false; at1(u ? [K1.DN[0] - 1, K1.DN[1] + 1] : [K1.UP[0], K1.UP[1] + 2], f + (u ? -1 : 1)); msg('地下《ちか》' + (f + (u ? 0 : 2)) + '階《かい》だよ。', 2000); });
    }
    // 向いている方の、ほれる所 [x, y, z]。1マス先、ななめを向いている時は 近い方
    function face() { if (!A || deep !== 1) return null; var q = A.player, fx = -Math.sin(q.yaw), fz = -Math.cos(q.yaw), y = Math.floor(q.y + 0.1) + C.BASE, X = Math.floor(q.x + 16), Z = Math.floor(q.z + 16), h = Math.abs(fx) > Math.abs(fz), l = [[X + (h ? Math.sign(fx) : 0), Z + (h ? 0 : Math.sign(fz))], [X + (h ? 0 : Math.sign(fx)), Z + (h ? Math.sign(fz) : 0)]]; for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) { var b = W.info(l[i][0], y + j, l[i][1]); if (b && b.nat && !b.hard) return [l[i][0], y, l[i][1]]; } return null; }
    // 地下の段：ほった道は 高さ2マスなので、1段の上へ のぼるには、今いる所と 段の上の天井も 1マスずつ いる。段の前で 跳ぶ・たたく時に、いっしょに ほる（ブロックは ふえない。置いた物と 光る石は こわさない）
    // 実際に ぶつかっている段だけを返す { d: 向き, x: 段の列, z: 段の列 }。歩きたい向きに 体の前の列（体が2列に またがる時は2列）を見て、1マスの高さの物だけの時。横にある物や、高い壁は 入れない（Astra3 12-29：いすの横を通るだけで 天井をほっていた）
    function cols(a) { var w = root.Aruku3D.B.w - 0.001, l = [Math.floor(a - w)], b = Math.floor(a + w); if (b !== l[0]) l.push(b); return l; }
    function bump() {
      var q = A.player, w = root.Aruku3D.B.w, m = A.cam.dir(A.pad.x, A.pad.y), L = Math.hypot(m.x, m.z) || 1, y = Math.floor(q.y + 0.1), out = null, T = function (x, z, k) { return W.solidAt(x, y + k, z); };
      [[Math.sign(m.x), 0, Math.abs(m.x)], [0, Math.sign(m.z), Math.abs(m.z)]].sort(function (a, b) { return b[2] - a[2]; }).some(function (d) {
        /* ななめ：進む向きの半分より弱い時は、強い方の向きが 壁でふさがっていて、こちらへしか進めない時だけ（せまい通路） */
        var o1 = d[0] ? [0, Math.sign(m.z)] : [Math.sign(m.x), 0]; if (d[2] / L < 0.3 || d[2] / L < 0.5 && q.free(q.x + o1[0] * 0.12, q.y, q.z + o1[1] * 0.12)) return false; var c = d[0] ? q.x : q.z, s = d[0] || d[1], f = Math.floor(c + s * (w + 0.12)); if (f === Math.floor(c + s * (w - 0.001))) return false;
        var l = cols(d[0] ? q.z : q.x).map(function (k) { return d[0] ? [f, k] : [k, f]; }); if (!l.some(function (k) { return T(k[0], k[1], 0); }) || l.some(function (k) { return T(k[0], k[1], 1); })) return false; out = { d: d, l: l, k: l.join('/') + '/' + y }; return true;
      }); return out;
    }
    // 段（bump の答え）の上へ のぼるのに いる天井：体のある列・段の列・段から向こうへ おりる列の、足もとから2つ上
    function head(b) {
      var q = A.player, y = Math.floor(q.y + 0.1), l = []; if (b.one) l.push([Math.floor(q.x), Math.floor(q.z)]); else cols(q.x).forEach(function (x) { cols(q.z).forEach(function (z) { l.push([x, z]); }); });
      b.l.forEach(function (k) { l.push(k); for (var i = 1, x, z; i < 5; i++) { x = k[0] + b.d[0] * i; z = k[1] + b.d[1] * i; if (W.solidAt(x, y + 1, z)) break; l.push([x, z]); if (!W.solidAt(x, y, z)) break; } });   /* 段が続いていれば、続いている間と その先の おり口まで（4マスまで） */
      var r = W.hole(l.map(function (k) { return [k[0] + 16, y + 2 + C.BASE, k[1] + 16]; })); if (r.n) { r.at.forEach(function (c) { V.puff(c[0], c[1], c[2], '#a8713f', 4); }); snd('dig'); done(); } return r.n;
    }
    // たたいた時：まっすぐ前の1マス先が 段なら。自然の土の段は、その段を ほる方が先
    function ahead() {
      var q = A.player, fx = -Math.sin(q.yaw), fz = -Math.cos(q.yaw), h = Math.abs(fx) > Math.abs(fz), d = [h ? Math.sign(fx) : 0, h ? 0 : Math.sign(fz)], x = Math.floor(q.x) + d[0], z = Math.floor(q.z) + d[1], y = Math.floor(q.y + 0.1), b = W.info(x + 16, y + C.BASE, z + 16);
      if (b && (b.ore || b.nat && !b.hard) || !W.solidAt(x, y, z) || W.solidAt(x, y + 1, z)) return null; var l = cols(h ? q.z : q.x).map(function (k) { return h ? [x, k] : [k, z]; }), one = l.some(function (k) { return W.solidAt(k[0], y + 1, k[1]); }); return { d: d, l: one ? [[x, z]] : l, one: one };   /* となりの列が高い壁なら、まっすぐ前の列だけ */
    }
    function dig1() { swT = 0.3; sw = 0.0001; if (!swM) ring(); scene.add(swR); var st = ahead(); if (st && head(st)) { DN.t++; return; } var c = face(); if (c) dig(c[0], c[1], c[2]); else snd('put'); }
    async function dig(x, y, z) {
      for (var j = 0; j < 2; j++) { var o = W.info(x, y + j, z); if (o && o.ore) return gem(x, y + j, z); } var r = W.dig(x, y, z); if (!r.ok) return no(W.info(x, y, z) || W.info(x, y + 1, z) ? 'hard' : 'none'); snd('dig'); V.puff(x, y + 0.5, z, r.id === 120 ? '#a8713f' : '#a2a8b6', 9); done(); if (++dugN === 6) msg('ほった所《ところ》に、<br>ブロックや 家具《かぐ》を 置《お》けるよ。', 4200);
    }
    var gems = {};
    async function gem(x, y, z) {                                               // 光る石：問題を1つ解くと 取れる。やめたら そのまま
      if (busy) return; busy = true; try {
        V.flash(x, y, z, '#ffe46b'); snd('hit'); await wait(opt.still ? 60 : 300); if (dead) return; var B = gems[x + ',' + y + ',' + z] = gems[x + ',' + y + ',' + z] || {}, r = await toi(B); if (dead || !A || !r) return; var g = opt.chika.gem(B); W.nature(x, y, z, 0); W.dig(x, y, z); flush(); store(true); V.puff(x, y, z, '#7fe9ff', 14); snd('win'); if (opt.have) opt.have[g.k] = (opt.have[g.k] || 0) + g.n; if (mate) mate.joy = 2; if (r.n) chip(); grp = 'zai'; pal(); marks();
        var l = [{ img: pics[C.KEY[g.k].id].toDataURL(), n: g.n, name: F(C.KEY[g.k].n), use: F('家《いえ》に おける'), snd: 'item' }]; if (r.n) l.push({ img: pics[10].toDataURL(), n: r.n, name: 'ブロック', use: F('家《いえ》を 建《た》てる'), snd: 'item' }); if (root.Loot) await root.Loot.play(l, { from: seen3(x - 15.5, y - C.BASE + 1, z - 15.5), box: el, still: opt.still });
      } finally { busy = false; }
    }
    var gt = null, gT = 0; function gates() {                                                          // 中に入れるドア：灯台と、町の建物
      if (gt && gT++ % 60) return gt; var l = gt = [tw.door]; gT = 1; TM.lots().forEach(function (t) { var b = TM.at(t.i), k; if (!b || !root.TochiNaka.has(b.kind.k)) return; for (k in b.cells) if (b.cells[k] >> 2 === C.KEY.door.id) { var p = k.split(','), x = t.x + +p[0] + 0.5, z = t.z + +p[2] + 0.5, f = root.TochiMachi.front(t), dx = f[0] - x, dz = f[1] - z, h = Math.abs(dx) > Math.abs(dz); l.push({ k: b.kind.k, x: x, y: 0, z: z, dx: h ? Math.sign(dx) : 0, dz: h ? 0 : Math.sign(dz) }); } }); return l;
    }
    function enter(dt) {
      NK.tick(dt, A); if (!A || NK.busy || NK.room || NK.at) return; var q = A.player, hit = null; if (opt.chika && root.TochiChika && Math.hypot(q.x - root.TochiChika.HATCH[0], q.z - root.TochiChika.HATCH[1]) < 0.85 && q.y < 0.6) { if (!near1) { near1 = 'h'; inn(); } return; } if (UI && hold3) { if (Math.hypot(A.pad.x, A.pad.y) < 0.1 || !UI.edge(q)) hold3 = false; } if (UI && !hold3 && UM.on && UI.touch(q)) return dive2(); if (UI && !hold3 && UI.gate(q)) { if (!near1) { near1 = 'u'; dive2(); } return; } gates().forEach(function (d) { if (Math.hypot(q.x - d.x, q.z - d.z) < 0.95 && Math.abs(q.y - d.y) < 1.5) hit = d; }); if (!hit) { near1 = null; return; } if (near1) return; near1 = hit; NK.enter(A, hit);
    }
    // ---- その場の戦い（本人 12-28「そのままだと戦わずに逃げて勉強にならない」）：選ぶ画面は出さない。「たたく」で まわりをたたき、番をしているモンスターに当たると 問題が1つ。答えるたびに体力がへる ----
    //  問題は材料集めと同じ物（opt.toi）。1回目で合うと2、後で合っても1へる。やめたら 何もへらず、相手もそのまま
    // 地下の段を、押す順番や場所が ずれていても 越えられるように（先に とんで 後から倒す・少し手前で とぶ）：jw＝とぶを押してからの残り時間、ps＝段に当たったまま 押し続けた時間、hp＝天井をほった後、着地したら もう1回とぶ残り時間（hk の段に 当たっている間だけ。はなれたら消す）
    var jw = 0, ps = 0, hp = 0, hk = '', DN = { w: 0, j: 0, t: 0, h: 0 };                    // DN＝ほったわけ（歩いて・とんで・たたいて）と、もう1回とんだ数（点検用）
    function dan(dt) {
      var q = A.player, new1 = A.pad.jump && !jp, b; jw = new1 ? 0.8 : Math.max(0, jw - dt); hp = Math.max(0, hp - dt);
      if (deep !== 1 || $('.tc-ov')) { jw = ps = hp = 0; return; } b = Math.hypot(A.pad.x, A.pad.y) > 0.15 && bump(); if (!b) { ps = 0; if (q.on) hp = 0; return; } if (b.k !== hk && q.on) hp = 0; if (hp > 0 && q.on) { hp = 0; DN.h++; q.hop(11.2); return; } ps = q.on ? ps + dt : 0;
      if ((jw > 0 || ps > 0.35) && head(b)) { DN[jw > 0 ? 'j' : 'w']++; if (jw > 0 && !new1) { hp = 0.8; hk = b.k; } jw = ps = 0; }
    }
    var jp = false, rare = 0, sw = 0, swT = 0, swR = null, swM = null, down1 = false, tapped = false;
    function strike(dt) {
      swT = Math.max(0, swT - dt); var p = A.pad.act, on = p && !down1 || tapped; down1 = p; tapped = false; if (on && deep === 1 && !swT && !$('.tc-ov')) return dig1(); if (on && deep === 3 && !swT && !$('.tc-ov')) return dig3(); dan(dt); jp = A.pad.jump; if (!on || swT > 0 || NK && NK.busy || $('.tc-ov')) return; swT = 0.45; sw = 0.0001; snd('put');
      if (spotT && spotT.job) { sw = 0; return spotT.f(); }
      if (!swM) ring(); scene.add(swR);
      var f = !deep && SO && SO.out(A.player) && opt.soto.fight && !(UM && UM.on) ? SO.hit(A.player) : null; if (!f && fieldKids()) f = BU.hit(A.player); if (f) fight(f); else if (spotT && (spotT.nori || spotT.i === 'chest') && !busy) spotT.f(); else rustle();   // 貝・宝箱のそばの「たたく」は「開ける」と同じ
    }
    // 相手がいない時も、たたくと何か起きる（本人 12-29「叩くボタンがない」＝3Dの遊びは同じボタン）：まわりの木・花・さく・家具が ゆれて、つぶが まう。何もこわれず、何ももらえない
    function rustle() {
      var q = A.player, X = Math.floor(q.x), Y = Math.round(q.y), Z = Math.floor(q.z), l = [], i, j, k, home = deep || inland(q.x, q.z), r = NK && NK.room, sea = !deep && UM && UM.on; if (!opt.still) V.shake(q.x, sea ? root.TochiSoto.top(X, Z) : q.y, q.z, q.yaw); if (sea) { UM.foam(); return snd('dodge'); }
      for (i = -2; i <= 2; i++) for (j = -2; j <= 2; j++) for (k = 0; k < 4; k++) { var b = home ? W.info(X + i + 16, Y + k + C.BASE, Z + j + 16) : ground(X + i, Y + k, Z + j) && { id: r ? 9 : SO && SO.out(q) ? 6 : 11 }; if (b) l.push([Math.hypot(i, j) + k * 0.4, X + i, Y + k, Z + j, root.TochiView.puff(b.id)]); }
      l.sort(function (a, b) { return a[0] - b[0]; }); l.slice(0, 4).forEach(function (c) { V.puff(c[1] + 16, c[2] + C.BASE, c[3] + 16, c[4], 5); }); if (l.length) return snd('dodge'); var g = deep ? '#f3dc98' : r ? '#fff3a0' : '#8fdc6a'; for (i = 0; i < 4; i++) V.puff(q.x + 15.5 + Math.cos(i * 1.57) * 1.2, q.y + C.BASE - 0.4, q.z + 15.5 + Math.sin(i * 1.57) * 1.2, g, 3);   // 何も無い所は、足もとの 草や砂
    }
    function ring() { var g = new T3.RingGeometry(0.72, 1, 30, 1, 0, 4.9); g.rotateX(-Math.PI / 2); swM = new T3.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, side: T3.DoubleSide, depthWrite: false }); swR = new T3.Mesh(g, swM); }
    function swing(dt) {                                                         // くるっと回る（動きは js/aruku3d.js の人。島の shima_base.js と同じ）
      if (!sw) return; sw += dt / 0.32; var u = Math.min(1, sw), q = A.player, h = A.hito, s = Math.sin(u * Math.PI); if (h) { if (!opt.still) h.n.rotation.y = u * 6.283; if (h.q.armR) h.q.armR.rotation.z = -1.45 * s; if (h.q.armL) h.q.armL.rotation.z = 1.2 * s; }
      swR.position.set(q.x, q.y + 0.75, q.z); swR.scale.setScalar(2.6 * (0.55 + 0.45 * u)); swR.rotation.y = opt.still ? 0 : u * 7; swM.opacity = 0.85 * (1 - u * u); if (u >= 1) { sw = 0; if (h) h.n.rotation.y = 0; scene.remove(swR); }
    }
    function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
    async function fight(f) {
      if (busy) return; busy = true;
      try {
        if (mate && mate.b) mate.dash = [f.x, f.z, 0.0001]; await wait(opt.still ? 60 : 380); if (dead || !A) return;
        if (f.buro) { if (fieldKids()) await BU.fight(f, toi, A.player); return; }
        var r = await toi(f.B = f.B || { teki: 1 }); if (dead || !A || !r) return;
        var end = SO.hurt(f, r.ok ? 2 : 1, A.player); snd(end ? 'win' : 'hit'); if (r.n) chip(); if (!end) return msg((r.ok ? '当《あ》たった！' : 'できたね！') + ' もう1回《いっかい》 たたこう！', 2600);
        var g = opt.soto.win(f.b, f.d.id, f.B), at = seen3(f.x, f.y + 1.2, f.z), l = [], up; if (opt.have) opt.have[g.k] = (opt.have[g.k] || 0) + g.n; if (mate) mate.joy = 2; await wait(opt.still ? 60 : 420); if (dead) return;
        l.push({ img: pics[C.KEY[g.k].id].toDataURL(), n: g.n, name: F(C.KEY[g.k].n), use: F('家《いえ》に おける'), snd: 'item' }); if (r.n) l.push({ img: pics[10].toDataURL(), n: r.n, name: 'ブロック', use: F('家《いえ》を 建《た》てる'), snd: 'item' }); grp = 'zai'; pal(); marks();
        if (f.chest) { var c = opt.soto.open(f.chest); if (c) { if (opt.have) opt.have[c.k] = (opt.have[c.k] || 0) + c.n; l.unshift({ img: pics[C.KEY[c.k].id].toDataURL(), n: c.n, name: F(C.KEY[c.k].n), use: F('宝箱《たからばこ》の中《なか》'), snd: 'item' }); pal(); } }
        $('.tc-msg').classList.remove('on'); say('勝った！'); if (root.Loot) await root.Loot.play(l.concat(g.loot || []), { from: at, box: el, still: opt.still }); if (dead) return; await wait(root.Loot ? 900 : 0); if (dead) return;
        if (opt.soto.news) { up = await opt.soto.news(); if (dead) return; if (opt.have && opt.soto.kagu) { Object.assign(opt.have, opt.soto.kagu()); pal(); } if (up) { opt.pal = up; if (mate) { mate.b.close(); scene.remove(mate.b.o); } mate = null; friend(); } }
      } finally { busy = false; }
    }
    // 立体の場所が、画面のどこに見えるか [x, y]
    function seen3(x, y, z) { var v = new T3.Vector3(x, y, z).project(A.camera), r = el.getBoundingClientRect(); return [clamp(r.left + (v.x + 1) / 2 * r.width, r.left + 40, r.right - 40), clamp(r.top + (1 - v.y) / 2 * r.height, r.top + 90, r.bottom - 120)]; }
    var busy = false;
    async function box(t) {                                                      // 宝箱を開ける。材料集めと同じで、問題を1つ解くと開く（1回目で合わなくても、解ければ開く）
      if (busy) return; busy = true; try { await open1(t); } finally { busy = false; }
    }
    // 海の中の貝・しずんだ船の宝箱：問題を1つ解くと 開く。やめたら そのまま
    var kaiB = {};
    async function shell(u) {
      if (busy) return; busy = true; try {
        var q = A.player, B = kaiB[u.k] = kaiB[u.k] || {}, r = await toi(B); if (dead || !A || !r) return; var g = u.s ? opt.umi.gem(B, u.s.i) : opt.umi.open(B); if (!g) return; if (u.s) UM.open(u.s); else UM.chest(); snd('win'); if (opt.have) opt.have[g.k] = (opt.have[g.k] || 0) + g.n; if (mate) mate.joy = 2; if (r.n) chip(); grp = 'zai'; pal(); marks(); spotT = null; $('.tc-act').hidden = true;
        var l = [{ img: pics[C.KEY[g.k].id].toDataURL(), n: g.n, name: F(C.KEY[g.k].n), use: F('家《いえ》に おける'), snd: 'item' }]; if (r.n) l.push({ img: pics[10].toDataURL(), n: r.n, name: 'ブロック', use: F('家《いえ》を 建《た》てる'), snd: 'item' }); if (root.Loot) await root.Loot.play(l, { from: seen3(u.s ? u.s.x : q.x, u.s ? u.s.y + 1 : q.y + 1, u.s ? u.s.z : q.z), box: el, still: opt.still });
      } finally { busy = false; }
    }
    async function open1(t) {
      if (opt.toi) { if (await ask('宝箱《たからばこ》だ！<br>問題《もんだい》を 1つ 解《と》くと 開《あ》くよ。', [['atsu', '問題《もんだい》を 解《と》く'], ['l', 'あとで']]) || dead) return; if (!await toi()) return; }
      var g = opt.soto.open(t.k); if (!g) return; snd('win'); if (opt.have) opt.have[g.k] = (opt.have[g.k] || 0) + g.n; grp = 'zai'; pick = C.KEY[g.k].id; tool = 'put'; pal(); marks(); if (mate) mate.joy = 2; spotT = null; $('.tc-act').hidden = true; await ask('宝箱《たからばこ》を 見《み》つけた！<br>' + C.KEY[g.k].n + 'を ' + g.n + 'こ もらったよ。', [['ok', 'やった！']], prize(g));
    }
    // 地図：上が北。いまの場所・家・宝箱
    function chart() {
      var S = root.TochiSoto, d = document.createElement('div'), m = S.map(), at = function (x, z) { return 'left:' + (x + S.R) / S.R * 50 + '%;top:' + (z + S.R) / S.R * 50 + '%'; }, q = A ? NK && NK.room ? { x: NK.door.x, z: NK.door.z, yaw: A.player.yaw } : A.player : { x: K.x, z: K.z, yaw: 0 }; d.className = 'tc-map'; d.appendChild(m);
      d.insertAdjacentHTML('beforeend', '<em style="left:37%;top:11%">' + F('北《きた》') + '</em><em style="left:37%;top:85%">' + F('南《みなみ》') + '</em><em style="left:6%;top:50%">' + F('西《にし》') + '</em><em style="left:94%;top:50%">' + F('東《ひがし》') + '</em><span class="h" style="' + at(0, 0) + '">' + I.home + '</span>'); S.MARK.forEach(function (k) { var c = document.createElement('span'); c.style.cssText = at(k.x, k.z); c.className = opt.soto.has(k.k) ? 'b' : 'b no'; c.appendChild(copy(C.KEY.takara.id)); d.appendChild(c); var g = C.KEY[opt.soto.gift[k.k]], p = document.createElement('span'); if (!g) return; p.className = 'g'; p.style.cssText = at(k.x + (k.x ? 0 : 34), k.z + (k.x ? UI && k.k === 'umi' ? -34 : 34 : 0)); p.appendChild(copy(g.id)); d.appendChild(p); }); if (NB) ['eki', 'kuko'].forEach(function (k) { var a = root.TochiNoriba.AT[k]; d.insertAdjacentHTML('beforeend', '<span class="g u n" style="' + at(a[0], a[1]) + '">' + I[k] + '</span>'); }); if (UI) d.insertAdjacentHTML('beforeend', '<span class="g u" style="' + at(root.TochiUmiie.DOOR[0], root.TochiUmiie.DOOR[1] + 5) + '">' + I.home + '</span>'); d.insertAdjacentHTML('beforeend', '<span class="me" style="' + at(q.x, q.z) + '"><svg viewBox="0 0 24 24" style="transform:rotate(' + -q.yaw + 'rad)"><path d="M12 2l8 19-8-5-8 5z" fill="#ff3d2e" stroke="#fff" stroke-width="2.200" stroke-linejoin="round"/></svg></span>');
      return ask('ここは 東京《とうきょう》だよ。<br>赤《あか》い やじるしが、きみだよ。', [['ok', 'とじる']], d);
    }
    function keepTown() { if (opt.town.onSave) opt.town.onSave(JSON.parse(JSON.stringify(TM.d))); }
    // 読む名前と札の名前をそろえる。選ぶ列・地図・入口の看板で共通。
    var shortNames = {
      ie: '赤《あか》い家《いえ》', ie2: 'ピンクの家《いえ》', pan: 'パン屋《や》', mise: '果物屋《くだものや》',
      shokudo: 'ごはん屋《や》', tokei: '時計塔《とけいとう》', ike: '池《いけ》と橋《はし》',
      fune: '船《ふね》の広場《ひろば》', koubou: '木《き》の工房《こうぼう》', kajiba: 'かじ屋《や》',
      onshitsu: '花《はな》の温室《おんしつ》', butai: 'おまつり', hanamon: '花《はな》の門《もん》',
      izumi: 'にじの噴水《ふんすい》', akari: '灯《あか》り広場《ひろば》', hoshitou: '星《ほし》の塔《とう》'
    };
    var namePics = {}, platePics = {}, nearName;
    function townName(k) { return shortNames[k] || root.TochiMachi.BY[k].n; }
    function namePic(k) {
      if (namePics[k]) return namePics[k];
      var c = document.createElement('canvas'), g = c.getContext('2d');
      var text = townWord(townName(k)), words = [], w = 0, ruby = false;
      text.replace(/([一-龥々]+)《([^》]+)》|([^一-龥々]+)/g, function (_, kan, yomi, other) {
        var word = kan || other, size = Math.max(word.length*28, yomi ? yomi.length*17 : 0);
        words.push([word, yomi, w+size/2]); w += size;
        if (yomi) ruby = true;
        return _;
      });
      c.width = w+26; c.height = ruby ? 65 : 49;
      g.fillStyle = '#673d24'; g.fillRect(0,0,c.width,c.height);
      g.fillStyle = '#fff7d8'; g.fillRect(4,4,c.width-8,c.height-8);
      g.fillStyle = '#41291e'; g.textAlign = 'center';
      words.forEach(function (p) {
        g.font = 'bold 28px sans-serif'; g.fillText(p[0],13+p[2],c.height-14);
        if (p[1]) { g.font = 'bold 17px sans-serif'; g.fillText(p[1],13+p[2],21); }
      });
      namePics[k] = c; return c;
    }
    function platePic(k) {
      if (platePics[k]) return platePics[k];
      var c = document.createElement('canvas'), g = c.getContext('2d'), mark = V.badge(k);
      var pic = mark ? renderModel(mark,mark.children[0].geometry.boundingSphere.radius,0,0,128) : tilePic(k,1,0,0,1);
      c.width = 256; c.height = 156;
      g.fillStyle = '#ffe9ad'; g.fillRect(0,0,256,156);
      g.drawImage(pic,74,-4,108,108);
      var name = namePic(k), w = Math.min(246,name.width*54/name.height);
      g.drawImage(name,128-w/2,99,w,54);
      platePics[k] = c; return c;
    }
    function walkName(l, f) {
      if (!l || !A || deep || busy || editor || $('.tc-ov') || inside()) {
        if (nearName) nearName.hidden = true;
        return;
      }
      var p = new T3.Vector3(f[0],3.12,f[1]).project(A.camera);
      if (!nearName) {
        nearName = document.createElement('div'); nearName.className = 'tc-r7name'; el.appendChild(nearName);
      }
      nearName.hidden = p.z < -1 || p.z > 1 || Math.abs(p.x) > 1 || p.y < -1;
      if (nearName.hidden) return;
      if (nearName.dataset.building !== l.k) {
        nearName.dataset.building = l.k;
        nearName.innerHTML = F(townWord(townName(l.k)));
      }
      var w = el.clientWidth, h = el.clientHeight;
      var x = clamp((p.x+1)*w/2,63,w-63), y = clamp((1-p.y)*h/2,121,h-176);
      if (x > w-192) y = Math.max(y,w <= 560 ? 188 : 270);
      nearName.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-100%)';
    }
    function sign(l) {
      var c = document.createElement('canvas'), x = c.getContext('2d'), board = root.TochiMachi.SIGN;
      var f = l ? root.TochiMachi.front(l) : [board[0] + 1.5, board[1] + 0.5];
      c.width = 512; c.height = 300;
      x.fillStyle = '#855127'; x.fillRect(237, 120, 38, 180); x.fillRect(0, 0, 512, 208);
      x.fillStyle = '#fff3c8'; x.fillRect(10, 10, 492, 188);
      x.fillStyle = '#442817'; x.font = 'bold 42px sans-serif'; x.textAlign = 'center';
      x.fillText((l ? kana(root.TochiMachi.BY[l.k].n) : 'みち') + '　あと ' + (l ? TM.left(l) : 1) + 'もん', 256, 64, 462);
      var h = l ? meter(TM.cost(l), l.paid) : meter(1, 0), w = Math.min(400, 120 * h.width / h.height);
      x.drawImage(h, 256 - w / 2, 75, w, w * h.height / h.width);
      var tex = new T3.CanvasTexture(c); tex.colorSpace = T3.SRGBColorSpace;
      var s = signs[l ? l.i : 'road'] = new T3.Sprite(new T3.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.2 }));
      s.center.set(0.5, 0); s.scale.set(4, 2.34, 1); s.position.set(f[0], l ? 0 : 3, f[1]); s.userData.lot = l;
      scene.add(s);
    }
    function removeSign(i) {
      var old = signs[i];
      if (old) { scene.remove(old); old.material.map.dispose(); old.material.dispose(); delete signs[i]; }
    }
    function lot(i) {
      var l = TM.get(i), b = TM.at(i), g, site = TM.site(i);
      removeSign(i);
      V.unlot(lots[i]); delete lots[i];
      if (folk[i] && folk[i].child) { scene.remove(folk[i].child); folk[i].child.material.dispose(); }
      if (folk[i]) { scene.remove(folk[i].s); folk[i].s.material.dispose(); delete folk[i]; }
      if (!l || l.stored) return;
      var adorn = TM.adorn(l);
      site = root.TochiMachi.dressed(site, l.k, l.r, adorn);
      g = lots[i] = V.lot(site, false, b && !b.kind.dark ? [[4.5, 2, 6.5], [6.5, 2, 4.5], [4.5, 2, 2.5], [2.5, 2, 4.5]][l.r] : null, l);
      if (!l.job) V.entrance(g,l,platePic(l.k));
      g.userData.lot = i; V.townSides(g); V.distanceLot(g, site);
      if (l.job) { workFrame(g, l.k, l.n + 1, l.r); sign(l); }
      g.position.set(l.x, 0, l.z); scene.add(g); need = 2;
      if (l.k === 'pan' && adorn[1]) ['kodomo', 'tabi'].forEach(function (name, j) {
        person(name, function (tx) {
          if (dead || lots[i] !== g) return;
          var v = new T3.Sprite(new T3.SpriteMaterial({ map: tx.joy, transparent: true, alphaTest: 0.3 }));
          var pos = [[2.7 - j, 8.5], [8.5, 6.3 + j], [6.3 + j, 0.5], [0.5, 2.7 - j]][l.r];
          v.center.set(0.5, 0.06); v.scale.set(1.6, 1.6, 1); v.position.set(pos[0], 0, pos[1]);
          g.add(v); g.addEventListener('removed', function () { g.remove(v); v.material.dispose(); });
        });
      });
      if (b) person(b.kind.who, function (tx) { if (dead || lots[i] !== g || !TM.at(i) || TM.at(i).kind !== b.kind || folk[i]) return; var f = root.TochiMachi.front(l), s = new T3.Sprite(new T3.SpriteMaterial({ map: tx.idle, transparent: true, alphaTest: 0.3 })); s.center.set(0.5, 0.066); s.scale.set(2.1, 2.1, 1); s.position.set(f[0] + (l.r % 2 ? 0 : 1.6), 0, f[1] + (l.r % 2 ? 1.6 : 0)); scene.add(s); folk[i] = { s: s, tx: tx, joy: 0, y: 0, x: s.position.x, z: s.position.z, r: l.r, w: i * 1.7 }; neighbours();
        if (l.k === 'kouen') person('kodomo', function (kid) {
          if (dead || !folk[i] || folk[i].s !== s) return;
          var child = folk[i].child = new T3.Sprite(new T3.SpriteMaterial({ map: kid.idle, transparent: true, alphaTest: 0.3 }));
          folk[i].kid = kid; child.center.set(0.5, 0.066); child.scale.set(1.9, 1.9, 1);
          child.position.set(l.x + 4.5, 0, l.z + 4.5); scene.add(child);
        });
        need = 2;
      });
    }
    var faces = {}; function person(k, f) {
      if (faces[k]) return faces[k].tx ? f(faces[k].tx) : faces[k].l.push(f); var u = opt.town.people && opt.town.people(k), o = faces[k] = { l: [f] }, tx = {}, n = 0; if (!u) return;
      ['idle', 'joy'].forEach(function (p) { var m = new Image(); m.onload = function () { tx[p] = new T3.Texture(m); tx[p].colorSpace = T3.SRGBColorSpace; tx[p].needsUpdate = true; if (++n === 2) { o.tx = tx; o.l.forEach(function (g) { g(tx); }); } }; m.src = u[p]; });
    }
    function portrait(k, p) { var u = opt.town.people && opt.town.people(k), i = new Image(); i.className = 'tc-face'; i.alt = ''; if (u) i.src = u[p || 'idle']; return i; }
    function beside() {                                                          // 近くの 場所・住人を さがして、まん中のボタンに出す
      if (deep === 3 && YK && YK.land.kaeru && !busy && near3()) { if (!spotT || spotT.k !== 'kaeru') { spotT = { k: 'kaeru', t: '家《いえ》へ 帰《かえ》る', i: 'home', f: goHome }; $('.tc-act').innerHTML = I.home + '<span>' + F(spotT.t) + '</span>'; } $('.tc-act').hidden = !!$('.tc-ov'); return; }
      if (deep) { spotT = null; $('.tc-act').hidden = true; return; } if (!TM) return; var out = !inland(A.player.x, A.player.z); if (el.classList.contains('town') !== out) { el.classList.toggle('town', out); marks(); }
      var q = A.player, best = null, bd = 3.2;
      var inTown = out && Math.max(Math.abs(q.x), Math.abs(q.z)) < 38 && !inside();
      var makeBtn = $('.tc-r4open'), area = $('.tc-r4area');
      if (makeBtn.hidden === inTown) makeBtn.hidden = !inTown;
      guidePlace(inTown ? 'town' : out ? 'out' : 'walk');
      if (area.hidden !== (out && !inTown)) area.hidden = out && !inTown;
      if (area.dataset.place !== String(out)) {
        area.dataset.place = out;
        area.innerHTML = out ? I.town + 'まち' : I.home + F(townWord('じぶんの 土地《とち》'));
      }
      if (inTown && !busy && !going && (TM.d.rank > TM.d.fete || TM.news()) && !$('.tc-load,.tc-ov') && !document.querySelector('body > .ov')) noticeTown();
      TM.lots().forEach(function (l) {
        var f = root.TochiMachi.front(l), d = Math.hypot(q.x - f[0], q.z - f[1]);
        if (d < bd) { bd = d; best = l.i; }
      });
      Object.keys(folk).forEach(function (i) { var o = folk[i]; if (o.joy > 0) { o.joy -= 0.016; o.s.position.y = opt.still ? 0 : Math.abs(Math.sin(o.joy * 7)) * 0.35; if (o.joy <= 0) o.s.position.y = 0; } o.s.material.map = o.joy > 0 ? o.tx.joy : o.tx.idle; o.s.material.color.set(day ? '#ffffff' : '#8f96c8'); });
      var ld = NK && NK.near(q); if (ld) { if (!spotT || spotT.k !== 'light') { spotT = { k: 'light', t: '明《あ》かりを つける', i: 'moon', f: function () { NK.shine(); } }; $('.tc-act').innerHTML = I.light + '<span>' + F(spotT.t) + '</span>'; } $('.tc-act').hidden = !!$('.tc-ov'); return; }
      var nb = NB && out && root.TochiNoriba.near(q); if (nb) { var hj = nb === 'eki' && GO && !GO.d.ok && root.TochiGo; if (!spotT || spotT.k !== nb + hj) { spotT = { k: nb + hj, t: hj ? 'はめる' : '乗《の》る', nori: 1, f: function () { noriba(nb); } }; $('.tc-act').innerHTML = (hj ? I.kokoro : I[nb]) + '<span>' + F(spotT.t) + '</span>'; } $('.tc-act').hidden = !!$('.tc-ov') || nb === 'eki' && !!GO && !!GO.ima && GO.ima(); return; }
      if (UI && out && UI.near(q)) { if (!spotT || spotT.k !== 'umie') { spotT = { k: 'umie', t: '入《はい》る', i: 'home', f: dive2 }; $('.tc-act').innerHTML = I.dome + '<span>' + F(spotT.t) + '</span>'; } $('.tc-act').hidden = !!$('.tc-ov'); return; }
      var um = UM && out && UM.near(q); if (um) { if (!spotT || spotT.k !== um.k) { spotT = { k: um.k, t: '開《あ》ける', i: 'chest', f: function () { shell(um); } }; $('.tc-act').innerHTML = (um.s ? I.kai : I.chest) + '<span>' + F(spotT.t) + '</span>'; } $('.tc-act').hidden = !!$('.tc-ov'); return; }
      if (SO && out && SO.tabi && SO.tabi(q)) { if (!spotT || spotT.k !== 'tabi') { spotT = { k: 'tabi', t: '話《はな》す', i: 'yomi', f: async function () { var Z = root.Tsuna; if (await ask(Z.says('ie'), [['ok', '思《おも》い出《で》の絵《え》を 見《み》る'], ['l', 'またね']], tabiPic()) === 0 && !dead) Z.picture({ el: el, still: opt.still, say: opt.small }); } }; $('.tc-act').innerHTML = I.yomi + '<span>' + F(spotT.t) + '</span>'; } $('.tc-act').hidden = !!$('.tc-ov'); return; }
      var bx = SO && out && SO.near(q); if (bx) { if (!spotT || spotT.k !== 'x' + bx.k) { spotT = { k: 'x' + bx.k, t: '開《あ》ける', i: 'chest', f: function () { box(bx); } }; $('.tc-act').innerHTML = I.chest + '<span>' + F(spotT.t) + '</span>'; } $('.tc-act').hidden = !!$('.tc-ov'); return; }
      if (UI && UM && UM.on && q.x >= root.TochiUmi.X0 && !UM.close(q)) { if (!spotT || spotT.k !== 'umigo') { spotT = { k: 'umigo', t: '海《うみ》の 家《いえ》へ', i: 'home', f: dive2 }; $('.tc-act').innerHTML = I.dome + '<span>' + F(spotT.t) + '</span>'; } $('.tc-act').hidden = !!$('.tc-ov'); return; }   // 東の海で泳いでいる間は、押せば 海の中の家へ（ほかの海で押すと 東へ出て迷う）
      var board = root.TochiMachi.SIGN;
      if (TM.d.roadJob && Math.hypot(q.x - board[0] - 1.5, q.z - board[1] - 0.5) < bd) {
        if (!spotT || spotT.k !== 'road') {
          spotT = { k: 'road', job: true, f: function () { solveSign(null); } };
          $('.tc-act').innerHTML = I.atsu + '<span>' + F(townWord('道《みち》 あと1問《もん》')) + '</span>';
        }
        $('.tc-act').hidden = !!$('.tc-ov'); return;
      }
      if (inTown && opt.town.monsterHouse && Math.hypot(q.x - board[0] - 1.5, q.z - board[1] - 0.5) < bd) {
        if (!spotT || spotT.k !== 'monster_house') {
          spotT = { k: 'monster_house', i: 'dome', f: toPlaza };
          $('.tc-act').innerHTML = I.dome + '<span>モンスターハウス</span>';
        }
        $('.tc-act').hidden = !!$('.tc-ov'); return;
      }
      var site = TM.get(best), key = site ? best + (site.job ? 'j' : 'b') : '';
      if (key === (spotT ? spotT.k : '')) { $('.tc-act').hidden = !spotT || !!$('.tc-ov'); return; }
      spotT = !site ? null : site.special ? { t: 'うごかす', i: 'turn', f: function () { manage(site); } } : site.job ? { t: 'あと' + TM.left(site) + '問《もん》', i: 'atsu', job: true, f: function () { solveSign(site); } } :
        { t: '話《はな》す', i: 'yomi', f: function () { talk(best); } };
      if (spotT) spotT.k = key; var a = $('.tc-act'); a.hidden = !spotT; if (spotT) a.innerHTML = I[spotT.i] + '<span>' + F(townWord(spotT.t)) + '</span>';
    }
    function tabiPic() { var i = new Image(); i.className = 'tc-face'; i.alt = ''; i.src = new URL('img/tsuna/tabi_ie.webp', document.baseURI).href; return i; }   // 世界のつながりの旅人（見本）
    function dots(n, on, c) { var d = document.createElement('div'); d.className = 'tc-dots'; for (var i = 0; i < n; i++) { var x = document.createElement('i'); if (i < on) x.className = 'on'; if (c) x.style.background = c; d.appendChild(x); } return d; }
    function townWord(s) { return TM.lv ? s : s.replace(/[一-龥々]+《([^》]+)》/g, '$1'); }
    function townAsk(q, l, pic) {
      var reply = ask(townWord(q), l.map(function (t) {
        var b = t.slice(); b[1] = townWord(b[1]); b.voice = t.voice; return b;
      }), pic);
      $('.tc-ov').classList.add('tc-machie');
      l.forEach(function (t, i) {
        if (t[0] === 'atsu') {
          var main = $('.tc-ov [data-i="' + i + '"]');
          main.dataset.solve = '1'; main.prepend(copy(C.KEY.kin.id));
        }
        if (t[4]) teachButton(i, t[4][0], t[4][1], t[0] || 'kuru');
      });
      return reply;
    }
    function workFrame(g, k, n, r) {
      var h = 1;
      Object.keys(root.TochiMachi.cells(k, r, 0, n)).forEach(function (s) { h = Math.max(h, +s.split(',')[1] + 1); });
      var box = new T3.BoxGeometry(9, h, 9), edges = new T3.EdgesGeometry(box);
      box.dispose();
      var frame = new T3.LineSegments(edges, new T3.LineBasicMaterial({ color: 0x4983aa, transparent: true, opacity: 0.55 }));
      frame.position.set(4.5, h / 2, 4.5); g.add(frame);
      g.addEventListener('removed', function () { frame.material.dispose(); });
    }
    // 1問ずつの空き。10こで折り返し、たまった所に本物のブロックの絵を入れる。
    function meter(n, on) {
      var c = document.createElement('canvas'), cols = Math.min(n, 10), x = c.getContext('2d');
      c.width = cols * 40; c.height = Math.ceil(n / cols) * 40; c.className = 'tc-nedan';
      c.setAttribute('aria-label', on + ' / ' + n);
      c.style.width = cols * (n > 60 ? 10 : n > 20 ? 15 : 19) + 'px';
      for (var i = 0; i < n; i++) {
        var a = i % cols * 40, b = c.height - 40 - Math.floor(i / cols) * 40;
        if (i < on) x.drawImage(pics[C.KEY.kin.id], a - 3, b - 3, 46, 46);
        else { x.fillStyle = '#eee1ca'; x.fillRect(a + 5, b + 5, 30, 30); x.strokeStyle = '#98795c'; x.lineWidth = 3; x.strokeRect(a + 5, b + 5, 30, 30); }
      }
      return c;
    }
    function townPic(k, n, love, part, cost, paid, l) {
      var d = document.createElement('div'); d.className = 'tc-danpic';
      d.appendChild(thumb(k, n, love, part, 0, TM.adorn(l)));
      if (cost) d.appendChild(meter(cost, paid));
      return d;
    }
    function fireworks(i) {
      snd('big'); if (mate) mate.joy = 2; if (folk[i]) folk[i].joy = 3;
      var L = TM.get(i);
      if (!opt.still) for (var n = 0; n < 8; n++) V.puff(L.x + 16 + Math.random() * 9, 3 + Math.random() * 3, L.z + 16 + Math.random() * 9, ['#ffd84d', '#ffffff', '#ff93c0', '#7fd8cf'][n % 4], 5);
    }
    function allBig() {
      return TM.count() >= TM.rule.limit && TM.lots().every(function (l) { return l.special || l.n === 3; });
    }
    function moreTown() {
      return '注文《ちゅうもん》を きいたり、もようがえを したり、<br>じゆうに 建《た》てたり しよう！';
    }
    // 舞台と住人の絵は町と共通。閉じたらタイマーも止める。
    function festival(gift) {
      if (dead || $('.tc-ov')) return;
      var c = document.createElement('canvas'), ctx = c.getContext('2d'), start = performance.now();
      c.className = 'tc-matsuri'; c.width = 800; c.height = 520;
      var stage = tilePic('butai', 3, 0, 0, 1), star = copy(C.KEY.hoshi.id);
      var people = ['kodomo', 'pati', 'gaka', 'yado', 'hiko', 'yukiko'].map(function (k) { return portrait(k, 'joy'); });
      var title = '星《ほし》 3つ！　まちの おまつり';
      if (gift) title += '<br>' + root.TochiMachi.BY[gift].n + 'を もらった！';
      snd('big');
      var reply = townAsk(title, [['ok', 'とばす']], c);
      var overlay = $('.tc-ov'), done = overlay.querySelector('[data-i]');
      c.onclick = function () { done.click(); };
      var sky = ctx.createLinearGradient(0, 0, 0, 520);
      sky.addColorStop(0, '#162452'); sky.addColorStop(0.68, '#584687'); sky.addColorStop(1, '#da7885');
      function draw() {
        var elapsed = performance.now() - start, t = opt.still ? 1.2 : elapsed / 1000;
        if (!c.isConnected || dead) return clearInterval(timer);
        if (elapsed >= 10000) { done.click(); return; }
        ctx.fillStyle = sky; ctx.fillRect(0, 0, 800, 520);
        for (var j = 0; j < 4; j++) {
          var f = (t * 0.7 + j * 0.32) % 1, r = 135 * (1 - Math.pow(1 - f, 3));
          ctx.globalAlpha = 1 - f * f;
          ctx.fillStyle = ['#ffbd52', '#74ffff', '#ff94c9', '#fff394'][j];
          for (var i = 0; i < 24; i++) {
            var a = i * Math.PI / 12, rad = i % 2 ? r : r * 0.65;
            ctx.beginPath(); ctx.arc(118 + j * 188 + Math.cos(a) * rad, 90 + j % 2 * 80 + Math.sin(a) * rad + f * f * 70, 5, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
        ctx.drawImage(stage, 122, 0, 556, 556);
        for (var n = 0; n < 3; n++) ctx.drawImage(star, 224 + n * 122, 13 + 12 * Math.sin(t * 4 + n), 104, 104);
        people.forEach(function (img, i) {
          if (img.naturalWidth) ctx.drawImage(img, i * 122 - 8, 296 - 42 * Math.abs(Math.sin(t * 4 + i)), 192, 192);
        });
        if (gift) ctx.drawImage(tilePic(gift, 1, 0, 0, 1), 0, 65, 230, 230);
      }
      var timer = setInterval(draw, opt.still ? 250 : 50); draw();
      return reply.then(function () { clearInterval(timer); });
    }
    function noticeTown() {
      if (dead || $('.tc-ov')) return;
      var rank = TM.celebrate(), note = TM.claim();
      if (!rank && !note) return;
      keepTown();
      if (note && note.stars === 3) return festival(note.gift);
      snd('big');
      var faces = document.createElement('div'); faces.className = 'tc-two';
      var title = [];
      if (rank) title.push(TM.pop() + '人《にん》！ ' + TM.rule.name[rank] + 'に なった！');
      if (note && note.gift) {
        faces.appendChild(thumb(note.gift, 1, 0, 1));
        title.push(root.TochiMachi.BY[note.gift].n + 'を もらった！');
      }
      if (note && note.stars) {
        faces.appendChild(starPic(note.stars));
        title.push('まちの 星《ほし》 ' + note.stars + 'つ！');
      }
      if (!note) TM.lots().filter(function (l) { return TM.at(l.i); }).slice(0, 3).forEach(function (l) {
        faces.appendChild(portrait(TM.at(l.i).kind.who, 'joy'));
      });
      if (rank && rank < 3) title.push('建物《たてもの》を もっと 大《おお》きく できるよ！');
      return townAsk(title.join('<br>'), [['ok', 'やった！']], faces);
    }
    function starPic(n) {
      var c = document.createElement('canvas'), ctx = c.getContext('2d'), star = pics[C.KEY.hoshi.id];
      c.width = 270; c.height = 100;
      for (var i = 0; i < 3; i++) {
        ctx.globalAlpha = i < n ? 1 : 0.25; ctx.drawImage(star, i * 85, 0, 100, 100);
      }
      return c;
    }
    function levelName(l) {
      var n = l.n + (l.job ? 1 : 0);
      return root.TochiMachi.BY[l.k].n + (n > 1 ? '　レベル' + n : '');
    }
    function complete(l, pic) {
      fireworks(l.i);
      var rank = TM.celebrate();
      if (rank) keepTown();
      return townAsk(levelName(l) + 'が できた！<br>町《まち》の 人《ひと》は ' + TM.pop() + '人《にん》！' +
        (rank && rank < 3 ? '<br>建物《たてもの》を もっと 大《おお》きく できるよ！' : ''),
        [['ok', 'やった！']], pic || thumb(l.k, l.n, l.b[1], 1, 0, TM.adorn(l))).then(noticeTown);
    }
    function limitSigns() { return townAsk('かんばんは ' + TM.rule.signs + 'つ までだよ。', [['ok', 'わかった']]); }
    var plaza = null;
    function toPlaza() {
      if (dead || !A || deep || busy || going || plaza || !opt.toi || $('.tc-ov')) return;
      var model = opt.town.monsterHouse;
      if (!model) return;
      busy = true;
      RULE.pool = model.total(W.used());
      flush(); hideGuide(); learned('mhVisit'); guidePlace('monster_house');
      plaza = root.TochiMonsterHouse.open({
        T: T3, view: V, renderer: ren, el: el, icons: I, model: model, rule: TM.rule.monster_house,
        still: opt.still, seen: opt.seen, learned: learned, snd: snd, gather: gather,
        left: function () { return W.rest(); },
        block: function () { return copy(C.BY[10].id); },   // 「あつめる」で もらう絵（gather の prize）と同じ。金のブロックは別の材料
        buy: function () {
          if (dead || !plaza) return null;
          var saved = model.buy(W.used());
          RULE.pool = model.total(W.used());
          return saved;
        },
        leave: function () {
          plaza = null; busy = false; handT = 4; need = 2; spotT = null;
          marks(); if (editor) editor.refresh();
        }
      });
    }
    async function solveSign(l) {
      if (going || busy || !opt.toi || (l ? !l.job : !TM.d.roadJob)) return;
      var credited = false, r, n = l && l.n + 1, cost = l && TM.cost(l), from = l && l.paid;
      going = busy = true;
      try {
        r = await toi({ machi: true, credit: function () {
          if (dead || credited) return;
          credited = l ? TM.answer(l.i) : TM.roadFinish();
          if (credited) keepTown();
        } });
      } finally { going = busy = false; }
      if (dead || !r && !credited) return;
      if (l) {
        learned('sign');
        if (credited && !l.job) {
          learned(n > 1 ? 'grow' : 'finish');
          if (n === 1 && TM.links().some(function (p) { return p.a === l || p.b === l; })) learned('pair');
        }
      }
      var note = credited ? '' : r.ok ? '同《おな》じ 問題《もんだい》は 1日《にち》に 1回《かい》だよ。' : '1回目《かいめ》で 正解《せいかい》すると、<br>1こ つめるよ。';
      if (!l) {
        if (credited) { removeSign('road'); spotT = null; }
        if (editor) editor.refresh();
        if (!credited) return roadSign(note);
        snd('get'); return townAsk('道《みち》が ' + TM.rule.pave + 'マス ふえた！', [['ok', 'やった！']], copy(C.KEY.ishidatami.id));
      }
      if (credited) changeTown(l.i);
      var part = (from + Number(credited)) / cost;
      var pic = townPic(l.k, n, l.b[1], credited && !opt.still ? from / cost : part, l.job ? cost : 0, l.paid, l);
      var choice = l.job ? showJob(l, note, pic) : complete(l, pic);
      if (credited && !opt.still) {
        var t = 0, timer = setInterval(function () {
          if (!pic.isConnected || dead) return clearInterval(timer);
          pic.replaceChild(thumb(l.k, n, l.b[1], (from + ++t / 4) / cost, 0, TM.adorn(l)), pic.firstChild);
          if (t === 4) clearInterval(timer);
        }, 150);
        choice.then(function () { clearInterval(timer); });
      }
      return choice;
    }
    async function showJob(l, note, pic) {
      var a = [['atsu', pic ? 'もう1問《もん》' : '問題《もんだい》を とく'], ['walk', 'あとで'], ['turn', 'うごかす'], ['undo', 'かんばんを やめる']];
      if (!opt.toi) a.shift();
      else a[0][4] = !opt.seen.dk_sign ? ['sign', 'かんばんで 1もん とこう'] : ['finish', 'できるまで といてみよう'];
      if (l.n) a.push(['chest', 'しまう'], ['yomi', '話《はな》す']);
      decorButton(l, a);
      if (l.n && l.k === 'butai' && TM.d.stars === 3) a.push(['moon', 'おまつり']);
      var title = levelName(l);
      if (el.clientWidth <= 560) title = l.n ? 'レベル' + (l.n + 1) : kana(title).length > 9 ? '' : title;
      var reply = townAsk((title ? title + '　' : '') + 'あと ' + TM.left(l) + '問《もん》' +
        '<br>' + (note || '1回目《かいめ》で 正解《せいかい》すると、<br>1こ つめるよ。'), a,
        pic || townPic(l.k, l.n + 1, l.b[1], l.paid / TM.cost(l), TM.cost(l), l.paid, l));
      $('.tc-ov').dataset.job = '1';
      var r = await reply;
      if (dead) return;
      var action = a[r][0];
      if (action === 'dye') return decorate(l);
      if (action === 'moon') return festival();
      if (action === 'atsu') return solveSign(l);
      if (action === 'yomi') return talk(l.i);
      if (action === 'turn') return editTown(l);
      if (action === 'chest') return putAway(l);
      if (action === 'undo') {
        TM.cancel(l.i); changeTown(l.i);
        return townAsk('かえても、ためた 分《ぶん》は そのまま。', [['ok', 'わかった']]);
      }
    }
    async function roadSign(note) {
      if (TM.d.tiles >= TM.rule.roadMax) return;
      if (!TM.d.roadJob) {
        if (!TM.roadStart()) return limitSigns();
        sign(null); keepTown(); if (editor) editor.refresh();
      }
      var r = await townAsk((note ? note + '<br>' : '') + '道《みち》　あと 1問《もん》で ' + TM.rule.pave + 'マス',
        [['atsu', '問題《もんだい》を とく'], ['walk', 'あとで'], ['undo', 'やめる']], both(copy(C.KEY.ishidatami.id), meter(1, 0)));
      if (dead) return;
      if (!r) return solveSign(null);
      if (r === 2) { TM.d.roadJob = false; removeSign('road'); spotT = null; keepTown(); }
      if (editor) editor.refresh();
    }
    async function upgrade(i) {
      var l = TM.get(i), n = l.n + 1;
      if (l.job) return showJob(l);
      var locked = TM.d.rank < n - 1, title = 'レベル' + n + '　あと ' + (TM.cost(l) - l.paid) + '問《もん》';
      title += locked ? '<br>町《まち》の 人《ひと》が ' + TM.rule.rank[n - 1] + '人《にん》に なったら できるよ。いま ' + TM.pop() + '人《にん》。' :
        '<br>' + (root.TochiMachi.BY[l.k].p * (1 << (n - 2))) + '人《にん》 ふえるよ！';
      var pic = both(thumb(l.k, l.n, l.b[1], 1, 0, TM.adorn(l)), thumb(l.k, n, l.b[1], 1, 0, TM.adorn(l)));
      pic.firstChild.after('→');
      var preview = document.createElement('div');
      preview.append(pic, meter(TM.cost(l), l.paid));
      var r = await townAsk(title, locked ? [['ok', 'わかった']] : [['town', '大《おお》きくする'], ['l', 'あとで']], preview);
      if (locked || dead || r) return;
      if (!TM.upgrade(i)) return limitSigns();
      changeTown(i); return showJob(l);
    }
    async function putAway(l) {
      if (await townAsk(levelName(l) + 'を しまう？<br>いつでも もどせるよ。', [['chest', 'しまう'], ['l', 'やめる']], thumb(l.k, l.n, l.b[1], 1, 0, TM.adorn(l))) || dead) return;
      if (TM.store(l.i)) changeTown(l.i);
    }
    async function manage(l) {
      if (l.job) return showJob(l);
      var list = [['turn', 'うごかす'], ['chest', 'しまう'], ['l', 'あとで']];
      if (!l.special && l.n < 3) list.unshift(['town', '大《おお》きくする']);
      if (l.k === 'butai' && TM.d.stars === 3) list.unshift(['moon', 'おまつり']);
      decorButton(l, list);
      list.forEach(function (t) {
        if (t[0] === 'turn') t[4] = ['move', 'ばしょを かえてみよう'];
        if (t[0] === 'town' && canGrow(l)) t[4] = ['grow', 'おおきく してみよう'];
      });
      var r = await townAsk(levelName(l), list, thumb(l.k, l.n, l.b[1], 1, 0, TM.adorn(l)));
      if (dead) return;
      var action = list[r][0];
      if (action === 'dye') return decorate(l);
      if (action === 'moon') return festival();
      if (action === 'town') return upgrade(l.i);
      if (action === 'turn') return editTown(l);
      if (action === 'chest') return putAway(l);
    }
    // 引いた町。地面と建物の投影は同じ。立体から作った絵だけを使い回す。
    var album = new Map();
    function tilePic(k, n, r, love, part, l) {
      var adorn = l && TM.adorn(l), key = [k, n, r, love, part, adorn].join('/');
      if (!album.has(key)) {
        if (album.size >= 80) album.delete(album.keys().next().value);
        album.set(key, thumb(k, n, love, part, r, adorn));
      }
      return album.get(key);
    }
    var domePicture;
    function editTown(move) {
      if (!A || !TM || deep || busy || going || $('.tc-ov')) return;
      if (editor) return move ? editor.select(move.k, move) : editor.exit();
      walkName(null);
      walkTags.forEach(function (b) { b.hidden = true; });
      var panel = document.createElement('div'), math = root.TochiMachi;
      panel.className = 'tc-r4';
      panel.innerHTML = '<header></header><canvas></canvas><section></section><footer></footer>';
      el.appendChild(panel);
      var head = panel.firstChild, map = head.nextSibling, ctx = map.getContext('2d'), bar = map.nextSibling, shelf = panel.lastChild;
      var scale, fit, width, height, cx, cy, zoom = TM.count() >= TM.rule.limit ? 1 : 1.21, dx = 0, dy = 0, drag = {}, gesture, lastCell, dirty;
      var cs = 20 / Math.hypot(6, 20), sn = cs * 0.3, pitch = 28 / Math.hypot(28, 20, 6), lift = Math.sqrt(1 - pitch * pitch);
      var kind, moving, target, partner, nearby, erase, direction = 0, layers = [], groundPic = document.createElement('canvas');
      var named = null, mapTags = [], focus, beforeRoad, stone = V.mapTile(16), grass = V.mapTile(2), soil = V.mapTile(4), water = V.mapTile(17), dim = document.createElement('canvas'), boards = {};
      var hero = new Image();
      hero.onload = function () { if (panel.isConnected && fit) draw(); };
      hero.src = opt.face || BASE + '../img/boy/fudan_w0_idle.webp';
      function eligible(l) {
        if (!l.n || l.special) return false;
        return focus === 'store' || canGrow(l);
      }
      function choose(action) {
        focus = focus === action ? null : action; controls(); draw();
      }
      var full = 'いまの 町《まち》は、いっぱい。大《おお》きくする？　しまう？';
      function button(parent, icon, title, fn) {
        var b = document.createElement('button');
        if (typeof icon === 'string') b.innerHTML = I[icon] || '';
        else if (icon) b.appendChild(icon);
        b.insertAdjacentHTML('beforeend', '<span>' + F(townWord(title)) + '</span>');
        b.onclick = function () { if (!busy && !going && !$('.tc-ov')) { snd('tap'); fn(); } };
        parent.appendChild(b); return b;
      }
      function disconnect() { if (observer) observer.disconnect(); }
      function exitMap() {
        disconnect();
        finishRoad(); hideGuide(); panel.remove(); editor = null; need = 2; handT = 4; chip();
      }
      button(head, 'walk', '歩《ある》く', exitMap);
      var title = document.createElement('b'); head.appendChild(title);
      if (opt.chooseBox) boxIcon(button(head, 'chest', '', boxMenu));
      button(head, 'minus', '', function () { magnify(0.72); }).setAttribute('aria-label', 'ひく');
      button(head, 'plus', '', function () { magnify(1.4); }).setAttribute('aria-label', 'よる');
      var info = document.createElement('div');
      info.className = 'tc-machiinfo'; head.after(info);
      function progress() {
        var h = TM.nextStar(), gift = TM.nextGift();
        info.innerHTML = '';
        function tile(parent, k, n) {
          var c = document.createElement('canvas'); c.width = c.height = 100;
          var pic = k === 'road' ? pics[C.KEY.ishidatami.id] : tilePic(k, n || 1, 0, 0, 1);
          c.getContext('2d').drawImage(pic, 0, 0, 100, 100);
          parent.appendChild(c); return c;
        }
        var stars = starPic(TM.d.stars);
        info.appendChild(stars);
        if (h) {
          var targetPic = document.createElement('span');
          targetPic.textContent = 'つぎは これ';
          if (h.key === 'pairs') {
            var row = TM.rule.pairs.find(function (a, j) { return !TM.links().some(function (p) { return p.row === j; }); }) || TM.rule.pairs[0];
            row.slice(0, 2).forEach(function (k) { tile(targetPic, (TM.rule.groups[k] || [k])[0]); });
          } else {
            var k = { home: 'ie', shop: 'pan', park: 'kouen', level: 'ie', built: 'tokei', road: 'road' }[h.key];
            tile(targetPic, k, h.key === 'level' ? 2 : 1);
            if (h.key === 'level') targetPic.append('↑2');
          }
          targetPic.append('×' + h.left); info.appendChild(targetPic);
        } else {
          button(info, tile(info, 'butai', 3), 'おまつり', function () { festival(); });
        }
        if (gift) {
          var next = document.createElement('span'), shadow = tile(next, gift[1]), x = shadow.getContext('2d');
          x.globalCompositeOperation = 'source-in'; x.fillStyle = '#53466a'; x.fillRect(0, 0, 100, 100);
          next.insertAdjacentHTML('beforeend', F(townWord('あと' + (gift[0] - TM.pop()) + '人《にん》')));
          info.appendChild(next);
        }
      }
      function groundMap() {
        var u = 20, g = groundPic.getContext('2d');
        groundPic.width = groundPic.height = 76 * u;
        for (var z = -38; z < 38; z++) for (var x = -38; x < 38; x++) {
          var t = math.terrain(x, z), road = TM.fixed[x + ',' + z], a = (38 + x) * u, b = (38 + z) * u;
          if (road) { g.drawImage(stone, a, b, u, u); continue; }
          if (!t || t === 'home') g.drawImage(grass, a, b, u, u);
          else if (t === 'umi') {
            /* 池も草や道と同じブロックの模様。上と左の ふちを暗くして、1段 低く見せる */
            g.drawImage(water, a, b, u, u); g.fillStyle = '#123e6a66';
            if (math.terrain(x, z - 1) !== 'umi') g.fillRect(a, b, u, 8);
            if (math.terrain(x - 1, z) !== 'umi') g.fillRect(a, b, 6, u);
          }
          else g.drawImage(soil, a, b, u, u);
        }
        g.strokeStyle = '#896235'; g.lineWidth = 5; g.strokeRect(21 * u, 21 * u, 34 * u, 34 * u);
        g.fillStyle = '#ffe8b844'; g.fillRect(22 * u, 22 * u, 32 * u, 32 * u);
      }
      function point(x, z) { return [cx + (x * cs - z * sn) * scale, cy + (x * sn + z * cs) * pitch * scale]; }
      function cell(p) {
        var x = (p.x - cx) / scale, z = (p.y - cy) / (scale * pitch);
        return [Math.floor(cs * x + sn * z), Math.floor(cs * z - sn * x)];
      }
      function resize() {
        width = map.clientWidth; height = map.clientHeight;
        var dpr = Math.min(2, root.devicePixelRatio || 1);
        map.width = width * dpr; map.height = height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        fit = Math.min(width / 97, height / 85); draw();
      }
      function magnify(k, p) {
        p = p || { x: width / 2, y: height / 2 };
        var old = zoom; zoom = clamp(zoom * k, 1, 12);
        dx = p.x - width / 2 - (p.x - cx) * zoom / old;
        dy = p.y - height / 2 - (p.y - cy) * zoom / old - 2.5 * fit * zoom;
        if (zoom === 1) dx = dy = 0;
        draw();
      }
      function nameTag(k, p, chosen) {
        if (!chosen && (p[0] < 0 || p[1] < 0 || p[0] > width || p[1] > height)) return;
        var c = namePic(k), w = c.width/2, h = c.height/2;
        var x = clamp(p[0]-w/2, 2, width-w-2), y = p[1]+scale*(chosen ? 3.5 : 1);   /* となりの屋根でなく、自分の壁の上に出す */
        if (chosen) y += 13;
        ctx.drawImage(c,x,clamp(y,2,height-h-2),w,h);
      }
      function draw() {
        scale = fit * zoom;
        dx = clamp(dx, -43 * scale, 43 * scale); dy = clamp(dy, -35 * scale, 35 * scale);
        cx = width / 2 + dx; cy = height / 2 + dy + 2.5 * scale;
        map.dataset.projection = [cx, cy, scale].join(',');
        ctx.clearRect(0, 0, width, height);
        ctx.save(); ctx.translate(cx, cy); ctx.transform(cs * scale, pitch * sn * scale, -sn * scale, pitch * cs * scale, 0, 0);
        for (var depth = 2; depth > 0; depth -= 0.5) {
          ctx.fillStyle = depth > 1 ? '#885030' : depth > 0.5 ? '#b47744' : '#448736';
          ctx.fillRect(-38 + depth * sn, -38 + depth * cs, 76, 76);
        }
        ctx.drawImage(groundPic, -38, -38, 76, 76);
        Object.keys(TM.d.paths).forEach(function (key) {
          var a = key.split(','); ctx.drawImage(stone, +a[0], +a[1], 1, 1);
        });
        layers.forEach(function (l) {
          ctx.fillStyle = '#19382d58'; ctx.fillRect(l.x + 0.8, l.z + 0.8, 9, 9);
          ctx.fillStyle = focus && eligible(l) ? '#fff45c' : l.job ? '#e2bb79' : '#447d39'; ctx.fillRect(l.x, l.z, 9, 9);
        });
        ctx.restore();
        layers.forEach(function (l) {
          var p = point(l.x + 4.5, l.z + 4.5);
          var pic = tilePic(l.k, l.n + Number(l.job), l.r, l.b[1], l.job ? l.paid / TM.cost(l) : 1, l);
          var lit = focus && eligible(l);
          ctx.shadowOffsetX = 0.4 * scale; ctx.shadowOffsetY = 0.6 * scale; ctx.shadowColor = '#20243888'; ctx.shadowBlur = 4;
          if (focus && !lit) pic = shade(pic);
          ctx.globalAlpha = l === moving ? 0.35 : 1;
          ctx.drawImage(pic, p[0] - 9 * scale, p[1] - (9 + 4.5 * lift) * scale, scale * 18, scale * 18);
          ctx.globalAlpha = 1; ctx.shadowBlur = ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
          if (l.job) {
            p[1] -= Math.min(14, 2.8 * scale);
            var key = TM.cost(l) + '/' + l.paid, blocks = boards[key] || (boards[key] = meter(TM.cost(l), l.paid));
            var bh = blocks.height / 8;
            ctx.fillStyle = '#fff6cf'; ctx.fillRect(p[0] - 27, p[1] - 14, 54, 21 + bh);
            ctx.strokeStyle = '#83532b'; ctx.lineWidth = 2; ctx.strokeRect(p[0] - 27, p[1] - 14, 54, 21 + bh);
            ctx.fillStyle = '#653518'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(TM.left(l) + 'もん', p[0], p[1] + 1, 50);
            ctx.drawImage(blocks, p[0] - blocks.width / 16, p[1] + 4, blocks.width / 8, bh);
          }
        });
        ctx.drawImage(homePic, cx - scale * 24, cy - scale * (24 + 6 * lift), scale * 48, scale * 48);
        var here = point(A.player.x, A.player.z);
        ctx.save(); ctx.beginPath(); ctx.arc(here[0], here[1], 16, 0, Math.PI * 2);
        ctx.fillStyle = '#fff9df'; ctx.fill(); ctx.strokeStyle = '#483598'; ctx.lineWidth = 3; ctx.stroke(); ctx.clip();
        if (hero.naturalWidth) ctx.drawImage(hero, here[0] - 25, here[1] - 20, 50, 50);
        ctx.restore();
        if (!target && !focus && !kind) mapTags.forEach(function (t) {
          var p = point(t.l.x + 4.5, t.l.z + 4.5);
          var y = p[1] - scale * (t.h * lift + 2) - 13;
          if (p[0] < 0 || p[0] > width || p[1] < 0 || y > height) { t.x = t.y = NaN; return; }
          t.x = clamp(p[0], 38, width - 38);
          t.y = tagY(t !== mapTags[0] && mapTags[0], t.x, y, 24, height - 24);
          drawTag(ctx, t, t.x, t.y);
        });
        if (!focus && kind !== 'road') layers.forEach(function (l) {
          if (l === moving || l !== named && 9*(cs+sn)*scale < 120) return;
          nameTag(l.k,point(l.x+4.5,l.z+4.5),l === named);
        });
        delete map.dataset.pairs;
        if (!target) return;
        partner = null;
        var can = allowed(), p = point(target.x + 4.5, target.z + 4.5);
        ctx.save(); ctx.translate(p[0], p[1]); ctx.transform(cs * scale, pitch * sn * scale, -sn * scale, pitch * cs * scale, 0, 0);
        ctx.fillStyle = can ? '#00ed7399' : '#ff2929aa'; ctx.fillRect(-4.5, -4.5, 9, 9);
        ctx.lineWidth = 0.4; ctx.strokeStyle = can ? '#005a32' : '#b00013'; ctx.strokeRect(-4.5, -4.5, 9, 9);
        ctx.rotate(-direction * Math.PI / 2); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-1.5, 4); ctx.lineTo(1.5, 4); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        ctx.drawImage(tilePic(kind, moving && moving.n || 1, direction, moving ? moving.b[1] : 0, 1, moving), p[0] - scale * 9, p[1] - scale * (9 + 4.5 * lift), scale * 18, scale * 18);
        var mark = point(target.x + 8, target.z + 8);
        ctx.save(); ctx.translate(clamp(mark[0], 15, width - 15), clamp(mark[1], 15, height - 15));
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = can ? '#057744' : '#cb1025'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath();
        if (can) ctx.arc(0, 0, 9, 0, Math.PI * 2);
        else { ctx.moveTo(-7, -7); ctx.lineTo(7, 7); ctx.moveTo(-7, 7); ctx.lineTo(7, -7); }
        ctx.stroke(); ctx.restore();
        if (can) {
          var pairs = TM.preview(kind, target.x, target.z, moving && moving.i);
          partner = pairs.length ? pairs[0].other : null;
          map.dataset.pairs = pairs.length;
          pairs.forEach(function (pair) { link(p, pair); });
        }
        nameTag(kind,p,true);
      }
      /* えらべない建物は、透かさずに少し暗くする */
      function shade(pic) {
        var g = dim.getContext('2d'); dim.width = pic.width; dim.height = pic.height;
        g.drawImage(pic, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#1c244077'; g.fillRect(0, 0, dim.width, dim.height);
        return dim;
      }
      function link(from, pair) {
        var l = pair.other, q = point(l.x + 4.5, l.z + 4.5);
        ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.beginPath();
        [[0, 0], [9, 0], [9, 9], [0, 9]].forEach(function (a) {
          var c = point(l.x + a[0], l.z + a[1]); ctx.lineTo(c[0], c[1]);
        });
        ctx.closePath(); ctx.shadowColor = '#ffbd00'; ctx.shadowBlur = 14;
        ctx.fillStyle = '#fff77150'; ctx.fill();
        ctx.strokeStyle = '#fff884'; ctx.lineWidth = 4; ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.beginPath(); ctx.moveTo(from[0], from[1]); ctx.lineTo(q[0], q[1]);
        ctx.lineWidth = 6; ctx.strokeStyle = '#844012'; ctx.stroke();
        ctx.lineWidth = 3; ctx.strokeStyle = '#fff36b'; ctx.stroke();
        var x = clamp(q[0], 38, width - 38), y = clamp(q[1] - 5 * scale - 11, 15, height - 15);
        ctx.fillStyle = '#663416'; ctx.strokeStyle = '#ffe464'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x - 20, y); ctx.lineTo(x + 20, y); ctx.lineWidth = 29; ctx.stroke();
        ctx.lineWidth = 24; ctx.strokeStyle = '#663416'; ctx.stroke();
        var face = faces.kodomo && faces.kodomo.tx;
        if (face) ctx.drawImage(face.joy.image, x - 36, y - 24, 34, 34);
        else ctx.drawImage(pics[C.KEY.hoshi.id], x - 33, y - 11, 22, 22);
        ctx.fillStyle = '#fffbe6'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('＋' + pair.plus + 'にん', x + 10, y + 5, 40);
        ctx.restore();
      }
      function allowed() {
        return target && (moving && (moving.special || !moving.stored) || TM.count() < TM.rule.limit) && TM.can(target.x, target.z, direction, moving && moving.i);
      }
      // 対になる相手と、実際に空いている場所がある時だけ誘う。
      function neighbour(k, l) {
        if (opt.seen.dk_pair || !k || k === 'road' || l && l.special) return;
        function matches(key, group) { return (TM.rule.groups[group] || [group]).indexOf(key) >= 0; }
        var skip = l && l.i;
        for (var i = 0; i < layers.length; i++) {
          var other = layers[i];
          if (!other.n || other === l || !TM.rule.pairs.some(function (a) {
            return matches(k, a[0]) && matches(other.k, a[1]) || matches(k, a[1]) && matches(other.k, a[0]);
          })) continue;
          for (var d = 9; d <= 9 + TM.rule.near; d++) for (var j = 0; j < 4; j++) {
            var x = other.x + [d, -d, 0, 0][j], z = other.z + [0, 0, d, -d][j];
            if (!TM.can(x, z, direction, skip)) continue;
            var pairs = TM.preview(k, x, z, skip);
            if (pairs.length) return pairs[0].other;
          }
        }
      }
      function select(k, l) {
        finishRoad(); focus = null; named = null;
        if (k && root.Yomi && root.Yomi.ok()) root.Yomi.say(k === 'road' ? 'みち' : kana(townName(k)));
        if (k === 'road' && !beforeRoad) {
          beforeRoad = [zoom, dx, dy];
          zoom = Math.max(zoom, 34 / fit);
          var q = A.player, x = q.x, z = q.z;
          dx = -(x * cs - z * sn) * zoom * fit;
          dy = -((x * sn + z * cs) * pitch + 2.5) * zoom * fit;
        } else if (k !== 'road' && beforeRoad) {
          zoom = beforeRoad[0]; dx = beforeRoad[1]; dy = beforeRoad[2]; beforeRoad = null;
        }
        kind = k; moving = l; erase = false; direction = l && l.r || 0;
        partner = null; nearby = neighbour(k, l);
        target = l && !l.stored ? { x: l.x, z: l.z } : null;
        controls(); draw();
      }
      function canRoad() {
        return opt.toi && TM.d.tiles < TM.rule.roadMax && (TM.d.roadJob || TM.signs() < TM.rule.signs);
      }
      function lessons() {
        var r = map.getBoundingClientRect(), mid = aim(r.left + width / 2, r.top + height * 0.65);
        function at(l) {
          if (!l) return null;
          var p = point(l.x + 4.5, l.z + 4.5);
          return p[0] > 0 && p[1] > 0 && p[0] < width && p[1] < height ? aim(p[0] + r.left, p[1] + r.top) : null;
        }
        var ok = bar.querySelector('button:nth-child(6):enabled');
        if (focus) return [];
        if (kind === 'road') {
          if (erase) return [['road', TM.tiles() && bar.firstChild, 'しく に もどそう', 'put']];
          if (TM.tiles()) return [['road', mid, 'くさを なぞって みちを しこう', 'put']];
          return [['road', canRoad() && bar.querySelector('button:nth-child(3)'), '1もんで みちが ふえるよ', 'order']];
        }
        if (moving && moving.n) {
          var changed = target && (moving.stored || target.x !== moving.x || target.z !== moving.z || direction !== moving.r);
          return [[moving.special && moving.stored ? 'gift' : 'move', changed && ok || at(target) || mid,
            changed && ok ? 'ここに おく を おそう' : 'あいた くさに うごかそう', 'turn'],
            ['pair', at(partner || nearby), 'そばに おくと ひとが ふえるよ', 'town']];
        }
        if (kind) {
          var words = ok ? 'ここに たてる を おそう' : target ? 'みどりに なるまで うごかそう' : 'あいた くさを おそう';
          return [['place', ok || at(target) || mid, words, 'put'], ['pair', at(partner || nearby), 'そばに おくと ひとが ふえるよ', 'town']];
        }
        var job = opt.toi && layers.find(function (l) { return l.job && at(l); });
        var house = layers.find(function (l) { return l.n && !l.special && at(l); });
        var grow = layers.find(function (l) { return l.n && !l.special && canGrow(l) && at(l); });
        var list = [['mhVisit', shelf.querySelector('[data-monhouse]'), 'ドームを おすと ひろばへ いけるよ', 'dome'],
          ['pick', TM.count() < TM.rule.limit && shelf.querySelector('[data-kind]:not([data-i]):not([data-kind=road])'), 'たてものを えらぼう', 'town'],
          ['sign', at(job), 'かんばんを おして 1もん', 'atsu'], ['finish', opt.seen.dk_sign && at(job), 'できるまで といてみよう', 'town'],
          ['gift', shelf.querySelector('[data-gift]'), 'きねんの たてものを おこう', 'chest'],
          ['move', at(house), 'おして うごかして みよう', 'turn'],
          ['grow', at(grow), 'おして おおきく しよう', 'town'],
          ['road', (TM.tiles() || canRoad()) && shelf.querySelector('[data-kind=road]'), 'みちを えらぼう', 'put']];
        list.push(['want', head.querySelector('.tc-r5box'), 'つぎの はこを えらぼう', 'chest']);
        return list;
      }
      function controls() {
        bar.innerHTML = '';
        title.innerHTML = F(townWord(kind === 'road' ? '道《みち》　' + TM.tiles() + 'マス' :
          kind ? townName(kind) : TM.pop() + '人《にん》　' + TM.count() + ' / ' + TM.rule.limit));
        Array.from(shelf.children).forEach(function (b) { b.classList.toggle('on', b.dataset.kind === kind && (!moving || b.dataset.i === String(moving.i))); });
        if (kind === 'road') {
          button(bar, 'put', 'しく', function () { erase = false; controls(); }).classList.toggle('on', !erase);
          button(bar, 'undo', 'けす', function () { erase = true; controls(); }).classList.toggle('on', erase);
          if (TM.d.tiles < TM.rule.roadMax) {
            var more = button(bar, 'order', '1問《もん》 → ' + Math.min(TM.rule.pave, TM.rule.roadMax - TM.d.tiles), function () { roadSign(); });
            more.appendChild(copy(C.KEY.ishidatami.id));
          }
        } else if (target) {
          [['l', -1, 0], ['u', 0, -1], ['d', 0, 1], ['r', 1, 0]].forEach(function (d) {
            var arrow = button(bar, d[0], '', function () { target.x += d[1]; target.z += d[2]; controls(); draw(); });
            arrow.setAttribute('aria-label', '1マス ' + d[0]);
            arrow.firstChild.style.transform = 'rotate(' + Math.atan(d[1] ? pitch * sn / cs : sn / (cs * pitch)) + 'rad)';
          });
          button(bar, 'turn', '', function () { direction = (direction + 1) % 4; controls(); draw(); }).setAttribute('aria-label', 'むき');
          button(bar, 'ok', moving ? 'ここに おく' : 'ここに たてる', placeHere).disabled = !allowed();
        } else if (!kind && TM.count() >= TM.rule.limit) {
          title.innerHTML = F(townWord(focus ? '光《ひか》る 建物《たてもの》を おそう' : 'いまの 町《まち》は、いっぱい'));
          var grow = button(bar, 'town', '大《おお》きくする', function () { choose('grow'); });
          grow.classList.toggle('on', focus === 'grow');
          grow.disabled = !layers.some(function (l) { return l.n && !l.special && canGrow(l); });
          button(bar, 'chest', 'しまう', function () { choose('store'); }).classList.toggle('on', focus === 'store');
        } else {
          var hint = document.createElement('span'), paid = kind && !moving && !TM.d.free && (TM.d.carry + (TM.d.bank[kind] || 0));
          hint.innerHTML = F(townWord(!kind ? '建物《たてもの》を えらぼう' :
            (moving ? '' : TM.d.free ? 'いまは ただ！　' : 'ためた 正解《せいかい》：' + (paid || 0) + 'こ　') + '草《くさ》の 上《うえ》を おそう'));
          bar.appendChild(hint);
        }
        if (kind) button(bar, 'l', 'やめる', function () { select(); });
        /* 列が折り返した後も、指と絵を同じ座標で扱う。 */
        if (fit && (width !== map.clientWidth || height !== map.clientHeight)) resize();
      }
      function placeHere() {
        if (!allowed()) return;
        var l = moving, stored = l && l.stored, moved = l && !stored && (target.x !== l.x || target.z !== l.z || direction !== l.r);
        var previous = TM.links();
        if (l) { if (!TM.move(l.i, target.x, target.z, direction)) return; }
        else l = TM.place(kind, target.x, target.z, direction);
        if (!l) return limitSigns();
        if (!moving) learned('place');
        if (stored && l.special) learned('gift');
        if (moved && l.n) learned('move');
        if (l.n && TM.links().some(function (pair) {
          return (pair.a === l || pair.b === l) && !previous.some(function (p) {
            return pair.row === p.row && pair.a === p.a && pair.b === p.b;
          });
        })) learned('pair');
        var fresh = !moving; named = l; kind = moving = target = null; changeTown(l.i);
        if (fresh && !l.job) complete(l);
        else if (l.job) showJob(l);
        else noticeTown();
      }
      function refresh() {
        layers = TM.lots().slice().sort(function (a, b) { return (a.z - b.z) * cs + (a.x - b.x) * sn; });
        focus = null; mapTags = decorTags();
        var left = shelf.scrollLeft;
        shelf.innerHTML = '';
        if (opt.town.monsterHouse && opt.toi) {
          if (!domePicture) domePicture = renderModel(V.monsterHouse(), 14, 10, 6, 136);
          var short = TM.rule.monster_house.price - W.rest();
          var next = opt.town.monsterHouse.wait() ? 'まってね' : opt.town.monsterHouse.read() ? 'みにいく' : short > 0 ? 'あと' + short + 'こ' : 'たてられるよ';
          var go = button(shelf, domePicture, next, toPlaza);
          go.dataset.monhouse = '1';
          domePicture.insertAdjacentHTML('afterend', '<b>モンスターハウス</b>');
        }
        button(shelf, copy(C.KEY.ishidatami.id), TM.d.roadJob ? 'あと1問《もん》' : '道《みち》 ' + TM.tiles(), function () { select('road'); }).dataset.kind = 'road';
        function option(k, l) {
          var icon = document.createElement('canvas'); icon.width = icon.height = 120;
          var pic = tilePic(k, l ? l.n : 1, 0, l ? l.b[1] : 0, 1, l);
          if (!pic.crop) {
            var pixels = pic.getContext('2d').getImageData(0, 0, pic.width, pic.height).data;
            var x0 = pic.width, y0 = pic.height, x1 = 0, y1 = 0;
            for (var y = 0; y < pic.height; y++) for (var x = 0; x < pic.width; x++) {
              if (pixels[(y * pic.width + x) * 4 + 3] < 32) continue;
              x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
            }
            pic.crop = [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
          }
          var c = pic.crop, ratio = 110 / Math.max(c[2], c[3]), w = c[2] * ratio, h = c[3] * ratio;
          icon.getContext('2d').drawImage(pic, c[0], c[1], c[2], c[3], 60 - w / 2, 60 - h / 2, w, h);
          var price = l ? 0 : TM.price(k, 1), label = l && l.special ? 'きねん' : l ? 'もどす ' + l.n : price ? price + 'もん' : 'ただ！';
          var b = button(shelf, icon, label, function () {
            if (!(l && l.special) && TM.count() >= TM.rule.limit) return townAsk(full, [['ok', '建物《たてもの》を えらぶ']]);
            if (!l) learned('pick');
            select(k, l);
          });
          var name = document.createElement('b'); name.innerHTML = F(townWord(townName(k)));
          icon.after(name);
          if (l && l.special) b.dataset.gift = k;
          else b.disabled = TM.count() >= TM.rule.limit;
          b.dataset.kind = k; if (l) b.dataset.i = l.i;
          b.setAttribute('aria-label', kana(townName(k) + ' ' + label));
        }
        TM.medals().forEach(function (l) { if (l.stored) option(l.k, l); });
        TM.stored().forEach(function (l) { option(l.k, l); });
        math.KIND.forEach(function (b) { option(b.k); });
        shelf.scrollLeft = left; progress(); controls(); draw();
      }
      function onPic(l, p, pic) {
        var q = point(l.x + 4.5, l.z + 4.5);
        var x = Math.floor((p.x - q[0] + 9 * scale) / (18 * scale) * pic.width);
        var y = Math.floor((p.y - q[1] + (9 + 4.5 * lift) * scale) / (18 * scale) * pic.height);
        return x >= 0 && y >= 0 && x < pic.width && y < pic.height && pic.getContext('2d').getImageData(x, y, 1, 1).data[3] > 40;
      }
      function tap(p) {
        var a = cell(p);
        if (kind) { target = { x: a[0] - 4, z: a[1] - 4 }; controls(); draw(); return; }
        var label = !focus && mapTags.find(function (t) { return Math.abs(p.x - t.x) <= 38 && Math.abs(p.y - t.y) <= 24; });
        if (label) { named = label.l; draw(); return manage(label.l); }
        var sign = layers.slice().reverse().find(function (l) {
          var c = point(l.x + 4.5, l.z + 4.5);
          var y = p.y - c[1] + Math.min(14, 2.8 * scale);
          return l.job && Math.abs(p.x - c[0]) <= 27 && y >= -14 && y <= 7 + Math.ceil(TM.cost(l) / 10) * 5;
        });
        if (!focus && sign && opt.toi) { named = sign; draw(); return solveSign(sign); }
        var front = layers.slice().reverse();
        var l = front.find(function (l) {
          return onPic(l, p, tilePic(l.k, l.n + Number(l.job), l.r, l.b[1], l.job ? l.paid / TM.cost(l) : 1, l));
        }) || front.find(function (l) {
          return a[0] >= l.x && a[0] < l.x + 9 && a[1] >= l.z && a[1] < l.z + 9;
        });
        named = l || null; draw();
        if (focus) {
          if (!l || !eligible(l)) return;
          var action = focus; choose(null);
          return action === 'grow' ? upgrade(l.i) : putAway(l);
        }
        if (l) manage(l);
      }
      function pave(p) {
        var a = cell(p), b = lastCell || a, n = Math.max(1, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
        lastCell = a;
        for (var i = 0; i <= n; i++) if (TM.pave(Math.round(b[0] + (a[0] - b[0]) * i / n), Math.round(b[1] + (a[1] - b[1]) * i / n), erase)) { dirty = true; if (!erase) learned('road'); }
        if (dirty) { title.innerHTML = F(townWord('道《みち》　' + TM.tiles() + 'マス')); draw(); }
      }
      function finishRoad() {
        lastCell = null;
        if (dirty) { dirty = false; way(); keepTown(); refresh(); if (TM.news() && !dead) noticeTown(); }
      }
      function pos(e) { var r = map.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
      function pinch() {
        var a = Object.values(drag), p = a[0], q = a[1] || p;
        return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, d: Math.hypot(p.x - q.x, p.y - q.y) || 1 };
      }
      map.onpointerdown = function (e) {
        map.setPointerCapture(e.pointerId); drag[e.pointerId] = pos(e);
        var a = pinch(), c = cell(a); gesture = { start: a, prev: a, moved: Object.keys(drag).length > 1 };
        gesture.pinch = gesture.moved;
        if (!gesture.moved && target && kind !== 'road' &&
            (c[0] >= target.x && c[0] < target.x + 9 && c[1] >= target.z && c[1] < target.z + 9 ||
             onPic(target, a, tilePic(kind, moving && moving.n || 1, direction, moving ? moving.b[1] : 0, 1, moving)))) {
          gesture.hold = [c[0] - target.x, c[1] - target.z];
        }
      };
      map.onpointermove = function (e) {
        if (!drag[e.pointerId]) return;
        drag[e.pointerId] = pos(e);
        var a = pinch(), g = gesture, multi = Object.keys(drag).length > 1;
        if (!g.moved && Math.hypot(a.x - g.start.x, a.y - g.start.y) < 4) return;
        if (!multi && g.hold && target) {
          var h = cell(a), nx = h[0] - g.hold[0], nz = h[1] - g.hold[1];
          if (nx !== target.x || nz !== target.z) { target.x = nx; target.z = nz; controls(); draw(); }
        } else if (!multi && !g.pinch && kind === 'road') { if (!g.moved) pave(g.start); pave(a); }
        else {
          dx += a.x - g.prev.x; dy += a.y - g.prev.y; draw();
          if (multi) magnify(a.d / g.prev.d, a);
        }
        g.moved = true; g.prev = a;
      };
      map.onpointerup = map.onpointercancel = function (e) {
        if (!drag[e.pointerId]) return;
        if (!gesture.moved && e.type === 'pointerup') {
          if (kind === 'road') pave(pos(e)); else tap(pos(e));
        }
        delete drag[e.pointerId]; finishRoad();
        if (Object.keys(drag).length) { gesture.prev = pinch(); gesture.moved = true; }
      };
      map.onwheel = function (e) { e.preventDefault(); magnify(e.deltaY > 0 ? 0.8 : 1.25, pos(e)); };
      var home = {};
      LAND.a.forEach(function (v, i) {
        if (v && i >= C.BASE * C.W * C.D) home[i % C.W + ',' + (Math.floor(i / C.W / C.D) - C.BASE) + ',' + (Math.floor(i / C.W) % C.D)] = v;
      });
      var homePic = renderModel(V.lot(home), 24, 16, 6, 400);
      function project(x, y, z) {
        var p = point(x, z), rect = map.getBoundingClientRect();
        return [p[0] + rect.left, p[1] + rect.top - y * lift * scale];
      }
      editor = { project: project, redraw: function () { mapTags = decorTags(); draw(); }, disconnect: disconnect, lessons: lessons, select: select, refresh: refresh, resize: resize, finish: finishRoad, exit: exitMap };
      person('kodomo', function () { if (panel.isConnected && target) draw(); });
      groundMap(); resize(); refresh(); if (move) select(move.k, move);
      var observer = root.ResizeObserver && new root.ResizeObserver(function () {
        if (panel.isConnected && (map.clientWidth !== width || map.clientHeight !== height)) resize();
      });
      if (observer) observer.observe(map);
    }
    // 建物の絵（同じ立体から）
    function thumb(k, level, love, part, r, adorn) {
      var cells = root.TochiMachi.pile(k, r || 0, love || 0, level || 1, part == null ? 1 : part);
      // レベル1の立体は残し、見本の暗い屋根と文字盤だけ色を替える。
      if (!(level > 1) && (k === 'kajiba' || k === 'tokei')) {
        cells = Object.assign({}, cells);
        Object.keys(cells).forEach(function (key) {
          if (cells[key] >> 2 !== C.KEY.c_kuro.id) return;
          var p = key.split(',').map(Number);
          if (k === 'tokei') cells[key] = C.KEY.shiro.id * 4;
          else if (p[1] === 4) cells[key] = (p[(r || 0) % 2 ? 2 : 0] % 4 === 0 ? C.KEY.renga : C.KEY.kawarab).id * 4;
        });
      }
      cells = root.TochiMachi.dressed(cells, k, r || 0, adorn);
      var g = V.lot(cells, false, null, { k: k, n: level || 1, r: r || 0, picture: true, job: part < 1 });
      if (part < 1) workFrame(g, k, level, r || 0);
      return renderModel(g, 9, 4.5, 4.5, 200);
    }
    function renderModel(g, h, mid, center, n) {
      var s = new T3.Scene(), c = document.createElement('canvas'), r2 = new T3.WebGLRenderTarget(n, n), o = new T3.OrthographicCamera(-h, h, h, -h, 0.1, 80), px = new Uint8Array(n * n * 4), x = c.getContext('2d'), im, i, j; c.width = c.height = n; r2.texture.colorSpace = T3.SRGBColorSpace; r2.samples = 4; s.add(g); g.position.set(-mid, -center, -mid); o.position.set(6, 28, 20); o.lookAt(0, 0, 0); var a = ren.getClearAlpha(); V.day(true); ren.setClearAlpha(0); ren.setRenderTarget(r2); ren.clear(); ren.render(s, o); ren.readRenderTargetPixels(r2, 0, 0, n, n, px); ren.setRenderTarget(null); ren.setClearAlpha(a); V.day(day);
      im = x.createImageData(n, n); for (j = 0; j < n; j++) for (i = 0; i < n * 4; i++) im.data[j * n * 4 + i] = px[(n - 1 - j) * n * 4 + i]; x.putImageData(im, 0, 0); r2.dispose(); V.unlot(g); return c;
    }
    function hue(h) { var b = C.BY[h]; return '<b class="tc-hue" style="background:' + b.c + '"></b>' + b.n; }
    function word(q) {
      var B = hue(q.h) + (q.g ? 'と ' + hue(q.g) : '');
      return q.t === 'count' ? B + 'の ブロックを<br>' + (q.s && q.s.length ? '新《あたら》しく ' : '') + q.n + 'こ、きみの庭《にわ》に 置《お》いてね。'
        : q.t === 'rect' ? B + 'の ブロックを<br>' + q.a + 'こずつ ' + q.b + '列《れつ》、<br>すきまなく 四角《しかく》に ならべてね。'
        : q.t === 'frame' ? B + 'で、わくを 作《つく》ってね。<br>外《そと》がわは たて' + q.a + 'こ、よこ' + q.b + 'こ。<br>中《なか》は 空《あ》けておいてね。'
        : q.t === 'area' ? B + 'で、広《ひろ》さが ' + q.n + 'の<br>四角《しかく》を 作《つく》ってね。<br>ブロック1こ分《ぶん》の広《ひろ》さが 1。<br>2列《れつ》いじょうに してね。'
        : q.t === 'peri' ? B + 'で、まわりの長《なが》さが ' + q.n + 'の<br>四角《しかく》を 作《つく》ってね。<br>ブロック1こ分《ぶん》の長《なが》さが 1だよ。'
        : q.t === 'plan' ? B + 'で、この絵《え》と<br>同《おな》じ形《かたち》を 作《つく》ってね。'
        : B + 'で、<br>左右《さゆう》が 同《おな》じ形《かたち》を 作《つく》ってね。<br>' + q.n + 'こ いじょうなら、<br>絵《え》と ちがっても いいよ。';
    }
    // できていない時の ひとこと。答えの数は言わない
    function hint(q, why) {
      if (why === 'color') return 'もう1つの 色《いろ》も 使《つか》ってね。';
      if (q.t === 'peri') return why === 'shape' ? 'すきまなく 四角《しかく》に ならべてみよう。' : 'まわりを 1周《しゅう》、指《ゆび》で なぞって<br>長《なが》さを 数《かぞ》えてみよう。';
      if (why === 'less') return 'もう少《すこ》し 足《た》りないみたい。<br>いっしょに 数《かぞ》えてみよう。'; if (why === 'more') return '少《すこ》し 多《おお》いみたい。<br>いっしょに 数《かぞ》えてみよう。';
      return q.t === 'sym' ? '左《ひだり》と 右《みぎ》を くらべてみよう。' : q.t === 'plan' ? '数《かず》は 合《あ》っているよ。<br>絵《え》と 1こずつ くらべてみよう。' : '数《かず》は 合《あ》っているよ。<br>ならべ方《かた》を 見《み》てみよう。';
    }
    // 次の1箱。進みは常に本編の正解数から読む。
    function boxIcon(b) {
      if (!b || !opt.nextBox) return;
      var next = opt.nextBox(), stamp = [next.k, next.per, next.on].join('/');
      if (b.boxStamp === stamp) return;
      b.boxStamp = stamp;
      b.classList.add('tc-r5box'); b.innerHTML = I.chest;
      b.appendChild(copy(C.KEY[next.k].id));
      b.insertAdjacentHTML('beforeend', '<b>あと' + (next.per - next.on) + '</b>');
      b.setAttribute('aria-label', 'つぎの はこ　' + kana(C.KEY[next.k].n) + '　あと' + (next.per - next.on) + 'もん');
    }
    function selectBox(k) {
      if (!opt.chooseBox(k)) return;
      if (k) learned('want');
      opt.next = opt.nextBox(); tagTime = 0;
      $$('.tc-r5box').forEach(boxIcon);
      if (editor) editor.redraw();
      snd('get');
      var text = kana(C.KEY[opt.next.k].n) + '　あと' + (opt.next.per - opt.next.on) + 'もん';
      return townAsk(text, [['ok', 'わかった']], prize(opt.next));
    }
    async function boxMenu() {
      if (!TM || busy || going || $('.tc-ov')) return;
      var items = opt.boxMenu(), next = opt.nextBox();
      var buttons = items.map(function (z) {
        return ['', kana(C.KEY[z.k].n) + ' ×' + z.n, copy(C.KEY[z.k].id)];
      });
      buttons.push(['kuru', 'いつもの じゅん'], ['l', 'とじる']);
      var reply = townAsk('つぎの はこ　あと' + (next.per - next.on) + 'もん', buttons);
      $('.tc-ov').classList.add('tc-zpick');
      items.forEach(function (z, i) {
        var b = $('.tc-zpick [data-i="' + i + '"]');
        b.dataset.zai = z.k;
        b.classList.toggle('on', next.k === z.k);
        if (z.k === next.k) teachButton(i, 'want', 'ほしい ざいりょうを えらぼう', 'chest');
      });
      var index = await reply;
      if (dead || index > items.length) return;
      return selectBox(items[index] ? items[index].k : null);
    }

    function decorButton(l, list) {
      if (!opt.town.decorate || !TM.patterns(l)) return;
      var rows = decorRows(l);
      var tip = rows.some(function (r) { return r.worn; }) ? ['remove', 'かざりを はずすと もどるよ'] :
        rows.some(function (r) { return !r.need; }) ? ['decor', 'たてものを かざろう'] : ['want', 'ほしい ざいりょうを えらぼう'];
      list.push(['dye', 'かざる', null, 0, tip]);
    }
    function decorRows(l) {
      var have = TM.adorn(l), menu = opt.boxMenu();
      return TM.patterns(l).map(function (a, slot) {
        var k = a[0], n = TM.rule.decoration.cost[slot], worn = !!have[slot];
        var need = worn ? 0 : Math.max(0, n - LAND.left(C.KEY[k].id));
        var after = have.slice(); after[slot] = worn ? null : k;
        return { k: k, name: a[1], n: n, have: have, after: after, worn: worn, need: need,
          available: menu.some(function (z) { return z.k === k; }) };
      });
    }
    function comparison(l, row) {
      var d = document.createElement('div');
      function model(pair) { return thumb(l.k, l.n, l.b[1], 1, 0, pair); }
      var view = both(model(row.have), model(row.after));
      view.firstChild.after('→');
      var material = prize(row); material.append('　' + row.name);
      if (row.need) material.append('　あと' + row.need);
      d.appendChild(view); d.appendChild(material);
      return d;
    }
    async function decorate(l) {
      if (dead || !TM.patterns(l) || l.stored || !opt.town.decorate) return;
      var rows = decorRows(l);
      var choices = rows.map(function (row) {
        var key = row.worn ? 'remove' : row.need ? 'want' : 'decor';
        var text = row.worn ? 'はずす' : !row.need ? 'かざる' : row.available ? 'この ざいりょうを あつめる' : 'ほかの ざいりょうを えらぶ';
        var tips = { remove: 'はずすと ざいりょうが もどるよ', want: 'つぎの はこを えらぼう', decor: 'おして かざろう' };
        var choice = ['', text, comparison(l, row), 0, [key, tips[key]]];
        choice.voice = row.name + '。' + kana(C.KEY[row.k].n) + ' ' + row.n + 'こ。' +
          (row.need ? 'あと ' + row.need + 'こ。' : '') + kana(text);
        return choice;
      });
      var reply = townAsk(levelName(l) + '　かざり', choices.concat([['l', 'もどる']]));
      var o = $('.tc-ov'); o.classList.add('tc-kazari');
      rows.forEach(function (row, i) {
        var button = o.querySelector('[data-i="' + i + '"]');
        button.dataset.action = row.worn ? 'remove' : row.need ? 'want' : 'decor';
        button.setAttribute('aria-label', choices[i].voice);
      });
      var slot = await reply, row = rows[slot];
      if (!row || dead) return;
      if (row.need) return row.available ? selectBox(row.k) : boxMenu();
      flush();
      var change = opt.town.decorate(TM, l.i, slot, !row.worn, function (k) { return LAND.left(C.KEY[k].id); });
      if (!change) return;
      learned(row.worn ? 'remove' : 'decor');
      opt.have[change.k] = (opt.have[change.k] || 0) + change.delta;
      RULE.traded = true; pal(); marks(); snd(row.worn ? 'get' : 'win');
      if (!row.worn && !opt.still) collectBlocks(l, row);
      lot(l.i); spotT = null; tagTime = 0;
      if (editor) editor.refresh();
    }
    var tagTime = 0, tags = [], walkTags = [];
    function decorTags() {
      if (!TM || !opt.town.decorate || !opt.boxMenu || TM.count() < 2) return [];   // まず1軒 建ててから
      return TM.nearDecor(A.player).map(function (l) {
        var rows = decorRows(l).filter(function (r) { return !r.worn; });
        var next = opt.nextBox();
        var row = rows.find(function (r) { return !r.need; }) ||
          rows.find(function (r) { return r.k === next.k && r.available; }) ||
          rows.find(function (r) { return r.available; }) || rows[0];
        var h = 1;
        Object.keys(TM.site(l.i)).forEach(function (p) { h = Math.max(h, Number(p.split(',')[1]) + 1); });
        var group = lots[l.i];
        if (group && group.markEnd > group.markStart) h = Math.max(h, group.children[0].geometry.boundingBox.max.y);
        return { l: l, h: h, k: row.k, need: row.need };
      });
    }
    // 歩く画面と地図で、絵の上下を含む76×48の押せる範囲を分ける。
    function tagY(first, x, y, low, high) {
      y = clamp(y, low, high);
      if (first && Math.abs(first.x - x) < 78 && Math.abs(first.y - y) < 50) {
        return first.y + 50 <= high ? first.y + 50 : first.y - 50;
      }
      return y;
    }
    function drawTag(x, t, a, b) {
      x.save(); x.translate(a, b); x.lineCap = 'round';
      x.beginPath(); x.moveTo(-22, 0); x.lineTo(22, 0);
      x.strokeStyle = '#634125'; x.lineWidth = 29; x.stroke();
      x.strokeStyle = t.need ? '#fff7db' : '#ffe377'; x.lineWidth = 25; x.stroke();
      x.drawImage(pics[C.KEY[t.k].id], -35, -14, 28, 28);
      x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.fillStyle = '#422911';
      x.fillText(t.need ? 'あと' + t.need : 'かざる', 11, 5, 40); x.restore();
    }
    // 札は2枚だけ使い回す。持ち物の数え直しは、場所や手元の数が動いた時だけ。
    function walkingTags() {
      var active = TM && opt.town.decorate && A && !deep && !busy && !editor && !el.classList.contains('out') && !inside() && el.classList.contains('town') && !$('.tc-ov');
      if (!active) { walkTags.forEach(function (b) { b.hidden = true; }); return; }
      var q = A.player, stamp = Math.floor(q.x) + ',' + Math.floor(q.z);
      if (tagTime !== stamp) { tagTime = stamp; tags = decorTags(); }
      var w = el.clientWidth, h = el.clientHeight, used = [];
      tags.forEach(function (t, i) {
        var b = walkTags[i], l = t.l;
        if (!b) {
          b = walkTags[i] = document.createElement('button'); b.className = 'tc-r5tag';
          var c = document.createElement('canvas'); c.width = 152; c.height = 96;
          b.appendChild(c); el.appendChild(b);
          b.onclick = function () { if (!busy && !going && !$('.tc-ov')) manage(b.lot); };
        }
        var p = new T3.Vector3(l.x + 4.5, t.h, l.z + 4.5).project(A.camera);
        if (p.z < -1 || p.z > 1 || Math.abs(p.x) > 1 || p.y < -1) { b.hidden = true; return; }
        var x = clamp((p.x + 1) * w / 2, 40, w - 40);
        var low = x > w - 174 ? (w <= 560 ? 183 : 263) : 102;
        var y = tagY(used[0], x, (1 - p.y) * h / 2 - 10, low, Math.max(low, h - 188));
        used.push({ x: x, y: y });
        b.lot = l; b.hidden = false;
        if (b.tag !== t) {
          b.tag = t; var g = b.firstChild.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0);
          g.clearRect(0, 0, 76, 48); drawTag(g, t, 38, 24);
          b.setAttribute('aria-label', kana(root.TochiMachi.BY[l.k].n) + '　かざる');
        }
        b.style.transform = 'translate(' + Math.round(x - 38) + 'px,' + Math.round(y - 24) + 'px)';
      });
      walkTags.slice(tags.length).forEach(function (b) { b.hidden = true; });
    }
    // 立体から切り出した材料を、実際に色や形が変わるマスへ集める。
    function collectBlocks(l, row) {
      var base = TM.site(l.i), model = root.TochiMachi.dressed;
      var before = model(base, l.k, l.r, row.have), after = model(base, l.k, l.r, row.after);
      var keys = Object.keys(after).filter(function (k) { return after[k] !== before[k]; });
      if (!keys.length) return;
      var nodes = [], start = performance.now(), map = editor;
      for (var i = 0; i < row.n; i++) {
        var xyz = keys[Math.floor(i * keys.length / row.n)].split(',').map(Number);
        var c = copy(C.KEY[row.k].id); c.className = 'tc-r5fly'; el.appendChild(c);
        nodes.push({ c: c, x: xyz[0] + l.x + 0.5, y: xyz[1] + 0.5, z: xyz[2] + l.z + 0.5 });
      }
      function frame(now) {
        var end = dead || !A || map !== editor || now - start > 940;
        nodes.forEach(function (a, j) {
          if (end) { a.c.remove(); return; }
          var p = map ? map.project(a.x, a.y, a.z) : seen3(a.x, a.y, a.z);
          var t = clamp((now - start - (j % 6) * 45) / 700, 0, 1), f = (1 - t) * (1 - t);
          var x = p[0] + Math.cos(j * 2.4) * 115 * f, y = p[1] - (85 + j % 4 * 22) * f - Math.sin(t * Math.PI) * 48;
          a.c.style.transform = 'translate(' + (x - 19) + 'px,' + (y - 19) + 'px) scale(' + (0.32 + 0.68 * f) + ')';
          a.c.style.opacity = Math.min(t * 7, (1 - t) * 6);
        });
        if (!end) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }
    function tradePic(row, left) {
      var d = document.createElement('div'), missing = Math.max(0, row[1] - left);
      d.className = 'tc-koukan';
      d.appendChild(prize({ k: row[0], n: row[1] }));
      d.appendChild(document.createTextNode('→'));
      d.appendChild(prize({ k: row[2], n: row[3] }));
      if (missing) {
        var m = document.createElement('small');
        m.textContent = 'あと' + missing + ' ' + '□'.repeat(missing); d.appendChild(m);
      }
      return d;
    }
    function canGrow(l) {
      return opt.toi && !l.job && l.n < 3 && TM.d.rank >= l.n && TM.signs() < TM.rule.signs;
    }
    function canTrade(l) {
      return l && l.n && !l.special && opt.town.exchange && TM.rule.trade[l.k].slice(0, l.b[1] >= TM.rule.tradeLove ? 3 : 2)
        .some(function (a) { return LAND.left(C.KEY[a[0]].id) >= a[1]; });
    }
    async function trade(l) {
      function left(k) { return LAND.left(C.KEY[k].id); }
      function update(row, delta) {
        opt.have[row[0]] -= row[1] * delta;
        opt.have[row[2]] = (opt.have[row[2]] || 0) + row[3] * delta;
        RULE.traded = true; pal(); marks();
      }
      var list = TM.rule.trade[l.k].slice(0, l.b[1] >= TM.rule.tradeLove ? 3 : 2);
      var r = await townAsk('わたすもの　→　もらうもの', list.map(function (a) {
        var n = left(a[0]);
        return ['', '', tradePic(a, n), 0, n >= a[1] && ['trade', 'わたす ものを えらぼう']];
      }).concat([['l', 'またね']]));
      var row = list[r]; if (!row || dead) return;
      var hand = left(row[0]), pic = tradePic(row, hand);
      if (hand < row[1]) {
        await townAsk('あと' + (row[1] - hand) + 'こ いるよ。', [['ok', 'わかった']], pic);
        if (!dead) return trade(l);
        return;
      }
      if (await townAsk('これで いい？', [['ok', 'こうかん'], ['l', 'やめる']], pic) || dead) return;
      flush();
      var undo = opt.town.exchange(l.k, l.b[1], r, left);
      if (!undo) return;
      learned('trade'); update(row, 1); snd('get');
      if (await townAsk('こうかん できた！', [['ok', 'ありがとう'], ['undo', 'もどす']], pic) === 1 && !dead && undo()) {
        update(row, -1); snd('tap');
      }
    }
    async function talk(i) {
      if (!TM.at(i)) return manage(TM.get(i));
      var b = TM.at(i), q = TM.d.q, w = b.kind.who, mine = q && TM.d.client === i, r;
      var grow = ['town', TM.get(i).job ? 'あと' + TM.left(TM.get(i)) + '問《もん》' : '大《おお》きくする'];
      if (canGrow(TM.get(i))) grow[4] = ['grow', 'おおきく してみよう'];
      var swapButton = ['kuru', 'こうかん', null, 0, canTrade(TM.get(i)) && ['trade', 'ざいりょうを こうかんしよう']];
      if (mine) {
        var actions = [['ok', 'できたよ、見《み》て！'], ['walk', 'まだ'], ['undo', '注文《ちゅうもん》を やめる', null, 1]];
        if (b.dan < 3) actions.push(grow);
        if (opt.town.exchange) actions.push(swapButton);
        if (b.kind.k === 'butai' && TM.d.stars === 3) actions.push(['moon', 'おまつり']);
        decorButton(TM.get(i), actions);
        r = await townAsk(word(q), actions, both(w, fig(q, 1)));
        if (!dead && actions[r][0] === 'dye') return decorate(TM.get(i));
        if (!dead && actions[r][0] === 'moon') return festival(); if (!dead && actions[r][0] === 'kuru') return trade(TM.get(i)); if (!dead && r === 3) return upgrade(i); if (dead || r === 1) return; if (r === 2) { TM.d.q = null; keepTown(); chip(); return msg('いいよ。また 気《き》が むいたらね。'); }
        var R = root.TochiMachi.check(W, q); if (!R.ok) { snd('tap'); return ask(hint(q, R.why), [['walk', 'やってみる']], both(w, fig(q))); }
        TM.d.q = null; TM.love(i, opt.town.day); board(); var gf = opt.town.gift && opt.town.gift(true), full = b.love >= 3; if (gf) { if (opt.have) opt.have[gf.k] = (opt.have[gf.k] || 0) + gf.n; grp = 'zai'; pal(); } keepTown(); lot(i); chip(); snd('big'); spotT = null; setTimeout(function () { if (folk[i]) folk[i].joy = 3; var L = TM.get(i), f = [[0, 8], [8, 8], [2, 8]][Math.min(2, b.love)], n = L.r, t; while (n--) { t = f[0]; f = [f[1], 8 - t]; } V.puff(L.x + 16 + f[0], 3, L.z + 16 + f[1], '#ff93c0', 9); need = 2; }, 60); return ask('ありがとう！ すてきだね。<br>' + (gf ? 'お礼《れい》に ' + C.KEY[gf.k].n + 'を ' + gf.n + 'こ、どうぞ！' : 'お礼《れい》に、ここへ 花《はな》を うえたよ。'), [['ok', 'やった！']], both(portrait(w, 'joy'), gf ? prize(gf) : hearts(Math.min(3, b.love + 1))));
      }
      TM._w = W; var a = TM.ask(i, opt.town.day), l = [['walk', 'またね']]; if (a && !q) l.unshift(['order', '注文《ちゅうもん》を 聞《き》く']); if (b.dan < 3) l.push(grow);
      if (opt.town.exchange) l.unshift(swapButton);
      if (b.kind.k === 'butai' && TM.d.stars === 3) l.unshift(['moon', 'おまつり']);
      decorButton(TM.get(i), l);
      l.push(['turn', 'うごかす'], ['chest', 'しまう']); r = await townAsk(allBig() ? moreTown() : b.love >= 3 ? 'いつも ありがとう。<br>この町《まち》が 大《だい》すきだよ！' : 'こんにちは！<br>いい町《まち》だね。', l, both(portrait(w), hearts(b.love))); if (dead) return; r = l[r][0];
      if (r === 'moon') return festival();
      if (r === 'dye') return decorate(TM.get(i));
      if (r === 'kuru') return trade(TM.get(i));
      if (r === 'town') return upgrade(i);
      if (r === 'turn') return editTown(TM.get(i));
      if (r === 'chest') return putAway(TM.get(i));
      if (r === 'order') return order(i);
    }
    // 注文を受ける。お礼を先に見せる。tot のある注文は、材料が全部で何こ いるかを 先に考える（ちがっても、図で数えて もう一度。減る物は無い）
    async function order(i) {
      var b = TM.at(i), w = b.kind.who, r, l; TM._w = W; var a = TM.ask(i, opt.town.day); if (!a) return msg('今日《きょう》の 注文《ちゅうもん》は おしまい。<br>また 明日《あした》ね。'); a.k = b.kind.k; var gf = opt.town.gift && opt.town.gift(), pic = both(w, a.tot ? plan(a) : fig(a)); if (gf) { var p = prize(gf); p.insertAdjacentHTML('afterbegin', '<span>' + F('お礼《れい》') + '</span>'); pic.appendChild(p); }
      r = await ask(word(a), [['ok', 'いいよ！'], ['l', '今《いま》は やめておく']], pic); if (dead || r) return;
      if (a.tot && opt.kami) { r = await kami(); if (dead || r && r.quit) return; if (r) { a.tot = null; if (r.ok) snd('get'); } }
      if (a.tot) { l = a.tot.slice().sort(function (x, y) { return x - y; }); for (var n = 0; ; n++) { r = await ask((n ? '図《ず》を 見《み》て、もう一度《いちど》。<br>' : '') + '材料《ざいりょう》は、<br>全部《ぜんぶ》で 何《なん》こ いるかな？', l.map(function (x) { return ['', x + 'こ', null, 2]; }), n ? big(fig(a)) : plan(a)); if (dead) return; if (l[r] === a.tot[0]) break; snd('tap'); } snd('get'); }
      TM.d.q = a; TM.d.client = i; keepTown(); grp = 'iro'; pick = a.h; tool = 'put'; pal(); marks(); if (A && !inland(A.player.x, A.player.z)) homeward(); msg((a.tot ? 'そのとおり！ ' + a.tot[0] + 'こだね。<br>' : 'ここに 置《お》いてね。<br>') + 'できたら 左《ひだり》の顔《かお》を おそう。', 6000);
    }
    function big(d) { d.classList.add('big'); return d; }
    function prize(g) { var d = document.createElement('div'); d.className = 'tc-gift'; d.appendChild(copy(C.KEY[g.k].id)); d.insertAdjacentHTML('beforeend', '<b>×' + g.n + '</b>'); return d; }
    // たて・よこの数だけを書いた図（ますめは無い）
    function plan(q) { var d = document.createElement('div'), k = 30; d.className = 'tc-plan' + (q.t === 'frame' ? ' fr' : ''); d.innerHTML = '<b>' + q.a + '</b><i style="width:' + q.b * k + 'px;height:' + q.a * k + 'px;--c:' + C.BY[q.h].c + '"></i><b></b><b>' + q.b + '</b>'; return d; }
    function both(a, b) { var d = document.createElement('div'); d.className = 'tc-two'; d.appendChild(typeof a === 'string' ? portrait(a) : a); d.appendChild(b); return d; }
    function hearts(n) { var d = document.createElement('div'); d.className = 'tc-hearts'; for (var i = 0; i < 3; i++) d.innerHTML += '<svg viewBox="0 0 24 24"><path d="M12 20.500C4 14.500 3 11 3 8.500A4.700 4.700 0 0 1 12 6.500 4.700 4.700 0 0 1 21 8.500C21 11 20 14.500 12 20.500z" fill="' + (i < n ? '#ff5a86' : '#e6dcc8') + '" stroke="#5b3a1e" stroke-width="2"/></svg>'; return d; }
    // 受けているお願いと、町へ行くボタン
    function chip() {
      var c = $('.tc-q'), q = TM && TM.d.q, g = $('.tc-g'), n = TM ? TM.stock() : 0;
      g.hidden = !TM || !A || deep || el.classList.contains('town');
      g.innerHTML = I.town + (n ? '<em>' + n + '</em>' : '');
      g.setAttribute('aria-label', 'まちへ'); c.hidden = !q && !(TM && TM.any(opt.town.day) != null); c.classList.toggle('od', !q); if (!q) { c.classList.remove('done'); c.innerHTML = I.order; c.setAttribute('aria-label', '注文を聞く'); } if (q) { c.innerHTML = ''; var fw = document.createElement('span'); fw.className = 'tc-fw'; fw.appendChild(portrait(root.TochiMachi.BY[q.k].who)); c.appendChild(fw); var ok = root.TochiMachi.check(W, q).ok; c.classList.toggle('done', ok); if (ok) c.insertAdjacentHTML('beforeend', '<em>' + I.ok + '</em>'); c.setAttribute('aria-label', 'お願いを見る'); } }

    function toLot(l, k) { var f = root.TochiMachi.front(l), d = [[0, 1], [1, 0], [0, -1], [-1, 0]][l.r]; A.player.put(f[0] + d[0] * k, 0.02, f[1] + d[1] * k); A.cam.snap([0, Math.PI / 2, Math.PI, -Math.PI / 2][l.r]); if (mate) mate.trail = []; spotT = null; }
    function homeward() { if (NK) NK.leave(A); var s = door() || { at: spot(), yaw: 0 }; A.player.put(s.at[0], s.at[1], s.at[2]); A.cam.snap(s.yaw); if (mate) mate.trail = []; spotT = null; beside(); }
    function visit() {
      if (!A || !TM || deep || $('.tc-ov')) return;
      if (NK) NK.leave(A);
      A.player.put(0.5, 0.02, 18, Math.PI); A.cam.snap(Math.PI); spotT = null; beside();
    }
    // 受けている お願いを もう一度見る。そろっていたら、その人の所へ行って見せられる
    async function asked() {
      var q = TM && TM.d.q, i, l; if (!TM || $('.tc-ov')) return; if (!q) { i = TM.any(opt.town.day); return i == null ? undefined : order(i); } var w = root.TochiMachi.BY[q.k].who, ok = root.TochiMachi.check(W, q).ok, out = A && !inland(A.player.x, A.player.z); i = TM.d.client;
      if (TM.get(i) && TM.get(i).stored) {
        if (!await townAsk('先《さき》に 建物《たてもの》を もどそう。', [['town', 'もどす'], ['walk', 'あとで']]) && A) { visit(); editTown(TM.get(i)); }
        return;
      }
      if (ok && !A && i != null) return talk(i);
      if (ok && A && i != null) { l = [['ok', '見《み》せに行《い》く'], ['l', 'あとで']]; if (await ask('できたみたい！<br>見《み》せに行《い》こう。', l, both(w, fig(q))) || dead || !A) return; toLot(TM.get(i), 0); return talk(i); }
      l = [['ok', 'わかった']]; if (out) l.unshift(['home', 'きみの庭《にわ》へ']); if (await ask(word(q), l, both(w, fig(q, 1))) === 0 && out && A) homeward();
    }
    // お願いの絵：数＝四角、長方形＝たてと横、左右＝見本。now＝いま置いてある数まで ぬる（5・6さいの「数」だけ。ほかは 自分で数える）
    function fig(q, now) {
      var a = C.BY[q.h].c, g = q.g && C.BY[q.g].c, l = [], i, c = 5, d = document.createElement('div'); d.className = 'tc-dots tc-fig';
      if (q.t === 'peri' || q.t === 'area') { d.className = 'tc-peri' + (q.t === 'area' ? ' men' : ''); d.innerHTML = '<i></i><b>' + F(q.t === 'area' ? '広《ひろ》さ' : 'まわり') + ' ' + q.n + '</b>'; d.style.setProperty('--c', a); return d; }
      if (q.t === 'sym') { l = [a, g, g, a, a, a, a, a]; c = 4; d.classList.add('sym'); }
      else if (q.t === 'plan') { q.p.join('').split('').forEach(function (x) { l.push(x === '0' ? '' : x === '1' ? a : g); }); c = q.p[0].length; d.classList.add('rect'); }
      else if (q.t === 'rect' || q.t === 'frame') { for (i = 0; i < q.a * q.b; i++) l.push(q.t === 'rect' || i < q.b || i >= q.b * (q.a - 1) || !(i % q.b) || i % q.b === q.b - 1 ? a : ''); c = q.b; d.classList.add('rect'); }
      else { for (i = 0; i < q.n; i++) l.push(a); c = q.n > 10 ? 10 : 5; }
      var h = now && q.t === 'count' && !TM.lv ? root.TochiMachi.check(W, q).n : 99; if (l.length > 10) d.classList.add('mini'); d.style.gridTemplateColumns = 'repeat(' + Math.min(c, l.length) + ',auto)'; l.forEach(function (x, i) { var e = document.createElement('i'); if (!x) e.className = 'no'; else if (i < h) e.style.background = x; d.appendChild(e); }); return d;
    }

    // ---- 1コマ ----
    function size() { if (!ren) return; if (editor) editor.resize(); mwr = null; if (NK) NK.size(A); if (deep === 1) look2(); ren.setPixelRatio(Math.min(root.devicePixelRatio || 1, RATIO[lv])); ren.setSize(el.clientWidth, el.clientHeight, false); var w = el.clientWidth, h = Math.max(1, el.clientHeight); cam.aspect = w / h; if (MT) cam.setViewOffset(w, h, 0, h * (h < 480 ? 0.17 : 0.1), w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); need = 2; }
    // 建てる画面で 家から はなれすぎたら、まん中に「家へ もどる」を出す（本人 12-28「なんの画面ですか」）。もどるまで消さない所と 出す所を分けて、ちらつかせない
    function lost() { var b = $('.tc-hb'), d = Math.hypot(K.x - G0.x, K.z - G0.z), k = K.d / G0.d; b.hidden = !!MT || !!goal || (b.hidden ? d < 11 && k < 1.5 : d < 8 && k < 1.4); }
    function place() { lost(); var r = Math.cos(K.p) * K.d; cam.position.set(K.x + Math.sin(K.a) * r, K.y + Math.sin(K.p) * K.d, K.z + Math.cos(K.a) * r); cam.lookAt(K.x, K.y - (cam.aspect < 1 ? 0.8 : 1.2) * K.d / 21, K.z); }
    function frame(ms) { if (dead) return; raf = requestAnimationFrame(frame); var d0 = last ? (ms - last) / 1000 : 0.016, dt = Math.min(0.05, d0); last = ms; if (!root.Tochi.hold) step(dt, Math.min(0.1, d0 - dt)); }   // 2つめ＝0.05秒をこえた分。重い時も、人の動きが時計より おそくならないように
    function heavy(dt) { slow = dt > 0.03 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 45 && lv < 2) { lv++; slow = 0; size(); } }   // 重い時は、細かさを下げる
    function step(dt, more) {
      if (plaza) {
        if (!document.hidden && !(root.Clock && root.Clock.paused) && !document.querySelector('body > .ov')) {
          plaza.step(dt + (more || 0)); heavy(dt);   // 重い時も、建つ長さは時計どおり
        }
        return;
      }
      if (editor || !A || deep || !TM) guidePlace(editor ? 'map' : !A ? 'land' : deep ? 'away' : 'walk');
      if (!A && nearName) nearName.hidden = true;
      if (!editor) walkingTags();
      if ((guideAt -= dt) <= 0) { guideAt = 0.18; showGuide(); }
      if (editor || document.hidden || root.Clock && root.Clock.paused || ride && $('.tc-noru>*')) return;   /* 乗り物の間は、家の側を 描かない・動かさない */
      if (busy) swT = 0;   // 問題などから もどったら、すぐ たたける
      if (MW) mwAt(); handT = Math.max(0, handT - dt); if (AI) { if (AI.tick(dt, rest1(), !!$('.tc-ov') || !!document.querySelector('body > .ov'))) { toiOn = true; swT = 0; return; } if (toiOn) { toiOn = false; if (!dead) { pal(); need = 2; } } } if (mate) follow(dt); V.flush(); if (V.tick(dt)) need = 2; if (deep === 2) { UI.tick(dt, !!A); if (A) need = 2; } if (deep === 3 && A && YK.land.tick) try { YK.land.tick(dt, YK.ctx); } catch (e) { console.error(e); YK.land = Object.assign({}, YK.land, { tick: null }); }
      if (A && busy && !sw && document.querySelector('body>.ov') && (rare = (rare + 1) % 6)) return;   // 問題やお知らせが上に出ている間は、うしろを たまにだけ描く（熱と電池のため）
      if (A) { if (!$('.tc-ov') && !busy) { A.pad.slow = false; A.step(dt); for (; more > 0.001 && A && !busy; more -= 0.05) A.step(Math.min(0.05, more)); if (!A) return; bounce(); if (SO) { var ou = SO.out(A.player); if (ou !== el.classList.contains('out')) { el.classList.toggle('out', ou); A.o.settle = ou ? 0.7 : 0; } if (!deep) { SO.tick(dt, A.player, A.camera.position); if (UM) UM.tick(dt); if (UI) { UI.beam(A.player); var sw1 = !!UM && UM.on; tellT = Math.max(0, tellT - dt); UI.lead(A.player, sw1 ? A.player.x >= root.TochiUmi.X0 && !(SEA && SEA.blocks + SEA.kagu) : tellT > 0 && !SEA && !(NK && NK.room), dt, A.camera, !sw1); } } } if (deep === 2) { [root.TochiUmiie.OUT, root.TochiUmiie.BACK].forEach(function (d, i) { if (Math.hypot(A.player.x - d[0], A.player.z - d[1]) < 0.95 && A.player.y < 1.2) (i ? ashore : rise)(); }); } else if (deep === 3) back3(); else if (deep) { stairs(dt); mdoor(); } else if (NK) enter(dt); strike(dt); } else if (SO && busy) SO.idle(dt, A.player); el.classList.toggle('aim', !!SO && !busy && (deep === 3 ? !!face3() : deep ? deep === 1 && !!face() : !!SO.hit(A.player) || !!(fieldKids() && BU.hit(A.player)) || !!spotT && spotT.i === 'chest' && !$('.tc-ov'))); swing(dt); doors(); indoor(dt); beside(); if (!deep && !(NK && NK.room)) { life(dt); if (NB) { if (GO) GO.ekiTick(ektx = ektx || ctx(), dt); else if ((goT += dt) > 3) tabigo(); } } $('.tc-act').classList.toggle('go', !!spotT && spotT.k === 'umigo'); if (BU) BU.tick(fieldKids() ? A : null, dt); V.flush(); heavy(dt); nearLots(); A.draw(dt); need = 0; return; }
      if (held) { var v = K.d * dt * 0.7; if (held === 'ccw') K.a -= dt * 1.7; else if (held === 'cw') K.a += dt * 1.7; else if (held === 'plus') K.d = clamp(K.d * (1 - dt * 1.3), 7, 46); else if (held === 'minus') K.d = clamp(K.d * (1 + dt * 1.3), 7, 46); else pan(held === 'l' ? -v : held === 'r' ? v : 0, held === 'u' ? -v : held === 'd' ? v : 0); need = 2; }
      if (goal) { var k = opt.still ? 1 : Math.min(1, dt * 8), far = 0; Object.keys(goal).forEach(function (n) { var w = goal[n] - K[n]; if (n === 'a') w = Math.atan2(Math.sin(w), Math.cos(w)); K[n] += w * k; far += Math.abs(w); }); if (far < 0.02) goal = null; need = 2; }
      if (!need) return; need--; if (MT) { var qa = Math.round(K.a / (Math.PI / 2)); if (qa !== MT.qa) { MT.qa = qa; MT.turn(); } } place(); ren.render(scene, cam);                 // 動いていない間は 描かない（電池と熱のため）
      heavy(dt);
    }

    function close() { if (dead) return; flush(); dead = true; if (plaza) plaza.close(); if (editor) editor.disconnect(); if (BU) BU.close(); if (AI) AI.end(); if (UM) UM.quit(); if (root.TochiChiri && root.TochiChiri.ask.now) root.TochiChiri.ask.now.close(); shut3(); if (GO) GO.close(); if (A) A.close(); cancelAnimationFrame(raf); clearTimeout(msgT); root.removeEventListener('resize', size); document.removeEventListener('visibilitychange', hid); root.removeEventListener('pagehide', flush); if (V) { Object.keys(lots).forEach(function (i) { V.unlot(lots[i]); }); V.free(); } if (ren) { ren.dispose(); if (ren.forceContextLoss) ren.forceContextLoss(); } el.remove(); if (root.Pad) root.Pad.field = field0; if (BGM && song0) BGM.play(song0); root.Tochi.now = null; finish(result); }

    var over = new Promise(function (ok) { finish = ok; });
    root.Tochi.now = { close: close, flush: flush, el: el, step: step, touch: touch, K: K, walk: function () { return A; }, get W() { return W; }, get V() { return V; }, get cam() { return cam; }, get buro() { return BU; }, get soto() { return SO; }, get umi() { return UM; }, get ie() { return UI; }, dive: function () { dive2(); }, rise: function () { rise(); }, naka: function () { return NK; }, gates: function () { return gates(); }, get mt() { return MT; }, get deep() { return deep; }, tabi: function (id, o) { return tabi(id, o); }, get yuku() { return YK; }, chikai: function () { var f = face3(); return !!(f && f.g); }, get dan() { return DN; }, get zoom() { return ZM.v; }, get busy() { return busy; }, inn: function () { inn(); }, dig: function () { return dig1(); }, face: function () { return face(); }, toi: function (f) { opt.toi = f; }, draw: function () { need = 2; step(0.001); } };
    return Promise.race([over, parts().then(function () {
      if (dead) return over;
      if (opt.town && !opt.town.rule) return fetch(BASE + '../data/rules.json' + VER).then(function (r) {
        return r.json();
      }).then(function (rules) { opt.town.rule = rules.machi; });
    }).then(function () {
      if (dead) return over; var boxes = opt.arrivals && opt.arrivals(); C = root.TochiCore; T3 = root.GM_THREE.THREE; RULE.all = function (w) { return [w === CAVE || w === SEA ? LAND || w : w].concat(CAVE || [], SEA || []); }; if (opt.chika && opt.chika.d) {   /* chika.js が読めなかった時も、置いてある数だけは数える */  CAVE = cave(opt.chika.d); if (CAVE.broken) { CAVE = null; opt.chika.day = ''; if (opt.chika.onBad && root.TochiChika) opt.chika.onBad(); } } if (opt.umi && opt.umi.ie && opt.umi.ie.d) { SEA = sea1(opt.umi.ie.d); if (SEA.broken) { SEA = null; if (root.TochiUmiie) opt.umi.ie.onBad(); } } W = C.make(opt.data || null, RULE);
      if (W.broken) { var er = new Error('土地の記録が読めない'); er.broken = true; throw er; } if (!opt.data) { var w = W; W = C.make(); W.stamp(C.start()); W = C.make(W.pack(), RULE); w = null; } LAND = W; if (opt.pool) { RULE.pool = opt.pool(W.used()); }   // はじめの土地は「もどす」の対象にしない
      var cv = $('canvas'); ren = new T3.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); scene = new T3.Scene(); cam = new T3.PerspectiveCamera(45, 1, 0.1, 260);
      V = root.TochiView.make(T3, scene, !!(opt.soto && opt.town && root.TochiSoto && root.TochiMachi && root.Aruku3D)); photo(); V.use(W); ui(); obi(); town(); wild(); chip(); el.classList.toggle('tc-pl', !!opt.pool); friend(); hatch(); murado(); bay(); cv.addEventListener('webglcontextrestored', function () { need = 2; }); if (el.clientWidth < el.clientHeight) { K.d = G0.d = 25; } size();
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', wheel, { passive: false }); cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      root.addEventListener('resize', size); document.addEventListener('visibilitychange', hid); root.addEventListener('pagehide', flush); if (BGM) BGM.play('build'); raf = requestAnimationFrame(frame); if (!root.Aruku3D) { $('.tc-load').remove(); return over; }
      if (opt.go === 'umi' && UI) setTimeout(function w() { if (dead) return; if (A && !busy && !$('.tc-load')) dive2(); else setTimeout(w, 100); }, 0);   // コースの海などから来た時は、海の中の家から始める
      return stroll(opt.at && SO ? { at: [opt.at.x, opt.at.y + 0.05, opt.at.z], yaw: opt.at.yaw } : door()).then(function () { if (dead) return over; return opt.iri && !opt.still ? wait(Math.max(0, 1300 - (Date.now() - T00))) : 0; }).then(function () { if (dead) return over; $('.tc-load').remove(); if (opt.go === 'michi' && NK && opt.chika && root.TochiChika) NK.start(A, 'mura'); if (opt.at && SO) { SO.calm(null, A.player); A.step(0.02); A.cam.snap(opt.at.yaw); for (var i = 0; i < 12; i++) SO.tick(0.01, A.player); A.draw(0.02); if (opt.got) { grp = 'zai'; pal(); marks(); if (mate) mate.joy = 2; snd('win'); ask('勝《か》った！<br>' + C.KEY[opt.got.k].n + 'を ' + opt.got.n + 'こ 手《て》に入《い》れたよ。', [['ok', 'やった！']], prize(opt.got)); } return over; } var up = opt.more ? opt.more() : 0;
        if (opt.news) { grp = 'zai'; pal(); marks(); }
        function welcome() {
          if (dead) return;
          if (BU && (up || opt.news)) BU.welcome(up, boxes);
          else if (up) msg('おかえり！<br>問題《もんだい》を 解《と》いた分《ぶん》、ブロックが <b>' + up + 'こ</b> ふえたよ！', 4500);
        }
        welcome(); return over; });
    }).catch(function (e) { dead = true; cancelAnimationFrame(raf); el.remove(); if (root.Pad) root.Pad.field = field0; root.Tochi.now = null; throw e; })]);
  }
  root.Tochi = { guideState: guideState, guideFit: guideFit, open: open, now: null, hold: false };
})(window);
