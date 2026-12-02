/* ===== Glossika 专用交互（与 app.js 解耦，不影响其它教材） ===== */

/* ============================================================
   全局播放器：整册连播 / 循环 / 随机 / 语言组合切换 / 罗马音
   ============================================================ */
(function () {
  'use strict';

  var PL = window.GLOSS_PLAYLIST;
  var bar = document.getElementById('g-player');
  if (!PL || !bar) return;

  var AUDIO_BASE = '../../audio/glossika/';
  var MODE_LANGS = {
    zse: ['zh', 'std', 'egy'],
    zs: ['zh', 'std'],
    ze: ['zh', 'egy'],
    se: ['std', 'egy']
  };
  var LANG_LABEL = { zh: '中文', std: '标准阿语', egy: '埃及阿语' };

  var SKEY = 'ca.glossika.mode';
  var LKEY = 'ca.glossika.loop';
  var RKEY = 'ca.glossika.shuffle';
  var SSEED = 'ca.glossika.seed';
  var SSTATE = 'ca.glossika.state';

  var st = {
    mode: 'zse',
    loop: false,
    shuffle: false,
    seed: 0,
    qi: 0,          /* 队列游标 */
    queue: [],      /* [{sid, lang, url, zh}] */
    playing: false,
    resumed: false  /* 由跨页跳转恢复，尚未成功出声 */
  };

  /* ---------- 状态恢复 ---------- */
  try {
    var m = localStorage.getItem(SKEY);
    if (m && MODE_LANGS[m]) st.mode = m;
    st.loop = localStorage.getItem(LKEY) === '1';
    st.shuffle = localStorage.getItem(RKEY) === '1';
    var sd = localStorage.getItem(SSEED);
    if (sd) st.seed = parseInt(sd, 10) || 0;
    if (st.shuffle && !st.seed) { st.seed = (Math.random() * 4294967295) >>> 0; }
  } catch (e) {}

  /* ---------- 元素 ---------- */
  var elPlay = document.getElementById('gp-play');
  var elPrev = document.getElementById('gp-prev');
  var elNext = document.getElementById('gp-next');
  var elLoop = document.getElementById('gp-loop');
  var elShuf = document.getElementById('gp-shuffle');
  var elModes = document.getElementById('gp-modes');
  var elNow = document.getElementById('gp-now');
  var elCount = document.getElementById('gp-count');
  var elFill = document.getElementById('gp-fill');
  var elJump = document.getElementById('gp-jump');

  var audio = new Audio();
  audio.preload = 'auto';

  /* ---------- 队列构建 ---------- */
  function urlFor(hash) {
    if (!hash) return '';
    return AUDIO_BASE + hash.charAt(0) + '/' + hash + '.mp3';
  }

  /* 种子化随机数发生器：同一 seed 必得同一序列 */
  function rndFor(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  /* 每单元独立派生的 seed：同一单元跨页前后洗出同一顺序，单元之间、册与册之间互不影响 */
  function unitSeed(unit) {
    return ((st.seed || 1) ^ Math.imul(unit * 131 + (PL.book || 0), 0x9E3779B1)) >>> 0;
  }

  /* 洗牌一个单元内部的 50 句，返回全局索引数组（洗牌关闭时保持升序） */
  function shuffleUnit(unit) {
    var per = PL.perUnit;
    var start = (unit - 1) * per;
    var order = [], i;
    for (i = 0; i < per; i++) order.push(start + i);
    if (st.shuffle && st.seed) {
      var rnd = rndFor(unitSeed(unit));
      for (i = order.length - 1; i > 0; i--) {
        var j = Math.floor(rnd() * (i + 1));
        var t = order[i]; order[i] = order[j]; order[j] = t;
      }
    }
    return order;
  }

  /* 队列：整册 20 个单元顺序推进，每个单元内部独立洗牌
     —— 队列在所有页面上完全一致，跨页恢复可直接沿用索引 */
  function buildQueue() {
    var langs = MODE_LANGS[st.mode];
    var items = PL.items;
    var totalUnits = PL.unitCount || 20;
    var q = [];
    for (var u = 1; u <= totalUnits; u++) {
      shuffleUnit(u).forEach(function (idx) {
        var it = items[idx];
        if (!it) return;
        langs.forEach(function (lang) {
          var h = lang === 'zh' ? it[1] : lang === 'std' ? it[2] : it[3];
          var url = urlFor(h);
          if (url) q.push({ sid: idx + 1, lang: lang, url: url, zh: it[0] });
        });
      });
    }
    st.queue = q;
  }

  /* 在队列中按句子 id 定位（跨页恢复用，比索引更稳） */
  function indexOfSid(sid) {
    for (var i = 0; i < st.queue.length; i++) {
      if (st.queue[i].sid === sid) return i;
    }
    return -1;
  }

  /* 定位到某单元在队列中的起点（洗牌后该单元的第一条） */
  function indexOfUnitStart(u) {
    for (var i = 0; i < st.queue.length; i++) {
      if (unitOf(st.queue[i].sid) === u) return i;
    }
    return -1;
  }

  /* ---------- 当前页可定位的句子元素 ---------- */
  function sentEl(sid) { return document.getElementById('sent-' + sid); }
  function currentUnit() {
    var u = document.body.getAttribute('data-unit');
    return u ? parseInt(u, 10) : 0;
  }
  function unitOf(sid) { return Math.ceil(sid / PL.perUnit); }
  function unitUrl(u) { return 'unit-' + String(u).padStart(2, '0') + '.html'; }

  /* ---------- 会话状态（供跨页跳转恢复） ---------- */
  function saveState() {
    try {
      var cur = st.queue[st.qi];
      sessionStorage.setItem(SSTATE, JSON.stringify({
        sid: cur ? cur.sid : 0, lang: cur ? cur.lang : '',
        mode: st.mode, loop: st.loop,
        shuffle: st.shuffle, seed: st.seed, playing: st.playing, book: PL.book
      }));
    } catch (e) {}
  }
  function clearState() { try { sessionStorage.removeItem(SSTATE); } catch (e) {} }

  /* ---------- 渲染 ---------- */
  function render() {
    var q = st.queue;
    var cur = q[st.qi];
    var total = PL.count;

    elCount.textContent = (cur ? cur.sid : 0) + ' / ' + total;
    elFill.style.width = q.length ? (st.qi / q.length * 100).toFixed(2) + '%' : '0%';

    if (!cur) {
      elNow.textContent = '点击 ▶ 开始全局播放';
      elJump.hidden = true;
      return;
    }
    elNow.textContent = cur.zh + ' · ' + LANG_LABEL[cur.lang];

    var unit = unitOf(cur.sid);
    var here = currentUnit();
    if (here && here === unit) {
      elJump.hidden = true;
    } else {
      elJump.hidden = false;
      elJump.textContent = '前往第 ' + unit + ' 单元 →';
      elJump.href = unitUrl(unit) + '#sent-' + cur.sid;
    }

    /* 高亮当前句 */
    var olds = document.querySelectorAll('.g-sent.is-cur');
    for (var i = 0; i < olds.length; i++) olds[i].classList.remove('is-cur');
    var oldl = document.querySelectorAll('.g-line.is-cur');
    for (var j = 0; j < oldl.length; j++) oldl[j].classList.remove('is-cur');
    var se = sentEl(cur.sid);
    if (se) {
      se.classList.add('is-cur');
      var line = se.querySelector('.g-lang-' + cur.lang);
      if (line) line.classList.add('is-cur');
      var r = se.getBoundingClientRect();
      if (r.top < 90 || r.bottom > window.innerHeight - 130) {
        se.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }
  }

  /* ---------- 播放 ---------- */
  function step() {
    if (!st.playing) return;
    if (st.qi >= st.queue.length) {
      if (st.loop) st.qi = 0; else { pause(); return; }
    }
    var t = st.queue[st.qi];
    if (!t) { pause(); return; }

    /* 当前句不在本页 → 跳到对应单元页并续播 */
    var here = currentUnit();
    if (!here || unitOf(t.sid) !== here) {
      saveState();
      location.href = unitUrl(unitOf(t.sid)) + '#sent-' + t.sid;
      return;
    }

    audio.src = t.url;
    render();
    saveState();
    var p = audio.play();
    if (p && p.catch) p.catch(function () {
      /* 浏览器拦截自动出声 → 暂停并提示用户手动继续 */
      if (st.resumed) {
        st.playing = false;
        elPlay.classList.remove('is-playing');
        elNow.textContent = '已定位到第 ' + unitOf(t.sid) + ' 单元 · 点 ▶ 继续播放';
      }
    });
  }

  function onEnded() {
    if (!st.playing) return;
    st.qi++;
    step();
  }
  function onError() {
    if (!st.playing) return;
    st.qi++;
    step();
  }
  audio.addEventListener('ended', onEnded);
  audio.addEventListener('error', onError);

  function play() {
    if (!st.queue.length) buildQueue();
    if (st.qi >= st.queue.length) st.qi = 0;
    st.playing = true;
    st.resumed = false;
    elPlay.classList.add('is-playing');
    elPlay.title = '暂停';
    step();
  }

  function pause() {
    st.playing = false;
    try { audio.pause(); } catch (e) {}
    elPlay.classList.remove('is-playing');
    elPlay.title = '播放';
    clearState();
  }

  function toggle() { st.playing ? pause() : play(); }

  /* ---------- 上一句 / 下一句（按「句」跳） ---------- */
  function jumpSentence(delta) {
    if (!st.queue.length) buildQueue();
    var cur = st.queue[st.qi];
    if (!cur) return;
    var curSid = cur.sid;
    var dir = delta > 0 ? 1 : -1;
    var target = -1;
    for (var j = st.qi + dir; j >= 0 && j < st.queue.length; j += dir) {
      if (st.queue[j].sid !== curSid) { target = j; break; }
    }
    if (target < 0) {
      if (!st.loop) return;
      target = dir > 0 ? 0 : st.queue.length - 1;
      while (target >= 0 && target < st.queue.length && st.queue[target].sid === curSid) target += dir;
      if (target < 0 || target >= st.queue.length) return;
    }
    st.qi = target;
    if (st.playing) step(); else render();
  }

  /* ---------- 语言组合 ---------- */
  function applyMode(m, keepPos) {
    var prevSid = st.queue[st.qi] ? st.queue[st.qi].sid : 0;
    var prevLang = st.queue[st.qi] ? st.queue[st.qi].lang : '';
    st.mode = m;
    document.body.classList.remove('g-mode-zse', 'g-mode-zs', 'g-mode-ze', 'g-mode-se');
    document.body.classList.add('g-mode-' + m);
    var bs = elModes.querySelectorAll('.gp-mode');
    for (var i = 0; i < bs.length; i++) {
      bs[i].classList.toggle('is-on', bs[i].getAttribute('data-mode') === m);
    }
    try { localStorage.setItem(SKEY, m); } catch (e) {}
    buildQueue();
    if (keepPos && prevSid) {
      var k = indexOfSid(prevSid);
      if (k >= 0) {
        while (k < st.queue.length && st.queue[k].sid === prevSid) {
          if (!prevLang || st.queue[k].lang === prevLang) { st.qi = k; break; }
          k++;
        }
      }
    }
    if (st.playing) { if (st.qi >= st.queue.length) st.qi = 0; step(); } else { render(); }
  }

  /* ---------- 事件 ---------- */
  elPlay.addEventListener('click', toggle);
  elPrev.addEventListener('click', function () { jumpSentence(-1); });
  elNext.addEventListener('click', function () { jumpSentence(1); });

  elLoop.addEventListener('click', function () {
    st.loop = !st.loop;
    elLoop.classList.toggle('is-on', st.loop);
    try { localStorage.setItem(LKEY, st.loop ? '1' : '0'); } catch (e) {}
    saveState();
  });

  elShuf.addEventListener('click', function () {
    st.shuffle = !st.shuffle;
    elShuf.classList.toggle('is-on', st.shuffle);
    /* 每次开启随机都换一个新种子，让本单元内的顺序重新洗一遍 */
    if (st.shuffle) st.seed = (Math.random() * 4294967295) >>> 0;
    try {
      localStorage.setItem(RKEY, st.shuffle ? '1' : '0');
      localStorage.setItem(SSEED, String(st.seed));
    } catch (e) {}
    var prevSid = st.queue[st.qi] ? st.queue[st.qi].sid : 0;
    var prevLang = st.queue[st.qi] ? st.queue[st.qi].lang : '';
    buildQueue();
    if (prevSid) {
      var i = indexOfSid(prevSid);
      if (i >= 0) {
        while (i < st.queue.length && st.queue[i].sid === prevSid) {
          if (!prevLang || st.queue[i].lang === prevLang) { st.qi = i; break; }
          i++;
        }
      }
    }
    if (st.playing) step(); else render();
    saveState();
  });

  elModes.addEventListener('click', function (e) {
    var b = e.target.closest('.gp-mode');
    if (!b) return;
    applyMode(b.getAttribute('data-mode'), true);
    saveState();
  });

  /* 手动点句发音：停掉全局连播，并把播放位置移到该句 */
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var el = e.target.closest('.playable[data-audio]');
    if (!el) return;
    if (st.playing) pause();
    var box = el.closest('.g-sent');
    if (box) {
      var sid = parseInt((box.id || '').replace('sent-', ''), 10);
      if (sid) {
        var i = indexOfSid(sid);
        if (i >= 0) { st.qi = i; render(); }
      }
    }
  }, true);

  /* ---------- 初始化 ---------- */
  elLoop.classList.toggle('is-on', st.loop);
  elShuf.classList.toggle('is-on', st.shuffle);
  buildQueue();

  /* 恢复跨页跳转前的播放状态 */
  var resume = null;
  try {
    var raw = sessionStorage.getItem(SSTATE);
    if (raw) {
      var s = JSON.parse(raw);
      if (s && s.book === PL.book) resume = s;
      sessionStorage.removeItem(SSTATE);
    }
  } catch (e) {}

  if (resume) {
    st.mode = MODE_LANGS[resume.mode] ? resume.mode : st.mode;
    st.loop = !!resume.loop;
    st.shuffle = !!resume.shuffle;
    st.seed = resume.seed || st.seed;
    elLoop.classList.toggle('is-on', st.loop);
    elShuf.classList.toggle('is-on', st.shuffle);
    buildQueue();
    /* 按句子 id 恢复位置（洗牌后索引会变，sid 才是稳定锚点）
       仅当该句属于当前页面所在单元时才恢复——这样连播跨页自动跟页能续播，
       而用户手动点导航到别的单元时不会跳回旧单元的句子 */
    var here = currentUnit();
    var restored = false;
    if (resume.sid && here && unitOf(resume.sid) === here) {
      var ri = indexOfSid(resume.sid);
      if (ri >= 0) {
        /* 同一句有多条语言记录，定位到上次播放的那条 */
        var rlang = resume.lang;
        while (ri < st.queue.length && st.queue[ri].sid === resume.sid) {
          if (!rlang || st.queue[ri].lang === rlang) { st.qi = ri; restored = true; break; }
          ri++;
        }
      }
    }
    /* 恢复失败（手动导航到别的单元）→ 落到当前单元自己的起点 */
    if (!restored && here) {
      var su = indexOfUnitStart(here);
      if (su >= 0) st.qi = su;
    }
    st.qi = Math.min(Math.max(st.qi || 0, 0), st.queue.length - 1);
  }

  applyMode(st.mode, false);

  /* 无恢复状态时，起始位置定位到当前单元（洗牌后该单元的第一条） */
  if (!resume) {
    var u = currentUnit();
    if (u) {
      var si = indexOfUnitStart(u);
      if (si >= 0) st.qi = si;
    }
  }
  render();

  /* 跨页恢复：尝试自动续播（被拦截时提示手动继续） */
  if (resume && resume.playing) {
    st.playing = true;
    st.resumed = true;
    elPlay.classList.add('is-playing');
    step();
  }
})();
