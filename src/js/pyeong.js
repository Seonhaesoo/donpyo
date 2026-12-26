/* 평수 계산기(/pyeong/) — ㎡·평 어느 칸이든 넣으면 다른 칸과 그림이 따라 바뀐다. 전용률·평당 가격 (engine/pyeong.mjs) */
(function () {
  var D = window.Donpyo, f = document.getElementById('py-form');
  if (!D || !D.toPyeong || !f) return;
  var $ = function (id) { return document.getElementById(id); };
  var d = D.dec, MAX = 1e8, last = 'm2', vs = 59, m2 = 84;

  function draw() {
    var ok = m2 > 0;
    $('py').querySelector('.ev-pic').hidden = !ok;
    if (!ok) return;
    $('py-draw').innerHTML = D.sizeSvg(m2, vs);
    $('py-k1').textContent = d(m2) + '㎡'; $('py-k1p').textContent = d(D.toPyeong(m2)) + '평';
    $('py-k2').textContent = vs + '㎡'; $('py-k2p').textContent = d(D.toPyeong(vs)) + '평';
    var g = Math.round((m2 - vs) * 100) / 100;
    $('py-diff').textContent = g === 0 ? '두 넓이가 같아요' : vs + '㎡보다 ' + d(Math.abs(g)) + '㎡(' + d(D.toPyeong(Math.abs(g))) + '평) ' + (g > 0 ? '넓어요' : '좁아요');
    Array.prototype.forEach.call($('py-vs').children, function (b) { var on = +b.getAttribute('data-vs') === vs; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  }
  function calc() {
    var v = D.numIn($(last === 'm2' ? 'py-m2' : 'py-p').value), other = $(last === 'm2' ? 'py-p' : 'py-m2');
    if (v == null || v <= 0) {
      m2 = 0; other.value = '';
      $('py-label').textContent = '㎡나 평 가운데 하나만'; $('py-result').textContent = '–'; $('py-unit').textContent = '';
      $('py-sub').textContent = v == null ? '넣으면 바로 바꿔 드려요' : '0보다 큰 수를 넣어 주세요';
      draw(); return;
    }
    v = Math.min(v, MAX);
    m2 = last === 'm2' ? v : D.toM2(v);
    var out = last === 'm2' ? D.toPyeong(v) : m2;
    other.value = d(out);
    $('py-label').textContent = d(v) + (last === 'm2' ? '㎡는' : '평은');
    $('py-result').textContent = d(out);
    $('py-unit').textContent = last === 'm2' ? '평' : '㎡';
    var home = m2 >= 20 && m2 <= 300;
    $('py-sub').textContent = !home ? '1평 = 약 3.3058㎡'
      : last === 'm2' ? '아파트 전용면적이면 흔히 ' + D.aptSize(m2).type + '평형이라고 불러요'
      : d(v) + '평형 아파트라면 전용면적은 ' + Math.round(m2 * D.EX_RATE) + '㎡쯤이에요';
    draw();
  }
  $('py-m2').addEventListener('input', function () { last = 'm2'; calc(); });
  $('py-p').addEventListener('input', function () { last = 'p'; calc(); });
  f.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    last = b.hasAttribute('data-m2') ? 'm2' : 'p';
    $(last === 'm2' ? 'py-m2' : 'py-p').value = b.getAttribute('data-' + last);
    calc();
  });
  $('py-vs').addEventListener('click', function (e) { var b = e.target.closest('[data-vs]'); if (b) { vs = +b.getAttribute('data-vs'); draw(); } });
  f.addEventListener('submit', function (e) { e.preventDefault(); });

  /* 전용률·평당 가격 */
  function ratio() {
    var ex = D.numIn($('px-ex').value), sup = D.numIn($('px-sup').value), man = Math.max(0, D.numIn($('px-price').value) || 0);
    var hint = D.unitHint(man, 5000000, 80000), r = D.exclusive(ex, sup, hint ? 0 : man * 10000);
    $('px-rate').textContent = r ? d(r.rate * 100) + '%' : '–';
    $('px-py').textContent = r ? d(r.supplyPy) + '평' : '–';
    $('px-per').textContent = r && r.perSupply ? D.manwon(r.perSupply) : '–';
    $('px-perx').textContent = r && r.perEx ? D.manwon(r.perEx) : '–';
    $('px-msg').textContent = hint || (r || ex == null || sup == null ? '' : ex > 0 && sup > 0 ? '공급면적은 전용면적보다 커야 해요. 두 칸이 바뀌지 않았는지 봐 주세요.' : '0보다 큰 수를 넣어 주세요.');
  }
  $('px-form').addEventListener('input', ratio);
  $('px-form').addEventListener('submit', function (e) { e.preventDefault(); });
  calc(); ratio();
})();
