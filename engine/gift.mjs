/* 증여세 — 상속세 및 증여세법 §53(증여재산공제)·§53의2(혼인·출산 공제, 2024.1.1~)·§56(세율)·§57(세대생략 할증)·§69(신고세액공제 3%)
 * 공제는 10년 합산 한도. 이전 증여(prior)가 있으면 합산해 세율을 매기고 이전분 세액을 뺀다(기납부세액 공제의 단순화). */

export const GIFT_BRACKETS = [
  [100000000, 0.10, 0],
  [500000000, 0.20, 10000000],
  [1000000000, 0.30, 60000000],
  [3000000000, 0.40, 160000000],
  [Infinity, 0.50, 460000000],
];

export const RELATIONS = {
  spouse: { label: '배우자', short: '배우자', deduction: 600000000, lineal: false },
  child: { label: '성년 자녀', short: '자녀', deduction: 50000000, lineal: true },
  minor: { label: '미성년 자녀', short: '미성년 자녀', deduction: 20000000, lineal: true },
  grandchild: { label: '손자녀 (세대생략)', short: '손자녀', deduction: 50000000, lineal: true, surcharge: 0.3 },
  parent: { label: '부모 (직계존속)', short: '부모', deduction: 50000000, lineal: false },
  relative: { label: '형제·친족', short: '친족', deduction: 10000000, lineal: false },
  other: { label: '타인', short: '타인', deduction: 0, lineal: false },
};

export const MARRIAGE_DEDUCTION = 100000000;   /* 혼인·출산 증여재산공제 — 직계존속→직계비속, 혼인신고 전후 2년·출생 후 2년, 통합 한도 1억 */
export const MIN_BASE = 500000;                /* 과세표준 50만원 미만은 과세하지 않음 */
export const REPORT_CREDIT = 0.03;

export function progressive(base) {
  if (base < MIN_BASE) return { rate: 0, calc: 0, deduct: 0 };
  for (const [limit, rate, deduct] of GIFT_BRACKETS) if (base <= limit) return { rate, calc: Math.floor(base * rate - deduct), deduct };
  return { rate: 0, calc: 0, deduct: 0 };
}

/* amount: 이번 증여액(원) · rel: RELATIONS 키 · opts: { marriage: 혼인·출산 공제, prior: 10년 안에 '같은 증여자(직계존속이면 그 배우자 포함)'에게 받은 증여 합계,
 *   usedOther: 같은 공제 묶음의 '다른' 증여자에게 받으며 이미 쓴 기본 공제 }
 * 2026-11-28 Fable 점검: 세율 합산은 같은 증여자(+직계존속의 배우자)만(상증법 제47조 제2항), 공제는 묶음 단위(제53조). 예전엔 묶음 전체를 합산해 세금이 과다했고,
 * 혼인 공제를 켜면 이전 증여분 세액(기납부세액)을 0으로 계산했다 — 이전분은 그때 쓴 기본 공제로만 세액을 다시 구한다 */
export function giftTax(amount, rel = 'child', opts = {}) {
  const R = RELATIONS[rel] || RELATIONS.other;
  const marriage = (opts.marriage && R.lineal) ? MARRIAGE_DEDUCTION : 0;
  const basic = Math.max(0, R.deduction - Math.max(0, opts.usedOther || 0));
  const limit = basic + marriage;
  const prior = Math.max(0, opts.prior || 0);
  const total = amount + prior;
  const deduction = Math.min(total, limit);
  const base = Math.max(0, total - deduction);
  const p = progressive(base);
  let calc = p.calc;
  if (prior > 0) {
    const priorBase = Math.max(0, prior - Math.min(prior, basic));
    calc = Math.max(0, calc - progressive(priorBase).calc);
  }
  const surcharge = R.surcharge ? Math.floor(calc * R.surcharge) : 0;
  const gross = calc + surcharge;
  const credit = Math.floor(gross * REPORT_CREDIT);
  const tax = gross - credit;
  return { amount, rel, label: R.label, deduction: Math.max(0, deduction - Math.min(prior, limit)), limit, basic, marriage, base, rate: p.rate, progressiveDeduct: p.deduct, calc, surcharge, credit, tax, net: amount - tax, effective: amount ? tax / amount : 0 };
}

/* 신고 기한 — 증여는 받은 날이 속한 달의 말일부터 3개월(제68조), 상속은 돌아가신 날이 속한 달의 말일부터 6개월(제67조).
 * 토·일·공휴일·노동절이면 다음 날(국세기본법 제5조). 말일 바로 뒤에 붙는 신정·삼일절(대체공휴일 포함)·노동절만 넘기고, 설·추석·임시공휴일은 화면 문구로 알린다 */
const DUE_WEEK = ['일', '월', '화', '수', '목', '금', '토'];
export function filingDue(ymd, months) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd || '');
  if (!m || +m[1] < 1990 || +m[1] > 2100) return null;
  const DAY = 86400000, md = (x) => new Date(x).toISOString().slice(5, 10), wd = (x) => new Date(x).getUTCDay();
  const end = Date.UTC(+m[1], +m[2] + months, 0);
  const off = (x) => wd(x) === 0 || wd(x) === 6 || ['01-01', '03-01', '05-01'].includes(md(x))
    || (wd(x) === 1 && (md(x) === '03-02' || md(x) === '03-03'));   /* 삼일절이 토·일이면 월요일이 대체공휴일 */
  let t = end; while (off(t)) t += DAY;
  const d = new Date(t);
  return { due: d.toISOString().slice(0, 10), end: new Date(end).toISOString().slice(0, 10), moved: t !== end, text: `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일(${DUE_WEEK[d.getUTCDay()]})` };
}

/* 세금 없이 줄 수 있는 최대 금액 (10년 기준) */
export function freeLimit(rel, marriage = false) {
  const R = RELATIONS[rel] || RELATIONS.other;
  return R.deduction + ((marriage && R.lineal) ? MARRIAGE_DEDUCTION : 0);
}
