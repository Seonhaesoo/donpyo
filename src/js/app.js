/* 돈표 — 페이지 스크립트 (정적 사이트, 서버 없음)
 * 1) 빠른 찾기: 입력한 금액을 가장 가까운 페이지로 보냄(finder.js 가 씀)
 * 2) 변형 토글: 부양가족·비과세처럼 미리 렌더된 표 블록을 바꿔 보여줌 */
(function () {
  /* 스마트 검색 — "연봉 4200", "2억 30년 4.5%", "시급 12000 주 20시간" 같은 말을 알맞은 페이지로 보냄 */
  var G = window.DONPYO_GRID || {}, N = window.donpyoNum;   /* N: engine/numin.mjs — 빌드가 이 파일 앞에 붙인다 */
  function nearest(arr, v) { if (!arr || !arr.length) return v; return arr.reduce(function (a, b) { return Math.abs(b - v) < Math.abs(a - v) ? b : a; }); }
  function fmtMan(m) { if (m >= 10000) { var eok = Math.floor(m / 10000), rest = m % 10000; return eok + '억' + (rest ? ' ' + rest.toLocaleString('ko-KR') + '만' : ''); } return m.toLocaleString('ko-KR') + '만'; }
  /* 금액 토큰 → 만원. "2억" "2억5천" "3천만" "4200" "1억2000만원" "35000000원" */
  function amounts(t) {
    var out = [], re = /(\d+(?:\.\d+)?)\s*(억|천만원|천만|천|만원|만|원)?/g, x, pending = 0, has = false;
    while ((x = re.exec(t))) {
      var v = parseFloat(x[1]), u = x[2] || '';
      if (u === '억') { pending += v * 10000; has = true; continue; }
      if (u === '천만' || u === '천만원' || u === '천') { pending += v * 1000; has = true; continue; }
      if (u === '만' || u === '만원') { pending += v; has = true; out.push({ man: Math.round(pending), raw: v, unit: u }); pending = 0; has = false; continue; }
      if (u === '원') { out.push({ man: Math.round((pending * 10000 + v) / 10000), raw: v, unit: u }); pending = 0; has = false; continue; }
      if (has) { out.push({ man: Math.round(pending), raw: v, unit: 'partial' }); pending = 0; has = false; }
      out.push({ man: v, raw: v, unit: '' });
    }
    if (has) out.push({ man: Math.round(pending), raw: pending, unit: 'big' });
    return out;
  }
  function pick(t, re) { var m = t.match(re); return m ? parseFloat(m[1]) : null; }
  function parseSmart(s) {
    var t = (s || '').replace(/,/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (!t) return null;
    if (/주휴/.test(t)) return { href: '/juhyu/', label: '주휴수당 계산기' };
    if (/[4사]\s*대\s*보험/.test(t) && !/요율/.test(t)) return { href: '/insurance/', label: '4대보험 계산기' };
    if (/복리/.test(t)) return { href: '/compound/', label: '복리 계산기' };
    if (/최저/.test(t)) return { href: '/minimum-wage/', label: '올해 최저임금' };
    if (/청년\s*(?:미래|도약|적금)|미래\s*적금|도약\s*(?:계좌|적금)/.test(t)) return { href: '/youth-savings/', label: '청년미래적금 계산기' };
    if (/장병|군\s*적금|군인\s*적금|(?:군대|병사)\s*적금|내일\s*준비/.test(t)) return { href: '/army-savings/', label: '장병내일준비적금 계산기' };
    if (/리볼빙|무이자|할부\s*(?:수수료|이자)|카드\s*할부|할부.*카드/.test(t) && !/자동차|차량|중고차|차값/.test(t)) return { href: '/installment/' + (/리볼빙/.test(t) ? '#revolving' : ''), label: /리볼빙/.test(t) ? '리볼빙과 할부 비교' : '카드 할부 수수료 계산기' };
    if (/공무원|봉급|호봉|\d\s*급(?!여)|경찰|소방|순경|교사|교원|군인|하사|중사|상사|소위|중위(?!\s*소득)|대위|병장/.test(t) && !/중위\s*소득|연금|퇴직|육아|휴직/.test(t)) return { href: '/gov-pay/' + (/경찰|소방|순경/.test(t) ? '#police' : /교사|교원/.test(t) ? '#teacher' : /군인|하사|중사|상사|소위|중위|대위/.test(t) ? '#army' : /병장/.test(t) ? '#table' : ''), label: '공무원 봉급표' };
    if (/물가|인플레|화폐\s*가치/.test(t)) return { href: '/inflation/', label: '물가 계산기' };
    if (/신용\s*카드|체크\s*카드|카드\s*(?:소득)?\s*공제/.test(t)) return { href: '/yearend/#card', label: '카드 얼마나 더 써야 공제될까' };
    if (/연납/.test(t) && !/\d{3}/.test(t)) return { href: '/car-tax/', label: '자동차세 연납 계산기' };
    if (/중도\s*상환/.test(t)) return { href: '/prepay-fee/', label: '중도상환수수료 계산기' };
    if (/더치|[nN엔]\s*빵|나눠\s*내/.test(t)) return { href: '/split/', label: '더치페이 계산기' };
    if (/평수|평형|㎡|제곱미터/.test(t) || /^\d+(\.\d+)?\s*평$/.test(t)) return { href: '/pyeong/', label: '평수 계산기' };
    if (/부가세|부가\s*가치세|공급가|간이\s*과세|일반\s*과세/.test(t)) return { href: '/vat/' + (/간이|일반\s*과세|납부/.test(t) ? '#year' : /신고|기한|언제/.test(t) ? '#due' : ''), label: '부가세 계산기' };
    if (/일할|중도\s*(?:입사|퇴사|입퇴사)|월\s*중\s*(?:입사|퇴사)|(?:입사|퇴사)(?:한|하는)?\s*달/.test(t)) return { href: '/prorate/', label: '중도 입사·퇴사 월급 계산기' };
    if (/퍼센트|할인|증감률/.test(t)) return { href: '/percent/' + (/증감/.test(t) ? '#change' : /할인/.test(t) ? '#off' : ''), label: /할인/.test(t) ? '할인가 계산기' : '퍼센트 계산기' };
    if (/순위|상위/.test(t)) return { href: '/rank/', label: '연봉 순위' };
    if (/나이|또래/.test(t)) return { href: '/age/', label: '나이대별 평균 월급' };
    if (/요율/.test(t)) return { href: '/rates/', label: '4대보험 요율표' };
    var A = amounts(t);
    var big = A.filter(function (x) { return x.unit !== '' || x.man >= 100; });
    var firstTok = big.length ? big[0] : (A.length ? A[0] : null);
    var first = firstTok ? firstTok.man : null;
    var years = pick(t, /(\d+)\s*년/), months = pick(t, /(\d+)\s*개월/), rate = pick(t, /(\d+(?:\.\d+)?)\s*(?:%|퍼|프로)/), hours = pick(t, /(?:주\s*)?(\d+)\s*시간/) || pick(t, /주\s*(\d+)/);
    if (rate == null) { var r2 = t.match(/금리\s*(\d+(?:\.\d+)?)/) || t.match(/(?:^|\s)(\d{1,2}\.\d+)(?!\s*(?:억|천|만|년|개월|시간|%))/); if (r2) rate = parseFloat(r2[1]); }
    /* 단위 없이 큰 숫자(35000000)만 원으로 보고 만원으로 바꿈 — "10억"처럼 단위가 붙은 값은 그대로 */
    var man = function (v) { return (firstTok && firstTok.unit === '' && v >= 100000) ? Math.round(v / 10000) : v; };
    /* 단위가 붙었거나 100 이상인 금액만 — "3.3%", "8.8%" 같은 요율 숫자를 금액으로 읽지 않게 */
    var bigFirst = big.length ? man(big[0].man) : null;
    if (/피부양/.test(t)) return { href: '/nhis/dependent/', label: '건강보험 피부양자 자격 판정기' };
    if (/건강보험|지역가입자|보수월액|장기요양|직장가입자/.test(t)) {
      var nhLocal = /지역|연소득|재산|프리|자영|퇴직|피부양/.test(t);
      if (bigFirst == null) return { href: '/nhis/' + (nhLocal ? '?t=local' : ''), label: nhLocal ? '지역가입자 건강보험료 계산기' : '건강보험료 계산기' };
      if (nhLocal) { var nhL = nearest(G.nhisL || [bigFirst], bigFirst); return { href: '/nhis/local/' + nhL + '/', label: '연소득 ' + fmtMan(nhL) + '원 지역가입자 건강보험료' }; }
      var nhE = nearest(G.nhisE || [bigFirst], bigFirst);
      return { href: '/nhis/employee/' + nhE + '/', label: '보수월액 ' + fmtMan(nhE) + '원 건강보험료' };
    }
    if (/장려금/.test(t)) {
      var et = /맞벌이/.test(t) ? 'dual' : /홑벌이|외벌이|배우자|자녀|아이|부양/.test(t) ? 'one' : 'single';
      var etLabel = { single: '단독', one: '홑벌이', dual: '맞벌이' }[et];
      if (!first) return { href: '/eitc/' + et + '/', label: etLabel + ' 가구 근로장려금 표' };
      var ew = nearest((G.eitc && G.eitc[et]) || [first], man(first));
      return { href: '/eitc/' + et + '/' + ew + '/', label: '총급여 ' + fmtMan(ew) + '원 ' + etLabel + ' 근로장려금' };
    }
    if (/국민연금|노령연금|연금\s*수령|연금\s*예상|연금\s*얼마/.test(t)) {
      if (!first) return { href: '/pension/', label: '국민연금 예상 수령액 계산기' };
      var pi = nearest(G.penI || [first], man(first)), py = nearest(G.penY || [20], years || 20);
      return { href: '/pension/' + pi + '/' + py + '/', label: '월 ' + fmtMan(pi) + '원 · ' + py + '년 가입 국민연금' };
    }
    if (/양도/.test(t)) {
      /* "15억 9억"처럼 억 단위가 둘이면 앞이 양도가, 뒤가 취득가 (amounts()는 연속된 억을 하나로 합치므로 따로 읽는다) */
      var eoks = [], em, ere = /(\d+(?:\.\d+)?)\s*억/g;
      while ((em = ere.exec(t))) eoks.push(Math.round(parseFloat(em[1]) * 10000));
      if (!eoks.length) eoks = big.slice(0, 2).map(function (x) { return man(x.man); });
      if (!eoks.length) return { href: '/capgain/', label: '양도소득세 계산기' };
      var cs = nearest(G.capS || [eoks[0]], eoks[0]);
      var costs = []; for (var ci = 10000; ci < cs; ci += 10000) costs.push(ci);
      if (!costs.length) return { href: '/capgain/', label: '양도소득세 계산기' };
      var cc0 = eoks.length > 1 ? nearest(costs, eoks[1]) : costs[Math.floor(costs.length / 2)];
      return { href: '/capgain/' + cs + '/' + cc0 + '/', label: '양도가 ' + fmtMan(cs) + '원 · 취득가 ' + fmtMan(cc0) + '원 양도소득세' };
    }
    if (/유지비|유지\s*비용|기름값|유류비|주유비/.test(t)) {
      if (!first) return { href: '/carcost/', label: '자동차 유지비 계산기' };
      var cv = nearest(G.carcost || [first], man(first));
      return { href: '/carcost/' + cv + '/', label: '차량가 ' + fmtMan(cv) + '원 자동차 유지비' };
    }
    if (/청약|가점|무주택/.test(t)) {
      var sh = pick(t, /무주택\s*(\d+)/), sf = pick(t, /부양(?:가족)?\s*(\d+)/);
      if (sh == null && sf == null) return { href: '/subscription/', label: '청약 가점 계산기' };
      sh = Math.max(0, Math.min(15, sh == null ? 0 : Math.round(sh))); sf = Math.max(0, Math.min(6, sf == null ? 0 : Math.round(sf)));
      return { href: '/subscription/' + sh + '-' + sf + '/', label: '무주택 ' + (sh === 0 ? '1년 미만' : sh === 15 ? '15년 이상' : sh + '년') + ' · 부양가족 ' + (sf === 6 ? '6명 이상' : sf + '명') + ' 청약 가점' };
    }
    if (/부모급여|첫만남|아동수당|양육수당|출산\s*(?:지원|장려|축하)|출생|아기|신생아/.test(t)) return { href: '/baby-benefit/', label: '출산·양육 지원금 총정리' };
    if (/육아|휴직|통상임금|출산휴가/.test(t) && !/연장|야근|야간|휴일|수당|연차/.test(t)) {
      if (!first) return { href: '/parental-leave/', label: '육아휴직 급여 계산기' };
      var pw = nearest(G.leave || [first], man(first));
      return { href: '/parental-leave/' + pw + '/', label: '통상임금 ' + fmtMan(pw) + '원 육아휴직 급여' };
    }
    if (/전기|누진|kwh/.test(t) && !/자동차|전기차|수소/.test(t)) {
      var ek = pick(t, /(\d+)\s*kwh/) || (first != null && first <= 5000 ? first : null);
      if (!ek) return { href: '/electric/', label: '전기요금 계산기' };
      var en = nearest(G.elec || [ek], ek);
      return { href: '/electric/' + en + '/', label: en.toLocaleString('ko-KR') + 'kWh 전기요금' };
    }
    if (/상속/.test(t)) {
      var two = /자녀\s*2|둘|두\s*명/.test(t), three = /자녀\s*3|셋|세\s*명/.test(t);
      var ic = /배우자|아내|남편|부부/.test(t) ? (three ? 'spouse3' : two ? 'spouse2' : 'spouse1') : (two ? 'child2' : 'child1');
      if (!first) return { href: '/inheritance-tax/' + ic + '/', label: '상속세 표' };
      var ia = nearest(G.inh || [first], man(first));
      return { href: '/inheritance-tax/' + ic + '/' + ia + '/', label: fmtMan(ia) + '원 상속세' };
    }
    if (/종합소득|종소세/.test(t)) { if (!first) return { href: '/income-tax/', label: '종합소득세 표' }; var ii = nearest(G.inc || [first], man(first)); return { href: '/income-tax/' + ii + '/', label: '소득 ' + fmtMan(ii) + '원 종합소득세' }; }
    if (/종부세|종합부동산세/.test(t)) { if (!first) return { href: '/jongbu/', label: '종부세 계산기' }; var jb = nearest(G.jongbu || [first], man(first)); return { href: '/jongbu/' + jb + '/', label: '공시가 ' + fmtMan(jb) + '원 종부세' }; }
    if (/재산세|공시가/.test(t)) { if (!first) return { href: '/property-tax/', label: '재산세 표' }; var pp = nearest(G.prop || [first], man(first)); return { href: '/property-tax/' + pp + '/', label: '공시가 ' + fmtMan(pp) + '원 재산세' }; }
    if (/자동차세|배기량|\d\s*cc/.test(t)) {
      if (/전기|수소|ev/.test(t)) return { href: '/car-tax/ev/', label: '전기차 자동차세' };
      var cc = pick(t, /(\d{3,4})\s*cc/) || (A.filter(function (x) { return x.unit === '' && x.man >= 600 && x.man <= 7000; })[0] || {}).man;
      if (!cc) return { href: '/car-tax/', label: '자동차세 표' };
      var cn = nearest(G.cars || [cc], cc);
      return { href: '/car-tax/' + cn + '/', label: cn.toLocaleString('ko-KR') + 'cc 자동차세' };
    }
    if (/ltv|담보|집값|주담대/.test(t) && !/dsr/.test(t)) { if (!first) return { href: '/ltv/', label: 'LTV 한도표' }; var lp = nearest(G.ltv || [first], man(first)); return { href: '/ltv/' + lp + '/', label: '집값 ' + fmtMan(lp) + '원 대출 한도' }; }
    if (/증여/.test(t)) {
      var rel = /배우자|아내|남편|부부/.test(t) ? 'spouse' : /손자|손녀|조부|할아버지|할머니/.test(t) ? 'grandchild' : /미성년/.test(t) ? 'minor' : /부모|아버지|어머니|엄마|아빠/.test(t) ? 'parent' : /형제|자매|친족|삼촌|이모|고모|사위|며느리/.test(t) ? 'relative' : /타인/.test(t) ? 'other' : 'child';
      if (!first) return { href: '/gift-tax/' + rel + '/', label: '증여세 표' };
      var ga = nearest(G.gift || [first], man(first));
      return { href: '/gift-tax/' + rel + '/' + ga + '/', label: fmtMan(ga) + '원 증여세' };
    }
    if (/복비|중개|수수료/.test(t)) { if (!first) return { href: '/bokbi/', label: '복비 계산표' }; var bk = nearest(G.bokbi || [first], man(first)); return { href: '/bokbi/' + bk + '/', label: fmtMan(bk) + '원 복비' }; }
    if (/취득세/.test(t)) { if (!first) return { href: '/acquisition-tax/', label: '취득세 계산표' }; var aq = nearest(G.acq || [first], man(first)); return { href: '/acquisition-tax/' + aq + '/', label: fmtMan(aq) + '원 주택 취득세' }; }
    if (/예금|예치|목돈|파킹/.test(t) && !/적금/.test(t)) { if (!first) return { href: '/deposit/', label: '예금 이자표' }; var dp = nearest(G.depP || [first], man(first)), dn = nearest(G.depN || [12], months || (years ? years * 12 : 12)); return { href: '/deposit/' + dp + '/' + dn + '/', label: fmtMan(dp) + '원 · ' + dn + '개월 예금 이자' }; }
    if (/시급|알바|아르바이트|주휴/.test(t)) {
      var w = pick(t, /시급\s*(\d+)/) || (A.filter(function (x) { return x.man >= 1000 && x.man < 100000 && !/시간/.test(x.unit); })[0] || {}).man;
      if (!w) return { href: '/hourly/', label: '알바 월급표' };
      var hh = nearest(G.hourlyH || [40], hours || 40);
      return { href: '/hourly/' + nearest(G.hourlyW || [w], w) + '/' + hh + '/', label: '시급 ' + w.toLocaleString('ko-KR') + '원 · 주 ' + hh + '시간 월급' };
    }
    if (/퇴직/.test(t)) {
      if (!first) return { href: '/retire/', label: '퇴직금표' };
      var rp = nearest(G.retireP || [first], man(first)), ry = nearest(G.retireY || [5], years || 5);
      return { href: '/retire/' + rp + '/' + ry + '/', label: '월급 ' + fmtMan(rp) + '원 · ' + ry + '년 퇴직금' };
    }
    if (/실업|구직/.test(t)) {
      if (!first) return { href: '/unemployment/', label: '실업급여표' };
      var up = nearest(G.uiP || [first], man(first)), uy = nearest(G.uiY || [5], years == null ? 5 : years);
      return { href: '/unemployment/' + up + '/' + uy + '/', label: '월급 ' + fmtMan(up) + '원 실업급여' };
    }
    if (/전세|월세|보증금/.test(t)) {
      if (!first) return { href: '/jeonse/', label: '전세 vs 월세' };
      var jd = nearest(G.jeonse || [first], man(first));
      return { href: '/jeonse/' + jd + '/', label: '전세 ' + fmtMan(jd) + '원 vs 월세' };
    }
    if (/적금|저축|예금/.test(t)) {
      if (!first) return { href: '/savings/', label: '적금 이자표' };
      var sm = nearest(G.savM || [first], man(first)), sn = nearest(G.savN || [36], months || (years ? years * 12 : 36));
      return { href: '/savings/' + sm + '/' + sn + '/', label: '월 ' + fmtMan(sm) + '원 · ' + sn + '개월 적금 이자' };
    }
    if (/모으|목표|모을/.test(t) && !/대출|빌/.test(t)) {
      var gl = A.filter(function (x) { return x.man >= 3000; })[0], sv = A.filter(function (x) { return x.man < 3000; })[0];
      var gg = nearest(G.goals || [10000], gl ? gl.man : 10000), gs = nearest(G.saveM || [100], sv ? sv.man : 100);
      return { href: '/goal/' + gg + '/' + gs + '/', label: fmtMan(gg) + '원 모으기 · 월 ' + fmtMan(gs) + '원' };
    }
    if (/자동차|차량|할부/.test(t)) {
      if (!first) return { href: '/car-loan/', label: '자동차 할부표' };
      var cp = nearest(G.carP || [first], man(first)), cn = nearest(G.carN || [60], months || (years ? years * 12 : 60));
      return { href: '/car-loan/' + cp + '/' + cn + '/', label: '차값 ' + fmtMan(cp) + '원 · ' + cn + '개월 할부' };
    }
    if (/프리|3\.3|2\.2%|8\.8|사업소득|기타소득|원천징수/.test(t)) {
      var frOther = /기타소득|8\.8|강연|원고|자문/.test(t);
      if (bigFirst == null) return { href: '/freelance/' + (frOther ? '?t=other' : ''), label: frOther ? '기타소득 8.8% 계산기' : '프리랜서 3.3% 계산기' };
      var fm = nearest(G.free || [bigFirst], bigFirst);
      return { href: '/freelance/' + fm + '/', label: fmtMan(fm) + '원 ' + (frOther ? '기타소득 8.8%' : '프리랜서 3.3%·2.2%') + ' 실수령' };
    }
    if (/연차|근속/.test(t)) {
      var ay = pick(t, /(\d+)\s*년/);
      if (ay != null) { var an = nearest(G.annualY || [1], Math.max(1, Math.min(25, Math.round(ay)))); return { href: '/annual/' + an + '/', label: '근속 ' + an + '년 연차 일수와 수당' }; }
      if (bigFirst != null) { var ap = nearest(G.annualP || [bigFirst], bigFirst); return { href: '/annual/pay/' + ap + '/', label: '월 통상임금 ' + fmtMan(ap) + '원 연차수당' }; }
      return { href: '/annual/', label: '연차·연차수당 계산기' };
    }
    if (/연장|야근|야간|휴일|수당/.test(t)) { if (!first) return { href: '/overtime/', label: '연장·야간·휴일수당표' }; var ov = nearest(G.ot || [first], man(first)); return { href: '/overtime/' + ov + '/', label: '월급 ' + fmtMan(ov) + '원 연장수당' }; }
    if (/dsr|한도|얼마까지|빌릴/.test(t)) { if (!first) return { href: '/dsr/', label: '대출 한도표' }; var dm = nearest(G.salary || [first], man(first)); return { href: '/dsr/' + dm + '/', label: '연봉 ' + fmtMan(dm) + '원 대출 한도' }; }
    var loanish = /대출|억|금리|상환|갚/.test(t) || rate != null || (first && first >= 3000 && years && years >= 10 && !/연봉|월급|실수령/.test(t));
    if (loanish && !/연봉|월급|실수령|연말/.test(t)) {
      if (!first) return { href: '/loan/', label: '대출 상환액표' };
      var la = nearest(G.loanA || [first], man(first)), ly = nearest(G.loanY || [30], years || 30);
      var rs = G.loanR || ['4.5']; var lr = rs.reduce(function (p, q) { return Math.abs(parseFloat(q) - (rate || 4.5)) < Math.abs(parseFloat(p) - (rate || 4.5)) ? q : p; });
      return { href: '/loan/' + la + '/' + ly + '/' + lr + '/', label: '대출 ' + fmtMan(la) + '원 · ' + ly + '년 · ' + lr + '% 월 상환액' };
    }
    if (/성과급|상여|보너스|인센티브/.test(t)) {
      var bm = /연봉/.test(t) ? null : (A.filter(function (x) { return x.man >= 100 && x.man < 1500; })[0] || {}).man;
      var bb = A.filter(function (x) { return x.man !== bm; })[0];
      return { href: '/bonus/' + (bm ? '?m=' + bm + (bb ? '&b=' + bb.man : '') : (first ? '?a=' + man(first) : '')), label: '성과급·상여금 실수령 계산기' };
    }
    if (/연말|환급/.test(t)) return { href: '/yearend/' + (first ? '?a=' + man(first) : ''), label: '연말정산 미리보기' };
    if (!first) return null;
    var v = man(first);
    if (/실수령|세후|손에|받으려면/.test(t) && !/연봉/.test(t)) { var nn = nearest(G.net || [v], v); return { href: '/net/' + nn + '/', label: '월 ' + fmtMan(nn) + '원 실수령하려면 연봉은' }; }
    if (/월급|월 /.test(t) || (!/연봉/.test(t) && v < 1500)) { var mm = nearest(G.monthly || [v], v); return { href: '/monthly/' + mm + '/', label: '월급 ' + fmtMan(mm) + '원 실수령액' }; }
    var sa = nearest(G.salary || [v], v);
    return { href: '/salary/' + sa + '/', label: '연봉 ' + fmtMan(sa) + '원 실수령액' };
  }
  window.donpyoSmart = parseSmart;   /* 계산기 찾기(finder.js)가 숫자가 든 말을 이걸로 읽는다 */

  var forms = document.querySelectorAll('form[data-quick]');
  Array.prototype.forEach.call(forms, function (f) {
    Array.prototype.forEach.call(f.querySelectorAll('[data-add]'), function (bt) {
      bt.addEventListener('click', function () {
        var i = f.querySelector('input'), n = Math.floor(i.value ? N.valOf(i) : N.readNum(i.placeholder).v || 0);
        n += parseInt(bt.getAttribute('data-add'), 10);
        i.value = Math.min(parseInt(f.getAttribute('data-max'), 10), Math.max(parseInt(f.getAttribute('data-min'), 10), n));
      });
    });
    /* 넣은 금액(만원)에서 실제로 열 페이지의 금액 — data-pages 가 있으면 있는 페이지 중 가장 가까운 것(가운데면 큰 쪽) */
    f.quickTarget = function (v) {
      var pages = f.getAttribute('data-pages');
      if (pages) return pages.split(',').map(Number).reduce(function (b, p) { return Math.abs(p - v) <= Math.abs(b - v) ? p : b; });
      var step = parseInt(f.getAttribute('data-step') || '100', 10);
      var min = parseInt(f.getAttribute('data-min') || '0', 10);
      var max = parseInt(f.getAttribute('data-max') || '0', 10);
      var n = Math.round(v / step) * step;
      if (min && n < min) n = min;
      if (max && n > max) n = max;
      return n;
    };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = f.querySelector('input');
      var v = Math.floor(N.valOf(input));
      if (!v) { input.focus(); return; }
      location.href = '/' + f.getAttribute('data-quick') + '/' + f.quickTarget(v) + '/';
    });
  });

  /* data-comma 칸은 치는 동안 천 단위 쉼표 — 커서가 끝에 있을 때만 고쳐 가운데를 고치는 손을 방해하지 않는다 */
  document.addEventListener('input', function (e) {
    var i = e.target;
    if (!i.hasAttribute || !i.hasAttribute('data-comma') || e.isComposing || i.selectionStart !== i.value.length) return;
    var m = i.value.replace(/,/g, '').match(/^(-?)(\d+)(\.\d*)?$/);
    if (m) i.value = m[1] + m[2].replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+$)/g, ',') + (m[3] || '');
  }, true);

  /* 숫자 칸 — 읽지 못하는 글자가 있으면 칸 아래에 알리고, '8억'처럼 적은 값은 칸을 떠날 때 그 칸의 단위로 바꿔 보여 준다 (engine/numin.mjs) */
  var isNum = function (i) { return i.matches && i.matches('input[inputmode="numeric"], input[inputmode="decimal"]'); };
  function numCheck(i) {
    var r = N.readNum(i.value, N.unitOf(i)), at = i.closest('.quick-row') || i.closest('label') || i, old = at.nextElementSibling && at.nextElementSibling.classList.contains('num-bad') ? at.nextElementSibling : at.querySelector && at.querySelector('.num-bad');
    if (!r.bad) { if (old) old.remove(); i.removeAttribute('aria-invalid'); return r; }
    i.setAttribute('aria-invalid', 'true');
    if (!old) {
      old = document.createElement('small'); old.className = 'num-bad'; old.setAttribute('role', 'status');
      if (at.tagName === 'LABEL') at.appendChild(old); else at.parentNode.insertBefore(old, at.nextSibling);
    }
    old.textContent = N.unitOf(i) > 1 ? '읽을 수 없는 값이에요. 8000이나 1억 2천처럼 적어 주세요' : '읽을 수 없는 값이에요. 숫자로 적어 주세요';
    return r;
  }
  document.addEventListener('input', function (e) { if (isNum(e.target) && !e.isComposing) numCheck(e.target); });
  document.addEventListener('change', function (e) {
    var i = e.target; if (!isNum(i)) return;
    var r = numCheck(i);
    if (r.v != null && /[조억만천백십]/.test(i.value)) i.value = r.v.toLocaleString('ko-KR', { maximumFractionDigits: 4 });
  }, true);

  /* 뒤로 가기로 돌아왔을 때 브라우저가 칸의 값만 되살리고 결과는 처음 그대로인 일이 있다 — 처음 값과 다른 칸이 있으면 다시 계산시킨다 (2026-12-26) */
  var synced = null;   /* 마지막으로 계산에 쓴 값 — 처음에는 HTML 의 기본값 */
  function resync() {
    var get = function (el) { return el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.value; };
    var put = function (el, v) { if (typeof v === 'boolean') el.checked = v; else el.value = v; };
    var first = function (el) { return el.type === 'checkbox' || el.type === 'radio' ? el.defaultChecked : el.tagName === 'SELECT' ? (Array.prototype.filter.call(el.options, function (o) { return o.defaultSelected; })[0] || el.options[0] || {}).value : el.defaultValue; };
    var fire = function (el) { ['input', 'change'].forEach(function (ev) { el.dispatchEvent(new Event(ev, { bubbles: true })); }); };
    var all = Array.prototype.slice.call(document.querySelectorAll('input:not([readonly]), select')), now = all.map(get);
    var back = all.map(function (el, i) { var o = synced && synced.filter(function (x) { return x[0] === el; })[0]; return { el: el, v: now[i], on: now[i] !== (o ? o[1] : first(el)) }; }).filter(function (x) { return x.on; });
    back.forEach(function (x) { if (get(x.el) === x.v) fire(x.el); });
    back.forEach(function (x) { if (x.el.isConnected && get(x.el) !== x.v) { put(x.el, x.v); fire(x.el); } });   /* 다른 칸을 계산하다 덮어쓴 값은 되돌린다 */
    synced = all.map(function (el) { return [el, get(el)]; });
  }
  window.addEventListener('pageshow', function (e) { if (e.persisted) return; resync(); setTimeout(resync, 300); });   /* persisted 면 화면과 계산이 함께 되살아난다 */

  /* 큰 숫자(11자 이상)가 든 타일 묶음은 좁은 화면에서 2열로 — 빌드가 놓친 동적 타일까지 */
  function wideTiles() {
    Array.prototype.forEach.call(document.querySelectorAll('.tiles:not(.tiles-wide)'), function (t) {
      var nums = t.querySelectorAll('.num');
      for (var i = 0; i < nums.length; i++) { if (nums[i].textContent.trim().length >= 11) { t.classList.add('tiles-wide'); break; } }
    });
  }
  wideTiles();
  setTimeout(wideTiles, 0);   /* live.js 등 뒤에 실행되는 스크립트가 채운 값까지 */
  document.addEventListener('input', function () { setTimeout(wideTiles, 0); });

  /* 부양가족·식대 선택은 주소에 남기지 않는다 — 이 탭에서 이 페이지에만(sessionStorage) 남긴다. live.js 의 '페이지로 →' 도 같은 자리에 적어 넘긴다.
   * 예전에 공유된 ?d=·&n= 링크는 그대로 읽고, 읽은 뒤 주소에서 지운다 (2026-12-26) */
  var PICK = 'donpyo.pick';
  window.donpyoPick = function (path, o) { try { sessionStorage.setItem(PICK, JSON.stringify({ path: path, o: o })); } catch (e) { /* 저장 못 해도 기본값으로 열린다 */ } };
  function pickOf() { try { var p = JSON.parse(sessionStorage.getItem(PICK)); return p && p.path === location.pathname && p.o || {}; } catch (e) { return {}; } }

  var groups = document.querySelectorAll('[data-variants]');
  Array.prototype.forEach.call(groups, function (g) {
    var state = {};
    var segs = g.querySelectorAll('[data-dim]');
    function apply(keep) {
      var key = Array.prototype.map.call(segs, function (s) { return state[s.getAttribute('data-dim')]; }).join('-');
      var blocks = g.querySelectorAll('[data-variant]');
      Array.prototype.forEach.call(blocks, function (b) { b.hidden = b.getAttribute('data-variant') !== key; });
      if (keep) window.donpyoPick(location.pathname, state);
    }
    var url = new URL(location.href), saved = pickOf(), old = false;
    Array.prototype.forEach.call(segs, function (s) {
      var dim = s.getAttribute('data-dim');
      var q = url.searchParams.get(dim);
      if (q !== null) { old = true; url.searchParams.delete(dim); } else q = saved[dim];
      var btns = s.querySelectorAll('button');
      var initial = null;
      Array.prototype.forEach.call(btns, function (b) { if (b.getAttribute('data-value') === q) initial = q; });
      state[dim] = initial || s.getAttribute('data-default');
      Array.prototype.forEach.call(btns, function (b) {
        b.classList.toggle('on', b.getAttribute('data-value') === state[dim]);
        b.addEventListener('click', function () {
          state[dim] = b.getAttribute('data-value');
          Array.prototype.forEach.call(btns, function (x) { x.classList.toggle('on', x === b); });
          apply(true);
        });
      });
    });
    if (old) history.replaceState(null, '', url.pathname + url.search + url.hash);
    apply(old);
  });

  /* 2-1) 복사 버튼 */
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (b) {
    b.addEventListener('click', function () {
      var el = document.querySelector(b.getAttribute('data-copy'));
      if (!el) return;
      var text = el.value || el.textContent;
      var done = function () { var t = b.textContent; b.textContent = '복사했어요'; setTimeout(function () { b.textContent = t; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { el.select && el.select(); });
      else { el.select && el.select(); }
    });
  });

  /* 3) 실수령액 카드 — 1080×1350 이미지를 만들어 공유하거나 저장 */
  var shareBtn = document.querySelector('[data-share-card]');
  if (shareBtn) {
    shareBtn.addEventListener('click', function () {
      var d = shareBtn.dataset;
      var visible = document.querySelector('[data-variant]:not([hidden]) .hero-num .num');
      var l2 = visible ? visible.textContent : d.l2;
      var draw = function () {
        var c = document.createElement('canvas');
        c.width = 1080; c.height = 1350;
        var x = c.getContext('2d');
        x.fillStyle = '#FBF8F1'; x.fillRect(0, 0, 1080, 1350);
        x.fillStyle = '#1E5C46'; x.fillRect(0, 0, 1080, 14);
        x.strokeStyle = '#E3DCCB'; x.lineWidth = 2;
        for (var i = 0; i < 14; i++) { x.beginPath(); x.moveTo(90, 300 + i * 70); x.lineTo(990, 300 + i * 70); x.stroke(); }
        x.fillStyle = '#1E5C46'; x.font = '700 44px "Gowun Batang", serif'; x.fillText('돈표', 90, 130);
        x.fillStyle = '#8A948E'; x.font = '500 26px "Noto Sans KR", sans-serif'; x.fillText('돈 계산 사전 · donpyo.com', 90, 178);
        x.fillStyle = '#17211C'; x.font = '700 64px "Gowun Batang", serif'; x.fillText(d.l1, 90, 420);
        x.fillStyle = '#5F6B64'; x.font = '500 30px "Noto Sans KR", sans-serif'; x.fillText(d.l3, 90, 480);
        x.fillStyle = '#1E5C46'; x.font = '600 150px "IBM Plex Mono", monospace'; x.fillText(l2, 90, 690);
        x.fillStyle = '#17211C'; x.font = '500 40px "Noto Sans KR", sans-serif'; x.fillText('원', 90 + measure(x, l2, '600 150px "IBM Plex Mono", monospace') + 16, 690);
        x.fillStyle = '#B8862B'; x.font = '700 36px "Noto Sans KR", sans-serif'; x.fillText(d.l4, 90, 800);
        x.fillStyle = '#8A948E'; x.font = '400 26px "Noto Sans KR", sans-serif'; x.fillText('국세청 간이세액표 · 4대보험 요율 기준 · 참고용', 90, 1230);
        x.fillStyle = '#1E5C46'; x.fillRect(90, 1270, 900, 3);
        deliver(c);
      };
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw); else draw();
    });
  }
  function measure(x, text, font) { var f = x.font; x.font = font; var w = x.measureText(text).width; x.font = f; return w; }
  function deliver(c) {
    c.toBlob(function (blob) {
      if (!blob) return;
      var file = new File([blob], 'donpyo-card.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: '돈표 실수령액 카드' }).catch(function () {});
        return;
      }
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'donpyo-card.png';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }, 'image/png');
  }
})();

