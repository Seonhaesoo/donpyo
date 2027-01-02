/* 허브 첫 화면 계산기 — /loan/ · /dsr/ · /bokbi/ · /minimum-wage/. 셈과 글은 engine/hubview.mjs(window.Donpyo). 넣은 값은 주소에도 저장소에도 남기지 않는다 */
(function () {
  var D = window.Donpyo, box = document.getElementById('hb'), f = document.getElementById('hb-form');
  if (!D || !D.loanView || !box || !f) return;
  var $ = function (id) { return document.getElementById(id); }, num = D.num;
  var man = function (id) { var v = D.numOf($(id)); return v == null ? 0 : Math.round(v * 10000); };
  var pick = function (name) { return f.querySelector('[name=' + name + ']:checked').value; };
  var set = function (id, html) { $(id).innerHTML = html; };
  function show(v, text, unit) {
    $('hb-label').textContent = v.ask ? '계산하려면' : v.label;
    $('hb-result').textContent = v.ask ? '–' : text; $('hb-unit').textContent = v.ask ? '' : unit;
    $('hb-sub').textContent = v.ask || v.sub;
    if ($('hb-more')) $('hb-more').hidden = !!(v.ask || v.over);
    return !v.ask && !v.over;
  }
  var CALC = {
    loan: function () {
      var mode = pick('hb-mode'), v = D.loanView({ amount: man('hb-amount'), rate: D.numOf($('hb-rate')), years: D.numOf($('hb-years')), grace: +$('hb-grace').value, mode: mode });
      $('hb-grace').disabled = mode === 'bullet';
      if (!show(v, num(v.value), '원')) return;
      $('hb-interest').textContent = num(v.interest); $('hb-total').textContent = num(v.total); $('hb-share').textContent = D.pct(v.share, 0);
      set('hb-svg', v.svg); set('hb-rows', v.rows); $('hb-tip').textContent = v.tip;
    },
    dsr: function () {
      var v = D.dsrView({ income: man('hb-income'), other: Math.max(0, man('hb-other')), rate: D.numOf($('hb-rate')), years: D.numOf($('hb-years')), stress: pick('hb-stress') });
      if (show(v, v.text, '')) { set('hb-rows', v.rows); set('hb-ways', v.ways); }
    },
    rank: function () { var v = D.rankView({ annual: Math.max(0, man('hb-annual')) }); if (show(v, v.text, '')) { set('hb-svg', v.svg); set('hb-ways', v.ways); } },
    age: function () { var v = D.ageView({ monthly: Math.max(0, man('hb-pay')), key: pick('hb-age') }); if (show(v, v.text, '')) { set('hb-svg', v.svg); set('hb-ways', v.ways); } },
    leave: function () { var v = D.leaveView({ monthly: Math.max(0, man('hb-pay')), days: D.numOf($('hb-days')) }); if (show(v, num(v.value), '원')) { set('hb-rows', v.rows); set('hb-ways', v.ways); } },
    jeonse: function () { var v = D.jeonseView({ deposit: Math.max(0, man('hb-deposit')), own: Math.max(0, man('hb-own')), rate: D.numOf($('hb-rate')), conv: D.numOf($('hb-conv')) || 0 }); if (show(v, num(v.value), '원')) { set('hb-rows', v.rows); set('hb-ways', v.ways); } },
    prop: function () { var v = D.propView({ price: Math.max(0, man('hb-price')), oneHome: pick('hb-one') === '1' }); if (show(v, num(v.value), '원')) { set('hb-rows', v.rows); set('hb-ways', v.ways); } },
    inc: function () { var v = D.incView({ revenue: Math.max(0, man('hb-rev')), exp: D.numOf($('hb-exp')), paid: $('hb-paid').checked }); if (show(v, num(v.value), '원')) { set('hb-rows', v.rows); set('hb-ways', v.ways); } },
    acq: function () {
      var v = D.acqView({ price: Math.max(0, man('hb-price')), homes: +pick('hb-homes'), regulated: $('hb-reg').checked, large: $('hb-large').checked, first: $('hb-young').checked ? 'plus' : $('hb-first').checked });
      if (show(v, num(v.value), '원')) { set('hb-rows', v.rows); set('hb-ways', v.ways); }
    },
    ot: function () {
      var h = function (i) { return $(i).value.trim() ? D.numOf($(i)) : 0; }, v = D.otView({ monthly: Math.max(0, man('hb-pay')), ext: h('hb-ext'), night: h('hb-night'), holiday: h('hb-hol') });
      if (show(v, num(v.value), '원')) { set('hb-rows', v.rows); set('hb-ways', v.ways); }
    },
    save: function () {
      var k = pick('hb-kind'), v = D.saveView({ kind: k, amount: Math.max(0, man('hb-amount')), months: +pick('hb-months'), rate: D.numOf($('hb-rate')) });
      $('hb-amount-t').textContent = k === 'dep' ? '한 번에 넣는 돈' : '한 달에 넣는 돈';
      if (show(v, num(v.value), '원')) { set('hb-rows', v.rows); set('hb-ways', v.ways); }
    },
    car: function () {
      var v = D.carView({ price: Math.max(0, man('hb-price')), down: Math.max(0, man('hb-down')), months: +pick('hb-months'), rate: D.numOf($('hb-rate')) });
      if (show(v, num(v.value), '원')) { set('hb-rows', v.rows); set('hb-ways', v.ways); }
    },
    goal: function () {
      var t = new Date(), v = D.goalView({ target: man('hb-target'), have: Math.max(0, man('hb-have')), monthly: man('hb-monthly'), rate: D.numOf($('hb-rate')), from: [t.getFullYear(), t.getMonth() + 1] });
      if (show(v, v.text, '')) { set('hb-rows', v.rows); set('hb-plus', v.more); set('hb-ways', v.ways); }
    },
    ltv: function () {
      var area = pick('hb-area'), v = D.ltvView({ price: Math.max(0, man('hb-price')), area: area, town: $('hb-town').value, first: pick('hb-first') === '1' });
      $('hb-town-l').hidden = area !== 'gg';
      if (show(v, v.text, '')) { set('hb-rows', v.rows); set('hb-ways', v.other); }
    },
    bokbi: function () {
      var deal = pick('hb-deal'), v = D.bokbiView({ deal: deal, type: pick('hb-type'), price: Math.max(0, man('hb-price')), monthly: deal === 'wolse' ? Math.max(0, man('hb-monthly')) : 0 });
      $('hb-monthly-l').hidden = deal !== 'wolse'; $('hb-price-t').textContent = deal === 'sale' ? '집값' : '보증금';
      if (show(v, num(v.value), '원')) set('hb-rows', v.rows);
    },
    minwage: function () {
      var y = pick('hb-year').split(':'), v = D.minWageView({ wage: +y[1], hours: +$('hb-hours').value, year: +y[0], nontax: D.NT });
      $('hb-result').textContent = num(v.monthly); set('hb-sub', '<b>' + v.sub + '</b><br>' + v.how);
    }
  };
  function calc() {
    CALC[box.getAttribute('data-calc')]();
    Array.prototype.forEach.call(f.querySelectorAll('[data-for]'), function (g) {
      var now = D.numOf($(g.getAttribute('data-for')));
      Array.prototype.forEach.call(g.children, function (b) { var on = +b.getAttribute('data-v') === now; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    });
  }
  f.addEventListener('input', calc); f.addEventListener('change', calc);
  f.addEventListener('submit', function (e) { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); });
  f.addEventListener('click', function (e) {
    var b = e.target.closest('[data-v]'); if (!b) return;
    var i = $(b.parentNode.getAttribute('data-for')); i.value = num(+b.getAttribute('data-v')); i.dispatchEvent(new Event('input', { bubbles: true }));
  });
  calc(); window.addEventListener('pageshow', function () { setTimeout(calc, 0); });
})();
