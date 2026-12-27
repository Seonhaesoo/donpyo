/* 4대보험(/insurance/) · 주휴수당(/juhyu/) · 시급 바꾸기(/wage/) · 복리(/compound/) — 2026-12-27
 * workView(종류, 값) 이 화면에 보일 문구를 만든다. 서버 첫 화면과 브라우저(src/js/work.js)가 같은 함수를 쓴다.
 * 값이 모자라면 { ask }, 되면 { label, value, unit, sub, tiles: [[이름, 값]], head: [], rows: [[]] } */
import { RATES, MONTH_HOURS, WEEKS_PER_MONTH, INTEREST_TAX, MIN_WAGE_HISTORY } from '../data/rates.mjs';
import { netPay, grossForNet } from './tax.mjs';
import { partTime } from './hourly.mjs';
import { num, manwon } from './fmt.mjs';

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

export function workView(kind, v) {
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
