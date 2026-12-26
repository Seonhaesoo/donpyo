/* 퍼센트 계산기(/percent/) — 고른 계산에 맞춰 칸을 바꾸고 바로 다시 계산 (engine/percent.mjs percentView).
 * 다른 페이지에서 /percent/#vat 처럼 계산 종류만 넘겨받는다. 넣은 숫자는 주소에도 저장소에도 남기지 않는다 */
(function () {
  var D = window.Donpyo, f = document.getElementById('pc-form');
  if (!D || !D.percentView || !f) return;
  var $ = function (id) { return document.getElementById(id); };
  var M = D.PERCENT_MODES, mode = 'of', inc = true, kept = {};
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  var values = function () { return [0, 1, 2].map(function (i) { return i < M[mode].fields.length ? D.numOf($('pc-' + i)) : null; }); };

  function calc() {
    var r = D.percentView(mode, values(), inc);
    $('pc-hero').classList.toggle('ev-ask', !!r.ask);
    $('pc-label').textContent = r.ask ? M[mode].tab : r.label;
    $('pc-result').textContent = r.ask ? '–' : r.value;
    $('pc-result').classList.toggle('long', !r.ask && r.value.length > 11);
    $('pc-unit').textContent = r.ask ? '' : r.unit;
    $('pc-sub').textContent = r.ask || r.sub;
    $('pc-tiles').hidden = !!r.ask;
    if (!r.ask) $('pc-tiles').innerHTML = r.tiles.map(function (t) { return '<div class="tile"><small>' + esc(t[0]) + '</small><span class="num">' + esc(t[1]) + '</span></div>'; }).join('');
  }
  function fill(v) { M[mode].fields.forEach(function (_, i) { $('pc-' + i).value = v[i] == null ? '' : typeof v[i] === 'string' ? v[i] : D.dec(v[i]); }); }   /* 다녀온 탭의 값은 적은 글자 그대로(반올림하지 않게) */
  function pick(m) {
    kept[mode] = [0, 1, 2].map(function (i) { return $('pc-' + i).value; });
    mode = m;
    Array.prototype.forEach.call($('pc-tabs').children, function (b) { var on = b.getAttribute('data-mode') === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    [0, 1, 2].forEach(function (i) {
      var x = M[m].fields[i], box = $('pc-' + i).closest('label');
      box.hidden = !x;
      box.classList.toggle('wide', i === 0 && M[m].fields.length !== 2);
      if (x) { $('pc-' + i + '-l').textContent = x[0]; $('pc-' + i + '-u').textContent = x[1]; }
    });
    $('pc-2').placeholder = m === 'off' ? '없으면 비워 두기' : '';
    $('pc-vat').hidden = m !== 'vat';
    $('pc-ex').innerHTML = M[m].ex.map(function (e, i) {
      return '<button type="button" data-ex="' + i + '">' + e.map(function (v, k) { return v == null ? '' : D.dec(v) + (M[m].fields[k][1] === '%' ? '%' : ''); }).filter(Boolean).join(m === 'change' ? ' → ' : m === 'ratio' ? ' / ' : ' · ') + '</button>';
    }).join('');
    fill(kept[m] || M[m].ex[0]);
    calc();
  }
  $('pc-tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-mode]'); if (b) pick(b.getAttribute('data-mode')); });
  $('pc-ex').addEventListener('click', function (e) { var b = e.target.closest('[data-ex]'); if (b) { fill(M[mode].ex[+b.getAttribute('data-ex')]); calc(); } });
  $('pc-inc').addEventListener('click', function (e) {
    var b = e.target.closest('[data-v]'); if (!b) return;
    inc = b.getAttribute('data-v') === '1';
    Array.prototype.forEach.call(this.children, function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    calc();
  });
  f.addEventListener('input', calc);
  f.addEventListener('submit', function (e) { e.preventDefault(); });
  var fromHash = function () { var h = location.hash.slice(1); if (Object.prototype.hasOwnProperty.call(M, h) && h !== mode) pick(h); };
  pick('of'); fromHash();
  window.addEventListener('hashchange', fromHash);
})();
