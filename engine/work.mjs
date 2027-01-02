/* 4대보험(/insurance/) · 주휴수당(/juhyu/) · 시급 바꾸기(/wage/) · 복리(/compound/) — 2026-12-27
 * workView(종류, 값) 이 화면에 보일 문구를 만든다. 서버 첫 화면과 브라우저(src/js/work.js)가 같은 함수를 쓴다.
 * 값이 모자라면 { ask }, 되면 { label, value, unit, sub, tiles: [[이름, 값]], head: [], rows: [[]] } */
import { RATES, MONTH_HOURS, WEEKS_PER_MONTH, INTEREST_TAX, MIN_WAGE_HISTORY, CONVERSION_CAP } from '../data/rates.mjs';
import { netPay, grossForNet } from './tax.mjs';
import { yearEnd, earnedIncomeTaxCredit } from './yearend.mjs';
import { partTime } from './hourly.mjs';
import { num, manwon } from './fmt.mjs';
import { dailyBenefit, benefitDays } from './unemploy.mjs';
import { govBuy, govRent } from './govloan.mjs';
import { pctAmount } from './median.mjs';

const W = (n) => num(Math.round(n)) + '원';
const ASK = { ask: '숫자를 넣으면 바로 나와요' };
const pc = (x) => Number((x * 100).toFixed(3)) + '%';

/* 회사 몫 — 국민연금·건강·장기요양은 근로자와 같은 금액, 고용보험은 실업급여분만(고용안정 0.25~0.85%와 산재보험은 회사·업종마다 달라 넣지 않는다) */
export function insuranceSplit({ pay, nontax = 0, year }) {
  const p = netPay({ monthly: pay, nontax: Math.min(nontax, pay), year });
  return { ...p, me: p.insurance, company: p.pension + p.health + p.care + p.employment };
}

/* 시급으로 센 한 달 시간 — 주 40시간에 주휴 8시간이면 고용노동부 환산 209시간, 그 밖은 주 시간 × 4.345 */
export function paidHours({ day, days, holiday = true }) {
  const week = day * days, rest = holiday && week >= 15 ? Math.min(week, 40) / 5 : 0;
  const paid = week + rest;
  return { week, rest, paid, month: week === 40 && rest === 8 ? MONTH_HOURS : paid * WEEKS_PER_MONTH };
}
export const WAGE_KINDS = { hour: '시급', day: '일급', week: '주급', month: '월급', year: '연봉' };
export function wageConvert({ kind, amount, day, days, holiday = true }) {
  const h = paidHours({ day, days, holiday });
  const hour = kind === 'hour' ? amount : kind === 'day' ? amount / day : kind === 'week' ? amount / h.paid : kind === 'month' ? amount / h.month : amount / 12 / h.month;
  return { ...h, hour, dayPay: hour * day, weekPay: hour * h.paid, monthPay: hour * h.month, yearPay: hour * h.month * 12 };
}

/* 매달 초에 넣고 달마다 이자가 원금에 붙는 월복리. tax 면 마지막에 이자의 15.4%를 뗀다 */
export function compound({ base = 0, add = 0, rate, years, tax = false }) {
  const m = rate / 100 / 12, out = [];
  let bal = base;
  for (let i = 1; i <= Math.round(years * 12); i++) {
    bal = (bal + add) * (1 + m);
    if (i % 12 === 0) out.push({ year: i / 12, paid: base + add * i, total: bal });
  }
  const n = Math.round(years * 12), paid = base + add * n, cut = tax ? INTEREST_TAX : 0;
  const simple = base * m * n + add * m * n * (n + 1) / 2;
  const net = (x) => Math.round(x * (1 - cut));
  return { paid, interest: net(bal - paid), total: paid + net(bal - paid), simple: paid + net(simple), years: out.map((r) => ({ year: r.year, paid: r.paid, interest: net(r.total - r.paid), total: r.paid + net(r.total - r.paid) })) };
}
/* 두 배가 되는 데 걸리는 햇수 */
export const doubleYears = (rate) => Math.log(2) / (12 * Math.log(1 + rate / 1200));

/* 물타기 — 산 값과 수량을 더해 평균. target 이면 그 평균까지 더 사야 하는 수량 */
export function averaging({ price, qty, price2, qty2 }) {
  const cost = price * qty + price2 * qty2, n = qty + qty2, avg = n ? cost / n : 0;
  return { cost, n, avg, down: price ? avg / price - 1 : 0, now: price2 * n - cost, rateNow: cost ? price2 * n / cost - 1 : 0, rise: price2 ? avg / price2 - 1 : 0 };
}
export const sharesFor = ({ price, qty, price2, target }) => ((target - price2) * (target - price) < 0 ? Math.ceil(qty * (price - target) / (target - price2) - 1e-9) : 0);
/* 연금계좌 세액공제 — 소득세법 제59조의3: 연금저축 600만 · 퇴직연금 합쳐 900만, 총급여 5,500만 이하 15% 그 밖 12%, 2027년에 넣는 돈부터 청년(시행령)의 퇴직연금분은 15% */
export const PENSION_SAVE_MAX = 6000000, PENSION_ALL_MAX = 9000000;
export function pensionSaving({ gross, save, irp, young = false }) {
  const a = Math.min(save, PENSION_SAVE_MAX), b = Math.min(irp, PENSION_ALL_MAX - a), low = gross <= 55000000;
  const rate = low ? 0.15 : 0.12, rateIrp = low || young ? 0.15 : 0.12, tax = Math.round(a * rate + b * rateIrp);
  return { a, b, rate, rateIrp, tax, local: Math.floor(tax / 10), total: tax + Math.floor(tax / 10), room: PENSION_ALL_MAX - a - b };
}
/* 조기재취업수당 — 고용보험법 제64조: 소정급여일수 절반 이상 남기고 재취업, 구직급여일액 × 남은 일수 ÷ 2 */
export const earlyJob = ({ daily, days, left }) => ({ ok: left * 2 >= days, amount: Math.floor(daily * left / 2) });

/* 출산전후휴가 급여 — 근로기준법 제74조④(첫 60일, 다태아 75일은 회사가 유급), 고용보험법 제76조(우선지원대상기업은 전 기간, 그 밖은 60·75일 뒤 30·40·45일), 상한 고시 제2026-118호(2026.12.30) 2027년 90일 675만원 = 30일 225만원 (2026년 220만원) */
export const MAT_CAP = 2250000;
export function maternity({ wage, days = 90, big = false }) {
  const paid = days === 120 ? 75 : 60, rows = [];
  let gov = 0, firm = 0;
  for (let from = 0; from < days;) {
    const to = Math.min(days, from < paid ? Math.min(from + 30, paid) : from + 30), n = to - from, full = wage * n / 30, cap = MAT_CAP * n / 30, inPaid = from < paid;
    const g = big && inPaid ? 0 : Math.min(full, cap), f = inPaid ? full - g : 0;
    rows.push({ from: from + 1, to, gov: g, firm: f }); gov += g; firm += f; from = to;
  }
  return { gov, firm, total: gov + firm, rows, paid };
}
/* 복권 당첨금 — 소득세법 제84조(건별 200만원 이하 비과세)·제129조(3억원까지 20%, 넘는 부분 30%), 지방소득세 10% 더함. 산 값은 필요경비 */
export function lottoTax(win, cost = 1000) {
  if (win <= 2000000) return { tax: 0, local: 0, total: 0, net: win };
  const x = win - cost, tax = Math.floor(Math.min(x, 3e8) * 0.2 + Math.max(0, x - 3e8) * 0.3), local = Math.floor(tax / 10);
  return { tax, local, total: tax + local, net: win - tax - local };
}
/* 날수로 세는 이자 */
export const dayInterest = (p, rate, days) => p * rate / 100 * days / 365;

/* 파킹통장 — 한도까지 rate, 넘는 돈은 rate2. 하루 이자를 날수로 */
export function parking({ money, rate, cap = 0, rate2 = 0, days = 365 }) {
  const a = cap > 0 ? Math.min(money, cap) : money, y = a * rate / 100 + (money - a) * (rate2 || 0) / 100;
  return { year: y, day: y / 365, gross: y * days / 365, net: y * days / 365 * (1 - INTEREST_TAX), avg: money ? y / money * 100 : 0 };
}
/* 육아기 근로시간 단축 급여 — 고용보험법 시행령 제104조의2(2025.12.23 개정): 매주 처음 10시간 통상임금 100%(상한 250만·하한 50만), 나머지 80%(상한 160만·하한 50만). 제104조의4: 회사 월급과 더해 통상임금을 넘지 않게 */
export function shorterHours({ wage, before = 40, after }) {
  const cut = before - after, first = Math.min(10, cut), rest = Math.max(0, cut - 10), c = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const firm = wage * after / before, raw = c(wage, 500000, 2500000) * first / before + c(wage * 0.8, 500000, 1600000) * rest / before, gov = Math.min(raw, wage - firm);
  return { firm, gov, total: firm + gov, lost: wage - firm - gov, cut };
}
/* 전역일 — 복무 개월 수를 더한 날의 하루 전 */
export const SERVE = { army: ['육군', 18], marine: ['해병대', 18], navy: ['해군', 20], air: ['공군', 21], public: ['사회복무', 21] };
export function discharge(y, m, d, months) {
  const t = new Date(Date.UTC(y, m - 1 + months, 1)), last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  return d > last ? new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), last)) : new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), d - 1));
}
const ymd = (t) => `${t.getUTCFullYear()}년 ${t.getUTCMonth() + 1}월 ${t.getUTCDate()}일`;
/* 대출 갈아타기 — 원리금균등, 남은 기간은 그대로. 비용 = 중도상환수수료 + 그 밖의 비용 */
export function loanSwitch({ money, months, now, next, fee = 0, etc = 0 }) {
  const pay = (y) => { const i = y / 1200; return i ? money * i / (1 - Math.pow(1 + i, -months)) : money / months; }, a = pay(now), b = pay(next), cost = money * fee / 100 + etc, save = a - b;
  return { payNow: a, payNext: b, save, cost, gain: save * months - cost, back: save > 0 && cost > 0 ? Math.ceil(cost / save) : 0 };
}
/* 출근·퇴근 시각으로 일한 시간 — 퇴근이 더 이르면 다음 날로 본다. 야간은 밤 10시~아침 6시와 겹친 시간(쉬는 시간은 밤이 아닌 때에서 먼저 뺀다) */
export function shift({ from, to, rest = 0 }) {
  const m = (t) => { const x = /^(\d{1,2}):(\d{2})/.exec(t || ''); return x ? +x[1] * 60 + +x[2] : NaN; }, a = m(from); let b = m(to); if (b <= a) b += 1440;
  const lap = (s, e) => Math.max(0, Math.min(b, e) - Math.max(a, s)), nightAll = lap(0, 360) + lap(1320, 1800) + lap(2760, 3240), stay = b - a, work = stay - rest;
  return { stay, work, night: Math.min(nightAll, Math.max(0, work)), next: b >= 1440 };
}
export const hm = (m) => { const h = Math.floor(m / 60), x = Math.round(m % 60); return h && x ? `${h}시간 ${x}분` : x ? `${x}분` : `${h}시간`; };
/* 코인 세금 — 소득세법 64조의3제2항(250만원 빼고 20%, 지방소득세 2%)·46조의3(손실 3년), 2029.1.1 이후 파는 것부터(법률 제22151호). 만원이 아니라 원 */
export function coinTax({ sell, buy, fee = 0, loss = 0 }) { const gain = sell - buy - fee, after = Math.max(0, gain - loss), base = Math.max(0, after - 2500000), tax = Math.floor(base * 0.2 / 10) * 10, local = Math.floor(tax * 0.1 / 10) * 10; return { gain, base, tax, local, total: tax + local }; }
/* 중소기업 취업자 소득세 감면 — 조특법 제30조(법률 제22152호, 2027.1.1 시행): 소득세의 90%(청년)·70~90%(60세 이상·장애인·경력단절), 1년 200만원까지. 지방소득세는 줄어든 소득세의 10%. 매달 떼는 간이세액으로 어림.
 * 감면받으면 근로소득세액공제도 (1 − 감면세액 ÷ 산출세액)만 받는다(조특법 시행령 제27조⑨). 그래서 실제로 줄어드는 세금 = 감면세액 × 낼 세금 ÷ 산출세액 — 200만원 한도에 걸리면 200만원보다 적다 */
