/* 2026-12-27 많이 찾는데 없던 계산기 네 장 — 한 주제 한 쪽(숫자별 쪽은 만들지 않음)
 *  /insurance/ 4대보험 · /juhyu/ 주휴수당 · /wage/ 시급 바꾸기 · /compound/ 복리  (engine/work.mjs · src/js/work.js) */
import { RATES, YEAR, MIN_WAGE_HISTORY, MONTH_HOURS } from '../data/rates.mjs';
import { workView, workTable, insuranceSplit, wageConvert, compound, doubleYears, WAGE_KINDS } from '../engine/work.mjs';
import { partTime } from '../engine/hourly.mjs';
import { num, won, manwon } from '../engine/fmt.mjs';
import { tile, ext } from './pages-everyday.mjs';

const NY = RATES[YEAR + 1] ? YEAR + 1 : YEAR, MIN = MIN_WAGE_HISTORY[NY];
const LAW_HOL = 'https://www.law.go.kr/법령/근로기준법/제55조', LAW_SHORT = 'https://www.law.go.kr/법령/근로기준법/제18조', LAW_MIN = 'https://www.law.go.kr/법령/최저임금법시행령/제5조';

const field = (k, label, unit, value) => `<label class="ye-f ev-f${k === 'amount' || k === 'want' || k === 'pay' || k === 'wage' ? ' wide' : ''}"><span${k === 'amount' ? ' id="wk-amount-l"' : ''}>${label}</span><span class="ev-in"><input data-k="${k}" type="text" inputmode="decimal" autocomplete="off" data-comma value="${value}"><i${k === 'amount' ? ' id="wk-amount-u"' : ''}>${unit}</i></span></label>`;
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

export function buildWork({ write, shell, crumb, section, table, list, ad }) {
  const scripts = ['/js/engine.js', '/js/work.js'];
  const years = [...new Set([NY, YEAR])].map((y) => [String(y), `${y}년`]);
  const qa = (items) => `<div class="doc wk-qa">${items.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('')}</div>`;

  { /* ---------- 4대보험 ---------- */
    const url = '/insurance/', pays = [2000000, 2500000, 3000000, 3500000, 4000000, 5000000, 7000000];
    const s = pays.map((p) => insuranceSplit({ pay: p, nontax: 200000, year: NY }));
    write(url, shell({ url, title: `4대보험 계산기 ${NY} — 내가 내는 돈, 회사가 내는 돈`, desc: `월급만 넣으면 국민연금·건강보험·장기요양·고용보험을 나와 회사 몫으로 나눠 보여 줍니다. ${NY}년 요율로 세금까지 뗀 실수령액도 함께 나옵니다.`, scripts, body: `
${crumb([['/', '홈'], [null, '4대보험']])}
<h1 class="title">4대보험 계산기</h1>
${box('insurance', grid(field('pay', '세전 월급', '만원', '300')) + sets('월급 예시', [['최저임금', `pay=${MIN * MONTH_HOURS / 10000}`], ['250만', 'pay=250'], ['350만', 'pay=350'], ['500만', 'pay=500']]) + pick('nontax', '식대 비과세', [['200000', '식대 20만원 비과세'], ['0', '비과세 없음']]) + pick('year', '몇 년 요율', years), { pay: 300, nontax: '200000', year: String(NY) })}
${section(`월급별 4대보험 (${NY}년)`, '식대 20만원 비과세 · 원', table(['월급', '내 몫', '회사 몫', '실수령'], s.map((r, i) => ({ cells: [manwon(pays[i]), num(r.me), num(r.company), num(r.net)] }))))}
${ad()}
${section('자주 묻는 것', null, qa([
  ['회사는 이만큼만 내나요', '조금 더 냅니다. 고용보험에서 고용안정·직업능력개발 몫(0.25~0.85%, 회사 크기에 따라)과 산재보험(업종마다 다름)은 회사만 내요. 회사마다 달라서 위 금액에는 넣지 않았습니다.'],
  ['월급이 많아도 국민연금은 그대로인가요', `네. 국민연금은 기준소득월액 ${manwon(RATES[NY].pensionMax)}까지만 매겨서, 그보다 많이 받아도 더 늘지 않습니다. 이 상한은 해마다 7월에 바뀝니다.`],
  ['월급날 뗀 돈과 조금 달라요', '국민연금과 건강보험은 회사가 신고한 보수로 매깁니다. 월급이 바뀐 달에는 다를 수 있고, 건강보험은 이듬해 4월에 정산합니다.'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/rates/', title: '4대보험 요율표', sub: '올해와 내년 요율 나란히' }, { href: '/monthly/', title: '월급 실수령액', sub: '부양가족까지 넣어 보기' },
  { href: '/nhis/', title: '건강보험료', sub: '지역가입자라면' }, { href: '/pension/', title: '국민연금 예상 수령액', sub: '내는 만큼 얼마 받을까' }]))}
<p class="note">${NY}년 고용보험료율은 지금 시행 중인 0.9%로 계산했습니다. 바뀌면 고칩니다. 근거는 <a href="/method/">계산 기준</a>에 있습니다.</p>` }));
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
}