/* 휴대폰에서 옆으로 잘리는 금액 표는 「4,725만」, 「12.8억」처럼 줄여 보여 준다. 누르면 원 단위로 */
(function () {
  if (window.innerWidth > 560) return;
  var NUM = /\d{1,3}(?:,\d{3})+(?![\d,]*(?:만|억))/g;
  function short(t, min) {
    return t.replace(NUM, function (x) {
      var v = +x.replace(/,/g, ''); if (v < min) return x;
      if (v >= 1e8) return (v / 1e8).toFixed(v >= 1e10 ? 0 : 2).replace(/\.?0+$/, '') + '억';
      return v >= 1e6 ? Math.round(v / 1e4).toLocaleString('en-US') + '만' : (v / 1e4).toFixed(1).replace(/\.0$/, '') + '만';
    });
  }
  function fit() { Array.prototype.forEach.call(document.querySelectorAll('.tbl:not(.cards)'), function (t) {
    var b = t.querySelector('tbody'); if (!b || b.id || t.fitted || !t.offsetParent || t.scrollWidth - t.clientWidth < 4) return; t.fitted = 1;
    var N = [], w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) if (n.parentElement.closest('td:not(:first-child)')) N.push([n, n.nodeValue]);
    var run = function (min) { N.forEach(function (x) { x[0].nodeValue = short(x[1], min); }); };
    run(1e6); if (t.scrollWidth - t.clientWidth >= 4) run(1e5);
    if (!N.some(function (x) { return x[0].nodeValue !== x[1]; })) return;
    var u = document.createElement('button'), at = t.nextElementSibling && t.nextElementSibling.className === 'tbl-more' ? t.nextElementSibling : t;
    u.type = 'button'; u.className = 'tbl-won'; u.textContent = '원 단위까지 보기';
    u.onclick = function () { N.forEach(function (x) { x[0].nodeValue = x[1]; }); u.remove(); };
    at.parentNode.insertBefore(u, at.nextSibling);
  }); }
  /* 글꼴이 늦게 들어오면 그때 넘치기도 한다 (2026-12-27) */
  fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(fit, 0); }); window.addEventListener('load', function () { fit(); setTimeout(fit, 1200); }); document.addEventListener('toggle', fit, true); document.addEventListener('click', function () { setTimeout(fit, 0); });
})();