export function smeCut({ pay, nontax = 0, rate, year }) {
  const p = netPay({ monthly: pay, nontax: Math.min(nontax, pay), year }), tax = p.tax * 12, g = (pay - Math.min(nontax, pay)) * 12;
  let lo = tax, hi = tax * 3 + 1e6; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (m - earnedIncomeTaxCredit(m, g) < tax) lo = m; else hi = m; }   /* 공제하기 전 산출세액 */
  const capped = hi * rate > 2000000, cut = capped ? 2000000 * tax / hi : tax * rate;
  return { tax: tax * 1.1, cut: cut * 1.1, left: (tax - cut) * 1.1, capped };
}
/* ISA — 해마다 첫날 넣고 이자·배당을 다시 굴린다고 본다. 일반 계좌 15.4%, ISA 는 비과세 한도(일반형 200만·서민형 400만)를 넘는 몫에 9.9%(조특법 제91조의18), 생산적금융 ISA 는 0원(제91조의29, 2027.1.1~). 총 납입 1억 / 2억 */
export const ISA = { basic: { name: '일반형', free: 2000000, rate: 0.099, cap: 1e8 }, low: { name: '서민형', free: 4000000, rate: 0.099, cap: 1e8 }, prod: { name: '생산적금융', free: Infinity, rate: 0, cap: 2e8 } };
export function isa({ yearly, years, rate, type = 'basic' }) {
  const T = ISA[type]; let paid = 0, bal = 0; for (let i = 0; i < years; i++) { const d = Math.min(yearly, T.cap - paid); paid += d; bal = (bal + d) * (1 + rate / 100); }
  const gain = bal - paid, normal = gain * 0.154, tax = T.rate ? Math.max(0, gain - T.free) * T.rate : 0;
  return { paid, gain, normal, tax, save: normal - tax };
}
/* 고향사랑기부 — 조특법 제58조: 10만원까지 100/110, 20만원까지 40%(2027년 3·4권역 50%), 넘는 몫 15%(2027년 4권역 25%, 특별재난지역 30%). 지방소득세 10%를 더해 돌려받는다. 답례품 30% */
export function hometown({ money, mid = 0.4, top = 0.15 }) { const m = Math.min(money, 2e7), a = Math.min(m, 1e5) * 100 / 110 + Math.max(0, Math.min(m, 2e5) - 1e5) * mid + Math.max(0, m - 2e5) * top, back = Math.round(a * 1.1); return { back, gift: m * 0.3, cost: m - back - m * 0.3 }; }
export const HOME_AREA = [['2026년에 기부', 0.4, 0.15], ['2027년 · 1·2권역', 0.4, 0.15], ['2027년 · 3권역', 0.5, 0.15], ['2027년 · 4권역', 0.5, 0.25]];
/* 가족에게 빌린 돈 — 상증세법 제41조의4·시행령 제31조의4: 원금 × 4.6%(법인세법 시행규칙 제43조②)에서 실제 낸 이자를 뺀 값이 1년 1천만원 이상이면 그 값을 증여로 본다 */
export function familyLoan({ money, rate }) { const std = money * 0.046, paid = money * rate / 100, gain = Math.max(0, std - paid), need = Math.max(0, std - 1e7); return { std, paid, gain, gift: gain >= 1e7 ? gain : 0, need, minRate: money ? Math.max(0, 4.6 - 1e9 / money) : 0 }; }
/* 이자·배당이 2천만원을 넘을 때 — 소득세법 제14조③6·제62조: ① 넘는 몫을 다른 소득에 얹은 세금 + 2천만원 × 14% 와 ② 전부 14% + 다른 소득 세금 가운데 큰 쪽.
 * 직장인은 넘는 몫에 건강보험료(건보법 제71조·제76조②, 전액 본인)와 장기요양이 붙는다. 다른 소득은 월급만, 공제는 본인 150만원과 4대보험만 넣은 어림 */
const FI_B = [[14e6, .06, 0], [5e7, .15, 126e4], [88e6, .24, 576e4], [15e7, .35, 1544e4], [3e8, .38, 1994e4], [5e8, .4, 2594e4], [1e9, .42, 3594e4], [Infinity, .45, 6594e4]];
const fiTax = (x) => { if (!(x > 0)) return 0; const b = FI_B.find((r) => x <= r[0]); return x * b[1] - b[2]; };
const fiDed = (g) => Math.min(2e7, g <= 5e6 ? g * .7 : g <= 15e6 ? 35e5 + (g - 5e6) * .4 : g <= 45e6 ? 75e5 + (g - 15e6) * .15 : g <= 1e8 ? 12e6 + (g - 45e6) * .05 : 1475e4 + (g - 1e8) * .02);
export function financeTax({ gain, salary = 0, year }) {
  const base = (salary ? salary - fiDed(salary) - netPay({ annual: salary, nontax: 0, year }).insurance * 12 : 0) - 15e5, over = Math.max(0, gain - 2e7), was = fiTax(base) + gain * .14, now = over ? Math.max(fiTax(base + over) + 28e5, was) : was;
  const R = RATES[year], h = salary && over ? Math.floor(over / 12 * R.health * 2 / 10) * 10 : 0, care = Math.floor(h * R.care / 10) * 10;
  return { over, held: gain * .154, tax: (now - was) * 1.1, health: (h + care) * 12, net: gain * .846 - (now - was) * 1.1 - (h + care) * 12 };
}
/* 연말정산 어림 — 월급과 4대보험만으로 결정세액(지방세 포함)을 낸다 */
const yeTax = (g, o, year) => { if (!(g > 0)) return { determined: 0, total: 0 }; const p = netPay({ annual: g, nontax: 0, year }); return yearEnd({ gross: g, pension: p.pension * 12, health: (p.health + p.care) * 12, employment: p.employment * 12, ...o }); };
/* 특별세액공제(item)와 정치자금(out)으로 실제 줄어드는 세금 — 의료비·교육비·기부금 공제를 받으면 표준세액공제 13만원은 못 받는다(소득세법 제59조의4⑨).
 * 공제가 없을 때와 있을 때의 세금을 각각 유리한 쪽으로 내서 뺀다. swap: 13만원을 내놓고 받음, std: 이 금액이면 13만원 쪽이 나음 */
function creditRefund({ salary, item = 0, out = 0, year }) {
  const a = yeTax(salary, {}, year), b = yeTax(salary, { itemCredit: item, outCredit: out }, year), full = item + out, d = a.determined - b.determined, same = Math.abs(d - full) < 2, only = Math.abs(d - out) < 2;
  return { refund: (same ? full : only ? out : Math.max(0, d)) * 1.1, capped: !same && b.determined < 1, std: item > 0 && !!b.usedStandard && b.determined >= 1, swap: item > 0 && !!a.usedStandard && !b.usedStandard };
}
const STD_SUB = (r) => (r.std ? '지금은 표준세액공제 13만원을 받는 쪽이 나아요' : r.swap ? '표준세액공제 13만원 대신 받아서 그만큼 뺐어요' : '');
/* 맞벌이 몰아주기 — 가족(자녀·부모)을 누구에게 올릴지 모든 나누기를 셈해 둘의 세금 합이 가장 적은 것을 고른다. 가족 의료비는 올린 사람 쪽(나누면 둘 가운데 나은 쪽) */
export function coupleTax({ me, you, fam, kids, med = 0, year }) {
  const k = Math.min(kids, fam), rest = fam - k, all = [];
  for (let a = 0; a <= k; a++) for (let b = 0; b <= rest; b++) { const n = a + b, who = n === fam ? [1] : n === 0 ? [0] : [1, 0];
    for (const m of who) { const x = yeTax(me, { dependents: 1 + n, children: a, medical: m ? med : 0 }, year), y = yeTax(you, { dependents: 1 + fam - n, children: k - a, medical: m ? 0 : med }, year); all.push({ n, a, m, me: x.total, you: y.total, sum: x.total + y.total }); } }
  const pick = (f) => all.filter(f).sort((p, q) => p.sum - q.sum)[0];
  return { mine: pick((r) => r.n === fam), yours: pick((r) => r.n === 0), split: fam > 1 ? pick((r) => r.n > 0 && r.n < fam) : null, best: pick(() => true) };
}
/* 의료비 세액공제 — 소득세법 제59조의4②: 총급여 3% 문턱은 일반 → 한도 없는 사람 → 난임 차례로 뺀다. 일반 가족은 700만원까지, 15%(난임 30%) */
export function medicalCredit({ salary, own = 0, family = 0, ivf = 0, back = 0, year }) {
  const th = salary * 0.03; let o = own, f = family, i = ivf, b = back; const cut = (x) => { const d = Math.min(x, b); b -= d; return x - d; }; f = cut(f); o = cut(o); i = cut(i);
  let left = th; const over = (x) => { const d = Math.min(x, left); left -= d; return x - d; }; const F = Math.min(over(f), 7e6), O = over(o), I = over(i), credit = (F + O) * 0.15 + I * 0.3;
  return { th, spent: f + o + i, base: F + O + I, credit, short: Math.max(0, th - f - o - i), ...creditRefund({ salary, item: credit, year }) };
}
/* 신용카드 등 소득공제 — 조특법 제126조의2(2026년 사용분): 총급여 25% 를 신용카드 → 체크·현금·문화 → 전통시장·대중교통 차례로 채우고 남은 몫에 15·30·40%.
 * 한도 300만(7천만원 넘으면 250만), 자녀 1명 350·275, 2명 400·300. 넘친 몫은 전통시장·대중교통(·문화) 공제액만큼 300만(200만)까지 더. 7천만원 넘으면 문화비는 보통 결제로 본다 */
