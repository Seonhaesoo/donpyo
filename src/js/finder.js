/* 계산기 찾기 — 머리글의 「계산기 찾기」를 누르면 뜨는 창과 첫 화면·/tools/ 의 찾기 칸이 같은 코드를 쓴다.
 * 이름·찾는 말·초성으로 고르고, 숫자가 들어 있으면(연봉 5000, 2억 30년 4.5%) 그 금액 쪽을 맨 위에 둔다(app.js donpyoSmart).
 * 최근에 연 계산기의 주소만 이 기기에 적어 둔다 — 넣은 금액은 적지 않는다 */
(function () {
  var T = window.DONPYO_TOOLS; if (!T) return;
  var KEY = 'donpyo-recent', CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var flat = function (s) { return String(s || '').toLowerCase().replace(/[\s·,./]/g, ''); };
  var cho = function (s) { return flat(s).split('').map(function (c) { var n = c.charCodeAt(0) - 44032; return n >= 0 && n < 11172 ? CHO[Math.floor(n / 588)] : c; }).join(''); };
  var by = {}; T.list.forEach(function (t) { by[t[0]] = t; t.n = flat(t[1]); t.k = t[4].split(' ').map(flat).concat(flat(t[4])); t.c = cho(t[1]); });
  var svg = function (k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + T.icons[k] + '</svg>'; };
  var tile = function (t) { return '<a class="tl c-' + t[2] + '" href="' + t[0] + '"><i>' + svg(t[3]) + '</i><b>' + t[1] + '</b></a>'; };
  function recent() { try { return JSON.parse(localStorage.getItem(KEY) || '[]').filter(function (h) { return by[h]; }); } catch (e) { return []; } }
  function find(q) {
    var f = flat(q), only = /^[ㄱ-ㅎ]+$/.test(f); if (!f || f.indexOf('환율') === 0) return [];   /* '전월세전환율' 에 걸리지 않게 */
    var bare = f.replace(/(계산기|계산|얼마)$/, '') || f;
    return T.list.map(function (t, i) {
      var s = only ? (t.c.indexOf(f) === 0 ? 5 : t.c.indexOf(f) > 0 ? 3 : 0)
        : t.n === bare ? 9 : t.n.indexOf(bare) === 0 ? 7 : t.k.indexOf(bare) >= 0 || t.k.indexOf(f) >= 0 ? 6 : t.n.indexOf(bare) > 0 ? 5 : t.k.some(function (k) { return k.indexOf(bare) >= 0; }) ? 3 : 0;
      return { t: t, s: s, i: i };
    }).filter(function (x) { return x.s; }).sort(function (a, b) { return b.s - a.s || a.i - b.i; }).slice(0, 7).map(function (x) { return x.t; });
  }
  /* 칸 하나와 결과 목록을 잇는다 */
  function wire(form, box, idle) {
    var input = form.querySelector('input'), first = null;
    function show() {
      var q = input.value.trim(), hits = find(q), word = q.replace(/[\d.,%]+\s*(억|천만|만원|만|원|년|개월|시간|천)?/g, ' ').trim(), r = /\d/.test(q) && !/^\d{1,2}$/.test(q) && window.donpyoSmart ? window.donpyoSmart(q) : null, li = [];
      if (r && !hits.length && word.length > 1) hits = find(word).slice(0, 3);   /* '연봉 4250' — 가까운 금액 쪽 아래에 계산기도 */
      if (r && hits.some(function (t) { return t[0] === r.href; })) r = null;   /* 같은 쪽이 두 번 나오지 않게 */
      if (r) li.push('<a class="fr top" href="' + esc(r.href) + '"><i>' + svg('won') + '</i><b>' + esc(r.label) + '</b><span>바로 보기</span></a>');
      hits.forEach(function (t) { li.push('<a class="fr c-' + t[2] + '" href="' + t[0] + '"><i>' + svg(t[3]) + '</i><b>' + t[1] + '</b><span>' + T.cats[t[2]] + '</span></a>'); });
      first = r ? r.href : hits.length ? hits[0][0] : null;
      box.innerHTML = q ? li.join('') || '<p class="fn">‘' + esc(q) + '’ 계산기는 아직 없어요. 짧은 말로 다시 찾아보세요.</p>' : '';
      box.hidden = !q;
      if (idle) idle.hidden = !!q;
    }
    input.addEventListener('input', show);
    form.addEventListener('submit', function (e) { e.preventDefault(); show(); if (first) location.href = first; else input.focus(); });
    form.addEventListener('reset', function () { setTimeout(function () { show(); input.focus(); }, 0); });
    form.addEventListener('keydown', function (e) {   /* 화살표로 결과 오가기 */
      if (e.key === 'ArrowDown') { var a = box.querySelector('a'); if (a) { e.preventDefault(); a.focus(); } }
    });
    box.addEventListener('keydown', function (e) {
      var a = document.activeElement, to = e.key === 'ArrowDown' ? a.nextElementSibling : e.key === 'ArrowUp' ? a.previousElementSibling || input : null;
      if (to) { e.preventDefault(); to.focus(); }
    });
    if (input.value) show();   /* 뒤로 왔을 때 남아 있는 글자 */
    return show;
  }
  Array.prototype.forEach.call(document.querySelectorAll('form[data-finder]'), function (f) {
    var id = f.getAttribute('data-idle'); wire(f, f.querySelector('.fbox'), id ? document.getElementById(id) : null);
    Array.prototype.forEach.call(f.querySelectorAll('[data-try]'), function (b) { b.addEventListener('click', function () { var i = f.querySelector('input'); i.value = b.getAttribute('data-try'); i.dispatchEvent(new Event('input')); }); });
  });

  /* 창 — 누를 때 만든다. 창을 못 쓰는 브라우저는 그냥 /tools/ 로 간다 */
  var dlg = null;
  function build() {
    dlg = document.createElement('dialog'); dlg.className = 'fdlg'; dlg.setAttribute('aria-label', '계산기 찾기');
    var cats = Object.keys(T.cats), rec = recent();
    dlg.innerHTML = '<div class="fin"><form data-f><input type="search" placeholder="취득세, 연봉 5000, ㅌㅈㄱ" aria-label="계산기 이름이나 금액" autocomplete="off" enterkeyhint="go"><button type="button" class="fx" aria-label="닫기">✕</button></form><div class="fbox" hidden></div><div class="fall">'
      + (rec.length ? '<h3>최근 쓴 것</h3><div class="tls">' + rec.slice(0, 3).map(function (h) { return tile(by[h]); }).join('') + '</div>' : '')
      + cats.map(function (c) { return '<h3>' + T.cats[c] + '</h3><div class="tls">' + T.list.filter(function (t) { return t[2] === c; }).map(tile).join('') + '</div>'; }).join('') + '</div></div>';
    document.body.appendChild(dlg);
    wire(dlg.querySelector('[data-f]'), dlg.querySelector('.fbox'), dlg.querySelector('.fall'));
    dlg.querySelector('.fx').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { document.documentElement.classList.remove('fopen'); });
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-find-open]'), function (a) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || !window.HTMLDialogElement) return;
      e.preventDefault(); if (!dlg) build();
      dlg.showModal(); document.documentElement.classList.add('fopen'); dlg.querySelector('input').focus();
    });
  });

  /* 첫 화면 갈래 단추, 최근 쓴 것 */
  var cats = document.querySelector('[data-cats]');
  if (cats) cats.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    Array.prototype.forEach.call(cats.children, function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-pane]'), function (p) { p.hidden = p.getAttribute('data-pane') !== b.getAttribute('data-cat'); });
  });
  var mine = document.getElementById('recent');
  if (mine) { var rs = recent().slice(0, 3); if (rs.length) { mine.querySelector('.tls').innerHTML = rs.map(function (h) { return tile(by[h]); }).join(''); mine.hidden = false; } }
  var here = T.list.filter(function (t) { return location.pathname.indexOf(t[0]) === 0; }).sort(function (a, b) { return b[0].length - a[0].length; })[0];
  if (here) try { localStorage.setItem(KEY, JSON.stringify([here[0]].concat(recent().filter(function (h) { return h !== here[0]; })).slice(0, 8))); } catch (e) {}
})();
