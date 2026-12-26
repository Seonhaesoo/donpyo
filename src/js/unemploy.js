/* 실업급여 허브(/unemployment/) — 월급·가입기간·나이·그만두는 해로 하루·한 달·총액 (window.Donpyo 엔진, engine/unemploy.mjs). 넣은 값은 저장하지 않는다 */
(function () {
  var D = window.Donpyo, f = document.getElementById('ui-form');
  if (!D || !D.dailyBenefit || !f) return;
  var $ = function (id) { return document.getElementById(id); };
  var num = D.num, won = D.won;
  function calc() {
    var pay = (parseFloat(($('ui-pay').value || '').replace(/[^0-9.]/g, '')) || 0) * 10000, year = +$('ui-year').value;
    var hint = D.unitHint(pay / 10000, 100000, 350);
    if (!pay || hint) { ['ui-total', 'ui-day', 'ui-month', 'ui-days'].forEach(function (k) { $(k).textContent = '0'; }); $('ui-sub').textContent = hint || '세전 월급을 넣어 주세요.'; $('ui-why').textContent = ''; return; }
    var d = D.dailyBenefit(pay, year), days = D.benefitDays(+$('ui-yrs').value || 0.5, $('ui-age').value === '50');
    $('ui-total').textContent = num(d.daily * days);
    $('ui-sub').textContent = '하루 ' + won(d.daily) + ' × ' + days + '일';
    $('ui-day').textContent = num(d.daily); $('ui-month').textContent = num(d.daily * 30); $('ui-days').textContent = days + '일';
    var fixed = d.lower >= d.upper;
    $('ui-why').textContent = (fixed ? '하한액이 ' + won(d.lower) + '으로 올라 지금 상한액보다 높아요. 그래서 월급과 상관없이 하루 금액이 같아요.'
      : d.capped === 'upper' ? '평균임금의 60%가 상한액을 넘어서 상한액 ' + won(d.upper) + '으로 계산했어요.'
      : d.capped === 'lower' ? '평균임금의 60%가 하한액보다 적어서 하한액 ' + won(d.lower) + '으로 계산했어요.'
      : '평균임금(하루 ' + won(d.avgDaily) + ')의 60%예요.')
      + (year > D.YEAR ? ' ' + year + '년 상한액은 아직 정해지지 않아서, 확정되면 금액이 달라질 수 있어요.' : '');
  }
  f.addEventListener('input', calc); f.addEventListener('change', calc);
  f.addEventListener('submit', function (e) { e.preventDefault(); });
  calc();
})();
