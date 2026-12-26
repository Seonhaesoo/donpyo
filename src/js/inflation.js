/* 물가 계산기(/inflation/) — 두 때의 소비자물가지수로 돈 바꾸기 (engine/inflation.mjs) */
(function () {
  var D = window.Donpyo, box = document.getElementById('if');
  if (!D || !D.priceMove || !box) return;
  var $ = function (id) { return document.getElementById(id); };
  var name = function (s) { return s.options[s.selectedIndex].text; };
  var pc = function (x) { x = Math.abs(x) * 100; return (x >= 1000 ? D.num(x) : x.toFixed(1)) + '%'; };
  function calc() {
    var man = D.numIn($('if-amount').value), from = $('if-from').value, to = $('if-to').value, pay = D.numIn($('if-pay').value);
    var ask = man == null || man <= 0 ? '금액을 넣어 주세요' : D.unitHint(man, 100000000, 100);
    Array.prototype.forEach.call($('if-ex').children, function (b) { var y = b.getAttribute('data-y'); if (!y) return; b.classList.toggle('on', y === from); b.setAttribute('aria-pressed', y === from); });
    $('if-svg').innerHTML = D.cpiSvg(from, to);
    $('if-verdict').hidden = true;
    if (ask) { $('if-label').textContent = '물가로 바꾼 돈'; $('if-result').textContent = '–'; $('if-sub').textContent = ask; return; }
    var m = D.priceMove(man * 10000, from, to);
    $('if-label').textContent = name($('if-from')) + '의 ' + D.dec(man) + '만원은 ' + name($('if-to')) + '에';
    $('if-result').textContent = D.priceText(m.value);
    $('if-result').classList.toggle('long', D.priceText(m.value).length > 12);
    $('if-sub').textContent = from === to ? '같은 때라 그대로예요' : (m.change >= 0 ? '물가가 ' + pc(m.change) + ' 올랐어요. ' : '그때 물가는 ' + pc(m.change) + ' 낮았어요. ') + (m.span > 1 ? '한 해 평균 ' + pc(m.perYear) : '');
    if (pay != null && pay > 0 && $('if-to').selectedIndex < $('if-from').selectedIndex) {
      if (D.unitHint(pay, 1000000, 350)) { $('if-verdict').hidden = false; $('if-v').textContent = '월급을 확인해 주세요'; $('if-vs').textContent = D.unitHint(pay, 1000000, 350); return; }
      var gap = pay * 10000 - m.value, same = Math.abs(gap) < m.value * 0.005;
      $('if-verdict').hidden = false;
      $('if-v').textContent = same ? '딱 물가만큼 올랐어요' : gap > 0 ? '물가보다 ' + D.priceText(gap) + ' 더 올랐어요' : '물가를 따라가려면 ' + D.priceText(-gap) + ' 모자라요';
      $('if-vs').textContent = '물가만큼이면 ' + D.priceText(m.value) + ', 넣은 월급은 ' + D.priceText(pay * 10000) + '이에요';
    }
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'if-swap') { var a = $('if-from').value; $('if-from').value = $('if-to').value; $('if-to').value = a; }
    else if (b.hasAttribute('data-y')) { if ($('if-to').value === b.getAttribute('data-y')) $('if-to').value = 'now'; $('if-from').value = b.getAttribute('data-y'); }
    calc();
  });
  box.addEventListener('input', calc); box.addEventListener('change', calc);
  $('if-form').addEventListener('submit', function (e) { e.preventDefault(); });
  calc();
})();
