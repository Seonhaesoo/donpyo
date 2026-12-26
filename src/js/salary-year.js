/* 연봉 허브(/salary/) — 찾기 칸에 적은 연봉으로 올해와 다음 해 월 실수령을 나란히 계산 (window.Donpyo 엔진). 넣은 값은 저장하지 않고 주소에도 넣지 않는다 */
(function () {
  var D = window.Donpyo, f = document.getElementById('sy-form'), box = document.getElementById('sy-out');
  if (!D || !D.netPay || !f || !box) return;
  var $ = function (id) { return document.getElementById(id); };
  var num = D.num, Y1 = +f.getAttribute('data-y1'), Y2 = +f.getAttribute('data-y2'), a = f.querySelector('input'), go = f.querySelector('button[type="submit"]'), msg = $('sy-hint');
  var sgn = function (v) { return v === 0 ? '0' : (v > 0 ? '+' : '−') + num(Math.abs(v)); };
  var ITEMS = [['국민연금', 'pension'], ['건강보험', 'health'], ['장기요양', 'care'], ['고용보험', 'employment'], ['소득세·지방소득세', 'taxTotal']];
  function calc() {
    var man = parseInt((a.value || a.placeholder || '').replace(/[^0-9]/g, ''), 10) || 0;
    var hint = D.unitHint(man, 1000000, 4200), typed = parseInt(a.value.replace(/[^0-9]/g, ''), 10);
    msg.textContent = hint; msg.hidden = !hint;
    go.disabled = !!hint;
    Array.prototype.forEach.call(f.querySelectorAll('[data-add]'), function (b) { b.disabled = !!hint; });
    go.textContent = typed && !hint && f.quickTarget ? '연봉 ' + D.manwon(f.quickTarget(typed) * 10000) + ' 자세히 보기' : '자세히 보기';   /* 표에 있는 가장 가까운 금액으로 가므로 그 금액을 적는다 */
    box.hidden = man < 100 || !!hint;   /* 치는 중이거나 원 단위로 넣은 값 */
    if (box.hidden) return;
    var kids = +$('sy-kids').value, dep = +$('sy-dep').value;
    var o = { monthly: Math.round(man * 10000 / ($('sy-sev').checked ? 13 : 12)), dependents: dep, children: kids, nontax: $('sy-meal').checked ? D.NT : 0 };
    var p = D.netPay(Object.assign({ year: Y1 }, o)), q = D.netPay(Object.assign({ year: Y2 }, o));
    $('sy-now').textContent = num(p.net); $('sy-next').textContent = num(q.net); $('sy-diff').textContent = sgn(q.net - p.net);
    $('sy-gross').textContent = '연봉 ' + D.manwon(man * 10000) + ' · 세전 월급 ' + num(p.gross) + '원';
    var up = [], same = [];
    ITEMS.forEach(function (it) { var d = q[it[1]] - p[it[1]]; if (d) up.push(it[0] + ' ' + sgn(d) + '원'); else same.push(it[0]); });
    $('sy-why').textContent = (up.length ? '매달 떼는 돈이 바뀌는 항목: ' + up.join(', ') + '. ' : '') + (same.length ? '그대로인 항목: ' + same.join(', ') + '.' : '');
  }
  $('sy-kids').addEventListener('change', function () { var need = +this.value + 1; if (+$('sy-dep').value < need) $('sy-dep').value = String(need); });
  $('sy-dep').addEventListener('change', function () { var most = +this.value - 1; if (+$('sy-kids').value > most) $('sy-kids').value = String(most); });
  f.addEventListener('input', calc); f.addEventListener('change', calc);
  Array.prototype.forEach.call(f.querySelectorAll('[data-add]'), function (b) { b.addEventListener('click', function () { setTimeout(calc, 0); }); });
  calc();
})();
