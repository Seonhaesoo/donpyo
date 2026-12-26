/* 자동차세 — 지방세법 §127(비영업용 승용차 cc당 세액)·§130(차령별 경감)·§128(연납 공제), 지방교육세 30%
 * cc당: 1,000cc 이하 80원, 1,600cc 이하 140원, 초과 200원. 전기차·수소차는 정액 10만원.
 * 차령: 3년차부터 해마다 5%씩 최대 50% 경감(12년차 이상). 7~12월에 처음 등록한 차는 상반기(제1기분) 차령을 한 해 적게 센다(시행령 제122조제2항).
 * 연납 공제: 남은 기간의 세금 × 5%(시행령 제125조제6항) — 1·3월은 남은 날 ÷ 365, 6월은 제2기분, 9월은 제2기분의 남은 날 ÷ 184 (법 제128조제3항). 2026-12-26 법제처 원문 대조 */

export const CC_RATES = [[1000, 80], [1600, 140], [Infinity, 200]];
export const EV_TAX = 100000;
export const EDU = 0.3;
export const ANNUAL_DISCOUNT = { 2023: 0.07, 2024: 0.05, 2025: 0.05, 2026: 0.05, 2027: 0.05 };   /* 시행령 제125조제6항 「100분의 5」 — 해를 정하지 않은 규정이라 고치지 않으면 다음 해도 같다. 2027년 5%는 부산시 안내(2026.12.3)로도 확인 */

export const perCc = (cc) => CC_RATES.find(([lim]) => cc <= lim)[1];
export const ageDiscount = (age) => age <= 2 ? 0 : Math.min(0.5, Math.round((age - 2) * 5) / 100);

const dayGap = (y, m, d) => Math.round((Date.UTC(y, 11, 31) - Date.UTC(y, m - 1, d)) / 86400000);   /* 그날 다음 날부터 12월 31일까지 */

/* cc: 배기량 · o: { age: 차령(등록 후 몇 년째, 1~), year: 납부 연도, ev: 전기·수소차, late: 7~12월에 처음 등록 } */
export function carTax(cc, o = {}) {
  const age = o.age || 1, year = o.year || 2026, ev = !!o.ev;
  const unit = ev ? 0 : perCc(cc);
  const gross = ev ? EV_TAX : cc * unit;
  const discount = ev ? 0 : ageDiscount(age), d1 = ev || !o.late ? discount : ageDiscount(age - 1);
  const tax = Math.floor(gross * (1 - (discount + d1) / 2));
  const educ = Math.floor(tax * EDU);
  const total = tax + educ;
  const second = d1 === discount ? total - Math.floor(total / 2) : Math.floor(gross / 2 * (1 - discount) * (1 + EDU));   /* 제2기분(12월) — 교육세 포함 */
  const rate = ANNUAL_DISCOUNT[year] == null ? 0 : ANNUAL_DISCOUNT[year];
  const t = { cc, ev, unit, gross, age, discount, tax, educ, total, half: Math.floor(total / 2), first: total - second, second, rate, year };
  t.prepay = carPrepay(t, 1).cut;
  t.prepaid = total - t.prepay;
  return t;
}

/* 1·3·6·9월에 한꺼번에 낼 때 — cut: 덜 내는 돈, pay: 그달에 내는 돈(9월은 6월에 1기분을 이미 냈다고 본다), share: 연세액에서 깎이는 비율 */
export function carPrepay(t, month) {
  const days = 365 + (t.year % 4 === 0 && (t.year % 100 !== 0 || t.year % 400 === 0) ? 1 : 0);
  const raw = month === 1 ? t.total * dayGap(t.year, 1, 31) / days : month === 3 ? t.total * dayGap(t.year, 3, 31) / days : month === 6 ? t.second : t.second * dayGap(t.year, 9, 30) / 184;
  const cut = Math.floor(Number((raw * t.rate).toPrecision(12)));
  return { month, cut, pay: (month === 9 ? t.second : t.total) - cut, share: t.total ? cut / t.total : 0 };
}
