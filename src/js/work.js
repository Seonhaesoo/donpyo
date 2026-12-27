/* 4대보험·주휴수당·시급 바꾸기·복리 — 칸(data-k)과 고르는 단추(.seg data-k)를 읽어 engine/work.mjs workView 로 다시 그린다. 넣은 값은 어디에도 남기지 않는다 */
(function () {
  var D = window.Donpyo, box = document.querySelector('[data-work]');
  if (!D || !D.workView || !box) return;
  var kind = box.getAttribute('data-work'), $ = function (s) { return box.querySelector(s); }, all = function (s) { return Array.prototype.slice.call(box.querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  function read() {
    var v = {};
    all('input[data-k]').forEach(function (i) { v[i.getAttribute('data-k')] = i.type === 'time' || i.type === 'date' ? i.value : D.numOf(i); });
    all('.seg[data-k]').forEach(function (s) { var b = s.querySelector('.on'); v[s.getAttribute('data-k')] = b ? b.getAttribute('data-v') : ''; });
    return v;
  }
  function calc() {
    var r = D.workView(kind, read());
    $('.hero').classList.toggle('ev-ask', !!r.ask);
    $('#wk-label').textContent = r.ask ? '' : r.label;
    $('#wk-result').textContent = r.ask ? '–' : r.value;
    $('#wk-result').classList.toggle('long', !r.ask && r.value.length > 11);
    $('#wk-unit').textContent = r.ask ? '' : r.unit;
    $('#wk-sub').textContent = r.ask || r.sub;
    $('#wk-tiles').hidden = !!r.ask; if ($('.send')) $('.send').hidden = !!r.ask;
    if (!r.ask) $('#wk-tiles').innerHTML = r.tiles.map(function (t) { return '<div class="tile"><small>' + esc(t[0]) + '</small><span class="num">' + esc(t[1]) + '</span></div>'; }).join('');
    $('#wk-table').innerHTML = D.workTable(r);
  }
  all('input[data-today]').forEach(function (i) { i.value = new Date(Date.now() + 324e5).toISOString().slice(0, 10); });
  box.addEventListener('input', calc);
  box.addEventListener('submit', function (e) { e.preventDefault(); });
  box.addEventListener('click', function (e) {
    var b = e.target.closest('.seg[data-k] button, [data-set]'); if (!b) return;
    if (b.hasAttribute('data-set')) { b.getAttribute('data-set').split(';').forEach(function (p) { var kv = p.split('='), i = $('input[data-k="' + kv[0] + '"]'); if (i) i.value = Number(kv[1]).toLocaleString('ko-KR'); }); calc(); return; }
    Array.prototype.forEach.call(b.parentNode.children, function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    if (b.parentNode.getAttribute('data-k') === 'kind' && $('#wk-amount-u')) { var a = $('input[data-k="amount"]'); $('#wk-amount-u').textContent = b.getAttribute('data-unit'); $('#wk-amount-l').textContent = b.textContent; a.value = b.getAttribute('data-ex'); }
    calc();
  });
  /* 결과 보내기 — 넣은 숫자는 주소 # 뒤에만 담는다(서버로 가지 않음). 링크를 연 쪽은 숫자를 채운 뒤 # 을 지운다 */
  (function () {
    var h = location.hash; if (h.indexOf('#v&') !== 0) return;
    var v = {}; h.slice(3).split('&').forEach(function (p) { var i = p.indexOf('='); if (i > 0) try { v[p.slice(0, i)] = decodeURIComponent(p.slice(i + 1)).slice(0, 20); } catch (e) {} });
    all('.seg[data-k]').forEach(function (s) { var want = v[s.getAttribute('data-k')]; if (want == null) return; Array.prototype.forEach.call(s.children, function (b) { if (b.getAttribute('data-v') === want && !b.classList.contains('on')) b.click(); }); });
    all('input[data-k]').forEach(function (i) { var x = v[i.getAttribute('data-k')]; if (x != null && i.type !== 'hidden') i.value = x; });
    history.replaceState(null, '', location.pathname + location.search);
  })();
  var hero = $('.hero'), send = document.createElement('button');
  send.type = 'button'; send.className = 'send'; send.textContent = '결과 보내기'; hero.appendChild(send);
  send.addEventListener('click', function () {
    var q = []; all('.seg[data-k]').forEach(function (s) { var b = s.querySelector('.on'); if (b) q.push(s.getAttribute('data-k') + '=' + encodeURIComponent(b.getAttribute('data-v'))); });
    all('input[data-k]').forEach(function (i) { if (i.type !== 'hidden') q.push(i.getAttribute('data-k') + '=' + encodeURIComponent(i.value)); });
    var url = location.origin + location.pathname + '#v&' + q.join('&'), name = document.querySelector('h1').textContent, text = name + '\n' + $('#wk-label').textContent + ' ' + $('#wk-result').textContent + $('#wk-unit').textContent;
    var tell = function (m) { send.textContent = m; setTimeout(function () { send.textContent = '결과 보내기'; }, 2000); };
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) { navigator.share({ title: name, text: text, url: url }).catch(function () {}); return; }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text + '\n' + url).then(function () { tell('복사했어요'); }, function () { prompt('복사하세요', url); }); else prompt('복사하세요', url);
  });
  calc();
})();
