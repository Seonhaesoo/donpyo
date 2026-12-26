/* 부가세 계산기(/vat/) — 공급가액이나 합계 한 칸만 넣으면 나머지 둘, 아래는 간이·일반과세자 한 해 세금 (engine/percent.mjs vatSplit · engine/vat.mjs)
 * 넣은 금액은 주소에도 저장소에도 남기지 않는다 */
(function () {
  var D = window.Donpyo, f = document.getElementById('vt-form'), g = document.getElementById('vy-form');
  if (!D || !D.vatYear || !f || !g) return;
  var $ = function (id) { return document.getElementById(id); }, num = D.num, won = D.won, now = null;
  /* 1,234,567 → 123만 4,567원. 0이 많은 금액을 잘못 넣지 않았는지 보게 */
  function read(n) {
    var j = Math.floor(n / 1e12), e = Math.floor(n % 1e12 / 1e8), m = Math.floor(n % 1e8 / 1e4), r = n % 1e4;
    return [j ? num(j) + '조' : '', e ? num(e) + '억' : '', m ? num(m) + '만' : '', r ? num(r) : ''].filter(Boolean).join(' ') + '원';
  }
  function split(from) {
    var inc = from === 'total', v = D.numOf($('vt-' + from)), other = $(inc ? 'vt-supply' : 'vt-total');
    var ask = v == null ? '금액을 넣어 주세요. 110만처럼 적어도 돼요' : v < 0 ? '0보다 큰 금액을 넣어 주세요' : v > D.VAT_MAX ? '1조원까지 계산할 수 있어요' : '';
    now = ask ? null : D.vatSplit(Math.round(v), inc);
    other.value = now ? num(now[inc ? 'supply' : 'total']) : '';
    $('vt-result').textContent = now ? num(now.vat) : '–'; $('vt-unit').textContent = now ? '원' : '';
    $('vt-result').classList.toggle('long', !!now && num(now.vat).length > 11);
    $('vt-sub').textContent = now ? '합계 ' + read(now.total) + ' = 공급가액 ' + read(now.supply) + ' + 부가세 ' + read(now.vat) : ask;
    Array.prototype.forEach.call($('vt').querySelectorAll('[data-c]'), function (b) { b.disabled = !now; });
  }
  f.addEventListener('input', function (e) { if (e.target.id === 'vt-supply' || e.target.id === 'vt-total') split(e.target.id.slice(3)); });
  f.addEventListener('submit', function (e) { e.preventDefault(); });
  $('vt').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-t')) { $('vt-total').value = num(+b.getAttribute('data-t')); $('vt-total').dispatchEvent(new Event('input', { bubbles: true })); }
    var c = b.getAttribute('data-c'); if (!c || !now) return;
    copy(b, c === 'all' ? '공급가액 ' + won(now.supply) + '\n부가세 ' + won(now.vat) + '\n합계 ' + won(now.total) : String(now[c]));
  });
  function copy(b, text) {
    var t = b.getAttribute('data-n') || b.textContent; b.setAttribute('data-n', t);
    var tell = function (s) { b.textContent = s; clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = t; }, 1500); };
    var old = function () {
      var a = document.createElement('textarea'), ok = false; a.value = text; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(a); a.select();
      try { ok = document.execCommand('copy'); } catch (err) { /* 아래에서 알린다 */ }
      a.remove(); tell(ok ? '복사됨' : '안 됐어요');
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { tell('복사됨'); }, old); else old();
  }

  function year() {
    var s = D.numOf($('vy-sales')), c = D.numOf($('vy-card')), b = D.numOf($('vy-buy')), type = $('vy-type').value;
    var ask = s == null || s <= 0 ? '한 해 매출을 넣어 주세요' : s > D.VAT_MAX || b > D.VAT_MAX ? '1조원까지 계산할 수 있어요' : c < 0 || b < 0 ? '0보다 큰 금액을 넣어 주세요' : c > s ? '카드 매출이 전체 매출보다 많아요' : '';
    $('vy-msg').textContent = ask; $('vy-out').hidden = !!ask;
    if (ask) return;
    var r = D.vatYear({ sales: Math.round(s), card: Math.round(c || 0), buy: Math.round(b || 0), type: type }), a = r.simple, n = r.general, t = D.vatText(r, type);
    $('vy-simple').textContent = won(a.tax);
    $('vy-general-l').textContent = n.tax < 0 ? '일반과세자 (돌려받음)' : '일반과세자';
    $('vy-general').textContent = won(Math.abs(n.tax));
    $('vy-v').textContent = t[0]; $('vy-s').textContent = t[1];
    $('vy-a').textContent = t[2]; $('vy-b').textContent = t[3];
  }
  g.addEventListener('input', year); g.addEventListener('change', year);
  g.addEventListener('submit', function (e) { e.preventDefault(); });
  split('total'); year();
})();
