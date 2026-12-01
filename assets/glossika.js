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
