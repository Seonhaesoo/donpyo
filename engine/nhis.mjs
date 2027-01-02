import { RATES, YEAR } from '../data/rates.mjs';
/* 건강보험료 — 국민건강보험법 제69조~제73조·시행령 제32조·제42조, 노인장기요양보험법 제9조 (2026년 기준)
 *
 * 직장가입자
 *   건강보험료 = 보수월액 × 7.19% (근로자 3.595% + 사업주 3.595%) — 요율은 data/rates.mjs.
 *   월 보험료 상한 9,183,480원(근로자 몫 4,591,740원) · 하한 20,160원 (2026년, 시행령 제32조). 보수월액으로는 약 1억 2,773만원 · 28만원.
 *   (2026-09-13 전에는 보수월액 상한을 12,720,000원으로 잘못 적어 월 1,272만원을 넘는 보수의 보험료가 틀렸다.)
 *   장기요양보험료 = 건강보험료 × 13.14%, 역시 절반씩 나눠 낸다.
 *
 * 지역가입자 (2022년 9월 2단계 개편 이후)
 *   소득: 정률제. 연소득 336만원 이하는 최저보험료 20,160원(월 보험료 하한), 그보다 많으면 직장가입자와 같은
 *     7.19%를 적용해 월 보험료 = 연소득 × 7.19% ÷ 12.
 *   재산: 재산과세표준(시가가 아니라 지방세 과세표준)에서 기본공제 1억원을 뺀 금액을
 *     재산등급표로 점수화하고, 부과점수당 금액 211.5원(2026년)을 곱한다.
 *     재산등급표는 시행령 별표 4의 60등급을 그대로 쓴다.
 *   상한: 지역가입자 월별 보험료액은 직장 보험료 상한의 절반(2027년 4,715,790원, 고시 제2026-280호 제2조제2호).
 *   자동차는 2024년 2월 부과분부터 보험료 산정에서 빠졌다.
 *   장기요양보험료는 직장과 같이 건강보험료 × 13.14%.
 *
 * 각 보험료는 10원 미만 절사.
 * 미반영: 소득월액보험료(보수 외 소득 연 2,000만원 초과 직장가입자), 피부양자 자격,
 *   임의계속가입, 섬·벽지·농어촌·저소득 경감, 연말정산 정산분, 살 집 대출(1세대 1주택·무주택) 재산 공제. */

export const NHIS_URL = 'https://www.nhis.or.kr';
/* 요율은 사이트 공통 data/rates.mjs 를 따른다 — 연봉·월급 페이지와 같은 값이어야 한다 */
export const HALF_RATE = RATES[YEAR].health;                 /* 직장가입자 근로자·사업주 각각 */
export const HEALTH_RATE = Math.round(HALF_RATE * 2 * 100000) / 100000;   /* 직장·지역 공통 */
export const CARE_RATE = RATES[YEAR].care;                   /* 장기요양보험료 = 건강보험료 × 이 비율 */
export const PREMIUM_MAX = YEAR >= 2027 ? 9431580 : 9183480;   /* 월 보험료 상한 (근로자·사업주 합계). 2027년: 보건복지부고시 제2026-280호(2026.12.28, 2027.1.1 시행), 하한은 그대로 */
export const PREMIUM_MIN = 20160;              /* 월 보험료 하한 (2026년, 직장·지역 공통) */
export const WAGE_MAX = Math.floor(PREMIUM_MAX / HEALTH_RATE);   /* 상한에 걸리는 보수월액 (표시용) */
export const WAGE_MIN = Math.ceil(PREMIUM_MIN / HEALTH_RATE);    /* 하한에 걸리는 보수월액 (표시용) */
export const POINT_VALUE = 211.5;              /* 지역가입자 부과점수당 금액 (2026년) */
export const LOCAL_MAX = PREMIUM_MAX / 2;      /* 지역가입자 월 보험료 상한 */
export const LOCAL_MIN = PREMIUM_MIN;          /* 지역가입자 최저보험료 = 월 보험료 하한 */
export const LOCAL_MIN_INCOME = 3360000;       /* 연소득 336만원 이하 → 최저보험료 */
export const PROPERTY_DEDUCTION = 100000000;   /* 재산 기본공제 1억원 */

/* 재산등급별 점수 — 국민건강보험법 시행령 별표 4 제3호의 60등급표. [기본공제를 뺀 재산금액 상한(만원), 점수], 마지막 60등급은 상한 없음.
 * 2027-01-02 국가법령정보센터 별표 4의 검색 발췌(2018·2024년 개정본)와 등급별로 맞춰 봤고, 시행령 개정 이력에 그 뒤 이 표를 바꾼 것이 없다. 그 전에는 6단계로 줄인 표를 써서 재산 보험료가 실제의 몇 분의 1로 나왔다 */
