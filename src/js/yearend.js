/* 연말정산 미리보기 — 입력값을 바꾸면 그 자리에서 결정세액과 환급 예상액을 다시 계산 (window.Donpyo 엔진) */
(function () {
  var D = window.Donpyo;
  if (!D || !D.yearEnd) return;
  /* 연말정산은 귀속 해의 요율로 센다 */
  D = (function (B) { var o = Object.assign({}, B, { YEAR: B.YE_YEAR }); o.netPay = function (x) { return B.netPay(Object.assign({ year: B.YE_YEAR }, x)); }; o.insurance = function (t, y) { return B.insurance(t, y || B.YE_YEAR); }; return o; })(D);
  var num = D.num, won = D.won, manwon = D.manwon;
  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { return D.valOf($(id)); };
  var q = new URL(location.href).searchParams;
  /* 넣은 값 기억하기 — 체크했을 때만 이 기기에 둔다(연봉이 들어 있어 저절로 저장하지 않는다). 주소의 a·d 가 저장값보다 앞선다 */
  var KEY = 'donpyo.yearend.v1', keep = $('ye-keep');
  var fields = Array.prototype.filter.call(document.querySelectorAll('#ye-form input'), function (el) { return el.id && el !== keep; });
  try {
    var old = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (old && typeof old === 'object') {
      fields.forEach(function (el) { var v = old[el.id]; if (el.type === 'checkbox') { if (typeof v === 'boolean') el.checked = v; } else if (typeof v === 'string') el.value = v.replace(/[^0-9,.억만천백십 ]/g, '').slice(0, 12); });
      keep.checked = true;
      if (fields.some(function (el) { return $('ye-more').contains(el) && (el.type === 'checkbox' ? el.checked !== el.defaultChecked : el.value !== el.defaultValue); })) $('ye-more').open = true;
    }
  } catch (e) { /* 저장을 막아 둔 브라우저 */ }
  function remember() {
    try {
      if (!keep.checked) { localStorage.removeItem(KEY); return; }
      var o = {}; fields.forEach(function (el) { o[el.id] = el.type === 'checkbox' ? el.checked : el.value; });
      localStorage.setItem(KEY, JSON.stringify(o));
    } catch (e) { keep.checked = false; }
  }
  if (q.get('a')) $('ye-annual').value = q.get('a');
  if (q.get('d')) $('ye-dep').value = q.get('d');

  /* 접어 둔 칸에서 지금 무엇을 넣은 것으로 보는지 한 줄로 */
  function moreNote() {
    var on = [['ye-med', '의료비'], ['ye-ins', '보험료'], ['ye-edu', '교육비'], ['ye-rent', '월세'], ['ye-pa', '연금'], ['ye-house', '청약'], ['ye-don', '기부금']].filter(function (x) { return val(x[0]) > 0; });
    var card = val('ye-credit') + val('ye-check');
    return '지금은 카드 ' + (card ? manwon(card * 10000) : '0원') + (on.length ? '·' + on[0][1] + (on.length > 1 ? ' 외 ' + (on.length - 1) : '') : '') + ' 반영';
  }

  /* 세금을 많이 줄이는 순서 — 지금 입력값에서 한 가지만 바꿔 다시 계산한 차이(지방소득세 포함). 해가 바뀌면 올해 안에 해야 하는 것은 뺀다 */
  var yearEndAt = Date.UTC(D.YEAR, 11, 31, 15);   /* 한국시간 다음 해 1월 1일 0시 */
  function best(input, r) {
    var left = Math.ceil((yearEndAt - Date.now()) / 86400000), open = left > 0;
    var save = function (o) { return r.total - D.yearEnd(Object.assign({}, input, o)).total; };
    /* 한도까지 넣지 않아도 되는 때가 있어, 줄어드는 세금이 더 늘지 않는 가장 적은 납입액(10만원 단위)을 찾는다 */
    var least = function (room, o) { var top = save(o(room)), n = 100000; while (n < room && save(o(n)) < top - 100) n += 100000; return { pay: Math.min(n, room), gain: top }; };
    var list = [], add = function (title, gain, due, sub) { if (gain >= 1000) list.push({ title: title, gain: gain, due: due, sub: sub }); };
    if (open) {
      if (input.pensionAccount < 9000000) {
        var p = least(9000000 - input.pensionAccount, function (n) { return { pensionAccount: input.pensionAccount + n }; });
        add('연금저축·IRP 넣기', p.gain, '12월 31일까지', manwon(p.pay) + ' 넣었을 때 · 연금저축은 600만원까지, 나머지는 IRP · 중간에 빼면 다시 내요');
      }
      if (input.gross <= 70000000 && input.housingSaving < 3000000) {
        var h = least(3000000 - input.housingSaving, function (n) { return { homeless: true, housingSaving: input.housingSaving + n }; });
        h.gain -= save({ homeless: true });   /* 이미 넣은 몫은 빼고, 더 넣는 돈으로 줄어드는 세금만 */
        add('주택청약 넣기', h.gain, '12월 31일까지', manwon(h.pay) + ' 넣었을 때 · 무주택 세대주만');
      }
    }
    if (!input.rent && input.gross <= 80000000) add('월세 공제', save({ renter: true, homeless: input.homeless, rent: 6000000 }), '1월 · 임대차계약서와 이체 내역', '월 50만원씩 1년 냈을 때 · 무주택 세대주');
    add('부모님 한 분 올리기', save({ dependents: input.dependents + 1 }), '1월 · 가족관계증명서', (D.YEAR - 60) + '년 이전 출생, 연 소득 100만원 이하 · 따로 살아도 부양하면 돼요');
    if (input.medical > 0) add('안경·렌즈 영수증', save({ medical: input.medical + 500000 }), '1월 · 안경점 영수증', '50만원어치 샀을 때');
    list.sort(function (a, b) { return b.gain - a.gain; });
    $('ye-best').hidden = !input.gross;
    $('ye-best-d').textContent = open ? '올해 ' + left + '일 남음' : '1월에 챙길 서류';
    $('ye-best-list').innerHTML = list.map(function (x, i) { return '<li><i>' + (i + 1) + '</i><b>' + x.title + '</b><span class="num">−' + won(x.gain) + '</span><small><em>' + x.due + '</em><br>' + x.sub + '</small></li>'; }).join('');
    $('ye-best-note').textContent = list.length ? '해당하는 것만 보세요. 하나씩만 했을 때 금액이라 여러 개를 하면 합보다 적을 수 있고, 다 해도 결정세액 ' + won(r.total) + '까지만 줄어요.' : r.total > 0 ? '지금 넣은 값에서는 더 줄일 큰 항목이 없어요.' : '낼 세금이 이미 0원이라 공제를 더 챙겨도 달라지지 않아요.';
  }

  /* 카드 얼마나 더 — 위 계산기의 연봉·카드 칸과 같은 값을 쓴다 */
  var KP = { 'yk-annual': 'ye-annual', 'yk-credit': 'ye-credit', 'yk-check': 'ye-check' };
  var cash = function (v) { return v >= 10000 ? D.manwon(Math.ceil(v / 10000) * 10000) : won(v); };
  function card(bad, gross, kids) {
    if (!$('yk')) return;
    Object.keys(KP).forEach(function (k) { if (document.activeElement !== $(k)) $(k).value = $(KP[k]).value === '' ? '' : num(val(KP[k])); });
    var ask = bad || !gross;
    $('yk-bar').hidden = !!ask; $('yk-bar').nextElementSibling.hidden = !!ask;
    if (ask) { $('yk-v').textContent = bad ? '금액을 확인해 주세요' : '연봉을 넣어 주세요'; $('yk-s').textContent = bad || '총급여의 25%를 넘게 써야 공제가 시작돼요'; return; }
    var c = D.cardPlan(gross, val('ye-credit') * 10000, val('ye-check') * 10000, kids);
    $('yk-v').textContent = c.left > 0 ? cash(c.left) + ' 더 써야 공제가 시작돼요' : c.ded >= c.cap ? '한도 ' + D.manwon(c.cap) + '을 다 채웠어요' : c.ded > 0 ? '공제가 시작됐어요. 지금 ' + won(c.ded) + ' 공제' : '이제부터 쓰는 돈은 공제돼요';
    $('yk-s').textContent = c.left > 0 ? '총급여의 25%인 ' + cash(c.th) + '까지는 어떤 카드를 써도 공제가 없어요'
      : c.ded >= c.cap ? '더 써도 이 공제는 늘지 않아요. 전통시장·대중교통 한도는 따로 남아 있어요'
      : '한도 ' + D.manwon(c.cap) + '까지 체크카드로 ' + cash(c.moreCheck) + ' 또는 신용카드로 ' + cash(c.moreCredit) + ' 더 쓰면 꽉 차요';
    $('yk-bar').firstElementChild.style.width = Math.min(100, c.used / (c.th * 2) * 100).toFixed(1) + '%';
    $('yk-th').textContent = '공제 시작 ' + cash(c.th);
  }

  function calc() {
    var annual = val('ye-annual') * 10000;
    /* 원 단위로 넣은 것 같으면 계산하지 않고 안내만 한다 */
    var hint = D.unitHint(val('ye-annual'), 1000000, 4200) || D.unitHint(Math.max.apply(null, ['ye-prepaid', 'ye-credit', 'ye-check', 'ye-med', 'ye-ins', 'ye-edu', 'ye-rent', 'ye-pa', 'ye-house', 'ye-don'].map(val)), 1000000, 300);
    if (hint) { $('ye-result-label').textContent = '금액을 확인해 주세요'; $('ye-result').textContent = '0'; $('ye-result-sub').textContent = hint; $('ye-rows').innerHTML = $('ye-tips').innerHTML = ''; $('ye-best').hidden = true; card(hint, 0, 0); return; }
    $('ye-more-note').textContent = moreNote();
    var mealFree = $('ye-meal').checked ? 2400000 : 0;
    var gross = Math.max(0, annual - mealFree);
    var dep = Math.max(1, val('ye-dep')), kids = val('ye-kids');
    var monthlyTaxable = Math.round(gross / 12);
    var ins = D.insurance(monthlyTaxable);
    var withheld = D.incomeTax(monthlyTaxable, dep, kids);
    var prepaidIn = val('ye-prepaid') * 10000;                 /* 급여명세서의 올해 소득세 합계를 직접 넣었으면 그 값, 아니면 간이세액표 12개월분 */
    var prepaid = prepaidIn > 0 ? prepaidIn : withheld.tax * 12;
    var young = val('ye-kids0');                                 /* 7세 이하 — 자녀세액공제는 없지만 카드 공제 한도(20세 이하 자녀 수)에는 들어간다 */
    var input = {
      gross: gross, dependents: dep, children: kids, cardKids: kids + young,
      pension: ins.pension * 12, health: (ins.health + ins.care) * 12, employment: ins.employment * 12,
      creditCard: val('ye-credit') * 10000, checkCard: val('ye-check') * 10000,
      medical: val('ye-med') * 10000, insurance: val('ye-ins') * 10000, education: val('ye-edu') * 10000,
      rent: val('ye-rent') * 10000, renter: $('ye-renter').checked, homeless: $('ye-renter').checked, pensionAccount: val('ye-pa') * 10000,
      housingSaving: val('ye-house') * 10000, donation: val('ye-don') * 10000,
      prepaid: prepaid,
    };
    var r = D.yearEnd(input);
    card('', gross, kids + young);
    var sign = r.refund >= 0 ? '13월의 월급 — 환급 예상 (추정)' : '추가 납부 예상 (추정)';
    $('ye-result-label').textContent = sign;
    $('ye-result').textContent = num(Math.abs(r.refund));
    $('ye-result-sub').textContent = '미리 낸 세금 ' + won(r.prepaidTotal) + ' − 결정세액 ' + won(r.total) + ' (지방소득세 포함' + (prepaidIn > 0 ? ' · 기납부세액은 직접 넣은 값' : ' · 기납부세액은 간이세액표 12개월분으로 추정') + ')';
    var rows = [
      ['총급여', num(r.gross)], ['근로소득공제 후 근로소득금액', num(r.income)],
      ['기본공제 ' + dep + '인', '−' + num(r.basic)], ['국민연금 보험료', '−' + num(ins.pension * 12)],
      ['건강·고용보험료' + (r.usedStandard ? ' (표준세액공제 선택으로 미적용)' : ''), '−' + num(r.special)],
      ['신용카드 등', '−' + num(r.card)], ['주택청약', '−' + num(r.housing)], ['과세표준', num(r.base)], ['산출세액', num(r.calc)],
      ['근로소득세액공제', '−' + num(r.earned)], ['자녀세액공제', '−' + num(r.child)], ['연금계좌', '−' + num(r.pa)],
    ];
    if (r.usedStandard) rows.push(['표준세액공제', '−' + num(r.standard)]);
    else rows.push(['보험료', '−' + num(r.ins)], ['의료비', '−' + num(r.med)], ['교육비', '−' + num(r.edu)], ['월세', '−' + num(r.rent)], ['기부금', '−' + num(r.don)]);
    rows.push(['결정세액 (소득세)', num(r.determined)], ['지방소득세', num(r.local)], ['미리 낸 세금 (' + (prepaidIn > 0 ? '직접 넣은 소득세' : '간이세액 12개월') + ' + 지방세)', num(r.prepaidTotal)]);
    $('ye-rows').innerHTML = rows.filter(function (x) { return !/^[−-]0$/.test(x[1]); }).map(function (x) { return '<div class="lg-row"><div class="lbl"><span>' + x[0] + '</span></div><span class="num">' + x[1] + '</span></div>'; }).join('');
    var tips = [];
    var th = Math.round(gross * 0.25);
    var used = val('ye-credit') * 10000 + val('ye-check') * 10000;
    if (used < th) tips.push('신용카드 등 사용액이 총급여의 25%(' + won(th) + ')에 못 미쳐 카드 공제가 0원입니다. 이 문턱을 넘긴 뒤부터는 체크카드·현금영수증(30%)이 신용카드(15%)보다 두 배 유리합니다.');
    if (used >= th && r.card >= D.cardCap(gross, kids + young)) tips.push('카드 공제가 한도(' + won(D.cardCap(gross, kids + young)) + ')에 닿았습니다. 남은 기간에는 신용카드·체크카드 어느 쪽을 써도 기본 공제는 더 늘지 않습니다(전통시장·대중교통 등은 별도 추가 한도 — 이 계산기는 미반영).');
    if (dep < 1 + kids + young) tips.unshift('부양가족 수에 본인과 자녀를 모두 넣어 주세요. 자녀가 ' + (kids + young) + '명이면 적어도 ' + (1 + kids + young) + '명입니다.');
    best(input, r);
    if (!$('ye-renter').checked && (val('ye-rent') > 0 || val('ye-house') > 0)) tips.push('월세 세액공제와 주택청약 소득공제는 무주택 세대주(요건을 채운 배우자 포함)만 받습니다. 조건이 맞으면 체크하세요.');
    if (val('ye-med') * 10000 > 0 && val('ye-med') * 10000 <= gross * 0.03) tips.push('의료비는 총급여의 3%(' + won(Math.round(gross * 0.03)) + ')를 넘는 부분만 공제됩니다. 지금은 문턱 아래입니다.');
    if (r.usedStandard) tips.push('항목별 공제가 적어 표준세액공제 13만원이 더 유리한 것으로 계산했습니다.');
    if (!gross) tips = [];   /* 연봉을 넣기 전에는 한도·문턱을 말할 수 없다 */
    $('ye-tips').innerHTML = tips.length ? tips.map(function (t) { return '<div class="callout">' + t + '</div>'; }).join('') : '';
  }
  Array.prototype.forEach.call(document.querySelectorAll('#ye-form input'), function (el) { el.addEventListener('input', calc); el.addEventListener('change', calc); });
  $('ye-form').addEventListener('submit', function (e) { e.preventDefault(); calc(); });
  fields.concat(keep).forEach(function (el) { el.addEventListener('change', remember); if (el.type !== 'checkbox') el.addEventListener('input', function () { if (keep.checked) remember(); }); });
  Object.keys(KP).forEach(function (k) { if ($(k)) $(k).addEventListener('input', function () { $(KP[k]).value = this.value; $(KP[k]).dispatchEvent(new Event('input')); }); });
  calc();
  $('ye-tips').className += ' on';

  /* 맞벌이 — 자녀와 부모님을 나누는 모든 경우를 계산해 부부 세금 합계가 가장 적은 쪽을 찾는다 */
  var cf = $('yc-form');
  if (!cf) return;
  function person(annual) {
    var gross = Math.max(0, annual - 2400000), ins = D.insurance(Math.round(gross / 12)), memo = {};
    return { gross: gross, tax: function (k, y, p) {
      var key = k + '.' + y + '.' + p;
      if (!(key in memo)) memo[key] = D.yearEnd({ gross: gross, dependents: 1 + k + y + p, children: k, cardKids: k + y, pension: ins.pension * 12, health: (ins.health + ins.care) * 12, employment: ins.employment * 12 }).total;
      return memo[key];
    } };
  }
  function couple() {
    var A = val('yc-a'), B = val('yc-b'), K = Math.min(9, val('yc-kids')), Y = Math.min(9, val('yc-kids0')), P = Math.min(9, val('yc-par'));
    var stop = D.unitHint(Math.max(A, B), 1000000, 4200) || (!A || !B ? '두 사람 연봉을 모두 넣어 주세요' : !(K + Y + P) ? '올릴 자녀나 부모님 수를 넣어 주세요' : '');
    $('yc-num').hidden = !!stop; $('yc-rows').hidden = !!stop;
    if (stop) { $('yc-label').textContent = '맞벌이 비교'; $('yc-sub').textContent = stop; return; }
    var a = person(A * 10000), b = person(B * 10000);
    var sum = function (k, y, p) { return a.tax(k, y, p) + b.tax(K - k, Y - y, P - p); };
    var allA = sum(K, Y, P), allB = sum(0, 0, 0), top = Math.min(allA, allB), mix = null;
    for (var k = 0; k <= K; k++) for (var y = 0; y <= Y; y++) for (var p = 0; p <= P; p++) { var s = sum(k, y, p); if (s < top - 1000 && (!mix || s < mix.s)) mix = { s: s, k: k, y: y, p: p }; }
    var who = function (k, p) { return [k ? '자녀 ' + k : '', p ? '부모님 ' + p : ''].filter(Boolean).join('·') || '없음'; };
    var low = mix ? mix.s : top, gap = Math.max(allA, allB) - low, same = gap < 1000;
    $('yc-label').textContent = same ? '누가 올려도 비슷해요' : mix ? '나눠 올리는 게 가장 유리해요' : allA < allB ? '내가 모두 올리는 게 유리해요' : '배우자가 모두 올리는 게 유리해요';
    $('yc-result').textContent = num(same ? 0 : gap);
    var tiny = a.gross <= 5000000 || b.gross <= 5000000;
    $('yc-sub').textContent = (same ? '부부 세금 합계 차이가 거의 없어요' : '가장 불리하게 올렸을 때보다 부부가 1년에 덜 내는 세금') + (tiny ? ' · 총급여 500만원 이하인 배우자는 상대가 부양가족으로 올릴 수 있어요' : '');
    var row = function (t, sub, v) { return '<div class="lg-row' + (!same && v === low ? ' on' : '') + '"><div class="lbl"><b>' + t + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div><span class="num">' + won(v) + '</span></div>'; };
    $('yc-rows').innerHTML = '<div class="lg-head"><h2>부부 세금 합계</h2><span>1년</span></div>' + row('내가 모두', '', allA) + row('배우자가 모두', '', allB) + (mix ? row('나눠서', '나 ' + who(mix.k + mix.y, mix.p) + ' / 배우자 ' + who(K + Y - mix.k - mix.y, P - mix.p), mix.s) : '');
  }
  cf.addEventListener('input', couple);
  cf.addEventListener('submit', function (e) { e.preventDefault(); });
  couple();
})();
