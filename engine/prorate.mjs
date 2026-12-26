/* 중도 입사·퇴사 월급 일할계산 — /prorate/ (2026-12-26)
 * 법에 정한 식은 없다. 고용노동부 답변(2015·2022년 빠른인터넷상담, 근기 1455-24422 1981.8.11): 회사 규정이 먼저, 없으면 월급 ÷ 그달 날짜 수 × 다닌 날이 일반적이고,
 * 월급 ÷ 유급일(일하는 날 + 유급으로 처리하는 날) × 다닌 유급일로도 셈할 수 있다. 원 아래는 버린다(답변의 예: 200만 ÷ 30 × 16 = 1,066,666)
 * 떼는 돈: 국민연금(국민연금법 제17조)·건강보험(국민건강보험법 제69조)은 입사한 달엔 1일 입사일 때만, 퇴사한 달엔 한 달 치. 세금은 입사한 달엔 간이세액표, 퇴사한 달엔 연말정산(소득세법 제134·137조) */
import { MONTH_HOURS, YEAR } from '../data/rates.mjs';
import { insurance, incomeTax } from './tax.mjs';

const down = (n) => Math.floor(n + 1e-6);

/* pay: 월급(원), date: 첫 출근일 또는 마지막 근무일(YYYY-MM-DD), kind: 'in' | 'out'. 주 5일, 일요일이 주휴일. 날짜가 틀리면 null */
export function prorate({ pay, date, kind = 'in' }) {
  const x = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || ''); if (!x) return null;
  const y = +x[1], m = +x[2], d = +x[3], days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > days) return null;
  const from = kind === 'in' ? d : 1, to = kind === 'in' ? days : d, worked = to - from + 1;
  let paid = 0, paidWorked = 0;
  for (let i = 1; i <= days; i++) if (new Date(Date.UTC(y, m - 1, i)).getUTCDay() !== 6) { paid++; if (i >= from && i <= to) paidWorked++; }
  const full = worked === days, amount = (n) => full ? pay : Math.min(pay, down(n));
  return {
    y, m, d, kind, days, worked, paid, paidWorked, full,
    calendar: amount(pay * worked / days), thirty: amount(pay * worked / 30),
    byPaid: amount(pay * paidWorked / paid), byHours: amount(pay / MONTH_HOURS * 8 * paidWorked),
  };
}

/* 손에 쥐는 돈 어림 — part: 그달 받는 세전 금액. 비과세는 없다고 본다. 퇴사한 달의 세금은 그해 소득으로 정산해서 넣지 않는다(tax null) */
export function prorateNet({ pay, part, kind, y, d }) {
  const year = Math.min(Math.max(y, YEAR), YEAR + 1), whole = insurance(pay, year), social = kind === 'out' || d === 1;
  const pension = social ? whole.pension : 0, health = social ? whole.health + whole.care : 0, employment = insurance(part, year).employment;
  const tax = kind === 'out' ? null : incomeTax(part).total, off = pension + health + employment + (tax || 0);
  return { pension, health, employment, tax, off, net: part - off, social };
}

/* 화면 글 — 첫 화면(빌드)과 브라우저가 같이 쓴다 */
export function prorateText(r, pay) {
  const n = (x) => x.toLocaleString('ko-KR'), who = `${r.m}월 ${r.d}일${r.kind === 'in' ? '부터 다니면' : '까지 다니면'}`;
  return {
    label: `${who} 받는 월급 (세전)`,
    sub: r.full ? '한 달을 다 채워서 월급 그대로예요' : `월급 ${n(pay)}원 × ${r.worked}일 ÷ ${r.days}일 · ${r.m}월은 ${r.days}일까지예요`,
    rows: [['그달 날짜로', `${r.worked}일 ÷ ${r.days}일`, r.calendar], ['30일로', r.full ? '한 달 치 그대로' : `${r.worked}일 ÷ 30일`, r.thirty],
      ['유급일로', `${r.paidWorked}일 ÷ ${r.paid}일`, r.byPaid], ['209시간으로', `${r.paidWorked * 8}시간 ÷ 209시간`, r.byHours]],
  };
}
export function netText(x) {
  const w = (v) => v ? '−' + v.toLocaleString('ko-KR') : '0', out = x.tax === null;
  return {
    label: out ? '세금 정산 전 손에 쥐는 돈' : '손에 쥐는 돈',
    why: out && x.net < 0 ? '그달 월급보다 한 달 치 보험료가 많아서 모자란 만큼 회사가 따로 달라고 할 수 있어요.' : out ? '퇴사한 달에도 국민연금과 건강보험은 한 달 치를 냅니다. 소득세는 그해 받은 월급으로 정산해서 더 떼거나 돌려받아요.'
      : x.social ? '1일에 입사하면 그달부터 국민연금과 건강보험을 냅니다.' : '2일 이후에 입사하면 국민연금과 건강보험은 다음 달부터 내요.',
    lines: [['국민연금', w(x.pension)], ['건강보험·장기요양', w(x.health)], ['고용보험', w(x.employment)], ['소득세·지방소득세', out ? '정산' : w(x.tax)]],
  };
}
