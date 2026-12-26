/* 퇴직금 계산기 — 입사일·마지막 근무일·월급·상여·연차수당을 바꾸면 그 자리에서 다시 계산 (window.Donpyo 엔진, engine/retire.mjs) */
(function () {
  var D = window.Donpyo;
  if (!D || !D.severanceByDate) return;
  var num = D.num, won = D.won;
  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { var v = parseFloat(($(id).value || '').replace(/[^0-9.]/g, '')); return isFinite(v) ? v * 10000 : 0; };
  var row = function (label, value, small) { return '<div class="lg-row"><div class="lbl"><span>' + label + '</span>' + (small ? '<small>' + small + '</small>' : '') + '</div><span class="num">' + value + '</span></div>'; };
  function stop(msg) { $('rt-net').textContent = '0'; $('rt-sub').textContent = msg; $('rt-rows').innerHTML = ''; }
  function calc() {
    var hint = D.unitHint(val('rt-pay') / 10000, 100000, 350) || D.unitHint(Math.max(val('rt-bonus'), val('rt-leave')) / 10000, 100000, 100);
    if (hint) return stop(hint);
    var pay = Math.round(val('rt-pay'));
    var s = D.severanceByDate({ hire: $('rt-in').value, last: $('rt-out-day').value, monthly: pay, bonus: Math.round(val('rt-bonus')), leave: Math.round(val('rt-leave')) });
    if (!s) return stop('입사일과 마지막 근무일을 확인해 주세요. 마지막 근무일이 더 뒤여야 합니다.');
    if (!s.eligible) return stop(num(s.days) + '일 근무 · 1년을 채우지 않으면 법으로 정한 퇴직금은 없습니다.');
    if (!pay) return stop('세전 월급을 넣어 주세요.');
    var t = D.severanceTax(s.amount, s.taxYears);
    $('rt-net').textContent = num(t.net);
    $('rt-sub').textContent = '세전 ' + won(s.amount) + '에서 세금 ' + won(t.total) + '을 뺀 금액';
    $('rt-rows').innerHTML = [
      row('근무한 날', num(s.days) + '일', '만 ' + s.fullYears + '년 · 마지막 근무일까지 셈'),
      row('퇴직 전 3개월 임금', num(s.wages + s.extra), '월급 3개월 ' + won(s.wages) + (s.extra ? ' + 상여·연차수당의 3/12 ' + won(s.extra) : '')),
      row('1일 평균임금', num(s.avgDaily), '3개월의 실제 날수 ' + s.span + '일로 나눔'),
      row('퇴직금 (세전)', num(s.amount), '1일 평균임금 × 30일 × ' + num(s.days) + '일 ÷ 365일'),
      row('퇴직소득세', '−' + num(t.incomeTax), '근속연수 ' + s.taxYears + '년으로 계산'),
      row('지방소득세', '−' + num(t.localTax), '소득세의 10%')
    ].join('') + '<div class="lg-total"><span>세후 퇴직금</span><span class="num">' + num(t.net) + '</span></div>';
  }
  Array.prototype.forEach.call(document.querySelectorAll('#rt-form input'), function (el) { el.addEventListener('input', calc); el.addEventListener('change', calc); });
  $('rt-form').addEventListener('submit', function (e) { e.preventDefault(); });
  calc();
})();
