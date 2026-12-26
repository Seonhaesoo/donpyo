/* 청년미래적금 — 매달 넣은 돈 + 정부기여금(납입액의 6·15·25%) + 이자(비과세). 보통 적금과 견주고, 유형을 가린다 (data/savings-gov.mjs) */
import { INTEREST_TAX } from '../data/rates.mjs';
import { YOUTH } from '../data/savings-gov.mjs';

/* 보통 적금 — 매달 초에 넣는 단리, 이자소득세 15.4%(10원 미만 버림). /savings/ 표와 같은 식 */
export function plainSavings(monthly, months, r) {
  const principal = monthly * months;
  const interest = Math.round(monthly * r / 12 * months * (months + 1) / 2);
  const tax = Math.floor(interest * INTEREST_TAX / 10) * 10;
  return { principal, interest, tax, net: interest - tax, total: principal + interest - tax };
}

/* o: { monthly, type: normal|plus|local, rate(은행 금리) } — same: 이만큼 받으려면 보통 적금 금리가 얼마여야 하나 */
export function youthSavings(o) {
  const m = Math.min(Math.max(0, o.monthly), YOUTH.limit), n = YOUTH.months, k = n * (n + 1) / 2 / 12;
  const give = Math.floor(m * YOUTH.types[o.type].ratio + 1e-6), principal = m * n, contribution = give * n;
  const interest = Math.round(m * o.rate * k + give * YOUTH.base * k), gain = contribution + interest;
  return { type: o.type, monthly: m, give, principal, contribution, interest, gain, total: principal + gain, saved: Math.floor(interest * INTEREST_TAX / 10) * 10, same: m ? gain / (1 - INTEREST_TAX) / (m * k) : 0 };
}

/* 2027년 3차 기준으로 되는지, 어느 유형인지.
 * o: { age(만 나이), service(복무 개월), finance(최근 3년 금융소득종합과세), job: none|sme|local|shop, first(지난해 첫 취업), income(원 — 소상공인은 연매출), house: 150|200|over|unknown }
 * age: yes | birthday(생일에 따라 갈림) | no · why: 우대형이 아닌 까닭 job|income|house, 없으면 '' · guess: 가구소득을 몰라 된다고 보고 셈 */
export function youthCheck(o) {
  const cut = Math.min(YOUTH.serviceMax, Math.max(0, o.service || 0)), top = (YOUTH.age[1] + 1) * 12 + cut;
  const age = o.age < YOUTH.age[0] || o.age * 12 >= top ? 'no' : (o.age + 1) * 12 <= top ? 'yes' : 'birthday';
  const shop = o.job === 'shop', first = !shop && !!o.first, P = YOUTH.plus;
  const house = first ? P.houseFirst : P.house, line = shop ? P.sales : first ? P.wageFirst : P.wage;
  let why = '';
  if (o.job === 'none') why = 'job';
  else if (o.income > line) why = 'income';
  else if (o.house === 'over' || (o.house === '200' && house < 200)) why = 'house';
  const type = why ? 'normal' : o.job === 'local' ? 'local' : 'plus';
  return { ok: age !== 'no' && !o.finance, age, finance: !!o.finance, type, why, line, house, guess: !why && o.house === 'unknown' };
}