const GRADES = [
  [450, 22], [900, 44], [1350, 66], [1800, 97], [2250, 122], [2700, 146], [3150, 171], [3600, 195], [4050, 219], [4500, 244],
  [5020, 268], [5590, 294], [6220, 320], [6930, 344], [7710, 365], [8590, 386], [9570, 412], [10700, 439], [11900, 465], [13300, 490],
  [14800, 516], [16400, 535], [18300, 559], [20400, 586], [22700, 611], [25300, 637], [28100, 659], [31300, 681], [34900, 706], [38800, 731],
  [43200, 757], [48100, 785], [53600, 812], [59700, 841], [66500, 881], [74000, 921], [82400, 961], [91800, 1001], [103000, 1041], [114000, 1091],
  [127000, 1141], [142000, 1191], [158000, 1241], [176000, 1291], [196000, 1341], [218000, 1391], [242000, 1451], [270000, 1511], [300000, 1571], [330000, 1641],
  [363000, 1711], [399300, 1781], [439230, 1851], [483153, 1921], [531468, 1991], [584615, 2061], [643077, 2131], [707385, 2201], [778124, 2271],
  [Infinity, 2341],
];
export const PROPERTY_TABLE = [{ grade: 0, max: 0, points: 0, from: 0, to: PROPERTY_DEDUCTION }].concat(GRADES.map(([m, points], i) => ({
  grade: i + 1, max: m * 10000, points,
  from: PROPERTY_DEDUCTION + (i ? GRADES[i - 1][0] * 10000 : 0), to: PROPERTY_DEDUCTION + m * 10000,
})));

const floor10 = (n) => Math.floor((n + 1e-6) / 10) * 10;

/* 재산과세표준 → 부과점수 */
export function propertyPoints(property) {
  const net = Math.max(0, Math.round(property || 0) - PROPERTY_DEDUCTION);
  for (const row of PROPERTY_TABLE) if (net <= row.max) return row.points;
  return PROPERTY_TABLE[PROPERTY_TABLE.length - 1].points;
}

/* 건강보험료 → 장기요양보험료 */
export const longTerm = (health) => floor10(Math.max(0, health || 0) * CARE_RATE);

/* 직장가입자 — 보수월액(월 과세 급여) 기준 */
export function employee(wage) {
  const raw = Math.max(0, Math.round(wage || 0));
  const base = Math.min(Math.max(raw, WAGE_MIN), WAGE_MAX);
  const health = Math.min(PREMIUM_MAX, Math.max(PREMIUM_MIN, floor10(raw * HEALTH_RATE)));   /* 상·하한은 보험료에 건다 (시행령 제32조) */
  const healthHalf = floor10(health / 2);
  const care = longTerm(health);
  const careHalf = floor10(care / 2);
  return {
    wage: raw, base, capped: raw > WAGE_MAX, floored: raw > 0 && raw < WAGE_MIN,
    health, healthEmployee: healthHalf, healthEmployer: health - healthHalf,
    care, careEmployee: careHalf, careEmployer: care - careHalf,
    total: health + care,
    employee: healthHalf + careHalf,
    employer: (health - healthHalf) + (care - careHalf),
    annualEmployee: (healthHalf + careHalf) * 12,
  };
}

/* 지역가입자 — { income: 연소득(원), property: 재산과세표준(원) } */
export function local(i = {}) {
  const income = Math.max(0, Math.round(i.income || 0));
  const property = Math.max(0, Math.round(i.property || 0));
  const incomeRaw = income * HEALTH_RATE / 12;
  const minimum = income <= LOCAL_MIN_INCOME;
  const incomePart = minimum ? LOCAL_MIN : Math.max(LOCAL_MIN, floor10(incomeRaw));
  const points = propertyPoints(property);
  const propertyPart = floor10(points * POINT_VALUE);
  const propertyNet = Math.max(0, property - PROPERTY_DEDUCTION);
  const health = Math.min(LOCAL_MAX, incomePart + propertyPart);
  const care = longTerm(health);
  return {
    income, property, propertyNet, points, minimum,
    incomePart, propertyPart, health, care,
    total: health + care, annual: (health + care) * 12,
    capped: incomePart + propertyPart > LOCAL_MAX,
  };
}

/* 표기용 — 실제 적용 요율에서 만든다 */
export const NHIS_ASOF = `${YEAR}년 요율 기준`;
export const HEALTH_PCT = `${(HEALTH_RATE * 100).toFixed(2)}%`;      /* 예: 7.19% */
export const HALF_PCT = `${(HALF_RATE * 100).toFixed(3)}%`;          /* 예: 3.595% */
export const CARE_PCT = `${(CARE_RATE * 100).toFixed(2)}%`;          /* 예: 13.14% */
