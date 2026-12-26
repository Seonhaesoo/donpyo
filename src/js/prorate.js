/* 중도 입사·퇴사 월급(/prorate/) — 월급과 날짜를 넣으면 네 가지 셈과 손에 쥐는 돈 (engine/prorate.mjs). 넣은 값은 주소에도 저장소에도 남기지 않는다 */
(function () {
  var D = window.Donpyo, f = document.getElementById('pr-form');
  if (!D || !D.prorate || !f) return;
  var $ = function (id) { return document.getElementById(id); }, num = D.num;
  function calc() {
    var kind = $('pr-out').checked ? 'out' : 'in', man = D.numOf($('pr-pay')), date = $('pr-date').value;
    $('pr-date-l').textContent = kind === 'in' ? '첫 출근일' : '마지막 근무일';
    Array.prototype.forEach.call($('pr-m').children, function (b) { var on = +b.getAttribute('data-m') === man; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    var pay = Math.round((man || 0) * 10000), r = D.prorate({ pay: pay, date: date, kind: kind });
    var ask = man == null || pay <= 0 ? '월급을 넣어 주세요' : D.unitHint(man, 100000, 300) || (r ? '' : '날짜를 골라 주세요');
    $('pr-more').hidden = !!ask; $('pr-unit').textContent = ask ? '' : '원';
    if (ask) { $('pr-label').textContent = '그달 월급'; $('pr-result').textContent = '–'; $('pr-sub').textContent = ask; return; }
    var t = D.prorateText(r, pay);
    $('pr-label').textContent = t.label; $('pr-result').textContent = num(r.calendar); $('pr-sub').textContent = t.sub;
    t.rows.forEach(function (x, i) { $('pr-r' + i).textContent = x[1]; $('pr-v' + i).textContent = num(x[2]); });
    var n = D.prorateNet({ pay: pay, part: r.calendar, kind: kind, y: r.y, d: r.d }), u = D.netText(n);
    $('pr-net-l').textContent = u.label; $('pr-net').textContent = num(n.net); $('pr-off').textContent = num(n.off); $('pr-why').textContent = u.why;
    $('pr-lines').innerHTML = u.lines.map(function (x) { return '<div class="lg-row"><div class="lbl"><span>' + x[0] + '</span></div><span class="num">' + x[1] + '</span></div>'; }).join('');
  }
  f.addEventListener('input', calc); f.addEventListener('change', calc);
  f.addEventListener('submit', function (e) { e.preventDefault(); });
  $('pr-m').addEventListener('click', function (e) { var b = e.target.closest('[data-m]'); if (b) { $('pr-pay').value = b.getAttribute('data-m'); calc(); } });
  calc();
})();
