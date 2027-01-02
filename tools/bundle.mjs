/* 브라우저용 엔진 묶음 — engine/*.mjs 원본을 그대로 읽어 import/export만 걷어내고 데이터를 앞에 붙인다.
 * 서버 계산과 브라우저 계산이 같은 소스를 쓰도록 하기 위한 장치. tools/test.mjs 가 두 결과를 비교한다. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { YEAR, YE_YEAR, RATES, PENSION_SCHEDULE, INTEREST_TAX, MONTH_HOURS, WEEKS_PER_MONTH, MIN_WAGE_HISTORY, CONVERSION_CAP } from '../data/rates.mjs';
import { AGE_INCOME } from '../data/age-income.mjs';
import { GOV } from '../data/govpay.mjs';
import { CPI_INDEX, CPI_NOW } from '../data/cpi.mjs';
import { YOUTH, ARMY } from '../data/savings-gov.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, 'engine', f), 'utf8');
const strip = (src) => src.split('\n').filter((l) => !/^import /.test(l)).join('\n')
  .replace(/^export (function|const|let)/gm, '$1')
  .replace(/^export \{[^}]*\};?\s*$/gm, '');
const wrap = (name, src, names) => `const ${name} = (() => {\n${src}\nreturn { ${names.join(', ')} };\n})();`;

/* 엔진을 싣지 않는 페이지(홈·찾기 칸)도 같은 방법으로 읽도록 app.js 앞에 붙인다 */
export const numinJs = () => `window.donpyoNum = (() => {\n${strip(read('numin.mjs'))}\nreturn { readNum, unitOf, numOf, valOf };\n})();\n`;

