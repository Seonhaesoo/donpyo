/* 육아휴직 급여 · 출산·양육 지원금 — 입력값을 바꾸면 그 자리에서 다시 계산 (window.Donpyo 엔진) */
(function () {
  var D = window.Donpyo;
  if (!D || !D.parentalLeave) return;
  var num = D.num, won = D.won, manwon = D.manwon;
  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { return D.valOf($(id)); };
  var pct = function (r) { return Math.round(r * 100) + '%'; };
  var row = function (label, value, small) { return '<div class="lg-row"><div class="lbl"><span>' + label + '</span>' + (small ? '<small>' + small + '</small>' : '') + '</div><span class="num">' + value + '</span></div>'; };

  /* 1) 육아휴직 급여 */
  if ($('pl-form')) {
    var q = new URL(location.href).searchParams;
    if (q.get('w')) $('pl-wage').value = q.get('w');
    var calcLeave = function () {
      var wage = val('pl-wage') * 10000;
      var months = Math.max(1, Math.min(18, val('pl-months') || 12));
      var mode = $('pl-mode').value;
      var r = D.parentalLeave({ wage: wage, months: months, mode: mode });
      var bt = D.bothTotal(wage);
      $('pl-total').textContent = num(r.total);
      $('pl-sub').textContent = D.MODES[mode].label + ' ' + months + '개월 · 월평균 ' + won(r.average) + ' · 비과세';
      $('pl-first').textContent = num(r.rows[0].pay);
      $('pl-last').textContent = num(r.rows[r.rows.length - 1].pay);
      $('pl-both').textContent = num(bt.total);
      var G = []; r.rows.forEach(function (x) { var g = G[G.length - 1]; if (g && g.x.pay === x.pay && g.x.cap === x.cap && g.x.rate === x.rate) g.to = x.month; else G.push({ from: x.month, to: x.month, x: x }); });
      $('pl-rows').innerHTML = G.map(function (g) { var x = g.x;
        return row((g.from === g.to ? g.from : g.from + '~' + g.to) + '개월째', num(x.pay), '한 달에 · ' + (x.capped ? '가장 많이 받는 금액' : x.floored ? '가장 적게 받는 금액' : '통상임금의 ' + pct(x.rate)));
      }).join('') + '<div class="lg-total"><span>' + months + '개월 합계</span><span class="num">' + num(r.total) + '</span></div>';
      var tips = [];
      if (r.rows[0].capped) tips.push('월급이 ' + manwon(r.rows[0].cap) + '을 넘으면 얼마를 벌든 받는 돈은 같아요.');
      if (mode === 'normal' && months > 12) tips.push('1년을 넘겨 쓰려면 엄마와 아빠가 모두 석 달 이상 육아휴직을 써야 해요.');
      if (mode === 'both' && months > 6) tips.push('7개월째부터는 한 사람만 쓸 때와 같아요.');
      if (mode === 'both') tips.push('둘이 월급이 같다면 합쳐서 ' + won(bt.total) + '이에요. 월급이 다르면 한 사람씩 넣어 더하세요.');
      if (wage > 0 && wage < D.LEAVE_MIN) tips.push('통상임금이 하한 70만원보다 적어도 급여는 월 70만원입니다.');
      $('pl-tips').innerHTML = tips.map(function (t) { return '<div class="callout">' + t + '</div>'; }).join('');
    };
    Array.prototype.forEach.call(document.querySelectorAll('#pl-form input, #pl-form select'), function (el) { el.addEventListener('input', calcLeave); el.addEventListener('change', calcLeave); });
    $('pl-form').addEventListener('submit', function (e) { e.preventDefault(); calcLeave(); });
    calcLeave();
  }

  /* 2) 출산·양육 지원금 */
  if ($('bb-form')) {
    var d = new Date();
    var today = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    if (!$('bb-birth').value) $('bb-birth').value = today;
    var calcBaby = function () {
      var birth = $('bb-birth').value || today;
      var order = parseInt($('bb-order').value, 10) || 1;
      var r = D.babyBenefits(birth, order, today);
      var tl = D.benefitTimeline(birth);
      var m = r.ageMonths;
      $('bb-monthly').textContent = num(r.monthly);
      if (m < 0) $('bb-sub').textContent = '출산 예정 · 태어나면 첫 달부터 부모급여 100만원 + 아동수당 10만원';
      else if (m < 24) $('bb-sub').textContent = '생후 ' + m + '개월 · 부모급여 ' + won(r.parent) + ' + 아동수당 ' + won(r.child) + ' · 이번 달 기준';
      else if (m < 96) $('bb-sub').textContent = '생후 ' + m + '개월 (' + Math.floor(m / 12) + '세) · 아동수당 ' + won(r.child) + (r.home ? ' + 가정양육이면 양육수당 ' + won(r.home) : '') + ' · 부모급여는 끝났습니다';
      else $('bb-sub').textContent = '만 9세가 지나 아동수당이 끝났습니다 (2026년 기준)';
      $('bb-first').textContent = num(r.firstMeeting);
      $('bb-total24').textContent = num(r.total24);
      $('bb-remaining').textContent = num(r.remaining24);
      $('bb-timeline').innerHTML = tl.map(function (p) {
        var on = m >= p.from && m < p.to;
        return '<tr' + (on ? ' class="on"' : '') + '><td>' + p.label + '<br><small>' + p.items.join(' · ') + '</small></td><td>' + p.startText + ' ~ ' + p.endText + '</td><td>' + num(p.monthly) + '</td><td>' + num(p.sum) + '</td></tr>';
      }).join('');
    };
    Array.prototype.forEach.call(document.querySelectorAll('#bb-form input, #bb-form select'), function (el) { el.addEventListener('input', calcBaby); el.addEventListener('change', calcBaby); });
    $('bb-form').addEventListener('submit', function (e) { e.preventDefault(); calcBaby(); });
    calcBaby();
  }
})();
