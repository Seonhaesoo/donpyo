/* 장병내일준비적금 — 넣은 돈 + 은행 이자(비과세) + 매칭지원금(넣은 돈의 100%, 병역법 시행령 제158조의2) */
import { ARMY } from '../data/savings-gov.mjs';

const bandOf = (months) => ARMY.bands.findIndex(([lim]) => months < lim);
export const armyMonths = (v) => Math.min(ARMY.maxMonths, Math.max(1, Math.round(v)));

/* 가입 기간별 기본금리 — 은행 가운데 가장 낮은 값·높은 값(%) */
export function armyRates(months) {
  const i = bandOf(armyMonths(months)), all = Object.values(ARMY.banks).map((r) => r[i]);
  return { low: Math.min(...all), high: Math.max(...all), label: ARMY.bands[i][1] };
}

/* o: { months(남은 복무 개월), monthly(원), rate } — 매달 한 번씩 months 번 넣고 전역일에 찾는다 */
export function armySavings(o) {
  const n = armyMonths(o.months), m = Math.min(ARMY.limit, Math.max(0, o.monthly));
  const principal = m * n, interest = Math.floor(m * o.rate / 12 * n * (n + 1) / 2 + 1e-6), match = principal * ARMY.match;
  return { months: n, monthly: m, principal, interest, match, total: principal + interest + match };
}