/* 한 줄을 통째로 차지하는 주석은 보내지 않는다(2026-12-27, 압축해서 111KB → 104KB, 작은 묶음은 38KB) */
const slim = (s) => s.replace(/^[ \t]*\/\*(?:(?!\*\/)[\s\S])*\*\/[ \t]*\n/gm, '');
/* /js/work.js 를 쓰는 쪽은 여기 적힌 것만 싣는다. work.mjs 가 다른 엔진을 쓰게 되면 더한다(빠지면 시험이 멈춘다) */
export const WORK_PARTS = ['YEAR', 'NI', 'F', 'T', 'Y', 'HW', 'UI', 'MD', 'WK'];
export function makeBundle(NT = 200000, only) {
  const rates = { ...RATES };
  for (const [y, r] of Object.entries(PENSION_SCHEDULE)) if (!rates[y]) rates[y] = { ...RATES[YEAR], pension: r };
  const table = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ganyi.json'), 'utf8')).rows;
  const tax = strip(read('tax.mjs')).replace(/const TABLE = JSON\.parse\([^\n]*\n/, 'const TABLE = __TABLE__;\n');
  if (!tax.includes('__TABLE__')) throw new Error('tax.mjs TABLE 치환 실패');
  const parts = [
    `const YEAR = ${YEAR}; const RATES = ${JSON.stringify(rates)}; const AGE_INCOME = ${JSON.stringify(AGE_INCOME)}; const __TABLE__ = ${JSON.stringify(table)};`,
    wrap('NI', strip(read('numin.mjs')), ['readNum', 'numIn', 'unitOf', 'numOf', 'valOf']),   /* 2026-12-26 '1억 2천'도 읽는 입력 칸 */
    wrap('F', strip(read('fmt.mjs')), ['num', 'won', 'manwon', 'short', 'pct', 'rate', 'unitHint']),
    wrap('T', tax + '\n' + strip(read('bonus.mjs')), ['insurance', 'incomeTax', 'netPay', 'grossForNet', 'bonusWithholding', 'BONUS_LAW']),
    wrap('L', strip(read('loan.mjs')), ['annuityPayment', 'schedule', 'summary', 'loanForPayment', 'dsrLimit', 'refinance', 'extraPayment', 'loanPlan', 'borrowLimit', 'STRESS']),
    wrap('K', strip(read('rank.mjs')), ['rank', 'incomeAt', 'STAT']),
    wrap('A', strip(read('age.mjs')), ['ageRank', 'medianOf']),
    wrap('G', strip(read('goal.mjs')), ['monthsToGoal', 'balanceAfter', 'fmtMonths']),
    wrap('Y', strip(read('retire.mjs')) + '\n' + strip(read('yearend.mjs')), ['basicTax', 'severance', 'severanceByDate', 'severanceTax', 'yearEnd', 'cardDeduction', 'cardCap', 'cardPlan', 'earnedIncomeDeduction', 'earnedIncomeTaxCredit']),
    wrap('S', strip(read('subscription.mjs')), ['subscriptionScore', 'homelessScore', 'familyScore', 'accountScore', 'subGrade', 'maxForFamily', 'SUB_MAX', 'HOMELESS_TABLE', 'FAMILY_TABLE', 'ACCOUNT_TABLE']),
    wrap('P', strip(read('parental.mjs')), ['parentalLeave', 'monthPay', 'bothTotal', 'babyBenefits', 'benefitTimeline', 'ageMonths', 'MODES', 'BENEFITS', 'BOTH_CAPS', 'NORMAL_CAPS', 'LEAVE_MIN']),
    wrap('E', strip(read('electric.mjs')), ['electricBill', 'marginalPerKwh', 'PLANS', 'SEASONS']),
    wrap('EI', strip(read('eitc.mjs')), ['eitc', 'eitcTypeAt: typeAt', 'workCredit', 'childCredit', 'propertyFactor', 'phaseText', 'TYPES', 'CTC', 'PROPERTY_LIMIT', 'PROPERTY_HALF', 'EITC_ASOF']),
    wrap('NP', strip(read('pension.mjs')), ['pension', 'shiftTable', 'premium', 'premiumTable', 'payback', 'startAge', 'yearsFactor', 'A_VALUE', 'B_MIN', 'B_MAX', 'DEFAULT_CONST', 'MIN_YEARS', 'RATE_SCHEDULE']),
    wrap('CG', strip(read('capgain.mjs')), ['capitalGains', 'longTermRate', 'bracketOf', 'EXEMPT_PRICE', 'BASIC_DEDUCTION', 'SURCHARGE_UNTIL', 'SURCHARGE']),
    wrap('CC', strip(read('cartax.mjs')) + '\n' + strip(read('carcost.mjs')), ['carTax', 'carPrepay', 'carCost', 'depreciationRate', 'FUELS', 'DEFAULTS', 'CARCOST_ASOF']),
    wrap('AN', strip(read('annual.mjs')), ['annualDays', 'underOneYear', 'prorated', 'annualPay', 'annualByHire: byHire', 'annualByFiscal: byFiscal', 'annualToDate: toDate', 'annualMonths: monthsBetween', 'bumpYears', 'ANNUAL_BASE', 'ANNUAL_MAX', 'UNDER_ONE_MAX', 'ANNUAL_HOURS', 'DAY_HOURS', 'ANNUAL_ASOF', 'PRESCRIPTION']),
    wrap('FL', strip(read('freelance.mjs')), ['withholding', 'grossUp', 'freelanceYearly: yearly', 'FREE_TYPES: TYPES', 'BUSINESS_RATE', 'OTHER_RATE', 'OTHER_EXPENSE', 'OTHER_MIN', 'OTHER_SEPARATE', 'FREELANCE_ASOF']),
    wrap('NH', strip(read('nhis.mjs')), ['nhisEmployee: employee', 'nhisLocal: local', 'LOCAL_MAX', 'longTerm', 'propertyPoints', 'PROPERTY_TABLE', 'HEALTH_RATE', 'HALF_RATE', 'CARE_RATE', 'WAGE_MAX', 'WAGE_MIN', 'PREMIUM_MAX', 'PREMIUM_MIN', 'POINT_VALUE', 'LOCAL_MIN', 'LOCAL_MIN_INCOME', 'PROPERTY_DEDUCTION', 'NHIS_ASOF', 'NHIS_URL', 'HEALTH_PCT', 'HALF_PCT', 'CARE_PCT']),
    wrap('DEP', strip(read('dependent.mjs')), ['dependent', 'supportTest', 'explainDependent: explain', 'dependentLocalIncome: localIncome', 'DEP_STATUS', 'DEP_VERDICT', 'DEP_RELATIONS', 'DEP_INCOME_LIMIT', 'DEP_FINANCE_FLOOR', 'DEP_BUSINESS_LIMIT', 'DEP_PROPERTY_LOW', 'DEP_PROPERTY_HIGH', 'DEP_PROPERTY_MID_INCOME', 'DEP_PROPERTY_SIBLING', 'DEP_SIBLING_YOUNG', 'DEP_SIBLING_OLD', 'DEP_ASOF']),
    wrap('JB', strip(read('property.mjs')) + '\n' + strip(read('jongbu.mjs')), ['jongbu', 'propertyTax', 'oneHomeRatio', 'JB_ASOF', 'JB_DEDUCT', 'JB_TWO', 'JB_THREE', 'AGE_CREDIT', 'HOLD_CREDIT', 'CREDIT_MAX']),
    wrap('GT', strip(read('gift.mjs')) + '\n' + strip(read('inherit.mjs')), ['inheritTax', 'filingDue', 'giftTax', 'freeLimit', 'GIFT_RELATIONS: RELATIONS', 'GIFT_BRACKETS', 'MARRIAGE_DEDUCTION']),   /* 2026-11-28 증여세 계산기, 2026-12-26 상속세 계산기·신고 기한 */
    wrap('OS', strip(read('overseas.mjs')), ['OS_DEDUCTION', 'OS_RATE', 'OS_LOCAL', 'overseasTax', 'overseasPlan']),   /* 2026-11-28 해외주식 양도세 */
    wrap('WS', 'const { yearEnd } = Y; const { insurance } = T;' + String.fromCharCode(10) + strip(read('wolse.mjs')), ['WOLSE_LIMIT', 'WOLSE_LIMIT_2027', 'WOLSE_GROSS_MAX', 'wolseRate', 'wolseCredit']),   /* 2026-11-28 월세 세액공제 */
    wrap('MD', strip(read('median.mjs')), ['MEDIAN', 'BENEFITS', 'COMMON_PCTS', 'medianOf', 'pctAmount', 'medianCheck']),   /* 2026-11-28 기준 중위소득 */
    wrap('UI', strip(read('unemploy.mjs')), ['dailyBenefit', 'benefitDays']),   /* 2026-12-26 실업급여 허브 계산기 */
    wrap('PC', strip(read('percent.mjs')), ['dec', 'pctOf', 'ratioOf', 'changeRate', 'discount', 'originalPrice', 'vatSplit', 'PERCENT_MODES', 'percentView']),   /* 2026-12-26 생활 계산기 네 장 */
    wrap('PY', strip(read('pyeong.mjs')), ['PYEONG', 'EX_RATE', 'toPyeong', 'toM2', 'aptSize', 'exclusive', 'sizeSvg']),
    wrap('PP', strip(read('prepay.mjs')), ['addMonths', 'prepayFee', 'prepayCompare', 'prepayTimeline']),
    wrap('SP', strip(read('split.mjs')), ['SPLIT_MAX', 'settle']),
    wrap('GP', `const { insurance, incomeTax } = T; const GOV = ${JSON.stringify(GOV, (k, v) => (v === Infinity ? 1e9 : v))};\n` + strip(read('govpay.mjs')), ['GOV', 'govPay', 'govYears', 'govSteps', 'govBase', 'govJobOf']),   /* 2026-12-26 공무원 봉급 */
    wrap('IF', `const CPI_INDEX = ${JSON.stringify(CPI_INDEX)}, CPI_NOW = ${JSON.stringify(CPI_NOW)}; const { num, manwon } = F;\n` + strip(read('inflation.mjs')), ['priceMove', 'priceText', 'cpiSvg', 'cpiYears']),   /* 2026-12-26 물가 */
    wrap('YS', `const INTEREST_TAX = ${INTEREST_TAX}, YOUTH = ${JSON.stringify(YOUTH)}, ARMY = ${JSON.stringify(ARMY)};\n` + strip(read('youth.mjs')) + '\n' + strip(read('army.mjs')) + '\n' + strip(read('installment.mjs')), ['YOUTH', 'ARMY', 'plainSavings', 'youthSavings', 'youthCheck', 'armyMonths', 'armyRates', 'armySavings', 'INST_MAX', 'installment', 'revolving']),   /* 2026-12-26 청년미래적금 · 장병내일준비적금 · 카드 할부 */
    wrap('VT', 'const { vatSplit } = PC;\n' + strip(read('vat.mjs')), ['VAT_MAX', 'VAT_TYPES', 'vatYear', 'vatDue', 'vatText']),   /* 2026-12-26 부가세 */
    wrap('PR', `const { insurance, incomeTax } = T; const MONTH_HOURS = ${MONTH_HOURS};\n` + strip(read('prorate.mjs')), ['prorate', 'prorateNet', 'prorateText', 'netText']),   /* 2026-12-26 중도 입사·퇴사 월급 */
    wrap('HW', `const WEEKS_PER_MONTH = ${WEEKS_PER_MONTH};\n` + strip(read('hourly.mjs')), ['partTime', 'partCuts']),   /* 2026-12-26 알바 월급 */
    wrap('RE', strip(read('realty.mjs')), ['brokerFee', 'acquisitionTax']),
    wrap('IC', strip(read('retire.mjs')) + '\n' + strip(read('income.mjs')), ['incSettle: settle']),
    wrap('LV', strip(read('ltv.mjs')), ['ltvLimit']),
    wrap('HV', 'const { ltvLimit } = LV, { rank: rankOf, incomeAt, STAT } = K, { ageRank, medianOf: ageMedian } = A, { propertyTax } = JB, { incSettle } = IC, { loanPlan, borrowLimit, annuityPayment, STRESS } = L, { brokerFee, acquisitionTax } = RE, { partTime, partCuts } = HW, { netPay } = T, { num, won, manwon, pct, rate: rateText, unitHint } = F;\n' + strip(read('hubview.mjs')), ['loanView', 'rankView', 'ageView', 'leaveView', 'jeonseView', 'propView', 'incView', 'acqView', 'otView', 'saveView', 'carView', 'goalView', 'ltvView', 'dsrView', 'bokbiView', 'minWageView', 'minWageCheck']),   /* 2026-12-26 대출·한도·복비·최저임금 허브 계산기 */
    wrap('WK', `const MONTH_HOURS = ${MONTH_HOURS}, WEEKS_PER_MONTH = ${WEEKS_PER_MONTH}, INTEREST_TAX = ${INTEREST_TAX}, CONVERSION_CAP = ${CONVERSION_CAP}, MIN_WAGE_HISTORY = ${JSON.stringify(MIN_WAGE_HISTORY)}; const { netPay, grossForNet } = T, { yearEnd, earnedIncomeTaxCredit } = Y, { partTime } = HW, { num, manwon } = F, { dailyBenefit, benefitDays } = UI, { pctAmount } = MD;\n` + strip(read('govloan.mjs')) + '\n' + strip(read('work.mjs')), ['workView', 'workTable', 'insuranceSplit', 'wageConvert', 'compound']),   /* 2026-12-27 4대보험·주휴·시급·복리 */
    `window.Donpyo = Object.assign({ YEAR, YE_YEAR: ${YE_YEAR}, RATES, NT: ${NT} }, F, T, L, K, A, G, Y, S, P, E, EI, NP, CG, CC, AN, FL, NH, JB, DEP, GT, OS, MD, WS, UI, PC, PY, PP, SP, GP, IF, YS, NI, VT, PR, HW, HV, WK);`,
  ];
  if (only) {
    const keep = parts.filter((x) => { const m = x.match(/^const (\w+)/); return m && only.includes(m[1]); });
    if (keep.length !== only.length) throw new Error('작은 엔진 묶음에 빠진 것이 있습니다');
    parts.splice(0, parts.length, ...keep, `window.Donpyo = Object.assign({ YEAR, YE_YEAR: ${YE_YEAR}, RATES, NT: ${NT} }, ${only.slice(1).join(', ')});`);
  }
  return `/* 돈표 계산 엔진 — 브라우저용, 빌드 때 engine/*.mjs 에서 생성 */\n(function(){\n${slim(parts.join('\n'))}\n})();\n`;
}
