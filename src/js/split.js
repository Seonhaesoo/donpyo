/* 더치페이 계산기(/split/) — 사람·쓴 돈·함께한 사람을 고르면 누가 누구에게 얼마 보낼지 (engine/split.mjs settle)
 * 이름과 금액은 화면에만 있다. 주소·측정·저장소에 쓰지 않고, 입력 칸에 name 도 붙이지 않는다 */
(function () {
  var D = window.Donpyo, box = document.getElementById('sp');
  if (!D || !D.settle || !box) return;
  var $ = function (id) { return document.getElementById(id); };
  var num = D.num, won = D.won, MAX = D.SPLIT_MAX, CAP = 1e8, ITEMS = 20;
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var dflt = function (i) { return i ? '친구 ' + i : '나'; };
  var names, items, open = 0, unit = 100, peekOk = false;
  var all = function () { return names.map(function (_, i) { return i; }); };
  var nm = function (i) { return i < 0 ? '낸 사람 미정' : names[i].trim() || dflt(i); };   /* payer −1: 낸 사람을 빼서 다시 골라야 하는 항목 */
  var blank = function () { return { name: '', amount: 0, payer: 0, share: all() }; };
  var title = function (it, k) { return it.name.trim() || '쓴 돈' + (items.length > 1 ? ' ' + (k + 1) : ''); };
  function start(n) { names = []; for (var i = 0; i < n; i++) names.push(''); items = [blank()]; open = 0; }

  function drawNames() {
    $('sp-count').textContent = names.length + '명';
    $('sp-minus').disabled = names.length <= 2; $('sp-plus').disabled = names.length >= MAX;
    $('sp-names').innerHTML = names.map(function (n, i) { return '<input type="text" data-who="' + i + '" maxlength="8" autocomplete="off" aria-label="' + (i + 1) + '번째 사람 이름" placeholder="' + dflt(i) + '" value="' + esc(n) + '">'; }).join('');
  }
  function drawItems() {
    $('sp-items').innerHTML = items.map(function (it, k) {
      if (k !== open) return '<button type="button" class="sp-row" data-open="' + k + '"><b>' + esc(title(it, k)) + '</b><span>' + (it.payer < 0 ? '낸 사람을 골라 주세요' : esc(nm(it.payer)) + ' 냄') + ' · ' + it.share.length + '명</span><span class="num">' + num(it.amount) + '원</span></button>';
      return '<div class="sp-item" data-item="' + k + '"><div class="sp-top"><label class="ye-f ev-f"><span>얼마 썼어요?</span><span class="ev-in"><input type="text" inputmode="numeric" autocomplete="off" data-comma data-k="amount" placeholder="120,000" value="' + (it.amount ? num(it.amount) : '') + '"><i>원</i></span></label>'
        + '<label class="ye-f"><span>누가 냈어요?</span><select data-k="payer"' + (it.payer < 0 ? ' class="sp-need"' : '') + '>' + (it.payer < 0 ? '<option value="-1" selected disabled>골라 주세요</option>' : '') + names.map(function (_, i) { return '<option value="' + i + '"' + (i === it.payer ? ' selected' : '') + '>' + esc(nm(i)) + '</option>'; }).join('') + '</select></label></div>'
        + '<div class="sp-who" role="group" aria-label="함께한 사람"><small>함께한 사람 <em>빠진 사람은 눌러서 끄기</em></small><div>' + names.map(function (_, i) { var on = it.share.indexOf(i) >= 0; return '<button type="button" data-share="' + i + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + esc(nm(i)) + '</button>'; }).join('') + '</div></div>'
        + (items.length > 1 ? '<div class="sp-foot"><input type="text" data-k="name" maxlength="12" autocomplete="off" aria-label="무엇에 쓴 돈인지" placeholder="1차 고기 (이름, 선택)" value="' + esc(it.name) + '"><button type="button" data-del="' + k + '">지우기</button></div>' : '') + '</div>';
    }).join('');
    $('sp-add').disabled = items.length >= ITEMS;
  }

  function calc() {
    var r = D.settle({ people: names.length, items: items, unit: unit }), none = items.some(function (it) { return it.amount > 0 && !it.share.length; }), lost = items.filter(function (it) { return it.amount > 0 && it.payer < 0; });
    if (lost.length) r = D.settle({ people: names.length, items: [], unit: unit });   /* 낸 사람을 모르면 정산하지 않고 묻는다 */
    $('sp-more').hidden = !r.total;
    /* 같은 사람에게 같은 금액을 보내는 사람들은 한 줄로 묶는다 */
    var rows = [];
    r.transfers.forEach(function (t) { var g = rows.filter(function (x) { return x.to === t.to && x.amount === t.amount; })[0]; if (g) g.from.push(t.from); else rows.push({ from: [t.from], to: t.to, amount: t.amount }); });
    $('sp-label').textContent = r.total ? (r.transfers.length ? '이렇게 보내면 끝 · ' + r.transfers.length + '번' : '정산 끝') : '누가 누구에게';
    $('sp-out').innerHTML = !r.total ? '<p class="sp-ask">' + (lost.length ? (items.length > 1 ? esc(title(lost[0], items.indexOf(lost[0]))) + ' ' : '') + num(lost[0].amount) + '원을 누가 냈는지 골라 주세요' : none ? '함께한 사람을 골라 주세요' : '금액을 넣으면 바로 나와요') + '</p>'
      : r.transfers.length ? '<ul>' + rows.map(function (t) { return '<li><span>' + esc(t.from.map(nm).join(' · ')) + ' <i>→</i> ' + esc(nm(t.to)) + '</span><b class="num">' + (t.from.length > 1 ? '<small>각 </small>' : '') + num(t.amount) + '<small>원</small></b></li>'; }).join('') + '</ul>'
      : '<p class="sp-ask">서로 보낼 돈이 없어요</p>';
    var t0 = rows[0];
    $('sp-sub').textContent = r.total ? '모두 ' + won(r.total) + (none ? ' · 함께한 사람이 없는 항목은 뺐어요' : '') : '';
    peekOk = !!t0;
    $('sp-peek').textContent = t0 ? nm(t0.from[0]) + (t0.from.length > 1 ? ' 등 ' + t0.from.length + '명' : '') + ' → ' + nm(t0.to) + (t0.from.length > 1 ? ' 각 ' : ' ') + won(t0.amount) + (rows.length > 1 ? ' 외 ' + (r.transfers.length - t0.from.length) + '건' : '') : '';
    peek();
    if (!r.total) return;
    $('sp-each').innerHTML = names.map(function (_, i) { return '<div class="lg-row"><div class="lbl"><span>' + esc(nm(i)) + '</span><small>' + (r.paid[i] ? won(r.paid[i]) + ' 냄' : '낸 돈 없음') + '</small></div><span class="num">' + num(r.owed[i]) + '</span></div>'; }).join('') + '<div class="lg-total"><span>쓴 돈</span><span class="num">' + num(r.total) + '</span></div>';
    $('sp-text').value = '정산할게요! 모두 ' + won(r.total) + '\n\n'
      + (r.transfers.length ? r.transfers.map(function (t) { return nm(t.from) + ' → ' + nm(t.to) + ' ' + won(t.amount); }).join('\n') : '서로 보낼 돈이 없어요') + '\n\n'
      + items.map(function (it, k) {
        if (!(it.amount > 0) || !it.share.length) return '';
        var out = all().filter(function (i) { return it.share.indexOf(i) < 0; });
        return '· ' + title(it, k) + ' ' + won(it.amount) + ' (' + nm(it.payer) + ' 냄, ' + (!out.length ? names.length + '명' : out.length <= 3 ? it.share.length + '명 · ' + out.map(nm).join('·') + ' 빼고' : it.share.map(nm).join('·')) + ')';
      }).filter(Boolean).join('\n') + (unit > 1 ? '\n(' + num(unit) + '원 단위로 맞췄어요)' : '');
  }
  function redraw() { drawNames(); drawItems(); calc(); }

  /* 결과 상자가 화면 아래(휴대폰 자판 뒤 포함)에 가려 있으면 맨 위에 한 줄로 띄운다 — 자리를 밀지 않게 고정 */
  function peek() {
    var v = window.visualViewport, bottom = v ? v.offsetTop + v.height : window.innerHeight;
    $('sp-peek').hidden = !peekOk || $('sp-hero').getBoundingClientRect().top + 90 < bottom;
  }
  window.addEventListener('scroll', peek, { passive: true }); window.addEventListener('resize', peek);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', peek);

  $('sp-names').addEventListener('input', function (e) { names[+e.target.getAttribute('data-who')] = e.target.value; drawItems(); calc(); });
  $('sp-items').addEventListener('input', function (e) {
    var k = e.target.getAttribute('data-k'), it = items[open]; if (!k || !it) return;
    if (k === 'amount') { var v = Math.max(0, Math.round(D.numOf(e.target) || 0)); it.amount = Math.min(CAP, v); if (v > CAP) e.target.value = num(CAP); }
    else if (k === 'payer') { it.payer = +e.target.value; if (e.target.classList.contains('sp-need')) { drawItems(); $('sp-items').querySelector('[data-k="payer"]').focus(); } }
    else it.name = e.target.value;
    calc();
  });
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'), i; if (!b) return;
    if (b.id === 'sp-plus' && names.length < MAX) {
      i = names.length; items.forEach(function (it) { if (it.share.length === i) it.share.push(i); });
      names.push(''); redraw();
    } else if (b.id === 'sp-minus' && names.length > 2) {
      names.pop(); i = names.length;
      items.forEach(function (it) { it.share = it.share.filter(function (x) { return x < i; }); if (it.payer >= i) it.payer = it.amount > 0 ? -1 : 0; });
      var ask = items.findIndex(function (it) { return it.payer < 0; }); if (ask >= 0) open = ask; redraw();
    } else if (b.id === 'sp-add' && items.length < ITEMS) {
      items.push(blank()); open = items.length - 1; drawItems(); calc(); $('sp-items').querySelector('[data-k="amount"]').focus();
    } else if (b.hasAttribute('data-open')) { open = +b.getAttribute('data-open'); drawItems(); }
    else if (b.hasAttribute('data-del')) { items.splice(+b.getAttribute('data-del'), 1); open = Math.max(0, Math.min(open, items.length - 1)); drawItems(); calc(); }
    else if (b.hasAttribute('data-share')) {
      i = +b.getAttribute('data-share'); var it = items[open], at = it.share.indexOf(i);
      if (at >= 0) it.share.splice(at, 1); else { it.share.push(i); it.share.sort(function (x, y) { return x - y; }); }
      b.classList.toggle('on', at < 0); b.setAttribute('aria-pressed', at < 0); calc();
    } else if (b.parentNode.id === 'sp-round') {
      unit = +b.getAttribute('data-v');
      Array.prototype.forEach.call(b.parentNode.children, function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); calc();
    } else if (b.id === 'sp-clear') { start(4); redraw(); box.scrollIntoView({ block: 'start' }); }
    else if (b.id === 'sp-copy') copy(b);
  });
  function copy(b) {
    var ta = $('sp-text'), tell = function (s) { b.textContent = s; clearTimeout(copy.t); copy.t = setTimeout(function () { b.textContent = '복사하기'; }, 1800); };
    var old = function () { ta.focus(); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (err) { /* 아래에서 안내 */ } tell(ok ? '복사했어요' : '글을 길게 눌러 복사하세요'); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(ta.value).then(function () { tell('복사했어요'); }, old); else old();
  }
  var EX = {
    even: [['저녁', 120000, 0, [0, 1, 2, 3]]],
    drink: [['고기', 120000, 0, [0, 1, 2, 3]], ['술', 48000, 1, [0, 1, 2]]],
    early: [['1차', 160000, 0, [0, 1, 2, 3]], ['2차', 75000, 2, [0, 1, 2]], ['택시', 24000, 1, [0, 1]]]
  };
  $('sp-ex').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ex]'); if (!b) return;
    start(4); items = EX[b.getAttribute('data-ex')].map(function (x) { return { name: x[0], amount: x[1], payer: x[2], share: x[3].slice() }; }); open = items.length - 1;
    redraw(); box.scrollIntoView({ block: 'start' });
  });
  $('sp-form').addEventListener('submit', function (e) { e.preventDefault(); });
  start(4); redraw();
})();
