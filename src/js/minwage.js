/* 최저임금에 맞는지 보기 (/minimum-wage/) — 셈은 engine/hubview.mjs 의 minWageCheck. 넣은 값은 어디에도 남기지 않는다 */
(function () {
  var D = window.Donpyo, box = document.getElementById('mc'), f = document.getElementById('mc-form');
  if (!D || !D.minWageCheck || !box || !f) return;
  var $ = function (id) { return document.getElementById(id); }, man = function (id) { var v = D.numOf($(id)); return v > 0 ? Math.round(v * 10000) : 0; };
  function calc() {
    var v = D.minWageCheck({ base: man('mc-base'), extra: man('mc-extra'), meal: man('mc-meal'), hours: +$('mc-hours').value, wage: +box.getAttribute('data-wage') });
    $('mc-v').textContent = v.ask || v.title; $('mc-s').textContent = v.ask ? '' : v.text;
  }
  f.addEventListener('input', calc); f.addEventListener('change', calc);
  f.addEventListener('submit', function (e) { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); });
  calc(); window.addEventListener('pageshow', function () { setTimeout(calc, 0); });
})();
