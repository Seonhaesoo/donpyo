/* 퇴직금과 퇴직소득세
 * 퇴직금 = 1일 평균임금 × 30 × (재직일수 / 365). 평균임금은 퇴직 전 3개월 급여 ÷ 그 기간 일수.
 * 상여·연차수당 없이 월급이 일정하다고 가정하면 평균임금(월) ≈ 월급이라 퇴직금 ≈ 월급 × 근속연수.
 * 퇴직소득세는 2023년 이후 근속연수공제·환산급여 방식. */

export const BRACKETS = [
  [14000000, 0.06, 0],
  [50000000, 0.15, 1260000],
  [88000000, 0.24, 5760000],
  [150000000, 0.35, 15440000],
  [300000000, 0.38, 19940000],
  [500000000, 0.40, 25940000],
  [1000000000, 0.42, 35940000],
  [Infinity, 0.45, 65940000],
];

export function basicTax(base) {
  if (base <= 0) return 0;
  for (const [limit, r, sub] of BRACKETS) if (base <= limit) return Math.round(base * r - sub);
  return 0;
}

export function severance(monthlyPay, years, extraMonths = 0) {
  const days = Math.round(years * 365 + extraMonths * 30.4);
  const avgDaily = monthlyPay * 3 / 91.25;           /* 3개월 급여 ÷ 3개월 평균 일수 */
  const amount = Math.round(avgDaily * 30 * days / 365);
  return { amount, days, avgDaily: Math.round(avgDaily) };
}

/* 날짜로 계산 — hire 입사일, last 마지막 근무일(YYYY-MM-DD). 퇴직일은 마지막 근무일의 다음 날.
 * 평균임금 = (퇴직일 전 3개월 월급 + 1년 상여의 3/12 + 1년 연차수당의 3/12) ÷ 그 3개월의 실제 날수(근로기준법 제2조, 고용노동부 계산 방식).
 * 세금의 근속연수는 달력으로 세어 1년 미만을 올린다(윤년 때문에 날수 ÷ 365 로는 딱 5년이 6년이 된다). */
export function severanceByDate({ hire, last, monthly, bonus = 0, leave = 0 }) {
  const parse = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null; const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3])); return d.getUTCMonth() === m[2] - 1 && +m[1] >= 1950 && +m[1] <= 2100 ? d : null; };
  const DAY = 86400000;
  const shift = (d, months) => { const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1)); const end = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), Math.min(d.getUTCDate(), end))); };
  const h = parse(hire), l = parse(last);
  if (!h || !l || l < h) return null;
  const out = new Date(+l + DAY);
  const days = Math.round((out - h) / DAY);
  let full = out.getUTCFullYear() - h.getUTCFullYear();
  if (shift(h, full * 12) > out) full--;
  const exact = +shift(h, full * 12) === +out;
  const eligible = full >= 1;
  const span = Math.round((out - shift(out, -3)) / DAY);
  const wages = monthly * 3, extra = (bonus + leave) * 3 / 12;
  const avgDaily = (wages + extra) / span;
  const amount = eligible ? Math.round(avgDaily * 30 * days / 365) : 0;
  return { amount, days, span, wages, extra: Math.round(extra), avgDaily: Math.round(avgDaily), fullYears: full, taxYears: Math.max(1, exact ? full : full + 1), eligible };
}

export function serviceYearsDeduction(y) {
  if (y <= 5) return 1000000 * y;
  if (y <= 10) return 5000000 + 2000000 * (y - 5);
  if (y <= 20) return 15000000 + 2500000 * (y - 10);
  return 40000000 + 3000000 * (y - 20);
}

export function convertedDeduction(g) {
  if (g <= 8000000) return g;
  if (g <= 70000000) return 8000000 + (g - 8000000) * 0.6;
  if (g <= 100000000) return 45200000 + (g - 70000000) * 0.55;
  if (g <= 300000000) return 61700000 + (g - 100000000) * 0.45;
  return 151700000 + (g - 300000000) * 0.35;
}

/* amount: 퇴직금(세전), years: 근속연수 (1년 미만 올림) */
export function severanceTax(amount, years) {
  const y = Math.max(1, Math.ceil(years));
  const svc = serviceYearsDeduction(y);
  const converted = Math.max(0, (amount - svc) * 12 / y);
  const base = Math.max(0, converted - convertedDeduction(converted));
  const convertedTax = basicTax(base);
  const incomeTax = Math.floor(convertedTax / 12 * y / 10) * 10;
  const localTax = Math.floor(incomeTax * 0.1 / 10) * 10;
  return { years: y, serviceDeduction: svc, converted: Math.round(converted), base: Math.round(base), incomeTax, localTax, total: incomeTax + localTax, net: amount - incomeTax - localTax };
}
