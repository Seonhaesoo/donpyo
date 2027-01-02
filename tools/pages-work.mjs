/* 2026-12-27 많이 찾는데 없던 계산기 네 장 — 한 주제 한 쪽(숫자별 쪽은 만들지 않음)
 *  /insurance/ 4대보험 · /juhyu/ 주휴수당 · /wage/ 시급 바꾸기 · /compound/ 복리  (engine/work.mjs · src/js/work.js) */
import { RATES, YEAR, YE_YEAR as YE, MIN_WAGE_HISTORY, MONTH_HOURS, CONVERSION_CAP } from '../data/rates.mjs';
import { netPay } from '../engine/tax.mjs';
import { hometown, HOME_AREA, shift, hm, lateInterest, LATE_RATES, rentRaise, loanSwitch, marginOf, priceFor, rentYield, dayJob, heirShare, LIVING_RENT, livingAid, carBuyTax, SENIOR, baby27, shorterHours, parking, maternity, MAT_CAP, lottoTax, dayInterest, averaging, sharesFor, pensionSaving, earlyJob, workView, workTable, insuranceSplit, wageConvert, compound, doubleYears, WAGE_KINDS } from '../engine/work.mjs';
import { dailyBenefit, benefitDays } from '../engine/unemploy.mjs';
import { BUY, RENT, BUY_YEARS, govBuy, govRent, GOV_ASOF } from '../engine/govloan.mjs';
import { partTime } from '../engine/hourly.mjs';
import { FUELS, CARCOST_ASOF } from '../engine/carcost.mjs';
import { num, won, manwon } from '../engine/fmt.mjs';
import { tile, ext } from './pages-everyday.mjs';

const NY = RATES[YEAR + 1] ? YEAR + 1 : YEAR, MIN = MIN_WAGE_HISTORY[NY];
const LAW_HOL = 'https://www.law.go.kr/법령/근로기준법/제55조', LAW_SHORT = 'https://www.law.go.kr/법령/근로기준법/제18조', LAW_MIN = 'https://www.law.go.kr/법령/최저임금법시행령/제5조';

const TAX_LAW = 'https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=292829';
const field = (k, label, unit, value) => `<label class="ye-f ev-f${k === 'amount' || k === 'want' || k === 'pay' || k === 'wage' || k === 'full' ? ' wide' : ''}"><span${k === 'amount' ? ' id="wk-amount-l"' : ''}>${label}</span><span class="ev-in"><input data-k="${k}" type="text" inputmode="decimal" autocomplete="off" data-comma value="${value}"><i${k === 'amount' ? ' id="wk-amount-u"' : ''}>${unit}</i></span></label>`;
const pick = (k, label, items) => `<div class="seg ev-seg" data-k="${k}" role="group" aria-label="${label}">${items.map(([v, t, x = ''], i) => `<button type="button" data-v="${v}"${x} class="${i ? '' : 'on'}" aria-pressed="${!i}">${t}</button>`).join('')}</div>`;
const sets = (label, items) => `<div class="quick-ex quick-add" role="group" aria-label="${label}">${items.map(([t, v]) => `<button type="button" data-set="${v}">${t}</button>`).join('')}</div>`;
function box(kind, form, v) {
  const r = workView(kind, v);
  if (r.ask) throw new Error('첫 화면 예시가 비었습니다 ' + kind);
  return `<div class="tx ev" data-work="${kind}"><form class="quick ye-form">${form}</form>
<div class="hero" aria-live="polite"><div class="hero-label" id="wk-label">${r.label}</div><div class="hero-num"><span class="num" id="wk-result">${r.value}</span><span class="unit" id="wk-unit">${r.unit}</span></div><div class="hero-sub" id="wk-sub">${r.sub}</div></div>
<div class="tiles tiles-wide tx-tiles" id="wk-tiles">${r.tiles.map((t) => tile(t[0], t[1])).join('')}</div><div id="wk-table">${workTable(r)}</div></div>`;
}
const grid = (...f) => `<div class="ye-grid ye-grid2">${f.join('')}</div>`;

/* /net/ 첫 화면 — 받고 싶은 돈으로 연봉 찾기 */
export const netBox = () => box('net', grid(field('want', '한 달에 받고 싶은 돈', '만원', '300')) + sets('금액 예시', [200, 250, 350, 500].map((x) => [`${x}만`, `want=${x}`])) + pick('dep', '부양가족', [['1', '혼자'], ['2', '2명'], ['3', '3명'], ['4', '4명']]) + pick('nontax', '식대 비과세', [['200000', '식대 20만원 비과세'], ['0', '비과세 없음']]) + pick('year', '몇 년 요율', [...new Set([NY, YEAR])].map((y) => [String(y), `${y}년`])), { want: 300, dep: '1', nontax: '200000', year: String(NY) })
  + '\n<p class="note">부양가족에는 나도 들어갑니다. 2명이면 나와 한 사람이에요.</p>';

/* /2027/ 첫 칸 — 내 월급이 내년에 얼마나 달라지나 */
export const nextBox = () => box('nextyear', `<input type="hidden" data-k="year" value="${NY}">` + grid(field('pay', '지금 세전 월급', '만원', '300'), field('up', '월급이 오르는 비율', '%', '0')) + sets('인상률 예시', [['그대로', 'up=0'], ['3%', 'up=3'], ['5%', 'up=5']]) + pick('nontax', '식대 비과세', [['200000', '식대 20만원 포함'], ['0', '식대 없음']]), { pay: 300, up: 0, year: String(NY), nontax: '200000' });

