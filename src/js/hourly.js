/* 알바 월급 계산기(/hourly/) — engine/hourly.mjs. 넣은 값은 주소에도 저장소에도 남기지 않는다 */
(function () {
  var D = window.Donpyo, f = document.getElementById('hw-form');
  if (!D || !D.partTime || !f) return;
  var $ = function (id) { return document.getElementById(id); }, num = D.num;
  var h = function (x) { return String(Math.round(x * 10) / 10); };
  function row(l, note, v) { return '<div class="lg-row"><div class="lbl"><span>' + l + '</span>' + (note ? '<small>' + note + '</small>' : '') + '</div><span class="num">' + v + '</span></div>'; }
  function calc() {
    var wage = D.numOf($('hw-wage')), day = D.numOf($('hw-day')), days = +$('hw-days').value, five = $('hw-five').checked, night = D.numOf($('hw-night')) || 0;
    var cut = f.querySelector('[name=hw-cut]:checked').value, r = D.partTime({ wage: wage, day: day, days: days, night: night, five: five });
    $('hw-night-l').hidden = !five;
    Array.prototype.forEach.call($('hw-w').children, function (b) { var on = +b.getAttribute('data-w') === wage; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    var ask = !(wage > 0) ? '시급을 넣어 주세요' : wage < 1000 ? '시급은 원 단위로 넣어 주세요. 예: 10,320' : wage > 1000000 ? '시급이 맞는지 확인해 주세요' : !(day > 0) ? '하루에 몇 시간 일하는지 넣어 주세요' : day > 24 ? '하루는 24시간까지예요' : '';
    $('hw-more').hidden = !!ask; $('hw-unit').textContent = ask ? '' : '원';
    if (ask || !r) { $('hw-label').textContent = '한 달 월급'; $('hw-result').textContent = '–'; $('hw-sub').textContent = ask; return; }
    var off = 0, note = '';
    if (cut === 'four') { var c = D.partCuts(D.netPay({ monthly: r.monthly }), r.monthHours, D.YEAR); if (c.off) { off = c.off; note = (!c.social ? '고용보험 ' : c.job ? '4대보험과 세금 ' : '국민연금·건강보험 ') + num(off) + '원을 빼면'; } else note = '한 달 60시간이 안 돼 4대보험을 떼지 않아요'; }
    if (cut === 'free' || cut === 'free27') { off = r.monthly - D.withholding(r.monthly, cut === 'free' ? 'business' : 'business27').net; note = (cut === 'free' ? '3.3% ' : '2.2% ') + num(off) + '원을 빼면'; }
    $('hw-label').textContent = off ? '한 달에 손에 쥐는 돈' : '한 달 월급 (떼기 전)';
    $('hw-result').textContent = num(r.monthly - off);
    $('hw-sub').textContent = (off ? '월급 ' + num(r.monthly) + '원에서 ' + note : note || '주급 ' + num(r.weekly) + '원 × 4.345주');
    $('hw-low').hidden = wage >= D.RATES[D.YEAR].minWage;
    $('hw-rows').innerHTML = row('일한 시간', num(wage) + '원 × 주 ' + h(r.week) + '시간', num(r.base)) +
      row('주휴수당', r.holiday ? num(wage) + '원 × ' + h(r.holidayHours) + '시간' : '주 15시간부터 받아요', num(r.holiday)) +
      (r.overPay ? row('연장수당', '더 일한 ' + h(r.over) + '시간 × 50%', num(r.overPay)) : '') + (r.latePay ? row('야간수당', '밤 ' + h(r.late) + '시간 × 50%', num(r.latePay)) : '');
    $('hw-week').textContent = num(r.weekly);
    var t = r.week < 15 && r.week >= 12 ? '일주일에 ' + h(15 - r.week) + '시간만 더 일하면 주휴수당이 생겨요.' : ''; $('hw-tip').textContent = t; $('hw-tip').hidden = !t;
  }
  f.addEventListener('input', calc); f.addEventListener('change', calc);
  f.addEventListener('submit', function (e) { e.preventDefault(); });
  $('hw-w').addEventListener('click', function (e) { var b = e.target.closest('[data-w]'); if (b) { $('hw-wage').value = num(+b.getAttribute('data-w')); calc(); } });
  calc(); window.addEventListener('pageshow', function () { setTimeout(calc, 0); });
})();
