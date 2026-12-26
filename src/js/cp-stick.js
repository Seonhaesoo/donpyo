/* 쿠팡 파트너스 아래 띠 배너 — 화면을 조금 내리면 아래에서 올라오고, 닫으면 그 탭에서는 다시 안 뜬다.
 * 페이지를 가리는 팝업은 쓰지 않는다(구글 '방해되는 전면 광고' 감점, 파트너스 강제 노출 금지). 대가성 문구는 띠 안에 늘 보인다.
 * <script src="/js/cp-stick.js" data-sub="사이트subId" defer></script> 로 넣는다.
 * 화면 아래에 붙은 메뉴가 있으면 data-above=".tabbar" 처럼 알려 주면 그 위에 띄운다. */
(function () {
  'use strict';
  var me = document.currentScript, sub = (me && me.getAttribute('data-sub')) || 'site';
  /* 클릭 측정 — 쿠팡 배너는 남의 iframe 이라 안에서 누른 게 보이지 않는다. 창이 포커스를 잃는 순간 포커스가
   * 쿠팡 iframe 으로 갔으면 그 배너를 누른 것으로 센다(슬라이드 넘김 화살표도 함께 세어진다).
   * GA4 이벤트: coupang_banner(본문 배너) · coupang_bar(아래 띠) · coupang_link(글 속 상품 링크) · coupang_open(배너로 쿠팡이 실제로 열림). 어느 글인지는 GA 의 페이지 경로로 본다 */
  function send(name, extra) {
    if (typeof window.gtag !== 'function') return;
    var p = { cp_site: sub };
    for (var k in extra) p[k] = extra[k];
    try { window.gtag('event', name, p); } catch (e) { /* 측정 실패는 무시 */ }
  }
  if (!window.__cpTrack) {
    window.__cpTrack = 1;
    var lastF = null, lastT = 0, armT = 0, armKind = '', armSlot = 0;
    /* 진짜 열림 — 상품을 누르면 쿠팡이 새 탭으로 열려 이 페이지가 가려진다. 배너를 만진 뒤 3초 안에 가려지면
     * coupang_open 으로 따로 센다(화살표로 넘기기만 한 것은 안 가려지니 빠진다) */
    function opened() {
      if (!armT || Date.now() - armT > 3000) return;
      armT = 0;
      send('coupang_open', { cp_kind: armKind, cp_slot: armSlot, transport_type: 'beacon' });
    }
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') opened(); });
    window.addEventListener('pagehide', opened);
    window.addEventListener('blur', function () {
      setTimeout(function () {
        var a = document.activeElement;
        if (!a || a.tagName !== 'IFRAME' || !/coupang\.com/.test(a.src || '')) return;
        var now = Date.now();
        var all = [].slice.call(document.querySelectorAll('iframe[src*="coupang.com"]'));
        var kind = a.closest && a.closest('.cp-stick') ? 'bar' : 'banner';
        armT = now; armKind = kind; armSlot = all.indexOf(a) + 1;
        if (a === lastF && now - lastT < 1500) return;
        lastF = a; lastT = now;
        send('coupang_' + kind, { cp_slot: armSlot });
        /* 같은 배너를 또 눌러도 셀 수 있게 포커스를 페이지로 돌려놓는다 */
        setTimeout(function () { if (document.activeElement === a) { try { a.blur(); window.focus(); } catch (e) { /* 무시 */ } } }, 800);
      }, 0);
    });
    document.addEventListener('click', function (e) {
      var l = e.target && e.target.closest && e.target.closest('a[href*="coupang.com"]');
      if (l) send('coupang_link', { link_url: l.href });
    }, true);
  }

  var KEY = 'cpStickOff';
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) { /* 저장소 막힘 — 그냥 띄운다 */ }
  if (/\/(about|terms|privacy|method)\//.test(location.pathname)) return;
  var CSS = '.cp-stick{position:fixed;left:0;right:0;bottom:0;z-index:40;display:flex;justify-content:center;transform:translateY(110%);transition:transform .3s ease;pointer-events:none}'
    + '.cp-stick.on{transform:none}'
    + '.cp-stick-in{pointer-events:auto;width:100%;max-width:492px;box-sizing:border-box;background:#fff;color:#222;border:1px solid #e2d3a8;border-bottom:0;border-radius:14px 14px 0 0;box-shadow:0 -6px 20px rgba(0,0,0,.16);padding:4px 10px 6px}'
    + '.cp-stick-top{display:flex;align-items:center;justify-content:space-between;gap:8px;font:11px/1.4 system-ui,sans-serif;color:#777}'
    + '.cp-stick-top b{color:#8a6d1f;border:1px solid #e3c77a;border-radius:4px;padding:0 4px;margin-right:4px;font-weight:700}'
    + '.cp-stick-x{flex:none;border:0;background:#f1f1f1;color:#333;border-radius:999px;font:12px/1 system-ui,sans-serif;padding:6px 10px;cursor:pointer}'
    + '.cp-stick-slot{min-height:80px}.cp-stick-slot iframe{display:block;max-width:100%;margin:0 auto}'
    + 'html.cp-stick-pad body{padding-bottom:124px}@media print{.cp-stick{display:none}}';
  var bar = null;
  function lift() { /* 아래 고정 메뉴가 보이면 그 높이만큼 띄운다 */
    var sel = me && me.getAttribute('data-above'), el = sel && document.querySelector(sel);
    if (!el) return 0;
    var cs = getComputedStyle(el);
    return cs.position === 'fixed' && cs.display !== 'none' ? el.offsetHeight : 0;
  }
  function build() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var b = document.createElement('div'); b.className = 'cp-stick'; b.setAttribute('role', 'complementary'); b.setAttribute('aria-label', '광고');
    b.innerHTML = '<div class="cp-stick-in"><div class="cp-stick-top"><span><b>광고</b>쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</span><button type="button" class="cp-stick-x" aria-label="광고 닫기">닫기 ✕</button></div><div class="cp-stick-slot"></div></div>';
    var up = lift(); if (up) { b.style.bottom = up + 'px'; }
    document.body.appendChild(b);
    var slot = b.querySelector('.cp-stick-slot');
    var w = Math.min(470, Math.max(280, (window.innerWidth || 360) - 24));
    function go() {
      if (!window.PartnersCoupang) { b.parentNode && b.parentNode.removeChild(b); document.documentElement.classList.remove('cp-stick-pad'); return; }
      var s = document.createElement('script');
      s.text = 'new PartnersCoupang.G({"id":1019568,"trackingCode":"AF3659962","subId":' + JSON.stringify(sub) + ',"template":"carousel","width":"' + w + '","height":"80"});';
      slot.appendChild(s);
    }
    if (window.PartnersCoupang) go();
    else { var g = document.createElement('script'); g.src = 'https://ads-partners.coupang.com/g.js'; g.onload = go; g.onerror = go; slot.appendChild(g); }
    b.querySelector('.cp-stick-x').addEventListener('click', function () {
      if (b.parentNode) b.parentNode.removeChild(b);
      document.documentElement.classList.remove('cp-stick-pad');
      try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* 무시 */ }
    });
    return b;
  }
  function onScroll() {
    if (bar || (window.scrollY || document.documentElement.scrollTop || 0) < 400) return;
    window.removeEventListener('scroll', onScroll);
    bar = build();
    setTimeout(function () { bar.classList.add('on'); document.documentElement.classList.add('cp-stick-pad'); }, 60);
  }
  function start() { window.addEventListener('scroll', onScroll, { passive: true }); }
  /* 네이버 쇼핑 차례에는 띠도 안 띄운다(네이버 상품을 못 그렸을 때만) */
  if (window.__adN && window.__cpLater) window.__cpLater(start); else start();
})();
