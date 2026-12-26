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