/* 4대보험 계산 칸 — /insurance/ 와 /2027/rates/ 가 같이 쓴다. years 의 첫 해가 처음 고른 해 */
export const insBox = (years) => box('insurance', grid(field('pay', '세전 월급', '만원', '300')) + sets('월급 예시', [['최저임금', `pay=${MIN * MONTH_HOURS / 10000}`], ['250만', 'pay=250'], ['350만', 'pay=350'], ['500만', 'pay=500']]) + pick('nontax', '식대 비과세', [['200000', '식대 20만원 비과세'], ['0', '비과세 없음']]) + pick('year', '몇 년 요율', years.map((y) => [String(y), `${y}년`])), { pay: 300, nontax: '200000', year: String(years[0]) });
export function buildWork({ write, shell, crumb, section, table, list, ad }) {
  const scripts = ['/js/engine-w.js', '/js/work.js'];
  const years = [...new Set([NY, YEAR])].map((y) => [String(y), `${y}년`]);
  const qa = (items) => `<div class="doc wk-qa">${items.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('')}</div>`;

  { /* ---------- 4대보험 ---------- */
    const url = '/insurance/', pays = [2000000, 2500000, 3000000, 3500000, 4000000, 5000000, 7000000];
    const s = pays.map((p) => insuranceSplit({ pay: p, nontax: 200000, year: NY }));
    write(url, shell({ url, title: `4대보험 계산기 ${NY} — 내가 내는 돈, 회사가 내는 돈`, desc: `월급만 넣으면 국민연금·건강보험·장기요양·고용보험을 나와 회사 몫으로 나눠 보여 줍니다. ${NY}년 요율로 세금까지 뗀 실수령액도 함께 나옵니다.`, scripts, body: `
${crumb([['/', '홈'], [null, '4대보험']])}
<h1 class="title">4대보험 계산기</h1>
${insBox([...new Set([NY, YEAR])])}
${section(`월급별 4대보험 (${NY}년)`, '식대 20만원 비과세 · 원', table(['월급', '내 몫', '회사 몫', '실수령'], s.map((r, i) => ({ cells: [manwon(pays[i]), num(r.me), num(r.company), num(r.net)] }))))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['회사는 이만큼만 내나요', '조금 더 냅니다. 고용보험에서 고용안정·직업능력개발 몫(0.25~0.85%, 회사 크기에 따라)과 산재보험(업종마다 다름)은 회사만 내요. 회사마다 달라서 위 금액에는 넣지 않았습니다.'],
  ['월급이 많아도 국민연금은 그대로인가요', `네. 국민연금은 기준소득월액 ${manwon(RATES[NY].pensionMax)}까지만 매겨서, 그보다 많이 받아도 더 늘지 않습니다. 이 상한은 해마다 7월에 바뀝니다.`],
  ['월급날 뗀 돈과 조금 달라요', '국민연금과 건강보험은 회사가 신고한 보수로 매깁니다. 월급이 바뀐 달에는 다를 수 있고, 건강보험은 이듬해 4월에 정산합니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/guide/insurance-conditions/', title: '4대보험 가입조건', sub: '몇 시간, 며칠부터 드나' }, { href: '/rates/', title: '4대보험 요율표', sub: '2026년과 2027년 요율 나란히' }, { href: '/monthly/', title: '월급 실수령액', sub: '부양가족까지 넣어 보기' },
  { href: '/nhis/', title: '건강보험료', sub: '지역가입자라면' }, { href: '/pension/', title: '국민연금 예상 수령액', sub: '내는 만큼 얼마 받을까' }]))}
<p class="note">2027년 고용보험료율은 12월 29일 국무회의에서 정해진 1.0%로 계산했습니다. 근거는 <a href="/method/">계산 기준</a>에 있습니다.</p>` }));
  }

  { /* ---------- 주휴수당 ---------- */
    const url = '/juhyu/', H = [[5, 3], [5, 4], [5, 5], [6, 5], [8, 5]], f = (d, n) => partTime({ wage: MIN, day: d, days: n });
    write(url, shell({ url, title: `주휴수당 계산기 ${NY} — 시급과 일한 시간만 넣으면 바로`, desc: `시급, 하루 시간, 일주일에 며칠 일하는지만 넣으면 주휴수당과 주휴 포함 시급이 나옵니다. 주 15시간 조건과 ${NY}년 최저임금 ${num(MIN)}원 기준 표까지.`, scripts, body: `
${crumb([['/', '홈'], [null, '주휴수당']])}
<h1 class="title">주휴수당 계산기</h1>
${box('juhyu', grid(field('wage', '시급', '원', num(MIN)), field('day', '하루', '시간', '5'), field('days', '일주일', '일', '5')) + sets('일하는 시간 예시', [['4시간·5일', 'day=4;days=5'], ['8시간·5일', 'day=8;days=5'], ['7시간·주말 이틀', 'day=7;days=2'], ['8시간·주말 이틀', 'day=8;days=2']]), { wage: MIN, day: 5, days: 5 })}
${section('받을 수 있나요', '두 가지를 모두 채우면 돼요', `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>일주일에 15시간 이상</b><p>계약서에 정한 시간으로 봅니다. 갑자기 더 일한 시간은 넣지 않아요.</p></div></li><li><i aria-hidden="true">2</i><div><b>나오기로 한 날 모두 출근</b><p>지각이나 조퇴는 괜찮고, 하루라도 결근하면 그 주는 없습니다.</p></div></li></ol>`)}
${section('시간별 주휴수당', `시급 ${num(MIN)}원 (${NY}년 최저임금) · 원`, table(['일하는 시간', '한 주', '한 달'], H.map(([d, n]) => ({ cells: [`${d}시간·${n}일`, num(f(d, n).holiday), num(Math.round(f(d, n).holiday * 365 / 7 / 12))] }))))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['어떻게 계산하나요', '일주일 일한 시간 ÷ 40 × 8 × 시급입니다. 40시간을 넘게 일해도 8시간 치까지만 줍니다.'],
  ['작은 가게도 줘야 하나요', '네. 직원이 5명이 안 되어도 주휴수당은 줘야 합니다.'],
  ['날마다 시간이 달라요', '일주일 시간을 모두 더해 일한 날 수로 나눈 값을 「하루」에 넣으면 됩니다.'],
  ['시급에 들어 있다고 해요', '계약서에 시급과 주휴수당을 나눠 적었는지 보세요. 주휴를 뺀 시급이 최저임금보다 적으면 안 됩니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/hourly/', title: '알바 월급', sub: '야간·연장, 4대보험·3.3%까지' }, { href: '/wage/', title: '시급 계산기', sub: '월급을 시급으로 바꾸기' },
  { href: '/minimum-wage/', title: '최저임금', sub: '월급으로 얼마인지' }, { href: '/guide/weekly-holiday-pay/', title: '주휴수당 자세히', sub: '헷갈리는 경우 모음' }]))}
<p class="note">근거: ${ext(LAW_HOL, '근로기준법 제55조')}, ${ext(LAW_SHORT, '제18조')}. 한 달은 4.345주로 계산했습니다.</p>` }));
  }

  { /* ---------- 시급 바꾸기 ---------- */
    const url = '/wage/', at = (w) => wageConvert({ kind: 'hour', amount: w, day: 8, days: 5 }), W = [...new Set([MIN_WAGE_HISTORY[YEAR], MIN, 11000, 12000, 13000, 15000, 20000, 25000, 30000])].sort((a, b) => a - b);
    const ex = { hour: ['원', num(MIN)], day: ['원', '100,000'], week: ['원', '500,000'], month: ['만원', '250'], year: ['만원', '3,600'] };
    write(url, shell({ url, title: '시급 계산기 — 시급·일급·주급·월급·연봉 서로 바꾸기', desc: `시급을 월급으로, 월급이나 연봉을 시급으로 바꿔 줍니다. 주휴수당 포함 여부와 일하는 시간을 고르고, ${NY}년 최저임금 ${num(MIN)}원보다 많은지도 바로 확인하세요.`, scripts, body: `
${crumb([['/', '홈'], [null, '시급']])}
<h1 class="title">시급 계산기</h1>
${box('wage', pick('kind', '아는 금액', Object.entries(WAGE_KINDS).map(([k, t]) => [k, t, ` data-unit="${ex[k][0]}" data-ex="${ex[k][1]}"`])) + grid(field('amount', '시급', '원', num(MIN)), field('day', '하루', '시간', '8'), field('days', '일주일', '일', '5')) + pick('holiday', '주휴수당', [['1', '주휴수당 포함'], ['0', '빼고']]) + pick('year', '비교할 최저임금', years), { kind: 'hour', amount: MIN, day: 8, days: 5, holiday: '1', year: String(NY) })}
${section('시급별 월급·연봉', '하루 8시간, 주 5일, 주휴 포함 · 원', table(['시급', '월급', '연봉'], W.map((w) => ({ cells: [num(w), num(at(w).monthPay), num(at(w).yearPay)] }))))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['왜 한 달이 209시간인가요', '일하는 40시간에 주휴 8시간을 더하면 일주일 48시간입니다. 여기에 한 달 평균 4.345주를 곱하면 약 209시간이 됩니다.'],
  ['연봉을 시급으로 바꾸려면', `「연봉」을 고르고 금액을 넣으세요. 연봉 3,600만원에 하루 8시간, 주 5일이면 시급 ${won(wageConvert({ kind: 'year', amount: 36000000, day: 8, days: 5 }).hour)}입니다.`],
  ['세금을 뗀 금액인가요', '모두 떼기 전 금액입니다. 손에 쥐는 돈은 <a href="/monthly/">월급 실수령액</a>에서 볼 수 있어요.'],
  ['월급에 식대나 상여금이 있어요', '최저임금과 견줄 때는 매달 받는 상여금과 식대도 더해서 봅니다. 연장·야간수당은 빼고 넣으세요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/juhyu/', title: '주휴수당', sub: '나도 받을 수 있나' }, { href: '/hourly/', title: '알바 월급', sub: '4대보험·3.3% 뗀 돈' },
  { href: '/overtime/', title: '야근·휴일수당', sub: '한 시간 더 하면 얼마' }, { href: '/insurance/', title: '4대보험', sub: '내 몫과 회사 몫' }]))}
<p class="note">근거: ${ext(LAW_MIN, '최저임금법 시행령 제5조')}(시간급 환산), ${ext(LAW_HOL, '근로기준법 제55조')}(주휴일).</p>` }));
  }

  { /* ---------- 복리 ---------- */
    const url = '/compound/', R = [3, 5, 7, 10], Y = [5, 10, 20, 30];
    write(url, shell({ url, title: '복리 계산기 — 매달 넣는 돈까지, 몇 년 뒤 얼마가 될까', desc: '처음 넣는 돈, 매달 더 넣는 돈, 수익률, 기간을 넣으면 복리로 불어난 돈이 해마다 나옵니다. 단리와의 차이, 원금이 두 배 되는 때까지.', scripts, body: `
${crumb([['/', '홈'], [null, '복리']])}
<h1 class="title">복리 계산기</h1>
${box('compound', grid(field('base', '처음 넣는 돈', '만원', '1,000'), field('add', '매달 넣는 돈', '만원', '50'), field('rate', '1년 수익률', '%', '5'), field('years', '기간', '년', '10')) + sets('예시', [['1억 묻어 두기', 'base=10000;add=0'], ['매달 30만', 'base=0;add=30'], ['20년', 'years=20'], ['7%', 'rate=7']]) + pick('tax', '이자 세금', [['0', '세금 떼기 전'], ['1', '이자세 15.4% 떼고']]), { base: 1000, add: 50, rate: 5, years: 10, tax: '0' })}
${section('1,000만원을 묻어 두면', '달마다 이자가 붙을 때 · 세금 떼기 전 · 만원', table(['기간'].concat(R.map((r) => `${r}%`)), Y.map((y) => ({ cells: [`${y}년`].concat(R.map((r) => num(compound({ base: 1e7, rate: r, years: y }).total / 1e4))) }))))}
${section('두 배가 되려면', '72를 수익률로 나누면 대충 맞아요', table(['1년 수익률', '정확히', '72 법칙'], [2, 3, 4, 6, 8, 12].map((r) => ({ cells: [`${r}%`, doubleYears(r).toFixed(1) + '년', (72 / r).toFixed(1) + '년'] }))))}
${ad()}
${section('알아 두기', null, qa([
  ['단리와 뭐가 다른가요', '단리는 처음 넣은 돈에만 이자가 붙고, 복리는 붙은 이자에도 다시 이자가 붙습니다. 오래 둘수록 차이가 커집니다.'],
  ['은행 적금도 복리인가요', '대부분 단리입니다. 은행 적금은 <a href="/savings/">적금 이자</a>, 정기예금은 <a href="/deposit/">예금 이자</a>에서 보는 것이 맞아요.'],
  ['투자에 써도 되나요', '해마다 같은 수익이 난다고 보고 계산합니다. 실제 투자는 오르내리고 원금을 잃을 수도 있으니 어림으로만 보세요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/goal/', title: '1억 모으기', sub: '매달 얼마씩 몇 년' }, { href: '/savings/', title: '적금 이자', sub: '세금 떼고 받는 돈' },
  { href: '/deposit/', title: '예금 이자', sub: '단리와 월복리' }, { href: '/inflation/', title: '물가', sub: '그때 돈으로 얼마일까' }]))}
<p class="note">매달 초에 돈을 넣고 이자가 달마다 붙는 것으로 계산합니다(월 이율 = 1년 수익률 ÷ 12).</p>` }));
  }

  { /* ---------- 물타기 ---------- */
    const url = '/averaging/', B = { price: 50000, qty: 100, price2: 40000 };
    write(url, shell({ url, title: '물타기 계산기 — 더 사면 평단가가 얼마나 내려갈까', desc: '산 값과 수량, 지금 가격과 더 살 수량을 넣으면 새 평균 단가와 본전까지 올라야 하는 폭이 나옵니다. 원하는 평단가까지 몇 주를 더 사야 하는지 표로도 볼 수 있어요.', scripts, body: `
${crumb([['/', '홈'], [null, '물타기']])}
<h1 class="title">물타기 계산기</h1>
${box('averaging', grid(field('price', '지금 평균 단가', '원', '50,000'), field('qty', '가진 수량', '주', '100'), field('price2', '더 살 가격', '원', '40,000'), field('qty2', '더 살 수량', '주', '100')) + sets('더 살 수량 예시', [50, 100, 200, 300].map((q) => [`${q}주`, `qty2=${q}`])), { ...B, qty2: 100 })}
${section('원하는 평단가까지 몇 주', '5만원에 100주를 샀고 지금 4만원일 때', table(['바라는 평단가', '더 사야 하는 수량', '드는 돈'], [48000, 46000, 45000, 44000, 42000, 41000].map((t) => { const q = sharesFor({ ...B, target: t }); return { cells: [won(t), `${num(q)}주`, manwon(q * B.price2)] }; })))}
<p class="note">평단가를 지금 가격에 가깝게 내릴수록 필요한 돈이 빠르게 늘어납니다.</p>
${ad()}
${section('자주 묻는 것', null, qa([
  ['어떻게 계산하나요', '(지금 평단가 × 가진 수량 + 더 살 가격 × 더 살 수량) ÷ 모두 합친 수량입니다.'],
  ['코인이나 펀드도 되나요', '네. 수량에 소수점을 넣어도 계산됩니다. 1주 대신 1개로 보면 돼요.'],
  ['불타기도 되나요', '됩니다. 더 살 가격이 지금 평단가보다 높으면 평단가가 올라갑니다.'],
  ['수수료와 세금은요', '넣지 않았습니다. 팔 때 드는 수수료와 세금이 있어 실제 본전은 조금 더 높습니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/overseas-stock/', title: '해외주식 세금', sub: '250만원 넘게 벌었다면' }, { href: '/compound/', title: '복리', sub: '오래 두면 얼마가 될까' },
  { href: '/percent/', title: '퍼센트', sub: '몇 % 오르고 내렸나' }]))}
<p class="note">평단가가 내려가도 값이 더 떨어지면 손해는 커집니다. 셈만 도와주는 계산기이고, 사라거나 팔라는 뜻은 아니에요.</p>` }));
  }

  { /* ---------- 할인율 ---------- */
    const url = '/discount/';
    write(url, shell({ url, title: '할인율 계산기 — 몇 % 할인하면 얼마, 추가 할인까지', desc: '정가와 할인율을 넣으면 내는 돈과 아끼는 돈이 나옵니다. 30% 할인에 10% 추가 할인처럼 두 번 깎을 때의 진짜 할인율도 알려 줍니다.', scripts, body: `
${crumb([['/', '홈'], [null, '할인율']])}
<h1 class="title">할인율 계산기</h1>
${box('discount', grid(field('full', '정가', '원', '59,000').replace('data-k="full"', 'data-k="price"'), field('rate', '할인율', '%', '30'), field('more', '추가 할인', '%', '10')) + sets('할인율 예시', [10, 20, 30, 50, 70].map((p) => [`${p}%`, `rate=${p}`])), { price: 59000, rate: 30, more: 10 })}
${section('두 번 할인하면 진짜 몇 %', '더하는 것보다 조금 적어요', table(['첫 할인', '추가 10%', '추가 20%', '추가 30%'], [10, 20, 30, 50, 70].map((a) => ({ cells: [`${a}%`].concat([10, 20, 30].map((b) => `${Math.round((1 - (1 - a / 100) * (1 - b / 100)) * 1000) / 10}%`)) }))))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['30%에 10%를 더하면 40% 아닌가요', '아닙니다. 추가 할인은 이미 깎은 값에서 다시 깎습니다. 10만원이면 7만원이 되고, 거기서 10%인 7천원을 빼 6만 3천원이에요. 진짜 할인율은 37%입니다.'],
  ['할인율을 알고 싶어요', '(정가 − 파는 값) ÷ 정가 × 100입니다. 5만원짜리를 3만 5천원에 팔면 30% 할인이에요. <a href="/percent/">퍼센트 계산기</a>에서 두 값만 넣어도 나옵니다.'],
  ['1+1은 몇 % 할인인가요', '두 개를 다 쓴다면 50% 할인과 같습니다. 2+1은 33.3%예요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/percent/', title: '퍼센트', sub: '몇 %인지, 얼마나 올랐는지' }, { href: '/installment/', title: '카드 할부', sub: '나눠 내면 수수료가 얼마' },
  { href: '/time/', title: '시간으로 보는 물건', sub: '몇 시간 일해야 사나' }]))}` }));
  }

  { /* ---------- 연금저축·IRP ---------- */
    const url = '/irp/', f = (g, s, i) => pensionSaving({ gross: g, save: s, irp: i }).total;
    write(url, shell({ url, title: '연금저축·IRP 세액공제 계산기 — 900만원 넣으면 얼마 돌려받나', desc: `연봉과 넣은 돈만 넣으면 연말정산에서 줄어드는 세금이 나옵니다. 연금저축 600만원, IRP까지 900만원 한도와 15%·12% 공제율, 2027년 청년 우대까지.`, scripts, body: `
${crumb([['/', '홈'], ['/yearend/', '연말정산'], [null, '연금저축·IRP']])}
<h1 class="title">연금저축·IRP 세액공제 계산기</h1>
${box('irp', grid(field('pay', '연봉 (총급여)', '만원', '5,000'), field('save', '한 해 연금저축', '만원', '600'), field('irp', '한 해 IRP', '만원', '300')) + sets('예시', [['600 + 300', 'save=600;irp=300'], ['IRP만 900', 'save=0;irp=900'], ['연금저축 400', 'save=400;irp=0']]) + pick('young', '청년 우대', [['0', '해당 없음'], ['1', '2027년 청년 우대']]), { pay: 5000, save: 600, irp: 300, young: '0' })}
${section('넣은 돈별로 돌려받는 돈', '지방소득세까지 · 원', table(['넣은 돈', '연봉 5,500만 이하', '5,500만 넘으면'], [[3e6, 0], [6e6, 0], [6e6, 3e6]].map(([s, i]) => ({ cells: [i ? '연금저축 600만 + IRP 300만' : `연금저축 ${manwon(s)}`, num(f(5e7, s, i)), num(f(8e7, s, i))] }))))}
${section('이것만 기억하세요', null, `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>12월 31일까지 넣은 돈만</b><p>이번 연말정산에는 2026년에 넣은 돈만 들어가요. 2027년에 넣는 돈은 2028년 초에 돌려받습니다. 마지막 날에는 은행·증권사 마감 시간이 이를 수 있으니 하루 이틀 먼저 넣으세요.</p></div></li><li><i aria-hidden="true">2</i><div><b>연금저축은 600만원까지</b><p>그보다 많이 채우려면 나머지는 IRP에 넣어야 합니다. IRP만으로 900만원을 채워도 돼요.</p></div></li><li><i aria-hidden="true">3</i><div><b>낼 세금이 있어야 돌려받아요</b><p>1년 동안 낼 세금이 공제액보다 적으면 그만큼만 돌려받습니다. <a href="/yearend/">연말정산 미리보기</a>에서 먼저 확인하세요.</p></div></li></ol>`)}
${ad()}
${section('자주 묻는 것', null, qa([
  ['중간에 깨면 어떻게 되나요', '세금을 돌려받은 돈과 불어난 돈에 기타소득세 15%(지방소득세까지 16.5%)를 냅니다. 오래 둘 수 있는 돈만 넣는 것이 좋아요.'],
  ['2027년 청년 우대는 뭔가요', '연봉이 5,500만원을 넘어도 청년이 2027년 1월 1일부터 IRP에 넣는 돈은 12%가 아니라 15%를 공제합니다. 청년 나이는 시행령에서 정해요.'],
  ['ISA에서 옮기면 더 되나요', '만기가 된 ISA를 연금계좌로 옮기면 옮긴 돈의 10%, 300만원까지 한도가 늘어납니다. 이 계산기에는 넣지 않았어요.'],
  ['회사가 넣어 준 퇴직연금도 되나요', '아니요. 내가 따로 넣은 돈만 공제됩니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/yearend/', title: '연말정산 미리보기', sub: '카드·부양가족까지 함께' }, { href: '/wolse/', title: '월세 세액공제', sub: '월세를 낸다면' },
  { href: '/pension/', title: '국민연금', sub: '나중에 얼마 받을까' }, { href: '/2027/tax/', title: '2027년 바뀌는 세금', sub: '2027년부터 달라지는 것' }]))}
<p class="note">근거: ${ext(TAX_LAW, '소득세법')} 제59조의3·제129조, ${ext('https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=6596&cntntsId=7875', '국세청 연금계좌 세액공제')}. 종합소득이 있으면 연봉 5,500만원 대신 종합소득금액 4,500만원으로 나눕니다.</p>` }));
  }

  { /* ---------- 조기재취업수당 ---------- */
    const url = '/early-job/', d = dailyBenefit(3000000, 2026).daily;
    write(url, shell({ url, title: '조기재취업수당 계산기 — 실업급여 남기고 취업하면 얼마 받나', desc: '실업급여를 받다가 일찍 취업하면 남은 실업급여의 절반을 한 번에 받습니다. 월급과 받은 날만 넣으면 금액이 나오고, 받을 수 있는 조건과 신청 때도 정리했습니다.', scripts, body: `
${crumb([['/', '홈'], ['/unemployment/', '실업급여'], [null, '조기재취업수당']])}
<h1 class="title">조기재취업수당 계산기</h1>
${box('early', grid(field('pay', '그만두기 전 월급', '만원', '300'), field('used', '실업급여 받은 날', '일', '30')) + pick('years', '고용보험 든 기간', [['0', '1년 미만'], ['1', '1~3년'], ['3', '3~5년'], ['5', '5~10년'], ['10', '10년 이상']]).replace('class="on" aria-pressed="true">1년 미만', 'class="" aria-pressed="false">1년 미만').replace('class="" aria-pressed="false">1~3년', 'class="on" aria-pressed="true">1~3년') + pick('senior', '나이', [['0', '50세 미만'], ['1', '50세 이상·장애인']]) + pick('quit', '그만둔 해', [['2026', '2026년에 그만둠', ' data-unit=""'], ['2027', '2027년에 그만둠', ' data-unit=""']]), { pay: 300, used: 30, years: '1', senior: '0', quit: '2026' })}
${section('네 가지를 모두 채워야 해요', null, `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>실업 신고하고 14일이 지난 뒤 취업</b><p>그 전에 취업하면 받지 못합니다.</p></div></li><li><i aria-hidden="true">2</i><div><b>받을 날을 절반 이상 남기기</b><p>150일이면 75일 이상 남아 있어야 합니다. 취업한 날의 전날로 셉니다.</p></div></li><li><i aria-hidden="true">3</i><div><b>12개월 이상 계속 일하기</b><p>가게를 열었다면 12개월 이상 이어 가야 합니다.</p></div></li><li><i aria-hidden="true">4</i><div><b>12개월이 지난 뒤 신청하기</b><p>고용센터에 청구서와 재직증명서, 임금명세서를 냅니다.</p></div></li></ol>`)}
${ad()}
${section('이럴 때는 못 받아요', null, `<div class="doc"><ul>
<li>마지막에 다니던 회사나 그 회사를 넘겨받은 곳에 다시 들어갔을 때</li>
<li>실업 신고 전에 이미 채용을 약속받았을 때</li>
<li>새 직장에서 한 달 300만원 이상 받을 때 (실업급여를 2026년 10월 31일까지 신청했다면 574만원 이상)</li>
<li>공무원이 됐을 때(고용보험에 든 공무원은 빼고)</li>
<li>최근 2년 안에 조기재취업수당을 받았을 때</li>
<li>전문연구요원·산업기능요원·승선근무예비역으로 일할 때</li></ul></div>`)}
${section('기간별로 견줘 보면', `2026년에 그만둔 월급 300만원, 하루 ${won(d)} · 50세 미만 · 30일 받고 취업`, table(['고용보험', '받을 날', '조기재취업수당'], [[0, '1년 미만'], [1, '1~3년'], [3, '3~5년'], [5, '5~10년'], [10, '10년 이상']].map(([y, t]) => { const n = benefitDays(y); return { cells: [t, `${n}일`, won(earlyJob({ daily: d, days: n, left: n - 30 }).amount)] }; })))}
${section('자주 묻는 것', null, qa([
  ['65세가 넘었는데요', '그만둘 때 65세 이상이고 그 전부터 고용보험에 들어 있었다면, 6개월 이상 일할 것으로 인정되면 바로 신청할 수 있습니다.'],
  ['중간에 회사를 옮기면요', '하루도 비지 않고 이어졌는지에 따라 달라집니다. 옮기기 전에 고용센터(1350)에 물어보세요.'],
  ['절반만 주면 손해 아닌가요', '취업하지 않고 끝까지 받으면 실업급여 전부를 받습니다. 일찍 취업하면 월급에 더해 남은 실업급여의 절반을 따로 받는 셈이에요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/unemployment/', title: '실업급여', sub: '하루 얼마, 며칠 받나' }, { href: '/retire/', title: '퇴직금', sub: '그만둘 때 받는 돈' },
  { href: '/salary/', title: '연봉 실수령액', sub: '새 연봉으로 얼마 받나' }]))}
<p class="note">근거: ${ext('https://www.law.go.kr/법령/고용보험법/제64조', '고용보험법 제64조')}, 시행령 제84~86조, 시행규칙 제108·109조(${ext('https://www.easylaw.go.kr/CSA/template/hwp/csm/722/3-1-1-12/parsed/content.view.html', '생활법령정보')}). 하루 실업급여의 상한·하한은 다시 취업한 해가 아니라 그만둔 해의 것을 씁니다. 300만원 기준은 ${ext('https://www.moel.go.kr/local/jungbu/news/notice/noticeView.do?bbs_seq=20261001020', '고용노동부 고시 제2026-71호')}.</p>` }));
  }

  { /* ---------- 통상임금 ---------- */
    const url = '/ordinary-wage/', h = (m) => m / MONTH_HOURS;
    write(url, shell({ url, title: '통상임금 계산기 — 통상시급, 해고예고수당, 연차수당까지', desc: '기본급과 매달 받는 수당, 상여금을 넣으면 한 시간·하루 통상임금이 나옵니다. 야근·휴일수당 1시간 금액과 30일 치 해고예고수당도 함께 보여 줍니다.', scripts, body: `
${crumb([['/', '홈'], [null, '통상임금']])}
<h1 class="title">통상임금 계산기</h1>
${box('ordinary', grid(field('pay', '한 달 기본급', '만원', '280'), field('fixed', '매달 받는 수당', '만원', '20'), field('bonus', '1년 상여금', '만원', '0')) + sets('기본급 예시', [250, 300, 350, 400].map((p) => [`${p}만`, `pay=${p}`])), { pay: 280, fixed: 20, bonus: 0 })}
${section('넣을 것, 빼는 것', null, table(['넣어요', '빼요'], [
  { cells: ['기본급', '야근·휴일수당'] }, { cells: ['직책·직무·자격수당', '실적에 따라 달라지는 성과급'] }, { cells: ['매달 똑같이 주는 식대', '쓴 만큼 돌려주는 돈'] }, { cells: ['때마다 정해진 상여금', '회사 이익에 따라 주는 돈'] }]))}
${section('월급별 통상임금', '주 40시간 · 원', table(['한 달 통상임금', '한 시간', '하루', '해고예고수당'], [2200000, 2500000, 3000000, 3500000, 4000000, 5000000].map((m) => ({ cells: [manwon(m), num(Math.round(h(m))), num(Math.round(h(m) * 8)), num(Math.round(h(m) * 240))] }))))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['해고예고수당은 언제 받나요', '회사가 30일 전에 알리지 않고 해고하면 30일 치 통상임금을 줘야 합니다. 일한 지 3개월이 안 됐거나, 천재지변으로 문을 닫거나, 일부러 큰 손해를 끼친 경우는 빠집니다.'],
  ['직원이 5명이 안 되는 곳도 되나요', '해고예고수당은 작은 가게도 줘야 합니다. 연장·야간·휴일수당을 더 주는 규정은 5명 이상인 곳에만 적용돼요.'],
  ['다니는 사람만 주는 상여금도 넣나요', '2024년 12월 대법원 판결 뒤로는 「그날 다니는 사람에게만」이라는 조건이 붙어도 정해진 상여금이면 통상임금에 넣습니다.'],
  ['왜 209시간으로 나누나요', '주 40시간에 주휴 8시간을 더해 한 달로 바꾼 시간입니다. 주 40시간보다 적게 일하면 그만큼 줄여야 해요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/overtime/', title: '야근·휴일수당', sub: '몇 시간 더 했다면' }, { href: '/leave/', title: '연차수당', sub: '못 쓴 연차를 돈으로' },
  { href: '/retire/', title: '퇴직금', sub: '평균임금으로 계산' }, { href: '/unemployment/', title: '실업급여', sub: '해고됐다면' }]))}
<p class="note">근거: ${ext('https://www.law.go.kr/법령/근로기준법/제26조', '근로기준법 제26조')}(해고의 예고), ${ext('https://www.law.go.kr/법령/근로기준법/제56조', '제56조')}(가산수당), ${ext('https://www.law.go.kr/법령/근로기준법시행령/제6조', '시행령 제6조')}(통상임금).</p>` }));
  }

  { /* ---------- 2027년 바뀌는 세금 ---------- */
    const url = '/2027/tax/', J = 'https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=';
    const L = (h, t, b) => `<h3>${t}</h3><p>${b}${h ? ` <a href="${h[0]}">${h[1]}</a>` : ''}</p>`;
    write(url, shell({ url, title: '2027년 바뀌는 세금 — 프리랜서 2.2%, 월세 1,400만원, 근로장려금 360만원', desc: '2026년 12월 22일 공포된 세법에서 생활에 닿는 것만 골랐습니다. 프리랜서 원천징수, 월세 세액공제, 근로장려금, 부양가족 기준, 양도세, 종부세가 언제부터 얼마나 바뀌는지 한 표로 보세요.', body: `
${crumb([['/', '홈'], ['/2027/', '2027년'], [null, '바뀌는 세금']])}
<h1 class="title">2027년 바뀌는 세금</h1>
${table(['', '2026년까지', '2027년부터'], [
  ['<a href="/freelance/">프리랜서가 떼는 세금</a>', '3.3%', '<b>2.2%</b>'],
  ['<a href="/wolse/">월세 세액공제 한도</a>', '1년 1,000만원', '<b>1,400만원</b>'],
  ['<a href="/eitc/">근로장려금 최대 (맞벌이)</a>', '330만원', '<b>360만원</b>'],
  ['부양가족 소득 기준', '100만원', '<b>300만원</b>'],
  ['(월급만 받는 가족)', '총급여 500만원', '<b>750만원</b>'],
  ['<a href="/irp/">청년 IRP 공제율</a>', '12%', '<b>15%</b>'],
  ['<a href="/capgain/">10년 산 1주택 공제</a>', '250만원', '<b>2,500만원</b>'],
  ['<a href="/jongbu/">종부세 공제 (사는 집)</a>', '12억원', '<b>14억원</b>'],
  ['<a href="/sme-tax/">중소기업 청년 감면</a>', '5년', '<b>5~10년</b>'],
  ['<a href="/isa/">국내 주식 전용 ISA</a>', '없음', '<b>세금 0원</b>'],
  ['<a href="/hometown/">고향기부 20만원</a>', '14만 4천원', '<b>15만 5천원까지</b>'],
  ['<a href="/yearend/edu/">유치원생 영어·수학 학원</a>', '공제돼요', '<b>안 돼요</b>'],
  ['<a href="/yearend/home-loan/">새 집 대출 이자</a>', '공제돼요', '<b>살아야 공제</b>'],
  ['<a href="/coin-tax/">코인 세금</a>', '2027년 시작', '<b>2029년 시작</b>'],
  ['출산·입양 세액공제', '30만~70만원', '없어짐'],
  ['대중교통 카드 공제율', '40%', '15~30%'],
].map((c) => ({ cells: c })))}
${section('2027년 안에 하면 좋은 것', '12월 31일까지 · 2028년 초 연말정산에 들어가요', `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>연금저축·IRP 채우기</b><p>2027년 공제는 2027년에 넣은 돈만 됩니다. <a href="/irp/">얼마 돌려받는지 보기</a></p></div></li><li><i aria-hidden="true">2</i><div><b>고향사랑기부 10만원</b><p>10만원을 그대로 돌려받고 3만원어치 답례품도 받습니다. <a href="/hometown/">계산해 보기</a></p></div></li></ol><p class="note">결혼 세액공제(한 사람 50만원)는 2026년 12월 31일까지 혼인신고한 부부가 마지막입니다. 그때까지 신고했다면 이번 연말정산에서 받으세요.</p>`)}
${section('일하는 사람', null, `<div class="doc wk-qa">${[
  L(['/freelance/', '내 금액으로 계산'], '프리랜서는 2.2%만 떼요', '2027년 1월 1일부터 받는 돈에 적용됩니다. 12월에 한 일도 1월에 받으면 2.2%예요. 보험 모집, 방문판매, 음료품 배달, 의료보건 용역은 3.3% 그대로입니다. 미리 떼는 돈이 줄 뿐, 5월에 내는 세금이 줄지는 않습니다.'),
  L(['/wolse/', '월세 공제 계산'], '월세 공제가 커져요', '2027년에 내는 월세부터 1년 1,400만원까지 공제합니다. 청년은 연봉 8,000만원까지 17%를 공제받습니다(2029년까지).'),
  L(['/eitc/', '근로장려금 계산'], '근로장려금이 넓어져요', '최대 금액이 혼자 180만원, 홑벌이 310만원, 맞벌이 360만원으로 오릅니다. 소득 기준도 2,600만원, 3,700만원, 5,200만원으로 넓어져요. 2027년에 번 돈부터라 5월 정기 신청으로는 2028년에 받습니다.'),
  L(['/yearend/', '연말정산 미리보기'], '아르바이트하는 가족도 공제돼요', '1년 총급여 750만원 이하면 부양가족으로 넣을 수 있습니다. 이번 연말정산은 아직 500만원 기준이고, 2028년 초에 하는 연말정산부터 바뀝니다.'),
].join('')}</div>`)}
${ad()}
${section('집이 있는 사람', null, `<div class="doc wk-qa">${[
  L(['/capgain/', '양도세 계산'], '오래 산 집은 공제가 커져요', '10년 넘게 산 1세대 1주택을 30억원 이하에 팔면 기본공제가 2,500만원입니다. 양도차익 가운데 세금을 매기는 부분에서 빼 줍니다.'),
  L(['/capgain/', '중과 넣어 계산'], '다주택 중과가 잠시 내려가요', '조정대상지역 2주택은 +20%p 대신 2027년 +5%p, 2028년 +10%p입니다. 3주택 이상은 +30%p 대신 +10%p, +15%p예요. 보유기간 같은 요건은 시행령에서 정합니다.'),
  L(['/jongbu/', '올해 기준 종부세'], '종부세는 사는 집인지가 중요해져요', '살고 있는 1주택은 14억원, 살지 않으면 12억원을 빼 줍니다. 대신 공정시장가액비율이 60%에서 70% 이상으로 올라, 비싼 집은 세금이 늘 수 있습니다. 정확한 비율은 시행령에서 정해요.'),
  L(null, '새로 받는 주택담보대출은 살아야 공제돼요', '2027년부터 받는 대출은 그 집에 실제로 살아야 이자를 소득공제합니다. 이미 받은 대출은 2029년까지 예전 기준을 따릅니다.'),
].join('')}</div>`)}
${section('아직 정해지지 않은 것', '2027년 1~2월 시행령에서 나옵니다', `<div class="doc"><ul><li>월세·IRP 우대를 받는 청년의 나이</li><li>중과를 덜 내는 다주택의 보유기간</li><li>종부세 공정시장가액비율</li></ul></div>`)}
${section('함께 보기', null, list([
  { href: '/2027/', title: '2027년 달라지는 돈', sub: '최저임금·4대보험·실수령액' }, { href: '/2027/rates/', title: '2027년 4대보험 요율표', sub: '국민연금 10%' }]))}
<p class="note">근거: 2026년 12월 22일 공포된 ${ext(J + '292829', '소득세법(제22151호)')}, ${ext(J + '292831', '조세특례제한법(제22152호)')}, ${ext(J + '292835', '종합부동산세법(제22153호)')}과 각 부칙. 2026년 12월 27일에 원문을 읽고 정리했습니다.</p>` }));
  }

  { /* ---------- 출산휴가급여 ---------- */
    const url = '/maternity/';
    write(url, shell({ url, title: '출산휴가급여 계산기 — 90일 동안 정부와 회사가 주는 돈', desc: `월급과 회사 크기만 고르면 출산전후휴가 90일(이른둥이 100일, 쌍둥이 120일) 동안 정부와 회사에서 받는 돈이 나옵니다. 2027년 정부 지원은 30일에 최대 225만원입니다.`, scripts, body: `
${crumb([['/', '홈'], [null, '출산휴가급여']])}
<h1 class="title">출산휴가급여 계산기</h1>
${box('maternity', grid(field('pay', '한 달 통상임금', '만원', '300')) + sets('월급 예시', [225, 250, 300, 400, 500].map((p) => [`${p}만`, `pay=${p}`])) + pick('firm', '회사 크기', [['small', '중소기업'], ['big', '대기업']]) + pick('days', '휴가', [['90', '아기 한 명 90일'], ['100', '이른둥이 100일'], ['120', '쌍둥이 120일']]), { pay: 300, firm: 'small', days: '90' })}
${section('월급별로 받는 돈', '아기 한 명 90일 · 원', table(['한 달 월급', '90일 동안 받는 돈', '월급대로 받을 때보다'], [225, 250, 300, 350, 400, 500].map((p) => { const t = maternity({ wage: p * 1e4 }).total, d = p * 3e4 - t; return { cells: [`${p}만원`, num(t), d ? `−${num(d)}` : '같음'] }; })))}
<p class="note">중소기업이든 대기업이든 모두 더한 금액은 같습니다. 처음 60일은 월급만큼 받고, 마지막 30일은 정부가 225만원까지만 줘요.</p>
${ad()}
${section('신청하는 순서', null, `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>회사에 휴가 신청</b><p>아기를 낳은 뒤에 45일(쌍둥이는 60일)이 남도록 날짜를 잡습니다.</p></div></li><li><i aria-hidden="true">2</i><div><b>회사가 확인서 내기</b><p>출산전후휴가 확인서를 고용센터에 내 달라고 하세요.</p></div></li><li><i aria-hidden="true">3</i><div><b>고용24에서 급여 신청</b><p>중소기업은 휴가 시작 1개월 뒤부터, 대기업은 60일(쌍둥이 75일)이 지난 뒤 1개월부터 할 수 있습니다. 휴가가 끝나고 12개월이 지나면 받지 못해요.</p></div></li></ol>`)}
${section('자주 묻는 것', null, qa([
  ['누구나 받나요', '휴가가 끝나는 날까지 고용보험에 든 날을 모두 더해 180일이 넘어야 합니다. 이전 회사 기간도 더해집니다.'],
  ['중소기업인지 어떻게 아나요', '법에서는 우선지원대상기업이라고 합니다. 업종마다 직원 수 기준이 달라 회사나 고용센터(1350)에 묻는 것이 정확해요.'],
  ['배우자는 얼마나 쉬나요', '20일을 쉬고 월급을 그대로 받습니다. 중소기업이면 정부가 20일 치를 172만 2,400원까지 지원합니다(2027년).'],
  ['2026년보다 얼마나 올랐나요', '정부가 주는 돈이 30일에 220만원에서 225만원으로 올랐습니다. 90일이면 675만원, 이른둥이 100일은 750만원, 쌍둥이 120일은 900만원까지예요. 2026년에 쉬기 시작했다면 어느 금액으로 받는지 고용센터(1350)에 확인하세요.'],
  ['월급이 최저임금보다 적게 나오면요', '정부가 주는 돈은 최저임금으로 계산한 금액보다 적지 않게 줍니다. 이 계산기에는 넣지 않았어요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/parental-leave/', title: '육아휴직 급여', sub: '출산휴가 다음에 쉬면' }, { href: '/baby-benefit/', title: '출산·양육 지원금', sub: '나라에서 받는 돈' },
  { href: '/ordinary-wage/', title: '통상임금', sub: '내 통상임금 알아보기' }]))}
<p class="note">근거: ${ext('https://www.law.go.kr/법령/근로기준법/제74조', '근로기준법 제74조')}, ${ext('https://www.law.go.kr/법령/고용보험법/제76조', '고용보험법 제75·76조')}, ${ext('https://www.moel.go.kr/info/lawinfo/instruction/view.do?bbs_seq=20261201811', '출산전후휴가 급여등 상한액 고시(고용노동부고시 제2026-118호, 2026.12.30)')}.</p>` }));
  }

  { /* ---------- 로또 세금 ---------- */
    const url = '/lotto-tax/', f = (m) => lottoTax(m * 1e4);
    write(url, shell({ url, title: '로또 세금 계산기 — 당첨금에서 세금 떼고 실수령액은', desc: '당첨금을 넣으면 세금과 실제로 받는 돈이 나옵니다. 200만원까지는 세금이 없고 3억원까지 22%, 3억원을 넘는 돈은 33%입니다. 1등·2등·3등 예시와 받는 곳, 기한까지.', scripts, body: `
${crumb([['/', '홈'], [null, '로또 세금']])}
<h1 class="title">로또 세금 계산기</h1>
${box('lotto', grid(field('full', '당첨금', '만원', '200,000').replace('data-k="full"', 'data-k="win"')) + sets('당첨금 예시', [[200, '200만'], [5000, '5천만'], [30000, '3억'], [100000, '10억'], [200000, '20억'], [300000, '30억']].map(([m, t]) => [t, `win=${m}`])), { win: 200000 })}
${section('세금은 세 단계', null, table(['당첨금', '세금'], [{ cells: ['200만원까지', '<b>없음</b>'] }, { cells: ['3억원까지', '<b>22%</b> (소득세 20% + 지방소득세 2%)'] }, { cells: ['3억원을 넘는 부분', '<b>33%</b> (소득세 30% + 지방소득세 3%)'] }]))}
<p class="note">33%는 3억원을 넘는 부분에만 매깁니다. 20억원이면 3억원에는 22%, 나머지 17억원에 33%예요.</p>
${ad()}
${section('자주 묻는 것', null, qa([
  ['따로 신고해야 하나요', '아니요. 세금을 떼고 주기 때문에 5월 종합소득세 신고에도 넣지 않습니다.'],
  ['4등, 5등도 세금을 떼나요', '떼지 않습니다. 4등 5만원, 5등 5천원은 그대로 받아요.'],
  ['여러 장이 당첨되면 더해서 보나요', '한 건씩 따로 봅니다. 150만원짜리가 두 장이면 둘 다 세금이 없습니다.'],
  ['언제까지 받아야 하나요', '지급이 시작된 날부터 1년입니다. 지나면 복권기금으로 넘어가 받을 수 없어요.'],
  ['가족에게 나눠 주면요', '증여세가 붙을 수 있습니다. <a href="/gift-tax/">증여세 계산기</a>에서 얼마까지 괜찮은지 확인하세요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/gift-tax/', title: '증여세', sub: '가족에게 나눠 준다면' }, { href: '/deposit/', title: '예금 이자', sub: '맡기면 한 달에 얼마' },
  { href: '/compound/', title: '복리', sub: '오래 굴리면 얼마' }]))}
<p class="note">로또 한 장 값 1,000원을 빼고 계산했습니다. 근거: ${ext(TAX_LAW, '소득세법')} 제84조·제129조, ${ext('https://www.law.go.kr/법령/복권및복권기금법/제9조', '복권 및 복권기금법 제9조')}.</p>` }));
  }

  { /* ---------- 이자 ---------- */
    const url = '/interest/', mi = (m, r) => num(Math.round(m * 1e4 * r / 1200));
    write(url, shell({ url, title: '이자 계산기 — 원금·연이율·날짜로 하루 이자, 한 달 이자', desc: '원금과 연이율, 날수를 넣으면 이자가 바로 나옵니다. 하루 이자, 한 달 이자, 1년 이자와 세금 뗀 금액까지. 빌려준 돈의 이자나 늦게 낸 돈의 지연이자도 셀 수 있습니다.', scripts, body: `
${crumb([['/', '홈'], [null, '이자']])}
<h1 class="title">이자 계산기</h1>
${box('interest', grid(field('full', '원금', '만원', '1,000').replace('data-k="full"', 'data-k="money"'), field('rate', '연이율', '%', '5'), field('days', '날수', '일', '30')) + sets('날수 예시', [[1, '하루'], [30, '30일'], [90, '90일'], [180, '180일'], [365, '1년']].map(([d, t]) => [t, `days=${d}`])), { money: 1000, rate: 5, days: 30 })}
${section('한 달 이자표', '1년 이자를 12로 나눈 금액 · 원', table(['원금', '3%', '4%', '5%', '6%'], [1000, 3000, 5000, 10000, 20000, 30000].map((m) => ({ cells: [manwon(m * 1e4), mi(m, 3), mi(m, 4), mi(m, 5), mi(m, 6)] }))))}
${section('약속한 이자가 없을 때', '법에 정해진 이자율', table(['어떤 돈', '1년 이자율'], [{ cells: ['개인끼리 빌린 돈, 늦게 준 돈', '5%'] }, { cells: ['장사하면서 생긴 돈', '6%'] }, { cells: ['소송을 걸어 이긴 뒤 안 갚은 돈', '12%'] }, { cells: ['개인끼리 약속할 수 있는 최고', '20%'] }]) + `<p class="note">근거: ${ext('https://www.law.go.kr/법령/민법/제379조', '민법 제379조')}, ${ext('https://www.law.go.kr/법령/상법/제54조', '상법 제54조')}, ${ext('https://www.law.go.kr/법령/소송촉진등에관한특례법/제3조', '소송촉진법 제3조')}, ${ext('https://www.law.go.kr/법령/이자제한법/제2조', '이자제한법 제2조')}.</p>`)}
${section('무엇을 셈하고 싶으세요', null, list([
  { href: '/loan/', title: '대출을 매달 갚는다면', sub: '원리금균등·원금균등·만기일시' }, { href: '/deposit/', title: '한 번에 맡긴다면', sub: '예금 만기에 받는 돈' },
  { href: '/savings/', title: '매달 넣는다면', sub: '적금 만기에 받는 돈' }, { href: '/compound/', title: '이자에 이자가 붙는다면', sub: '복리로 불리기' }]))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['어떻게 계산하나요', '원금 × 연이율 × 날수 ÷ 365입니다. 1,000만원을 연 5%로 30일 빌리면 41,096원이에요.'],
  ['낸 이자로 금리를 알고 싶어요', '이자 ÷ 원금 × 365 ÷ 날수 × 100입니다. 1,000만원을 30일 쓰고 5만원을 냈다면 연 6.08%예요.'],
  ['개인끼리 빌려줄 때 이자는 얼마까지 되나요', `연 20%까지입니다. 넘게 받기로 했다면 넘는 부분은 무효예요. ${ext('https://www.law.go.kr/법령/이자제한법', '이자제한법')}에 있습니다.`],
  ['세금 15.4%는 무엇인가요', '은행 예금 이자를 받을 때 떼는 세금입니다. 개인에게 빌려주고 받은 이자는 27.5%(소득세 25%와 지방소득세)를 떼므로 다릅니다.'],
]))}
<p class="note">이자에 이자가 붙지 않는 단리로 셌습니다. 은행마다 날수를 세는 법이나 원 아래를 버리는 법이 조금 달라 몇 원 차이가 날 수 있어요.</p>` }));
  }

  /* ---------- 정부 대출 세 쪽 (주택도시기금) ---------- */
  const NH = 'https://nhuf.molit.go.kr/FP/FP05/', nh = (p, t) => ext(NH + p, t);
  const band = (T, i) => `${manwon(T.inc[i] * 1e4)}까지`;
  const buyTable = (k) => table(['한 해 버는 돈', '10년', '15년', '20년', '30년'], BUY[k].rate.map((r, i) => ({ cells: [band(BUY[k], i)].concat(r.map((x) => `${x.toFixed(2)}%`)) })));
  const F1 = (label, value) => field('price', label, '만원', value);
  const area = pick('area', '집이 있는 곳', [['metro', '수도권·규제지역'], ['local', '지방']]), kids = pick('kids', '아이', [['0', '아이 없음'], ['1', '1명'], ['2', '2명'], ['3', '3명 이상']]);
  const loanYears = pick('years', '갚는 기간', [['30', '30년'], ['20', '20년'], ['15', '15년'], ['10', '10년']]);
  const asof = `<p class="note">${GOV_ASOF}에 주택도시기금 누리집에서 확인한 금리와 조건입니다. 실제 금리와 한도는 은행 심사에서 정해집니다.`;
  {
    const url = '/didimdol/';
    write(url, shell({ url, title: '디딤돌대출 계산기 — 내 금리, 한도, 매달 갚는 돈', desc: '한 해 버는 돈과 집값을 넣으면 디딤돌대출 금리와 빌릴 수 있는 돈, 매달 갚는 돈이 나옵니다. 일반·생애최초·신혼부부, 아이 수에 따른 금리 할인까지 반영합니다.', scripts, body: `
${crumb([['/', '홈'], ['/loan/', '대출'], [null, '디딤돌대출']])}
<h1 class="title">디딤돌대출 계산기</h1>
${box('didimdol', grid(field('inc', '부부가 한 해 버는 돈', '만원', '5,000'), F1('집값', '40,000'), field('want', '빌릴 돈 (비우면 한도)', '만원', '20,000')) + pick('kind', '종류', [['basic', '일반', ' data-unit=""'], ['couple', '신혼 + 생애최초', ' data-unit=""']]) + pick('first', '처음 사는 집', [['0', '산 적 있음'], ['1', '처음 사는 집']]) + kids + area + loanYears, { inc: 5000, price: 40000, want: 20000, kind: 'basic', first: '0', kids: '0', area: 'metro', years: '30' })}
${section('누가 받을 수 있나', '집이 없는 세대주 · 부부 재산 5억 1,100만원까지', table(['', '한 해 버는 돈', '집값', '최대'], [
  { cells: ['일반', '6,000만원까지', '5억원', '2억원'] }, { cells: ['처음 사는 집', '7,000만원까지', '5억원', '2억 4,000만원'] }, { cells: ['아이 둘 이상', '7,000만원까지', '6억원', '3억 2,000만원'] }, { cells: ['신혼부부', '8,500만원까지', '6억원', '3억 2,000만원'] }]))}
<p class="note">집 크기는 전용 85㎡까지입니다(수도권이 아닌 읍·면은 100㎡). 서른 살이 넘은 미혼 혼자라면 60㎡·3억원짜리 집까지, 1억 5,000만원(처음 사는 집은 2억원)까지만 됩니다.</p>
${section('기본 금리', '일반 · 1년에 버는 돈과 갚는 기간으로 정해요', buyTable('basic'))}
${section('신혼부부가 처음 집을 살 때', '신혼부부 전용 구입자금', buyTable('couple'))}
${ad()}
${section('금리를 더 낮추려면', null, table(['해당하면', '낮아지는 금리'], [{ cells: ['지방에 있는 집', '0.2%p'] }, { cells: ['아이 1명 · 2명 · 3명 이상', '0.3 · 0.5 · 0.7%p'] }, { cells: ['처음 사는 집, 신혼, 장애인·다문화 가구', '0.2%p'] }, { cells: ['청약통장 5년 · 10년 · 15년 이상', '0.3 · 0.4 · 0.5%p'] }, { cells: ['전자계약 (2026년 12월 31일 접수분까지)', '0.1%p'] }]))}
<p class="note">아이·처음 사는 집·신혼 할인은 하나만 고릅니다. 모두 더해도 0.5%p(아이 셋 이상은 0.7%p)까지, 금리는 연 1.5% 아래로 내려가지 않아요. 할인은 대부분 5년 동안입니다. 계산기는 지방, 아이, 처음 사는 집만 넣고 청약통장과 전자계약은 넣지 않았습니다.</p>
${section('자주 묻는 것', null, qa([
  ['계산기 금리는 고정금리인가요', '변동금리입니다. 5년마다 바뀌는 금리를 고르면 0.1%p, 10년 고정은 0.2%p, 끝까지 고정은 0.3%p가 더해집니다.'],
  ['언제 신청하나요', '집 명의를 옮기기 전에 신청합니다. 이미 옮겼다면 접수한 날부터 3개월 안에 하면 돼요.'],
  ['산 집에 꼭 들어가 살아야 하나요', '네. 대출받고 1개월 안에 전입해서 2년 이상 살아야 합니다. 어기면 대출금을 갚아야 해요.'],
  ['신혼인데 둘이 합쳐 8,500만원이 넘어요', '신청하는 한 사람이 6,000만원 이하로 번다면 받을 수 있습니다. 금리는 가장 높은 구간에 0.3%p를 더해요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/newborn-loan/', title: '신생아 특례대출', sub: '2년 안에 아기를 낳았다면' }, { href: '/dsr/', title: '은행 대출 한도', sub: '연봉으로 얼마까지' },
  { href: '/acquisition-tax/', title: '취득세', sub: '집 살 때 내는 세금' }, { href: '/subscription/', title: '청약 가점', sub: '내 점수는' }]))}
${asof} 근거: ${nh('FP0503/FP05030101.jsp', '내집마련 디딤돌대출')}, ${nh('FP0503/FP05030601.jsp', '신혼부부 전용 구입자금')}.</p>` }));
  }
  {
    const url = '/newborn-loan/', T = RENT.baby;
    write(url, shell({ url, title: '신생아 특례대출 계산기 — 금리 1.8%부터, 내 조건이면 얼마', desc: '2년 안에 아기를 낳았다면 받을 수 있는 신생아 특례대출. 부부 소득과 집값을 넣으면 금리와 한도, 매달 갚는 돈이 나옵니다. 맞벌이 2억원까지 되는 소득 기준과 전세 금리표까지.', scripts, body: `
${crumb([['/', '홈'], ['/loan/', '대출'], [null, '신생아 특례대출']])}
<h1 class="title">신생아 특례대출 계산기</h1>
${box('newborn', grid(field('inc', '부부가 한 해 버는 돈', '만원', '8,000'), F1('집값', '60,000'), field('want', '빌릴 돈 (비우면 한도)', '만원', '30,000')) + pick('dual', '맞벌이', [['1', '맞벌이'], ['0', '외벌이']]) + pick('first', '처음 사는 집', [['1', '처음 사는 집'], ['0', '산 적 있음']]) + area + loanYears, { inc: 8000, price: 60000, want: 30000, dual: '1', first: '1', area: 'metro', years: '30' })}
${section('조건 네 가지', null, table(['', '집을 살 때', '전세를 얻을 때'], [
  { cells: ['아기', '신청일 기준 2년 안 출산', '같음'] }, { cells: ['부부 소득', '1억 3,000만원<br>(맞벌이 2억원)', '같음'] }, { cells: ['부부 재산', '5억 1,100만원', '3억 4,500만원'] }, { cells: ['집', '9억원까지', '수도권 5억원<br>지방 4억원'] }, { cells: ['최대', '4억원', '2억 4,000만원'] }]))}
<p class="note">2023년 1월 1일 뒤에 태어난 아기부터입니다. 배 속 아기는 안 되고, 입양한 아이는 됩니다. 맞벌이라도 한 사람이 1억 3,000만원을 넘게 벌면 안 돼요.</p>
${section('집 살 때 금리', '처음 5년 동안', buyTable('baby'))}
${ad()}
${section('전세 얻을 때 금리', '처음 4년 동안 · 보증금에 따라', table(['한 해 버는 돈', '5천만까지', '1억까지', '1.5억까지', '더 크면'], T.rate.map((r, i) => ({ cells: [band(T, i)].concat(r.map((x) => `${x.toFixed(2)}%`)) }))))}
<p class="note">지방 집은 0.2%p 낮습니다. 1억 3,000만원이 넘는 줄은 맞벌이만 해당돼요. 전세 이자는 <a href="/beotimmok/">버팀목 계산기</a>에서 「신생아」를 고르면 나옵니다.</p>
${section('자주 묻는 것', null, qa([
  ['5년이 지나면 금리가 오르나요', '오릅니다. 부부 소득이 8,500만원 이하면 신혼부부 디딤돌 수준으로, 넘으면 은행 주택담보대출 금리를 기준으로 다시 정해요.'],
  ['아이를 또 낳으면요', '한 명마다 낮은 금리를 5년 더 받고(가장 길게 20년), 금리도 0.2%p 낮아집니다.'],
  ['이미 집이 있는데 갈아탈 수 있나요', '1주택자는 지금 있는 주택담보대출을 갈아탈 때만 됩니다.'],
  ['결혼하지 않아도 되나요', '됩니다. 혼인신고를 안 했다면 아기 부모 두 사람의 소득을 더해서 봅니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/didimdol/', title: '디딤돌대출', sub: '출산 2년이 지났다면' }, { href: '/baby-benefit/', title: '출산·양육 지원금', sub: '나라에서 받는 돈' },
  { href: '/parental-leave/', title: '육아휴직 급여', sub: '쉬는 동안 받는 돈' }, { href: '/acquisition-tax/', title: '취득세', sub: '집 살 때 내는 세금' }]))}
${asof} 근거: ${nh('FP0503/FP05030801.jsp', '신생아 특례 디딤돌대출')}, ${nh('FP0502/FP05021401.jsp', '신생아 특례 버팀목대출')}.</p>` }));
  }
  {
    const url = '/beotimmok/', T = RENT.basic;
    write(url, shell({ url, title: '버팀목 전세대출 계산기 — 청년·신혼 금리와 한 달 이자', desc: '한 해 버는 돈과 전세 보증금을 넣으면 버팀목 전세대출 금리와 한도, 한 달 이자가 나옵니다. 일반·청년·신혼부부·신생아 특례를 한 번에 비교하세요.', scripts, body: `
${crumb([['/', '홈'], ['/loan/', '대출'], [null, '버팀목 전세대출']])}
<h1 class="title">버팀목 전세대출 계산기</h1>
${box('beotimmok', grid(field('inc', '부부가 한 해 버는 돈', '만원', '3,500'), F1('전세 보증금', '20,000'), field('want', '빌릴 돈 (비우면 한도)', '만원', '10,000')) + pick('kind', '종류', [['young', '청년', ' data-unit=""'], ['basic', '일반', ' data-unit=""'], ['couple', '신혼', ' data-unit=""'], ['baby', '신생아', ' data-unit=""']]) + kids + area.replace('수도권·규제지역', '수도권'), { inc: 3500, price: 20000, want: 10000, kind: 'young', kids: '0', area: 'metro' })}
${section('나는 어디에 들어갈까', '집이 없는 세대주 · 재산 3억 4,500만원까지', table(['', '한 해 버는 돈', '보증금', '최대'], [
  { cells: ['청년<br>만 19~34세', '5,000만원', '3억원', '1억 5,000만원'] }, { cells: ['일반', '5,000만원', '수도권 3억<br>지방 2억', '수도권 1억 2,000만<br>지방 8,000만'] }, { cells: ['신혼<br>결혼 7년 안', '7,500만원', '수도권 4억<br>지방 3억', '수도권 2억 5,000만<br>지방 1억 6,000만'] }, { cells: ['신생아<br>출산 2년 안', '1억 3,000만원<br>맞벌이 2억', '수도권 5억<br>지방 4억', '2억 4,000만원'] }]))}
<p class="note">보증금의 80%(일반은 70%)까지만 빌려줍니다. 만 25세가 안 된 혼자 사는 세대주는 60㎡ 집에 1억 2,000만원까지예요. 아이가 둘 이상이면 일반도 신혼과 같은 한도를 받습니다.</p>
${section('일반 금리', '보증금에 따라', table(['한 해 버는 돈', '5천만까지', '1억까지', '더 크면'], T.rate.map((r, i) => ({ cells: [band(T, i)].concat(r.slice(0, 3).map((x) => `${x.toFixed(1)}%`)) }))))}
${section('청년·신혼 금리', null, table(['한 해 버는 돈', '청년', '신혼'], T.inc.map((_, i) => ({ cells: [band(T, i), `${RENT.young.rate[i][0].toFixed(1)}%`, `${RENT.couple.rate[i][0].toFixed(1)}~${RENT.couple.rate[i][3].toFixed(1)}%`] }))))}
${ad()}
${section('금리를 더 낮추려면', null, table(['해당하면', '낮아지는 금리'], [{ cells: ['지방에 있는 집', '0.2%p'] }, { cells: ['아이 1명 · 2명 · 3명 이상', '0.3 · 0.5 · 0.7%p'] }, { cells: ['중소기업에 다니는 청년', '0.3%p (4년)'] }, { cells: ['만 25세 미만 혼자 사는 세대주', '0.3%p (4년)'] }, { cells: ['한도의 30%까지만 빌릴 때', '0.2%p (4년)'] }]))}
<p class="note">모두 더해도 0.5%p까지입니다(아이 셋 이상 0.7%p, 기초생활수급·차상위·한부모 가구 1.0%p). 금리는 연 1.0% 아래로 내려가지 않아요. 계산기는 지방과 아이만 넣었습니다.</p>
${section('자주 묻는 것', null, qa([
  ['언제 신청하나요', '계약하고 보증금의 5% 이상을 낸 뒤, 잔금을 치른 날과 전입한 날 가운데 빠른 날부터 3개월 안에 합니다.'],
  ['얼마나 오래 쓸 수 있나요', '2년씩 늘려 가장 길게 10년입니다. 신생아 특례는 12년이에요. 그때 미성년 아이가 있으면 한 명마다 2년씩 더 늘어납니다.'],
  ['원금은 언제 갚나요', '이자만 내다가 끝날 때 한꺼번에 갚는 방식이 많습니다. 조금씩 나눠 갚는 방식도 고를 수 있어요.'],
  ['혼자 사는데 부부 소득은 뭘 넣나요', '내 소득만 넣으면 됩니다. 결혼했거나 곧 할 예정이면 두 사람을 더하세요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/jeonse/', title: '전월세 전환', sub: '전세와 월세, 어느 쪽이 싼가' }, { href: '/bokbi/', title: '부동산 복비', sub: '전세 계약 중개비' },
  { href: '/newborn-loan/', title: '신생아 특례대출', sub: '2년 안에 아기를 낳았다면' }, { href: '/wolse/', title: '월세 세액공제', sub: '월세라면 연말정산에서' }]))}
${asof} 근거: ${nh('FP0502/FP05020101.jsp', '버팀목 전세자금')}, ${nh('FP0502/FP05020301.jsp', '청년 전용')}, ${nh('FP0502/FP05020401.jsp', '신혼부부 전용')}, ${nh('FP0502/FP05021401.jsp', '신생아 특례')}.</p>` }));
  }

  { /* ---------- 파킹통장 ---------- */
    const url = '/parking/', n = (m, r) => num(Math.round(parking({ money: m * 1e4, rate: r, days: 30 }).net));
    write(url, shell({ url, title: '파킹통장 이자 계산기 — 하루 이자, 한 달 이자 얼마', desc: '맡긴 돈과 금리를 넣으면 파킹통장·CMA 이자가 하루, 한 달, 1년으로 나옵니다. 얼마까지만 높은 금리를 주는 통장도 두 금리를 넣어 진짜 금리를 알 수 있어요.', scripts, body: `
${crumb([['/', '홈'], [null, '파킹통장 이자']])}
<h1 class="title">파킹통장 이자 계산기</h1>
${box('parking', grid(field('money', '맡긴 돈', '만원', '1,000'), field('rate', '금리 (연)', '%', '2.5'), field('cap', '이 금리를 주는 한도', '만원', '').replace('value=""', 'value="" placeholder="없으면 비움"'), field('rate2', '넘는 돈의 금리', '%', '').replace('value=""', 'value="" placeholder="없으면 비움"')) + sets('맡긴 돈 예시', [[100, '100만'], [500, '500만'], [1000, '1천만'], [3000, '3천만'], [5000, '5천만']].map(([m, t]) => [t, `money=${m}`])), { money: 1000, rate: 2.5 })}
${section('한 달 이자표', '30일 · 세금 15.4% 뗀 금액 · 원', table(['맡긴 돈', '연 2%', '연 2.5%', '연 3%'], [100, 500, 1000, 3000, 5000, 10000].map((m) => ({ cells: [manwon(m * 1e4), n(m, 2), n(m, 2.5), n(m, 3)] }))))}
${ad()}
${section('고를 때 볼 것', null, `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>높은 금리를 얼마까지 주나</b><p>「최고 연 5%」라도 50만원까지만 주는 통장이 있습니다. 한도와 넘는 돈의 금리를 함께 넣어 보세요.</p></div></li><li><i aria-hidden="true">2</i><div><b>조건이 붙나</b><p>급여 이체나 카드 사용을 해야 주는 금리는 빼고 넣어야 맞습니다.</p></div></li><li><i aria-hidden="true">3</i><div><b>보호받는 돈인가</b><p>은행과 저축은행 통장은 한 곳에서 원금과 이자를 더해 1억원까지 보호됩니다. 증권사 CMA는 종류에 따라 보호되지 않아요.</p></div></li></ol>`)}
${section('자주 묻는 것', null, qa([
  ['이자가 매일 붙나요', '하루마다 남은 돈으로 이자를 셉니다. 통장에 들어오는 날은 매일이나 한 달에 한 번으로 상품마다 달라요.'],
  ['정기예금과 뭐가 다른가요', '파킹통장은 언제든 꺼낼 수 있고 금리가 바뀝니다. 오래 안 쓸 돈이면 금리가 정해진 <a href="/deposit/">정기예금</a>과 비교해 보세요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/deposit/', title: '예금 이자', sub: '한 번에 맡기면' }, { href: '/savings/', title: '적금 이자', sub: '매달 넣으면' },
  { href: '/compound/', title: '복리', sub: '오래 두면' }, { href: '/goal/', title: '1억 모으기', sub: '몇 년 걸릴까' }]))}
<p class="note">1년을 365일로 셌습니다. 이자에 붙는 이자는 넣지 않아 실제로는 조금 더 받을 수 있어요.</p>` }));
  }

  { /* ---------- 육아기 근로시간 단축 ---------- */
    const url = '/shorter-hours/', t = (w, h) => num(Math.round(shorterHours({ wage: w * 1e4, after: h }).total));
    write(url, shell({ url, title: '육아기 근로시간 단축 급여 계산기 — 줄여 일하면 월급은 얼마', desc: '월급과 줄인 시간을 넣으면 회사 월급과 정부 지원금을 더해 한 달에 얼마 받는지 나옵니다. 매주 처음 10시간은 월급 100%(250만원까지) 기준, 2027년에도 같은 금액입니다.', scripts, body: `
${crumb([['/', '홈'], ['/parental-leave/', '육아휴직'], [null, '육아기 단축']])}
<h1 class="title">육아기 근로시간 단축 급여</h1>
${box('shorter', grid(field('pay', '한 달 통상임금', '만원', '300'), field('before', '지금 일주일', '시간', '40'), field('after', '줄인 뒤 일주일', '시간', '30')) + sets('줄인 뒤 시간', [35, 30, 25, 20, 15].map((h) => [`${h}시간`, `after=${h}`])), { pay: 300, before: 40, after: 30 })}
${section('월급별로 받는 돈', '주 40시간에서 줄일 때 · 회사와 정부를 더한 금액 · 원', table(['지금 월급', '35시간', '30시간', '20시간'], [250, 300, 350, 400, 500].map((w) => ({ cells: [`${w}만원`, t(w, 35), t(w, 30), t(w, 20)] }))))}
${ad()}
${section('어떻게 정해지나', null, `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>회사는 일한 만큼</b><p>40시간에서 30시간으로 줄이면 월급의 4분의 3을 줍니다.</p></div></li><li><i aria-hidden="true">2</i><div><b>매주 처음 10시간은 월급 100%</b><p>정부가 줄어든 만큼 채워 줍니다. 월급을 250만원까지만 쳐서 계산해요.</p></div></li><li><i aria-hidden="true">3</i><div><b>그보다 더 줄인 시간은 80%</b><p>160만원까지만 쳐 줍니다. 회사 월급과 더해 원래 월급을 넘지는 않습니다.</p></div></li></ol>`)}
${section('자주 묻는 것', null, qa([
  ['누가 쓸 수 있나요', '만 12세 이하이거나 초등학교 6학년 이하인 아이가 있으면 됩니다. 줄인 뒤 일주일에 15~35시간을 일해야 해요.'],
  ['얼마나 오래 쓰나요', '1년입니다. 쓰지 않은 육아휴직이 있으면 그 기간의 두 배를 더해 가장 길게 3년까지 됩니다.'],
  ['고용보험은 얼마나 들어야 하나요', '단축을 시작하기 전에 180일 이상이어야 하고, 30일 이상 줄여 일해야 합니다.'],
  ['어디서 신청하나요', '회사에 30일 전까지 신청하고, 시작한 뒤 1개월부터 고용24에서 급여를 신청합니다. 끝나고 12개월이 지나면 받지 못해요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/parental-leave/', title: '육아휴직 급여', sub: '아예 쉬면 얼마 받나' }, { href: '/maternity/', title: '출산휴가급여', sub: '90일 동안 받는 돈' },
  { href: '/ordinary-wage/', title: '통상임금', sub: '내 통상임금 알아보기' }]))}
<p class="note">근거: ${ext('https://www.law.go.kr/법령/고용보험법시행령/제104조의2', '고용보험법 시행령 제104조의2')}·제104조의4, ${ext('https://www.law.go.kr/법령/남녀고용평등과일ㆍ가정양립지원에관한법률/제19조의2', '남녀고용평등법 제19조의2')}.</p>` }));
  }

  { /* ---------- 전역일 ---------- */
    const url = '/discharge/', f3 = (k, l, u, v) => field(k, l, u, v).replace(' data-comma', '');
    write(url, shell({ url, title: '전역일 계산기 — 입대일만 넣으면 전역일과 남은 날', desc: '입대한 날을 넣으면 육군·해병대 18개월, 해군 20개월, 공군 21개월 기준 전역일과 남은 날, 지금까지 몇 %를 마쳤는지 나옵니다.', scripts, body: `
${crumb([['/', '홈'], [null, '전역일']])}
<h1 class="title">전역일 계산기</h1>
${box('discharge', `<div class="ye-grid ye-grid3">${f3('y', '입대한 해', '년', '2026')}${f3('m', '달', '월', '3')}${f3('d', '날', '일', '10')}</div>` + pick('kind', '어디', [['army', '육군', ' data-unit=""'], ['marine', '해병', ' data-unit=""'], ['navy', '해군', ' data-unit=""'], ['air', '공군', ' data-unit=""'], ['public', '사회복무', ' data-unit=""']]), { y: 2026, m: 3, d: 10, kind: 'army' })}
${section('제대할 때 챙길 돈', null, list([
  { href: '/army-savings/', title: '장병내일준비적금', sub: '매달 55만원 넣으면 전역 때 얼마' }, { href: '/youth-savings/', title: '청년미래적금', sub: '전역하고 이어서 들기' },
  { href: '/deposit/', title: '예금 이자', sub: '모은 돈을 맡기면' }, { href: '/wage/', title: '시급 계산기', sub: '아르바이트 월급은' }]))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['전역일은 어떻게 세나요', '입대한 날부터 셉니다. 3월 10일에 입대해 18개월을 채우면 다음 해 9월 9일이 마지막 날이에요.'],
  ['휴가를 모아 나가면 빨라지나요', '남은 휴가를 마지막에 붙여 쓰면 부대를 나서는 날은 빨라지지만, 전역일은 그대로입니다.'],
  ['날짜가 부대에서 알려 준 것과 달라요', '군기교육처럼 복무 기간에 들어가지 않는 날이 있으면 늦어집니다. 부대에서 알려 준 날이 맞아요.'],
]))}
<p class="note">복무 기간은 ${ext('https://mma.go.kr/contents.do?mc=usr0000041', '병무청 안내')}를 따랐습니다. 상근예비역은 육군과 같은 18개월입니다.</p>` }));
  }

  { /* ---------- 2027년 출산지원금 ---------- */
    const url = '/baby-2027/', b = (order, plus) => baby27({ order, plus });
    write(url, shell({ url, title: '2027년 출산지원금 계산기 — 아이맞이지원금 1,000만원·아동기본수당 월 20만원', desc: '2027년 1월 1일부터 태어나는 아이가 받는 돈을 첫째·둘째, 사는 곳, 집에서 키우는지에 따라 계산합니다. 언제 태어난 아이부터 받는지, 1~6월에 태어나면 어떻게 정산하는지도 정리했어요.', scripts, body: `
${crumb([['/', '홈'], ['/baby-benefit/', '출산·양육 지원금'], [null, '2027년']])}
<h1 class="title">2027년에 태어나면 얼마 받을까</h1>
<p class="meta">아이맞이지원금과 아동기본수당 · 2027년 1월 1일 뒤에 태어나는 아이</p>
${box('baby27', pick('kind', '몇째', [['1', '첫째'], ['2', '둘째'], ['3', '셋째부터']]) + pick('area', '사는 곳', [['base', '보통 지역'], ['plus', '우대지역']]) + pick('care', '0~1세 때', [['home', '집에서'], ['day', '어린이집']]), { kind: '1', area: 'base', care: 'home' })}
<div class="callout"><b>아직 한 단계 남았어요.</b> 예산은 12월 2일 국회에서 확정됐고, 아동수당법 개정안은 12월 21일 법사위를 지나 본회의를 앞두고 있습니다(1월 2일 확인). 우대지역이 어디인지도 아직 정해지지 않았어요.</div>
${section('무엇이 바뀌나', null, table(['', '2026년생', '2027년생'], [
  ['태어났을 때', '첫만남이용권<br>200만원 (둘째부터 300만원)', '아이맞이지원금<br>1,000만~1,500만원'], ['매달', '아동수당 10만원', '아동기본수당 20만원'],
  ['0~1세', '부모급여<br>월 100만원, 1세는 50만원', '집에서 키우면<br>월 30만원 더'], ['언제까지', '13세 전까지 늘려 가는 중', '13세 전까지'],
].map((c) => ({ cells: c })), { cards: true }))}
${section('아이맞이지원금', '태어난 달부터 석 달마다 네 번에 나눠 현금으로 · 만원', table(['', '보통 지역', '우대지역'], [[1, '첫째'], [2, '둘째'], [3, '셋째부터']].map(([o, t]) => ({ cells: [t, num(b(o, false).gift), num(b(o, true).gift)] }))))}
${ad()}
${section('언제 태어난 아이부터', null, `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>2026년 12월 31일까지</b><p>지금 제도 그대로 받습니다. <a href="/baby-benefit/">2026년 출산·양육 지원금</a>에서 계산해 보세요.</p></div></li><li><i aria-hidden="true">2</i><div><b>2027년 1월 1일 ~ 6월 30일</b><p>먼저 지금 제도로 받고, 7월부터 새 금액과의 차이를 더 받습니다.</p></div></li><li><i aria-hidden="true">3</i><div><b>2027년 7월 1일부터</b><p>처음부터 아이맞이지원금과 아동기본수당을 받습니다.</p></div></li></ol>`)}
${section('자주 묻는 것', null, qa([
  ['아동기본수당은 모두 현금인가요', '보통 지역은 현금 10만원과 지역사랑상품권 10만원입니다. 우대지역은 월 30만원이고 현금과 상품권이 15만원씩이에요.'],
  ['우대지역이 어디인가요', '인구가 줄어드는 지역을 중심으로 정할 계획입니다. 아직 정해지지 않아서, 나오면 여기에 싣겠습니다.'],
  ['지금 키우는 아이도 20만원을 받나요', '2026년까지 태어난 아이는 지금처럼 아동수당을 받습니다. 받는 나이는 2027년에 10세 전까지로 한 살 늘어나요.'],
  ['어린이집에 보내면 적게 받나요', '월 30만원 가산금만 빠집니다. 아이맞이지원금과 아동기본수당은 그대로 받고, 보육료는 따로 지원됩니다.'],
  ['신청은 어떻게 하나요', '새 제도의 신청 방법은 아직 나오지 않았습니다. 지금은 주민센터나 정부24에서 출생신고를 하면서 한꺼번에 신청해요.'],
]))}
${section('함께 챙길 돈', null, list([
  { href: '/maternity/', title: '출산휴가급여', sub: '90일 동안 받는 돈' }, { href: '/parental-leave/', title: '육아휴직 급여', sub: '쉬는 동안 월 얼마' },
  { href: '/shorter-hours/', title: '육아기 단축 급여', sub: '줄여 일하면 월급은' }, { href: '/newborn-loan/', title: '신생아 특례대출', sub: '2년 안에 낳았다면' }]))}
<p class="note">근거: ${ext('https://mohw.go.kr/board.es?act=view&bid=0027&list_no=1492776&mid=a10503010100', '보건복지부 2027년 예산 확정(2026.12.3)')}, ${ext('https://www.ibabynews.com/news/articleView.html?idxno=158653', '아동수당법 개정안 법사위 통과(베이비뉴스 12.22)')}. 2026년 출생아와의 차이는 부모급여를 모두 현금으로 받을 때이고, 우대지역은 지금 아동수당 월 12만원으로 견줬습니다.</p>` }));
  }

  { /* ---------- 기초연금 ---------- */
    const url = '/basic-pension/', S = SENIOR, eok = (x) => `${Math.floor(x / 1e6 + 1e-6) / 100}억원`, top = (k, r) => eok(S.limit[k] * 12 / S.rate + S.base[r]);
    write(url, shell({ url, title: '기초연금 계산기 — 받을 수 있는지, 얼마 받는지 (2026년 수급자격)', desc: '집값, 예금, 월급, 국민연금을 넣으면 소득인정액과 기초연금을 받을 수 있는지, 한 달에 얼마인지 나옵니다. 혼자 월 247만원, 부부 395만 2천원 기준과 2027년에 바뀌는 내용까지.', scripts, body: `
${crumb([['/', '홈'], [null, '기초연금']])}
<h1 class="title">기초연금, 받을 수 있을까</h1>
<p class="meta">만 65세 이상 · ${S.year}년 기준 · 한 달에 가장 많이 ${num(S.full)}원</p>
${box('senior', pick('kind', '누구', [['one', '혼자'], ['two', '부부 둘 다']]) + pick('region', '사는 곳', [['big', '서울·광역시'], ['mid', '시'], ['small', '군']]) + grid(field('house', '집·땅 공시가격', '만원', '30,000'), field('cash', '예금·주식', '만원', '3,000'), field('work', '내 월급', '만원', '0'), field('pension', '내 국민연금', '만원', '40'), field('work2', '배우자 월급', '만원', '0'), field('etc', '그 밖의 소득', '만원', '0'), field('debt', '빚', '만원', '0')), { kind: 'one', region: 'big', house: 30000, cash: 3000, pension: 40 })}
<p class="note">배우자 국민연금, 임대료, 이자는 「그 밖의 소득」에 한 달 금액으로 넣으세요. 수원·용인·고양·화성·창원 같은 특례시는 「서울·광역시」를 누르세요.</p>
${section('집만 있다면 얼마까지', '다른 소득과 예금이 없을 때 · 공시가격', table(['사는 곳', '혼자', '부부'], [['big', '서울·광역시·특례시'], ['mid', '시'], ['small', '군']].map(([r, t]) => ({ cells: [t, top('one', r), top('two', r)] }))))}
${ad()}
${section('어떻게 정하나', '월 소득과, 재산을 소득으로 바꾼 돈을 더해 기준과 견줍니다', `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>월급은 많이 빼 줍니다</b><p>한 사람마다 ${num(S.workCut / 1e4)}만원을 빼고, 남은 돈의 70%만 소득으로 봅니다.</p></div></li><li><i aria-hidden="true">2</i><div><b>재산은 사는 곳만큼 빼 줍니다</b><p>집·땅은 1억 3,500만원(시 8,500만원, 군 7,250만원), 예금은 2,000만원을 뺍니다. 남은 돈의 4%를 1년 소득으로 봐요.</p></div></li><li><i aria-hidden="true">3</i><div><b>기준보다 적으면 받습니다</b><p>혼자면 월 247만원, 부부면 395만 2천원입니다.</p></div></li></ol>`)}
${section('금액이 줄어드는 때', null, table(['이럴 때', '얼마나'], [
  ['부부가 둘 다 받을 때', '한 사람마다 20% 적게'], ['국민연금이 월 524,550원을 넘을 때', '국민연금이 많을수록 적게'], ['소득이 기준에 가까울 때', '기준을 넘지 않는 만큼만'],
].map((c) => ({ cells: c }))))}
${section('2027년에 바뀌는 것', '1월 2일 확인', `<div class="callout">2027년 기준 금액은 아직 나오지 않아 위 계산은 2026년 금액입니다. 소득이 적은 분은 월 38만원까지 올리고, 부부 감액을 20%에서 10%로 줄이는 개정안이 12월 21일 국회 법사위를 지났습니다. <b>본회의가 남아 있어 아직 확정은 아니에요.</b> ${ext('https://www.ibabynews.com/news/articleView.html?idxno=158653', '기사 보기')}. 새 금액이 고시되면 고치겠습니다.</div>`)}
${section('자주 묻는 것', null, qa([
  ['언제 신청하나요', '만 65세 생일이 있는 달의 한 달 전부터 할 수 있습니다. 늦게 신청하면 지난달 것은 받지 못해요.'],
  ['어디서 신청하나요', '주민센터나 국민연금공단 지사에 가거나, 복지로에서 합니다. 국민연금공단(1355)에 전화하면 집으로 찾아오기도 해요.'],
  ['자녀 집에 살아도 되나요', '됩니다. 다만 자녀 이름으로 된 집의 시가표준액이 6억원 이상이면 임차료만큼 소득이 있는 것으로 봅니다. 6억원 집이면 월 39만원이에요.'],
  ['차가 있으면 못 받나요', '4,000만원 이상인 차는 찻값이 그대로 한 달 소득으로 잡혀 받기 어렵습니다. 10년이 넘었거나 생업에 쓰는 차는 보통 재산으로 봐요.'],
  ['공무원연금을 받는데요', '공무원·사학·군인·별정우체국 연금을 받는 분과 그 배우자는 원칙으로 받지 못합니다.'],
  ['자녀에게 재산을 넘기면 되나요', '넘긴 재산도 한동안 내 재산으로 칩니다. 의료비나 빚 갚은 돈처럼 인정되는 것만 빼 줘요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/pension/', title: '국민연금 예상 수령액', sub: '얼마씩 받게 될까' }, { href: '/nhis/dependent/', title: '피부양자 자격', sub: '자녀 건강보험에 올릴 수 있나' },
  { href: '/nhis/', title: '건강보험료', sub: '집과 연금으로 얼마' }, { href: '/median-income/', title: '기준 중위소득', sub: '다른 지원도 되는지' }]))}
<p class="note">근거: 보건복지부 기초연금 ${ext('https://basicpension.mohw.go.kr/menu.es?mid=a10102020000', '소득인정액 산정방식')}·${ext('https://basicpension.mohw.go.kr/menu.es?mid=a10103010000', '기초연금액 산정')}. 어림값이에요. 국민연금 가입 이력에 따라 더 받을 수도 있습니다.</p>` }));
  }

  { /* ---------- 자동차 취득세 ---------- */
    const url = '/car-acquisition/', t = (m, type, used) => num(carBuyTax({ price: m * 1e4, type, used }).pay);
    write(url, shell({ url, title: '자동차 취득세 계산기 — 새 차·중고차 취등록세, 경차·전기차·다자녀 감면', desc: '찻값을 넣으면 취득세(취등록세)가 나옵니다. 새 차는 부가세를 뺀 값의 7%, 경차 4%. 경차 75만원, 전기차 90만원(2027년), 자녀 둘·셋 감면을 뺀 금액까지.', scripts, body: `
${crumb([['/', '홈'], ['/car-tax/', '자동차세'], [null, '취득세']])}
<h1 class="title">자동차 취득세 계산기</h1>
<p class="meta">차를 살 때 한 번 내는 세금. 취등록세라고도 해요</p>
${box('carbuy', pick('used', '새 차인지', [['new', '새 차'], ['used', '중고차']]) + grid(field('full', '찻값', '만원', '3,000')) + pick('kind', '차 종류', [['car', '승용차', ' data-unit=""'], ['light', '경차', ' data-unit=""'], ['ev', '전기차', ' data-unit=""'], ['h2', '수소차', ' data-unit=""'], ['truck', '화물·승합', ' data-unit=""']]) + pick('kids', '18세 미만 자녀', [['0', '자녀 0~1명'], ['2', '둘'], ['3', '셋부터'], ['7', '셋·7인승']]), { price: 3000, kind: 'car' }).replace('data-k="full"', 'data-k="price"')}
${section('찻값별 취득세', '감면을 뺀 금액 · 원', table(['찻값', '새 승용차', '중고 승용차', '새 전기차'], [1000, 1500, 2000, 2500, 3000, 4000, 5000, 6000, 8000].map((m) => ({ cells: [manwon(m * 1e4), t(m, 'car'), t(m, 'car', true), t(m, 'ev')] }))))}
${ad()}
${section('세율', null, table(['차', '세율', '감면'], [['승용차', '7%', '–'], ['경차', '4%', '75만원까지'], ['전기차', '7%', '90만원까지 (2027년)'], ['수소차', '7%', '140만원까지'], ['화물차·승합차', '5%', '–'], ['오토바이', '2%', '–']].map((c) => ({ cells: c }))))}
${section('자녀가 둘 이상이면', '18세 미만 · 한 집에 한 대 · 2027년 12월 31일까지', table(['', '보통 승용차', '7~10인승 · 1톤 화물'], [['셋부터', '140만원까지', '모두 면제'], ['둘', '절반 (70만원까지)', '절반']].map((c) => ({ cells: c }))))}
${section('전기차 감면, 2027년부터 90만원', '취득한 날 기준', table(['취득한 때', '깎아 주는 돈'], [['2026년까지', '140만원까지'], ['2027년', '<b>90만원까지</b>'], ['2028~2029년', '70만원까지']].map((c) => ({ cells: c }))) + `<p class="note">${ext('https://www.law.go.kr/법령/지방세특례제한법/제66조', '지방세특례제한법 제66조 제4항')}(2026년 12월 31일 공포). 수소차는 2027년에도 140만원까지입니다.</p>`)}
${section('자주 묻는 것', null, qa([
  ['새 차 값에 7%를 곱하면 되나요', '부가세를 뺀 값에 곱합니다. 계약서에 3,000만원이면 1.1로 나눈 2,727만원이 기준이에요. 위 계산기는 알아서 뺍니다.'],
  ['중고차는 산 값으로 내나요', '산 값과 정부가 정한 시가표준액 가운데 높은 쪽으로 냅니다. 싸게 샀다면 위택스에서 시가표준액을 확인해 보세요.'],
  ['언제까지 내나요', '차를 받은 날부터 60일 안이지만, 등록할 때 함께 내는 것이 보통입니다.'],
  ['전기차이고 자녀도 셋이면 둘 다 빼 주나요', '하나만 됩니다. 많이 깎이는 쪽으로 받으세요.'],
  ['다른 비용도 있나요', '지역에 따라 공채를 사야 하고 번호판값과 인지대가 듭니다. 공채는 지역과 차 크기마다 달라 넣지 않았습니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/car-loan/', title: '자동차 할부', sub: '한 달에 얼마씩' }, { href: '/car-tax/', title: '자동차세', sub: '해마다 내는 세금' },
  { href: '/carcost/', title: '자동차 유지비', sub: '기름값·보험료까지' }]))}
<p class="note">근거: ${ext('https://www.law.go.kr/법령/지방세법/제12조', '지방세법 제12조')}, ${ext('https://www.law.go.kr/법령/지방세특례제한법/제22조의2', '지방세특례제한법 제22조의2')}·제66조·제67조. 영업용이 아닌 차 기준입니다.</p>` }));
  }

  { /* ---------- 생계·주거급여 ---------- */
    const url = '/basic-living/', N = [1, 2, 3, 4, 5, 6], cap = (n, k) => num(livingAid({ n }).caps[k]);
    write(url, shell({ url, title: '2027년 생계급여·주거급여 계산기 — 기초생활수급자 조건과 금액', desc: '가구원 수와 월급, 월세를 넣으면 2027년 생계급여와 주거급여로 한 달에 얼마 받는지 나옵니다. 생계급여 1인 875,533원, 4인 2,217,563원. 의료·교육급여 기준과 지역별 월세 지원 한도까지.', scripts, body: `
${crumb([['/', '홈'], ['/median-income/', '기준 중위소득'], [null, '생계·주거급여']])}
<h1 class="title">생계급여·주거급여 계산기</h1>
<p class="meta">2027년 1월부터 받는 금액 · 가구원은 나까지 셉니다</p>
${box('living', pick('kind', '가구원', N.map((n) => [n, `${n}명`, ' data-unit=""'])) + pick('area', '사는 곳', [['1', '서울'], ['2', '경기·인천'], ['3', '광역시'], ['4', '그 밖']]) + pick('age', '일하는 사람 나이', [['young', '34세 이하', ' data-unit=""'], ['mid', '35~64세', ' data-unit=""'], ['old', '65세 이상·장애인', ' data-unit=""']]).replace('class="on" aria-pressed="true">34세', 'class="" aria-pressed="false">34세').replace('class="" aria-pressed="false">35', 'class="on" aria-pressed="true">35') + grid(field('work', '한 달 버는 돈', '만원', '50'), field('etc', '연금 등 다른 소득', '만원', '0'), field('rent', '월세', '만원', '40'), field('deposit', '보증금', '만원', '500')), { kind: '1', area: '1', age: 'mid', work: 50, rent: 40, deposit: 500 })}
<p class="note">재산이 없을 때 금액입니다. 집, 예금, 차가 있으면 소득에 더해져서 줄거나 못 받을 수 있어요. 광역시에는 세종시와 창원시가 들어갑니다.</p>
${section('2027년 소득 기준', '한 달 소득이 이 금액 이하이면 · 원', table(['가구원', '생계', '의료', '주거', '교육'], N.map((n) => ({ cells: [`${n}명`, cap(n, 'live'), cap(n, 'medical'), cap(n, 'house'), cap(n, 'edu')] }))))}
${ad()}
${section('월세는 여기까지', '2027년 기준임대료 · 만원', table(['가구원', '서울', '경기·인천', '광역시', '그 밖'], N.map((n) => ({ cells: [`${n}명`, ...LIVING_RENT[n].map((x) => x.toFixed(1))] }))))}
${section('어떻게 계산하나', null, `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>일해서 번 돈은 30%를 빼 줍니다</b><p>월 50만원을 벌면 35만원으로 봅니다. 34세 이하는 60만원, 65세 이상과 장애인은 20만원을 먼저 빼고 남은 돈에서 30%를 더 빼요.</p></div></li><li><i aria-hidden="true">2</i><div><b>생계급여는 모자란 만큼</b><p>기준 금액에서 내 소득을 뺀 돈을 줍니다.</p></div></li><li><i aria-hidden="true">3</i><div><b>주거급여는 낸 월세만큼</b><p>지역 한도까지 줍니다. 소득이 생계급여 기준을 넘으면, 넘은 돈의 30%를 빼요.</p></div></li></ol>`)}
${section('자주 묻는 것', null, qa([
  ['자녀나 부모가 있어도 되나요', '주거급여와 교육급여는 가족을 보지 않습니다. 생계급여는 따로 사는 부모나 자녀가 1년에 1억 3천만원 넘게 벌거나 재산이 12억원을 넘을 때만 빠집니다.'],
  ['내 집에 살면 주거급여는 없나요', '월세 대신 집수리를 해 줍니다. 낡은 정도에 따라 590만원, 1,095만원, 1,601만원까지예요.'],
  ['전세도 되나요', '됩니다. 보증금에 연 4%를 곱해 12로 나눈 돈을 월세로 봅니다.'],
  ['어디서 신청하나요', '주민센터나 복지로에서 합니다. 되는지 애매하면 복지상담 129에 먼저 물어보세요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/median-income/', title: '기준 중위소득', sub: '우리 집은 몇 %' }, { href: '/basic-pension/', title: '기초연금', sub: '65세가 넘었다면' },
  { href: '/eitc/', title: '근로장려금', sub: '일하고 있다면' }, { href: '/unemployment/', title: '실업급여', sub: '일을 그만뒀다면' }]))}
<p class="note">근거: ${ext('https://mohw.go.kr/board.es?act=view&bid=0027&list_no=1491453&mid=a10503010100', '보건복지부 2027년 급여별 선정기준과 기준임대료(2026.7.28)')}, ${ext('https://www.mohw.go.kr/menu.es?mid=a10708010300', '수급자 선정기준')}, ${ext('https://www.mohw.go.kr/board.es?mid=a10503010100&bid=0027&act=view&list_no=1487098', '34세 이하 공제')}, ${ext('https://www.korea.kr/news/policyNewsView.do?newsId=148931883', '65세 이상 공제')}. 정확한 금액은 주민센터에서 재산까지 보고 정합니다.</p>` }));
  }

  { /* ---------- 받을 돈 찾기 ---------- */
    const url = '/support/';
    const WHO = [['work', '회사에 다녀요'], ['quit', '일을 그만뒀어요'], ['low', '소득이 적어요'], ['baby', '아이가 태어나요'], ['kid', '아이를 키워요'], ['young', '19~34세예요'], ['old', '65세가 넘었어요'], ['rent', '월세·전세로 살아요'], ['buy', '집을 사려고요'], ['army', '군대에 있어요']];
    const C = [
      ['/eitc/', '근로장려금·자녀장려금', '일하지만 소득이 적을 때 1년에 한 번', '최대 330만원', 'work low kid'],
      ['/unemployment/', '실업급여', '회사 사정으로 그만뒀을 때', '하루 68,480~70,568원', 'quit'],
      ['/early-job/', '조기재취업수당', '실업급여가 남았는데 다시 취업했을 때', '남은 돈의 절반', 'quit work'],
      ['/basic-living/', '생계급여·주거급여', '소득과 재산이 기준보다 적을 때', '혼자 월 875,533원까지', 'low rent quit old'],
      ['/basic-pension/', '기초연금', '만 65세가 넘고 소득이 기준 아래일 때', '월 349,700원까지', 'old'],
      ['/baby-2027/', '아이맞이지원금·아동기본수당', '2027년 1월 1일 뒤에 태어나는 아이', '첫째 1,000만원 + 매달', 'baby'],
      ['/baby-benefit/', '부모급여·아동수당', '2026년까지 태어난 아이', '첫돌까지 월 110만원', 'kid baby'],
      ['/maternity/', '출산휴가급여', '회사에 다니며 아이를 낳을 때', '90일', 'baby'],
      ['/parental-leave/', '육아휴직 급여', '아이를 돌보려고 쉴 때', '월 250만원까지', 'baby kid'],
      ['/shorter-hours/', '육아기 단축 급여', '일하는 시간을 줄일 때', '줄어든 월급을 채워 줘요', 'kid'],
      ['/newborn-loan/', '신생아 특례대출', '2년 안에 아이를 낳았을 때', '낮은 금리로 집 살 돈', 'baby buy rent'],
      ['/didimdol/', '디딤돌대출', '집이 없고 처음 살 때', '낮은 금리로 집 살 돈', 'buy'],
      ['/beotimmok/', '버팀목 전세대출', '전셋집을 구할 때', '낮은 금리로 보증금', 'rent young'],
      ['/wolse/', '월세 세액공제', '월세를 내는 직장인', '연말정산에서 돌려받기', 'rent work'],
      ['/yearend/', '연말정산', '직장인이면 누구나 1~2월에', '더 낸 세금 돌려받기', 'work'],
      ['/irp/', '연금저축·IRP', '넣은 돈의 일부를 세금에서', '한 해 최대 148만 5천원', 'work'],
      ['/youth-savings/', '청년미래적금', '나라가 돈을 얹어 주는 적금', '3년', 'young'],
      ['/army-savings/', '장병내일준비적금', '넣은 만큼 나라가 더', '월 55만원까지', 'army'],
    ];
    write(url, shell({ url, title: '정부지원금 찾기 — 내 상황만 누르면 받을 수 있는 돈', desc: '직장인, 아이 키우는 집, 65세 이상, 월세 사는 사람까지 상황을 누르면 받을 수 있는 지원금과 돌려받을 세금만 모아 보여 줍니다. 누르면 얼마인지 바로 계산해요.', scripts: ['/js/support.js'], body: `
${crumb([['/', '홈'], [null, '받을 돈 찾기']])}
<h1 class="title">나는 뭘 받을 수 있을까</h1>
<p class="meta">해당하는 것을 모두 누르세요</p>
<div class="who" id="who" role="group" aria-label="내 상황">${WHO.map(([k, t]) => `<button type="button" data-w="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
<p class="sub" id="who-n" aria-live="polite">알아볼 만한 돈 ${C.length}가지</p>
<div class="sups" id="sups">${C.map(([h, t, when, much, w]) => `<a class="sup" href="${h}" data-w="${w}"><b>${t}</b><span>${when}</span><em>${much}</em></a>`).join('')}</div>
${ad()}
${section('신청은 어디서', null, table(['무엇을', '어디서'], [['출산·생계·주거·기초연금', '복지로, 주민센터'], ['실업·육아휴직·출산휴가', '고용24'], ['장려금·연말정산', '홈택스'], ['주택 대출', '기금e든든, 은행']].map((c) => ({ cells: c }))))}
<p class="note">이름과 조건은 계산기마다 근거를 적어 두었습니다. 누른 내용은 저장하지 않아요. 사는 곳마다 따로 주는 돈은 ${ext('https://www.gov.kr/portal/rcvfvrSvc/main', '정부24 보조금24')}에서 찾아보세요.</p>` }));
  }

  { /* ---------- 주식 수익률 ---------- */
    const url = '/stock-profit/';
    write(url, shell({ url, title: '주식 수익률 계산기 — 거래세와 수수료 떼고 얼마 벌었나', desc: '산 값과 판 값, 수량을 넣으면 증권거래세 0.20%와 수수료를 뺀 수익금과 수익률이 나옵니다. 본전이 되는 값, 5%·10% 올랐을 때 남는 돈까지. 주식과 ETF 모두 됩니다.', scripts, body: `
${crumb([['/', '홈'], [null, '주식 수익률']])}
<h1 class="title">주식 수익률 계산기</h1>
${box('stock', pick('kind', '종류', [['stock', '주식', ' data-unit=""'], ['etf', 'ETF', ' data-unit=""']]) + grid(field('buy', '산 값', '원', '50,000'), field('sell', '판 값', '원', '60,000'), field('n', '수량', '주', '100'), field('fee', '수수료', '%', '0.015')) + sets('예시', [['+5%', 'sell=52500'], ['+10%', 'sell=55000'], ['−10%', 'sell=45000']]), { kind: 'stock', buy: 50000, sell: 60000, n: 100, fee: 0.015 })}
<p class="note">수수료는 증권사마다 다릅니다. 살 때와 팔 때 모두 붙어요.</p>
${section('팔 때 떼는 세금', '2026년 · 국내 주식', table(['시장', '떼는 돈', '100만원 팔면'], [['코스피', '0.20%', '2,000원'], ['코스닥', '0.20%', '2,000원'], ['ETF', '없음', '0원']].map((c) => ({ cells: c }))))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['손해를 봐도 세금을 내나요', '네. 거래세는 판 금액에 붙어서, 잃었어도 떼어 갑니다.'],
  ['번 돈에 붙는 세금은 없나요', '국내 상장 주식은 대주주가 아니면 사고판 이익에 세금이 없습니다. 해외 주식은 1년에 250만원을 넘게 벌면 22%를 내요.'],
  ['배당금은요', '세금 15.4%를 떼고 들어옵니다. 배당과 이자를 합쳐 1년에 2,000만원을 넘으면 다른 소득과 합쳐 신고할 수 있어요.'],
  ['10% 떨어지면 10% 올라야 본전인가요', '아닙니다. 11.1%가 올라야 해요. 반토막이 나면 두 배가 되어야 본전입니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/averaging/', title: '물타기 계산기', sub: '더 사면 평단가가 얼마' }, { href: '/overseas-stock/', title: '해외주식 세금', sub: '250만원 넘게 벌었다면' },
  { href: '/compound/', title: '복리', sub: '오래 두면' }]))}
<p class="note">근거: ${ext('https://www.law.go.kr/법령/증권거래세법시행령/제5조', '증권거래세법 시행령 제5조')}, ${ext('https://www.law.go.kr/법령/농어촌특별세법/제5조', '농어촌특별세법 제5조')}. 코스피는 거래세 0.05%와 농어촌특별세 0.15%를 더한 값입니다. 투자를 권하는 글이 아니에요.</p>` }));
  }

  { /* ---------- 상속 지분 ---------- */
    const url = '/inherit-share/', J = (n) => ext(`https://www.law.go.kr/법령/민법/제${n}조`, `제${n}조`), fr = (x) => (x ? (x.b === 1 ? '전부' : `${x.a}/${x.b}`) : '–');
    const rows = [1, 2, 3, 4, 5].map((k) => { const L = heirShare({ spouse: true, kids: k }).list; return { cells: [`자녀 ${k}명`, `<b>${fr(L[0])}</b>`, fr(L[1]), manwon(Math.round(1e5 * L[0].a / L[0].b) * 10000)] }; });
    write(url, shell({ url, title: '상속 지분 계산기 — 배우자·자녀 몇 대 몇, 유류분까지', desc: '배우자와 자녀 수, 남긴 재산을 넣으면 한 사람이 얼마씩 받는지 나옵니다. 배우자는 자녀의 1.5배예요. 자녀가 없을 때 부모님과 형제자매 몫, 유언이 있어도 꼭 남겨야 하는 유류분까지.', scripts, body: `
${crumb([['/', '홈'], [null, '상속 지분']])}
<h1 class="title">상속 지분 계산기</h1>
${box('heir', pick('spouse', '배우자', [['1', '배우자 있음', ' data-unit=""'], ['0', '배우자 없음', ' data-unit=""']]) + grid(field('money', '남긴 재산', '만원', '70,000'), field('kids', '자녀', '명', '2'), field('parents', '살아 계신 부모님', '명', '0'), field('sibs', '형제자매', '명', '0')), { spouse: '1', money: 70000, kids: 2, parents: 0, sibs: 0 })}
<p class="note">재산에서 빚을 뺀 금액을 넣으세요. 자녀가 있으면 부모님과 형제자매는 받지 않습니다.</p>
${section('배우자와 자녀가 나누면', '남긴 재산 10억원일 때', table(['', '배우자', '자녀 한 사람', '배우자 금액'], rows))}
${ad()}
${section('누가 먼저 받나', '앞 순서가 있으면 뒤는 받지 않습니다', `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>자녀</b><p>배우자와 함께 받습니다. 배우자 몫은 자녀의 1.5배예요.</p></div></li><li><i aria-hidden="true">2</i><div><b>부모님</b><p>자녀도 손주도 없을 때. 배우자 몫은 부모님 한 분의 1.5배입니다.</p></div></li><li><i aria-hidden="true">3</i><div><b>형제자매</b><p>배우자, 자녀, 부모님이 모두 없을 때.</p></div></li><li><i aria-hidden="true">4</i><div><b>4촌 안의 친척</b><p>위에 아무도 없을 때.</p></div></li></ol>`)}
${section('자주 묻는 것', null, qa([
  ['꼭 이대로 나눠야 하나요', '아닙니다. 가족이 모두 뜻을 모으면 다르게 나눠도 됩니다. 뜻이 맞지 않을 때 기준이 되는 비율이에요.'],
  ['유언으로 한 사람에게 다 줬어요', '배우자와 자녀는 법으로 정한 몫의 절반, 부모님은 3분의 1을 돌려 달라고 할 수 있습니다. 이걸 유류분이라고 합니다. 형제자매는 2024년부터 없어졌어요. 미리 받은 재산이 있으면 금액이 달라집니다.'],
  ['먼저 세상을 떠난 자녀가 있어요', '그 자녀의 배우자와 아이들이 대신 받습니다. 자녀 수에 넣어 계산한 뒤, 그 몫을 다시 나누면 됩니다. 이때도 배우자는 아이의 1.5배예요.'],
  ['빚이 더 많으면요', '안 날부터 3개월 안에 가정법원에 상속 포기나 한정승인을 신청할 수 있습니다.'],
  ['사실혼이나 이혼한 배우자도 받나요', '받지 못합니다. 혼인신고가 되어 있는 배우자만 상속인이에요. 부모가 이혼했어도 자녀는 그대로 받습니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/inheritance-tax/', title: '상속세 계산기', sub: '세금은 얼마나 나올까' }, { href: '/gift-tax/', title: '증여세 계산기', sub: '미리 물려준다면' },
  { href: '/acquisition-tax/', title: '취득세', sub: '집을 물려받을 때' }]))}
<p class="note">근거: 민법 ${J(1000)}, ${J(1003)}, ${J(1009)}, ${J(1019)}, ${J(1112)}. 다툼이 있거나 미리 받은 재산이 있으면 법률 상담을 받으세요.</p>` }));
  }

  { /* ---------- 일당 세금 ---------- */
    const url = '/day-job/', J = (n, t) => ext(`https://www.law.go.kr/법령/소득세법/제${n}조`, `제${n}조(${t})`);
    write(url, shell({ url, title: `일용직 세금 계산기 ${NY} — 일당에서 얼마 떼나`, desc: '일당과 일한 날을 넣으면 세금과 고용보험을 떼고 받는 돈이 나옵니다. 하루 15만원까지는 세금이 없어요. 날마다 받을 때와 모아서 받을 때, 4대보험까지 떼는 8일 기준도 알려 드립니다.', scripts, body: `
${crumb([['/', '홈'], [null, '일당 세금']])}
<h1 class="title">일용직 세금 계산기</h1>
${box('dayjob', `<input type="hidden" data-k="year" value="${NY}">` + grid(field('day', '하루 일당', '만원', '20'), field('n', '한 달에 일한 날', '일', '7')) + sets('일당 예시', [['15만', 'day=15'], ['18만', 'day=18'], ['25만', 'day=25']]) + pick('how', '받는 방법', [['lump', '모아서 받기', ' data-unit=""'], ['daily', '날마다 받기', ' data-unit=""']]) + pick('ins', '보험', [['job', '고용보험만', ' data-unit=""'], ['all', '4대보험', ' data-unit=""'], ['none', '안 뗌', ' data-unit=""']]), { year: String(NY), day: 20, n: 7, how: 'lump', ins: 'job' })}
<p class="note">한 달에 8일 이상 일하면 국민연금과 건강보험도 떼는 곳이 많습니다. 그때는 「4대보험」을 누르세요.</p>
${section('하루 세금은 이렇게 나옵니다', '일당 20만원', `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>15만원을 뺍니다</b><p>200,000 − 150,000 = 50,000원. 일당이 15만원까지면 세금이 없어요.</p></div></li><li><i aria-hidden="true">2</i><div><b>6%를 곱합니다</b><p>50,000 × 6% = 3,000원</p></div></li><li><i aria-hidden="true">3</i><div><b>55%를 깎아 줍니다</b><p>3,000 − 1,650 = 1,350원</p></div></li><li><i aria-hidden="true">4</i><div><b>지방소득세 10%를 더합니다</b><p>1,350 + 130 = 1,480원</p></div></li></ol>`)}
${ad()}
${section('자주 묻는 것', null, qa([
  ['날마다 받으면 왜 세금이 줄어드나요', '한 번에 떼는 소득세가 1,000원이 안 되면 떼지 않습니다. 일당 18만원은 하루 810원이라 날마다 받으면 0원이고, 며칠 치를 모아 받아 1,000원이 넘으면 떼요.'],
  ['연말정산이나 5월 신고를 해야 하나요', '아닙니다. 일당에서 세금을 떼면 그걸로 끝나요. 다른 소득이 있어도 합치지 않습니다.'],
  ['어디까지 일용직인가요', '일한 날이나 시간으로 돈을 받고, 같은 곳에서 석 달 넘게 이어서 일하지 않는 사람입니다. 건설 현장은 1년까지예요. 그보다 길어지면 일반 직원처럼 월급 세금을 뗍니다.'],
  ['3.3%를 떼던데요', '일용직이 아니라 프리랜서로 신고한 경우입니다. 5월에 종합소득세 신고를 하면 돌려받을 때가 많아요. 회사가 시키는 시간에 나가 일했다면 일용직이 맞는지 물어보세요.'],
  ['근로장려금도 받을 수 있나요', '받을 수 있습니다. 회사가 일당을 국세청에 신고해야 소득으로 잡혀요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/guide/insurance-conditions/', title: '4대보험 가입조건', sub: '한 달에 며칠부터 드나' }, { href: '/juhyu/', title: '주휴수당', sub: '일주일에 15시간 넘게 일했다면' }, { href: '/hourly/', title: '알바 월급', sub: '시급과 주 몇 시간' },
  { href: '/freelance/', title: '프리랜서 3.3%', sub: '3.3%를 떼고 받았다면' }, { href: '/eitc/', title: '근로장려금', sub: '받을 수 있는지' }]))}
<p class="note">근거: 소득세법 ${J(47, '하루 15만원')}, ${J(59, '55% 공제')}, ${J(86, '1천원 미만')}, ${ext('https://www.law.go.kr/법령/소득세법시행령/제20조', '시행령 제20조(일용근로자)')}, ${ext('https://www.law.go.kr/법령/국민연금법시행령/제2조', '국민연금법 시행령 제2조(8일)')}. 원 단위를 버리는 방법에 따라 몇십 원 다를 수 있어요.</p>` }));
  }

  { /* ---------- 마진율 ---------- */
    const url = '/margin/', C = [5000, 10000, 20000, 30000, 50000], up = (x) => Math.ceil(x / 10) * 10;
    write(url, shell({ url, title: '마진율 계산기 — 팔면 얼마 남나, 얼마에 팔아야 하나', desc: '파는 값과 원가, 배송비, 수수료를 넣으면 남는 돈과 마진율이 나옵니다. 부가세까지 뺄 수 있고, 마진율 20%·30%를 맞추려면 얼마에 팔아야 하는지도 보여 줍니다.', scripts, body: `
${crumb([['/', '홈'], [null, '마진율']])}
<h1 class="title">마진율 계산기</h1>
${box('margin', grid(field('sell', '파는 값', '원', '20,000'), field('cost', '원가', '원', '10,000'), field('etc', '배송비·포장비', '원', '3,000'), field('fee', '수수료', '%', '3.7')) + pick('vat', '부가세', [['1', '부가세 빼기', ' data-unit=""'], ['0', '안 빼기', ' data-unit=""']]), { sell: 20000, cost: 10000, etc: 3000, fee: 3.7, vat: '1' })}
<p class="note">수수료는 파는 곳마다 다릅니다. 결제 수수료와 판매 수수료를 더해 넣으세요. 부가세는 원가에도 세금계산서가 있다고 보고 뺐습니다.</p>
${section('원가가 이만큼이면 얼마에 팔까', '수수료와 부가세가 없을 때', table(['원가', '마진 20%', '마진 30%', '마진 50%'], C.map((c) => ({ cells: [won(c), ...[0.2, 0.3, 0.5].map((q) => won(up(priceFor({ rate: q, cost: c }))))] }))))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['마진율 30%면 원가에 30%를 더하나요', '아닙니다. 마진율은 파는 값에서 남는 비율이에요. 원가 10,000원에 30%를 더해 13,000원에 팔면 마진율은 23.1%입니다. 30%를 남기려면 10,000 ÷ 0.7, 약 14,290원에 팔아야 해요.'],
  ['할인 행사를 하면요', '파는 값만 줄여 보세요. 원가와 배송비는 그대로라서, 10% 깎으면 남는 돈은 그보다 훨씬 많이 줄어듭니다.'],
  ['광고비는 어디에 넣나요', '한 개 팔 때 든 광고비를 「배송비·포장비」에 더해 넣으세요. 광고에 10만원을 써서 50개를 팔았다면 한 개에 2,000원입니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/vat/', title: '부가세 계산기', sub: '공급가와 부가세 나누기' }, { href: '/discount/', title: '할인율', sub: '몇 % 깎은 값인지' }, { href: '/percent/', title: '퍼센트', sub: '비율 구하기' }]))}
<p class="note">마진율 = (파는 값 − 원가 − 부대비용 − 수수료 − 부가세) ÷ 파는 값</p>` }));
  }

  { /* ---------- 기름값 ---------- */
    const url = '/fuel/', G = FUELS.gasoline.price, DS = FUELS.diesel.price, trips = [['서울 → 대전', 160], ['서울 → 강릉', 220], ['서울 → 광주', 300], ['서울 → 부산', 400]];
    write(url, shell({ url, title: '기름값 계산기 — 몇 km 가면 얼마, 나눠 내면 얼마', desc: '거리와 연비, 기름값을 넣으면 유류비가 나옵니다. 왕복과 여럿이 나눠 낼 때 한 사람 몫까지. 5만원어치로 몇 km를 가는지도 볼 수 있어요.', scripts, body: `
${crumb([['/', '홈'], [null, '기름값']])}
<h1 class="title">기름값 계산기</h1>
${box('fuel', grid(field('km', '거리', 'km', '100'), field('eff', '연비', 'km/L', '12'), field('price', '기름값', '원', num(G)), field('n', '나눠 낼 사람', '명', '1')) + pick('trip', '왕복', [['1', '편도', ' data-unit=""'], ['2', '왕복', ' data-unit=""']]) + sets('기름 종류', [['휘발유', `price=${G}`], ['경유', `price=${DS}`]]), { km: 100, eff: 12, price: G, n: 1, trip: '1' })}
<p class="note">기름값은 ${CARCOST_ASOF} 전국 평균입니다. 자주 가는 주유소 값으로 바꿔 넣으세요.</p>
${section('어디까지 가면 얼마', `편도 · 휘발유 ${num(G)}원 · 거리는 어림`, table(['', '거리', '연비 10', '연비 15'], trips.map(([t, k]) => ({ cells: [t, `${k}km`, won(Math.round(k / 10 * G / 100) * 100), won(Math.round(k / 15 * G / 100) * 100)] }))))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['내 차 연비를 모르겠어요', '기름을 가득 채우고 달린 거리를 0으로 맞춘 뒤, 다음에 다시 가득 채울 때 들어간 리터로 나누세요. 500km를 달리고 40리터가 들어갔다면 12.5km/L입니다.'],
  ['표시 연비보다 적게 나와요', '막히는 길, 겨울, 짧은 거리에서는 더 떨어집니다. 표시 연비에서 10~20% 낮춰 넣으면 실제와 비슷해요.'],
  ['전기차는요', '연비에 1kWh로 가는 거리(보통 5km 안팎), 기름값에 충전 요금(1kWh 값)을 넣으면 됩니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/carcost/', title: '자동차 유지비', sub: '한 달에 모두 얼마' }, { href: '/car-tax/', title: '자동차세', sub: '1월에 한 번에 내면' }, { href: '/split/', title: '더치페이', sub: '여럿이 나눠 낼 때' }]))}
<p class="note">근거: ${ext('https://www.opinet.co.kr', '한국석유공사 오피넷')} 전국 평균 판매가격. 통행료와 주차비는 넣지 않았습니다.</p>` }));
  }

  { /* ---------- 월세 수익률 ---------- */
    const url = '/rent-yield/', y = (p, m) => (rentYield({ price: p, deposit: 1000, rent: m }).y * 100).toFixed(1) + '%';
    write(url, shell({ url, title: '월세 수익률 계산기 — 오피스텔·상가 임대수익률', desc: '집값, 보증금, 월세를 넣으면 1년 수익률이 나옵니다. 대출 이자와 취득세 같은 살 때 든 돈까지 넣을 수 있어요. 대출을 받으면 수익률이 오르는지 내리는지도 바로 보입니다.', scripts, body: `
${crumb([['/', '홈'], [null, '월세 수익률']])}
<h1 class="title">월세 수익률 계산기</h1>
${box('yield', grid(field('price', '집값', '만원', '20,000'), field('deposit', '받을 보증금', '만원', '2,000'), field('rent', '받을 월세', '만원', '80'), field('cost', '살 때 든 돈', '만원', '0'), field('loan', '대출', '만원', '0'), field('rate', '대출 금리', '%', '4.5')) + sets('대출 예시', [['대출 없음', 'loan=0'], ['5천만', 'loan=5000'], ['1억', 'loan=10000']]), { price: 20000, deposit: 2000, rent: 80, cost: 0, loan: 0, rate: 4.5 })}
<p class="note">「살 때 든 돈」에는 취득세, 중개수수료, 수리비를 더해 넣으세요.</p>
${section('집값과 월세로 보면', '보증금 1,000만원 · 대출 없음', table(['집값', '월 50만', '월 80만', '월 100만'], [10000, 15000, 20000, 30000].map((p) => ({ cells: [manwon(p * 10000), y(p, 50), y(p, 80), y(p, 100)] }))))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['대출을 받으면 수익률이 왜 바뀌나요', '내 돈이 적게 들어가서입니다. 월세 수익률이 대출 금리보다 높으면 올라가고, 낮으면 내려가요. 금리가 오르면 반대가 될 수 있습니다.'],
  ['실제로는 이보다 적던데요', '빈 달, 수리비, 재산세, 종합소득세가 빠져 있어서입니다. 1년에 한 달은 비어 있다고 보고 월세를 조금 낮춰 넣으면 실제에 가까워요.'],
  ['상가나 오피스텔도 되나요', '됩니다. 다만 취득세가 집보다 높은 4.6%라 「살 때 든 돈」을 꼭 넣으세요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/acquisition-tax/', title: '취득세', sub: '살 때 내는 세금' }, { href: '/bokbi/', title: '복비', sub: '중개수수료' }, { href: '/loan/', title: '대출 이자', sub: '매달 갚는 돈' }]))}
<p class="note">수익률 = (1년 월세 − 1년 이자) ÷ (집값 + 살 때 든 돈 − 보증금 − 대출). 집값이 오르내리는 것은 넣지 않았습니다. 투자를 권하는 글이 아니에요.</p>` }));
  }

  { /* ---------- 대출 갈아타기 ---------- */
    const url = '/refinance/', S = (m, d) => manwon(Math.round(loanSwitch({ money: m * 1e8, months: 240, now: 4.5, next: 4.5 - d }).gain / 10000) * 10000);
    write(url, shell({ url, title: '대출 갈아타기 계산기 — 옮기면 이자 얼마 아끼나', desc: '남은 대출과 지금 금리, 새 금리를 넣으면 한 달에 얼마가 줄고 모두 얼마를 아끼는지 나옵니다. 중도상환수수료를 빼고, 몇 달이면 본전인지도 보여 줍니다.', scripts, body: `
${crumb([['/', '홈'], ['/loan/', '대출'], [null, '갈아타기']])}
<h1 class="title">대출 갈아타기 계산기</h1>
${box('switch', grid(field('money', '남은 대출', '만원', '20,000'), field('years', '남은 기간', '년', '20'), field('now', '지금 금리', '%', '4.5'), field('next', '새 금리', '%', '3.8'), field('fee', '중도상환수수료', '%', '0.6'), field('etc', '그 밖의 비용', '만원', '20')) + sets('남은 대출 예시', [['5천만', 'money=5000'], ['1억', 'money=10000'], ['3억', 'money=30000']]), { money: 20000, years: 20, now: 4.5, next: 3.8, fee: 0.6, etc: 20 })}
<p class="note">매달 같은 돈을 갚는 방식(원리금균등)이고, 남은 기간은 그대로라고 보았습니다. 받은 지 3년이 지난 대출은 수수료가 없는 곳이 많으니 0을 넣어 보세요.</p>
${section('금리가 이만큼 낮아지면', '4.5%에서 옮길 때 · 남은 기간 20년 · 비용 없음', table(['남은 대출', '0.3%p', '0.5%p', '1%p'], [1, 2, 3, 4, 5].map((m) => ({ cells: [`${m}억원`, S(m, 0.3), S(m, 0.5), S(m, 1)] }))))}
${ad()}
${section('옮기기 전에 볼 것', null, `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>중도상환수수료</b><p>지금 은행 앱에서 「중도상환」을 누르면 오늘 갚을 때 얼마인지 나옵니다.</p></div></li><li><i aria-hidden="true">2</i><div><b>새 대출의 우대 조건</b><p>월급 통장이나 카드 실적을 못 채우면 금리가 올라갑니다. 우대를 뺀 금리로도 계산해 보세요.</p></div></li><li><i aria-hidden="true">3</i><div><b>한도</b><p>새로 받는 대출이라 지금 기준으로 다시 심사합니다. <a href="/dsr/">대출 한도</a>가 줄었을 수 있어요.</p></div></li></ol>`)}
${section('자주 묻는 것', null, qa([
  ['남은 기간을 늘리면요', '한 달에 갚는 돈은 줄지만 이자는 더 냅니다. 이 계산은 기간을 그대로 두고 금리만 바꾼 값이에요.'],
  ['얼마나 낮아야 옮길 만한가요', '비용을 1~2년 안에 되찾으면 옮길 만합니다. 남은 기간이 짧거나 곧 갚을 돈이면 아끼는 것보다 비용이 클 수 있어요.'],
  ['지금 은행에서 금리를 낮출 수는 없나요', '월급이 올랐거나 신용점수가 좋아졌다면 「금리인하요구권」을 먼저 써 보세요. 은행 앱에서 신청하고 비용이 들지 않습니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/prepay-fee/', title: '중도상환수수료', sub: '지금 갚으면 얼마' }, { href: '/loan/', title: '대출 이자', sub: '새 대출을 처음부터' }, { href: '/didimdol/', title: '디딤돌대출', sub: '나라에서 싸게 빌려주는 돈' }]))}` }));
  }

  { /* ---------- 못 받은 돈 이자 ---------- */
    const url = '/late-interest/', today = new Date(Date.now() + 324e5).toISOString().slice(0, 10), from = new Date(Date.parse(today) - 180 * 864e5).toISOString().slice(0, 10);
    const day = (k, label, value, x = '') => `<label class="ye-f ev-f"><span>${label}</span><span class="ev-in"><input data-k="${k}" type="date"${x} min="2000-01-01" max="2100-12-31" value="${value}"></span></label>`, I = (m, r, d) => num(Math.floor(lateInterest({ money: m * 1e4, from: '2026-01-01', to: new Date(Date.UTC(2026, 0, 1 + d)).toISOString().slice(0, 10), rate: r }).interest));
    write(url, shell({ url, title: '지연이자 계산기 — 못 받은 돈·밀린 월급 이자는 얼마', desc: '못 받은 돈과 날짜를 넣으면 법으로 정한 이자가 나옵니다. 빌려준 돈 5%, 장사하며 생긴 돈 6%, 소송을 낸 뒤 12%, 밀린 월급과 퇴직금 20%를 나란히 보여 줍니다.', scripts, body: `
${crumb([['/', '홈'], [null, '지연이자']])}
<h1 class="title">지연이자 계산기</h1>
${box('late', pick('rate', '어떤 돈', Object.entries(LATE_RATES).sort((a, b) => a[0] - b[0]).map(([k, t]) => [k, t, ' data-unit=""'])) + grid(field('money', '못 받은 돈', '만원', '500'), field('own', '따로 정한 이율 (없으면 0)', '%', '0'), day('from', '갚기로 한 날', from), day('to', '받는 날', today, ' data-today')), { rate: '5', money: 500, own: 0, from, to: today })}
<p class="note">갚기로 한 날의 다음 날부터 셉니다. 1년은 365일로 보았어요.</p>
${section('어떤 돈에 몇 %가 붙나', '이자를 따로 정하지 않았을 때', table(['어떤 돈', '1년 이율', '근거'], [
  ['빌려준 돈, 돌려받을 보증금', '5%', ext('https://www.law.go.kr/법령/민법/제379조', '민법 379조')], ['장사하며 생긴 돈 (물건값 등)', '6%', ext('https://www.law.go.kr/법령/상법/제54조', '상법 54조')], ['소송을 내고 소장이 간 다음 날부터', '12%', ext('https://www.law.go.kr/법령/소송촉진등에관한특례법/제3조', '소송촉진법 3조')], ['밀린 월급·퇴직금', '20%', ext('https://www.law.go.kr/법령/근로기준법/제37조', '근로기준법 37조')]].map((c) => ({ cells: c }))))}
${ad()}
${section('100만원이 늦어지면', '원', table(['늦은 날', '5%', '6%', '12%', '20%'], [30, 90, 180, 365].map((d) => ({ cells: [d === 365 ? '1년' : `${d}일`, I(100, 5, d), I(100, 6, d), I(100, 12, d), I(100, 20, d)] }))))}
${section('자주 묻는 것', null, qa([
  ['밀린 월급은 언제부터 이자가 붙나요', '그만둔 뒤라면 14일이 지난 다음 날부터입니다. 다니는 중에 밀린 월급은 월급날 다음 날부터 붙어요. 회사가 파산했거나 줄 돈이 맞는지 다투는 중이면 붙지 않을 수 있습니다.'],
  ['이자를 정하지 않고 빌려줬는데 받을 수 있나요', '갚기로 한 날이 지나면 그 뒤로는 5%를 받을 수 있습니다. 갚기로 한 날까지의 이자는 미리 정했어야 받을 수 있어요.'],
  ['이자를 30%로 정했으면요', '개인끼리 빌려준 돈은 1년에 20%까지만 받을 수 있습니다. 넘는 만큼은 무효입니다.'],
  ['소송하면 처음부터 12%인가요', '아니요. 소장이 상대에게 간 다음 날부터 12%이고, 그 전까지는 5%나 6%입니다. 상대가 다툴 만한 까닭이 있었다고 법원이 보면 12%가 늦게 붙기도 해요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/retire/', title: '퇴직금', sub: '받을 돈이 얼마인지' }, { href: '/interest/', title: '이자 계산기', sub: '날짜로 세는 이자' }, { href: '/ordinary-wage/', title: '통상임금', sub: '해고예고수당까지' }]))}
<p class="note">최고 이자율 근거: ${ext('https://www.law.go.kr/법령/이자제한법/제2조', '이자제한법 2조')}. 실제로 받을 금액은 계약서와 판결문에 따라 달라집니다.</p>` }));
  }

  { /* ---------- 전월세 인상 ---------- */
    const url = '/rent-raise/', C = `${Number((CONVERSION_CAP * 100).toFixed(2))}%`, R = (d, m) => { const r = rentRaise({ deposit: d * 1e4, rent: m * 1e4 }); return { cells: [m ? `${manwon(d * 1e4)} / ${m}만` : `전세 ${manwon(d * 1e4)}`, num(Math.round(r.deposit)), m ? num(Math.round(r.rent)) : '–'] }; };
    write(url, shell({ url, title: '전월세 5% 인상 계산기 — 재계약하면 얼마까지 올릴 수 있나', desc: '지금 보증금과 월세를 넣으면 5% 올린 금액이 나옵니다. 보증금은 두고 월세만 올릴 때와 월세는 두고 보증금만 올릴 때도 함께 보여 줍니다.', scripts, body: `
${crumb([['/', '홈'], [null, '전월세 인상']])}
<h1 class="title">전월세 인상 계산기</h1>
${box('rentup', grid(field('deposit', '지금 보증금', '만원', '10,000'), field('rent', '지금 월세 (전세면 0)', '만원', '50'), field('up', '올리는 비율', '%', '5')) + sets('예시', [['전세 2억', 'deposit=20000;rent=0'], ['전세 3억', 'deposit=30000;rent=0'], ['1천에 60', 'deposit=1000;rent=60'], ['5천에 100', 'deposit=5000;rent=100']]), { deposit: 10000, rent: 50, up: 5 })}
<p class="note">한쪽만 올리는 금액은 전월세전환율 ${C}(기준금리 + 2%p)로 바꾼 값입니다. 보증금과 월세를 바꾸려면 세입자도 동의해야 해요.</p>
${section('5% 올리면', '원', table(['지금', '오른 보증금', '오른 월세'], [R(10000, 0), R(20000, 0), R(30000, 0), R(50000, 0), R(1000, 50), R(3000, 80), R(5000, 100)]))}
${ad()}
${section('언제 5%까지인가', null, table(['상황', '5% 제한'], [['세입자가 갱신을 요구한 재계약', '있어요'], ['계약 기간 중에 올릴 때', '있어요 · 1년에 한 번'], ['갱신요구권을 이미 썼고 새로 맺는 계약', '없어요'], ['새 세입자와 맺는 계약', '없어요']].map((c) => ({ cells: c }))))}
${section('자주 묻는 것', null, qa([
  ['집주인이 5%를 다 올려 달라면 줘야 하나요', '5%는 올릴 수 있는 가장 큰 폭입니다. 꼭 5%로 정해진 것은 아니라서 서로 이야기해 정합니다.'],
  ['5%보다 더 올려 줬어요', '갱신을 요구한 계약이었다면 넘는 만큼은 돌려 달라고 할 수 있습니다. 대한법률구조공단(국번 없이 132)에서 상담해 보세요.'],
  ['갱신요구권은 몇 번 쓰나요', '한 번입니다. 쓰면 2년 더 살 수 있고, 계약이 끝나기 6개월 전부터 2개월 전 사이에 말해야 합니다.'],
  ['상가도 5%인가요', '네. 상가도 5%까지입니다. 다만 보증금과 월세를 합친 금액이 지역 기준을 넘는 큰 상가는 다르게 봅니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/jeonse/', title: '전세 vs 월세', sub: '보증금을 월세로 바꾸면' }, { href: '/wolse/', title: '월세 세액공제', sub: '낸 월세 돌려받기' }, { href: '/beotimmok/', title: '버팀목 전세대출', sub: '오른 보증금 빌리기' }]))}
<p class="note">근거: ${ext('https://www.law.go.kr/법령/주택임대차보호법/제7조', '주택임대차보호법 6조의3·7조·7조의2')}, 시행령 8·9조, ${ext('https://www.law.go.kr/법령/상가건물임대차보호법시행령/제4조', '상가건물 임대차보호법 시행령 4조')}. 지역 조례로 5%보다 낮게 정할 수 있습니다.</p>` }));
  }

  { /* ---------- 연봉 인상률 ---------- */
    const url = '/raise/', net = (a) => netPay({ annual: a * 1e4, nontax: 200000, year: NY }).net, D = (a, u) => num(net(Math.round(a * (1 + u / 100))) - net(a));
    write(url, shell({ url, title: '연봉 인상률 계산기 — 몇 % 올랐고 한 달에 얼마 더 받나', desc: '지금 연봉과 새 연봉을 넣으면 인상률이 나오고, 세금과 보험료를 뗀 뒤 한 달에 얼마를 더 받는지 알려 줍니다. 연봉별로 3%, 5%, 10% 오를 때도 비교했어요.', scripts, body: `
${crumb([['/', '홈'], ['/salary/', '연봉'], [null, '인상률']])}
<h1 class="title">연봉 인상률 계산기</h1>
${box('raise', `<input type="hidden" data-k="year" value="${NY}">` + grid(field('now', '지금 연봉', '만원', '4,000'), field('next', '새 연봉', '만원', '4,200')) + sets('연봉 예시', [['3천 → 3,200', 'now=3000;next=3200'], ['5천 → 5,300', 'now=5000;next=5300'], ['6천 → 7천', 'now=6000;next=7000']]), { now: 4000, next: 4200, year: NY })}
<p class="note">${NY}년 요율, 본인 1인, 식대 20만원 비과세로 계산했습니다.</p>
${section('오르면 한 달에 더 받는 돈', '세금과 보험료를 뗀 뒤 · 원', table(['지금 연봉', '3%', '5%', '10%'], [3000, 3500, 4000, 5000, 6000, 8000, 10000].map((a) => ({ cells: [`<a href="/salary/${a}/">${manwon(a * 1e4)}</a>`, D(a, 3), D(a, 5), D(a, 10)] }))))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['인상률은 어떻게 구하나요', '(새 연봉 − 지금 연봉) ÷ 지금 연봉 × 100입니다. 4,000만원이 4,200만원이 되면 200 ÷ 4,000이라 5%예요.'],
  ['5% 올랐는데 통장은 5%가 안 늘어요', '많이 벌수록 세금 비율이 높아져서입니다. 오른 돈에서 보험료와 세금을 떼고 나면 연봉보다 조금 덜 늘어납니다.'],
  ['성과급도 넣나요', '계약서에 적힌 연봉끼리 비교하는 게 맞습니다. 한쪽에만 성과급이 들어 있으면 인상률이 크게 달라져요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/negotiate/', title: '연봉 협상 근거', sub: '물가와 내 위치로 정리' }, { href: '/inflation/', title: '물가 계산기', sub: '물가보다 더 올랐는지' }, { href: '/rank/', title: '연봉 순위', sub: '나는 상위 몇 %' }]))}` }));
  }

  { /* ---------- 2027 전세대출·DSR ---------- */
    const url = '/2027/loan/', FSC = 'https://www.fsc.go.kr/no040101?cnId=3374', yn = (k, l, a, b) => `<p class="wk-q">${l}</p>` + pick(k, l, [[a[0], a[1], ' data-unit=""'], [b[0], b[1], ' data-unit=""']]);
    write(url, shell({ url, title: '2027년 전세대출 바뀌는 것 — 1주택자 보증 70%, 나는 막히나', desc: '2027년 1월 1일부터 1주택자 전세대출 보증이 줄고, 세놓은 아파트에 살아 본 적이 없으면 전세대출이 막힙니다. 다섯 가지만 고르면 내가 해당하는지 나와요. DSR 소득 계산이 바뀌는 것도 정리했습니다.', scripts, body: `
${crumb([['/', '홈'], ['/2027/', '2027년 달라지는 돈'], [null, '대출']])}
<h1 class="title">2027년 전세대출, 나는 막히나</h1>
${box('jeonse27', yn('own', '부부가 가진 집', ['1', '한 채'], ['0', '없어요']) + yn('apt', '가진 집이 수도권·규제지역 아파트인가요', ['1', '네'], ['0', '아니요']) + yn('let', '남에게 세를 줬나요', ['1', '네'], ['0', '아니요·가족에게']) + yn('lived', '나나 배우자가 그 집에 살아 본 적', ['0', '없어요'], ['1', '있어요']) + yn('area', '새로 빌릴 전셋집', ['1', '수도권·규제지역'], ['0', '그 밖의 지역']), { own: '1', area: '1', apt: '1', let: '1', lived: '0' })}
<p class="note">가족은 나와 배우자의 부모·자녀를 말합니다. 집이 없으면 「없어요」와 새로 빌릴 곳만 고르면 됩니다. 두 채 넘게 있으면 은행에 물어보세요.</p>
${section('보증 비율 — 새로 빌릴 집 기준', '은행이 전세대출을 떼였을 때 대신 갚아 주는 몫', table(['', '2026년', '2027년'], [['집 없음 · 수도권·규제지역', '80%', '80%'], ['집 없음 · 그 밖', '90%', '90%'], ['한 채 · 수도권·규제지역', '80%', '<b>70%</b>'], ['한 채 · 그 밖', '90%', '<b>80%</b>']].map((c) => ({ cells: c }))))}
<p class="note">보증이 줄면 은행이 질 위험이 커져서 금리가 오르거나 한도가 줄 수 있습니다.</p>
${ad()}
${section('DSR은 소득을 다르게 봐요', '1월 1일부터 · 갑자기 오른 소득은 평균으로', table(['소득이 오른 폭', '계산에 쓰는 소득', '예'], [['20%까지', '최근 1년', '5,000만 → 5,500만이면 5,500만원'], ['20% 넘게', '최근 2년 평균', '4,000만 → 5,000만이면 4,500만원'], ['30% 넘게', '최근 3년 평균', '3,500만 → 4,000만 → 6,000만이면 4,500만원']].map((c) => ({ cells: c }))))}
<p class="note">이직하거나 승진해 연봉이 많이 오른 해라면 빌릴 수 있는 돈이 생각보다 적을 수 있어요. <a href="/dsr/">대출 한도 계산기</a>에 평균 소득을 넣어 보세요.</p>
${section('그대로인 것', null, `<div class="doc"><ul><li>집값 대비 한도(LTV): 규제지역 40%, 그 밖 70%</li><li>DSR 비율: 은행 40%, 2금융권 50%</li><li>수도권·규제지역 주택담보대출 한도: 집값 15억원까지 6억원, 25억원까지 4억원, 그 위는 2억원</li></ul></div>`)}
${section('자주 묻는 것', null, qa([
  ['지금 받아 둔 전세대출은요', '막히는 경우에 해당하면 만기를 늘리는 것도 원칙적으로 안 됩니다. 만기가 2027년이라면 은행에 미리 물어보세요.'],
  ['한 번이라도 살았으면 괜찮나요', '네. 나나 배우자가 그 집에 산 적이 있으면 막히는 대상이 아닙니다. 다만 보증 비율은 70%로 줄어요.'],
  ['부모님께 세를 줬어요', '나와 배우자의 부모나 자녀에게 세를 준 집은 빠집니다.'],
  ['청년은 더 쉬워진다던데요', '월세처럼 나눠 갚으며 집을 사는 「청년미래보금자리론」과, 전세와 월세 대출을 함께 보증하는 상품이 2027년 1월에 나올 예정입니다. 날짜와 조건은 아직 확정되지 않았습니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/dsr/', title: '대출 한도 DSR', sub: '연봉으로 얼마까지' }, { href: '/beotimmok/', title: '버팀목 전세대출', sub: '집 없는 사람의 싼 대출' }, { href: '/rent-raise/', title: '전월세 인상', sub: '재계약하면 얼마까지' }]))}
<p class="note">근거: ${ext(FSC, '금융위원회 「부동산 시장 안정을 위한 금융 종합대책」(2026년 8월 13일)')}. 12월 27일에 원문을 읽고 정리했습니다. 예외가 있을 수 있으니 계약하기 전에 은행에서 꼭 확인하세요.</p>` }));
  }

  { /* ---------- 근무시간 ---------- */
    const url = '/work-hours/', at = (k, l, v) => `<label class="ye-f ev-f"><span>${l}</span><span class="ev-in"><input data-k="${k}" type="time" value="${v}"></span></label>`;
    const T = [['09:00', '18:00', 60], ['08:30', '17:30', 60], ['10:00', '19:00', 60], ['09:00', '16:00', 60], ['13:00', '22:00', 60], ['18:00', '23:00', 30], ['22:00', '07:00', 60], ['07:00', '19:00', 60]].map(([f, t, r]) => { const q = shift({ from: f, to: t, rest: r }); return { cells: [`${f} ~ ${t}`, `${r}분`, hm(q.work), hm(q.work * 5), q.night ? hm(q.night) : '–'] }; });
    write(url, shell({ url, title: '근무시간 계산기 — 출근·퇴근 시각으로 일한 시간과 받을 돈', desc: '출근과 퇴근 시각, 쉬는 시간을 넣으면 하루와 일주일에 일한 시간이 나옵니다. 야간과 연장 시간을 따로 세고, 시급을 넣으면 주휴수당까지 더한 돈도 보여 줍니다.', scripts, body: `
${crumb([['/', '홈'], [null, '근무시간']])}
<h1 class="title">근무시간 계산기</h1>
${box('shift', grid(at('from', '출근', '09:00'), at('to', '퇴근', '18:00'), field('rest', '쉬는 시간', '분', '60'), field('days', '일주일에', '일', '5'), field('wage', '시급 (몰라도 돼요)', '원', num(MIN))) + pick('five', '직원 수', [['0', '직원 5명 미만', ' data-unit=""'], ['1', '5명 이상', ' data-unit=""']]), { from: '09:00', to: '18:00', rest: 60, days: 5, wage: MIN, five: '0' })}
<p class="note">퇴근이 출근보다 이르면 다음 날 퇴근으로 봅니다. 야간은 밤 10시부터 아침 6시까지입니다. 밤에 쉬었다면 야간 시간이 그만큼 줄어요. 직원이 5명 이상이면 연장·야간수당을 더합니다.</p>
${section('자주 있는 근무 시간', '일주일은 5일', table(['출근 ~ 퇴근', '휴게', '하루', '일주일', '야간'], T))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['점심시간도 일한 시간인가요', '아니요. 자유롭게 쓸 수 있는 쉬는 시간은 빼고 셉니다. 손님을 기다리거나 전화를 받아야 했다면 일한 시간이에요.'],
  ['얼마나 쉬어야 하나요', '4시간 일하면 30분, 8시간 일하면 1시간 이상입니다. 일하는 도중에 줘야 하고, 퇴근을 앞당기는 것으로 대신할 수 없어요.'],
  ['연장근무는 언제부터인가요', '하루 8시간 또는 일주일 40시간을 넘긴 시간입니다. 직원이 5명 이상이면 넘긴 시간에 시급의 절반을 더 줘야 합니다.'],
  ['일주일에 몇 시간까지 일할 수 있나요', '40시간에 연장 12시간을 더해 52시간까지입니다. 직원이 30명 미만인 회사는 서로 글로 합의하면 8시간을 더할 수 있고, 5명 미만인 곳은 이 제한이 없습니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/hourly/', title: '알바 월급', sub: '세금까지 떼고 받는 돈' }, { href: '/juhyu/', title: '주휴수당', sub: '일주일에 하루치 더' }, { href: '/overtime/', title: '야근·휴일수당', sub: '월급으로 계산' }]))}
<p class="note">근거: ${ext('https://www.law.go.kr/법령/근로기준법/제50조', '근로기준법 50조')}, 53조(연장), 54조(휴게), 56조(가산수당). 5명 미만인 곳에 적용되지 않는 조항은 시행령 별표 1을 따랐습니다.</p>` }));
  }

  { /* ---------- 코인 세금 ---------- */
    const url = '/coin-tax/', J = 'https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=292829';
    write(url, shell({ url, title: '코인 세금 계산기 — 2027년 아니고 2029년부터, 얼마 내나', desc: '코인(가상자산) 세금은 2027년에서 2029년 1월 1일로 미뤄졌습니다. 산 돈과 판 돈을 넣으면 2029년부터 낼 세금이 나옵니다. 1년에 250만원까지는 세금이 없습니다.', scripts, body: `
${crumb([['/', '홈'], [null, '코인 세금']])}
<h1 class="title">코인 세금 계산기</h1>
${box('coin', pick('when', '언제 파나', [['2028', '2028년까지', ' data-unit=""'], ['2029', '2029년부터', ' data-unit=""']]) + grid(field('sell', '1년 동안 판 돈', '만원', '3,000'), field('buy', '그 코인을 산 돈', '만원', '2,000'), field('fee', '거래 수수료', '만원', '3'), field('loss', '2029년부터 본 손실', '만원', '0')), { when: '2028', sell: 3000, buy: 2000, fee: 3, loss: 0 })}
<p class="note">2027년과 2028년에 판 코인에는 세금이 없습니다. 신고할 것도 없어요.</p>
${section('무엇이 정해졌나', '2026년 12월 22일 공포', table(['', '내용'], [['시작하는 날', '2029년 1월 1일부터 판 것'], ['세금 없는 금액', '1년에 250만원'], ['세율', '22% (지방소득세 포함)'], ['손실', '3년 동안 다음 이익에서 뺌 <b>새로 생김</b>'], ['낼 때', '이듬해 5월에 신고']].map((c) => ({ cells: c }))))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['예전에 싸게 산 코인은 어떻게 하나요', '2028년 12월 31일 값과 실제로 산 값 가운데 높은 쪽을 산 값으로 봅니다. 그날까지 오른 만큼에는 세금이 붙지 않아요.'],
  ['코인끼리 바꿔도 세금이 있나요', '네. 2029년부터는 다른 코인으로 바꾸는 것도 판 것으로 봅니다.'],
  ['산 값을 모르면요', '2029년 뒤에 산 코인의 값을 확인하기 어려우면, 판 돈의 절반 안에서 정한 비율을 산 값으로 쳐 줍니다. 비율은 시행령에서 정합니다.'],
  ['또 미뤄질 수도 있나요', '이번이 네 번째로 미룬 것입니다. 지금 법으로는 2029년부터이고, 바뀌면 이 쪽도 고칩니다.'],
  ['지금까지 잃은 돈도 빼 주나요', '아니요. 2029년부터 생긴 손실만 됩니다. 그해 손실을 이듬해 5월에 신고해 두어야 다음 3년 동안 뺄 수 있어요.'],
  ['주식 손실과 합칠 수 있나요', '아니요. 코인 이익에서는 코인 손실만 뺄 수 있습니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/overseas-stock/', title: '해외주식 세금', sub: '이쪽은 지금도 내요' }, { href: '/averaging/', title: '물타기 계산기', sub: '더 사면 평균값이 얼마' }, { href: '/2027/tax/', title: '2027년 바뀌는 세금', sub: '프리랜서·월세·양도세' }]))}
<p class="note">근거: ${ext(J, '소득세법(법률 제22151호)')} 제21조·제37조·제46조의3·제64조의3과 부칙. 12월 27일에 원문을 읽고 정리했습니다. 투자를 권하는 글이 아닙니다.</p>` }));
  }

  { /* ---------- 중소기업 소득세 감면 ---------- */
    const url = '/sme-tax/', J = 'https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=292831';
    write(url, shell({ url, title: '중소기업 소득세 감면 계산기 — 청년 90%, 2027년부터 최대 10년', desc: '중소기업에 다니면 소득세를 청년은 90%, 60세 이상·장애인·경력단절은 70% 넘게 깎아 줍니다. 월급을 넣으면 한 달과 1년에 얼마를 아끼는지 나와요. 2027년부터 바뀌는 기간과 신청 방법도 정리했습니다.', scripts, body: `
${crumb([['/', '홈'], [null, '중소기업 소득세 감면']])}
<h1 class="title">중소기업 소득세 감면 계산기</h1>
${box('sme', `<input type="hidden" data-k="year" value="${NY}">` + pick('who', '누구', [['1', '청년 (15~34세)', ' data-unit=""'], ['0', '60세 이상·장애인·경력단절', ' data-unit=""']]) + grid(field('pay', '세전 월급', '만원', '300')) + sets('월급 예시', [250, 350, 400, 500].map((p) => [`${p}만`, `pay=${p}`])) + pick('nontax', '식대 비과세', [['200000', '식대 20만원 비과세', ' data-unit=""'], ['0', '비과세 없음', ' data-unit=""']]), { who: '1', pay: 300, nontax: '200000', year: NY })}
<p class="note">나이는 입사한 날로 봅니다. 군대에 다녀왔으면 그 기간(6년까지)을 나이에서 빼요. 본인 1인 기준으로 매달 떼는 세금을 센 어림값입니다. 깎아 주는 소득세는 1년에 200만원까지인데, 감면을 받으면 근로소득 세액공제가 같은 비율로 줄어서 실제로 덜 내는 돈은 그보다 적어요.</p>
${section('2027년부터 이렇게 바뀌어요', '2026년 12월 22일 공포 · 회사가 있는 지역에 따라', table(['지역', '청년 (90%)', '그 밖'], [['1권역', '5년', '3년 · 70%'], ['2권역', '<b>6년</b>', '3년 · <b>75%</b>'], ['3권역', '<b>7년</b>', '3년 · <b>80%</b>'], ['4권역', '<b>10년</b>', '3년 · <b>90%</b>']].map((c) => ({ cells: c }))))}
<p class="note">어느 지역이 몇 권역인지는 시행령에서 정합니다. 2026년까지는 지역과 상관없이 청년 5년·90%, 그 밖 3년·70%예요.</p>
${ad()}
${section('받는 방법', null, `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>신청서 쓰기</b><p>「중소기업 취업자 소득세 감면신청서」를 씁니다. 홈택스에서 받을 수 있어요.</p></div></li><li><i aria-hidden="true">2</i><div><b>회사에 내기</b><p>입사한 다음 달 말일까지 냅니다. 늦었어도 내면 받을 수 있으니 회사에 물어보세요.</p></div></li><li><i aria-hidden="true">3</i><div><b>지난해 못 받은 것은</b><p>5년 안이라면 세무서에 「경정청구」를 해서 돌려받을 수 있습니다.</p></div></li></ol>`)}
${section('안 되는 곳', null, table(['되는 곳', '안 되는 곳'], [['제조·건설·도소매', '은행·보험'], ['음식점·숙박', '술집·카페'], ['정보통신·연구개발', '병원'], ['광고·디자인·엔지니어링', '변호사·세무사 사무실'], ['컴퓨터·기술 학원', '그 밖의 학원'], ['사회복지', '공공기관']].map((c) => ({ cells: c }))))}
${section('자주 묻는 것', null, qa([
  ['이미 다니고 있는데 늘어난 기간을 받나요', '네. 2025년 12월 31일에 감면 기간이 남아 있던 사람은 2027년에 버는 돈부터 늘어난 기간을 적용받습니다.'],
  ['회사를 옮기면 처음부터 다시 세나요', '아니요. 처음 감면받은 입사일부터 이어서 셉니다. 옮긴 회사도 중소기업이면 남은 기간 동안 받을 수 있고, 신청서는 새 회사에 다시 냅니다.'],
  ['언제까지 있는 제도인가요', '2029년 12월 31일까지 입사한 사람이 받을 수 있습니다. 2026년 말에 끝날 예정이었는데 3년 늘었어요.'],
  ['사장님 가족도 되나요', '안 됩니다. 대표와 그 배우자, 부모·자녀 같은 친족, 회사 임원, 일용직은 빠집니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/yearend/', title: '연말정산', sub: '환급받을 돈 미리 보기' }, { href: '/monthly/', title: '월급 실수령액', sub: '4대보험까지 뗀 돈' }, { href: '/youth-savings/', title: '청년미래적금', sub: '중소기업이면 더 받아요' }]))}
<p class="note">근거: ${ext(J, '조세특례제한법(법률 제22152호)')} 제30조와 부칙 제12조, 같은 법 시행령 제27조. 12월 27일에 원문을 읽고 정리했습니다. 업종은 회사의 주된 사업으로 봅니다.</p>` }));
  }

  { /* ---------- ISA ---------- */
    const url = '/isa/', J = 'https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=292831';
    write(url, shell({ url, title: 'ISA 계산기 — 세금 얼마 아끼나, 2027년 새 생산적금융 ISA 비교', desc: '1년에 넣을 돈과 수익률을 넣으면 ISA로 아끼는 세금이 나옵니다. 일반형·서민형과 2027년 1월 1일부터 가입하는 생산적금융 ISA를 나란히 비교하고, 청년 소득공제까지 정리했습니다.', scripts, body: `
${crumb([['/', '홈'], [null, 'ISA']])}
<h1 class="title">ISA 계산기</h1>
${box('isa', pick('type', 'ISA 종류', [['basic', '일반형', ' data-unit=""'], ['low', '서민형', ' data-unit=""'], ['prod', '생산적금융', ' data-unit=""']]) + grid(field('yearly', '1년에 넣을 돈', '만원', '1,000'), field('years', '기간', '년', '3'), field('rate', '이자·배당 (1년)', '%', '4')) + sets('넣을 돈 예시', [['월 30만', 'yearly=360'], ['월 50만', 'yearly=600'], ['꽉 채워', 'yearly=2000']]), { type: 'basic', yearly: 1000, years: 3, rate: 4 })}
<p class="note">국내 주식을 팔아 번 돈에는 원래 세금이 거의 없으니, 수익률에는 이자와 배당만 넣으세요.</p>
${section('세 가지 ISA', null, table(['', '일반형·서민형', '생산적금융 (2027년 새로)'], [['세금 없는 금액', '200만원 · 서민형 400만원', '<b>전부</b>'], ['넘으면', '9.9%', '세금 없음'], ['넣을 수 있는 돈', '1년 2,000만 · 모두 1억원', '1년 2,000만 · 모두 <b>2억원</b>'], ['담는 것', '예금·적금·펀드·국내 주식', '국내 주식·국내 주식 펀드'], ['예금·적금', '돼요', '안 돼요'], ['유지 기간', '3년', '3년']].map((c) => ({ cells: c }))))}
<p class="note">서민형은 지난해 총급여 5,000만원 이하이거나 종합소득 3,800만원 이하인 사람입니다.</p>
${ad()}
${section('청년은 넣은 돈의 10%를 소득공제', '생산적금융 ISA · 1년에 200만원까지 공제', table(['1년에 넣은 돈', '소득에서 빼는 돈', '돌려받는 세금'], [500, 1000, 2000].map((m) => ({ cells: [`${num(m)}만원`, `${m / 10}만원`, `${num(Math.round(m * 0.1 * 0.066 * 100) / 100)}만~${num(Math.round(m * 0.1 * 0.165 * 100) / 100)}만원`] }))))}
<p class="note">총급여 7,500만원 이하(종합소득 6,300만원 이하)인 청년만 됩니다. 나이는 시행령에서 정해요. 돌려받는 세금은 세율 6.6%와 16.5%로 셈했습니다.</p>
${section('자주 묻는 것', null, qa([
  ['두 가지를 다 가질 수 있나요', '네. 지금 쓰는 ISA와 생산적금융 ISA를 함께 가질 수 있고, 한도도 따로 셉니다.'],
  ['3년 안에 깨면요', '아낀 세금을 다시 냅니다. 넣은 원금 안에서 꺼내는 것은 괜찮지만, 청년 소득공제를 받았다면 꺼낸 만큼 세금을 돌려줘야 해요.'],
  ['해외 주식 ETF도 되나요', '일반형과 서민형에서는 국내에 상장된 해외 ETF를 담을 수 있습니다. 생산적금융 ISA에서는 안 돼요.'],
  ['3년이 지나면 어떻게 하나요', '연금저축이나 IRP로 옮기면 옮긴 돈의 10%(300만원까지)를 세액공제 한도에 더해 줍니다.'],
  ['누구나 되나요', '19세부터 만들 수 있고, 일해서 번 돈이 있으면 15세부터 됩니다. 지난 3년 사이 이자와 배당이 1년에 2,000만원을 넘은 해가 있으면 안 됩니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/irp/', title: '연금저축·IRP', sub: '세액공제 얼마 받나' }, { href: '/youth-savings/', title: '청년미래적금', sub: '정부가 보태 주는 적금' }, { href: '/savings/', title: '적금 이자', sub: '세금 떼고 받는 돈' }]))}
<p class="note">근거: ${ext(J, '조세특례제한법(법률 제22152호)')} 제91조의18·제91조의29·제129조의2. 12월 27일에 원문을 읽고 정리했습니다. 투자를 권하는 글이 아니에요. 상품이 나오는 날은 증권사마다 다를 수 있습니다.</p>` }));
  }

  { /* ---------- 고향사랑기부 ---------- */
    const url = '/hometown/', J = 'https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=292831', B = (m, k) => num(hometown({ money: m * 1e4, mid: HOME_AREA[k][1], top: HOME_AREA[k][2] }).back);
    write(url, shell({ url, title: '고향사랑기부 세액공제 계산기 — 10만원·20만원 하면 얼마 돌려받나', desc: '고향사랑기부제로 기부할 돈을 넣으면 연말정산에서 돌려받는 세금과 답례품이 나옵니다. 10만원은 전부, 20만원은 14만 4천원을 돌려받아요. 2027년부터 지역에 따라 달라지는 것도 비교했습니다.', scripts, body: `
${crumb([['/', '홈'], ['/yearend/', '연말정산'], [null, '고향사랑기부']])}
<h1 class="title">고향사랑기부 계산기</h1>
${box('hometown', grid(field('money', '기부할 돈', '만원', '10')) + sets('금액 예시', [['10만', 'money=10'], ['20만', 'money=20'], ['30만', 'money=30'], ['50만', 'money=50'], ['100만', 'money=100']]) + pick('dis', '받는 곳', [['0', '보통 지역', ' data-unit=""'], ['1', '특별재난지역', ' data-unit=""']]), { money: 10, dis: '0' })}
<p class="note">그해 낼 세금보다 많이 돌려받을 수는 없습니다. 세금이 없는 해라면 돌려받을 것도 없어요.</p>
${section('얼마를 하면 얼마를 돌려받나', '원 · 보통 지역', table(['기부', '2026년', '2027년 3권역', '2027년 4권역'], [10, 20, 30, 50, 100, 500].map((m) => ({ cells: [`${num(m)}만원`, B(m, 0), B(m, 2), B(m, 3)] }))))}
<p class="note">2027년 1·2권역은 2026년과 같습니다. 어느 지역이 몇 권역인지는 시행령에서 정합니다.</p>
${ad()}
${section('하는 방법', '2027년에 한 기부는 2028년 초 연말정산에 들어가요', `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>「고향사랑e음」에서 기부하기</b><p>내가 사는 시·군·구와 시·도만 빼고 어디든 됩니다. 농협은행 창구에서도 할 수 있어요.</p></div></li><li><i aria-hidden="true">2</i><div><b>답례품 고르기</b><p>기부한 돈의 30%만큼 포인트가 생깁니다. 쌀, 고기, 과일, 지역 상품권 같은 것을 골라요.</p></div></li><li><i aria-hidden="true">3</i><div><b>연말정산</b><p>기부 내역은 국세청 간소화 서비스에 올라옵니다. 회사에 간소화 자료를 낼 때 함께 들어가요.</p></div></li></ol>`)}
${section('자주 묻는 것', null, qa([
  ['10만원을 하면 정말 이득인가요', '낼 세금이 10만원 넘게 있다면 10만원을 모두 돌려받고 3만원어치 답례품을 받습니다.'],
  ['부부가 각자 할 수 있나요', '네. 이름마다 따로 셉니다. 다만 세금을 내지 않는 배우자 이름으로 하면 돌려받을 것이 없어요.'],
  ['배우자가 한 기부를 내가 공제받을 수 있나요', '아니요. 본인 이름으로 한 것만 됩니다.'],
  ['20만원이 넘으면 손해인가요', '넘는 돈은 16.5%만 돌려받습니다. 답례품 30%를 더해도 절반쯤은 정말로 기부하는 돈이에요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/yearend/', title: '연말정산', sub: '낼 세금이 얼마인지 먼저' }, { href: '/irp/', title: '연금저축·IRP', sub: '12월 31일까지 넣으면' }, { href: '/tax-receipt/', title: '내 세금 영수증', sub: '한 해 낸 세금' }]))}
<p class="note">근거: ${ext(J, '조세특례제한법')} 제58조, ${ext('https://www.law.go.kr/법령/고향사랑기부금에관한법률', '고향사랑 기부금에 관한 법률')} 제8조·시행령 제5조. 돌려받는 돈에는 지방소득세 10%를 더했습니다. 12월 27일에 원문을 읽고 정리했습니다.</p>` }));
  }

  { /* ---------- 가족끼리 돈 빌리기 ---------- */
    const url = '/family-loan/', J = 'https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=292827';
    write(url, shell({ url, title: '가족 간 차용 이자 계산기 — 부모님께 무이자로 얼마까지 빌릴 수 있나', desc: '부모님이나 가족에게 돈을 빌릴 때 이자를 얼마나 내야 증여세가 안 나오는지 계산합니다. 2억 1,739만원까지는 무이자도 되고, 3억원이면 연 1.27% 넘게 내면 돼요. 차용증에 적을 것도 정리했습니다.', scripts, body: `
${crumb([['/', '홈'], ['/gift-tax/', '증여세'], [null, '가족 간 차용']])}
<h1 class="title">가족에게 돈 빌릴 때 이자</h1>
${box('family', grid(field('money', '빌릴 돈', '만원', '30,000'), field('rate', '내는 이자 (1년)', '%', '0')) + sets('이자 예시', [['무이자', 'rate=0'], ['1%', 'rate=1'], ['2%', 'rate=2'], ['4.6%', 'rate=4.6']]), { money: 30000, rate: 0 })}
<p class="note">빌린 돈이 정말 빌린 것으로 인정될 때의 계산입니다. 갚은 기록이 없으면 원금 전부를 증여로 볼 수 있어요.</p>
${section('기준은 1년에 1,000만원', null, `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>나라에서 보는 이자는 4.6%</b><p>가족끼리도 1년에 4.6%는 받아야 한다고 봅니다.</p></div></li><li><i aria-hidden="true">2</i><div><b>덜 낸 이자가 1,000만원이 안 되면 괜찮아요</b><p>그래서 2억 1,739만원까지는 이자가 없어도 됩니다.</p></div></li><li><i aria-hidden="true">3</i><div><b>1,000만원부터는 덜 낸 이자를 증여로 봐요</b><p>이때도 증여 공제가 남아 있으면 낼 세금이 없을 수 있습니다. 성인 자녀는 10년에 5,000만원까지예요.</p></div></li></ol>`)}
${ad()}
${section('차용증에 적을 것', '두 장을 써서 한 장씩', table(['항목', '이렇게'], [['빌린 돈', '한글과 숫자로 함께'], ['갚는 날', '몇 년 몇 월까지'], ['이자', '몇 %, 매달 며칠'], ['갚는 방법', '받을 계좌 번호'], ['두 사람', '이름·주소·도장'], ['쓴 날', '돈을 보낸 날과 같게']].map((c) => ({ cells: c }))))}
<p class="note">우체국 내용증명이나 등기소·공증사무소 확정일자를 받아 두면 언제 썼는지 남습니다. ${ext('https://filecheop.com/form/loan/', '차용증 양식 쓰기')}</p>
${section('자주 묻는 것', null, qa([
  ['차용증만 있으면 되나요', '아니요. 이자와 원금을 실제로 계좌로 보낸 기록이 더 중요합니다. 무이자라면 원금이라도 매달 조금씩 갚아 두세요.'],
  ['부모님 두 분께 나눠 빌리면요', '아버지와 어머니를 한 사람으로 볼 수 있어 합쳐서 셈하는 편이 안전합니다.'],
  ['이자를 받은 부모님도 세금을 내나요', '네. 이자를 주는 사람이 27.5%를 떼어 세무서에 내고 나머지를 보내는 것이 원칙입니다.'],
  ['갚을 능력이 없는 자녀도 되나요', '소득이 없으면 빌린 것으로 인정받기 어렵습니다. 갚을 수 있는 금액으로 빌리세요.'],
  ['해마다 다시 보나요', '네. 1년이 지나면 새로 빌린 것으로 보고 다시 셈합니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/gift-tax/', title: '증여세', sub: '그냥 받으면 얼마' }, { href: '/loan/', title: '대출 이자', sub: '은행에서 빌리면' }, { href: '/acquisition-tax/', title: '취득세', sub: '집을 살 때' }]))}
<p class="note">근거: ${ext(J, '상속세 및 증여세법(법률 제22150호)')} 제41조의4, 같은 법 시행령 제31조의4, 법인세법 시행규칙 제43조. 12월 27일에 원문을 읽었고 2027년에도 같습니다. 큰돈이라면 세무사와 상의하세요.</p>` }));
  }

  { /* ---------- 금융소득종합과세 ---------- */
    const url = '/finance-tax/', J = 'https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=292829';
    write(url, shell({ url, title: '금융소득종합과세 계산기 — 이자·배당 2천만원 넘으면 세금과 건보료', desc: '이자와 배당이 1년에 2,000만원을 넘으면 5월에 세금을 더 내고 건강보험료도 오릅니다. 받은 돈과 연봉을 넣으면 얼마를 더 내는지 바로 나와요. 피하는 방법과 신고 순서도 정리했습니다.', scripts, body: `
${crumb([['/', '홈'], [null, '금융소득종합과세']])}
<h1 class="title">이자·배당 2천만원 넘으면</h1>
<p class="meta">금융소득종합과세 계산기</p>
${box('finance', `<input type="hidden" data-k="year" value="${NY}">` + grid(field('gain', '1년 이자·배당', '만원', '3,000'), field('salary', '내 연봉', '만원', '5,000')) + sets('이자·배당 예시', [2000, 2500, 5000, 10000].map((g) => [manwon(g * 1e4).replace('원', ''), `gain=${g}`])), { gain: 3000, salary: 5000, year: NY })}
<p class="note">세금 떼기 전 금액으로 넣으세요. 월급 말고 다른 소득이 없고 본인 공제만 받는 것으로 셈한 어림값입니다.</p>
${section('이렇게 셈해요', null, `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>2,000만원까지는 15.4%로 끝</b><p>은행과 증권사가 떼고 주므로 더 할 일이 없습니다.</p></div></li><li><i aria-hidden="true">2</i><div><b>넘는 돈은 월급에 얹어요</b><p>연봉이 높을수록 세율이 올라가 더 많이 냅니다. 연봉이 낮으면 더 낼 세금이 없을 때도 많아요.</p></div></li><li><i aria-hidden="true">3</i><div><b>건강보험료도 넘는 만큼</b><p>직장인은 2,000만원을 넘는 돈에 건강보험료와 장기요양보험료가 따로 붙습니다. 회사가 나눠 내지 않아요.</p></div></li></ol>`)}
${ad()}
${section('2,000만원에 넣지 않는 돈', null, table(['넣지 않아요', '넣어요'], [['ISA에서 번 이자·배당', '예금·적금 이자'], ['국내 주식을 판 차익', '국내·해외 주식 배당'], ['해외 주식을 판 차익', '펀드·국내 상장 해외 ETF 이익'], ['연금저축·IRP에서 번 돈', '빌려준 돈의 이자']].map((c) => ({ cells: c }))))}
${section('줄이는 방법', null, `<ul class="wk-list"><li><b>ISA 먼저 채우기</b> — 한 번이라도 대상이 되면 3년 동안 새로 만들 수 없습니다. <a href="/isa/">ISA 계산</a></li><li><b>받는 해 나누기</b> — 만기가 몰리지 않게 예금 만기를 다른 해로 잡습니다.</li><li><b>부부가 나눠 갖기</b> — 2,000만원은 사람마다 따로 셉니다. 배우자에게는 10년에 6억원까지 세금 없이 줄 수 있어요.</li></ul>`)}
${section('자주 묻는 것', null, qa([
  ['언제 신고하나요', '받은 다음 해 5월에 종합소득세로 신고합니다. 연말정산을 한 직장인도 따로 해야 해요.'],
  ['피부양자는 어떻게 되나요', '한 해 소득이 모두 합쳐 2,000만원을 넘으면 피부양자에서 빠지고 지역 건강보험료를 냅니다. 이자·배당만으로 넘어도 같습니다.'],
  ['고배당 기업 배당은 다르다던데요', '정해진 요건을 갖춘 상장회사의 배당은 신청하면 2,000만원 계산에서 빼고 따로 세금을 매깁니다. 이 계산기에는 넣지 않았어요.'],
  ['세전인가요, 세후인가요', '세금을 떼기 전 금액입니다. 통장에 1,692만원이 들어왔다면 세전 2,000만원이에요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/isa/', title: 'ISA', sub: '세금 얼마 아끼나' }, { href: '/nhis/', title: '건강보험료', sub: '지역가입자가 되면' }, { href: '/nhis/dependent/', title: '피부양자 자격', sub: '빠지는지 확인' }]))}
<p class="note">근거: ${ext(J, '소득세법(법률 제22151호)')} 제14조·제62조·제129조, 국민건강보험법 제71조·제76조, 조세특례제한법 제104조의27. 12월 27일에 원문을 읽었습니다. 국내 주식 배당에 더하는 금액(배당가산)과 그 공제는 넣지 않았습니다.</p>` }));
  }

  { /* ---------- 맞벌이 몰아주기 ---------- */
    const url = '/yearend/couple/', J = 'https://www.law.go.kr/법령/소득세법';
    write(url, shell({ url, title: '맞벌이 연말정산 계산기 — 자녀·부모님 누구에게 올려야 유리한가', desc: '맞벌이 부부가 자녀와 부모님, 의료비를 누구에게 올려야 세금이 가장 적은지 바로 비교합니다. 두 사람 연봉과 가족 수만 넣으면 모두 셈해서 제일 나은 것을 알려 드려요.', scripts, body: `
${crumb([['/', '홈'], ['/yearend/', '연말정산'], [null, '맞벌이']])}
<h1 class="title">맞벌이 몰아주기 계산기</h1>
${box('both', `<input type="hidden" data-k="year" value="${YE}">` + grid(field('me', '내 연봉', '만원', '6,500'), field('you', '배우자 연봉', '만원', '3,500'), field('fam', '올릴 가족', '명', '3'), field('kids', `그중 ${YE - 20}~${YE - 10}년생 자녀`, '명', '2'), field('med', '가족 의료비', '만원', '200')), { me: 6500, you: 3500, fam: 3, kids: 2, med: 200, year: YE })}
<p class="note">가족은 자녀와 부모님을 합친 수입니다. 배우자는 빼세요. 카드·보험·월세는 넣지 않은 어림값이에요.</p>
${section('무엇을 누구에게', null, table(['항목', '누구에게'], [['자녀·부모님', '보통 연봉 높은 쪽'], ['가족 의료비', '연봉 낮은 쪽도 비교'], ['자녀 교육비·보험료', '자녀를 올린 쪽'], ['자녀 카드값', '자녀를 올린 쪽'], ['내 카드값', '옮길 수 없음'], ['연금저축·IRP', '옮길 수 없음'], ['월세·청약', '세대주·계약한 쪽']].map((c) => ({ cells: c }))))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['왜 연봉이 낮은 쪽이 의료비를 공제받나요', '의료비는 연봉의 3%를 넘게 쓴 돈부터 공제합니다. 연봉이 낮으면 3%도 작아서 공제가 빨리 시작돼요. 다만 낼 세금이 적으면 돌려받을 것도 적습니다.'],
  ['자녀 한 명을 둘 다 올리면요', '안 됩니다. 한 사람은 한 쪽에만 올릴 수 있어요. 겹치면 나중에 덜 낸 세금과 가산세를 냅니다.'],
  ['자녀 둘을 나눠 올려도 되나요', '됩니다. 다만 자녀 세액공제는 한 사람에게 모을 때 둘째부터 금액이 커집니다.'],
  ['배우자를 올릴 수 있나요', '배우자 총급여가 500만원을 넘으면 안 됩니다. 맞벌이는 대부분 각자 본인만 올려요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/yearend/', title: '연말정산', sub: '카드·보험·월세까지 넣기' }, { href: '/yearend/medical/', title: '의료비 공제', sub: '얼마 써야 돌려받나' }, { href: '/guide/dependents/', title: '부양가족 조건', sub: '부모님·형제 올릴 수 있나' }]))}
<p class="note">근거: ${ext(J, '소득세법')} 제50조·제59조의2·제59조의4. ${YE}년에 번 돈 기준입니다. 국세청 홈택스의 「맞벌이 근로자 절세 안내」는 간소화 자료로 더 정확하게 비교해 줍니다.</p>` }));
  }
  { /* ---------- 의료비 세액공제 ---------- */
    const url = '/yearend/medical/', J = 'https://www.law.go.kr/법령/소득세법';
    write(url, shell({ url, title: '의료비 세액공제 계산기 — 얼마부터, 얼마 돌려받나 (연말정산)', desc: '연봉과 의료비를 넣으면 연말정산에서 돌려받는 세금이 나옵니다. 연봉 4,000만원이면 120만원을 넘게 쓴 돈부터 공제돼요. 안경·산후조리원·실손보험금은 어떻게 하는지도 정리했습니다.', scripts, body: `
${crumb([['/', '홈'], ['/yearend/', '연말정산'], [null, '의료비']])}
<h1 class="title">의료비 공제 계산기</h1>
${box('medical', `<input type="hidden" data-k="year" value="${YE}">` + grid(field('salary', '연봉', '만원', '4,000'), field('own', '한도 없는 의료비', '만원', '200'), field('family', '다른 가족 의료비', '만원', '100'), field('ivf', '난임 시술비', '만원', '0'), field('back', '받은 실손보험금', '만원', '0')), { salary: 4000, own: 200, family: 100, ivf: 0, back: 0, year: YE })}
<p class="note">「한도 없는 의료비」는 본인, 6세 이하, 65세 이상, 장애인, 중증 환자에게 쓴 돈입니다. 그 밖의 가족은 1년에 700만원까지 공제돼요.</p>
<p class="note">연봉이 3,000만원쯤이거나 더 적으면 아무 공제를 신청하지 않아도 받는 표준세액공제 13만원이 나을 때가 많습니다. 의료비 공제를 받으면 이 13만원은 못 받아서, 그만큼 빼고 셈했어요.</p>
${section('되는 것과 안 되는 것', null, table(['돼요', '안 돼요'], [['병원 진료·치과·한의원', '미용·성형 수술'], ['약국 약값', '영양제·건강식품'], ['안경·렌즈 (1명 50만원)', '선글라스'], ['산후조리원 (한 번 200만원)', '간병비'], ['보청기·휠체어', '실손보험으로 받은 돈'], ['건강검진', '해외 병원비']].map((c) => ({ cells: c }))))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['부모님이 따로 사셔도 되나요', '생활비를 드리며 모시고 있다면 됩니다. 의료비는 부모님 나이와 소득을 따지지 않아요. 다만 다른 형제가 부모님을 올렸으면 안 됩니다.'],
  ['실손보험금은 꼭 빼야 하나요', '네. 보험으로 돌려받은 돈은 내가 쓴 돈이 아니어서 뺍니다. 국세청이 보험사 자료를 받으니 빠뜨리면 나중에 더 낼 수 있어요.'],
  ['카드로 내면 두 번 공제되나요', '네. 의료비를 카드로 내면 의료비 공제와 카드 공제를 함께 받습니다.'],
  ['간소화에 안 나온 병원비는요', '1월 15일에 열리고 며칠 뒤 자료가 더해집니다. 그래도 없으면 병원에서 영수증을 받아 내세요. 안경은 안경점에서 받습니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/yearend/', title: '연말정산', sub: '다른 공제까지 함께' }, { href: '/yearend/couple/', title: '맞벌이 몰아주기', sub: '의료비를 누구에게' }, { href: '/hometown/', title: '고향사랑기부', sub: '10만원은 그대로 돌려받기' }]))}
<p class="note">근거: ${ext(J, '소득세법')} 제59조의4 제2항, 같은 법 시행령 제118조의5. 돌려받는 돈에는 지방소득세 10%를 더했습니다. 미숙아·선천성이상아 의료비(20%)는 넣지 않았어요.</p>` }));
  }

  { /* ---------- 신용카드 공제 ---------- */
    const url = '/yearend/card/', J = 'https://www.law.go.kr/법령/조세특례제한법', M = () => ' data-unit=""';
    write(url, shell({ url, title: '신용카드 소득공제 계산기 — 체크카드·전통시장·대중교통까지 (연말정산)', desc: '연봉과 쓴 돈을 넣으면 신용카드 공제로 돌려받는 세금이 나옵니다. 연봉의 25%를 넘게 쓴 돈부터 공제돼요. 신용카드 15%, 체크카드 30%, 전통시장·대중교통 40%를 따로 셈하고, 무엇으로 더 쓰면 좋은지도 보여 줍니다.', scripts, body: `
${crumb([['/', '홈'], ['/yearend/', '연말정산'], [null, '신용카드 공제']])}
<h1 class="title">신용카드 공제 계산기</h1>
${box('card', `<input type="hidden" data-k="year" value="${YE}">` + grid(field('salary', '연봉', '만원', '4,000'), field('credit', '신용카드', '만원', '1,200'), field('check', '체크카드·현금영수증', '만원', '500'), field('market', '전통시장', '만원', '50'), field('transit', '대중교통', '만원', '80'), field('culture', '책·공연·영화·헬스장', '만원', '30')) + '<p class="wk-q">20세 이하 자녀</p>' + pick('kids', '20세 이하 자녀', [['0', '없음', M()], ['1', '1명', M()], ['2', '2명 이상', M()]]), { salary: 4000, credit: 1200, check: 500, market: 50, transit: 80, culture: 30, kids: '0', year: YE })}
<p class="note">카드사 앱이나 1월 15일에 열리는 홈택스 간소화에서 금액을 볼 수 있습니다. 전통시장과 대중교통에 쓴 돈은 신용카드 칸에서 빼고 넣으세요.</p>
${section('얼마나 빼 주나', '연봉의 25%를 넘게 쓴 돈에', table(['무엇으로', '공제율'], [['신용카드', '15%'], ['체크카드·현금영수증', '30%'], ['책·공연·영화·헬스장', '30% (연봉 7,000만원까지)'], ['전통시장', '40%'], ['대중교통', '40%']].map((c) => ({ cells: c }))))}
${section('한도', null, table(['20세 이하 자녀', '연봉 7,000만원까지', '7,000만원 넘으면'], [['없음', '300만원', '250만원'], ['1명', '350만원', '275만원'], ['2명 이상', '400만원', '300만원']].map((c) => ({ cells: c }))))}
<p class="note">한도를 넘으면 전통시장·대중교통·문화비 몫으로 300만원(연봉 7,000만원이 넘으면 200만원)까지 더 빼 줍니다.</p>
${ad()}
${section('안 들어가는 돈', null, `<p>세금과 공과금, 아파트 관리비, 휴대전화·인터넷 요금, 보험료, 새 차 값, 상품권, 해외에서 쓴 돈은 카드로 내도 공제되지 않습니다. 중고차는 산 값의 10%만 들어갑니다.</p>`)}
${section('자주 묻는 것', null, qa([
  ['25%까지는 무엇으로 쓰는 게 좋나요', '신용카드입니다. 25%를 채울 때는 신용카드부터 셈하므로, 혜택 좋은 카드를 먼저 쓰고 그다음부터 체크카드를 쓰면 됩니다.'],
  ['가족이 쓴 카드도 되나요', '소득이 없는 배우자, 부모님, 자녀가 쓴 돈은 됩니다. 나이는 상관없어요. 형제자매 카드는 안 됩니다.'],
  ['맞벌이면 한 사람 카드로 몰까요', '연봉이 낮은 쪽은 25%를 넘기기 쉽고, 높은 쪽은 세율이 높습니다. 두 사람 연봉을 바꿔 넣어 비교해 보세요.'],
  ['의료비도 카드 공제가 되나요', '네. 병원비를 카드로 내면 의료비 공제와 카드 공제를 함께 받습니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/yearend/', title: '연말정산', sub: '다른 공제까지 함께' }, { href: '/yearend/medical/', title: '의료비 공제', sub: '얼마부터 돌려받나' }, { href: '/yearend/couple/', title: '맞벌이 몰아주기', sub: '자녀·부모님을 누구에게' }]))}
<p class="note">근거: ${ext(J, '조세특례제한법')} 제126조의2. ${YE}년에 쓴 돈 기준이고, 돌려받는 세금은 본인 공제와 4대보험만 넣은 어림값입니다.</p>` }));
  }

  { /* ---------- 주택자금 공제 ---------- */
    const url = '/yearend/home-loan/', J = 'https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=292829';
    write(url, shell({ url, title: '전세대출·주택담보대출 이자 소득공제 계산기 (연말정산)', desc: '전세대출로 갚은 원금과 이자, 집 살 때 받은 대출의 이자를 넣으면 연말정산에서 돌려받는 세금이 나옵니다. 전세대출은 갚은 돈의 40%, 주택담보대출은 이자를 2,000만원까지 공제해요. 2027년에 바뀌는 실거주 조건도 정리했습니다.', scripts, body: `
${crumb([['/', '홈'], ['/yearend/', '연말정산'], [null, '주택자금 공제']])}
<h1 class="title">집 대출 공제 계산기</h1>
${box('homeded', `<input type="hidden" data-k="year" value="${YE}">` + grid(field('salary', '연봉', '만원', '5,000'), field('rent', '전세대출 원금+이자', '만원', '600'), field('interest', '집 살 때 대출 이자', '만원', '0'), field('sub', '청약저축 넣은 돈', '만원', '0')) + '<p class="wk-q">집 살 때 대출이라면</p>' + pick('cap', '갚는 방식', [['2000', '고정금리에 바로 나눠 갚기', ' data-unit=""'], ['1800', '둘 중 하나만', ' data-unit=""'], ['800', '둘 다 아님', ' data-unit=""'], ['600', '10년 이상 15년 미만', ' data-unit=""']]), { salary: 5000, rent: 600, interest: 0, sub: 0, cap: '2000', year: YE })}
<p class="note">1년 동안 갚은 돈을 넣으세요. 은행 앱의 「원리금 상환증명서」나 홈택스 간소화에 나옵니다. 본인 공제와 4대보험만 넣은 어림값이에요.</p>
${section('나도 되나', null, table(['', '전세대출', '집 살 때 대출'], [['집', '12월 31일에 무주택', '무주택이거나 1주택'], ['누가', '세대주 (안 받으면 세대원)', '세대주 (안 받으면 세대원)'], ['집 크기·값', '85㎡까지', '살 때 공시가격 6억원까지'], ['대출', '이사 전후 3개월 안에', '등기 뒤 3개월 안에, 내 이름으로'], ['빼 주는 돈', '갚은 원금과 이자의 40%', '낸 이자 전부'], ['한도', '청약과 합쳐 400만원', '600만~2,000만원']].map((c) => ({ cells: c }))))}
<p class="note">2023년까지 산 집은 공시가격 기준이 6억원보다 낮습니다. 전세대출은 은행이 집주인에게 바로 보낸 돈이어야 해요.</p>
${ad()}
${section('집 살 때 대출의 한도', null, table(['갚는 기간', '방식', '1년 한도'], [['15년 이상', '고정금리 + 바로 나눠 갚기', '<b>2,000만원</b>'], ['15년 이상', '둘 중 하나', '1,800만원'], ['15년 이상', '둘 다 아님', '800만원'], ['10년 이상 15년 미만', '둘 중 하나', '600만원']].map((c) => ({ cells: c }))))}
${section('2027년부터 바뀌는 것', null, `<ol class="steps wk-steps"><li><i aria-hidden="true">1</i><div><b>그 집에 살아야 공제돼요</b><p>2027년에 새로 받는 집 대출부터입니다. 2026년까지 받은 대출은 2029년에 내는 이자까지 예전대로 공제합니다. 학교·치료·직장 때문에 잠시 떠난 것은 괜찮아요.</p></div></li><li><i aria-hidden="true">2</i><div><b>떨어져 사는 부부는 둘 다</b><p>주소가 다른 부부가 각자 전세대출을 갚으면 배우자도 공제받습니다. 한도는 둘이 합쳐 400만원이에요.</p></div></li></ol>`)}
${section('자주 묻는 것', null, qa([
  ['월세와 전세대출을 함께 받을 수 있나요', '반전세라면 됩니다. 월세는 <a href="/wolse/">월세 세액공제</a>로, 보증금 대출은 이 공제로 따로 받습니다.'],
  ['대출을 갈아타면 공제가 끊기나요', '새 은행이 예전 대출을 바로 갚는 방식이면 이어집니다. 남아 있던 대출 금액까지만 됩니다.'],
  ['부모님께 빌린 전세금도 되나요', '연봉이 5,000만원 이하이고 나라에서 정한 이자율보다 낮지 않게 빌렸다면 됩니다. 이사 전후 1개월 안에 빌려야 해요.'],
  ['부부 공동명의 집은요', '대출이 내 이름이면 내가 낸 이자를 공제받습니다. 배우자 이름의 대출은 내가 공제받을 수 없어요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/yearend/', title: '연말정산', sub: '다른 공제까지 함께' }, { href: '/wolse/', title: '월세 세액공제', sub: '낸 월세의 15~17%' }, { href: '/refinance/', title: '대출 갈아타기', sub: '금리를 낮추면 얼마' }]))}
<p class="note">근거: ${ext(J, '소득세법(법률 제22151호)')} 제52조와 부칙 제8조·제9조, 같은 법 시행령 제112조. 12월 27일에 원문을 읽고 정리했습니다.</p>` }));
  }

  { /* ---------- 교육비 공제 ---------- */
    const url = '/yearend/edu/', J = 'https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=292829';
    write(url, shell({ url, title: '교육비 세액공제 계산기 — 어린이집·학원·대학 등록금 (연말정산)', desc: '자녀와 본인에게 쓴 교육비를 넣으면 연말정산에서 돌려받는 세금이 나옵니다. 유치원생부터 고등학생은 1명 300만원, 대학생은 900만원까지 15%를 빼 줘요. 2027년에 줄어드는 학원비 공제도 정리했습니다.', scripts, body: `
${crumb([['/', '홈'], ['/yearend/', '연말정산'], [null, '교육비']])}
<h1 class="title">교육비 공제 계산기</h1>
${box('edu', `<input type="hidden" data-k="year" value="${YE}">` + grid(field('salary', '연봉', '만원', '5,000'), field('own', '본인 교육비', '만원', '0'), field('kids', '유치원~고등학생', '만원', '250'), field('kidsN', '몇 명', '명', '1'), field('uni', '대학생', '만원', '0'), field('uniN', '몇 명', '명', '1')), { salary: 5000, own: 0, kids: 250, kidsN: 1, uni: 0, uniN: 1, year: YE })}
<p class="note">한 사람이 한도를 넘게 썼다면 1명 300만원, 대학생 900만원까지만 넣으세요. 본인 교육비는 한도가 없고 대학원도 됩니다.</p>
<p class="note">연봉이 3,000만원쯤이거나 더 적으면 아무 공제를 신청하지 않아도 받는 표준세액공제 13만원이 나을 때가 많습니다. 교육비 공제를 받으면 이 13만원은 못 받아서, 그만큼 빼고 셈했어요.</p>
${section('되는 것과 안 되는 것', null, table(['돼요', '안 돼요'], [['어린이집·유치원비', '초등 3학년부터의 학원비'], ['유치원생 학원·체육관', '학습지·과외'], ['초등 2학년까지 예체능 학원', '대학원 (본인만 돼요)'], ['급식비·방과후 수업', '기숙사비·학교 버스비'], ['교복 (1명 50만원)', '장학금으로 낸 학비'], ['체험학습 (1명 30만원)', '부모님 교육비'], ['대학 등록금·입학 전형료', '학자금 대출로 낸 자녀 학비']].map((c) => ({ cells: c }))))}
${section('2027년부터 줄어요', null, table(['유치원생이 다니는 학원', '2026년', '2027년부터'], [['피아노·미술·태권도', '돼요', '돼요'], ['영어·수학·놀이학교', '돼요', '<b>안 돼요</b>']].map((c) => ({ cells: c }))))}
<p class="note">2027년에 낸 돈부터입니다. 2026년에 낸 학원비는 이번 연말정산에서 그대로 공제돼요. 일주일에 한 번 넘게 다닌 곳만 됩니다.</p>
${ad()}
${section('자주 묻는 것', null, qa([
  ['맞벌이는 누가 받나요', '자녀를 부양가족으로 올린 사람이 받습니다. <a href="/yearend/couple/">누구에게 올릴지 비교하기</a>'],
  ['내 학자금 대출을 갚은 돈도 되나요', '네. 본인이 갚은 원금과 이자는 됩니다. 늦게 내서 붙은 돈은 빼요.'],
  ['학원비가 간소화에 안 보여요', '학원과 체육관은 자료를 내지 않는 곳이 많습니다. 「교육비 납입증명서」를 받아 회사에 내세요.'],
  ['아르바이트하는 대학생 자녀도 되나요', '교육비는 나이를 따지지 않고 소득도 따지지 않습니다. 등록금을 내가 냈다면 받을 수 있어요.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/yearend/', title: '연말정산', sub: '다른 공제까지 함께' }, { href: '/yearend/card/', title: '신용카드 공제', sub: '연봉의 25%부터' }, { href: '/yearend/medical/', title: '의료비 공제', sub: '연봉의 3%부터' }]))}
<p class="note">근거: ${ext(J, '소득세법(법률 제22151호)')} 제59조의4 제3항, 같은 법 시행령 제118조의6. 12월 27일에 원문을 읽었습니다. 장애인 특수교육비는 한도 없이 15%인데 여기에는 넣지 않았어요.</p>` }));
  }
  { /* ---------- 기부금 공제 ---------- */
    const url = '/yearend/donation/', J = 'https://www.law.go.kr/법령/소득세법';
    write(url, shell({ url, title: '기부금 세액공제 계산기 — 헌금·후원금·정치후원금 (연말정산)', desc: '단체 후원금, 종교단체 헌금, 정치후원금을 넣으면 연말정산에서 돌려받는 세금이 나옵니다. 기부금은 15%, 1,000만원 넘는 돈은 30%, 정치후원금은 10만원까지 전부 돌려받아요.', scripts, body: `
${crumb([['/', '홈'], ['/yearend/', '연말정산'], [null, '기부금']])}
<h1 class="title">기부금 공제 계산기</h1>
${box('donate', `<input type="hidden" data-k="year" value="${YE}">` + grid(field('salary', '연봉', '만원', '5,000'), field('general', '단체 후원금', '만원', '60'), field('church', '종교단체 헌금', '만원', '0'), field('party', '정치후원금', '만원', '10')), { salary: 5000, general: 60, church: 0, party: 10, year: YE })}
<p class="note">고향사랑기부는 셈이 달라 <a href="/hometown/">따로 계산</a>합니다. 본인 공제와 4대보험만 넣은 어림값이에요.</p>
<p class="note">연봉이 3,000만원쯤이거나 더 적으면 아무 공제를 신청하지 않아도 받는 표준세액공제 13만원이 나을 때가 많습니다. 기부금 공제를 받으면 이 13만원은 못 받아서, 그만큼 빼고 셈했어요. 정치후원금은 13만원과 함께 받습니다.</p>
${section('얼마나 돌려받나', '지방소득세까지', table(['무엇', '돌려받는 비율'], [['후원금·헌금 1,000만원까지', '16.5%'], ['1,000만원 넘는 돈', '33%'], ['정치후원금 10만원까지', '<b>전부</b>'], ['정치후원금 10만원 넘는 돈', '16.5%'], ['고향사랑기부 10만원까지', '<b>전부</b>']].map((c) => ({ cells: c }))))}
${section('한도', '연봉에서 근로소득공제를 뺀 돈에서', table(['기부한 곳', '1년 한도'], [['종교단체가 없을 때', '30%'], ['종교단체만', '10%'], ['종교단체와 다른 단체', '10% + 다른 단체 몫 (20%까지)']].map((c) => ({ cells: c }))))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['한도를 넘은 돈은 사라지나요', '아니요. 10년 동안 다음 해로 넘겨 공제받을 수 있습니다. 정치후원금과 고향사랑기부는 넘길 수 없어요.'],
  ['가족이 낸 기부금도 되나요', '소득이 기준보다 적은 배우자와 부양가족이 낸 것은 됩니다. 나이는 따지지 않아요. 정치후원금과 고향사랑기부는 본인 것만 됩니다.'],
  ['간소화에 안 보이면요', '작은 단체나 교회는 자료가 없을 때가 많습니다. 단체에서 기부금 영수증과 고유번호증 사본을 받아 회사에 내세요.'],
  ['계 모임 회비나 경조사비도 되나요', '안 됩니다. 나라에 등록된 단체에 낸 돈만 됩니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/hometown/', title: '고향사랑기부', sub: '10만원 하면 13만원' }, { href: '/yearend/', title: '연말정산', sub: '다른 공제까지 함께' }, { href: '/yearend/edu/', title: '교육비 공제', sub: '학원비·등록금' }]))}
<p class="note">근거: ${ext(J, '소득세법')} 제59조의4 제4항·제61조, 조세특례제한법 제76조. 나라에 낸 돈 같은 특례기부금은 한도가 더 큽니다. 12월 27일에 원문을 읽었습니다.</p>` }));
  }

  { /* ---------- 이번 연말정산에서 달라진 것 (2026년 귀속, 2027년 1~2월 정산) — 가을에 다음 해 것으로 새로 쓴다 ---------- */
    const url = '/yearend/changes/', J = 'https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=292829', T = 'https://www.law.go.kr/법령/조세특례제한법';
    const step = (n, b, p) => `<li><i aria-hidden="true">${n}</i><div><b>${b}</b><p>${p}</p></div></li>`;
    write(url, shell({ url, title: '2027년 연말정산 달라진 점 — 2026년 귀속, 작년과 한눈에 비교', desc: '2027년 1~2월에 하는 연말정산에서 달라진 것만 모았습니다. 자녀가 있으면 신용카드 한도가 최대 400만원, 초등 2학년까지 예체능 학원비 공제, 떨어져 사는 배우자 월세 공제까지 작년과 나란히 보여 드려요.', body: `
${crumb([['/', '홈'], ['/yearend/', '연말정산'], [null, '달라진 것']])}
<h1 class="title">이번 연말정산, 달라진 것</h1>
<p class="meta">2026년에 벌고 쓴 돈 · 2027년 1~2월에 정산</p>
${section('작년과 나란히', null, table(['', '작년 정산', '이번 정산'], [
  ['카드 한도 · 자녀 1명', '300만원', '<b>350만원</b>'], ['카드 한도 · 자녀 2명 이상', '300만원', '<b>400만원</b>'], ['초등 2학년까지 예체능 학원', '안 됨', '<b>15% 공제</b>'],
  ['소득 있는 대학생 자녀 등록금', '안 됨', '<b>공제</b>'], ['떨어져 사는 배우자 월세', '안 됨', '<b>공제</b>'], ['자녀 3명 이상 월세 집', '85㎡까지', '<b>100㎡까지</b>'],
  ['6세 이하 보육수당 비과세', '월 20만원', '<b>자녀마다 20만원</b>'], ['고향사랑기부 20만원', '11만 6,500원', '<b>14만 4,000원</b>'], ['자녀 세액공제 나이', '8세부터', '9세부터'],
].map((c) => ({ cells: c }))))}
<p class="note">카드 한도는 연봉 7,000만원까지일 때입니다. 넘으면 250만원에서 275만원(1명), 300만원(2명 이상)이 됩니다.</p>
${section('나에게 해당되나', null, `<ol class="steps wk-steps">${step(1, '20세 이하 자녀가 있다', '카드를 많이 썼다면 공제가 늘어납니다. 부양가족으로 올린 사람의 한도가 커져요. <a href="/yearend/card/">카드 공제 계산</a>')}${step(2, '초등학교 1~2학년 자녀가 있다', '피아노, 미술, 태권도 학원비를 챙기세요. 간소화에 안 나올 때가 많으니 학원에서 납입증명서를 받습니다. <a href="/yearend/edu/">교육비 공제 계산</a>')}${step(3, '주말부부다', '남편과 아내가 다른 시·군·구에서 각자 월세를 내면 둘 다 됩니다. 둘이 합쳐 1,000만원까지예요. <a href="/wolse/">월세 공제 계산</a>')}${step(4, '자녀가 2017년에 태어났다', '아동수당을 계속 받아서 자녀 세액공제에서는 빠집니다. 부양가족 공제 150만원은 그대로 받아요.')}${step(5, '올해 혼인신고를 했다', '한 사람 50만원씩 세금을 빼 줍니다. 2026년 12월 31일까지 신고한 부부가 마지막입니다.')}</ol>`)}
${ad()}
${section('2027년에 쓰는 돈부터 또 바뀝니다', '2028년 초 연말정산에서', table(['', '이번', '다음'], [
  ['월세 한도', '1,000만원', '<b>1,400만원</b>'], ['부양가족 월급 기준', '500만원', '<b>750만원</b>'], ['대중교통 공제율', '40%', '15~30%'], ['유치원생 영어·수학 학원', '공제', '안 됨'], ['자녀 세액공제 나이', '9세부터', '10세부터'], ['결혼 세액공제', '50만원', '없어짐'],
].map((c) => ({ cells: c }))))}
<p class="note">다른 세금까지 보려면 <a href="/2027/tax/">2027년 바뀌는 세금</a>을 보세요.</p>
${section('날짜', null, table(['언제', '할 일'], [['12월 31일', '연금저축·기부·혼인신고 마감'], ['1월 15일', '홈택스 간소화 열림'], ['1월 말~2월', '회사에 자료 내기'], ['2월 월급날', '돌려받거나 더 내기'], ['5월', '빠뜨린 것 직접 신고']].map((c) => ({ cells: c }))))}
${section('자주 묻는 것', null, qa([
  ['「2026년 귀속」이 무슨 뜻인가요', '2026년에 번 돈에 대한 정산이라는 뜻입니다. 실제로 하는 때는 2027년 1~2월이에요.'],
  ['중학생 자녀 학원비도 되나요', '안 됩니다. 9세 미만이거나 초등학교 2학년까지, 그것도 예체능 학원과 체육시설만 됩니다. 학교에 낸 방과후 수업료는 됩니다.'],
  ['작년에 놓친 것도 받을 수 있나요', '네. 5년 안이면 홈택스에서 「경정청구」를 하면 돌려받습니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/yearend/', title: '연말정산 환급 계산기', sub: '연봉만 넣어도 나와요' }, { href: '/yearend/couple/', title: '맞벌이 몰아주기', sub: '자녀를 누구에게' }, { href: '/yearend/medical/', title: '의료비 공제', sub: '얼마부터 돌려받나' }]))}
<p class="note">근거: ${ext(J, '소득세법')} 제12조·제59조의2·제59조의4, ${ext(T, '조세특례제한법')} 제58조·제92조·제95조의2·제126조의2와 시행령 제95조. 12월 27일에 원문을 읽고 정리했습니다.</p>` }));
  }
}
