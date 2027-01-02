/* 양도소득세(주택) — 소득세법 제89조(1세대 1주택 비과세·12억 초과분 과세), 제95조(장기보유특별공제 표1·표2), 제103조(기본공제 250만),
 * 제104조(세율: 보유 1년 미만 70%, 2년 미만 60%, 그 외 기본세율 6~45%, 조정대상지역 2주택 +20%p·3주택 이상 +30%p), 지방소득세 10%. 2025년 기준.
 * 양도차익 = 양도가액 − 취득가액 − 필요경비.
 * 1세대 1주택(보유 2년 이상, 조정대상지역 취득분은 거주 2년 이상): 양도가액 12억 이하 전액 비과세, 초과분은 양도차익 × (양도가액 − 12억) ÷ 양도가액만 과세.
 * 장기보유특별공제 — 표2(1세대 1주택 고가주택, 거주 2년 이상): 보유 3년 이상부터 연 4%(최대 40%) + 거주 2년 이상 3년 미만 8%(보유 3년 이상일 때)·3년 이상부터 연 4%(최대 40%), 합계 최대 80%.
 *                  표1(그 밖): 보유 3년 이상부터 연 2%, 최대 30%(15년). 중과 대상 다주택은 공제 없음.
 * 다주택 중과 한시 배제는 2026년 5월 9일에 끝났다(연장 없음, 정책브리핑 2026-04-24 — 5월 9일까지 토지거래허가를 신청한 거래 등은 4~6개월 경과 규정).
 * 기본 계산은 중과가 없는 경우(조정대상지역 밖 주택 등, 표1 공제 적용), 옵션(multi = 2 | 3)일 때 조정대상지역 중과.
 * 미반영: 취득가액 환산·감정, 상속·증여 취득분, 비거주자, 분양권·입주권, 일시적 2주택 특례, 장기임대 특례. */

/* 2027년부터 바뀌는 것 — 법률 제22151호(2026.12.22 공포)
 *  · 제103조제1항 단서: 1세대 1주택, 보유 중 거주 10년 이상, 양도가액 30억 이하 → 기본공제 2,500만원(2027.1.1 양도분부터)
 *  · 제104조제8항: 보유기간 등 대통령령 요건을 갖춘 조정대상지역 다주택은 2027년 양도 +5%p(3주택 이상 +10%p), 2028년 +10%p(+15%p). 부칙 제14조로 2026.5.10~12.31 양도분도 2027년 이후 신고하면 +5%p·+10%p
 *  · 장기보유특별공제 → 장기거주 소득공제는 2028.1.1 양도분부터(제95조, 부칙 제1조제1호) — 여기서는 계산하지 않는다 */
export const CAP_ASOF = '2026~2027년';
export const BASIC_LONG_LIVE = 25000000;
export const LONG_LIVE_PRICE = 3000000000;
export const SURCHARGE_RELIEF = { 2: 0.05, 3: 0.1 };
export const EXEMPT_PRICE = 1200000000;      /* 1세대 1주택 비과세 상한 (양도가액) */
export const BASIC_DEDUCTION = 2500000;      /* 양도소득 기본공제 (연 1회) */
export const SURCHARGE_UNTIL = '2026년 5월 9일';   /* 중과 유예가 끝난 날 — 문구는 "유예 종료"로 쓴다 */
export const SURCHARGE = { 2: 0.2, 3: 0.3 };
export const SHORT_RATES = [[1, 0.7], [2, 0.6]];   /* 보유 1년 미만 70% · 1년 이상 2년 미만 60% (주택·입주권·분양권) */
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

const r3 = (x) => Math.round(x * 1000) / 1000;

export const bracketOf = (base) => { for (const [limit, rate, sub] of BRACKETS) if (base <= limit) return { limit, rate, sub }; return { limit: Infinity, rate: 0.45, sub: 65940000 }; };

/* 장기보유특별공제율 — table 2: 1세대 1주택 고가주택(거주 2년 이상) · table 1: 일반 · 0: 중과 대상(배제) */
export function longTermRate(holdYears, liveYears, table = 1) {
  const h = Math.max(0, Math.floor(holdYears || 0)), l = Math.max(0, Math.floor(liveYears || 0));
  if (table === 0 || h < 3) return { table, hold: 0, live: 0, rate: 0 };
  if (table === 2) {
    const hold = r3(Math.min(0.4, 0.04 * h)), live = l >= 2 ? r3(Math.min(0.4, 0.04 * l)) : 0;
    return { table, hold, live, rate: r3(hold + live) };
  }
  const hold = r3(Math.min(0.3, 0.02 * h));
  return { table: 1, hold, live: 0, rate: hold };
}

/* { sale, cost, expense, holdYears, liveYears, oneHouse, adjusted(조정대상지역 취득), multi: 0 | 2 | 3 (중과 포함 계산) } */
export function capitalGains(i = {}) {
  const sale = Math.max(0, i.sale || 0), cost = Math.max(0, i.cost || 0), expense = Math.max(0, i.expense || 0);
  const hold = Math.max(0, i.holdYears || 0), live = Math.max(0, i.liveYears || 0);
  const oneHouse = !!i.oneHouse, adjusted = !!i.adjusted;
  const multi = SURCHARGE[i.multi] ? i.multi : 0;
  const gain = Math.max(0, sale - cost - expense);
  const exempt = oneHouse && !multi && hold >= 2 && (!adjusted || live >= 2);
  const fullyExempt = exempt && sale <= EXEMPT_PRICE;
  const taxableGain = !exempt ? gain : fullyExempt ? 0 : Math.round(gain * (sale - EXEMPT_PRICE) / sale);
  const table = multi ? 0 : (exempt && live >= 2) ? 2 : 1;
  const lt = longTermRate(hold, live, table);
  const ltd = Math.round(taxableGain * lt.rate);
  const income = taxableGain - ltd;                                   /* 양도소득금액 */
  const longLive = (i.year || 2026) === 2027 && oneHouse && !multi && live >= 10 && sale <= LONG_LIVE_PRICE;
  const basic = Math.min(income, longLive ? BASIC_LONG_LIVE : BASIC_DEDUCTION);
  const base = Math.max(0, income - basic);                           /* 과세표준 */
  const surcharge = multi ? (i.relief ? SURCHARGE_RELIEF : SURCHARGE)[multi] : 0;
  const short = SHORT_RATES.find(([y]) => hold < y);
  let tax, rate, sub = 0, kind;
  const b = bracketOf(base);
  const fullRate = r3(b.rate + surcharge);
  const progressive = base > 0 ? Math.max(0, Math.round(base * fullRate) - b.sub) : 0;
  if (short) {
    const flat = Math.round(base * short[1]);
    if (multi && progressive > flat) { tax = progressive; rate = fullRate; sub = b.sub; kind = 'surcharge'; }
    else { tax = flat; rate = short[1]; kind = short[0] === 1 ? 'short1' : 'short2'; }
  } else { tax = progressive; rate = base > 0 ? fullRate : 0; sub = base > 0 ? b.sub : 0; kind = multi ? 'surcharge' : 'basic'; }
  const local = Math.floor(tax / 10);
  return {
    sale, cost, expense, holdYears: hold, liveYears: live, oneHouse, adjusted, multi,
    gain, exempt, fullyExempt, exemptGain: gain - taxableGain, taxableGain,
    ltTable: lt.table, ltHold: lt.hold, ltLive: lt.live, ltRate: lt.rate, ltd,
    income, basic, longLive, relief: !!(multi && i.relief), base, kind, rate, surcharge, sub, tax, local, total: tax + local,
    effective: gain ? (tax + local) / gain : 0,
  };
}
