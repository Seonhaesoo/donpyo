/* 연차휴가·연차수당 계산기 — 입사일·월 통상임금·미사용 일수를 바꾸면 그 자리에서 입사일 기준과 회계연도 기준 연차를 다시 계산 (window.Donpyo 엔진) */
(function () {
  var D = window.Donpyo;
  if (!D || !D.annualPay) return;
  var num = D.num, won = D.won, manwon = D.manwon;
  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { return D.valOf($(id)); };
  var row = function (label, value, small) { return '<div class="lg-row"><div class="lbl"><span>' + label + '</span>' + (small ? '<small>' + small + '</small>' : '') + '</div><span class="num">' + value + '</span></div>'; };
  var G = window.DONPYO_GRID || {};
  /* 홈이 아닌 페이지에는 DONPYO_GRID 가 없으므로 격자를 여기에도 둔다 (tools/build.mjs 의 ANNUAL_YEARS·ANNUAL_PAYS 와 같은 값) */
  var YEARS = G.annualY || (function () { var o = []; for (var i = 1; i <= 25; i++) o.push(i); return o; })();
  var PAYS = G.annualP || (function () { var o = []; for (var i = 200; i <= 600; i += 25) o.push(i); return o; })();
  var nearest = function (arr, v) { if (!arr || !arr.length) return v; return arr.reduce(function (a, b) { return Math.abs(b - v) < Math.abs(a - v) ? b : a; }); };
  var today = function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  var q = new URL(location.href).searchParams;
  if (q.get('w')) $('an-wage').value = q.get('w');
  if (q.get('d')) $('an-unused').value = q.get('d');

  function calc() {
    var hire = $('an-hire').value, wage = val('an-wage') * 10000, unused = val('an-unused');
    var now = today();
    var h = D.annualByHire(hire, now);
    var pay = D.annualPay(wage, unused);
    var fiscalYear = new Date().getFullYear();
    var f = D.annualByFiscal(hire, fiscalYear);
    var ok = !!h.hire;

    $('an-total').textContent = num(pay.total);
    $('an-days').textContent = ok ? h.days + '일' : '—';
    /* 입사한 해에는 두 기준이 같다(개근한 달마다 1일). 다음 해 1월 1일에 비례연차가 생긴다. */
    $('an-fiscal').textContent = !ok || f.kind === 'none' ? '—' : f.kind === 'prorated' ? f.days.toFixed(1) + '일' : f.kind === 'monthly' ? h.days + '일' : f.days + '일';
    $('an-daily').textContent = num(pay.daily);
    $('an-sub').textContent = ok
      ? '입사일 기준 근속 ' + (h.years >= 1 ? h.years + '년 ' + (h.months % 12) + '개월' : h.months + '개월') + ' · 올해 연차 ' + h.days + '일 · 1일 통상임금 ' + won(pay.daily) + ' × 미사용 ' + unused + '일'
      : '입사일을 넣으면 올해 연차 일수까지 계산합니다 · 1일 통상임금 ' + won(pay.daily) + ' × 미사용 ' + unused + '일';

    var rows = [
      row('월 통상임금', num(wage), '기본급 + 고정수당'),
      row('÷ 월 소정근로 209시간', num(pay.hourly), '통상시급'),
      row('× 1일 소정근로 8시간', num(pay.daily), '1일 통상임금'),
    ];
    if (ok) {
      rows.push(row('근속 (입사일 기준)', h.years >= 1 ? h.years + '년 ' + (h.months % 12) + '개월' : h.months + '개월', h.hire + ' 입사 · ' + now + ' 기준'));
      rows.push(row(h.under ? '연차 (1개월 개근 1일, 최대 11일)' : '연차 (15일 + 3년째부터 2년마다 1일)', h.days + '일', h.under ? '근로기준법 제60조 제2항' : '근로기준법 제60조 제1항·제4항'));
      if (f.kind === 'prorated') rows.push(row('회계연도 기준 ' + f.year + '년 1월 1일 비례연차', f.days.toFixed(1) + '일', f.note + ' · 회사 규정에 따라 반올림/절상'));
      else if (f.kind === 'full') rows.push(row('회계연도 기준 ' + f.year + '년 1월 1일', f.days + '일', f.note));
      else if (f.kind === 'monthly') rows.push(row('회계연도 기준 ' + f.year + '년', h.days + '일', '입사한 해에는 두 기준이 같습니다 (개근한 달마다 1일, 최대 11일) · 다음 해 1월 1일에 비례연차'));
    }
    rows.push(row('미사용 연차', unused + '일', unused > (ok ? h.days : 25) ? '올해 발생 일수보다 많습니다. 이월분까지 넣었다면 그대로 두세요' : ''));
    $('an-rows').innerHTML = rows.join('') + '<div class="lg-total"><span>연차수당</span><span class="num">' + num(pay.total) + '</span></div>';

    var tips = [];
    if (ok && h.under) tips.push('첫해에는 한 달을 빠짐없이 다닐 때마다 하루씩, 11일까지 생겨요. 1년을 넘기면 15일이 따로 생깁니다.');
    if (ok && !h.under && h.days < D.ANNUAL_MAX) tips.push(h.years + '년을 채워 ' + h.days + '일이에요. 3년째부터 2년마다 하루씩 늘어 25일까지 갑니다.');
    if (ok && h.days === D.ANNUAL_MAX) tips.push('가장 많은 25일이에요. 더 오래 다녀도 늘지 않습니다.');
    if (ok && f.kind === 'prorated') tips.push('1월 1일에 맞춰 연차를 주는 회사라면 ' + f.year + '년 1월 1일에 ' + f.days.toFixed(1) + '일이 생겨요. 그만둘 때 입사일로 센 것보다 적으면 모자란 만큼 돈으로 받습니다.');
    if (unused > 0) tips.push('회사가 정해진 절차대로 연차를 쓰라고 두 번 알렸다면 수당을 안 줄 수 있어요. 못 받은 수당은 3년 안에 청구하면 됩니다.');
    if (!ok) tips.push('입사일을 넣으면 오늘 기준 근속연수로 올해 연차 일수를 계산합니다.');
    $('an-tips').innerHTML = tips.map(function (t) { return '<div class="callout">' + t + '</div>'; }).join('');

    var link = $('an-link');
    if (ok && !h.under) { var ny = nearest(YEARS, h.years); link.href = '/annual/' + ny + '/'; link.textContent = '근속 ' + ny + '년 연차 ' + D.annualDays(ny) + '일 표로 →'; }
    else { var np = nearest(PAYS, Math.round(wage / 10000)); link.href = '/annual/pay/' + np + '/'; link.textContent = '월 통상임금 ' + manwon(np * 10000) + ' 연차수당 표로 →'; }
  }
  Array.prototype.forEach.call(document.querySelectorAll('#an-form input'), function (el) { el.addEventListener('input', calc); el.addEventListener('change', calc); });
  $('an-form').addEventListener('submit', function (e) { e.preventDefault(); calc(); });
  calc();
})();