export function cardFull({ salary: g, credit = 0, check = 0, market = 0, transit = 0, culture = 0, kids = 0, year }) {
  const lo = g <= 7e7, C = credit + (lo ? 0 : culture), H = check + (lo ? culture : 0), M = market + transit, th = g * 0.25, spent = C + H + M;
  const a = Math.min(C, th), b = Math.min(H, th - a), c = Math.min(M, th - a - b), raw = (C - a) * 0.15 + (H - b) * 0.3 + (M - c) * 0.4, k = Math.min(2, kids), cap = lo ? [3e6, 35e5, 4e6][k] : [25e5, 275e4, 3e6][k];
  const extra = Math.min(Math.max(0, raw - cap), lo ? 3e6 : 2e6, M * 0.4 + (lo ? culture * 0.3 : 0)), ded = Math.min(raw, cap) + extra;
  const p = g > 0 ? netPay({ annual: g, nontax: 0, year }).pension * 12 : 0, refund = yeTax(g, {}, year).total - yeTax(g, { pension: p + ded }, year).total;
  return { th, spent, left: Math.max(0, th - spent), raw, cap, extra, ded, refund };
}
/* 주택자금 소득공제 — 소득세법 제52조④~⑥: 전세대출 원리금 40% + 청약(300만까지 40%, 총급여 7천만원 이하) 합쳐 400만, 여기에 주담대 이자를 더해 800만(고정+비거치 분할 2,000만, 하나만 1,800만, 10~15년 600만) */
export function homeLoanDed({ salary: g, rent = 0, sub = 0, interest = 0, cap = 8e6, year }) {
  const r = rent * 0.4, u = g <= 7e7 ? Math.min(sub, 3e6) * 0.4 : 0, first = Math.min(4e6, r + u), ded = interest > 0 ? Math.max(first, Math.min(cap, first + interest)) : first;
  /* 전세대출·집 대출 이자는 특별소득공제라 표준세액공제 13만원과 함께 못 받는다(소득세법 제59조의4⑨). 청약은 함께 된다 */
  const n = g > 0 ? netPay({ annual: g, nontax: 0, year }) : { pension: 0, health: 0, care: 0 }, subOnly = Math.min(u, ded), refund = yeTax(g, {}, year).total - yeTax(g, { pension: n.pension * 12 + subOnly, health: (n.health + n.care) * 12 + ded - subOnly }, year).total;
  return { rentDed: r, subDed: u, first, ded, refund, limit: interest > 0 ? cap : 4e6, full: interest > 0 ? first + interest > cap : r + u > 4e6 };
}
/* 교육비 세액공제 — 소득세법 제59조의4③: 15%, 대학생 1명 900만·취학 전과 초중고 1명 300만까지, 본인은 한도 없음 */
export function eduCredit({ salary, own = 0, uni = 0, uniN = 1, kids = 0, kidsN = 1, year }) {
  const base = own + Math.min(uni, 9e6 * uniN) + Math.min(kids, 3e6 * kidsN), credit = base * 0.15;
  return { spent: own + uni + kids, base, credit, ...creditRefund({ salary, item: credit, year }) };
}
/* 기부금 세액공제 — 소득세법 제59조의4④: 15%(1천만원 넘는 몫 30%), 한도는 근로소득금액의 30%(종교단체가 있으면 10% + 20% 안의 그 밖 기부). 정치자금 — 조특법 제76조: 10만원까지 100/110, 넘는 몫 15%(3천만원 넘으면 25%) */
export function donateCredit({ salary, general = 0, church = 0, party = 0, year }) {
  const inc = salary - fiDed(salary), limit = church ? inc * 0.1 + Math.min(inc * 0.2, general) : inc * 0.3, base = Math.min(general + church, limit);
  const gen = Math.min(base, 1e7) * 0.15 + Math.max(0, base - 1e7) * 0.3, par = Math.min(party, 1e5) * 100 / 110 + Math.max(0, Math.min(party, 3e7) - 1e5) * 0.15 + Math.max(0, party - 3e7) * 0.25;
  return { limit, base, over: general + church - base, gen: gen * 1.1, par: par * 1.1, ...creditRefund({ salary, item: gen, out: par, year }) };
}
/* 늦게 받은 돈의 이자 — 갚기로 한 날의 다음 날부터 받는 날까지, 1년 365일 */
export const LATE_RATES = { 5: '빌려준 돈', 6: '장사하며 생긴 돈', 12: '소송을 낸 뒤', 20: '밀린 월급·퇴직금' };
export function lateInterest({ money, from, to, rate }) { const days = Math.round((Date.parse(to) - Date.parse(from)) / 864e5); return { days, day: money * rate / 36500, interest: money * rate * days / 36500 }; }
/* 전월세 올리기 — 보증금과 월세를 각각 올린 값, 한쪽으로 몰 때는 전환율로 바꾼 값 */
export function rentRaise({ deposit = 0, rent = 0, up = 5, conv = CONVERSION_CAP }) {
  const d = deposit * up / 100, m = rent * up / 100;
  return { d, m, deposit: deposit + d, rent: rent + m, onlyRent: rent + m + d * conv / 12, onlyDeposit: deposit + d + m * 12 / conv };
}
/* 마진 — 파는 값에서 원가·배송비·수수료(파는 값의 %)를 뺀다. 부가세는 값에 들어 있다고 보고 (판 값 − 원가 − 부대비용 − 수수료) × 10/110 */
export function marginOf({ sell, cost, etc = 0, fee = 0, vat = false }) {
  const feeWon = sell * fee, left = sell - cost - etc - feeWon, vatWon = vat ? Math.max(0, left) / 11 : 0, net = left - vatWon, base = 1 - fee;
  return { feeWon, vatWon, net, rate: net / sell, even: base > 0 ? (cost + etc) / base : 0 };
}
export function priceFor({ rate, cost, etc = 0, fee = 0, vat = false }) { const k = vat ? 10 / 11 : 1, b = (1 - fee) * k - rate; return b > 0 && cost + etc > 0 ? (cost + etc) * k / b : 0; }
/* 월세 수익률 — (1년 월세 − 이자 − 비용) ÷ (집값 + 살 때 든 돈 − 보증금 − 대출). 만원 단위 */
export function rentYield({ price, deposit = 0, rent, cost = 0, loan = 0, rate = 0 }) {
  const own = price + cost - deposit - loan, interest = loan * rate / 100, year = rent * 12 - interest;
  return { own, interest, year, y: year / own, plain: price + cost - deposit > 0 ? rent * 12 / (price + cost - deposit) : null };
}
/* 일용근로자 — 소득세법 제47조②(하루 15만원 공제)·제129조①4(6%)·제59조③(산출세액의 55% 공제)·제86조(1천원 미만은 안 뗌). 지방소득세 10%. 모아서 받으면 1천원 미만인지를 합계로 본다 */
export function dayJob({ day, n = 1, lump = true, ins = 'job', year }) {
  const one = Math.max(0, day - 150000) * 0.06 * 0.45, t10 = (x) => Math.floor(x / 10 + 1e-9) * 10, cut = (x) => (x < 1000 ? 0 : t10(x)), local = (x) => t10(x * 0.1);
  let tax; if (lump) { const x = cut(t10(one) * n); tax = x + local(x); } else { const x = cut(one); tax = (x + local(x)) * n; }
  const pay = day * n, r = insuranceSplit({ pay, nontax: 0, year }), i = ins === 'all' ? r.me : ins === 'job' ? r.employment : 0;
  return { pay, tax, ins: i, net: pay - tax - i };
}
/* 법정상속분 — 민법 제1000조(순위)·제1003조(배우자)·제1009조(배우자 5할 가산)·제1112조(유류분). 2026.3.17 시행 조문으로 확인. a/b 는 한 사람 몫 */
export function heirShare({ spouse, kids = 0, parents = 0, sibs = 0 }) {
  const g = (a, b) => (b ? g(b, a % b) : a), fr = (a, b) => { const d = g(a, b); return { a: a / d, b: b / d }; };
  const [who, n, keep] = kids ? ['자녀', kids, 1 / 2] : parents ? ['부모님', parents, 1 / 3] : spouse ? ['', 0, 0] : ['형제자매', sibs, 0], tot = 2 * n + (spouse ? 3 : 0), list = [];
  if (spouse) list.push({ who: '배우자', count: 1, keep: 1 / 2, ...fr(3, tot) });
  if (n) list.push({ who, count: n, keep, ...fr(2, tot) });
  return { list };
}
/* 국내 주식 — 팔 때 0.20%: 코스피 거래세 0.05%(증권거래세법 시행령 제5조, 2025.12.31 개정) + 농특세 0.15%(농어촌특별세법 제5조①5), 코스닥 거래세 0.20%. ETF는 없음 */
export const STOCK_TAX = 0.002;
export function stockProfit({ buy, sell, n, fee = 0, etf = false }) {
  const f = fee / 100, t = etf ? 0 : STOCK_TAX, cost = buy * n, get = sell * n, fees = (cost + get) * f, tax = get * t, net = get - cost - fees - tax;
  return { cost, get, fees, tax, net, rate: net / cost * 100, even: buy * (1 + f) / (1 - f - t) };
}
/* 생계·주거급여 — 복지부 2026.7.28 제80차 중앙생활보장위원회(기준임대료 만원/월, 1~4급지). 근로소득 30% 공제: 국민기초생활보장법 시행령 제5조의2.
   34세 이하는 60만원(복지부 2025.7.31 보도자료, 2026년부터), 65세 이상(2025년부터)·장애인은 20만원을 먼저 빼고 남은 돈에서 30%를 더 뺀다.
   생계급여 = 선정기준(32%) − 소득인정액. 임차급여 = min(기준임대료, 월세+보증금 연 4%÷12) − 자기부담 30%×(소득인정액 − 생계 기준) */
export const LIVING_RENT = { 1: [38.1, 31.3, 25.9, 23.4], 2: [43.1, 35.2, 29.1, 26.5], 3: [51.4, 42.2, 34.7, 31.8], 4: [59.6, 48.8, 40.3, 36.9], 5: [61.8, 50.5, 41.8, 38.2], 6: [73.1, 59.9, 49.2, 45.2] };
export const LIVING_CUT = { mid: 0, young: 600000, old: 200000 };
export function livingAid({ n = 1, area = 1, work = 0, etc = 0, rent = 0, deposit = 0, age = 'mid' }) {
  const income = Math.round(Math.max(0, work - (LIVING_CUT[age] || 0)) * 0.7 + etc), cap = (p) => pctAmount(2027, n, p), live = cap(32), house = cap(48), real = rent + deposit * 0.04 / 12, std = Math.round(LIVING_RENT[n][area - 1] * 10000);
  const own = Math.max(0, income - live) * 0.3, home = real > 0 && income <= house ? Math.max(10000, Math.min(std, real) - own) : 0;
  return { income, live: Math.max(0, live - income), home: Math.round(home), std, caps: { live, medical: cap(40), house, edu: cap(50) } };
}
/* 자동차 취득세 — 지방세법 제12조①2, 지방세특례제한법 제22조의2(다자녀)·제66조(전기 2027년 90만·2028~2029년 70만, 수소 ~2027)·제67조(경차 ~2027). 겹치면 큰 것 하나(제180조).
   전기차는 법률 제22178호(2026.12.31 공포, 2027.1.1 시행)로 140만 → 90만원 */
export const CARBUY = { rate: { car: 0.07, light: 0.04, ev: 0.07, h2: 0.07, truck: 0.05, bike: 0.02 }, cut: { light: 750000, ev: 900000, h2: 1400000 } };
export function carBuyTax({ price, used = false, type = 'car', kids = '0' }) {
  const base = Math.floor(used ? price : price / 1.1), tax = Math.floor(base * CARBUY.rate[type] / 10) * 10, passenger = !['truck', 'bike'].includes(type);
  const own = Math.min(tax, CARBUY.cut[type] || 0);
  const fam = kids === '3' ? (passenger ? Math.min(tax, 1400000) : tax) : kids === '7' ? tax : kids === '2' ? (passenger ? Math.min(tax / 2, 700000) : tax / 2) : 0;
  const cut = Math.max(own, fam); return { base, tax, cut, by: !cut ? '' : fam > own ? 'kids' : type, pay: Math.floor((tax - cut) / 10) * 10 };
}
/* 기초연금 — basicpension.mohw.go.kr 2026년 기준(2026-12-27 확인). 해마다 1월에 선정기준액·기준연금액·근로소득 공제를 고친다 */
export const SENIOR = { year: 2026, limit: { one: 2470000, two: 3952000 }, full: 349700, workCut: 1160000, base: { big: 135000000, mid: 85000000, small: 72500000 }, cashCut: 20000000, rate: 0.04 };
export function seniorIncome({ two = false, region = 'big', work = 0, work2 = 0, pension = 0, etc = 0, house = 0, cash = 0, debt = 0 }) {
  const S = SENIOR, w = (x) => Math.max(0, x - S.workCut) * 0.7, z = (x) => Math.max(0, x);
  const income = w(work) + (two ? w(work2) : 0) + pension + etc, asset = z(z(house - S.base[region]) + z(cash - S.cashCut) - debt) * S.rate / 12;
  return { income, asset, total: income + asset, limit: two ? S.limit.two : S.limit.one };
}
/* 금액 — 국민연금이 기준연금액의 150%를 넘으면 250% − 국민연금(A급여액 산식은 가입 이력이 있어야 해서 뺌), 부부는 20% 감액, 선정기준액을 넘지 않게 */
export function seniorPay(o) {
  const F = SENIOR.full, r = seniorIncome(o); if (r.total > r.limit) return { ...r, ok: false, pay: 0 };
  const p = o.pension > F * 1.5 ? Math.min(F, Math.max(F * 0.1, F * 2.5 - o.pension)) : F, raw = o.two ? (p + F) * 0.8 : p;
  return { ...r, ok: true, raw, pay: Math.max(F * (o.two ? 0.2 : 0.1), Math.min(raw, r.limit - r.total)), linked: p < F };
}
/* 2027년 출생아 양육지원 개편 — 보건복지부 2026.12.3(예산 확정)·정부 개편안. 아동수당법 개정안은 12.21 법사위 통과, 본회의 전.
   정부가 낸 13세까지 증가액(수도권 첫째 +1,280만, 우대지역 첫째 +3,028만)과 맞춰 봤다 */
