/* 상속세 계산기 — 재산·배우자·자녀 수·빚·예금·돌아가신 날을 바꾸면 그 자리에서 다시 계산 (window.Donpyo.inheritTax = engine/inherit.mjs). 넣은 값은 저장하지도 보내지도 않는다 */
(function () {
  var D = window.Donpyo;
  if (!D || !D.inheritTax || !document.getElementById('ic-form')) return;
  var num = D.num, manwon = D.manwon;
  var $ = function (id) { return document.getElementById(id); };
  var man = function (id) { var v = parseFloat(String($(id).value || '0').replace(/[^0-9.]/g, '')); return isNaN(v) ? 0 : Math.min(Math.round(v * 10000), 1e14); };
  var a = new URL(location.href).searchParams.get('a');   /* 금액 페이지의 버튼이 붙이는 그 페이지 금액 */
  if (a) $('ic-amount').value = num(parseInt(a.replace(/[^0-9]/g, ''), 10) || 0);
  var today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);   /* 한국 날짜 */
  $('ic-date').max = today;

  function calc() {
    var estate = man('ic-amount'), debts = man('ic-debt'), fin = man('ic-fin');
    var spouse = $('ic-spouse').value === '1', kids = +$('ic-kids').value;
    var hint = D.unitHint(Math.max(estate, debts, fin) / 10000, 10000000, 50000);   /* 1,000억원 이상은 원 단위로 넣은 값으로 본다 */
    if (!hint && estate && fin > estate) hint = '예금·주식은 전체 재산에 들어 있는 금액만 넣어 주세요.';
    $('ic-shareline').hidden = !spouse;
    var due = D.filingDue($('ic-date').value, 6), late = !!due && due.due < today;
    $('ic-due').innerHTML = !due ? '날짜를 고르면 신고 기한이 나옵니다.' : late ? '신고 기한은 <b>' + due.text + '</b>이었습니다. 지났다면 3% 공제가 없고 가산세가 따로 붙습니다.' : '<b>' + due.text + '</b>까지 신고하고 냅니다.' + (due.moved ? ' 원래 기한이 쉬는 날이라 뒤로 밀린 날짜입니다.' : '') + ' 연휴와 겹치면 더 늦어질 수 있고, 외국에 살던 분이면 3개월이 더 있습니다.';
    $('ic-label').textContent = '납부할 상속세 — ' + (spouse ? '배우자와 ' : '') + '자녀 ' + kids + '명';
    if (hint || !estate) {
      ['ic-result', 'ic-credit', 'ic-net'].forEach(function (k) { $(k).textContent = '0'; });
      $('ic-sub').textContent = hint || '재산을 넣어 보세요';
      $('ic-rows').innerHTML = ''; return;
    }
    var o = { spouse: spouse, children: kids, debts: debts, financial: fin };
    if (spouse && $('ic-share').value === 'min') o.spouseActual = 0;
    var r = D.inheritTax(estate, o), credit = late ? 0 : r.credit, tax = r.calc - credit;
    $('ic-result').textContent = num(tax);
    $('ic-credit-l').textContent = late ? '기한이 지나 3% 공제 없음' : '기한 안에 신고하면 깎임';
    $('ic-credit').textContent = num(credit); $('ic-net').textContent = num(Math.max(0, r.taxable - tax));
    $('ic-sub').textContent = manwon(estate) + '의 ' + (tax / estate * 100).toFixed(1) + '%' + (tax ? (late ? ' · 가산세는 뺀 금액' : ' · 신고 공제 3%까지 뺀 금액') : r.base > 0 ? ' · 과세표준 50만원 미만이라 세금 없음' : ' · 공제 안이라 세금 없음');

    var minus = function (v) { return v ? '−' + num(v) : '0'; };
    var rows = [['상속재산', num(estate)]];
    if (debts) rows.push(['빚·장례비', minus(Math.min(debts, estate))]);
    rows.push(r.lumpType === 'lump' ? ['일괄공제', minus(r.lump), '누구나 5억원'] : ['기초공제 + 자녀공제', minus(r.lump), '2억원 + 자녀 1명당 5,000만원']);
    if (spouse) rows.push(['배우자상속공제', minus(r.spouseDed), o.spouseActual === 0 ? '최소 5억원' : '법정 비율 ' + (r.share * 100).toFixed(1) + '% · 최소 5억, 최대 30억']);
    if (r.fin) rows.push(['금융재산상속공제', minus(r.fin), '예금·주식의 20%, 최대 2억']);
    rows.push(['과세표준', num(r.base)], ['산출세액', num(r.calc), r.rate ? (r.rate * 100) + '% 구간' + (r.progressiveDeduct ? ' − 누진공제 ' + manwon(r.progressiveDeduct) : '') : '과세표준 없음'],
      ['신고세액공제 3%', minus(credit), late ? '기한이 지나 받지 못함' : '기한 안에 신고하면'], ['납부할 상속세', num(tax)]);
    $('ic-rows').innerHTML = rows.map(function (x) { return '<div class="lg-row"><div class="lbl"><span>' + x[0] + '</span>' + (x[2] ? '<small>' + x[2] + '</small>' : '') + '</div><span class="num">' + x[1] + '</span></div>'; }).join('');
  }
  var box = $('ic');
  box.addEventListener('input', calc); box.addEventListener('change', calc);
  box.addEventListener('click', function (e) { var b = e.target.closest('[data-set]'); if (b) { $('ic-amount').value = num(+b.getAttribute('data-set')); calc(); } });
  $('ic-form').addEventListener('submit', function (e) { e.preventDefault(); calc(); });
  calc();
})();
