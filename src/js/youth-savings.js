/* 청년미래적금(/youth-savings/) — 3년 뒤 받는 돈, 보통 적금과 비교, 가입 조건 (engine/youth.mjs) */
(function () {
  var D = window.Donpyo, box = document.getElementById('ys');
  if (!D || !D.youthSavings || !box) return;
  var $ = function (id) { return document.getElementById(id); }, num = D.num, won = D.won, Y = D.YOUTH, type = 'normal', pcts = function (x) { return (x * 100).toFixed(1) + '%'; };
  function press(root, attr, v) { Array.prototype.forEach.call(root.children, function (b) { var on = b.getAttribute(attr) === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
  function calc() {
    var man = D.numOf($('ys-monthly')), rate = D.numOf($('ys-rate')), plain = D.numOf($('ys-plain')), max = Y.limit / 10000;
    press($('ys-type'), 'data-type', type); press($('ys-m'), 'data-m', String(man)); press($('ys-r'), 'data-r', String(rate));
    var ask = man == null || man <= 0 ? '한 달에 넣을 돈을 넣어 주세요' : D.unitHint(man, 10000, max) || (man < 0.1 ? '한 달에 1,000원부터 넣을 수 있어요' : rate == null || rate < 0 || rate > 20 ? '금리를 확인해 주세요. 기본은 5%, 가장 높은 은행이 8%예요' : '');
    $('ys-more').hidden = !!ask; $('ys-unit').textContent = ask ? '' : '원';
    $('ys-label').textContent = Y.types[type].name + ', 3년 뒤 받는 돈';
    if (ask) { $('ys-msg').textContent = ''; $('ys-result').textContent = '–'; $('ys-sub').textContent = ask; return; }
    $('ys-msg').textContent = man > max ? '한 달에 ' + max + '만원까지만 넣을 수 있어서 ' + max + '만원으로 계산했어요' : rate > Y.top * 100 || rate < Y.base * 100 ? '지금 은행 금리는 5~8%예요. 넣은 금리대로 계산했어요' : '';
    var r = D.youthSavings({ monthly: Math.round(man * 10000), type: type, rate: rate / 100 }), ok = plain != null && plain >= 0 && plain <= 100, v = D.plainSavings(r.monthly, Y.months, ok ? plain / 100 : 0), W = Math.max(r.gain, v.net) || 1;
    $('ys-result').textContent = num(r.total);
    $('ys-sub').textContent = '내가 넣은 ' + won(r.principal) + '에 ' + won(r.gain) + '이 더 붙어요. 세금은 없습니다';
    [['p', r.principal], ['c', r.contribution], ['i', r.interest]].forEach(function (x, i) { $('ys-' + x[0]).textContent = num(x[1]); $('ys-bar').children[i].style.width = (x[1] / r.total * 100).toFixed(2) + '%'; });
    $('ys-a').textContent = '+' + num(r.gain); $('ys-a-w').style.width = (r.gain / W * 100).toFixed(1) + '%';
    $('ys-b').textContent = ok ? '+' + num(v.net) : '–'; $('ys-b-w').style.width = (v.net / W * 100).toFixed(1) + '%';
    $('ys-v').innerHTML = !ok ? '보통 적금 금리를 넣으면 견줘 드려요' : r.gain >= v.net ? won(r.gain - v.net) + ' 더 받아요. 보통 적금이 이만큼 주려면 금리가 <b>연 ' + pcts(r.same) + '</b>여야 해요' : '이 금리라면 보통 적금이 ' + won(v.net - r.gain) + ' 더 많아요';
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-type')) type = b.getAttribute('data-type');
    if (b.hasAttribute('data-m')) $('ys-monthly').value = b.getAttribute('data-m');
    if (b.hasAttribute('data-r')) $('ys-rate').value = b.getAttribute('data-r');
    calc();
  });
  box.addEventListener('input', calc);
  $('ys-form').addEventListener('submit', function (e) { e.preventDefault(); });

  /* 가입 조건 */
  var q = $('yq'), found = null;
  function check() {
    var job = $('yq-job').value, shop = job === 'shop', plus = job !== 'none', age = D.numOf($('yq-age')), army = D.numOf($('yq-army')), man = D.numOf($('yq-inc'));
    $('yq-inc-box').hidden = $('yq-plus').hidden = !plus; $('yq-first-box').hidden = !plus || shop;
    $('yq-inc-l').textContent = shop ? '지난해 매출' : '지난해 총급여';
    var say = function (a, b, t) { $('yq-v').textContent = a; $('yq-s').textContent = b; found = t || null; $('yq-use').hidden = !t; };
    if (age == null) return say('만 나이를 넣어 주세요', '만 19~34세면 됩니다. 군 복무 기간은 6년까지 나이에서 빼 줘요');
    if (age < 0 || age > 120 || (army != null && (army < 0 || army > 600))) return say('나이와 복무 기간을 확인해 주세요', '나이는 만 나이, 복무 기간은 개월로 넣어요');
    var r = D.youthCheck({ age: Math.floor(age), service: army || 0, finance: $('yq-fin').checked, job: job, first: $('yq-first').checked, income: man == null ? 0 : man * 10000, house: $('yq-house').value });
    if (r.finance) return say('가입할 수 없어요', '최근 3년 가운데 한 해라도 금융소득종합과세 대상이었다면 제외됩니다');
    if (r.age === 'no') return say('나이가 맞지 않아요', age < 19 ? '만 19세가 되면 가입할 수 있어요' : '만 34세까지예요. 군 복무를 했다면 그 기간(6년까지)을 빼고 셉니다');
    var tail = r.age === 'birthday' ? ' 다만 나이는 생일에 따라 갈려요. 계좌를 여는 날, 태어난 날부터 센 나이에서 복무 기간을 뺀 값이 만 35세 전이어야 합니다.' : '';
    if (plus && !r.why && man == null) return say('가입할 수 있어요', '일반형은 소득을 보지 않아요. 우대형인지는 ' + (shop ? '지난해 매출' : '지난해 총급여') + (shop ? '을' : '를') + ' 넣으면 알려 드려요.' + tail, 'normal');
    if (plus && D.unitHint(man, 1000000, shop ? 8000 : 3200)) return say('금액을 확인해 주세요', D.unitHint(man, 1000000, shop ? 8000 : 3200));
    var t = Y.types[r.type], head = (r.age === 'birthday' ? '생일에 따라 ' : '') + t.name + (r.age === 'birthday' ? '으로 될 수 있어요' : r.guess ? '일 수 있어요' : '이에요') + '. 넣은 돈의 ' + Math.round(t.ratio * 100) + '%를 더 받아요';
    if (r.type === 'local') head = head.replace('지방 중소기업이에요', '지방 중소기업 유형이에요').replace('지방 중소기업일', '지방 중소기업 유형일').replace('지방 중소기업으로', '지방 중소기업 유형으로');
    var why = { job: '중소기업에 다니거나 소상공인이면 우대형이 될 수 있어요.', income: (shop ? '매출이 ' : '총급여가 ') + D.manwon(r.line) + '을 넘어 우대형은 아니에요.', house: '가구 소득이 중위 ' + r.house + '%를 넘어 우대형은 아니에요.' + (r.house === 150 ? ' 부부 둘이 살고 둘 다 벌면 200%까지 됩니다.' : '') }[r.why]
      || (r.guess ? '가구 소득이 중위 ' + r.house + '% 이하여야 해요. 넘으면 일반형 6%입니다.' : shop ? '소상공인 확인서를 미리 떼어 두세요.' : '만기 한 달 전까지 모두 ' + Y.plus.keep + '개월 이상 중소기업에 다녀야 유지돼요.');
    if (r.type === 'local') why += ' 어느 지역까지인지는 3차 공고에서 확인하세요.';
    say(head, why + tail, r.type);
  }
  q.addEventListener('input', check); q.addEventListener('change', check);
  $('yq-form').addEventListener('submit', function (e) { e.preventDefault(); });
  $('yq-use').addEventListener('click', function () { if (!found) return; type = found; calc(); $('ys-hero').scrollIntoView({ block: 'center' }); });
  calc(); check();
})();
