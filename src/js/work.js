/* 4대보험·주휴수당·시급 바꾸기·복리 — 칸(data-k)과 고르는 단추(.seg data-k)를 읽어 engine/work.mjs workView 로 다시 그린다. 넣은 값은 어디에도 남기지 않는다 */
(function () {
  var D = window.Donpyo, box = document.querySelector('[data-work]');
  if (!D || !D.workView || !box) return;
  var kind = box.getAttribute('data-work'), $ = function (s) { return box.querySelector(s); }, all = function (s) { return Array.prototype.slice.call(box.querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  function read() {
    var v = {};
    all('input[data-k]').forEach(function (i) { v[i.getAttribute('data-k')] = D.numOf(i); });
    all('.seg[data-k]').forEach(function (s) { var b = s.querySelector('.on'); v[s.getAttribute('data-k')] = b ? b.getAttribute('data-v') : ''; });
    return v;
  }
  function calc() {
    var r = D.workView(kind, read());
    $('.hero').classList.toggle('ev-ask', !!r.ask);
    $('#wk-label').textContent = r.ask ? '' : r.label;
    $('#wk-result').textContent = r.ask ? '–' : r.value;
    $('#wk-result').classList.toggle('long', !r.ask && r.value.length > 11);
    $('#wk-unit').textContent = r.ask ? '' : r.unit;
    $('#wk-sub').textContent = r.ask || r.sub;
    $('#wk-tiles').hidden = !!r.ask;
    if (!r.ask) $('#wk-tiles').innerHTML = r.tiles.map(function (t) { return '<div class="tile"><small>' + esc(t[0]) + '</small><span class="num">' + esc(t[1]) + '</span></div>'; }).join('');
    $('#wk-table').innerHTML = D.workTable(r);
  }
  box.addEventListener('input', calc);
  box.addEventListener('submit', function (e) { e.preventDefault(); });
  box.addEventListener('click', function (e) {
    var b = e.target.closest('.seg[data-k] button, [data-set]'); if (!b) return;
    if (b.hasAttribute('data-set')) { b.getAttribute('data-set').split(';').forEach(function (p) { var kv = p.split('='), i = $('input[data-k="' + kv[0] + '"]'); if (i) i.value = Number(kv[1]).toLocaleString('ko-KR'); }); calc(); return; }
    Array.prototype.forEach.call(b.parentNode.children, function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    if (b.parentNode.getAttribute('data-k') === 'kind' && $('#wk-amount-u')) { var a = $('input[data-k="amount"]'); $('#wk-amount-u').textContent = b.getAttribute('data-unit'); $('#wk-amount-l').textContent = b.textContent; a.value = b.getAttribute('data-ex'); }
    calc();
  });
  calc();
})();
