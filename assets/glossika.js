/* ===== Glossika 专用交互（与 app.js 解耦，不影响其它教材） ===== */

/* ---------- 阿语检索归一化：去元音、统一字母形态 ---------- */
/* 只移除确切的附标 / 元音 / tatweel 码位，避免误吞普通阿语字母 */
var G_AR_MARKS = /[ً-ٰٟۖ-ۭـ࢐-ࣿ]/g;

function gNormalize(text) {
  var s = (text || '').toLowerCase();
  s = s.replace(G_AR_MARKS, '');
  s = s.replace(/[أإآٱ]/g, 'ا')
       .replace(/ى/g, 'ي')
       .replace(/ؤ/g, 'و')
       .replace(/ئ/g, 'ي')
       .replace(/ة/g, 'ه')
       .replace(/ء/g, '');
  return s;
}

/* ---------- 单元句检索：按整句卡片过滤（阿语忽略元音） ---------- */
window.filterSentences = function (input, listId, countId) {
  var q = gNormalize(input.value);
  var items = document.querySelectorAll('#' + listId + ' .g-sent');
  var n = 0;
  items.forEach(function (el) {
    var hit = !q || gNormalize(el.textContent).indexOf(q) !== -1;
    el.style.display = hit ? '' : 'none';
    if (hit) n++;
  });
  if (countId) {
    var c = document.getElementById(countId);
    if (c) c.textContent = String(n);
  }
};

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

  /* 种子化洗牌：同一 seed 必得同一顺序，跨页跳转后顺序不变 */
  function makeOrder() {
    var n = PL.items.length, order = [], i;
    for (i = 0; i < n; i++) order.push(i);
    if (st.shuffle && st.seed) {
      var s = st.seed >>> 0;
      function rnd() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
      for (i = n - 1; i > 0; i--) {
        var j = Math.floor(rnd() * (i + 1));
        var t = order[i]; order[i] = order[j]; order[j] = t;
      }
    }
    return order;
  }

  function buildQueue() {
    var langs = MODE_LANGS[st.mode];
    var items = PL.items;
    var q = [];
    makeOrder().forEach(function (idx) {
      var it = items[idx];
      langs.forEach(function (lang) {
        var h = lang === 'zh' ? it[1] : lang === 'std' ? it[2] : it[3];
        var u = urlFor(h);
        if (u) q.push({ sid: idx + 1, lang: lang, url: u, zh: it[0] });
      });
    });
    st.queue = q;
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
      sessionStorage.setItem(SSTATE, JSON.stringify({
        qi: st.qi, mode: st.mode, loop: st.loop,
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
      for (var k = 0; k < st.queue.length; k++) {
        if (st.queue[k].sid === prevSid) { st.qi = k; break; }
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
    if (st.shuffle && !st.seed) st.seed = (Math.random() * 4294967295) >>> 0;
    try {
      localStorage.setItem(RKEY, st.shuffle ? '1' : '0');
      localStorage.setItem(SSEED, String(st.seed));
    } catch (e) {}
    var prevSid = st.queue[st.qi] ? st.queue[st.qi].sid : 0;
    buildQueue();
    if (prevSid) {
      for (var i = 0; i < st.queue.length; i++) {
        if (st.queue[i].sid === prevSid) { st.qi = i; break; }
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
        for (var i = 0; i < st.queue.length; i++) {
          if (st.queue[i].sid === sid) { st.qi = i; break; }
        }
        render();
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
    st.qi = Math.min(Math.max(resume.qi || 0, 0), st.queue.length - 1);
  }

  applyMode(st.mode, false);

  /* 无恢复状态时，起始位置定位到当前单元首句 */
  if (!resume) {
    var u = currentUnit();
    if (u) {
      var firstSid = (u - 1) * PL.perUnit + 1;
      for (var i = 0; i < st.queue.length; i++) {
        if (st.queue[i].sid === firstSid) { st.qi = i; break; }
      }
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