/* 카드로 쌓인 긴 표(7줄부터)는 휴대폰에서 이름만 보이고 누르면 펼친다 */
(function () {
  if (window.innerWidth > 560) return;
  Array.prototype.forEach.call(document.querySelectorAll('.tbl.cards'), function (t) {
    var R = t.querySelectorAll('tbody tr'); if (R.length < 7) return;
    Array.prototype.forEach.call(R, function (r) {
      var h = r.firstElementChild; if (!h) return;
      r.classList.add('tap', 'shut'); h.tabIndex = 0; h.setAttribute('role', 'button'); h.setAttribute('aria-expanded', 'false');
      var go = function (e) { if (e.target.closest('a')) return; h.setAttribute('aria-expanded', String(!r.classList.toggle('shut'))); };
      h.addEventListener('click', go); h.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } });
    });
  });
})();

/* 열이 8개 넘는 표는 휴대폰에서 단추로 고른 열 근처 세 칸만 보인다 */
(function () {
  if (window.innerWidth > 560) return;
  Array.prototype.forEach.call(document.querySelectorAll('.tbl:not(.cards)'), function (t) {
    var H = t.querySelectorAll('thead th'), n = H.length - 1; if (n < 7 || t.scrollWidth - t.clientWidth < 20) return;
    var R = t.querySelectorAll('tr'), i, bad = false; for (i = 0; i < R.length; i++) if (R[i].children.length !== n + 1) bad = true; if (bad) return;
    var W = 3, box = document.createElement('div'); box.className = 'colpick'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '표에서 볼 칸 고르기');
    var B = [], show = function (k) {
      var s = Math.max(1, Math.min(k - 1, n - W + 1));
      Array.prototype.forEach.call(R, function (r) { for (var j = 1; j <= n; j++) r.children[j].hidden = j < s || j >= s + W; });
      B.forEach(function (b, j) { b.classList.toggle('on', j + 1 === k); b.setAttribute('aria-pressed', String(j + 1 === k)); });
    };
    for (i = 1; i <= n; i++) (function (k) { var b = document.createElement('button'); b.type = 'button'; b.textContent = H[k].textContent.replace(/^(주|부양가족) ?/, ''); b.addEventListener('click', function () { show(k); }); B.push(b); box.appendChild(b); })(i);
    t.parentNode.insertBefore(box, t); show(Math.ceil(n / 2)); t.scrollLeft = 0; t.classList.add('picked');
  });
})();
/* 「만원」 칸에 1억이 넘는 수를 넣으면 칸 이름 옆에 「15억」처럼 읽어 준다 (2026-12-27) */
(function () {
  var L = [];
  Array.prototype.forEach.call(document.querySelectorAll('label.ye-f'), function (l) {
    var i = l.querySelector('input[type="text"]'), n = l.querySelector('span'); if (!i || !n) return;
    var e = document.createElement('em'); e.className = 'eok'; e.setAttribute('aria-hidden', 'true'); n.appendChild(e); L.push([l, i, e]);
  });
  Array.prototype.forEach.call(document.querySelectorAll('.quick-in'), function (q) {
    var i = q.querySelector('input'), u = q.querySelector('span'); if (!i || !u || u.textContent !== '만원') return;
    var e = document.createElement('em'); e.className = 'eok'; e.setAttribute('aria-hidden', 'true'); u.insertBefore(e, u.firstChild); L.push([q, i, e]);
  });
  if (!L.length) return;
  function read() {
    L.forEach(function (x) {
      x[2].textContent = '';
      if (x[0].textContent.indexOf('만원') < 0) return;
      var v = Math.round(parseFloat(x[1].value.replace(/,/g, ''))); if (!(v >= 10000)) return;
      var r = v % 10000; x[2].textContent = Math.floor(v / 10000).toLocaleString('ko-KR') + '억' + (r ? ' ' + r.toLocaleString('ko-KR') + '만' : '');
    });
  }
  read(); document.addEventListener('input', read); document.addEventListener('click', function () { setTimeout(read, 0); }); window.addEventListener('pageshow', function () { setTimeout(read, 0); });
})();
/* 이웃 금액 줄은 지금 금액이 가운데 오게 (2026-12-27) */
Array.prototype.forEach.call(document.querySelectorAll('.chips'), function (c) { var o = c.querySelector('.chip.on'); if (o && c.scrollWidth > c.clientWidth) c.scrollLeft = o.offsetLeft - c.offsetLeft - (c.clientWidth - o.offsetWidth) / 2; });