export const BABY27 = { gift: { 1: 1000, 2: 1200, 3: 1500 }, giftPlus: 500, month: 20, monthPlus: 30, home: 30, old: { first: { 1: 200, 2: 300, 3: 300 }, parent: 1800, month: 10, monthPlus: 12 } };
export function baby27({ order = 1, plus = false, home = true, months = 24 }) {
  const B = BABY27, gift = B.gift[order] + (plus ? B.giftPlus : 0), m = plus ? B.monthPlus : B.month, h = home ? B.home : 0;
  const total = gift + m * months + h * Math.min(24, months), old = B.old.first[order] + B.old.parent + (plus ? B.old.monthPlus : B.old.month) * months;
  return { gift, quarter: gift / 4, monthly: m + h, base: m, total, old, more: total - old };
}
const M = (man) => manwon(Math.round(man) * 10000) || '0원', KIDS = (v) => ({ 0: 0, 1: 1, 2: 2, 3: 3 })[v.kids] || 0;
export function workView(kind, v) {
  if (kind === 'switch') {
    if (!(v.money > 0) || !(v.years > 0) || !(v.now > 0)) return { ask: '남은 대출, 남은 기간, 지금 금리를 넣어 주세요' };
    if (!(v.next > 0)) return { ask: '옮길 곳의 금리를 넣어 주세요' };
    const o = { money: v.money * 10000, months: Math.round(v.years * 12), now: v.now, fee: v.fee || 0, etc: (v.etc || 0) * 10000 }, r = loanSwitch({ ...o, next: v.next }), mw = (x) => manwon(Math.round(Math.abs(x) / 10000) * 10000);
    return { label: r.gain > 0 ? '갈아타면 아끼는 돈' : '갈아타면 더 드는 돈', value: num(Math.abs(Math.round(r.gain / 10000))), unit: '만원', sub: r.gain > 0 ? (r.back ? `옮기는 비용은 ${r.back}개월이면 되찾아요` : '옮기는 비용이 없어요') : '지금 대출을 그대로 두는 게 나아요',
      tiles: [['지금 한 달', W(r.payNow)], ['옮기면 한 달', W(r.payNext)], ['한 달 차이', `${r.save < 0 ? '+' : r.save > 0 ? '−' : ''}${W(Math.abs(r.save))}`], ['옮기는 비용', r.cost ? mw(r.cost) : '없음']],
      head: ['새 금리', '한 달', '아끼는 돈'], rows: [0.3, 0.5, 0.7, 1, 1.5].map((d) => Math.round((v.now - d) * 100) / 100).filter((x) => x > 0).map((x) => { const q = loanSwitch({ ...o, next: x }); return [`${x}%`, W(q.payNext), (q.gain < 0 ? '−' : '') + mw(q.gain)]; }) };
  }
  if (kind === 'jeonse27') {   /* 2027.1.1 전세대출 보증 — 금융위원회 2026.8.13 */
    const metro = v.area === '1', none = v.own === '0', shut = !none && v.apt === '1' && v.let === '1' && v.lived === '0', r = none ? (metro ? 80 : 90) : metro ? 70 : 80, was = metro ? 80 : 90;
    return { label: '1월 1일부터 전세대출은', value: shut ? '막혀요' : none ? '그대로예요' : '받을 수 있어요', unit: '', sub: shut ? '새로 받는 것도, 기간을 늘리는 것도 원칙적으로 안 돼요' : none ? '집이 없으면 바뀌는 것이 없어요' : `보증 비율이 ${was}%에서 ${r}%로 줄어요`,
      tiles: [['지금 보증 비율', `${was}%`], ['1월 1일부터', shut ? '없음' : `${r}%`]], head: [], rows: [] };
  }
  if (kind === 'shift') {
    const t = shift({ from: v.from, to: v.to, rest: v.rest || 0 });
    if (!(t.stay > 0)) return { ask: '출근과 퇴근 시각을 넣어 주세요' };
    if (!(t.work > 0)) return { ask: '쉬는 시간이 일한 시간보다 길어요' };
    if (!(v.days > 0) || v.days > 7) return { ask: '일주일에 며칠 일하는지 1~7로 넣어 주세요' };
    const h = t.work / 60, wk = t.work * v.days, over = Math.max(0, t.work - 480) * v.days + Math.max(0, Math.min(t.work, 480) * v.days - 2400), need = t.work >= 480 ? 60 : t.work >= 240 ? 30 : 0, five = v.five === '1';
    const p = v.wage > 0 ? partTime({ wage: v.wage, day: h, days: v.days, night: t.night / 60, five }) : null;
    return { label: '하루에 일한 시간', value: hm(t.work), unit: '', sub: wk > 3120 ? '일주일에 52시간을 넘어요. 직원이 5명 이상이면 52시간까지가 원칙이에요' : (v.rest || 0) < need ? `${need === 60 ? '8시간 일하면 1시간' : '4시간 일하면 30분'}은 쉬게 해 줘야 해요` : `회사에 있는 시간 ${hm(t.stay)}${t.next ? ' · 다음 날 퇴근' : ''}`,
      tiles: [['일주일에', hm(wk)], ['한 달에', `${Math.round(wk / 60 * WEEKS_PER_MONTH)}시간`], ['하루 야간', t.night ? hm(t.night) : '없음'], ['일주일 연장', over ? hm(over) : '없음']],
      head: p ? ['받을 돈 (세전)', '일주일', '한 달'] : [], rows: p ? [['일한 시간만큼', p.base], ['주휴수당', p.holiday]].concat(five ? [['연장 수당', p.overPay], ['야간 수당', p.latePay]] : [], [['모두', p.weekly]]).map(([n, x]) => [n, W(x), W(x * (wk === 2400 ? MONTH_HOURS / 48 : WEEKS_PER_MONTH))]) : [] };
  }
  if (kind === 'coin') {
    if (!(v.sell > 0)) return { ask: '판 돈을 넣어 주세요' };
    const o = { sell: v.sell * 10000, buy: (v.buy || 0) * 10000, fee: (v.fee || 0) * 10000, loss: (v.loss || 0) * 10000 }, r = coinTax(o), late = v.when === '2029', sg = (x) => (x < 0 ? '−' : '') + W(Math.abs(x));
    return { label: late ? '내야 할 세금' : '2028년까지 팔면 세금', value: num(late ? r.total : 0), unit: '원', sub: !late ? `아직 세금을 매기지 않아요. 2029년에 팔면 ${W(r.total)}` : r.total ? `소득세 ${W(r.tax)} + 지방소득세 ${W(r.local)}` : r.gain > 0 ? '1년에 250만원까지는 세금이 없어요' : '신고해 두면 3년 동안 다음 이익에서 빼 줘요',
      tiles: [['번 돈', sg(r.gain)], ['세금 매기는 돈', W(late ? r.base : 0)], ['손에 남는 이익', sg(r.gain - (late ? r.total : 0))], ['세금 비율', r.gain > 0 && late ? `${(r.total / r.gain * 100).toFixed(1)}%` : '0%']],
      head: ['1년에 번 돈', '2028년까지', '2029년부터'], rows: [250, 500, 1000, 3000, 5000, 10000].map((g) => [manwon(g * 10000), '0원', W(coinTax({ sell: g * 10000, buy: 0 }).total)]) };
  }
  if (kind === 'sme') {
    if (!(v.pay > 0)) return { ask: '세전 월급을 넣어 주세요' };
    const young = v.who === '1', o = { nontax: v.nontax ? +v.nontax : 0, rate: young ? 0.9 : 0.7, year: v.year }, r = smeCut({ ...o, pay: v.pay * 10000 }), y = young ? 5 : 3;
    return { label: '한 달에 덜 내는 세금', value: num(Math.round(r.cut / 12)), unit: '원', sub: !r.cut ? '이 월급에서는 떼는 소득세가 없어요' : r.capped ? '한도 200만원이 차서 더 늘지 않아요' : `세금의 ${young ? 90 : 70}%를 깎아 줘요`,
      tiles: [['지금 세금 (한 달)', W(r.tax / 12)], ['감면받으면', W(r.left / 12)], ['1년에', W(r.cut)], [`${y}년이면`, W(r.cut * y)]],
      head: ['세전 월급', '한 달에', '1년에'], rows: [250, 300, 350, 400, 500].map((m) => { const q = smeCut({ ...o, pay: m * 10000 }); return [`${m}만원`, W(q.cut / 12), W(q.cut)]; }) };
  }
  if (kind === 'isa') {
    if (!(v.yearly > 0) || !(v.rate > 0)) return { ask: '1년에 넣을 돈과 수익률을 넣어 주세요' };
    if (v.yearly > 2000) return { ask: '1년에 2,000만원까지 넣을 수 있어요' };
    if (!(v.years >= 3) || v.years > 20) return { ask: '기간은 3년부터예요. 3년을 못 채우면 아낀 세금을 돌려줘야 해요' };
    const o = { yearly: v.yearly * 10000, years: Math.round(v.years), rate: v.rate }, r = isa({ ...o, type: v.type });
    return { label: `${o.years}년 뒤 아끼는 세금`, value: num(Math.round(r.save)), unit: '원', sub: r.tax ? `ISA에서 내는 세금은 ${W(r.tax)}` : 'ISA에서 내는 세금이 없어요',
      tiles: [['넣은 돈', manwon(r.paid)], ['이자·배당', W(r.gain)], ['그냥 계좌면 세금', W(r.normal)], ['ISA 세금', W(r.tax)]],
      head: ['종류', '내는 세금', '아끼는 돈'], rows: Object.keys(ISA).map((k) => { const q = isa({ ...o, type: k }); return [ISA[k].name, W(q.tax), W(q.save)]; }) };
  }
  if (kind === 'hometown') {
    if (!(v.money > 0)) return { ask: '기부할 돈을 넣어 주세요' };
    if (v.money > 2000) return { ask: '한 사람이 1년에 2,000만원까지 기부할 수 있어요' };
    const dis = v.dis === '1', f = (mid, top) => hometown({ money: v.money * 10000, mid, top: dis ? 0.3 : top }), r = f(0.4, 0.15);
    return { label: '돌려받는 세금', value: num(r.back), unit: '원', sub: r.cost < 0 ? `답례품까지 치면 ${W(-r.cost)} 이득이에요` : `답례품까지 빼면 ${W(r.cost)}을 기부하는 셈이에요`,
      tiles: [['기부한 돈', W(v.money * 10000)], ['답례품 (30%까지)', W(r.gift)], ['돌려받는 비율', `${(r.back / (v.money * 10000) * 100).toFixed(1).replace('.0', '')}%`], ['세금 + 답례품', W(r.back + r.gift)]],
      head: ['언제, 어디에', '돌려받는 세금'], rows: HOME_AREA.map(([n, a, b]) => [n, W(f(a, b).back)]) };
  }
  if (kind === 'family') {
    if (!(v.money > 0)) return { ask: '빌릴 돈을 넣어 주세요' };
    const m = v.money * 10000, r = familyLoan({ money: m, rate: v.rate || 0 }), up = (x) => Math.ceil(x * 100 - 1e-9) / 100;
    return { label: r.gift ? '1년에 증여로 보는 돈' : '이자에 붙는 증여세', value: num(Math.round(r.gift)), unit: '원', sub: r.gift ? `이자를 ${up(r.minRate)}% 넘게 내면 0원이 돼요` : r.need ? '이 이자면 괜찮아요' : '무이자로 빌려도 괜찮아요',
      tiles: [['내는 이자 (한 달)', W(r.paid / 12)], ['나라에서 보는 이자 4.6%', W(r.std)], ['덜 낸 이자 (1년)', W(r.gain)], ['괜찮은 이자율', r.need ? `${up(r.minRate)}% 넘게` : '0%부터']],
      head: ['빌린 돈', '괜찮은 이자율', '한 달 이자'], rows: [20000, 25000, 30000, 40000, 50000].map((k) => { const q = familyLoan({ money: k * 10000, rate: 0 }), x = up(q.minRate); return [manwon(k * 10000), x ? `${x}% 넘게` : '무이자', W(k * 10000 * x / 1200)]; }) };
  }
  if (kind === 'finance') {
    if (!(v.gain > 0)) return { ask: '1년 동안 받은 이자와 배당을 넣어 주세요' };
    const o = { salary: (v.salary || 0) * 10000, year: v.year }, r = financeTax({ ...o, gain: v.gain * 10000 });
    return { label: '5월에 더 낼 세금', value: num(Math.round(r.tax)), unit: '원', sub: r.over ? `2,000만원을 ${manwon(r.over)} 넘었어요` : '2,000만원까지는 떼는 세금으로 끝나요',
      tiles: [['이미 뗀 세금 15.4%', W(r.held)], ['건강보험료 (한 달)', o.salary ? W(r.health / 12) : '따로 계산'], ['건강보험료 (1년)', o.salary ? W(r.health) : '따로 계산'], ['손에 남는 돈', W(r.net)]],
      head: ['이자·배당', '더 낼 세금', '건강보험 1년'], rows: [2000, 2500, 3000, 5000, 10000].map((g) => { const q = financeTax({ ...o, gain: g * 10000 }); return [manwon(g * 10000), W(q.tax), o.salary ? W(q.health) : '–']; }) };
  }
  if (kind === 'both') {
    if (!(v.me > 0) || !(v.you > 0)) return { ask: '두 사람 연봉을 넣어 주세요' };
    const fam = Math.min(8, Math.round(v.fam || 0)); if (!fam) return { ask: '올릴 가족이 몇 명인지 넣어 주세요' };
    const r = coupleTax({ me: v.me * 10000, you: v.you * 10000, fam, kids: Math.round(v.kids || 0), med: (v.med || 0) * 10000, year: v.year }), b = r.best, L = [r.mine, r.yours, r.split].filter(Boolean), worst = Math.max(...L.map((x) => x.sum));
    const nm = (x) => (x === r.mine ? '모두 나에게' : x === r.yours ? '모두 배우자에게' : `나 ${x.n}명, 배우자 ${fam - x.n}명`), hit = L.find((x) => x.sum === b.sum);
    return { label: worst === b.sum ? '누구에게 올려도 같아요' : `${nm(hit)} 올리면`, value: num(Math.round(worst - b.sum)), unit: '원', sub: worst === b.sum ? '둘의 세금 합이 같습니다' : '가장 나쁘게 나눴을 때보다 덜 내는 세금',
      tiles: [['내 세금', W(hit.me)], ['배우자 세금', W(hit.you)], ['둘이 합쳐', W(hit.sum)], ['가족 의료비는', !(v.med > 0) ? '없음' : hit.m ? '내가 공제' : '배우자가 공제']],
      head: ['가족을', '둘이 내는 세금', '차이'], rows: L.map((x) => [nm(x), W(x.sum), x.sum === b.sum ? '가장 적어요' : '+' + W(x.sum - b.sum)]) };
  }
  if (kind === 'medical') {
    if (!(v.salary > 0)) return { ask: '연봉을 넣어 주세요' };
    const o = { salary: v.salary * 10000, year: v.year }, k = (x) => (x || 0) * 10000, r = medicalCredit({ ...o, own: k(v.own), family: k(v.family), ivf: k(v.ivf), back: k(v.back) });
    return { label: '돌려받는 세금', value: num(Math.round(r.refund)), unit: '원', sub: r.short > 0 ? `${W(r.short)}을 더 써야 공제가 시작돼요` : r.capped ? '낼 세금만큼만 돌려받아요' : STD_SUB(r) || `${W(r.base)}이 공제 대상이에요`,
      tiles: [['공제가 시작되는 돈', W(r.th)], ['셈에 넣은 의료비', W(r.spent)], ['공제 대상', W(r.base)], ['세액공제', W(r.credit)]],
      head: ['연봉', '공제가 시작되는 돈', '300만원 쓰면'], rows: [3000, 4000, 5000, 7000, 10000].map((s) => { const q = medicalCredit({ salary: s * 10000, own: 3e6, year: v.year }); return [manwon(s * 10000), W(q.th), W(q.refund)]; }) };
  }
  if (kind === 'card') {
    if (!(v.salary > 0)) return { ask: '연봉을 넣어 주세요' };
    const k = (x) => (x || 0) * 10000, o = { salary: k(v.salary), credit: k(v.credit), check: k(v.check), market: k(v.market), transit: k(v.transit), culture: k(v.culture), kids: +v.kids || 0, year: v.year }, r = cardFull(o), up = (key) => cardFull({ ...o, [key]: o[key] + 1e6 }).refund - r.refund;
    return { label: '돌려받는 세금', value: num(Math.round(r.refund)), unit: '원', sub: r.left ? `${manwon(Math.ceil(r.left / 1e4) * 1e4)} 더 써야 공제가 시작돼요` : r.raw >= r.cap ? '기본 한도를 다 채웠어요' : `소득에서 ${W(r.ded)}을 빼 줘요`,
      tiles: [['공제가 시작되는 돈', W(r.th)], ['지금까지 쓴 돈', W(r.spent)], ['소득공제', W(r.ded)], ['기본 한도', W(r.cap)]],
      head: ['100만원을 더 쓴다면', '더 돌려받는 돈'], rows: [['credit', '신용카드'], ['check', '체크카드·현금영수증'], ['market', '전통시장'], ['transit', '대중교통'], ['culture', '책·공연·영화·헬스장']].map(([a, n]) => [n, W(up(a))]) };
  }
  if (kind === 'homeded') {
    if (!(v.salary > 0)) return { ask: '연봉을 넣어 주세요' };
    const k = (x) => (x || 0) * 10000, o = { salary: k(v.salary), rent: k(v.rent), sub: k(v.sub), interest: k(v.interest), cap: k(+v.cap || 800), year: v.year }, r = homeLoanDed(o);
    if (!(o.rent || o.sub || o.interest)) return { ask: '1년 동안 갚은 돈을 넣어 주세요' };
    return { label: '돌려받는 세금', value: num(Math.round(r.refund)), unit: '원', sub: r.full ? `한도 ${manwon(r.limit)}을 다 채웠어요` : `소득에서 ${W(r.ded)}을 빼 줘요`,
      tiles: [['전세대출 40%', W(r.rentDed)], ['청약 40%', W(r.subDed)], ['집 대출 이자', W(o.interest)], ['소득공제', W(r.ded)]],
      head: ['연봉', '돌려받는 세금'], rows: [3000, 4000, 5000, 7000, 10000].map((s) => [manwon(s * 10000), W(homeLoanDed({ ...o, salary: s * 10000 }).refund)]) };
  }
  if (kind === 'edu' || kind === 'donate') {
    if (!(v.salary > 0)) return { ask: '연봉을 넣어 주세요' };
    const k = (x) => (x || 0) * 10000, g = k(v.salary);
    if (kind === 'edu') {
      const r = eduCredit({ salary: g, own: k(v.own), uni: k(v.uni), uniN: Math.max(1, Math.round(v.uniN || 1)), kids: k(v.kids), kidsN: Math.max(1, Math.round(v.kidsN || 1)), year: v.year });
      if (!r.spent) return { ask: '1년 동안 낸 교육비를 넣어 주세요' };
      return { label: '돌려받는 세금', value: num(Math.round(r.refund)), unit: '원', sub: r.capped ? '낼 세금만큼만 돌려받아요' : STD_SUB(r) ? STD_SUB(r) : r.base < r.spent ? `한도를 넘은 ${W(r.spent - r.base)}은 빠졌어요` : '낸 교육비의 16.5%예요',
        tiles: [['낸 교육비', W(r.spent)], ['공제 대상', W(r.base)], ['세액공제 15%', W(r.credit)], ['지방소득세까지', W(r.credit * 1.1)]],
        head: ['낸 교육비', '돌려받는 세금'], rows: [100, 200, 300, 500, 900].map((m) => [`${m}만원`, W(eduCredit({ salary: g, own: m * 10000, year: v.year }).refund)]) };
    }
    const o = { salary: g, year: v.year }, r = donateCredit({ ...o, general: k(v.general), church: k(v.church), party: k(v.party) });
    if (!(v.general || v.church || v.party)) return { ask: '1년 동안 기부한 돈을 넣어 주세요' };
    return { label: '돌려받는 세금', value: num(Math.round(r.refund)), unit: '원', sub: r.capped ? '낼 세금만큼만 돌려받아요' : STD_SUB(r) ? STD_SUB(r) : r.over > 0 ? `한도를 넘은 ${W(r.over)}은 다음 해로 넘겨요` : '모두 공제받아요',
      tiles: [['기부금 공제', W(r.gen)], ['정치후원금 공제', W(r.par)], ['올해 한도', W(r.limit)], ['다음 해로', W(r.over)]],
      head: ['기부한 돈', '돌려받는 세금'], rows: [10, 50, 100, 500, 1500].map((m) => [`${num(m)}만원`, W(donateCredit({ ...o, general: m * 10000 }).refund)]) };
  }
  if (kind === 'late') {
    if (!(v.money > 0)) return { ask: '못 받은 돈을 넣어 주세요' };
    const rate = v.own > 0 ? v.own : +v.rate || 5, o = { money: v.money * 10000, from: v.from, to: v.to }, r = lateInterest({ ...o, rate });
    if (!(r.days > 0)) return { ask: '받는 날이 갚기로 한 날보다 뒤여야 해요' };
    const f = (x) => W(Math.floor(x));
    return { label: `${num(r.days)}일 늦은 이자`, value: num(Math.floor(r.interest)), unit: '원', sub: rate > 20 ? '빌려준 돈이면 이자는 1년에 20%까지만 받을 수 있어요' : `원금까지 더하면 ${f(o.money + r.interest)}`,
      tiles: [['이율', `연 ${rate}%`], ['늦은 날', `${num(r.days)}일`], ['하루에', f(r.day)], ['한 달(30일)에', f(r.day * 30)]],
      head: ['어떤 돈인가요', '이율', '이자'], rows: Object.keys(LATE_RATES).map((k) => [LATE_RATES[k], `${k}%`, f(lateInterest({ ...o, rate: +k }).interest)]) };
  }
  if (kind === 'rentup') {
    if (!(v.deposit > 0) && !(v.rent > 0)) return { ask: '지금 보증금이나 월세를 넣어 주세요' };
    if (!(v.up > 0)) return { ask: '몇 % 올리는지 넣어 주세요' };
    const o = { deposit: (v.deposit || 0) * 10000, rent: (v.rent || 0) * 10000 }, r = rentRaise({ ...o, up: v.up }), all = !(o.rent > 0), over = v.up > 5 ? '세입자가 갱신을 요구한 계약이면 5%까지만 올릴 수 있어요' : '';
    return { label: all ? `보증금을 ${v.up}% 올리면` : `월세를 ${v.up}% 올리면`, value: num(Math.round(all ? r.deposit : r.rent)), unit: '원', sub: over || (all ? `${W(r.d)} 올라요` : `한 달에 ${W(r.m)} 올라요${o.deposit ? ` · 보증금은 ${W(r.deposit)}` : ''}`),
      tiles: [['지금 보증금', o.deposit ? W(o.deposit) : '없음'], ['오른 보증금', o.deposit ? W(r.deposit) : '없음'], ['지금 월세', o.rent ? W(o.rent) : '없음'], ['오른 월세', o.rent ? W(r.rent) : '없음']],
      head: ['올리는 방법', '보증금', '월세'], rows: [['둘 다 올리기', W(r.deposit), W(r.rent)], ['보증금 그대로', W(o.deposit), W(r.onlyRent)]].concat(o.rent ? [['월세 그대로', W(r.onlyDeposit), W(o.rent)]] : []) };
  }
  if (kind === 'raise') {
    if (!(v.now > 0) || !(v.next > 0)) return { ask: '지금 연봉과 새 연봉을 넣어 주세요' };
    const net = (a) => netPay({ annual: a * 10000, nontax: 200000, year: v.year }).net, a = net(v.now), b = net(v.next), sg = (x) => (x < 0 ? '−' : '+') + W(Math.abs(x)), q = (v.next / v.now - 1) * 100;
    return { label: q < 0 ? '연봉이 줄어든 비율' : '연봉 인상률', value: Math.abs(q).toFixed(1), unit: '%', sub: `한 달에 손에 쥐는 돈 ${sg(b - a)}`,
      tiles: [['연봉 차이', sg((v.next - v.now) * 10000)], ['지금 실수령', W(a)], ['새 실수령', W(b)], ['1년이면', sg((b - a) * 12)]],
      head: ['인상률', '새 연봉', '한 달에 더'], rows: [3, 5, 7, 10, 15, 20].map((u) => { const n = Math.round(v.now * (1 + u / 100)); return [`${u}%`, manwon(n * 10000), sg(net(n) - a)]; }) };
  }
  if (kind === 'margin') {
    if (!(v.sell > 0)) return { ask: '파는 값을 넣어 주세요' };
    const c = v.cost || 0, e = v.etc || 0, f = (v.fee || 0) / 100, vat = v.vat === '1', m = marginOf({ sell: v.sell, cost: c, etc: e, fee: f, vat }), sg = (x) => (x < 0 ? '−' : '') + W(Math.abs(Math.round(x)));
    return { label: m.net >= 0 ? '하나 팔면 남는 돈' : '하나 팔 때마다 잃는 돈', value: num(Math.abs(Math.round(m.net))), unit: '원', sub: `마진율 ${(m.rate * 100).toFixed(1).replace('-', '−')}%`,
      tiles: [['원가에 붙인 비율', c + e > 0 ? `${(m.net / (c + e) * 100).toFixed(1).replace('-', '−')}%` : '–'], ['수수료', W(m.feeWon)], ['부가세', vat ? W(m.vatWon) : '없음'], ['본전 되는 값', m.even ? W(Math.ceil(m.even)) : '–']],
      head: ['마진율을 맞추려면', '파는 값', '남는 돈'], rows: [10, 20, 30, 40, 50].map((q) => { const x = priceFor({ rate: q / 100, cost: c, etc: e, fee: f, vat }); return [`${q}%`, x ? W(Math.ceil(x / 10) * 10) : '안 돼요', x ? sg(marginOf({ sell: Math.ceil(x / 10) * 10, cost: c, etc: e, fee: f, vat }).net) : '–']; }) };
  }
  if (kind === 'fuel') {
    if (!(v.km > 0) || !(v.eff > 0) || !(v.price > 0)) return { ask: '거리, 연비, 기름값을 넣어 주세요' };
    const km = v.km * (v.trip === '2' ? 2 : 1), at = (e) => km / e * v.price, all = at(v.eff), n = Math.max(1, Math.floor(v.n || 1));
    return { label: `${num(km)}km 달리면 기름값`, value: num(Math.round(all)), unit: '원', sub: n > 1 ? `${n}명이 나누면 한 사람 ${W(all / n)}` : `기름 ${(km / v.eff).toFixed(1)}리터`,
      tiles: [['기름', `${(km / v.eff).toFixed(1)}리터`], ['1km에', W(v.price / v.eff)], ['5만원이면', `${num(Math.floor(50000 / v.price * v.eff))}km`], ['통행료', '따로']],
      head: ['연비', '기름값', n > 1 ? '한 사람' : '1km에'], rows: [8, 10, 12, 15, 18].map((e) => [`${e}km/L`, W(at(e)), n > 1 ? W(at(e) / n) : W(v.price / e)]) };
  }
  if (kind === 'yield') {
    if (!(v.price > 0) || !(v.rent > 0)) return { ask: '집값과 월세를 넣어 주세요' };
    const at = (p, rate) => rentYield({ price: p, deposit: v.deposit || 0, rent: v.rent, cost: v.cost || 0, loan: v.loan || 0, rate }), r = at(v.price, v.rate || 0), pc1 = (x) => (x == null ? '–' : `${(x * 100).toFixed(2).replace('-', '−')}%`);
    if (r.own <= 0) return { ask: '보증금과 대출을 더한 돈이 집값보다 많아요' };
    return { label: '1년 수익률', value: (r.y * 100).toFixed(2).replace('-', '−'), unit: '%', sub: `내 돈 ${manwon(Math.round(r.own * 10000))}으로 1년에 ${r.year < 0 ? '−' : ''}${manwon(Math.abs(Math.round(r.year)) * 10000)}`,
      tiles: [['내가 넣은 돈', manwon(Math.round(r.own * 10000))], ['1년 월세', manwon(v.rent * 12 * 10000)], ['1년 이자', r.interest ? manwon(Math.round(r.interest) * 10000) : '없음'], ['대출이 없다면', pc1(r.plain)]],
      head: ['집값이', '집값', '수익률'], rows: [-10, -5, 0, 5, 10].map((q) => { const p = v.price * (1 + q / 100), x = at(p, v.rate || 0); return [q ? `${Math.abs(q)}% ${q < 0 ? '싸면' : '비싸면'}` : '지금', manwon(Math.round(p) * 10000), x.own > 0 ? pc1(x.y) : '–']; }) };
  }
  if (kind === 'dayjob') {
    if (!(v.day > 0)) return { ask: '하루 일당을 넣어 주세요' };
    if (v.day > 1000) return { ask: '일당을 만원 단위로 넣어 주세요 (15만원이면 15)' };
    const n = Math.floor(v.n || 0); if (!(n > 0) || n > 31) return { ask: '한 달에 일한 날을 1일부터 31일까지 넣어 주세요' };
    const y = +v.year, o = { n, lump: v.how === 'lump', ins: v.ins, year: y }, r = dayJob({ day: Math.round(v.day * 10000), ...o });
    return { label: `${n}일 일하고 받는 돈`, value: num(r.net), unit: '원', sub: r.tax || r.ins ? `번 돈 ${W(r.pay)}에서 ${W(r.tax + r.ins)} 떼요` : '떼는 돈이 없어요',
      tiles: [['번 돈', W(r.pay)], ['세금 (지방세 포함)', W(r.tax)], [v.ins === 'all' ? '4대보험' : '고용보험', W(r.ins)], ['하루에 남는 돈', W(Math.round(r.net / n))]],
      head: ['일당', '세금', '받는 돈'], rows: [120000, 150000, 180000, 200000, 250000, 300000].map((d) => { const x = dayJob({ day: d, ...o }); return [manwon(d), W(x.tax), W(x.net)]; }) };
  }
  if (kind === 'heir') {
    if (!(v.money > 0)) return { ask: '남긴 재산을 넣어 주세요' };
    const n = (x) => Math.min(20, Math.max(0, Math.floor(x || 0))), r = heirShare({ spouse: v.spouse === '1', kids: n(v.kids), parents: Math.min(2, n(v.parents)), sibs: n(v.sibs) }), m = v.money * 10000;
    if (!r.list.length) return { ask: '배우자, 자녀, 부모님, 형제자매 가운데 있는 분을 넣어 주세요' };
    const f = r.list[0], eok = (x) => manwon(Math.round(x / 10000) * 10000);
    return { label: `${f.who}${f.count > 1 ? ' 한 사람' : ''} 몫`, value: num(Math.round(m * f.a / f.b)), unit: '원', sub: f.b === 1 ? '혼자 모두 받아요' : `전체의 ${f.a}/${f.b}`,
      tiles: r.list.map((x) => [`${x.who}${x.count > 1 ? ` ${x.count}명 · 한 사람` : ''}`, x.b === 1 ? '전부' : `${x.a}/${x.b}`]),
      head: ['받는 사람', '법으로 정한 몫', '꼭 남겨야 하는 몫'], rows: r.list.map((x) => [x.who + (x.count > 1 ? ' (한 사람)' : ''), eok(m * x.a / x.b), x.keep ? eok(m * x.a / x.b * x.keep) : '없음']) };
  }
  if (kind === 'stock') {
    if (!(v.buy > 0) || !(v.sell > 0) || !(v.n > 0)) return ASK;
    const o = { buy: v.buy, sell: v.sell, n: v.n, fee: v.fee || 0, etf: v.kind === 'etf' }, r = stockProfit(o), sg = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + num(Math.abs(Math.round(x)));
    return { label: r.net >= 0 ? '세금과 수수료 떼고 번 돈' : '세금과 수수료까지 잃은 돈', value: sg(r.net), unit: '원', sub: `수익률 ${r.rate > 0 ? '+' : r.rate < 0 ? '−' : ''}${Math.abs(r.rate).toFixed(2)}%`,
      tiles: [['산 금액', W(r.cost)], ['판 금액', W(r.get)], ['거래세 · 수수료', `${num(Math.round(r.tax))} · ${W(r.fees)}`], ['본전 되는 값', W(Math.ceil(r.even))]],
      head: ['이만큼 움직이면', '판 값', '남는 돈'], rows: [-10, -5, 5, 10, 20, 30, 50].map((p) => { const s = v.buy * (1 + p / 100), x = stockProfit({ ...o, sell: s }); return [`${p > 0 ? '+' : '−'}${Math.abs(p)}%`, W(s), sg(x.net) + '원']; }) };
  }
  if (kind === 'living') {
    const w = (k) => (v[k] || 0) * 10000, r = livingAid({ n: +v.kind || 1, area: +v.area || 1, work: w('work'), etc: w('etc'), rent: w('rent'), deposit: w('deposit'), age: v.age }), sum = Math.floor((r.live + r.home) / 10) * 10, C = r.caps, yes = (c) => r.income <= c ? '받을 수 있어요' : '기준을 넘어요';
    return { label: '한 달에 받는 돈', value: num(sum), unit: '원', sub: sum ? '생계급여와 주거급여를 더한 금액' : '생계·주거급여는 받기 어려워요',
      tiles: [['생계급여', W(r.live)], ['주거급여 (월세)', W(r.home)]], head: ['', '한 달 소득 기준', '나는'],
      rows: [['생계급여', C.live], ['의료급여', C.medical], ['주거급여', C.house], ['교육급여', C.edu]].map(([t, c]) => [t, `${num(c)}원 이하`, yes(c)]) };
  }
  if (kind === 'carbuy') {
    if (!(v.price > 0)) return ASK;
    if (v.price > 1e6) return { ask: '찻값을 만원 단위로 넣어 주세요 (3천만원이면 3,000)' };
    const o = { price: v.price * 10000, used: v.used === 'used', type: v.kind, kids: v.kids || '0' }, r = carBuyTax(o);
    return { label: '낼 취득세', value: num(r.pay), unit: '원', sub: r.cut ? `${{ light: '경차', ev: '전기차', h2: '수소차', kids: '다자녀' }[r.by]} 감면 ${W(r.cut)}을 뺐어요` : `세율 ${CARBUY.rate[o.type] * 100 | 0}%`,
      tiles: [['세금을 매기는 찻값', W(r.base)], ['감면 전', W(r.tax)]],
      head: ['찻값', '감면 전', '낼 세금'], rows: [1500, 2000, 3000, 4000, 5000, 6000].map((m) => { const x = carBuyTax({ ...o, price: m * 10000 }); return [M(m), W(x.tax), W(x.pay)]; }) };
  }
  if (kind === 'senior') {
    const w = (k) => (v[k] || 0) * 10000, two = v.kind === 'two', o = { two, region: v.region || 'big', work: w('work'), work2: w('work2'), pension: w('pension'), etc: w('etc'), house: w('house'), cash: w('cash'), debt: w('debt') };
    const r = seniorPay(o), gap = Math.abs(r.limit - r.total);
    return { label: r.ok ? (two ? '받을 수 있어요 · 둘이 합쳐 한 달' : '받을 수 있어요 · 한 달') : '지금 기준으로는 받기 어려워요', value: r.ok ? num(Math.round(r.pay / 10) * 10) : '0', unit: '원', sub: r.ok ? `기준보다 ${M(Math.round(gap / 1000) / 10)} 적어요` : `기준보다 ${M(Math.round(gap / 1000) / 10)} 많아요`,
      tiles: [['내 소득인정액', M(Math.round(r.total / 1000) / 10)], [two ? '부부 기준' : '혼자 사는 분 기준', M(r.limit / 10000)]],
      head: ['', '한 달'], rows: [['소득으로 치는 돈', M(Math.round(r.income / 1000) / 10)], ['재산을 소득으로 바꾼 돈', M(Math.round(r.asset / 1000) / 10)]].concat(r.ok && r.pay < r.raw ? [['기준에 가까워 줄어든 돈', M(Math.round((r.raw - r.pay) / 1000) / 10)]] : []) };
  }
  if (kind === 'baby27') {
    const plus = v.area === 'plus', home = v.care !== 'day', o = { order: +v.kind || 1, plus, home }, r = baby27(o), all = baby27({ ...o, months: 156 });
    return { label: '두 돌까지 받는 돈', value: num(r.total), unit: '만원', sub: home ? `13세 전까지 모두 더하면 2026년생보다 ${num(all.more)}만원 많아요` : '어린이집 보육료는 따로 지원돼요',
      tiles: [['아이맞이지원금', `${num(r.gift)}만원`], ['석 달마다 네 번', `${num(r.quarter)}만원씩`], ['매달', `${r.monthly}만원`], ['13세 전까지 모두', `${num(all.total)}만원`]],
      head: ['태어난 뒤', '아이맞이', '매달 받는 돈'], rows: [['첫돌까지', r.gift, r.monthly * 12], ['두 돌까지', 0, r.monthly * 12], ['13세 전까지', 0, r.base * 132]].map((x) => [x[0], x[1] ? `${num(x[1])}만` : '–', `${num(x[2])}만`]) };
  }
  if (kind === 'parking') {
    if (!(v.money > 0) || v.rate == null) return ASK;
    if (v.rate > 100 || (v.rate2 || 0) > 100) return { ask: '금리를 % 로 넣어 주세요 (2.5%면 2.5)' };
    const o = { money: v.money * 10000, rate: v.rate, cap: (v.cap || 0) * 10000, rate2: v.rate2 || 0 }, r = parking({ ...o, days: 30 });
    return { label: '한 달(30일) 이자, 세금 떼고', value: num(Math.round(r.net)), unit: '원', sub: `하루에 ${W(r.day * (1 - INTEREST_TAX))}씩 쌓여요`,
      tiles: [['세금 떼기 전 한 달', W(r.gross)], ['1년 두면 (세금 떼고)', W(r.year * (1 - INTEREST_TAX))], ['내 돈 전체로 본 금리', `연 ${r.avg.toFixed(2)}%`]],
      head: ['맡긴 돈', '하루', '한 달'], rows: [100, 500, 1000, 3000, 5000, 10000].map((m) => { const x = parking({ ...o, money: m * 10000, days: 30 }); return [M(m), W(x.day * (1 - INTEREST_TAX)), W(x.net)]; }) };
  }
  if (kind === 'shorter') {
    if (!(v.pay > 0) || !(v.after > 0)) return ASK;
    if (v.pay > 1e5) return { ask: '월급을 만원 단위로 넣어 주세요 (300만원이면 300)' };
    const b = v.before || 40;
    if (v.after < 15 || v.after > 35) return { ask: '줄인 뒤 시간은 일주일 15~35시간이어야 해요' };
    if (v.after >= b) return { ask: '줄인 뒤 시간이 지금보다 적어야 해요' };
    const o = { wage: v.pay * 10000, before: b }, r = shorterHours({ ...o, after: v.after });
    return { label: `일주일 ${v.after}시간만 일하면 한 달에`, value: num(Math.round(r.total)), unit: '원', sub: r.lost > 0.5 ? `지금보다 ${W(r.lost)} 적어요` : '지금 월급과 같아요',
      tiles: [['회사가 주는 월급', W(r.firm)], ['정부가 주는 돈', W(r.gov)]], head: ['일주일', '회사', '정부', '모두'], rows: [35, 30, 25, 20, 15].filter((h) => h < b).map((h) => { const x = shorterHours({ ...o, after: h }); return [`${h}시간`, num(Math.round(x.firm)), num(Math.round(x.gov)), num(Math.round(x.total))]; }) };
  }
  if (kind === 'discharge') {
    const { y, m, d } = v; if (!y || !m || !d) return { ask: '입대한 날을 넣어 주세요' };
    if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31 || new Date(Date.UTC(y, m - 1, d)).getUTCDate() !== d) return { ask: '날짜를 다시 봐 주세요 (예: 2026년 3월 10일)' };
    const S = SERVE[v.kind], end = discharge(y, m, d, S[1]), start = Date.UTC(y, m - 1, d), n = v.now ? new Date(v.now) : new Date(), now = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()), all = Math.round((end - start) / 864e5) + 1, left = Math.round((end - now) / 864e5), done = Math.min(all, Math.max(0, Math.round((now - start) / 864e5)));
    return { label: `${S[0]} 전역일`, value: ymd(end), unit: '', sub: left > 0 ? (now < start ? `입대까지 ${num(Math.round((start - now) / 864e5))}일` : `앞으로 ${num(left)}일`) : left ? '전역했어요. 고생하셨습니다' : '오늘 전역이에요. 고생하셨습니다',
      tiles: [['모두', `${num(all)}일 (${S[1]}개월)`], ['지금까지', `${num(done)}일 · ${(done / all * 100).toFixed(1)}%`]], head: ['같은 날 입대했다면', '기간', '전역일'], rows: Object.values(SERVE).map(([t, k]) => [t, `${k}개월`, ymd(discharge(y, m, d, k))]) };
  }
  if (kind === 'didimdol' || kind === 'newborn') {
    if (!(v.inc > 0) || !(v.price > 0)) return ASK;
    if (v.inc > 1e5) return { ask: '한 해 버는 돈을 만원 단위로 넣어 주세요 (5,000만원이면 5,000)' };
    const o = { kind: kind === 'newborn' ? 'baby' : v.kind, income: v.inc, price: v.price, want: v.want || 0, years: +v.years, first: v.first === '1' || v.kind === 'couple', kids: KIDS(v), local: v.area === 'local', dual: v.dual === '1' }, r = govBuy(o);
    if (!r.ok) return { ask: r.why.join(', ') + '. 이 대출은 받을 수 없어요' };
    const by = { cap: '대출 한도', ltv: `집값의 ${Math.round(r.ltv * 100)}%`, dti: '버는 돈의 60%(DTI)' }[r.by];
    return { label: `매달 갚는 돈 · 연 ${r.rate}%`, value: num(Math.round(r.monthly)), unit: '원', sub: `${M(r.amount)}을 ${o.years}년 동안` + (r.short ? ` · 넣은 금액이 한도를 넘어 줄였어요` : ''),
      tiles: [['금리', `연 ${r.rate}%`], ['빌릴 수 있는 돈', M(r.limit)], ['한도를 정한 것', by], ['이자 모두', W(r.interest)]],
      head: ['기간', '금리', '매달', '이자 모두'], rows: [10, 15, 20, 30].map((y) => { const x = govBuy({ ...o, want: r.amount, years: y }); return x.short ? [`${y}년`, `${x.rate}%`, '한도 넘음', '–'] : [`${y}년`, `${x.rate}%`, num(Math.round(x.monthly)), M(x.interest / 10000)]; }) };
  }
  if (kind === 'beotimmok') {
    if (!(v.inc > 0) || !(v.price > 0)) return ASK;
    if (v.inc > 1e5) return { ask: '한 해 버는 돈을 만원 단위로 넣어 주세요 (4,000만원이면 4,000)' };
    const o = { kind: v.kind, income: v.inc, deposit: v.price, want: v.want || 0, kids: KIDS(v), local: v.area === 'local' }, r = govRent(o);
    if (!r.ok) return { ask: r.why.join(', ') + '. 이 대출은 받을 수 없어요' };
    const names = { basic: '일반', young: '청년', couple: '신혼부부', baby: '신생아 특례' };
    return { label: `한 달 이자 · 연 ${r.rate}%`, value: num(Math.round(r.monthly)), unit: '원', sub: `${M(r.amount)}을 빌리면` + (r.short ? ' · 넣은 금액이 한도를 넘어 줄였어요' : ''),
      tiles: [['금리', `연 ${r.rate}%`], ['빌릴 수 있는 돈', M(r.limit)], ['내가 낼 보증금', M(v.price - r.amount)], ['1년 이자', W(r.monthly * 12)]],
      head: ['종류', '금리', '한도', '한 달 이자'], rows: Object.keys(names).map((k) => { const x = govRent({ ...o, kind: k, want: 0 }); return x.ok ? [names[k], `${x.rate}%`, M(x.limit), W(x.monthly)] : [names[k], '–', '조건 안 맞음', '–']; }) };
  }
  if (kind === 'maternity') {
    if (!(v.pay > 0)) return ASK;
    if (v.pay > 1e5) return { ask: '월급을 만원 단위로 넣어 주세요 (300만원이면 300)' };
    const r = maternity({ wage: v.pay * 10000, days: +v.days, big: v.firm === 'big' }), lost = v.pay * 10000 * +v.days / 30 - r.total;
    return { label: `${v.days}일 동안 받는 돈`, value: num(Math.round(r.total)), unit: '원', sub: lost > 0.5 ? `월급대로면 ${W(r.total + lost)} · ${W(lost)} 적어요` : '월급만큼 다 받아요',
      tiles: [['정부가 주는 돈', W(r.gov)], ['회사가 주는 돈', W(r.firm)]], head: ['휴가', '정부', '회사', '합계'], rows: r.rows.map((x) => [`${x.from}~${x.to}일`, num(Math.round(x.gov)), num(Math.round(x.firm)), num(Math.round(x.gov + x.firm))]) };
  }
  if (kind === 'lotto') {
    if (!(v.win > 0)) return ASK;
    const w = v.win * 10000, r = lottoTax(w);
    return { label: '세금 떼고 받는 돈', value: num(r.net), unit: '원', sub: r.total ? `세금 ${W(r.total)} · 당첨금의 ${(r.total / w * 100).toFixed(1)}%` : '200만원까지는 세금이 없어요',
      tiles: r.total ? [['소득세', W(r.tax)], ['지방소득세', W(r.local)]] : [], head: ['당첨금', '세금', '받는 돈'], rows: [500, 5000, 30000, 100000, 200000, 300000].map((m) => { const x = lottoTax(m * 10000); return [manwon(m * 10000), manwon(Math.round(x.total / 10000) * 10000), manwon(Math.round(x.net / 10000) * 10000)]; }) };
  }
  if (kind === 'interest') {
    if (!(v.money > 0) || !(v.rate >= 0) || v.rate == null || !(v.days > 0)) return ASK;
    if (v.rate > 1000) return { ask: '연이율을 % 로 넣어 주세요 (5%면 5)' };
    const p = v.money * 10000, i = dayInterest(p, v.rate, v.days);
    return { label: `${num(v.days)}일 이자`, value: num(Math.round(i)), unit: '원', sub: `원금까지 더하면 ${W(p + i)}`,
      tiles: [['하루 이자', W(dayInterest(p, v.rate, 1))], ['한 달 이자 (1년÷12)', W(p * v.rate / 1200)], ['1년 이자', W(p * v.rate / 100)], ['세금 15.4% 떼면', W(i * (1 - INTEREST_TAX))]],
      head: ['연이율', '한 달', '1년'], rows: [2, 3, 4, 5, 6, 8, 10, 12, 15, 20].map((r) => [`${r}%`, W(p * r / 1200), W(p * r / 100)]) };
  }
  if (kind === 'averaging') {
    if (!(v.price > 0) || !(v.qty > 0) || !(v.price2 > 0) || !(v.qty2 >= 0)) return ASK;
    const r = averaging(v), P = (x) => num(x < 1000 ? Math.round(x * 100) / 100 : Math.round(x)), S = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + (Math.abs(x) * 100).toFixed(1) + '%';
    const steps = [0.5, 1, 2, 3, 5].map((m) => { const q = v.qty >= 2 ? Math.round(v.qty * m) : Math.round(v.qty * m * 1e6) / 1e6, x = averaging({ ...v, qty2: q }); return [`${num(q)}주`, manwon(Math.round(q * v.price2)), P(x.avg), S(x.rise)]; });
    return { label: '새 평균 단가', value: P(r.avg), unit: '원', sub: v.qty2 ? `처음 ${P(v.price)}원에서 ${S(r.down)}` : '더 사는 수량을 넣어 보세요',
      tiles: [['모두 산 돈', W(r.cost)], ['모두 가진 수량', num(r.n) + '주'], ['지금 손익', (r.now < 0 ? '−' : '') + W(Math.abs(r.now))], ['본전까지 올라야 하는 폭', r.rise > 0 ? S(r.rise) : '이미 본전 위']],
      head: ['더 사면', '드는 돈', '평균 단가', '본전까지'], rows: steps };
  }
  if (kind === 'discount') {
    if (!(v.price > 0) || v.rate == null) return ASK;
    if (v.rate < 0 || v.rate > 100 || (v.more || 0) < 0 || (v.more || 0) > 100) return { ask: '할인율은 0~100% 사이로 넣어 주세요' };
    const one = v.price * (1 - v.rate / 100), more = v.more || 0, two = one * (1 - more / 100), off = v.price - two, all = off / v.price * 100;
    return { label: more ? `${v.rate}% 할인에 ${more}% 더 할인하면` : `${v.rate}% 할인하면`, value: num(Math.round(two)), unit: '원', sub: `${W(off)} 싸게 사요`,
      tiles: more ? [['첫 할인 뒤', W(one)], ['두 번 합친 할인율', `${Math.round(all * 10) / 10}%`]] : [], head: ['할인율', '내는 돈', '싸게 사는 돈'], rows: [10, 20, 30, 40, 50, 60, 70, 80].map((p) => [`${p}%`, W(v.price * (1 - p / 100)), W(v.price * p / 100)]) };
  }
  if (kind === 'irp') {
    if (!(v.pay > 0) || !((v.save || 0) + (v.irp || 0) > 0)) return ASK;
    if (v.pay > 1e6) return { ask: '연봉을 만원 단위로 넣어 주세요 (5,000만원이면 5,000)' };
    const o = { gross: v.pay * 10000, save: (v.save || 0) * 10000, irp: (v.irp || 0) * 10000, young: v.young === '1' }, r = pensionSaving(o), over = o.save + o.irp - r.a - r.b;
    return { label: '연말정산에서 줄어드는 세금', value: num(r.total), unit: '원', sub: `공제율 ${r.rate === r.rateIrp ? pc(r.rate) : `연금저축 ${pc(r.rate)}, IRP ${pc(r.rateIrp)}`}에 지방소득세 10%까지`,
      tiles: [['공제되는 연금저축', manwon(r.a) || '0원'], ['공제되는 IRP', manwon(r.b) || '0원'], r.room ? ['더 채울 수 있는 돈', manwon(r.room)] : ['한도', '900만원 다 채움'], over ? ['공제 안 되는 돈', manwon(over)] : ['넣은 돈의', `${(r.total / (o.save + o.irp) * 100).toFixed(1)}%`]],
      head: ['넣은 돈', '연금저축만', 'IRP 합치면'], rows: [3000000, 4000000, 6000000, 9000000].map((x) => [manwon(x), W(pensionSaving({ ...o, save: x, irp: 0 }).total), W(pensionSaving({ ...o, save: 0, irp: x }).total)]) };
  }
  if (kind === 'early') {
    if (!(v.pay > 0) || !(v.used >= 0)) return ASK;
    if (v.pay > 1e5) return { ask: '월급을 만원 단위로 넣어 주세요 (300만원이면 300)' };
    const d = dailyBenefit(v.pay * 10000, +v.quit || undefined).daily, days = benefitDays(+v.years, v.senior === '1'), left = Math.max(0, days - v.used), r = earlyJob({ daily: d, days, left });
    const base = [['하루 실업급여', W(d)], ['받을 수 있는 날', `${days}일`], ['남은 날', `${left}일`]];
    if (!r.ok) return { label: '조기재취업수당', value: '0', unit: '원', sub: `절반인 ${Math.ceil(days / 2)}일 이상 남기고 취업해야 받아요`, tiles: base, head: [], rows: [] };
    return { label: '다시 취업해서 12개월을 채우면', value: num(r.amount), unit: '원', sub: `하루 ${W(d)} × 남은 ${left}일의 절반`, tiles: [...base, ['그동안 받은 실업급여', W(d * Math.min(v.used, days))]],
      head: ['받은 날', '남은 날', '조기재취업수당'], rows: [14, 30, 45, 60, 75, 90, 105, 120, 135].filter((u) => (days - u) * 2 >= days).map((u) => [`${u}일`, `${days - u}일`, W(earlyJob({ daily: d, days, left: days - u }).amount)]) };
  }
  if (kind === 'ordinary') {
    if (!(v.pay > 0)) return ASK;
    if (v.pay > 1e5) return { ask: '월급을 만원 단위로 넣어 주세요 (300만원이면 300)' };
    const m = (v.pay + (v.fixed || 0) + (v.bonus || 0) / 12) * 10000, h = m / MONTH_HOURS, day = h * 8;
    return { label: '한 시간 통상임금', value: num(Math.round(h)), unit: '원', sub: `한 달 통상임금 ${W(m)} ÷ 209시간`,
      tiles: [['하루 통상임금 (8시간)', W(day)], ['연차수당 하루', W(day)], ['해고예고수당 (30일)', W(day * 30)], ['한 달 통상임금', W(m)]],
      head: ['1시간 더 일하면', '배율', '받는 돈'], rows: [['연장근로', 1.5], ['밤 10시~아침 6시 연장', 2], ['휴일 8시간까지', 1.5], ['휴일 8시간 넘게', 2]].map(([t, x]) => [t, `${x}배`, W(h * x)]) };
  }
  if (kind === 'insurance') {
    if (!(v.pay > 0)) return ASK;
    if (v.pay > 1e6) return { ask: '월급을 만원 단위로 넣어 주세요 (300만원이면 300)' };
    const pay = Math.round(v.pay * 10000), y = +v.year, R = RATES[y], r = insuranceSplit({ pay, nontax: +v.nontax || 0, year: y });
    const row = (n, rate, x) => [n, rate, W(x), W(x)];
    return { label: `월급 ${manwon(pay)}, 내가 내는 4대보험`, value: num(r.me), unit: '원', sub: `월급의 ${(r.me / pay * 100).toFixed(1)}% · ${y}년 요율`,
      tiles: [['회사가 내는 돈', W(r.company)], ['둘이 합쳐', W(r.me + r.company)], ['소득세·지방세', W(r.taxTotal)], ['세금까지 떼고 받는 돈', W(r.net)]],
      head: ['보험', '내 요율', '나', '회사'],
      rows: [row('국민연금', pc(R.pension), r.pension), row('건강보험', pc(R.health), r.health), row('장기요양', `건보료의 ${pc(R.care)}`, r.care), row('고용보험', pc(R.employment), r.employment)] };
  }
  if (kind === 'nextyear') {   /* 올해와 내년 실수령 — /2027/ */
    if (!(v.pay > 0)) return ASK;
    if (v.pay > 1e6) return { ask: '월급을 만원 단위로 넣어 주세요 (300만원이면 300)' };
    const pay = Math.round(v.pay * 10000), y = +v.year, up = v.up || 0, o = { nontax: +v.nontax || 0 }, a = netPay({ monthly: pay, ...o, year: y - 1 }), at = (p) => netPay({ monthly: Math.round(pay * (1 + p / 100)), ...o, year: y }), b = at(up);
    const sg = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + num(Math.abs(x)) + '원', d = b.net - a.net;
    return { label: `${y}년에 한 달 받는 돈`, value: num(b.net), unit: '원', sub: d ? `지금보다 ${num(Math.abs(d))}원 ${d > 0 ? '늘어요' : '줄어요'}` : '지금과 같아요',
      tiles: [[`${y - 1}년`, W(a.net)], ['1년이면', sg(d * 12)], ['국민연금', sg(b.pension - a.pension)], ['소득세·지방세', sg(b.taxTotal - a.taxTotal)]],
      head: ['월급이 오르면', '받는 돈', '지금보다'], rows: [0, 2, 3, 5, 10].map((p) => { const x = at(p).net; return [p ? `${p}%` : '그대로', W(x), sg(x - a.net)]; }) };
  }
  if (kind === 'net') {
    if (!(v.want > 0)) return ASK;
    if (v.want < 50 || v.want > 5000) return { ask: '한 달에 받고 싶은 돈을 만원 단위로 넣어 주세요. 50만원부터 5,000만원까지 돼요' };
    const want = Math.round(v.want * 10000), y = +v.year, o = { nontax: +v.nontax || 0, dependents: +v.dep || 1, year: y }, g = grossForNet(want, o), p = netPay({ monthly: g, ...o });
    const y2 = y - 1, g2 = RATES[y2] ? grossForNet(want, { ...o, year: y2 }) : 0;
    return { label: `한 달에 ${manwon(want)} 받으려면 연봉은`, value: num(g * 12), unit: '원', sub: `${y}년 요율로 세전 월급 ${W(g)}`,
      tiles: [['4대보험', W(p.insurance)], ['소득세·지방세', W(p.taxTotal)], ['떼고 받는 돈', W(p.net)], ...(g2 ? [[`${y2}년 요율이면 연봉`, W(g2 * 12)]] : [])], head: [], rows: [] };
  }
  if (kind === 'juhyu') {
    const r = partTime({ wage: v.wage, day: v.day, days: v.days });
    if (!(v.wage > 0) || !(v.day > 0) || !(v.days > 0)) return ASK;
    if (!r) return { ask: '하루는 24시간, 일주일은 7일까지 넣을 수 있어요' };
    const h = Math.round(r.week * 100) / 100, month = Math.round(r.holiday * WEEKS_PER_MONTH);
    if (r.week < 15) return { label: `일주일 ${h}시간이면`, value: '0', unit: '원', sub: '일주일에 15시간 이상 일하기로 해야 주휴수당이 생겨요', tiles: [['15시간까지 모자란 시간', `${Math.round((15 - r.week) * 100) / 100}시간`], ['한 달 월급', W(r.monthly)]], head: [], rows: [] };
    return { label: `일주일 ${h}시간, 주휴수당은 한 주에`, value: num(r.holiday), unit: '원', sub: `${num(v.wage)}원 × 주휴 ${Math.round(r.holidayHours * 100) / 100}시간`,
      tiles: [['한 달 주휴수당', W(month)], ['주휴 포함 시급', W(r.weekly / r.week)], ['일주일에 받는 돈', W(r.weekly)], ['한 달 월급', W(r.monthly)]], head: [], rows: [] };
  }
  if (kind === 'wage') {
    if (!(v.amount > 0) || !(v.day > 0) || !(v.days > 0)) return ASK;
    if (v.day > 24 || v.days > 7) return { ask: '하루는 24시간, 일주일은 7일까지 넣을 수 있어요' };
    const k = WAGE_KINDS[v.kind] ? v.kind : 'hour', y = +v.year, min = MIN_WAGE_HISTORY[y];
    const amount = k === 'month' || k === 'year' ? v.amount * 10000 : v.amount;
    const r = wageConvert({ kind: k, amount, day: v.day, days: v.days, holiday: v.holiday !== '0' }), d = Math.round(r.hour) - min;
    const all = [['시급', r.hour, 'hour'], ['일급', r.dayPay, 'day'], ['주급', r.weekPay, 'week'], ['월급', r.monthPay, 'month'], ['연봉', r.yearPay, 'year']];
    const main = k === 'hour' ? all[3] : all[0];
    return { label: `${WAGE_KINDS[k]} ${k === 'month' || k === 'year' ? manwon(amount) : W(amount)}이면 ${main[0]}은`, value: num(Math.round(main[1])), unit: '원',
      sub: d === 0 ? `${y}년 최저임금과 같아요` : `${y}년 최저임금 ${num(min)}원보다 시간당 ${num(Math.abs(d))}원 ${d > 0 ? '많아요' : '적어요'}`, low: d < 0,
      tiles: all.filter((x) => x[2] !== k && x !== main).map((x) => [x[0], W(x[1])]), head: [], rows: [] };
  }
  if (kind === 'compound') {
    const base = (v.base || 0) * 10000, add = (v.add || 0) * 10000, rate = v.rate, years = v.years;
    if (!(base + add > 0) || !(years > 0) || rate == null) return ASK;
    if (rate < 0 || rate > 100 || years > 60) return { ask: '수익률은 0~100%, 기간은 60년까지 넣을 수 있어요' };
    const n = Math.max(1, Math.round(years)), r = compound({ base, add, rate, years: n, tax: v.tax === '1' });
    const step = n <= 10 ? 1 : n <= 20 ? 2 : 5;
    return { label: `${n}년 뒤 모이는 돈`, value: num(r.total), unit: '원', sub: `넣은 돈 ${manwon(r.paid)} · 불어난 돈 ${W(r.interest)}`,
      tiles: [['이자에 이자가 안 붙으면', W(r.simple)], ['복리라서 더 받는 돈', W(r.total - r.simple)], ['두 배가 되는 때', rate > 0 ? `${doubleYears(rate).toFixed(1)}년` : '–'], ['넣은 돈의', `${(r.total / r.paid).toFixed(2)}배`]],
      head: ['해', '넣은 돈', '불어난 돈', '모두'], rows: r.years.filter((x) => x.year % step === 0 || x.year === n).map((x) => [`${x.year}년`, manwon(x.paid), manwon(x.interest), manwon(x.total)]) };
  }
  return ASK;
}
export const workTable = (r) => r.ask || !r.rows.length ? '' : `<div class="tbl"><table><thead><tr>${r.head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${r.rows.map((x) => `<tr>${x.map((c, i) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
