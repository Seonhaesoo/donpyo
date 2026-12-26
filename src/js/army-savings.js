/* 장병내일준비적금(/army-savings/) — 전역할 때 받는 돈 (engine/army.mjs) */
(function () {
  var D = window.Donpyo, box = document.getElementById('ar');
  if (!D || !D.armySavings || !box) return;
  var $ = function (id) { return document.getElementById(id); }, num = D.num, won = D.won, A = D.ARMY, own = false;   /* own: 금리를 직접 고쳤으면 기간을 바꿔도 그대로 둔다 */
  function press(root, attr, v) { Array.prototype.forEach.call(root.children, function (b) { var on = b.getAttribute(attr) === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
  function calc() {
    var mo = D.numOf($('ar-months')), man = D.numOf($('ar-monthly')), max = A.limit / 10000, okM = mo != null && mo >= 1 && mo <= 60;
    press($('ar-t'), 'data-t', String(mo)); press($('ar-m'), 'data-m', String(man));
    if (okM) {
      var b = D.armyRates(mo);
      if (!own) $('ar-rate').value = b.low;
      $('ar-hint').textContent = b.low === b.high ? '15개월부터는 모든 은행이 기본 ' + b.low + '%예요' : b.label + '은 은행마다 ' + b.low + '~' + b.high + '%예요' + (own ? '' : '. 가장 낮은 금리로 셌어요');
    }
    var rate = D.numOf($('ar-rate'));
    var ask = !okM ? '남은 복무 기간을 개월로 넣어 주세요' : man == null || man <= 0 ? '한 달에 넣을 돈을 넣어 주세요' : D.unitHint(man, 10000, max) || (man < 0.1 ? '한 번에 1,000원부터 넣을 수 있어요' : rate == null || rate < 0 || rate > 20 ? '금리를 확인해 주세요' : '');
    $('ar-more').hidden = !!ask; $('ar-unit').textContent = ask ? '' : '원';
    if (ask) { $('ar-msg').textContent = ''; $('ar-label').textContent = '전역할 때 받는 돈'; $('ar-result').textContent = '–'; $('ar-sub').textContent = ask; return; }
    var r = D.armySavings({ months: mo, monthly: Math.round(man * 10000), rate: rate / 100 }), msg = [];
    if (mo > A.maxMonths) msg.push('가입 기간은 ' + A.maxMonths + '개월까지예요');
    if (man > max) msg.push('한 달에 ' + max + '만원까지만 넣을 수 있어요');
    $('ar-msg').textContent = msg.length ? msg.join('. ') + '. 그만큼으로 계산했어요' : '';
    $('ar-label').textContent = r.months + '개월 뒤 받는 돈';
    $('ar-result').textContent = num(r.total);
    $('ar-sub').textContent = '넣은 돈은 ' + won(r.principal) + ', 나머지 ' + won(r.match + r.interest) + '은 나라와 은행이 줘요';
    [['p', r.principal], ['c', r.match], ['i', r.interest]].forEach(function (x, i) { $('ar-' + x[0]).textContent = num(x[1]); $('ar-bar').children[i].style.width = (x[1] / r.total * 100).toFixed(2) + '%'; });
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-t')) { $('ar-months').value = b.getAttribute('data-t'); own = false; }
    if (b.hasAttribute('data-m')) $('ar-monthly').value = b.getAttribute('data-m');
    calc();
  });
  box.addEventListener('input', function (e) { if (e.target.id === 'ar-rate') own = true; if (e.target.id === 'ar-months' && own && D.numOf($('ar-rate')) === 5) own = false; calc(); });
  $('ar-form').addEventListener('submit', function (e) { e.preventDefault(); });
  calc();
})();
