/* 공무원 봉급표(/gov-pay/) — 직종·급수·호봉을 고르면 실수령과 다음 해 예상 (engine/govpay.mjs) */
(function () {
  var D = window.Donpyo, box = document.getElementById('gp');
  if (!D || !D.govPay || !box) return;
  var $ = function (id) { return document.getElementById(id); }, num = D.num, won = D.won, G = D.GOV;
  var job = 'general', grade = 'g9', LIMS = [25, 20, 15, 10, 9, 8, 7, 6, 5, 2, 0];
  function press(root, attr, v) { Array.prototype.forEach.call(root.children, function (b) { var on = b.getAttribute(attr) === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
  function guessYears() { var y = D.govYears(grade, +$('gp-step').value); $('gp-years').value = LIMS.filter(function (l) { return y >= l; })[0]; }
  function setGrade(g, step) {
    grade = g; press($('gp-grades'), 'data-g', g);
    var n = D.govSteps(g), s = Math.min(n, step || +$('gp-step').value || 1), h = '';
    for (var i = 1; i <= n; i++) h += '<option value="' + i + '">' + i + '호봉</option>';
    $('gp-step').innerHTML = h; $('gp-step').value = s; guessYears();
  }
  function setJob(j) {
    job = j; press($('gp-jobs'), 'data-job', j);
    var gs = G.jobs[j].grades, t = j === 'teacher';
    $('gp-grades').innerHTML = gs.map(function (g) { return '<button type="button" data-g="' + g + '">' + G.rows[g][0] + '</button>'; }).join('');
    $('gp-grades').hidden = gs.length < 2;
    Array.prototype.forEach.call(box.querySelectorAll('.gp-t'), function (e) { e.hidden = !t; });
    $('gp-more-n').textContent = t ? '배우자·자녀·담임' : '배우자·자녀';
    setGrade(gs[0], G.jobs[j].start || 1);
  }
  function row(id, v, always) { $('gp-' + id).textContent = num(v); $('gp-r-' + id).hidden = !always && !v; }
  function calc() {
    var o = { grade: grade, step: +$('gp-step').value, years: +$('gp-years').value, spouse: $('gp-spouse').checked, kids: +$('gp-kids').value, homeroom: $('gp-home').checked, head: $('gp-head').checked };
    var r = D.govPay(o);
    $('gp-label').textContent = r.name + ' ' + r.step + '호봉, 한 달 실수령';
    $('gp-result').textContent = num(r.net);
    $('gp-sub').textContent = '세전 ' + won(r.gross) + '에서 ' + won(r.deductions) + '을 떼요';
    ['base', 'extra', 'meal', 'pension', 'health', 'care', 'tax', 'local'].forEach(function (k) { row(k, r[k], true); });
    ['assist', 'teach', 'family'].forEach(function (k) { row(k, r[k]); });
    $('gp-gross').textContent = num(r.gross); $('gp-ded').textContent = num(r.deductions);
    $('gp-pl').textContent = (job === 'army' ? '군인연금 ' : '공무원연금 ') + Math.round(r.pensionRate * 100) + '%';
    $('gp-hol').textContent = num(r.holiday); $('gp-bon').textContent = num(r.bonus); $('gp-year').textContent = num(r.annual);
    if (G.next && $('gp-next')) {
      o.next = true; var x = D.govPay(o);
      $('gp-n-net').textContent = '실수령 ' + won(x.net) + '쯤';
      $('gp-n-sub').textContent = '봉급 ' + won(x.base) + '으로 본 값. 한 달 ' + won(x.net - r.net) + ' 늘어요';
    }
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-job')) setJob(b.getAttribute('data-job'));
    if (b.hasAttribute('data-g')) setGrade(b.getAttribute('data-g'), 1);
    calc();
  });
  box.addEventListener('change', function (e) { if (e.target.id === 'gp-step') guessYears(); calc(); });
  $('gp-form').addEventListener('submit', function (e) { e.preventDefault(); });
  /* 주소의 #police·#teacher·#army·#safety 는 홈 검색에서 직종을 고른 채 열 때만 쓴다 */
  function fromHash() { var h = location.hash.slice(1); if (Object.prototype.hasOwnProperty.call(G.jobs, h)) setJob(h); }
  window.addEventListener('hashchange', function () { fromHash(); calc(); });
  $('gp-step').value = 1; $('gp-years').value = 0; fromHash(); calc();
})();
