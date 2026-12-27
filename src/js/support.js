/* 받을 돈 찾기 — 누른 상황에 하나라도 맞는 것만 남기고, 많이 맞는 것을 위로 */
(function () {
  var who = document.getElementById('who'), box = document.getElementById('sups'), n = document.getElementById('who-n');
  if (!who || !box) return;
  var A = Array.prototype.slice.call(box.children);
  who.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var on = b.classList.toggle('on'); b.setAttribute('aria-pressed', on);
    var W = Array.prototype.map.call(who.querySelectorAll('.on'), function (x) { return x.getAttribute('data-w'); }), c = 0;
    A.map(function (a, i) { var t = a.getAttribute('data-w').split(' '); return { a: a, i: i, s: W.filter(function (w) { return t.indexOf(w) >= 0; }).length }; })
      .sort(function (x, y) { return y.s - x.s || x.i - y.i; })
      .forEach(function (x) { var show = !W.length || x.s > 0; x.a.hidden = !show; if (show) c++; box.appendChild(x.a); });
    n.textContent = '알아볼 만한 돈 ' + c + '가지';
  });
})();
