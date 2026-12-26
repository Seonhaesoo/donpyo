/* 중도상환수수료 계산기(/prepay-fee/) — 수수료, 0원 되는 날, 지금 갚기와 기다리기 비교 (engine/prepay.mjs) */
(function () {
  var D = window.Donpyo, box = document.getElementById('pf');
  if (!D || !D.prepayFee || !box) return;
  var $ = function (id) { return document.getElementById(id); };
  var num = D.num, won = D.won, how = 'cash', TAX = 0.154, rates = { cash: '2.5', refi: '3.8' };
  var kd = function (s) { return s.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, '$1년 $2월 $3일'); };
  var today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);   /* 한국 날짜 */
  $('pf-start').value = D.addMonths(today, -12); $('pf-date').value = today;

  function say(label, value, unit, sub) { $('pf-label').textContent = label; $('pf-result').textContent = value; $('pf-unit').textContent = unit; $('pf-sub').textContent = sub; }
  function calc() {
    var man = D.numIn($('pf-amount').value), rate = D.numIn($('pf-rate').value), free = D.numIn($('pf-free').value) || 0;
    var loan = D.numIn($('pf-loan').value), alt = D.numIn($('pf-alt').value);
    var start = $('pf-start').value, date = $('pf-date').value, hint = D.unitHint(Math.max(man || 0, free), 1000000, 5000);
    var ask = hint || (man == null || man <= 0 ? '갚을 돈을 넣어 주세요' : rate == null || rate < 0 || rate > 10 ? '수수료율은 0부터 10 사이로 넣어 주세요. 0.56%면 0.56' : !start || !date ? '날짜를 골라 주세요' : '');
    var o = ask ? null : { amount: Math.round(man * 10000), rate: rate / 100, start: start, date: date, years: +$('pf-years').value, free: Math.max(0, free) * 10000, loanRate: (loan || 0) / 100, altRate: (alt || 0) / 100 * (how === 'cash' ? 1 - TAX : 1) };
    var c = o && D.prepayCompare(o);
    if (!ask && !c) ask = '갚는 날이 대출받은 날보다 앞이에요';
    $('pf-verdict').hidden = $('pf-time').hidden = $('pf-cap').hidden = !!ask;
    if (ask) { say('중도상환수수료', '–', '', ask); return; }
    var when = date === today ? '지금' : kd(date) + '에';
    say(when + ' 갚으면 수수료', num(c.fee), '원',
      !c.left ? '받을 수 있는 기간이 ' + kd(c.end) + '에 끝났어요' : !c.fee ? (o.free >= o.amount ? '면제 한도 안이라 수수료가 없어요' : '수수료가 없어요')
      : (c.perDay >= 1 ? '하루에 ' + won(c.perDay) + '씩 줄어 ' : '') + kd(c.end) + '부터 0원');
    var bad = loan == null || alt == null || loan < 0 || alt < 0 || loan > 30 || alt > 30;
    $('pf-time').hidden = $('pf-cap').hidden = bad || !c.left;
    if (bad || !c.left) {
      $('pf-v').textContent = bad ? '금리 두 칸을 채워 주세요' : '지금 갚아도 수수료가 없어요';
      $('pf-vs').textContent = bad ? '0부터 30 사이로 넣으면 어느 쪽이 이득인지 나와요' : '기다릴 이유가 없어요';
      return;
    }
    var g = c.gain, what = how === 'cash' ? '갚는' : '갈아타는';
    $('pf-v').textContent = Math.abs(g) < 1000 ? '어느 쪽이든 비슷해요' : g > 0 ? (date === today ? '지금 ' : '그날 ') + what + ' 게 ' + won(g) + ' 이득' : kd(c.end) + '까지 기다리는 게 ' + won(-g) + ' 이득';
    $('pf-vs').textContent = c.keepCost <= 0 ? (how === 'cash' ? '예금 이자가 대출 이자보다 많거나 같아요' : '새 대출 금리가 더 낮지 않아요')
      : '기다리면 이자가 ' + won(c.keepCost) + ' 더 들어요. 수수료는 ' + won(c.fee) + '이에요';
    $('pf-time').innerHTML = '<div class="tbl"><table><thead><tr><th>갚는 날</th><th>수수료</th><th>더 드는 이자</th><th>합계</th></tr></thead><tbody>'
      + D.prepayTimeline(o).map(function (r) { return '<tr><td>' + r.date.slice(2).replace(/-/g, '.') + '</td><td>' + num(r.fee) + '</td><td>' + num(r.cost) + '</td><td>' + num(r.sum) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    $('pf-cap').textContent = how === 'cash' ? '더 드는 이자 = 대출 이자에서 그동안 받을 예금 이자(세금 15.4% 뺀 것)를 뺀 값' : '더 드는 이자 = 지금 대출 이자에서 새 대출 이자를 뺀 값';
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-set')) $('pf-amount').value = num(+b.getAttribute('data-set'));
    if (b.parentNode.id === 'pf-how') {
      var v = b.getAttribute('data-v');
      if (v !== how) { rates[how] = $('pf-alt').value; how = v; $('pf-alt').value = rates[how]; $('pf-alt-l').textContent = how === 'cash' ? '예금 금리 (세전)' : '새 대출 금리'; }
      Array.prototype.forEach.call(b.parentNode.children, function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    }
    calc();
  });
  box.addEventListener('input', calc); box.addEventListener('change', calc);
  $('pf-form').addEventListener('submit', function (e) { e.preventDefault(); });
  calc();
})();
