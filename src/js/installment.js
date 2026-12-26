/* 카드 할부 수수료(/installment/) — 달마다 내는 돈, 무이자와 비교, 리볼빙 (engine/installment.mjs) */
(function () {
  var D = window.Donpyo, box = document.getElementById('is');
  if (!D || !D.installment || !box) return;
  var $ = function (id) { return document.getElementById(id); }, num = D.num, won = D.won;
  function press(root, attr, v) { Array.prototype.forEach.call(root.children, function (b) { var on = b.getAttribute(attr) === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
  function calc() {
    var man = D.numOf($('is-price')), n = D.numOf($('is-months')), rate = D.numOf($('is-rate'));
    press($('is-m'), 'data-m', String(n)); press($('is-r'), 'data-r', String(rate));
    var ask = man == null || man <= 0 ? '물건값을 넣어 주세요' : D.unitHint(man, 100000, 100) || (n == null || n < 1 || n > D.INST_MAX || n !== Math.floor(n) ? '개월 수를 1~' + D.INST_MAX + ' 사이로 넣어 주세요' : rate == null || rate < 0 || rate > 100 ? '수수료율을 확인해 주세요. 카드 할부는 보통 8~20% 사이예요' : '');
    $('is-more').hidden = $('revolving').hidden = !!ask; $('is-unit').textContent = ask ? '' : '원';
    if (ask) { $('is-result').textContent = '–'; $('is-sub').textContent = ask; return; }
    var price = Math.round(man * 10000), r = D.installment(price, n, rate / 100), free = !r.fee;
    $('is-result').textContent = num(r.fee);
    $('is-sub').textContent = n === 1 ? '한 번에 내면 할부 수수료가 없어요' : free ? '한 달에 ' + won(r.last) + '씩 내요' : '첫 달 ' + won(r.first) + ', 갈수록 줄어 마지막 달 ' + won(r.last);
    $('is-v').textContent = free ? '수수료가 없어요' : '무이자라면 ' + won(r.fee) + ' 아껴요';
    $('is-s').textContent = '모두 ' + won(r.total) + '을 내요' + (free ? '' : '. 물건값의 ' + (r.share * 100).toFixed(1) + '%를 더 내는 셈입니다');
    $('is-n').textContent = n + '번';
    $('is-rows').innerHTML = r.rows.map(function (x) { return '<tr><td>' + x.no + '</td><td>' + num(x.principal) + '</td><td>' + num(x.fee) + '</td><td>' + num(x.pay) + '</td></tr>'; }).join('');
    var ms = [3, 6, 10, 12, 18, 24]; if (n > 1 && ms.indexOf(n) < 0) ms.push(n);
    $('is-alt').innerHTML = ms.sort(function (a, b) { return a - b; }).map(function (m) { var x = D.installment(price, m, rate / 100); return '<tr' + (m === n ? ' class="on"' : '') + '><td>' + m + '개월</td><td>' + num(x.first) + '</td><td>' + num(x.fee) + '</td></tr>'; }).join('');
    var v = D.revolving(price, 12, 0.17);
    $('is-rv-sub').textContent = '같은 ' + won(price) + '을 연 17%로 넘기고, 매달 남은 돈의 10%씩만 갚을 때';
    $('is-rv-left').textContent = num(v.left); $('is-rv-fee').textContent = num(v.fee);
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-m')) $('is-months').value = b.getAttribute('data-m');
    if (b.hasAttribute('data-r')) $('is-rate').value = b.getAttribute('data-r');
    calc();
  });
  box.addEventListener('input', calc);
  $('is-form').addEventListener('submit', function (e) { e.preventDefault(); });
  calc();
})();
