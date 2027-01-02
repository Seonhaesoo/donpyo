/* 허브 첫 화면 계산기 — 대출 상환·대출 한도·복비·최저임금 월급, 연봉·월급 실수령 (2026-12-26). 셈은 engine/hubview.mjs, 움직임은 src/js/hub.js · src/js/salary-year.js */
import { num, won, pct } from '../engine/fmt.mjs';
import { STRESS } from '../engine/loan.mjs';
import { loanView, rankView, ageView, leaveView, jeonseView, propView, incView, acqView, otView, saveView, carView, SAVE_KINDS, goalView, ltvView, LTV_AREAS, LTV_REG, dsrView, bokbiView, minWageView, minWageCheck, LOAN_MODES, STRESS_KINDS, BOKBI_DEALS, BOKBI_TYPES } from '../engine/hubview.mjs';

const seg = (name, items, on, label) => `<div class="seg pr-seg" role="radiogroup" aria-label="${label}">${items.map(([k, t]) => `<label><input type="radio" name="${name}" value="${k}"${k === on ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
const box = (id, label, value, unit, extra = '') => `<label class="ye-f" id="${id}-l"${extra}><span>${label}</span><div class="ev-in"><input id="${id}" type="text" inputmode="decimal"${value === '' ? ' placeholder="없으면 비워 두기"' : ` value="${value}"`}${unit === '만원' ? ' data-comma' : ''}><i>${unit}</i></div></label>`;
const picks = (forId, items) => `<div class="quick-ex quick-add" data-for="${forId}" role="group" aria-label="금액 고르기">${items.map(([v, t, on]) => `<button type="button" data-v="${v}"${on ? ' class="on"' : ''} aria-pressed="${!!on}">${t}</button>`).join('')}</div>`;
const hero = (label, value, unit, sub) => `<div class="hero" aria-live="polite"><div class="hero-label" id="hb-label">${label}</div><div class="hero-num jan-kr"><span class="num" id="hb-result">${value}</span><span class="unit" id="hb-unit">${unit}</span></div><div class="hero-sub" id="hb-sub">${sub}</div></div>`;
const wrap = (calc, form, rest) => `<div class="tx ev hb" id="hb" data-calc="${calc}"><form class="quick ye-form" id="hb-form">\n${form}</form>\n${rest}</div>`;

export function loanCalc() {
  const v = loanView({ amount: 300000000, rate: 4.5, years: 30 });
  return wrap('loan', `${box('hb-amount', '빌릴 금액', '30,000', '만원')}
${picks('hb-amount', [[5000, '5천만'], [10000, '1억'], [20000, '2억'], [30000, '3억', true], [50000, '5억']])}
<div class="ye-grid hb-3">${box('hb-years', '기간', '30', '년')}
${box('hb-rate', '금리', '4.5', '%')}
<label class="ye-f"><span>거치</span><select id="hb-grace">${[0, 1, 2, 3, 5].map((g) => `<option value="${g}">${g ? g + '년' : '없음'}</option>`).join('')}</select></label></div>
${seg('hb-mode', Object.entries(LOAN_MODES).map(([k, t]) => [k, t[0]]), 'annuity', '갚는 방식')}`,
  `${hero(v.label, num(v.value), '원', v.sub)}
<div id="hb-more"><div class="tiles tx-tiles"><div class="tile"><small>이자 합계</small><span class="num" id="hb-interest">${num(v.interest)}</span></div><div class="tile"><small>원금까지 더하면</small><span class="num" id="hb-total">${num(v.total)}</span></div></div>
<div class="hb-pic"><div class="hb-key"><b>해마다 갚는 돈</b><span><i class="s0"></i>원금</span><span><i class="s1"></i>이자 <em id="hb-share">${pct(v.share, 0)}</em></span></div><div id="hb-svg">${v.svg}</div></div>
<div class="tbl hb-cmp"><table><thead><tr><th>갚는 방식</th><th>한 달에(원)</th><th>이자 합계(원)</th></tr></thead><tbody id="hb-rows">${v.rows}</tbody></table></div>
<p class="sub ev-cap" id="hb-tip">${v.tip}</p></div>`) + `
<p class="note">금리가 끝까지 그대로라고 보고 계산했어요. 거치는 이자만 내는 기간이고 대출 기간 안에 들어갑니다. 은행이 날짜로 나눠 계산하는 방식에 따라 조금 다를 수 있어요.</p>`;
}

export function dsrCalc() {
  const v = dsrView({ income: 50000000, rate: 4.5, years: 30 });
  return wrap('dsr', `<div class="ye-grid ye-grid2">${box('hb-income', '연봉(세전)', '5,000', '만원')}
${box('hb-other', '다른 대출 상환(1년)', '', '만원').replace('없으면 비워 두기', '없으면 비움')}
${box('hb-years', '갚는 기간', '30', '년')}
${box('hb-rate', '금리', '4.5', '%')}</div>
<p class="hb-lab" id="hb-st">스트레스 금리 <small>한도를 정할 때만 더하는 금리</small></p>
${seg('hb-stress', Object.entries(STRESS_KINDS).map(([k, t]) => [k, t[0]]), 'none', '스트레스 금리')}`,
  `${hero(v.label, v.text, '', v.sub)}
<div id="hb-more"><div class="ledger jan-kr"><div class="lg-head"><h2>연봉의 40%까지</h2><span>원</span></div><div id="hb-rows">${v.rows}</div></div>
<div class="ledger jan-kr"><div class="lg-head"><h2>지역에 따라 한도가 달라요</h2></div><div id="hb-ways">${v.ways}</div></div></div>`) + `
<p class="note">스트레스 금리는 주택담보대출 변동금리 기준으로 수도권·규제지역 3.0%p, 지방 0.75%p예요(<a href="${STRESS.url}" target="_blank" rel="noopener">금융위원회 ${STRESS.checked} 발표</a>). 지방은 2027년 6월까지 그대로이고, 수도권·규제지역의 2027년 상반기 금리는 12월 말 은행연합회가 고시해요. 금리가 오래 고정될수록 덜 얹고, 실제로 내는 이자는 그대로입니다. 은행은 40%, 2금융권은 50%까지 보고, <a href="/ltv/">집값으로 정하는 한도(LTV)</a>가 더 작으면 그만큼만 나와요. 2027년부터는 1년 새 소득이 20% 넘게 올랐으면 <a href="/2027/loan/">2~3년 평균 소득</a>으로 셉니다.</p>`;
}

const two = (v, t1, t2) => `${hero(v.label, num(v.value), '원', v.sub)}
<div id="hb-more"><div class="ledger jan-kr"><div class="lg-head"><h2>${t1}</h2><span>원</span></div><div id="hb-rows">${v.rows}</div></div>
<div class="ledger jan-kr"><div class="lg-head"><h2>${t2}</h2><span>원</span></div><div id="hb-ways">${v.ways}</div></div></div>`;
export function saveCalc(kind = 'save') {
  const dep = kind === 'dep';
  return wrap('save', `${seg('hb-kind', Object.entries(SAVE_KINDS), kind, '적금인지 예금인지')}
<div class="ye-grid ye-grid2">${box('hb-amount', '<span id="hb-amount-t">' + (dep ? '한 번에 넣는 돈' : '한 달에 넣는 돈') + '</span>', dep ? '1,000' : '50', '만원')}
${box('hb-rate', '금리 (1년)', '3.5', '%')}</div>
${seg('hb-months', [['6', '6개월'], ['12', '1년'], ['24', '2년'], ['36', '3년'], ['60', '5년']], '12', '기간')}`, two(saveView({ kind, amount: dep ? 10000000 : 500000, months: 12, rate: 3.5 }), '어떻게 나온 금액인가요', '금리가 다르면'));
}
export function carCalc() {
  return wrap('car', `${box('hb-price', '차값', '3,000', '만원')}
${picks('hb-price', [[2000, '2천만'], [3000, '3천만', true], [4000, '4천만'], [5000, '5천만']])}
<div class="ye-grid ye-grid2">${box('hb-down', '먼저 내는 돈', '', '만원').replace('없으면 비워 두기', '없으면 비움')}
${box('hb-rate', '금리 (1년)', '5', '%')}</div>
${seg('hb-months', [12, 24, 36, 48, 60].map((n) => [String(n), n + '개월']), '36', '기간')}`, two(carView({ price: 30000000, months: 36, rate: 5 }), '모두 얼마를 내나요', '기간을 바꾸면')) + `
<p class="note">매달 같은 돈을 내는 방식으로 계산했어요. 취득세와 보험료는 따로예요. 금리는 회사와 신용점수마다 달라요.</p>`;
}

const tick = (id, t) => `<label class="hb-tick"><input id="${id}" type="checkbox"> ${t}</label>`;
export function acqCalc() {
  return wrap('acq', `${box('hb-price', '집값', '50,000', '만원')}
${picks('hb-price', [[30000, '3억'], [50000, '5억', true], [70000, '7억'], [90000, '9억'], [120000, '12억']])}
${seg('hb-homes', [['1', '한 채째'], ['2', '두 채째'], ['3', '세 채째'], ['4', '네 채째~']], '1', '이번에 사면 집이 몇 채')}
<div class="hb-ticks">${tick('hb-first', '생애 처음 사는 집')}${tick('hb-young', '생애 처음 · 40세 미만')}${tick('hb-large', '전용 85㎡ 넘음')}${tick('hb-reg', '조정대상지역')}</div>`, two(acqView({ price: 500000000 }), '무엇을 내나요', '몇 채째인지에 따라'));
}
export function otCalc() {
  return wrap('ot', `<div class="ye-grid ye-grid2">${box('hb-pay', '월급 (세전)', '300', '만원')}
${box('hb-ext', '연장', '20', '시간')}
${box('hb-night', '밤 10시~아침 6시', '0', '시간')}
${box('hb-hol', '휴일', '0', '시간')}</div>`, two(otView({ monthly: 3000000, ext: 20 }), '어떻게 나온 금액인가요', '한 시간에 얼마'));
}

const pic = (v, cap, t2, unit = '') => `${hero(v.label, v.text, '', v.sub)}
<div id="hb-more"><div class="hb-pic"><div class="hb-key"><b>${cap}</b></div><div id="hb-svg">${v.svg}</div></div>
<div class="ledger jan-kr"><div class="lg-head"><h2>${t2}</h2>${unit ? `<span>${unit}</span>` : ''}</div><div id="hb-ways">${v.ways}</div></div></div>`;
export function rankCalc() {
  return wrap('rank', `${box('hb-annual', '내 연봉 (세전)', '5,000', '만원')}
${picks('hb-annual', [[3000, '3천만'], [4000, '4천만'], [5000, '5천만', true], [7000, '7천만'], [10000, '1억']])}`, pic(rankView({ annual: 50000000 }), '직장인 연봉은 이렇게 퍼져 있어요', '여기까지 얼마나 남았나'));
}
export function ageCalc(groups) {
  return wrap('age', `${box('hb-pay', '내 월급 (세전)', '350', '만원')}
${seg('hb-age', groups.filter((g) => !/^(10|70)s$/.test(g.key)).map((g) => [g.key, g.label]), '30s', '나이대')}`, pic(ageView({ monthly: 3500000, key: '30s' }), '같은 나이대 월급 (만원)', '다른 나이대라면'));
}
export function leaveCalc() {
  return wrap('leave', `<div class="ye-grid ye-grid2">${box('hb-pay', '월급 (세전)', '300', '만원')}
${box('hb-days', '못 쓴 연차', '5', '일')}</div>`, two(leaveView({ monthly: 3000000, days: 5 }), '어떻게 나온 금액인가요', '며칠 남았느냐에 따라')) + `
<p class="note">월급에는 다달이 똑같이 나오는 수당도 넣으세요. 며칠이 생겼는지 모르면 <a href="/annual/">연차 개수 계산기</a>에서 볼 수 있어요.</p>`;
}
export function jeonseCalc(conv) {
  return wrap('jeonse', `${box('hb-deposit', '전세 보증금', '20,000', '만원')}
${picks('hb-deposit', [[10000, '1억'], [20000, '2억', true], [30000, '3억'], [50000, '5억']])}
<div class="ye-grid ye-grid2">${box('hb-own', '내 돈', '4,000', '만원')}
${box('hb-rate', '대출 금리', '4', '%')}
${box('hb-conv', '월세 전환율', String(conv), '%')}</div>`, two(jeonseView({ deposit: 200000000, own: 40000000, rate: 4, conv }), '전세와 월세, 한 달에', '금리가 다르면'));
}
export function propCalc() {
  return wrap('prop', `${box('hb-price', '공시가격', '30,000', '만원')}
${picks('hb-price', [[10000, '1억'], [30000, '3억', true], [50000, '5억'], [70000, '7억'], [90000, '9억']])}
${seg('hb-one', [['1', '이 집 하나'], ['0', '여러 채']], '1', '집이 몇 채인지')}`, two(propView({ price: 300000000 }), '무엇을 내나요', '몇 채인지에 따라')) + `
<p class="note">공시가격은 파는 값보다 낮아요. '부동산공시가격 알리미'에서 주소로 찾을 수 있어요.</p>`;
}
export function incCalc() {
  return wrap('inc', `<div class="ye-grid ye-grid2">${box('hb-rev', '1년 동안 번 돈', '3,000', '만원')}
${box('hb-exp', '경비로 빼는 비율', '60', '%')}</div>
<div class="hb-ticks">${tick('hb-paid', '받을 때마다 3.3%를 뗐어요').replace('type="checkbox"', 'type="checkbox" checked')}</div>`, two(incView({ revenue: 30000000, exp: 60 }), '어떻게 나온 금액인가요', '경비가 다르면')) + `
<p class="note">경비로 빼 주는 비율은 하는 일마다 달라요. 홈택스에서 업종 코드로 찾거나, 장부를 쓰면 실제로 쓴 돈을 넣으세요.</p>`;
}

export function goalCalc(from) {
  const v = goalView({ target: 100000000, monthly: 1000000, rate: 3.5, from });
  return wrap('goal', `${box('hb-target', '모을 금액', '10,000', '만원')}
${picks('hb-target', [[1000, '1천만'], [3000, '3천만'], [5000, '5천만'], [10000, '1억', true], [30000, '3억']])}
<div class="ye-grid hb-3">${box('hb-monthly', '한 달에', '100', '만원')}
${box('hb-have', '지금 있는 돈', '', '만원').replace('없으면 비워 두기', '없으면 비움')}
${box('hb-rate', '적금 금리', '3.5', '%')}</div>`,
  `${hero(v.label, v.text, '', v.sub)}
<div id="hb-more"><div class="ledger jan-kr"><div class="lg-head"><h2>어떻게 모이나</h2><span>원</span></div><div id="hb-rows">${v.rows}</div></div>
<div class="ledger jan-kr"><div class="lg-head"><h2>조금 더 모으면</h2></div><div id="hb-plus">${v.more}</div></div>
<div class="ledger jan-kr"><div class="lg-head"><h2>기간을 정해 두면</h2></div><div id="hb-ways">${v.ways}</div></div></div>`) + `
<p class="note">금리에서 이자소득세 15.4%를 떼고, 만기마다 같은 금리로 다시 넣는다고 보고 계산했어요. 넣은 금액은 저장하지 않아요.</p>`;
}

export function ltvCalc(asof) {
  const v = ltvView({ price: 900000000 });
  return wrap('ltv', `${seg('hb-area', Object.entries(LTV_AREAS), 'seoul', '지역')}
<label class="ye-f" id="hb-town-l" hidden><span>동네</span><select id="hb-town"><option value="">그 밖의 경기·인천</option><optgroup label="규제지역 15곳">${LTV_REG.map((t) => `<option>${t}</option>`).join('')}</optgroup></select></label>
${box('hb-price', '집값', '90,000', '만원')}
${picks('hb-price', [[50000, '5억'], [70000, '7억'], [90000, '9억', true], [120000, '12억'], [160000, '16억']])}
${seg('hb-first', [['0', '처음은 아니에요'], ['1', '생애 처음 사는 집']], '0', '생애 처음 사는 집인가요')}`,
  `${hero(v.label, v.text, '', v.sub)}
<div id="hb-more"><div class="ledger jan-kr"><div class="lg-head"><h2>이렇게 정해져요</h2><span>원</span></div><div id="hb-rows">${v.rows}</div></div>
<div class="ledger jan-kr"><div class="lg-head"><h2>같은 집값, 지역이 다르면</h2></div><div id="hb-ways">${v.other}</div></div></div>`) + `
<p class="note">${asof} 기준이에요. 연봉으로 정하는 <a href="/dsr/">한도(DSR)</a>가 더 작으면 그만큼만 나와요. 규제지역에서는 집이 두 채 이상이면 담보대출이 나오지 않고, 한 채면 6개월 안에 팔아야 해요.</p>`;
}

export function bokbiCalc() {
  const v = bokbiView({ price: 500000000 });
  return wrap('bokbi', `${seg('hb-deal', Object.entries(BOKBI_DEALS), 'sale', '거래')}
<div class="ye-grid hb-bk">${box('hb-price', '집값', '50,000', '만원').replace('<span>집값</span>', '<span id="hb-price-t">집값</span>')}
${box('hb-monthly', '월세', '50', '만원', ' hidden')}</div>
${picks('hb-price', [[10000, '1억'], [30000, '3억'], [50000, '5억', true], [90000, '9억'], [150000, '15억']])}
${seg('hb-type', Object.entries(BOKBI_TYPES), 'home', '건물')}`,
  `${hero(v.label, num(v.value), '원', v.sub)}
<p class="hb-cut">법으로 정한 상한이라 깎을 수 있어요. 계약서 쓰기 전에 요율부터 정하세요.</p>
<div id="hb-more"><div class="ledger jan-kr"><div class="lg-head"><h2>어떻게 계산했나</h2><span>원</span></div><div id="hb-rows">${v.rows}</div></div></div>`) + `
<p class="note">오피스텔은 부엌과 화장실이 있는 85㎡ 이하 주거용 기준이에요. 월세는 보증금에 월세 × 100을 더하고, 그 값이 5,000만원이 안 되면 × 70으로 다시 계산합니다.</p>`;
}

/* years: [[연도, 시급], ...] 앞이 지금 해 */
export function minWageCalc(years, nontax) {
  const v = minWageView({ wage: years[0][1], hours: 40, year: years[0][0], nontax });
  return wrap('minwage', `${years.length > 1 ? seg('hb-year', years.map(([y, w]) => [`${y}:${w}`, `${y}년 ${num(w)}원`]), `${years[0][0]}:${years[0][1]}`, '연도') : `<input type="radio" name="hb-year" value="${years[0][0]}:${years[0][1]}" checked hidden>`}
<label class="ye-f"><span>일주일에 몇 시간 일하나요</span><select id="hb-hours">${[40, 35, 30, 25, 20, 15, 10].map((h) => `<option value="${h}">${h}시간${h === 40 ? ' (하루 8시간, 주 5일)' : ''}</option>`).join('')}</select></label>`,
  `${hero('최저임금 월급 (세전)', num(v.monthly), '원', `<b>${v.sub}</b><br>${v.how}`)}`);
}

/* 내 월급이 최저임금에 맞는지 — 셈은 engine/hubview.mjs 의 minWageCheck, 움직임은 src/js/minwage.js */
export function minWageCheckBox(year, wage) {
  const v = minWageCheck({ base: 2000000, extra: 0, meal: 200000, hours: 40, wage });
  return `<div class="tx ev" id="mc" data-wage="${wage}"><form class="quick ye-form" id="mc-form">
<div class="ye-grid ye-grid2">${box('mc-base', '기본급 (한 달)', '200', '만원')}
${box('mc-meal', '현금으로 받는 식대', '20', '만원')}
${box('mc-extra', '매달 나오는 수당·상여', '', '만원')}
<label class="ye-f"><span>일주일에 일하는 시간</span><select id="mc-hours">${[40, 35, 30, 25, 20, 15, 10].map((h) => `<option value="${h}">${h}시간</option>`).join('')}</select></label></div></form>
<div class="ev-verdict" aria-live="polite"><b id="mc-v">${v.title}</b><span id="mc-s">${v.text}</span></div>
<p class="sub ev-cap">연장·야간·휴일수당은 빼고 넣으세요. 월급이 많아 보여도 이 수당을 빼면 모자랄 때가 있어요. 구내식당 밥처럼 돈이 아닌 것도 셈하지 않아요.</p></div>`;
}

/* 연봉·월급 허브 — 한 칸 넣으면 올해(와 다음 해) 실수령. kind: 'salary' | 'monthly' */
export function payCalc({ kind, pages, y1, y2, man, now, next, tail = '' }) {
  const sal = kind === 'salary', p = next || now, diff = next ? next.net - now.net : 0;
  return `<form class="quick tx hb-pay" id="sy-form" data-quick="${kind}" data-pages="${pages.join(',')}" data-step="${sal ? 100 : 10}" data-min="${pages[0]}" data-max="${pages[pages.length - 1]}" data-y1="${y1}" data-y2="${next ? y2 : ''}"><label for="q-${kind}">${sal ? '내 연봉' : '내 월급 (세전)'}</label><div class="quick-row"><div class="quick-in"><input id="q-${kind}" type="text" inputmode="numeric" placeholder="${man}"><span>만원</span></div></div>
<div class="quick-ex quick-add" role="group" aria-label="금액 바꾸기">${(sal ? [-100, 100, 500, 1000] : [-10, 10, 50, 100]).map((x) => `<button type="button" data-add="${x}">${x > 0 ? '+' : '−'}${Math.abs(x)}만</button>`).join('')}</div>
<p class="quick-hint" id="sy-hint" role="status" hidden></p>
<div id="sy-out" aria-live="polite"><div class="hero"><div class="hero-label">${next ? `${y2}년 1월부터 한 달에 받는 돈` : `${y1}년 한 달에 받는 돈`}</div><div class="hero-num"><span class="num" id="sy-net">${num(p.net)}</span><span class="unit">원</span></div><div class="hero-sub">${next ? `${y1}년은 <span id="sy-now">${num(now.net)}</span>원, 한 달에 <span id="sy-diff">${diff > 0 ? '+' : diff < 0 ? '−' : ''}${num(Math.abs(diff))}</span>원` : '4대보험과 세금을 뺀 금액'}</div></div>
<p class="sub hb-why"><b id="sy-gross">${sal ? `연봉 4,200만원 · 세전 월급 ${num(now.gross)}원` : `세전 월급 300만원 · 1년이면 3,600만원`}</b><br><span id="sy-why"></span>${tail}</p></div>
<div class="ye-grid ye-grid2"><label class="ye-f"><span>부양가족 (본인 포함)</span><select id="sy-dep">${[1, 2, 3, 4, 5, 6].map((d) => `<option value="${d}">${d === 1 ? '본인만' : d + '명'}</option>`).join('')}</select></label><label class="ye-f"><span>그중 8~20세 자녀</span><select id="sy-kids">${[0, 1, 2, 3].map((k) => `<option value="${k}">${k ? k + '명' : '없음'}</option>`).join('')}</select></label></div>
<div class="ye-checks"><label><input type="checkbox" id="sy-meal" checked> 비과세 식대 월 20만원</label>${sal ? '<label><input type="checkbox" id="sy-sev"> 연봉에 퇴직금 포함 (13으로 나눔)</label>' : ''}</div>
<button class="btn" type="submit">자세히 보기</button></form>`;
}
