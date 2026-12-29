/* 구직급여(실업급여) — 고용보험법 제45·46·50조
 * 구직급여일액 = 퇴직 전 3개월 평균임금(1일) × 60%, 상한액과 하한액(최저임금 × 80% × 8시간) 사이로 제한.
 * 하한액이 상한액보다 높아지면 상한액을 하한액으로 본다. 소정급여일수는 나이(50세)와 피보험기간에 따라 120~270일. */

import { YEAR, RATES } from '../data/rates.mjs';

/* 1일 상한액 = 임금일액 상한(고용보험법 시행령 제68조제1항) × 60%. 2026년 68,100원은 대통령령 제35934호(2025.12.23 공포, 2026.1.1 시행)가
 * 임금일액 상한을 11만원→11만3,500원으로 올린 결과(2025.12.16 국무회의, 고용노동부 보도자료 news_seq=18736). 부칙 제4조: 시행 전(2025.12.31 이전) 이직자는 종전 66,000원. 원문 대조 2026-10-24 */
export const UPPER = { 2025: 66000, 2026: 68100, 2027: 70568 };
/* 2027년부터 상한은 최저임금을 따라간다(하한액의 약 103%, 2026.12.29 국무회의 의결·2027.1.1 시행). 셈은 입법예고안 제68조제1항:
 * 임금일액 상한 = 최저임금 × 8시간 × 1,374/1,000, 그 60%. 10,700원이면 70,568.64원 → 원 미만을 버려 70,568원. 관보에 실리면 문구를 한 번 더 맞춰 본다 */
export const upperOf = (y) => UPPER[y] || Math.floor((RATES[y]?.minWage || 0) * 8 * 1.374 * 0.6 + 1e-6);

export function dailyBenefit(monthlyPay, year = YEAR) {
  const R = RATES[year] || RATES[YEAR];
  const avgDaily = monthlyPay * 3 / 91.25;
  const lower = Math.round(R.minWage * 0.8 * 8);
  const upper = Math.max(upperOf(year), lower);
  const raw = avgDaily * 0.6;
  const daily = Math.floor(Math.min(Math.max(raw, lower), upper));
  return { avgDaily: Math.round(avgDaily), raw: Math.round(raw), lower, upper, daily, capped: raw > upper ? 'upper' : raw < lower ? 'lower' : null };
}

/* [피보험기간 상한(년, 미만), 50세 미만 일수, 50세 이상·장애인 일수] */
export const DAYS = [[1, 120, 120], [3, 150, 180], [5, 180, 210], [10, 210, 240], [Infinity, 240, 270]];

export function benefitDays(insuredYears, senior = false) {
  for (const [lim, a, b] of DAYS) if (insuredYears < lim) return senior ? b : a;
  return senior ? 270 : 240;
}
