/* 알바 월급(/hourly/) — 시급·하루 시간·주 며칠로 주급과 월급. tools/build.mjs hourlyPage 의 표와 같은 셈(주휴 = min(주,40)÷40×8, 주 15시간부터).
 * 직원 5명 이상이면 하루 8시간·주 40시간을 넘긴 시간과 밤 10시~아침 6시에 시급의 50%를 더한다(근로기준법 제56조, 시행령 별표 1) */
import { WEEKS_PER_MONTH } from '../data/rates.mjs';

export function partTime({ wage, day, days, night = 0, five = false }) {
  if (!(wage > 0) || !(day > 0) || !(days > 0) || day > 24 || days > 7) return null;
  const week = day * days, holidayHours = week >= 15 ? Math.min(week, 40) / 40 * 8 : 0;
  const over = five ? Math.max(0, day - 8) * days + Math.max(0, Math.min(day, 8) * days - 40) : 0, late = five ? Math.min(night || 0, day, 8) * days : 0;
  const base = Math.round(wage * week), holiday = Math.round(wage * holidayHours), overPay = Math.round(wage * 0.5 * over), latePay = Math.round(wage * 0.5 * late);
  const weekly = base + holiday + overPay + latePay;
  return { week, holidayHours, over, late, base, holiday, overPay, latePay, weekly, monthly: Math.round(weekly * WEEKS_PER_MONTH), monthHours: week * WEEKS_PER_MONTH, insured: week * WEEKS_PER_MONTH >= 60 };
}

/* 알바 월급에서 떼는 돈 — n: netPay({ monthly }) 결과. 국민연금·건강보험은 한 달 60시간부터.
 * 고용보험은 2026년까지 60시간, 2027년부터는 시간 대신 월 보수 80만원부터(고용보험법 시행령, 2026.12.29 국무회의 의결) */
export const JOB_PAY = 800000;
export function partCuts(n, monthHours, year) {
  const social = monthHours >= 60, job = year >= 2027 ? n.gross >= JOB_PAY : social;
  const off = social ? n.deductions - (job ? 0 : n.employment) : job ? n.employment + n.taxTotal : 0;
  return { social, job, off, insurance: social ? n.insurance - (job ? 0 : n.employment) : job ? n.employment : 0, tax: social || job ? n.taxTotal : 0 };
}
