/* 자동차세 연납 계산기(/car-tax/) — 1·3·6·9월에 한꺼번에 내면 얼마 아끼나 (engine/cartax.mjs) */
(function () {
  var D = window.Donpyo, box = document.getElementById('cx');
  if (!D || !D.carPrepay || !box) return;
  var $ = function (id) { return document.getElementById(id); }, num = D.num, won = D.won, year = +box.getAttribute('data-year'), ev = false;
  function calc() {
    var cc = Math.round(D.numIn($('cx-cc').value) || 0), bad = !ev && (cc < 50 || cc > 10000), key = ev ? 'ev' : String(cc);
    Array.prototype.forEach.call($('cx-ex').children, function (b) { var on = b.getAttribute('data-cc') === key; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('cx-reg').disabled = $('cx-late').disabled = ev;
    $('cx-rows').parentNode.parentNode.hidden = bad;
    $('cx-unit').textContent = bad ? '' : '원 아껴요';
    if (bad) { $('cx-result').textContent = '–'; $('cx-sub').textContent = '배기량을 cc로 넣어 주세요. 자동차등록증에 적혀 있어요'; return; }
    var t = D.carTax(ev ? 0 : cc, { age: year - $('cx-reg').value + 1, late: $('cx-late').value === '1', year: year, ev: ev }), rows = $('cx-rows').children;
    [1, 3, 6, 9].forEach(function (m, i) {
      var p = D.carPrepay(t, m), c = rows[i].children;
      c[1].textContent = (p.share * 100).toFixed(2) + '%'; c[2].textContent = num(p.cut); c[3].textContent = num(p.pay);
      if (!i) { $('cx-result').textContent = num(p.cut); $('cx-sub').textContent = '1년 세금 ' + won(t.total) + ' → ' + won(p.pay); }
    });
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !b.hasAttribute('data-cc')) return;
    ev = b.getAttribute('data-cc') === 'ev'; $('cx-cc').value = ev ? '' : num(+b.getAttribute('data-cc')); calc();
  });
  box.addEventListener('input', function (e) { if (e.target.id === 'cx-cc') ev = false; calc(); });
  box.addEventListener('change', calc);
  $('cx-form').addEventListener('submit', function (e) { e.preventDefault(); });
  calc();
})();
