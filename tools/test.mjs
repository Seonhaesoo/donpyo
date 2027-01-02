/* 엔진 검증 — node tools/test.mjs
 * 대출·퇴직소득세는 공식이 확정적이라 정확한 값을, 간이세액은 앵커값(허용 오차)과 단조성을 본다. */
import * as L from '../engine/loan.mjs';
import * as R from '../engine/retire.mjs';
import { netPay, insurance, incomeTax, grossForNet } from '../engine/tax.mjs';
import { YEAR, MONTH_HOURS, RATES } from '../data/rates.mjs';
import * as YE from '../engine/yearend.mjs';
import * as GT from '../engine/gift.mjs';
import * as OSX from '../engine/overseas.mjs';
import * as MDX from '../engine/median.mjs';
import * as RE from '../engine/realty.mjs';
import * as DP from '../engine/deposit.mjs';
import * as IH from '../engine/inherit.mjs';
import * as IC from '../engine/income.mjs';
import * as PT from '../engine/property.mjs';
import * as CT from '../engine/cartax.mjs';
import * as LV from '../engine/ltv.mjs';
import * as SB from '../engine/subscription.mjs';
import * as PL from '../engine/parental.mjs';
import * as EL from '../engine/electric.mjs';
import * as EI from '../engine/eitc.mjs';
import * as NP from '../engine/pension.mjs';
import * as CG from '../engine/capgain.mjs';
import * as CC from '../engine/carcost.mjs';
import * as AN from '../engine/annual.mjs';
import * as FR from '../engine/freelance.mjs';
import * as NH from '../engine/nhis.mjs';
import * as DP2 from '../engine/dependent.mjs';
import * as JB from '../engine/jongbu.mjs';
import * as LBX from '../engine/labor.mjs';
/* 기대값을 2026년 요율로 적어 두었다 — 해가 바뀌어도 그 해로 고정해 다시 돌린다 (2027-01-02) */
if (!process.env.DONPYO_YEAR) { const { spawnSync } = await import('node:child_process'); process.exit(spawnSync(process.execPath, process.argv.slice(1), { stdio: 'inherit', env: { ...process.env, DONPYO_YEAR: '2026' } }).status ?? 1); }

let pass = 0, fail = 0;
function ok(cond, name, detail = '') { if (cond) pass++; else { fail++; console.log('FAIL', name, detail); } }
const near = (a, b, tol) => Math.abs(a - b) <= tol;

/* 대출 */
ok(near(L.annuityPayment(200000000, 0.045, 360), 1013370, 5), '원리금균등 2억·30년·4.5%', L.annuityPayment(200000000, 0.045, 360));
ok(near(L.annuityPayment(100000000, 0.04, 120), 1012451, 5), '원리금균등 1억·10년·4%', L.annuityPayment(100000000, 0.04, 120));
{
  const s = L.summary(200000000, 0.045, 360);
  ok(s.rows.length === 360 && s.rows[359].balance === 0, '상환표 360회·잔액 0');
  ok(near(s.totalInterest, 164813200, 20000), '총 이자 2억·30년·4.5% ≈ 1.648억', s.totalInterest);
  const e = L.summary(200000000, 0.045, 360, 'equal');
  ok(near(e.totalInterest, 135375000, 20000), '원금균등 총 이자 ≈ 1.354억', e.totalInterest);
  ok(near(e.first, 1305556, 5), '원금균등 첫 달', e.first);
  const b = L.summary(200000000, 0.045, 360, 'bullet');
  ok(b.rows[0].payment === 750000 && b.rows[359].principal === 200000000, '만기일시');
  ok(near(L.loanForPayment(1013370, 0.045, 360), 200000000, 3000), '상환액→원금 역산', L.loanForPayment(1013370, 0.045, 360));
  const rf = L.refinance(200000000, 0.045, 0.035, 360);
  ok(rf.saving > 110000 && rf.saving < 120000, '갈아타기 절약액', rf.saving);
}
ok(L.annuityPayment(12000000, 0, 12) === 1000000, '무이자');

/* 퇴직소득세 */
{
  const t = R.severanceTax(30000000, 5);           /* 퇴직금 3천만·5년 */
  ok(t.serviceDeduction === 5000000, '근속연수공제 5년');
  ok(t.converted === 60000000, '환산급여', t.converted);
  ok(t.incomeTax > 0 && t.incomeTax < 1000000, '퇴직소득세 범위', t.incomeTax);
  const s = R.severance(3500000, 5);
  ok(near(s.amount, 17260274, 1000), '퇴직금 350만·5년 = 1일 평균임금 × 30 × 5 (≈ 월급 × 0.986 × 5)', s.amount);
  {
    const t1 = R.severanceTax(10000000, 1);      /* 1,000만·1년: 환산급여 1.08억 → 공제 6,530만 → 과세표준 4,270만 → 세액 428,750 */
    ok(near(t1.incomeTax, 428750, 10), '퇴직소득세 1,000만·1년', t1.incomeTax);
    ok(R.severanceTax(1000000, 1).incomeTax === 0, '근속연수공제 이하면 0');
  }
}

/* 날짜로 계산하는 퇴직금 */
{
  const f = (hire, last, o = {}) => R.severanceByDate({ hire, last, monthly: 3500000, ...o });
  const a = f('2022-01-01', '2026-12-31');
  ok(a.days === 1826 && a.span === 92 && a.fullYears === 5 && a.taxYears === 5, '퇴직금 날짜 — 딱 5년(윤년 포함)은 근속 5년', JSON.stringify(a));
  ok(a.amount === Math.round(3500000 * 3 / 92 * 30 * 1826 / 365), '퇴직금 날짜 — 평균임금 × 30 × 일수/365', a.amount);
  ok(f('2022-01-01', '2027-01-01').taxYears === 6, '하루 넘으면 근속 6년으로 올림');
  ok(!f('2026-01-01', '2026-12-30').eligible && f('2026-01-01', '2026-12-31').eligible, '1년에서 하루 모자라면 없음');
  ok(f('2024-02-29', '2025-02-27').eligible && f('2020-01-01', '2026-05-30').span === 92 && f('2020-01-01', '2026-05-29').span === 91, '2월 29일 입사 · 말일 3개월 전', f('2020-01-01', '2026-05-29').span);
  ok(f('2022-01-01', '2026-12-31', { bonus: 12000000 }).extra === 3000000, '상여 3/12');
  ok(f('2026-02-30', '2026-12-31') === null && f('', '2026-12-31') === null && f('2027-01-01', '2026-12-31') === null, '틀린 날짜·거꾸로');
  const n27 = netPay({ monthly: 3000000, year: 2027 });
  ok(n27.care === Math.floor(n27.health * 0.1390 / 10) * 10, '2027 장기요양 13.90%', n27.care);
}

/* 4대보험 */
{
  const i = insurance(3500000, YEAR);
  ok(i.pension === 166250, '국민연금 4.75%', i.pension);
  ok(near(i.health, 125820, 20), '건강보험 3.595%', i.health);
  ok(near(i.care, Math.floor(i.health * 0.1314 / 10) * 10, 10), '장기요양 13.14%', i.care);
  ok(i.employment === 31500, '고용보험 0.9%');
  ok(insurance(10000000, YEAR).pension === Math.floor(6590000 * 0.0475 / 10) * 10, '국민연금 상한 (2026.7~ 659만)');
}

/* 간이세액 — 국세청 표 원본 값과 일치해야 하고, 표 밖 구간은 별표 2 계산식 */
{
  let prev = -1, mono = true;
  for (let m = 500000; m <= 30000000; m += 50000) { const t = incomeTax(m, 1).tax; if (t < prev) mono = false; prev = t; }
  ok(mono, '소득세 단조 증가');
  ok(incomeTax(760000, 1).tax === 0, '월 76만원 소득세 0');
  ok(incomeTax(3500000, 1).tax === 127220, '표 원본: 월 350만 1인 127,220', incomeTax(3500000, 1).tax);
  ok(incomeTax(3500000, 2).tax === 102220, '표 원본: 월 350만 2인 102,220', incomeTax(3500000, 2).tax);
  ok(incomeTax(3510000, 1).tax === 127220, '구간 내 동일 (3,500~3,520천원)');
  ok(incomeTax(9990000, 1).tax === 1503990, '표 마지막 구간', incomeTax(9990000, 1).tax);
  ok(incomeTax(10000000, 1).tax === 1507400, '정확히 1,000만원', incomeTax(10000000, 1).tax);
  ok(incomeTax(10100000, 1).tax === 1566700, '1,000만 초과 계산식', incomeTax(10100000, 1).tax);
  ok(incomeTax(3000000, 3).tax < incomeTax(3000000, 1).tax, '부양가족 많으면 세금 감소');
  ok(incomeTax(3500000, 1, 1).tax === 127220 - 20830, '자녀 1명 공제 20,830 (별표 2 제3호, 2026.3.1~)', incomeTax(3500000, 1, 1).tax);
  ok(incomeTax(3500000, 1, 2).tax === 127220 - 45830, '자녀 2명 공제 45,830');
  ok(incomeTax(3500000, 1, 3).tax === 127220 - 45830 - 33330, '자녀 3명 공제 45,830 + 33,330');
  ok(incomeTax(800000, 1, 1).tax === 0, '공제가 세액보다 크면 0원');
  ok(incomeTax(3500000, 1).local === 12720, '지방소득세 10% 절사');
}

/* 실수령·역산 */
{
  const n = netPay({ annual: 42000000, dependents: 1 });
  ok(n.gross === 3500000 && n.net > 2900000 && n.net < 3150000, '연봉 4,200 실수령 범위', n.net);
  const g = grossForNet(3000000, { dependents: 1 });
  ok(near(netPay({ monthly: g }).net, 3000000, 12000), '역산 300만', g);
  ok(netPay({ monthly: 3500000, nontax: 200000 }).net > n.net, '비과세 식대면 실수령 증가');
}

/* 실업급여 */
{
  const { dailyBenefit, benefitDays } = await import('../engine/unemploy.mjs');
  const a = dailyBenefit(3500000);
  ok(a.upper === 68100 && a.lower === 66048, '2026 상·하한액', `${a.upper}/${a.lower}`);
  ok(a.daily === 68100 && a.capped === 'upper', '월 350만 → 상한액', a.daily);
  ok(dailyBenefit(2000000).daily === 66048, '월 200만 → 하한액');
  ok(benefitDays(0.5) === 120 && benefitDays(3) === 180 && benefitDays(10) === 240 && benefitDays(10, true) === 270, '소정급여일수');
  const u = (p) => dailyBenefit(p, 2027); ok(u(2000000).daily === 68480 && u(3500000).daily === Math.floor(3500000 * 3 / 91.25 * 0.6) && u(6000000).daily === 70568 && Math.abs(70568 / 68480 - 1.03) < 0.001, '2027 실업급여 — 68,480~70,568원, 상한은 하한의 103%', [u(2000000).daily, u(3500000).daily, u(6000000).daily].join());
}

/* 연봉 순위 */
{
  const { rank, incomeAt, STAT } = await import('../engine/rank.mjs');
  ok(near(rank(STAT.median).top, 0.5, 0.002), '중위 = 상위 50%', rank(STAT.median).top);
  ok(near(rank(100000000).top, STAT.over100m, 0.004), '1억 초과 ≈ 6.7%', rank(100000000).top);
  ok(near(incomeAt(0.5), STAT.median, 20000), '상위 50% 경계 = 중위', incomeAt(0.5));
  ok(rank(30000000).top > rank(60000000).top, '단조');
}

/* 노동·프리랜서·최저임금 */
{
  const LB = await import('../engine/labor.mjs');
  const { MIN_WAGE_HISTORY, MONTH_HOURS } = await import('../data/rates.mjs');
  const f = LB.freelance(3000000);
  ok(f.tax === 90000 && f.local === 9000 && f.net === 2901000, '프리랜서 3.3%', f.net);
  ok(LB.ordinaryHourly(3500000) === 16746, '통상시급 350만 → 16,746', LB.ordinaryHourly(3500000));
  ok(LB.overtime(3500000).ext === Math.round(3500000 / 209 * 1.5), '연장 1.5배');
  ok(LB.leaveDays(0.5) === 6 && LB.leaveDays(1) === 15 && LB.leaveDays(3) === 16 && LB.leaveDays(21) === 25 && LB.leaveDays(30) === 25, '연차 발생 일수');
  ok(LB.leavePay(3500000, 5) === Math.round(3500000 / 209) * 8 * 5 && LB.leaveDaily(3000000) === 114832, '연차수당 5일 — 시간급을 원 단위로 반올림한 뒤 8시간 (연차 페이지와 동일)');
  ok(MIN_WAGE_HISTORY[YEAR] * MONTH_HOURS === 2156880, '2026 최저임금 월급 2,156,880', MIN_WAGE_HISTORY[YEAR] * MONTH_HOURS);
  const s = LB.freelanceSettlement(36000000, 0.6, 1188000);   /* 월 300만 × 12, 경비율 60% */
  ok(s.base === 36000000 * 0.4 - 1500000 && s.due < 0, '종소세 정산 예시(환급)', s.due);
  ok(near(L.annuityPayment(30000000, 0.05, 60), 566137, 5), '자동차 할부 3천만·60개월·5%', L.annuityPayment(30000000, 0.05, 60));
}

/* 나이대 비교 */
{
  const AG = await import('../engine/age.mjs');
  const { AGE_INCOME } = await import('../data/age-income.mjs');
  for (const k of Object.keys(AGE_INCOME.dist)) { const s = AGE_INCOME.dist[k].reduce((a, b) => a + b, 0); ok(near(s, 100, 0.3), `분포 합계 100 (${k})`, s); }
  ok(near(AG.medianOf('all'), AGE_INCOME.overall.median, 250000), '구간 보간 중위 ≈ 공식 중위 288만', AG.medianOf('all'));
  ok(AG.ageRank(4690000, '40s').top < 0.5 && AG.ageRank(2710000, '20s').top < 0.6, '평균 월소득은 중위보다 위');
  ok(AG.ageRank(10000000, 'all').topPct === 4.3, '1,000만원 = 상위 4.3%', AG.ageRank(10000000, 'all').topPct);
  ok(AG.ageRank(0, 'all').top === 1, '0원 = 상위 100%');
}

/* 목돈 모으기 */
{
  const GO = await import('../engine/goal.mjs');
  ok(GO.monthsToGoal(100000000, 1000000, 0) === 100, '1억 ÷ 월 100만 = 100개월');
  const n = GO.monthsToGoal(100000000, 1000000, 0.03);
  ok(n > 85 && n < 92, '연 3%면 7년 남짓', n);
  ok(GO.monthsToGoal(100000000, 1000000, 0.03, 0.02) > n, '물가 반영하면 더 오래');
  ok(GO.fmtMonths(88) === '7년 4개월' && GO.fmtMonths(24) === '2년' && GO.fmtMonths(5) === '5개월', '기간 표기');
  ok(GO.balanceAfter(1000000, 12, 0) === 12000000, '이자 없는 잔액');
}

/* 연말정산 */
ok(YE.earnedIncomeDeduction(40000000) === 11250000, '근로소득공제 4,000만', YE.earnedIncomeDeduction(40000000));
ok(YE.earnedIncomeDeduction(200000000) === 16750000, '근로소득공제 2억 (한도 전)', YE.earnedIncomeDeduction(200000000));
ok(YE.earnedIncomeDeduction(500000000) === 20000000, '근로소득공제 한도 2,000만', YE.earnedIncomeDeduction(500000000));
ok(YE.cardDeduction(40000000, 20000000, 5000000) === 3000000, '카드공제 한도 300만', YE.cardDeduction(40000000, 20000000, 5000000));
ok(YE.cardDeduction(40000000, 5000000, 0) === 0, '카드공제 문턱 미달');
ok(YE.cardDeduction(40000000, 12000000, 2000000) === 900000, '카드공제 신용 200만×15% + 체크 200만×30%', YE.cardDeduction(40000000, 12000000, 2000000));
ok(YE.cardDeduction(40000000, 8000000, 4000000) === 600000, '카드공제 문턱을 체크카드로 넘김 (200만×30%)', YE.cardDeduction(40000000, 8000000, 4000000));
ok(YE.cardDeduction(130000000, 60000000, 20000000) === 2500000 && YE.cardDeduction(90000000, 60000000, 20000000) === 2500000, '카드공제 한도 — 총급여 7천만원 초과는 1억 2천만원을 넘어도 250만 (2023년~)', YE.cardDeduction(130000000, 60000000, 20000000));
ok(YE.childCredit(1) === 250000 && YE.childCredit(2) === 550000 && YE.childCredit(3) === 950000, '자녀세액공제 25·55·95만');
ok(YE.earnedIncomeTaxCredit(2377500, 40000000) === 684000, '근로소득세액공제 한도 68.4만', YE.earnedIncomeTaxCredit(2377500, 40000000));
ok(YE.earnedIncomeTaxCredit(1000000, 30000000) === 550000, '근로소득세액공제 55%');
{
  const r = YE.yearEnd({ gross: 40000000, dependents: 1, creditCard: 20000000, checkCard: 5000000, prepaid: 0 });
  ok(r.income === 28750000 && r.card === 3000000 && r.base === 24250000, '연말정산 과세표준', JSON.stringify([r.income, r.card, r.base]));
  ok(r.calc === 2377500, '산출세액 2,377,500', r.calc);
  ok(r.usedStandard === true && r.determined === 1563500 && r.local === 156350, '표준세액공제 적용 결정세액', JSON.stringify([r.usedStandard, r.determined, r.local]));
  const q = YE.yearEnd({ gross: 50000000, dependents: 1, renter: true, rent: 12000000, pensionAccount: 9000000, medical: 3000000, prepaid: 2000000 });
  ok(q.rent === 1700000 && q.pa === 1350000 && q.med === 225000 && q.usedStandard === false, '월세 17%·연금계좌 15%·의료비 3% 초과 15%', JSON.stringify([q.rent, q.pa, q.med]));
  ok(q.refund === q.prepaidTotal - q.total, '환급 = 기납부 − 결정세액');
  const z = YE.yearEnd({ gross: 90000000, dependents: 1, renter: true, rent: 12000000, pensionAccount: 9000000 });
  ok(z.rent === 0 && z.pa === 1080000, '총급여 8천만 초과 월세 공제 없음 · 연금 12%', JSON.stringify([z.rent, z.pa]));
  /* 2026년 사용분부터 — 조특법 제126조의2제10항 자녀 수별 카드 한도, 제87조 주택청약, 소득세법 제59조의4제4항 기부금 */
  ok(YE.cardCap(40000000, 0) === 3000000 && YE.cardCap(40000000, 1) === 3500000 && YE.cardCap(40000000, 3) === 4000000 && YE.cardCap(90000000, 1) === 2750000 && YE.cardCap(90000000, 2) === 3000000, '카드 한도 자녀 1명 350/275만, 2명 이상 400/300만');
  ok(YE.cardDeduction(40000000, 10000000, 12500000, 2) === 3750000 && YE.cardDeduction(40000000, 10000000, 12500000) === 3000000, '자녀 2명 카드공제 375만(한도 400만 안)', YE.cardDeduction(40000000, 10000000, 12500000, 2));
  ok(YE.housingSavingDeduction(50000000, 3600000, true) === 1200000 && YE.housingSavingDeduction(50000000, 3000000, false) === 0 && YE.housingSavingDeduction(75000000, 3000000, true) === 0, '주택청약 300만 한도 40% · 무주택 세대주 · 총급여 7천만 이하');
  ok(YE.donationCredit(1000000) === 150000 && YE.donationCredit(12000000) === 2100000, '기부금 15% · 1천만 초과 30%', YE.donationCredit(12000000));
  const h = YE.yearEnd({ gross: 47600000, dependents: 1, homeless: true, housingSaving: 3000000 }), h0 = YE.yearEnd({ gross: 47600000, dependents: 1 });
  ok(h.housing === 1200000 && h0.base - h.base === 1200000 && h.usedStandard === true, '주택청약은 과세표준에서 빼고 표준세액공제와 함께', JSON.stringify([h.housing, h0.base - h.base, h.usedStandard]));
  const k = YE.yearEnd({ gross: 40000000, dependents: 3, children: 1, creditCard: 10000000, checkCard: 15000000 });
  ok(k.card === 3500000, '8~20세 자녀는 cardKids 없이도 카드 한도에 반영', k.card);
}

/* 증여세 */
ok(GT.giftTax(100000000, 'child').tax === 4850000, '자녀 1억 증여세 485만', GT.giftTax(100000000, 'child').tax);
ok(GT.giftTax(500000000, 'child').tax === 77600000, '자녀 5억 7,760만', GT.giftTax(500000000, 'child').tax);
ok(GT.giftTax(1000000000, 'spouse').tax === 67900000, '배우자 10억 6,790만', GT.giftTax(1000000000, 'spouse').tax);
ok(GT.giftTax(600000000, 'spouse').tax === 0, '배우자 6억 면세');
ok(GT.giftTax(100000000, 'grandchild', { usedOther: 50000000 }).tax === 12610000, '할아버지 1억(아버지에게 받으며 공제 5천 씀) — 다른 증여자는 합산하지 않고 공제만 공유', GT.giftTax(100000000, 'grandchild', { usedOther: 50000000 }).tax);
ok(GT.giftTax(100000000, 'child', { prior: 100000000, marriage: true }).tax === 0, '이전 1억(485만 냄) + 이번 1억 + 혼인 공제 → 0원 (이전분 세액은 기본 공제로)', GT.giftTax(100000000, 'child', { prior: 100000000, marriage: true }).tax);
ok(GT.giftTax(300000000, 'child', { prior: 50000000 }).tax === 48500000, '자녀 이전 5천 + 3억', GT.giftTax(300000000, 'child', { prior: 50000000 }).tax);
ok(GT.giftTax(100000000, 'minor').tax === 7760000, '미성년 1억 776만', GT.giftTax(100000000, 'minor').tax);
ok(GT.giftTax(100000000, 'grandchild').tax === 6305000, '손자녀 1억 세대생략 할증 630.5만', GT.giftTax(100000000, 'grandchild').tax);
ok(GT.giftTax(150000000, 'child', { marriage: true }).tax === 0, '혼인·출산 공제 1.5억 면세');
ok(GT.giftTax(100000000, 'child', { prior: 100000000 }).tax === 14550000, '10년 내 1억 합산 후 1억 추가', GT.giftTax(100000000, 'child', { prior: 100000000 }).tax);
ok(GT.giftTax(100000000, 'other').tax === 9700000, '타인 1억 970만');
ok(GT.giftTax(5000000000, 'child').tax === 1954550000, '50억 50% 구간', GT.giftTax(5000000000, 'child').tax);
ok(GT.giftTax(50400000, 'child').tax === 0, '과세표준 50만 미만 면제');
ok(GT.freeLimit('child', true) === 150000000 && GT.freeLimit('spouse', true) === 600000000, '무세 한도');

/* 복비·취득세 */
ok(RE.brokerage(30000000).fee === 180000 && RE.brokerage(45000000).fee === 250000, '매매 5천만 미만 0.6% · 한도 25만');
ok(RE.brokerage(500000000).fee === 2000000 && RE.brokerage(950000000).fee === 4750000 && RE.brokerage(2000000000).fee === 14000000, '매매 0.4 · 0.5 · 0.7%');
ok(RE.brokerage(200000000, 'rent').fee === 600000 && RE.brokerage(80000000, 'rent').fee === 300000, '임대차 0.3% · 한도 30만');
ok(RE.brokerage(500000000).total === 2200000, '부가세 10% 포함');
ok(RE.rentBase(10000000, 500000) === 60000000 && RE.rentBase(20000000, 200000) === 34000000, '월세 환산 ×100 / 5천만 미만 ×70');
ok(RE.acquisitionTax(500000000).total === 5500000, '5억 1주택 취득세+교육세 550만', RE.acquisitionTax(500000000).total);
ok(RE.acquisitionTax(700000000).tax === 11666900 && RE.acquisitionTax(700000000).rate === 0.016667, '7억 사잇값 1.6667%', RE.acquisitionTax(700000000).tax);
ok(RE.acquisitionTax(750000000).rate === 0.02 && RE.acquisitionTax(900000000).rate === 0.03, '7.5억 2% · 9억 3%');
ok(RE.acquisitionTax(1000000000, { large: true }).total === 35000000, '10억 85㎡ 초과 3.5%', RE.acquisitionTax(1000000000, { large: true }).total);
ok(RE.acquisitionTax(500000000, { firstHome: true }).total === 3500000, '생애최초 200만 감면');
ok(RE.acquisitionTax(500000000, { firstHome: 'plus' }).total === 2500000 && RE.acquisitionTax(300000000, { firstHome: 'plus' }).total === 300000 && RE.acquisitionTax(1300000000, { firstHome: 'plus' }).cut === 0, '생애최초 40세 미만 300만 감면(2027)');
ok(RE.acquisitionTax(800000000, { homes: 2, regulated: true, large: true }).total === 72000000, '조정대상지역 2주택 9.0%');
ok(RE.acquisitionTax(800000000, { homes: 3, regulated: true }).total === 99200000, '3주택 12.4%');
ok(RE.acquisitionTax(800000000, { homes: 2 }).rate === RE.homeRate(800000000), '비조정 2주택은 표준세율');

/* 예금 */
{
  const d = DP.deposit(100000000, 12, 0.03);
  ok(d.interest === 3000000 && d.tax === 462000 && d.net === 2538000 && d.monthlyNet === 211500, '1억 1년 3% 세후 253.8만 · 월 21.15만', JSON.stringify(d));
  ok(DP.deposit(10000000, 6, 0.04).interest === 200000, '1천만 6개월 4% 세전 20만');
  ok(DP.deposit(100000000, 12, 0.03, { compound: true }).interest === 3041596, '월복리 1억 1년 3%', DP.deposit(100000000, 12, 0.03, { compound: true }).interest);
  ok(DP.deposit(DP.principalForNet(1000000, 12, 0.03), 12, 0.03).net >= 1000000, '세후 100만 받는 원금 역산');
}

/* 상속세 */
ok(IH.inheritTax(1000000000, { spouse: false, children: 1 }).tax === 87300000, '10억 자녀 1명 — 일괄공제 5억, 8,730만', IH.inheritTax(1000000000, { spouse: false, children: 1 }).tax);
ok(IH.inheritTax(1000000000, { spouse: true, children: 1 }).tax === 0, '10억 배우자+자녀 1 — 배우자공제 6억 + 일괄 5억 = 면세');
{
  const r = IH.inheritTax(2000000000, { spouse: true, children: 2 });
  ok(r.spouseDed === Math.floor(2000000000 * 1.5 / 3.5) && r.base === 2000000000 - 500000000 - r.spouseDed, '20억 배우자+자녀 2 — 배우자 법정지분 3/7', JSON.stringify([r.spouseDed, r.base]));
  ok(r.calc === Math.floor(r.base * 0.3 - 60000000) && r.tax === r.calc - Math.floor(r.calc * 0.03), '과표 6.4억 → 30% 구간 · 신고공제 3%', r.tax);
  const s = IH.inheritTax(5000000000, { spouse: true, children: 1 });
  ok(s.spouseDed === 3000000000, '배우자공제 상한 30억');
  const f = IH.inheritTax(1000000000, { spouse: false, children: 1, financial: 300000000 });
  ok(f.fin === 60000000 && f.tax < 87300000, '금융재산공제 20%');
  ok(IH.inheritTax(1000000000, { spouse: false, children: 7 }).lump === 550000000, '자녀 7명이면 기초+인적 5.5억 > 일괄 5억');
  ok(IH.freeEstate('child1') === 500000000 && IH.freeEstate('spouse1') === 1250000000 && IH.freeEstate('spouse2') === 1000000000, '면세 한도 5억 / 12.5억(법정지분) / 10억', JSON.stringify([IH.freeEstate('child1'), IH.freeEstate('spouse1'), IH.freeEstate('spouse2')]));
  ok(IH.inheritTax(1250000000, { spouse: true, children: 1 }).tax === 0 && IH.inheritTax(1260000000, { spouse: true, children: 1 }).tax > 0, '12.5억 경계');
}

/* 종합소득세 */
{
  const t = IC.incomeTax(31500000);
  ok(t.base === 30000000 && t.calc === 3240000 && t.tax === 3170000 && t.local === 317000, '소득 3,150만 → 과표 3,000만 → 324만 − 표준 7만', JSON.stringify(t));
  ok(IC.incomeTax(1000000).tax === 0, '기본공제 이하 0');
  const s = IC.settle(60000000, 0.6);
  ok(s.income === 24000000 && s.prepaid === 1980000 && s.refund === s.prepaid - s.total, '수입 6,000만·경비 60% 정산', JSON.stringify(s));
}

/* 재산세 */
{
  const p = PT.propertyTax(500000000);
  ok(p.base === 220000000 && p.tax === 260000 && p.urban === 308000 && p.educ === 52000 && p.total === 620000, '공시 5억 1주택 — 44% · 특례세율 · 62만', JSON.stringify(p));
  const q = PT.propertyTax(500000000, { oneHome: false });
  ok(q.base === 300000000 && q.tax === 570000 && q.total === 1104000, '공시 5억 다주택 — 60% · 표준세율 · 110.4만', JSON.stringify(q));
  ok(PT.propertyTax(1000000000).special === false && PT.propertyTax(900000000).special === true, '특례세율은 9억 이하');
  ok(p.july + p.september === p.total && PT.propertyTax(100000000).september === 0, '7·9월 분납 / 20만 이하 7월 일괄');
}

/* 자동차세 */
ok(CT.carTax(1598).total === 290836 && CT.carTax(1598).tax === 223720, '1,598cc 신차 29만 836원', CT.carTax(1598).total);
ok(CT.carTax(1999).total === 519740, '1,999cc 51만 9,740원', CT.carTax(1999).total);
ok(CT.carTax(998).tax === 79840 && CT.carTax(1000).unit === 80 && CT.carTax(1001).unit === 140, 'cc 구간 경계');
ok(CT.carTax(1598, { age: 5 }).discount === 0.15 && CT.carTax(1598, { age: 12 }).discount === 0.5 && CT.carTax(1598, { age: 20 }).discount === 0.5, '차령 경감 5년차 15% · 12년차 이상 50%');
ok(CT.carTax(0, { ev: true }).total === 130000, '전기차 13만');
ok(CT.carTax(1598, { year: 2026 }).prepay === Math.floor(290836 * 0.05 * 334 / 365), '2026년 1월 연납 5% × 334/365 (지방세법 제128조제3항)');

/* LTV */
ok(LV.ltvLimit(1000000000, 'regulated').limit === 400000000, '10억 규제지역 40%');
ok(LV.ltvLimit(2000000000, 'regulated').limit === 400000000 && LV.ltvLimit(2000000000, 'regulated').capped, '20억 규제지역 — 4억 한도');
ok(LV.ltvLimit(3000000000, 'regulated').limit === 200000000, '30억 규제지역 — 2억 한도');
ok(LV.ltvLimit(1000000000, 'metro').limit === 600000000, '10억 수도권 비규제 — 70%지만 6억 한도');
ok(LV.ltvLimit(2000000000, 'metro').limit === 400000000 && LV.ltvLimit(3000000000, 'metro').limit === 200000000 && LV.ltvLimit(3000000000, 'other').limit === 2100000000 && LV.ltvLimit(700000000, 'metro').limit === 490000000, '수도권 비규제도 15억 초과 4억·25억 초과 2억 (2025.10.16), 1원 모자라지 않게');
ok(LV.ltvLimit(500000000, 'other', { firstHome: true }).limit === 400000000, '5억 지방 생애최초 80%');
ok(LV.ltvLimit(500000000, 'metro', { firstHome: true }).limit === 350000000, '5억 수도권 비규제 생애최초 70% (2025-06-28부터)');
ok(LV.ltvLimit(1000000000, 'regulated', { firstHome: true }).limit === 600000000, '10억 규제지역 생애최초 70% → 6억 한도');

/* 청약 가점 — 주택공급에 관한 규칙 별표 1 */
ok([0, 0.5, 1, 1.9, 2, 14, 14.9, 15, 20].map((y) => SB.homelessScore(y)).join() === '2,2,4,4,6,30,30,32,32', '무주택기간 1년 미만 2점 · 1년마다 2점 · 15년 이상 32점', [0, 0.5, 1, 1.9, 2, 14, 14.9, 15, 20].map((y) => SB.homelessScore(y)).join());
ok(SB.homelessScore(10, { owner: true }) === 0 && SB.homelessScore(10, { under30Single: true }) === 0, '유주택자 · 만 30세 미만 미혼은 0점');
ok([0, 1, 2, 3, 6, 9].map(SB.familyScore).join() === '5,10,15,20,35,35', '부양가족 0명 5점 · 1명당 5점 · 6명 이상 35점');
ok([0, 5, 6, 11, 12, 23, 24, 168, 179, 180, 300].map(SB.accountScore).join() === '1,1,2,2,3,3,4,16,16,17,17', '통장 6개월 미만 1 · 1년 미만 2 · 1년마다 1 · 15년 이상 17', [0, 5, 6, 11, 12, 23, 24, 168, 179, 180, 300].map(SB.accountScore).join());
{
  const s = SB.subscriptionScore({ homelessYears: 10, family: 2, accountMonths: 180 });
  ok(s.homeless === 22 && s.family === 15 && s.account === 17 && s.total === 54, '무주택 10년 · 부양가족 2명 · 통장 15년 = 54점', JSON.stringify(s));
  ok(SB.subscriptionScore({ homelessYears: 15, family: 6, accountMonths: 180 }).total === 84, '만점 84');
  ok(SB.subscriptionScore({ accountMonths: 60, spouseMonths: 48 }).account === 10 && SB.subscriptionScore({ accountMonths: 180, spouseMonths: 48 }).account === 17 && SB.subscriptionScore({ accountMonths: 60, spouseMonths: 6 }).account === 8 && SB.subscriptionScore({ accountMonths: 60 }).account === 7, '배우자 통장 — 본인 5년 7점 + 배우자 4년 3점 = 10점, 합쳐 17점까지');
  ok([0, 1, 2, 3].map(SB.maxForFamily).join() === '54,59,64,69', '1인 54 · 2인 59 · 3인 64 · 4인 69');
  ok(SB.HOMELESS_TABLE.length === 17 && SB.FAMILY_TABLE.length === 7 && SB.ACCOUNT_TABLE.length === 17 && SB.ACCOUNT_TABLE[16].score === 17, '점수표 크기');
  ok(SB.subGrade(69).key === 'high' && SB.subGrade(72).key === 'top' && SB.subGrade(40).key === 'low', '등급 구간');
}

/* 육아휴직 급여 — 2025 고용보험법 시행령 */
{
  const r = PL.parentalLeave({ wage: 3000000, months: 12 });
  ok(r.rows.map((x) => x.pay / 10000).join() === '250,250,250,200,200,200,160,160,160,160,160,160' && r.total === 23100000, '통상임금 300만 12개월 = 2,310만', r.total);
  ok(PL.parentalLeave({ wage: 1500000, months: 12 }).total === 16200000, '150만 — 150×6 + 120×6 = 1,620만', PL.parentalLeave({ wage: 1500000, months: 12 }).total);
  ok(PL.parentalLeave({ wage: 3000000, months: 18 }).total === 23100000 + 1600000 * 6, '18개월 — 13개월째부터 160만');
  const b = PL.parentalLeave({ wage: 5000000, months: 6, mode: 'both' });
  ok(b.rows.map((x) => x.pay / 10000).join() === '250,250,300,350,400,450' && b.total === 20000000, '6+6 상한 250·250·300·350·400·450 = 2,000만', b.rows.map((x) => x.pay).join());
  ok(PL.parentalLeave({ wage: 5000000, months: 7, mode: 'both' }).rows[6].pay === 1600000, '6+6 7개월째는 일반 80% 상한 160만');
  ok(PL.bothTotal(3000000).total === 34000000 && PL.bothTotal(3000000, 5000000).total === 17000000 + 20000000, '6+6 두 사람 합계 300만 → 3,400만 · 300만+500만 → 3,700만', PL.bothTotal(3000000).total);
  const s = PL.parentalLeave({ wage: 4000000, months: 12, mode: 'single' });
  ok(s.rows[0].pay === 3000000 && s.rows[3].pay === 2000000 && s.rows[6].pay === 1600000, '한부모 1~3개월 상한 300만', s.rows.map((x) => x.pay).join());
  ok(PL.parentalLeave({ wage: 800000, months: 7 }).rows[6].pay === 700000 && PL.parentalLeave({ wage: 800000, months: 7 }).rows[6].floored, '하한 70만');
  ok(PL.ageMonths('2025-03-15', '2026-09-08') === 17 && PL.ageMonths('2025-09-10', '2026-09-08') === 11 && PL.ageMonths('2026-09-08', '2026-09-08') === 0, '만 개월 계산');
  const bb = PL.babyBenefits('2025-03-15', 1, '2026-09-08');
  ok(bb.parent === 500000 && bb.child === 100000 && bb.monthly === 600000, '생후 17개월 — 부모급여 50만 + 아동수당 10만', JSON.stringify(bb));
  ok(bb.total24 === 2000000 + 18000000 + 2400000 && PL.babyBenefits('2025-03-15', 2, '2026-09-08').total24 === 3000000 + 18000000 + 2400000, '만 2세까지 총액 첫째 2,240만 · 둘째 2,340만');
  ok(bb.remaining24 === 7 * 600000 && PL.babyBenefits('2024-01-01', 1, '2026-09-08').monthly === 100000, '남은 7개월 × 60만 · 2세 넘으면 아동수당만');
  ok(bb.childTotal === 10800000 && PL.babyBenefits('2017-12-01', 1, '2026-09-08').child === 100000 && PL.babyBenefits('2017-08-01', 1, '2026-09-08').child === 0, '아동수당 2026년 만 9세 미만 — 108개월 × 10만 = 1,080만 · 8세 9개월은 받고 9세 1개월은 끝', bb.childTotal);
  const tl = PL.benefitTimeline('2025-03-15');
  ok(tl.length === 4 && tl[0].start === '2025-03' && tl[0].end === '2026-02' && tl[0].monthly === 1100000 && tl[1].monthly === 600000 && tl[3].end === '2034-02', '지원금 타임라인 (아동수당 2026년 만 9세 전까지)', JSON.stringify(tl.map((p) => [p.start, p.end, p.monthly])));
}

/* 전기요금 — 한전 주택용 저압 (2025) */
{
  const b = EL.electricBill(300);
  ok(b.base === 1600 && b.energy === 45460 && b.climate === 2700 && b.fuel === 1500 && b.subtotal === 51260, '300kWh 기타계절 전기요금계 51,260', JSON.stringify(b));
  ok(b.vat === 5126 && b.fund === 1380 && b.total === 57760 && b.tier === 2, '300kWh — 부가세 5,126 · 기금 1,380 · 청구 57,760', JSON.stringify([b.vat, b.fund, b.total]));
  ok(EL.electricBill(200).total === 31220 && EL.electricBill(200).tier === 1 && EL.electricBill(200).base === 910, '200kWh 기타계절 31,220', EL.electricBill(200).total);
  const s = EL.electricBill(450, { season: 'summer' });
  ok(s.tier === 2 && s.subtotal === 76090 && s.total === 85740, '450kWh 하계 — 2단계 · 85,740', JSON.stringify([s.tier, s.subtotal, s.total]));
  ok(EL.electricBill(450).tier === 3 && EL.electricBill(450).total > s.total, '450kWh 기타계절은 3단계');
  const u = EL.electricBill(1100, { season: 'summer' });
  ok(u.superUser && u.rows[3].kwh === 100 && u.rows[3].rate === 736.2 && u.subtotal === 333525 && u.total === 375870, '1,100kWh 하계 슈퍼유저 375,870', JSON.stringify([u.subtotal, u.vat, u.fund, u.total]));
  ok(EL.electricBill(1100, { season: 'winter' }).superUser && !EL.electricBill(1100).superUser, '슈퍼유저는 하계·동계만');
  ok(EL.electricBill(300, { voltage: 'high' }).total === 49420, '300kWh 고압 49,420', EL.electricBill(300, { voltage: 'high' }).total);
  ok(EL.electricBill(300, { season: 'summer' }).total === 46320, '300kWh 하계 1단계 46,320', EL.electricBill(300, { season: 'summer' }).total);
}

/* 근로장려금·자녀장려금 — 2024년 귀속 (2025년 신청) */
ok(EI.workCredit(3000000, 'single').raw === 1237500 && EI.workCredit(3000000, 'single').phase === 'in', '단독 300만 — 점증 300만 × 165/400 = 123.75만', EI.workCredit(3000000, 'single').raw);
ok(EI.workCredit(5000000, 'single').raw === 1650000 && EI.workCredit(8990000, 'single').raw === 1650000, '단독 400~900만 평탄 165만');
ok(EI.workCredit(15000000, 'single').raw === 888460 && EI.workCredit(22000000, 'single').raw === 0, '단독 1,500만 점감 88.846만 · 2,200만 0', EI.workCredit(15000000, 'single').raw);
ok(EI.workCredit(6000000, 'one').raw === 2442850 && EI.workCredit(10000000, 'one').raw === 2850000, '홑벌이 600만 244.285만 · 1,000만 최대 285만', EI.workCredit(6000000, 'one').raw);
ok(EI.workCredit(15000000, 'one').raw === 2691660 && EI.workCredit(32000000, 'one').raw === 0, '홑벌이 1,500만 — 285만 − 100만 × 285/1,800 = 269.166만', EI.workCredit(15000000, 'one').raw);
ok(EI.workCredit(20000000, 'dual').raw === 2933330 && EI.workCredit(43990000, 'dual').raw > 0 && EI.workCredit(44000000, 'dual').raw === 0, '맞벌이 2,000만 293.333만 · 4,400만 경계 (2025년 귀속)', EI.workCredit(20000000, 'dual').raw);
ok(EI.childCredit(23000000, 'dual').raw === 1000000 && EI.childCredit(30000000, 'dual').raw === 944440 && EI.childCredit(69990000, 'dual').raw === 500110 && EI.childCredit(70000000, 'dual').raw === 0, '자녀장려금 맞벌이 — 2,500만까지 100만 · 3,000만 94.444만 · 7,000만 0', EI.childCredit(30000000, 'dual').raw);
ok(EI.childCredit(15000000, 'one').raw === 1000000 && EI.childCredit(30000000, 'one').raw === 908160 && EI.childCredit(69990000, 'one').raw === 500100 && EI.childCredit(70000000, 'one').raw === 0, '자녀장려금 100만 · 3,000만 90.816만 · 최소 50만 · 7,000만 0', EI.childCredit(30000000, 'one').raw);
ok(EI.childCredit(10000000, 'single').raw === 0 && EI.eitc({ type: 'single', wage: 10000000, children: 2 }).child === 0, '단독 가구는 자녀장려금 없음');
{
  const r = EI.eitc({ type: 'one', wage: 15000000, children: 2 });
  ok(r.work === 2691660 && r.perChild === 1000000 && r.child === 2000000 && r.total === 4691660, '홑벌이 1,500만 자녀 2명 합계 469.166만', JSON.stringify(r));
  const h = EI.eitc({ type: 'one', wage: 15000000, children: 2, property: 200000000 });
  ok(h.factor === 0.5 && h.work === 1345830 && h.child === 1000000, '재산 2억 — 50% 감액', JSON.stringify([h.work, h.child]));
  ok(EI.eitc({ type: 'one', wage: 15000000, children: 2, property: 240000000 }).total === 0 && !EI.eitc({ type: 'one', wage: 15000000, property: 240000000 }).eligible, '재산 2.4억 이상 제외');
  ok(EI.eitc({ type: 'one', wage: 15000000, property: 169990000 }).factor === 1, '재산 1.7억 미만 전액');
}

/* 국민연금 예상 수령액 — 국민연금법 §51·§63 어림 */
{
  const p = NP.pension({ avgIncome: 3000000, years: 20 });
  ok(p.base === 7989629 && p.monthly === 665800 && p.mult === 1 && p.startAge === 65, '월 300만 · 20년 — 1.29 × (3,193,511 + 300만) = 연 798.9629만 · 월 66.58만', JSON.stringify([p.base, p.monthly]));
  ok(NP.pension({ avgIncome: 3000000, years: 10 }).monthly === 332900 && NP.pension({ avgIncome: 3000000, years: 40 }).monthly === 1331600, '10년 = 20년의 절반 · 40년 = 2배', NP.pension({ avgIncome: 3000000, years: 10 }).monthly);
  ok(near(NP.pension({ avgIncome: NP.A_VALUE, years: 40 }).monthly / NP.A_VALUE, 0.43, 0.001), '평균 소득자 40년 가입 = 소득대체율 43%', NP.pension({ avgIncome: NP.A_VALUE, years: 40 }).monthly / NP.A_VALUE);
  ok(NP.pension({ avgIncome: 3000000, years: 9 }).monthly === 0 && !NP.pension({ avgIncome: 3000000, years: 9 }).eligible, '가입 10년 미만은 노령연금 없음');
  ok(NP.pension({ avgIncome: 10000000, years: 20 }).B === 6590000 && NP.pension({ avgIncome: 100000, years: 20 }).B === 410000, 'B값 상한 659만 · 하한 41만 (2026.7~2027.6)');
  ok(NP.pension({ avgIncome: 3000000, years: 20, birthYear: 1970, startAge: 60 }).rate === 0.7 && NP.pension({ avgIncome: 3000000, years: 20, birthYear: 1970, startAge: 55 }).shift === -5, '조기 5년 30% 감액 · 5년 넘게는 불가');
  ok(near(NP.pension({ avgIncome: 3000000, years: 20, birthYear: 1970, startAge: 70 }).rate, 1.36, 1e-9) && near(NP.pension({ avgIncome: 3000000, years: 20, birthYear: 1970, startAge: 66 }).rate, 1.072, 1e-9), '연기 5년 36% · 1년 7.2%');
  ok([1950, 1953, 1957, 1961, 1965, 1969, 1990].map(NP.startAge).join() === '60,61,62,63,64,65,65', '수급 개시 연령 60~65세', [1950, 1953, 1957, 1961, 1965, 1969, 1990].map(NP.startAge).join());
  ok(NP.pension({ avgIncome: 3000000, years: 20, constant: NP.CONSTANT[2025] }).base === Math.round(1.245 * (NP.A_VALUE + 3000000)), '2025년 비례상수 1.245 (소득대체율 41.5%)');
  ok(NP.premium(3000000, 2026).total === 285000 && NP.premium(3000000, 2026).employee === 142500 && NP.premium(3000000, 2033).total === 390000, '보험료 2026년 9.5% → 2033년 13%', NP.premium(3000000, 2026).total);
  const pb = NP.payback({ avgIncome: 3000000, years: 20 });
  ok(pb.paidTotal === 64800000 && pb.paidSelf === 32400000 && pb.monthsSelf === 49, '20년 납부 6,480만(본인 3,240만) → 본인 부담 회수 49개월 (A값 2026년)', JSON.stringify([pb.paidTotal, pb.monthsSelf]));
}

/* 양도소득세 — 소득세법 §89·§95·§103·§104 (2025) */
{
  const r = CG.capitalGains({ sale: 1500000000, cost: 900000000, expense: 30000000, holdYears: 5, liveYears: 5, oneHouse: true });
  ok(r.gain === 570000000 && r.taxableGain === 114000000 && r.ltRate === 0.4 && r.ltd === 45600000, '1주택 15억·9억·경비 3천만 — 양도차익 5.7억 · 12억 초과분 1.14억 · 장특 40%', JSON.stringify([r.gain, r.taxableGain, r.ltd]));
  ok(r.base === 65900000 && r.tax === 10056000 && r.local === 1005600 && r.total === 11061600, '과세표준 6,590만 → 24% − 576만 = 1,005.6만 · 총 1,106.16만', JSON.stringify([r.base, r.tax, r.total]));
  ok(CG.capitalGains({ sale: 1000000000, cost: 500000000, holdYears: 5, liveYears: 5, oneHouse: true }).total === 0 && CG.capitalGains({ sale: 1200000000, cost: 300000000, holdYears: 2, oneHouse: true }).fullyExempt, '1주택 12억 이하 전액 비과세');
  ok(!CG.capitalGains({ sale: 1000000000, cost: 500000000, holdYears: 5, liveYears: 1, oneHouse: true, adjusted: true }).exempt && !CG.capitalGains({ sale: 1000000000, cost: 500000000, holdYears: 1.5, oneHouse: true }).exempt, '조정대상지역 거주 2년 미만 · 보유 2년 미만은 비과세 아님');
  const g = CG.capitalGains({ sale: 1000000000, cost: 500000000, holdYears: 5 });
  ok(g.ltRate === 0.1 && g.base === 447500000 && g.tax === 153060000 && g.total === 168366000, '일반 10억·5억·5년 — 장특 10% · 40% − 2,594만 = 1억 5,306만 · 총 1억 6,836.6만', JSON.stringify([g.ltRate, g.base, g.total]));
  ok(CG.capitalGains({ sale: 600000000, cost: 500000000, holdYears: 0.5 }).total === 75075000 && CG.capitalGains({ sale: 600000000, cost: 500000000, holdYears: 1.5 }).total === 64350000, '단기 1년 미만 70% · 2년 미만 60%', CG.capitalGains({ sale: 600000000, cost: 500000000, holdYears: 0.5 }).total);
  const m = CG.capitalGains({ sale: 1000000000, cost: 500000000, holdYears: 5, multi: 2 });
  ok(m.ltRate === 0 && m.rate === 0.6 && m.tax === 272560000 && m.total === 299816000, '2주택 중과 +20%p · 장특 배제 — 4.975억 × 60% − 2,594만', JSON.stringify([m.rate, m.total]));
  ok(CG.capitalGains({ sale: 1000000000, cost: 500000000, holdYears: 5, multi: 3 }).rate === 0.7, '3주택 중과 +30%p');
  ok(CG.longTermRate(15, 0, 1).rate === 0.3 && CG.longTermRate(20, 0, 1).rate === 0.3 && CG.longTermRate(2, 2, 1).rate === 0, '표1 연 2% 최대 30% · 3년 미만 0');
  ok(CG.longTermRate(10, 10, 2).rate === 0.8 && CG.longTermRate(3, 2, 2).rate === 0.2 && CG.longTermRate(5, 2, 2).live === 0.08 && CG.longTermRate(2, 2, 2).rate === 0 && CG.longTermRate(5, 1, 2).live === 0 && CG.longTermRate(12, 12, 2).rate === 0.8, '표2 보유 4% + 거주 4% 최대 80% · 거주 2년은 8%');
  ok(CG.capitalGains({ sale: 500000000, cost: 600000000, holdYears: 5 }).total === 0 && CG.capitalGains({ sale: 500000000, cost: 498000000, holdYears: 5 }).total === 0, '양도차손 · 기본공제 이하 0');
  ok(CG.capitalGains({ sale: 1500000000, cost: 900000000, expense: 30000000, holdYears: 5, liveYears: 5, oneHouse: true, multi: 2 }).exempt === false, '중과 포함이면 비과세 아님');
}

/* 자동차 유지비 — cartax 재사용 */
{
  const c = CC.carCost({ price: 30000000 });
  ok(c.fuelCost === 2262500 && c.tax === 519740 && c.depreciation === 6000000 && c.annual === 10682240 && c.monthly === 890187, '3,000만 휘발유 12km/L · 15,000km — 연 1,068.224만 · 월 89.0만', JSON.stringify([c.fuelCost, c.tax, c.annual]));
  ok(c.cash === 4682240 && c.cashMonthly === 390187 && c.perKm === 712, '감가 제외 현금 월 39.0만 · km당 712원', JSON.stringify([c.cash, c.perKm]));
  ok(CC.carCost({ price: 30000000, km: 30000 }).fuelCost === 4525000 && CC.carCost({ price: 30000000, age: 2 }).depreciation === 4500000 && CC.carCost({ price: 30000000, age: 4 }).depreciation === 3000000, '주행 2배면 유류비 2배 · 감가 2년차 15% · 4년차 10%');
  ok(CC.carCost({ price: 30000000, fuel: 'ev' }).tax === 130000 && CC.carCost({ price: 30000000, fuel: 'ev' }).fuelCost === 1050000, '전기차 자동차세 13만 · 15,000km ÷ 5km/kWh × 350원');
  ok(CC.carCost({ price: 30000000, age: 4 }).tax === CT.carTax(1999, { age: 4 }).total, '자동차세는 cartax 엔진 값');
  ok(near(c.items.reduce((a, r) => a + r.share, 0), 1, 1e-9) && c.items.find((r) => r.key === 'depreciation').share > 0.5, '항목 비중 합 100% · 첫해는 감가가 절반 이상');
}

/* 연차휴가·연차수당 — 근로기준법 §60·§61 */
{
  ok([1, 2, 3, 4, 5, 6, 7, 10, 20, 21, 25, 40].map(AN.annualDays).join() === '15,15,16,16,17,17,18,19,24,25,25,25', '근속별 연차 15 → 3년 16 → 5년 17 → 21년 이상 25일', [1, 3, 5, 7, 21, 30].map(AN.annualDays).join());
  ok(AN.annualDays(0.5) === 0 && AN.annualDays(0) === 0, '1년 미만은 annualDays 0 (underOneYear 로 계산)');
  ok([0, 1, 5, 11, 12, 24].map(AN.underOneYear).join() === '0,1,5,11,11,11', '1년 미만 1개월 개근 1일 · 최대 11일', [0, 1, 11, 12].map(AN.underOneYear).join());
  const p = AN.annualPay(3000000, 10);
  ok(p.hourly === 14354 && p.daily === 114832 && p.total === 1148320, '월 통상임금 300만 — 통상시급 14,354 · 1일 114,832 · 10일 1,148,320', JSON.stringify([p.hourly, p.daily, p.total]));
  ok(AN.annualPay(3000000, 15).total === 1722480 && AN.annualPay(6000000, 25).total === 5741600, '300만 15일 172.248만 · 600만 25일 574.16만', JSON.stringify([AN.annualPay(3000000, 15).total, AN.annualPay(6000000, 25).total]));
  ok(AN.ANNUAL_HOURS === MONTH_HOURS && AN.DAY_HOURS === 8, '월 소정근로 209시간 = data/rates.mjs MONTH_HOURS');
  const pr = AN.prorated('2025-07-01');
  ok(pr.days === 184 && pr.days1 === 7.6 && pr.ceil === 8 && pr.year === 2026, '7월 1일 입사 — 184일 × 15 ÷ 365 = 7.6일 (절상 8일)', JSON.stringify([pr.days, pr.days1]));
  ok(AN.prorated('2025-01-01').days === 365 && AN.prorated('2025-01-01').raw === 15 && AN.prorated('2024-01-01').raw === 15, '1월 1일 입사는 15일 · 윤년이어도 15일을 넘지 않음', AN.prorated('2024-01-01').raw);
  ok(AN.prorated('2025-12-31').days === 1 && AN.prorated('2025-10-01').days1 === 3.8, '12월 31일 입사 1일 · 10월 1일 입사 3.8일', AN.prorated('2025-10-01').days1);
  const bh = AN.byHire('2020-03-15', '2026-09-09');
  ok(bh.months === 77 && bh.years === 6 && bh.days === 17 && !bh.under, '2020-03-15 입사 · 2026-09-09 기준 — 근속 6년 17일', JSON.stringify([bh.months, bh.years, bh.days]));
  ok(AN.byHire('2026-03-15', '2026-09-09').days === 5 && AN.byHire('2026-03-15', '2026-09-09').under, '입사 1년 미만 6개월 — 개근 5개월치 5일');
  ok(AN.byFiscal('2024-07-01', 2025).kind === 'prorated' && AN.byFiscal('2024-07-01', 2026).days === 15 && AN.byFiscal('2024-07-01', 2028).days === 16, '회계연도 기준 — 다음 해 비례 · 그다음 15일 · 3년차 16일', JSON.stringify([AN.byFiscal('2024-07-01', 2026).days, AN.byFiscal('2024-07-01', 2028).days]));
  ok(AN.toDate('2025-13-01') === null && AN.toDate('2025-02-30') === null && AN.toDate('') === null, '잘못된 날짜는 null');
}

/* 2026-12-27 세법 개정(2026.12.22 공포)과 새 계산기 */
{
  const E = await import('../engine/eitc.mjs'), WL = await import('../engine/wolse.mjs'), C = await import('../engine/capgain.mjs'), W = await import('../engine/work.mjs');
  const f7 = FR.withholding(3000000, 'business27');
  ok(f7.tax === 60000 && f7.local === 6000 && f7.net === 2934000 && FR.withholding(FR.grossUp(3000000, 'business27').gross, 'business27').net === 3000000, '2027년 프리랜서 2.2%');
  ok(E.workCredit(2000000, 'single', 2027).raw === 900000 && E.workCredit(9000000, 'single', 2027).raw === 1800000 && E.workCredit(17500000, 'single', 2027).raw === 900000 && E.workCredit(26000000, 'single', 2027).raw === 0, '2027년 근로장려금 단독 180만·2,600만');
  ok(E.workCredit(14000000, 'one', 2027).raw === 3100000 && E.workCredit(25500000, 'one', 2027).raw === 1550000 && E.workCredit(18000000, 'dual', 2027).raw === 3600000 && E.workCredit(35000000, 'dual', 2027).raw === 1800000, '2027년 홑벌이 310만·맞벌이 360만');
  ok(E.eitc({ type: 'dual', wage: 17000000 }).work === 3300000, '2026년에 번 돈은 예전 기준');
  const wl = (o) => WL.wolseCredit({ annual: 70000000, rent: 1300000, ...o });
  ok(wl({}).max === 1500000 && wl({ year: 2027 }).max === 2100000 && wl({ year: 2027, youth: true }).max === 2380000 && wl({ year: 2026, youth: true }).max === 1500000, '월세 한도 1,400만 · 청년 17%');
  const cg = (o) => C.capitalGains({ sale: 2e9, cost: 1e9, holdYears: 12, liveYears: 12, oneHouse: true, ...o });
  ok(cg({ year: 2027 }).basic === 25000000 && cg({ year: 2026 }).basic === 2500000 && cg({ year: 2027, liveYears: 9 }).basic === 2500000 && cg({ year: 2027, sale: 3.1e9 }).basic === 2500000, '10년 거주 30억 이하 기본공제 2,500만');
  ok(C.capitalGains({ sale: 1e9, cost: 5e8, holdYears: 5, multi: 2, relief: true }).surcharge === 0.05 && C.capitalGains({ sale: 1e9, cost: 5e8, holdYears: 5, multi: 3, relief: true }).surcharge === 0.1, '다주택 한시 완화 +5%p·+10%p');
  ok(W.averaging({ price: 50000, qty: 100, price2: 40000, qty2: 100 }).avg === 45000 && W.sharesFor({ price: 50000, qty: 100, price2: 40000, target: 45000 }) === 100 && W.sharesFor({ price: 50000, qty: 100, price2: 40000, target: 40000 }) === 0, '물타기');
  ok(W.pensionSaving({ gross: 5e7, save: 6e6, irp: 3e6 }).total === 1485000 && W.pensionSaving({ gross: 8e7, save: 6e6, irp: 3e6 }).total === 1188000 && W.pensionSaving({ gross: 8e7, save: 9e6, irp: 0 }).a === 6000000 && W.pensionSaving({ gross: 8e7, save: 6e6, irp: 3e6, young: true }).tax === 1170000, '연금저축·IRP');
  ok(W.earlyJob({ daily: 66048, days: 150, left: 75 }).ok && !W.earlyJob({ daily: 66048, days: 150, left: 74 }).ok && W.earlyJob({ daily: 60000, days: 150, left: 100 }).amount === 3000000, '조기재취업수당');
  const m9 = W.maternity({ wage: 3000000 }), mB = W.maternity({ wage: 3000000, big: true }), mT = W.maternity({ wage: 3000000, days: 120, big: true });
  ok(m9.gov === 6750000 && m9.firm === 1500000 && mB.gov === 2250000 && mB.firm === 6000000 && Math.round(mT.gov) === 3375000 && Math.round(mT.firm) === 7500000 && Math.round(W.maternity({ wage: 1e7, days: 100 }).gov) === 7500000, '출산휴가급여');
  ok(W.lottoTax(2000000).total === 0 && W.lottoTax(3e8 + 1000).total === 66000000 && W.lottoTax(2e9).tax === 569999700 && Math.round(W.dayInterest(1e7, 5, 30)) === 41096, '로또 세금·이자');
  const sh = W.shorterHours({ wage: 3000000, after: 30 }), s2 = W.shorterHours({ wage: 3000000, after: 20 });
  ok(sh.firm === 2250000 && sh.gov === 625000 && s2.gov === 625000 + 400000 && W.shorterHours({ wage: 2000000, after: 35 }).lost === 0, '육아기 근로시간 단축 급여');
  const dd = (...a) => W.discharge(...a).toISOString().slice(0, 10);
  ok(dd(2026, 3, 10, 18) === '2027-09-09' && dd(2026, 1, 1, 18) === '2027-06-30' && dd(2025, 8, 31, 18) === '2027-02-28' && dd(2026, 12, 28, 21) === '2028-09-27', '전역일');
  ok(Math.round(W.parking({ money: 1e7, rate: 2.5, days: 30 }).net) === 17384 && W.parking({ money: 2e7, rate: 3, cap: 1e7, rate2: 1 }).avg === 2, '파킹통장');
  ok(W.baby27({ months: 156 }).more === 1280 && W.baby27({ plus: true, months: 156 }).more === 3028 && W.baby27({}).total === 2200 && W.baby27({}).old === 2240 && W.baby27({ order: 3, home: false }).gift === 1500, '2027년 출생아 지원금 — 정부가 낸 증가액과 맞음');
  const sn = W.seniorIncome({ work: 2000000, pension: 300000 }), s3 = W.seniorIncome({ two: true, work: 2000000, pension: 300000, work2: 1500000 });
  ok(Math.round(sn.total) === 888000 && Math.round(s3.total) === 1126000, '기초연금 소득평가액 — 복지부 예시 두 개');
  ok(W.seniorPay({}).pay === 349700 && Math.round(W.seniorPay({ two: true }).pay) === 559520 && !W.seniorPay({ work: 4700000 }).ok && W.seniorPay({ work: 4680000 }).ok && Math.round(W.seniorPay({ pension: 700000 }).pay) === 174250 && Math.round(W.seniorPay({ etc: 2300000 }).pay) === 170000, '기초연금 금액 — 부부 감액·국민연금 연계·역전방지');
  const cb = (o) => W.carBuyTax({ price: 30000000, ...o });
  ok(cb({}).pay === 1909090 && cb({ used: true }).pay === 2100000 && cb({ type: 'ev' }).pay === 1009090 && cb({ type: 'ev', kids: '3' }).cut === 1400000 && cb({ kids: '2' }).cut === 700000 && cb({ kids: '7' }).pay === 0 && W.carBuyTax({ price: 15000000, type: 'light' }).pay === 0 && cb({ type: 'truck' }).pay === 1363630, '자동차 취득세');
  const lv = W.livingAid({ work: 500000, rent: 400000 }), l2 = W.livingAid({ work: 1500000, rent: 400000 });
  ok(lv.live === 525533 && lv.home === 381000 && W.livingAid({ n: 4 }).caps.live === 2217563 && W.livingAid({ n: 4 }).caps.house === 3326345 && l2.live === 0 && l2.home === Math.round(381000 - (1050000 - 875533) * 0.3), '생계·주거급여 2027');
  const sp = W.stockProfit({ buy: 50000, sell: 60000, n: 100, fee: 0.015 });
  ok(sp.tax === 12000 && Math.round(sp.fees) === 1650 && Math.round(sp.net) === 986350 && Math.abs(W.stockProfit({ buy: 50000, sell: W.stockProfit({ buy: 50000, sell: 1, n: 1, fee: 0.015 }).even, n: 1, fee: 0.015 }).net) < 1e-6, '주식 수익률 — 본전 값에 팔면 0원');
  { const a = W.lateInterest({ money: 3e6, from: '2026-01-01', to: '2026-04-11', rate: 20 }), b = W.rentRaise({ deposit: 1e8, rent: 5e5 }), c = W.workView('raise', { now: 4000, next: 4200, year: YEAR });
    ok(a.days === 100 && Math.floor(a.interest) === 164383, '지연이자 — 100일 20%', a.interest); ok(b.deposit === 1.05e8 && b.rent === 525000 && Math.round(b.onlyRent) === 546875 && Math.round(b.onlyDeposit) === 110714286, '전월세 5% 인상', JSON.stringify(b)); ok(c.value === '5.0' && W.workView('late', { money: 100, rate: '5', from: '2026-02-01', to: '2026-01-01' }).ask, '연봉 인상률 5%'); }
  { const j = (o) => W.workView('jeonse27', { own: '1', area: '1', apt: '1', let: '1', lived: '0', ...o }), t = (o) => j(o).tiles[1][1]; ok(j({}).value === '막혀요' && j({ area: '0' }).value === '막혀요' && j({ apt: '0' }).value === '받을 수 있어요' && t({ lived: '1' }) === '70%' && t({ let: '0' }) === '70%' && t({ area: '0', let: '0' }) === '80%' && t({ own: '0' }) === '80%' && t({ own: '0', area: '0' }) === '90%', '2027 전세대출 보증'); }
  { const a = W.shift({ from: '22:00', to: '07:00', rest: 60 }), b = W.shift({ from: '09:00', to: '18:00', rest: 60 }), c = W.shift({ from: '05:00', to: '14:30', rest: 60 }), d = W.shift({ from: '18:00', to: '23:30', rest: 0 }); ok(a.work === 480 && a.night === 480 && a.next && b.work === 480 && b.night === 0 && c.night === 60 && c.work === 510 && d.night === 90, '근무시간·야간', JSON.stringify([a, b, c, d]));
    const v = W.workView('shift', { from: '09:00', to: '18:00', rest: 60, days: 5, wage: 10000, five: '0' }); ok(v.value === '8시간' && v.rows[2][1] === '480,000원', '근무시간 — 주 40시간 + 주휴 8시간', v.rows.join('|')); }
  { const a = W.coinTax({ sell: 3e7, buy: 2e7 }), b = W.coinTax({ sell: 3e7, buy: 2e7, loss: 9e6 }); ok(a.total === 1650000 && b.total === 0 && W.coinTax({ sell: 1e7, buy: 2e7 }).total === 0 && W.workView('coin', { when: '2028', sell: 3000, buy: 2000 }).value === '0', '코인 세금 — 1,000만 벌면 165만', a.total); }
  { const t = netPay({ monthly: 3e6, nontax: 2e5, year: YEAR }).tax, a = W.smeCut({ pay: 3e6, nontax: 2e5, rate: 0.9, year: YEAR }), b = W.smeCut({ pay: 1e7, nontax: 2e5, rate: 0.9, year: YEAR }); ok(Math.abs(a.cut - t * 12 * 0.99) < 1 && b.capped && b.cut < 2200000 && b.cut > 2100000, '중소기업 소득세 감면 — 90%·1년 200만', a.cut); }
  { /* 한도에 걸리면 근로소득세액공제도 줄어든다 (조특법 시행령 제27조⑨) — 월급 400만원, 산출세액을 따로 좁혀 견준다 */
    const r = W.smeCut({ pay: 4e6, nontax: 2e5, rate: 0.9, year: 2027 }), g = 45600000, T = r.tax / 1.1; let S = T; while (S - YE.earnedIncomeTaxCredit(S, g) < T) S += 10;
    const C = YE.earnedIncomeTaxCredit(S, g), cut = C - C * (1 - 2e6 / S); ok(r.capped && Math.abs(r.cut / 1.1 - (2e6 - cut)) < 30 && Math.abs(r.cut - 1660448) < 50, '중소기업 감면 — 한도에 걸린 월급 400만원', r.cut); }
  { const A = (o) => W.livingAid(o).income; ok(A({ work: 1e6, age: 'young' }) === 280000 && A({ work: 4e5, age: 'old' }) === 140000 && A({ work: 6e5, age: 'young' }) === 0 && A({ work: 1e6 }) === 700000 && A({ work: 1e5, etc: 1e5, age: 'old' }) === 1e5, '생계급여 나이별 근로소득 공제 — 복지부 예시 28만·14만'); }
  ok(W.workView('early', { pay: 300, used: 30, years: '1', senior: '0', quit: '2026' }).value === '3,962,880' && W.workView('early', { pay: 300, used: 30, years: '1', senior: '0', quit: '2027' }).value === '4,108,800', '조기재취업수당 — 그만둔 해의 하한액');
  { /* 전세대출 공제는 표준세액공제와 함께 못 받는다 — 연봉 3천만원은 덜 돌려받고, 청약만이면 그대로 */
    const a = W.homeLoanDed({ salary: 3e7, rent: 6e6, year: 2026 }).refund, b = W.homeLoanDed({ salary: 5e7, rent: 6e6, year: 2026 }).refund; ok(Math.abs(a - 131321) < 20 && b === 396000, '주택자금 공제 — 표준세액공제 13만원 대신', [a, b].join()); }
  { /* 의료비·교육비·기부금도 표준세액공제 13만원 대신 받는다(소득세법 59조의4⑨). 정치자금은 그 목록에 없어 함께 받는다. 기대값은 엔진 밖에서 따로 셈한 값 */
    const e = (salary, own) => W.eduCredit({ salary, own, year: 2026 }), m = W.medicalCredit({ salary: 3e7, own: 19e5, year: 2026 }), d = (o) => W.donateCredit({ salary: 25e6, year: 2026, ...o });
    ok(Math.abs(e(3e7, 1e6).refund - 143292) < 20 && Math.abs(e(25e6, 1e6).refund - 58876) < 20 && e(25e6, 5e5).refund === 0 && e(25e6, 5e5).std && !e(25e6, 5e5).capped && Math.round(e(35e6, 1e6).refund) === 165000, '교육비 공제 — 표준세액공제 13만원 대신', [e(3e7, 1e6).refund, e(25e6, 1e6).refund].join());
    ok(Math.abs(m.refund - 143292) < 20 && Math.abs(d({ general: 1e6 }).refund - 58876) < 20 && Math.round(d({ party: 1e5 }).refund) === 100000 && Math.round(d({ general: 5e5, party: 1e5 }).refund) === 100000 && Math.abs(d({ general: 1e6, party: 1e5 }).refund - 158876) < 20, '의료비·기부금 공제 — 13만원 대신, 정치후원금은 함께', [m.refund, d({ general: 1e6 }).refund, d({ general: 1e6, party: 1e5 }).refund].join());
    const low = W.eduCredit({ salary: 15e6, own: 5e6, year: 2026 }); ok(low.capped && low.refund < 1e5, '교육비 공제 — 낼 세금까지만', JSON.stringify(low)); }
  { const a = W.isa({ yearly: 1e7, years: 3, rate: 4 }), b = W.isa({ yearly: 2e7, years: 10, rate: 4, type: 'prod' }), c = W.isa({ yearly: 2e7, years: 10, rate: 4, type: 'basic' }); ok(Math.round(a.gain) === 2464640 && Math.round(a.tax) === Math.round(464640 * 0.099) && Math.abs(a.save - (2464640 * 0.154 - 464640 * 0.099)) < 1 && b.tax === 0 && b.paid === 2e8 && c.paid === 1e8, 'ISA', JSON.stringify(a)); }
  ok([[1e5, 100000], [2e5, 144000], [1e6, 276000]].every(([m, b]) => W.hometown({ money: m }).back === b) && W.hometown({ money: 2e5, mid: 0.5 }).back === 155000 && W.hometown({ money: 1e6, mid: 0.5, top: 0.25 }).back === 375000, '고향사랑기부 — 10만 전부, 20만 14만 4천');
  ok(W.familyLoan({ money: 217390000, rate: 0 }).gift === 0 && W.familyLoan({ money: 217400000, rate: 0 }).gift > 1e7 && Math.round(W.familyLoan({ money: 3e8, rate: 0 }).gift) === 13800000 && W.familyLoan({ money: 3e8, rate: 1.27 }).gift === 0 && W.familyLoan({ money: 3e8, rate: 1.26 }).gift > 0, '가족 간 차용 — 1천만원 기준');
  { const a = W.financeTax({ gain: 2e7, salary: 5e7, year: YEAR }), b = W.financeTax({ gain: 1e8, salary: 0, year: YEAR }), c = W.financeTax({ gain: 3e7, salary: 1.5e8, year: YEAR }); ok(a.tax === 0 && a.health === 0 && Math.round(b.tax) === Math.round(((785e5 * .24 - 576e4) + 28e5 - 14e6) * 1.1) && Math.round(c.tax) === 2310000 && c.health > 7e5 && c.health < 8.5e5, '금융소득종합과세 — 큰 쪽 비교', JSON.stringify([a, b, c])); }
  { const m = (o) => W.medicalCredit({ salary: 4e7, year: YEAR, ...o }); ok(m({ own: 1.2e6 }).credit === 0 && m({ own: 2e6 }).credit === 120000 && m({ family: 2e7 }).credit === 1050000 && m({ family: 1e6, ivf: 2e6 }).credit === 540000 && m({ own: 3e6, back: 1e6 }).credit === 120000, '의료비 공제 — 3% 문턱·700만·난임 30%·실손');
    const c = W.coupleTax({ me: 8e7, you: 3e7, fam: 2, kids: 2, year: YEAR }), d = W.coupleTax({ me: 3e7, you: 8e7, fam: 2, kids: 2, year: YEAR }); ok(c.best.sum === Math.min(c.mine.sum, c.yours.sum, c.split.sum) && c.best.n === 2 && d.best.n === 0 && c.best.sum === d.best.sum, '맞벌이 — 자리를 바꿔도 같은 합', JSON.stringify(c)); }
  { const c = (o) => W.cardFull({ salary: 4e7, year: YEAR, ...o }); ok(c({ credit: 9e6 }).ded === 0 && c({ credit: 9e6 }).left === 1e6 && c({ credit: 12e6 }).ded === 300000 && c({ credit: 5e6, check: 8e6 }).ded === 900000 && c({ credit: 1e7, market: 1e6 }).ded === 400000 && c({ credit: 6e7 }).ded === 3e6 && c({ credit: 6e7, kids: 2 }).ded === 4e6 && c({ credit: 6e7, market: 2e7 }).ded === 6e6 && W.cardFull({ salary: 8e7, credit: 9e7, market: 1e7, year: YEAR }).ded === 45e5 && [[1200, 500], [300, 2000], [900, 900]].every(([a, b]) => Math.round(c({ credit: a * 1e4, check: b * 1e4 }).ded) === YE.cardDeduction(4e7, a * 1e4, b * 1e4)), '신용카드 공제 — 25%·한도·추가 한도'); }
  { const h = (o) => W.homeLoanDed({ salary: 5e7, year: YEAR, ...o }).ded; ok(h({ rent: 6e6 }) === 24e5 && h({ rent: 2e7 }) === 4e6 && h({ rent: 8e6, sub: 3e6 }) === 4e6 && h({ interest: 1e7 }) === 8e6 && h({ interest: 3e7, cap: 2e7 }) === 2e7 && h({ sub: 3e6, interest: 5e6 }) === 62e5 && h({ rent: 1e7, interest: 1e6, cap: 6e6 }) === 5e6, '주택자금 공제 — 40%·400만·이자 한도'); }
  { const e = (o) => W.eduCredit({ salary: 7e7, year: YEAR, ...o }).credit, d = (o) => W.donateCredit({ salary: 1e8, year: YEAR, ...o }); ok(e({ kids: 5e6 }) === 450000 && e({ kids: 5e6, kidsN: 2 }) === 750000 && e({ uni: 1e7 }) === 1350000 && e({ own: 2e7 }) === 3e6 && Math.round(d({ party: 1e5 }).refund) === 100000 && Math.round(d({ general: 15e6 }).gen) === Math.round((15e5 + 15e5) * 1.1) && Math.round(d({ church: 2e7 }).base) === 8525000 && Math.round(d({ church: 1e7, general: 1e6 }).base) === 9525000, '교육비·기부금 공제'); }
  { const q = W.loanSwitch({ money: 2e8, months: 360, now: 4.5, next: 3.5, fee: 0.6 }), L0 = (await import('../engine/loan.mjs')).refinance(2e8, 0.045, 0.035, 360);
    ok(Math.abs(q.payNow - L0.oldPay) < 1.5 && q.cost === L0.fee && Math.abs(q.gain - L0.totalSaving) < 800 && q.back === L0.breakEvenMonths, '대출 갈아타기 — 대출 엔진과 같은 답', [q.gain, L0.totalSaving, q.back, L0.breakEvenMonths].join()); }
  if ((await import('node:fs')).existsSync(new URL('../dist/refinance/index.html', import.meta.url))) { const f = await import('node:fs'), ldOf = (u) => JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(f.readFileSync(new URL('../dist' + u + 'index.html', import.meta.url), 'utf8'))[1]), g = ldOf('/refinance/')['@graph'];
    ok(g && g.find((x) => x['@type'] === 'BreadcrumbList').itemListElement.length === 3 && g.find((x) => x['@type'] === 'FAQPage').mainEntity.length === 3 && g.find((x) => x['@type'] === 'WebApplication') && ldOf('/salary/5000/')['@graph'].some((x) => x['@type'] === 'BreadcrumbList'), '검색 엔진용 정보 — 위치·묻고 답하기'); }
  { const m = W.marginOf({ sell: 13000, cost: 10000 }), o = { cost: 10000, etc: 3000, fee: 0.05, vat: true }, p3 = W.priceFor({ rate: 0.3, ...o }), y = W.rentYield({ price: 20000, deposit: 2000, rent: 80 });
    ok(Math.abs(m.rate - 3 / 13) < 1e-9 && Math.abs(W.marginOf({ sell: p3, ...o }).rate - 0.3) < 1e-9 && Math.abs(W.marginOf({ sell: W.marginOf({ sell: 1, ...o }).even, ...o }).net) < 1e-6, '마진율 — 거꾸로 구한 값과 맞음');
    ok(Math.abs(y.y - 960 / 18000) < 1e-9 && Math.abs(W.rentYield({ price: 20000, deposit: 2000, rent: 80, loan: 10000, rate: 4.5 }).y - 510 / 8000) < 1e-9, '월세 수익률'); }
  { const j = (day, n, lump) => W.dayJob({ day, n, lump, ins: 'none', year: 2026 }).tax;
    ok(j(200000, 1, true) === 1480 && j(150000, 20, true) === 0 && j(180000, 7, false) === 0 && j(180000, 7, true) === 5670 + 560 && j(187000, 1, false) === 0 && j(188000, 1, false) === 1120, '일당 세금 — 15만원·55%·1천원 미만', [j(200000,1,true),j(180000,7,true),j(188000,1,false)].join()); }
  { const h = (o) => W.heirShare(o).list.map((x) => `${x.who}${x.count}:${x.a}/${x.b}`).join(' ');
    ok(h({ spouse: true, kids: 2, parents: 2 }) === '배우자1:3/7 자녀2:2/7' && h({ spouse: true, parents: 1 }) === '배우자1:3/5 부모님1:2/5' && h({ spouse: true, sibs: 3 }) === '배우자1:1/1' && h({ kids: 3 }) === '자녀3:1/3' && h({ sibs: 2 }) === '형제자매2:1/2' && h({}) === '', '상속 지분 — 순위와 1.5배'); }
  { const vmw2 = await import('node:vm'), { makeBundle: mbw, WORK_PARTS } = await import('./bundle.mjs'), run = (o) => { const c = { window: {}, Date }; vmw2.runInNewContext(mbw(200000, o), c); return c.window.Donpyo; }, big = run(), sm = run(WORK_PARTS);
    const src = (await import('node:fs')).readFileSync(new URL('../engine/work.mjs', import.meta.url), 'utf8'), kinds = [...new Set([...src.matchAll(/kind === '(\w+)'/g)].map((m) => m[1]))];
    const v = { pay: 300, amount: 300, want: 300, money: 1000, rate: 3, years: 10, year: '2026', hours: 8, days: 5, day: 5, price: 3000, wage: 10000, before: 40, after: 30, y: 2026, m: 3, d: 10, buy: 100, sell: 120, n: 5, nontax: '0', dep: '1', kids: '0', now: '2026-12-27' };
    const out = (D, k) => { try { return JSON.stringify(D.workView(k, { ...v, kind: { discharge: 'army', baby27: '1', living: '1', carbuy: 'car' }[k] || '' })); } catch (e) { return 'ERR ' + (/is not defined/.test(e.message) ? e.message + ' SMALL' + (D === sm) : 'x'); } };
    const diff = kinds.filter((k) => out(big, k) !== out(sm, k)); ok(kinds.length > 20 && !diff.length, `작은 엔진 묶음도 같은 답 (${kinds.length}가지)`, diff.join()); }
  const GL = await import('../engine/govloan.mjs');
  ok([GL.BUY, GL.RENT].every((T) => Object.values(T).every((t) => t.inc.length === t.rate.length && t.rate.every((r, i) => r.length === 4 && r.every((x, j) => (!j || x >= r[j - 1]) && (!i || x >= t.rate[i - 1][j]))))) && GL.BUY.basic.rate[3][3] === 4.15 && GL.BUY.couple.rate[3][3] === 3.85 && GL.BUY.baby.rate[8][3] === 4.5 && GL.RENT.baby.rate[8][3] === 4.3 && GL.RENT.basic.rate[3][3] === 3.5, '정부 대출 금리표 — 안내된 최저·최고와 같음');
  const gb = GL.govBuy({ income: 5000, price: 40000, want: 20000 });
  ok(gb.rate === 3.8 && gb.limit === 20000 && Math.round(gb.monthly / 1000) === 932 && GL.govBuy({ income: 7000, price: 40000, first: true, local: true }).rate === 3.4 && GL.govBuy({ income: 6500, price: 40000 }).ok === false && GL.govBuy({ kind: 'baby', income: 19000, price: 80000, dual: true }).limit === 40000 && GL.govBuy({ kind: 'baby', income: 19000, price: 80000 }).ok === false && GL.govBuy({ income: 1500, price: 20000 }).by === 'ltv', '디딤돌·신생아 특례');
  ok(GL.govRent({ kind: 'young', income: 3500, deposit: 20000, want: 10000 }).monthly === 10000 * 10000 * 2.5 / 1200 && GL.govRent({ income: 3500, deposit: 20000 }).limit === 12000 && GL.govRent({ income: 3500, deposit: 20000, local: true }).limit === 8000 && GL.govRent({ kind: 'couple', income: 7000, deposit: 40000 }).limit === 25000 && GL.govRent({ kind: 'baby', income: 1500, deposit: 4000, local: true }).rate === 1.1, '버팀목');
  ok(W.workView('discount', { price: 100000, rate: 30, more: 10 }).value === '63,000' && W.workView('ordinary', { pay: 209, fixed: 0, bonus: 0 }).value === '10,000', '할인율·통상임금');
}
/* 프리랜서 원천징수 — 소득세법 §127·§129·§84 */
{
  const b = FR.withholding(3000000);
  ok(b.tax === 90000 && b.local === 9000 && b.total === 99000 && b.net === 2901000, '사업소득 300만 — 소득세 9만 · 지방세 9,000 · 실수령 290.1만', JSON.stringify([b.tax, b.local, b.net]));
  ok(near(b.rate, 0.033, 1e-9) && FR.withholding(10000000).net === 9670000, '3.3% · 1,000만 실수령 967만', FR.withholding(10000000).net);
  const o = FR.withholding(3000000, 'other');
  ok(o.expense === 1800000 && o.base === 1200000 && o.tax === 240000 && o.local === 24000 && o.net === 2736000 && near(o.rate, 0.088, 1e-9), '기타소득 300만 — 필요경비 60% 후 22% = 총액의 8.8% · 실수령 273.6만', JSON.stringify([o.base, o.total, o.net]));
  ok(FR.withholding(125000, 'other').exempt && FR.withholding(125000, 'other').total === 0 && !FR.withholding(130000, 'other').exempt, '기타소득 건당 12만 5천원 이하 과세최저한');
  ok(FR.grossUp(2901000).gross === 3000000 && FR.grossUp(2736000, 'other').gross === 3000000, '역산 — 실수령 290.1만 → 300만 · 기타소득 273.6만 → 300만', JSON.stringify([FR.grossUp(2901000).gross, FR.grossUp(2736000, 'other').gross]));
  let backOk = true;
  for (const v of [500000, 1234000, 3000000, 7770000, 10000000]) for (const t of ['business', 'other']) if (FR.withholding(FR.grossUp(v, t).gross, t).net !== v) backOk = false;
  ok(backOk, '역산 왕복 — grossUp 한 금액에서 다시 떼면 원래 실수령');
  const y = FR.yearly(3000000);
  ok(y.gross === 36000000 && y.total === 1188000 && y.net === 34812000, '월 300만 × 12 — 연 원천징수 118.8만 · 연 실수령 3,481.2만', JSON.stringify([y.total, y.net]));
  ok(FR.withholding(3000000).net === LBX.freelance(3000000).net && FR.withholding(1250000).total === LBX.freelance(1250000).withheld, '사업소득 3.3% 는 기존 labor 엔진과 같은 값');
}

/* 건강보험료 — 국민건강보험법 §69~§73 (2026년 기준) */
{
  const e = NH.employee(3000000);
  ok(e.health === 215700 && e.healthEmployee === 107850 && e.care === 28340 && e.careEmployee === 14170 && e.employee === 122020, '보수월액 300만 — 건강 215,700(근로자 107,850) · 장기요양 28,340(14,170) · 근로자 122,020 (2026년 요율 7.19%)', JSON.stringify([e.health, e.care, e.employee]));
  ok(e.employee + e.employer === e.total && e.annualEmployee === 1464240, '근로자 + 사업주 = 총액 · 연 146.424만', e.annualEmployee);
  ok(NH.employee(200000000).health === NH.PREMIUM_MAX && NH.employee(200000000).healthEmployee === 4591740 && NH.employee(200000000).capped && NH.employee(100000).health === NH.PREMIUM_MIN && NH.employee(100000).floored && NH.employee(15000000).health === 1078500 && !NH.employee(15000000).capped, '월 보험료 상한 918만 3,480원(근로자 459만 1,740원) · 하한 2만 160원 · 월 1,500만은 상한 아래', JSON.stringify([NH.employee(200000000).health, NH.employee(100000).health, NH.employee(15000000).health]));
  ok(NH.longTerm(215700) === 28340 && near(NH.CARE_RATE, RATES[YEAR].care, 1e-12) && near(NH.HEALTH_RATE, RATES[YEAR].health * 2, 1e-9), '장기요양·건강 요율은 data/rates.mjs 를 따른다 (연봉 페이지와 동일)');
  const l = NH.local({ income: 30000000 });
  ok(l.incomePart === 179750 && l.propertyPart === 0 && l.health === 179750 && l.care === 23610 && l.total === 203360, '지역 연소득 3,000만 재산 없음 — 소득 179,750 + 장기요양 23,610 = 203,360', JSON.stringify([l.incomePart, l.care, l.total]));
  ok(NH.local({ income: 3000000 }).minimum && NH.local({ income: 3000000 }).incomePart === NH.LOCAL_MIN && NH.local({ income: 0 }).total === 22800, '연소득 336만 이하 최저보험료 20,160원', NH.local({ income: 0 }).total);
  ok([0, 100000000, 100000001, 104500000, 104500001, 195700000, 195700001, 200000000, 300000000, 500000000, 1000000000, 7881240000, 7881240001].map(NH.propertyPoints).join() === '0,0,22,22,44,412,439,439,586,757,1001,2271,2341', '재산등급표 60등급 (시행령 별표 4, 공제 1억 후)', [0, 104500001, 200000000, 300000000].map(NH.propertyPoints).join());
  ok(NH.PROPERTY_TABLE.length === 61 && NH.PROPERTY_TABLE.every((r, i, a) => !i || (r.points > a[i - 1].points && r.max > a[i - 1].max && r.from === a[i - 1].to)), '재산등급표 — 등급이 이어지고 점수가 계속 오른다');
  const lp = NH.local({ income: 50000000, property: 300000000 });
  ok(lp.points === 586 && lp.propertyPart === 123930 && lp.health === 423510 && lp.total === 479150, '지역 연소득 5,000만 · 재산과표 3억 — 586점 × 211.5 = 123,930 · 월 479,150', JSON.stringify([lp.points, lp.propertyPart, lp.total]));
  ok(NH.local({ income: 2000000000 }).health === 4591740 && NH.local({ income: 2000000000 }).capped, '지역가입자 월 보험료 상한 4,591,740원 (2026년, 고시 제2조제2호)');
  ok(NH.POINT_VALUE === 211.5 && NH.LOCAL_MIN === 20160 && NH.PROPERTY_DEDUCTION === 100000000 && NH.PREMIUM_MAX === 9183480 && NH.PREMIUM_MIN === 20160 && NH.WAGE_MAX === 127725730, '2026년 부과 기준값 (부과점수당 211.5원·최저 20,160원·기본공제 1억·월 보험료 상한 918만 3,480원 = 보수월액 약 1억 2,773만)', NH.WAGE_MAX);
}

/* 종합부동산세 — 재정경제부 2026 세제개편안 문답자료의 현행 기준 사례(공시가격 변동 없음, 농특세 포함) */
{
  const one = (eok, age, years) => JB.jongbu(eok * 100000000, { age, years });
  const P4 = [15, 20, 35, 50];
  ok(P4.map((p) => one(p, 50, 2).total).join() === '691200,2275200,11347200,23443200', '1주택·공제 0% 15·20·35·50억 = 69.1·227.5·1,134.7·2,344.3만', P4.map((p) => one(p, 50, 2).total).join());
  ok(P4.map((p) => one(p, 60, 10).total).join() === '276480,910080,4538880,9377280', '60세·10년(60%) = 27.6·91.0·453.9·937.7만', P4.map((p) => one(p, 60, 10).total).join());
  ok(P4.map((p) => PT.propertyTax(p * 100000000).total + one(p, 50, 2).total).join() === '4120200,7099200,20356200,36637200', '보유세(재산세 + 종부세) = 412.0·709.9·2,035.6·3,663.7만');
  const t = one(30, 70, 10);
  ok(t.creditPct === 80 && t.credit === 5164800 && t.total === 1549440, '70세·10년(80%) 30억 — 세액공제 516.5만 · 종부세 154.9만', JSON.stringify(t));
  const h = one(15, 50, 2);
  ok(h.base === 180000000 && h.calc === 900000 && h.propDeduct === 324000 && h.tax === 576000 && h.rural === 115200, '15억 흐름 — 과세표준 1.8억 · 산출 90만 · 재산세 공제 32.4만 · 농특세 11.52만');
  ok(one(12, 50, 2).total === 0 && JB.jongbu(900000000, { type: 'multi' }).total === 0 && JB.jongbu(1000000000, { type: 'multi' }).total === 187200, '1주택 12억·다주택 9억까지 0원 · 다주택 10억 18.72만');
  ok(JB.jongbu(3000000000, { type: 'multi', three: true }).calc === 10800000 && JB.jongbu(3000000000, { type: 'multi' }).calc === 10380000 && JB.jongbu(1500000000, { type: 'multi', three: true }).calc === JB.jongbu(1500000000, { type: 'multi' }).calc, '3주택 이상은 과세표준 12억 초과분만 중과');
  ok(one(20, 72, 20).creditPct === 80 && one(20, 64, 4).creditPct === 20 && one(20, 59, 4).creditPct === 0, '세액공제 합계 80% 한도 · 60세 20%');
  ok(JB.jongbu(6000000000).installment === Math.floor(JB.jongbu(6000000000).tax / 2) && JB.jongbu(2500000000).installment === JB.jongbu(2500000000).tax - 2500000, '분납 — 500만 이하 250만 초과분 · 넘으면 절반');
  ok(JB.jongbu(2000000000, { type: 'corp' }).calc === 32400000 && JB.jongbu(2000000000, { type: 'corp', three: true }).calc === 60000000, '법인 공제 0 · 2.7%·5.0% 단일');
}
/* 상여 원천징수 — 소득세법 시행령 제146조 (월평균 × 월수 − 기납부) */
{
  const BN = await import('../engine/bonus.mjs');
  const b = BN.bonusWithholding({ monthly: 3500000, nontax: 200000, bonus: 3500000, months: 12 });
  /* 과세 월급 330만 · 상여 350만 · 12개월: 월평균 3,591,666원 → 간이세액 137,000 × 12 − 102,770 × 12 = 410,760 */
  ok(b.avg === 3591666 && b.avgTax === 137000 && b.regularTax === 102770 && b.tax === 410760 && b.local === 41070, '상여 350만·12개월 소득세 410,760', JSON.stringify(b));
  ok(b.health === 125820 && b.care === 16530 && b.employment === 31500 && b.net === 3500000 - 410760 - 41070 - 173850, '상여 4대보험(건강·요양·고용)과 실수령');
  const b1 = BN.bonusWithholding({ monthly: 3500000, nontax: 200000, bonus: 3500000, months: 1 });
  ok(b1.tax === b1.lump && b1.tax === incomeTax(6800000).tax - incomeTax(3300000).tax, '지급대상기간 1개월 = 그 달 급여에 더한 것과 같음');
  ok(b1.tax > BN.bonusWithholding({ monthly: 3500000, nontax: 200000, bonus: 3500000, months: 6 }).tax && BN.bonusWithholding({ monthly: 3500000, nontax: 200000, bonus: 3500000, months: 6 }).tax >= b.tax, '지급대상기간이 길수록 원천징수가 줄어든다');
  ok(BN.bonusWithholding({ monthly: 3500000, nontax: 200000, bonus: 3500000, months: 24 }).months === 12 && BN.bonusWithholding({ monthly: 3500000, bonus: 100000, months: 0 }).months === 1, '지급대상기간 1~12개월로 자름');
  const hi = BN.bonusWithholding({ monthly: 8000000, nontax: 200000, bonus: 10000000, months: 12 });
  ok(hi.pensionCapped && hi.pensionMonthly === 0, '월급 800만은 국민연금 상한(659만)이라 상여로 보험료가 늘지 않음');
  ok(b.pensionMonthly === Math.floor(Math.floor((3300000 + 3500000 / 12) / 1000) * 1000 * RATES[YEAR].pension / 10) * 10 - Math.floor(3300000 * RATES[YEAR].pension / 10) * 10 && b.pensionYear === b.pensionMonthly * 12, '국민연금 다음 해 기준소득월액 증가분');
  ok(BN.bonusWithholding({ monthly: 3500000, nontax: 200000, bonus: 0, months: 12 }).tax === 0 && BN.bonusWithholding({ monthly: 3500000, nontax: 200000, bonus: 0 }).net === 0, '상여 0이면 0');
}
/* 건강보험 피부양자 자격 — 시행규칙 별표 1·별표 1의2. 기준액 '이하'는 딱 그 금액까지 충족, 1원이라도 넘으면 불충족 */
{
  const d = (o) => DP2.dependent({ relation: 'parent', together: true, ...o });
  ok(DP2.DEP_INCOME_LIMIT === 20000000 && DP2.DEP_FINANCE_FLOOR === 10000000 && DP2.DEP_BUSINESS_LIMIT === 5000000 && DP2.DEP_PROPERTY_LOW === 540000000 && DP2.DEP_PROPERTY_HIGH === 900000000 && DP2.DEP_PROPERTY_MID_INCOME === 10000000 && DP2.DEP_PROPERTY_SIBLING === 180000000, '피부양자 기준액 상수');
  /* 소득 합계 2,000만원 */
  ok(d({ pension: 20000000 }).verdict === 'pass' && d({ pension: 20000000 }).income.margin === 0, '피부양자 소득 정확히 2,000만원 → 충족');
  ok(d({ pension: 20000001 }).verdict === 'fail' && d({ pension: 20000001 }).fails.join() === 'income' && d({ pension: 20000001 }).income.margin === -1, '피부양자 소득 2,000만 1원 → 불충족');
  ok(d({ pension: 12000000, wage: 8000000 }).income.total === 20000000 && d({ pension: 12000000, wage: 8000000 }).income.ok, '피부양자 연금 + 근로 전액 합산');
  /* 이자·배당 1,000만원 */
  ok(d({ pension: 15000000, finance: 10000000 }).income.total === 15000000 && d({ pension: 15000000, finance: 10000000 }).verdict === 'pass', '피부양자 금융소득 정확히 1,000만원 → 합산 제외');
  ok(d({ pension: 15000000, finance: 10000001 }).income.total === 25000001 && d({ pension: 15000000, finance: 10000001 }).verdict === 'fail', '피부양자 금융소득 1,000만 1원 → 전액 합산');
  ok(d({ finance: 20000000 }).verdict === 'pass' && d({ finance: 20000001 }).verdict === 'fail', '피부양자 금융소득만 2,000만원 경계');
  /* 사업소득 */
  ok(d({ business: 1, bizReg: true }).verdict === 'fail' && d({ business: 1, bizReg: true }).income.bizCase === 'registered', '피부양자 사업자등록 + 사업소득 1원 → 불충족');
  ok(d({ business: 0, bizReg: true }).verdict === 'pass', '피부양자 사업자등록만 있고 소득 0 → 충족');
  ok(d({ business: 5000000 }).verdict === 'pass' && d({ business: 5000000 }).income.bizMargin === 0 && d({ business: 5000001 }).verdict === 'fail', '피부양자 미등록 사업소득 500만원 경계');
  ok(d({ business: 3000000, rental: true }).verdict === 'fail' && d({ business: 3000000, rental: true }).income.bizCase === 'rental', '피부양자 주택임대소득은 미등록 예외 없음');
  ok(d({ business: 5000000, bizReg: true, disabled: true }).verdict === 'pass' && d({ business: 5000001, bizReg: true, disabled: true }).verdict === 'fail' && d({ business: 3000000, rental: true, disabled: true }).verdict === 'pass', '피부양자 장애인·상이자는 등록 여부와 무관하게 500만원');
  ok(d({ spouseOver: true }).verdict === 'fail' && d({ spouseOver: true }).fails.join() === 'income', '피부양자 기혼자는 부부 모두 소득요건');
  ok(DP2.dependent({ relation: 'spouse', spouseOver: true }).verdict === 'pass', '피부양자 직장가입자의 배우자에게는 부부 조건을 묻지 않음');
  /* 재산 */
  ok(d({ property: 540000000, pension: 20000000 }).verdict === 'pass' && d({ property: 540000000 }).property.case === 'low' && d({ property: 540000000 }).property.margin === 0, '피부양자 재산 정확히 5.4억 → 소득 2,000만원까지');
  ok(d({ property: 540000001, pension: 10000000 }).verdict === 'pass' && d({ property: 540000001, pension: 10000001 }).verdict === 'fail' && d({ property: 540000001, pension: 10000001 }).fails.join() === 'property', '피부양자 재산 5.4억 1원 → 소득 1,000만원 경계');
  ok(d({ property: 900000000, pension: 10000000 }).verdict === 'pass' && d({ property: 900000000 }).property.case === 'mid' && d({ property: 900000001 }).verdict === 'fail' && d({ property: 900000001 }).property.case === 'high', '피부양자 재산 9억 경계');
  ok(d({ property: 700000000, pension: 9000000, finance: 10000000 }).verdict === 'pass' && d({ property: 700000000, pension: 9000000, finance: 10000001 }).verdict === 'fail', '피부양자 5.4억~9억 구간의 소득 1,000만원도 금융소득 규칙을 따름');
  const s = (o) => DP2.dependent({ relation: 'sibling', together: true, marital: 'single', ...o });
  ok(s({ age: 29, property: 180000000 }).verdict === 'check' && s({ age: 29, property: 180000001 }).verdict === 'fail' && s({ age: 29, property: 180000001 }).property.case === 'sibling', '피부양자 형제자매 재산 1.8억 경계');
  ok(s({ age: 30 }).verdict === 'fail' && s({ age: 30 }).fails.join() === 'support' && s({ age: 64 }).verdict === 'fail' && s({ age: 65 }).verdict === 'check' && s({ age: 29 }).verdict === 'check', '피부양자 형제자매 30세 미만·65세 이상 경계');
  ok(s({ age: 40, disabled: true }).verdict === 'check' && s({ age: 29, marital: 'married' }).verdict === 'fail', '피부양자 형제자매 장애인 인정 · 기혼 불인정');
  /* 부양요건 */
  const sp = (relation, together, marital) => DP2.supportTest({ relation, together, marital }).status;
  ok(sp('spouse', true) === 'pass' && sp('spouse', false) === 'pass', '부양요건 배우자');
  ok(sp('parent', true) === 'pass' && sp('parent', false) === 'check' && sp('spouseParent', false) === 'check' && sp('grandparent', true) === 'pass', '부양요건 부모·조부모');
  ok(sp('child', true, 'married') === 'pass' && sp('child', false, 'single') === 'pass' && sp('child', false, 'divorced') === 'check' && sp('child', false, 'married') === 'fail', '부양요건 자녀');
  ok(sp('childSpouse', true) === 'pass' && sp('childSpouse', false) === 'fail' && sp('spouseChild', false, 'single') === 'fail' && sp('spouseChild', true, 'single') === 'pass' && sp('spouseChild', true, 'married') === 'fail', '부양요건 사위·며느리 · 배우자의 자녀');
  ok(sp('grandchild', true, 'single') === 'check' && sp('grandchild', false, 'married') === 'fail', '부양요건 손자녀');
  ok(DP2.dependent({ relation: 'childSpouse', together: false, pension: 30000000, property: 1000000000 }).fails.join() === 'support,income,property', '피부양자 불충족 요건 모두 표시');
  ok(DP2.dependent().verdict === 'pass' && DP2.dependent({ pension: -5, property: 'x' }).income.total === 0, '피부양자 빈 입력·이상값');
}
/* 브라우저 엔진 묶음 = 서버 엔진 (같은 소스에서 생성되는지 확인) */
{
  const vm = await import('node:vm');
  const { makeBundle } = await import('./bundle.mjs');
  const ctx = { window: {} };
  vm.runInNewContext(makeBundle(200000), ctx);
  const B = ctx.window.Donpyo;
  ok(typeof B.netPay === 'function' && typeof B.annuityPayment === 'function' && typeof B.rank === 'function', '번들 함수 존재');
  let same = true;
  for (const a of [24000000, 42000000, 60000000, 130000000]) for (const d of [1, 3]) {
    if (B.netPay({ annual: a, dependents: d, nontax: 200000 }).net !== netPay({ annual: a, dependents: d, nontax: 200000 }).net) same = false;
  }
  ok(same, '번들 netPay = 서버 netPay');
  ok(B.annuityPayment(200000000, 0.045, 360) === L.annuityPayment(200000000, 0.045, 360), '번들 annuityPayment');
  ok(B.dsrLimit(50000000, 0.045, 360).principal === L.dsrLimit(50000000, 0.045, 360).principal, '번들 dsrLimit');
  ok(B.manwon(42000000) === '4,200만원', '번들 fmt');
  ok(B.yearEnd({ gross: 40000000, dependents: 1, creditCard: 20000000, checkCard: 5000000 }).determined === YE.yearEnd({ gross: 40000000, dependents: 1, creditCard: 20000000, checkCard: 5000000 }).determined, '번들 yearEnd = 서버 yearEnd');
  ok(B.severance(3500000, 5).amount === R.severance(3500000, 5).amount, '번들 severance');
  ok(B.subscriptionScore({ homelessYears: 10, family: 2, accountMonths: 180 }).total === 54 && B.subGrade(54).key === 'mid', '번들 subscriptionScore');
  ok(B.parentalLeave({ wage: 3000000, months: 12 }).total === PL.parentalLeave({ wage: 3000000, months: 12 }).total && B.babyBenefits('2025-03-15', 1, '2026-09-08').total24 === 22400000, '번들 parentalLeave · babyBenefits');
  ok(B.electricBill(300).total === EL.electricBill(300).total && B.electricBill(1100, { season: 'summer' }).total === 375870, '번들 electricBill');
  ok(B.eitc({ type: 'one', wage: 15000000, children: 1 }).total === 3691660 && B.pension({ avgIncome: 3000000, years: 20 }).monthly === 665800 && B.eitc({ type: 'dual', wage: 20000000 }).work === EI.eitc({ type: 'dual', wage: 20000000 }).work && B.nhisEmployee(200000000).health === 9183480, '번들 eitc · pension · nhis 상한');
  ok(B.capitalGains({ sale: 1500000000, cost: 900000000, expense: 30000000, holdYears: 5, liveYears: 5, oneHouse: true }).total === 11061600 && B.carCost({ price: 30000000 }).monthly === 890187 && B.carTax(1598).total === 290836, '번들 capitalGains · carCost · carTax');
  ok(B.annualDays(5) === 17 && B.annualPay(3000000, 10).total === AN.annualPay(3000000, 10).total && B.prorated('2025-07-01').days1 === 7.6 && B.annualByFiscal('2024-07-01', 2028).days === 16, '번들 annualDays · annualPay · prorated');
  ok(B.withholding(3000000).net === FR.withholding(3000000).net && B.withholding(3000000, 'other').net === 2736000 && B.grossUp(2901000).gross === 3000000 && Object.keys(B.FREE_TYPES).join() === 'business,business27,other' && B.withholding(3000000, 'business27').net === 2934000 && Object.keys(B.TYPES).join() === 'single,one,dual', '번들 withholding · grossUp — 기타소득 TYPES 가 근로장려금 TYPES 를 덮지 않음');
  ok(B.nhisEmployee(3000000).employee === NH.employee(3000000).employee && B.nhisLocal({ income: 30000000 }).total === 203360 && B.propertyPoints(300000000) === 586 && B.POINT_VALUE === 211.5, '번들 nhisEmployee · nhisLocal · propertyPoints');
  ok(B.jongbu(2000000000).total === 2275200 && B.jongbu(3000000000, { age: 70, years: 10 }).total === JB.jongbu(3000000000, { age: 70, years: 10 }).total && B.propertyTax(1500000000).total === 3429000, '번들 jongbu · propertyTax');
  ok(B.bonusWithholding({ monthly: 3500000, nontax: 200000, bonus: 3500000, months: 12 }).tax === 410760 && B.bonusWithholding({ monthly: 3500000, nontax: 200000, bonus: 3500000, months: 12 }).net === 2874320 && B.BONUS_LAW === '소득세법 시행령 제146조', '번들 bonusWithholding');
  ok(B.giftTax(100000000, 'child').tax === GT.giftTax(100000000, 'child').tax && B.giftTax(300000000, 'child', { prior: 50000000, marriage: true }).tax === GT.giftTax(300000000, 'child', { prior: 50000000, marriage: true }).tax && B.giftTax(200000000, 'grandchild').tax === GT.giftTax(200000000, 'grandchild').tax && B.freeLimit('relative') === 10000000 && B.GIFT_RELATIONS.spouse.deduction === 600000000, '번들 giftTax · freeLimit (증여세 계산기)');
}

/* 2026-11-28 해외주식 양도세 · 기준 중위소득 */
{
  ok(OSX.overseasTax(10000000).total === 1650000 && OSX.overseasTax(2500000).total === 0 && OSX.overseasTax(-3000000).total === 0, '해외주식 — 1,000만 → 165만, 250만 이하 0');
  const p = OSX.overseasPlan(10000000, 3000000); ok(p.saveByLoss === 660000 && p.needLoss === 7500000, '해외주식 — 손실 300만 정리 66만 절세');
  const q = OSX.overseasPlan(1000000, 0, 2000000); ok(q.now.room === 1500000 && q.harvestTax === 110000, '해외주식 — 남은 공제 150만, 200만 확정하면 50만 초과분 11만');
  const OFF = { 2027: { living: [875533, 1433806, 1829789, 2217563, 2580166, 2921344], medical: [1094417, 1792258, 2287236, 2771954, 3225208, 3651680], housing: [1313300, 2150710, 2744684, 3326345, 3870249, 4382016], edu: [1368021, 2240323, 2859046, 3464943, 4031510, 4564601] },
    2026: { living: [820556, 1343773, 1714892, 2078316, 2418150, 2737905], medical: [1025695, 1679717, 2143614, 2597895, 3022688, 3422381], housing: [1230834, 2015660, 2572337, 3117474, 3627225, 4106857], edu: [1282119, 2099646, 2679518, 3247369, 3778360, 4277976] } };
  let bad = 0; for (const y of [2026, 2027]) for (const b of MDX.BENEFITS) for (let n = 1; n <= 6; n++) if (MDX.pctAmount(y, n, b.pct) !== OFF[y][b.key][n - 1]) bad++;
  ok(bad === 0, '중위소득 — 급여별 선정기준 48개가 복지부 보도자료(2026-07-28)와 일치', bad);
  ok(MDX.medianCheck(4000000, 4).pct === 57.7 && MDX.medianCheck(800000, 1).under.join() === 'living,medical,housing,edu', '중위소득 — % 계산·선정기준');
  const vm2 = await import('node:vm'); const { makeBundle: mb } = await import('./bundle.mjs'); const c2 = { window: {} }; vm2.runInNewContext(mb(200000), c2); const B2 = c2.window.Donpyo;
  const WSX = await import('../engine/wolse.mjs');
  const w45 = WSX.wolseCredit({ annual: 45000000, rent: 600000 }), w28 = WSX.wolseCredit({ annual: 28000000, rent: 600000 }), w85 = WSX.wolseCredit({ annual: 85000000, rent: 600000 }), w90 = WSX.wolseCredit({ annual: 45000000, rent: 900000 });
  ok(w45.max === 1224000 && w45.save === 1346400 && w28.save < w28.maxWithLocal && w28.capped && !w85.eligible && w85.save === 0 && w90.counted === 10000000, '월세 — 17%·결정세액 한도·8천만 초과·1,000만 한도', JSON.stringify([w45.save, w28.save, w90.counted]));
  ok(B2.wolseCredit({ annual: 45000000, rent: 600000 }).save === w45.save, '번들 wolseCredit');
  ok(B2.overseasTax(10000000).total === 1650000 && B2.pctAmount(2027, 4, 32) === 2217563 && B2.medianCheck(4000000, 4).pct === 57.7, '번들 overseasTax · pctAmount · medianCheck');
}

/* 2026-12-26 연봉 허브(올해·다음 해 비교)와 실업급여 허브 계산기 — 브라우저 엔진 값이 서버 표와 같은지, 달라지는 공제 항목은 무엇인지 */
{
  const vm3 = await import('node:vm'); const { makeBundle: mb3 } = await import('./bundle.mjs'); const { dailyBenefit, benefitDays } = await import('../engine/unemploy.mjs');
  const c3 = { window: {} }; vm3.runInNewContext(mb3(200000), c3); const B3 = c3.window.Donpyo;
  let same3 = true; for (const m of [100, 200, 300, 450, 600]) for (const y of [2026, 2027]) if (B3.dailyBenefit(m * 10000, y).daily !== dailyBenefit(m * 10000, y).daily) same3 = false;
  ok(same3 && B3.benefitDays(3) === benefitDays(3) && B3.benefitDays(10, true) === 270, '실업급여 — 브라우저 엔진 = 서버 엔진');
  const o3 = { monthly: 3500000, nontax: 200000 }, a3 = B3.netPay({ ...o3, year: 2026 }), b3 = B3.netPay({ ...o3, year: 2027 });
  ok(b3.pension - a3.pension === 8250 && b3.care > a3.care && b3.health === a3.health && b3.employment - a3.employment === 3300 && b3.taxTotal === a3.taxTotal && b3.net === netPay({ ...o3, year: 2027 }).net, '2026→2027 — 국민연금·고용보험·장기요양이 오름', b3.net - a3.net);
  ok(B3.unitHint(3500000, 100000, 350) === '만원 단위로 넣어 주세요. 350만원이면 350' && B3.unitHint(350, 100000, 350) === '' && B3.unitHint(0, 100000, 350) === '', '만원 칸에 원 단위로 넣으면 안내');
}

/* 2026-12-26 상속세 계산기·신고 기한 — 브라우저 엔진 = 서버 엔진, 기한은 말일 기준 3·6개월에 쉬는 날이면 다음 날 */
{
  const vm4 = await import('node:vm'); const { makeBundle: mb4 } = await import('./bundle.mjs');
  const c4 = { window: {} }; vm4.runInNewContext(mb4(200000), c4); const B4 = c4.window.Donpyo;
  let bad = 0; for (const k of Object.keys(IH.CASES)) for (const e of [3, 5, 9.9, 10, 12.5, 20, 50, 100]) for (const x of [{}, { debts: 1e8, financial: 2e8 }, { spouseActual: 0 }]) if (JSON.stringify(B4.inheritTax(e * 1e8, { ...IH.CASES[k], ...x })) !== JSON.stringify(IH.inheritTax(e * 1e8, { ...IH.CASES[k], ...x }))) bad++;
  ok(bad === 0, '번들 inheritTax = 서버 inheritTax (120가지)', bad);
  const due = (d, m) => GT.filingDue(d, m)?.due;
  ok(due('2026-12-26', 3) === '2027-03-31' && due('2026-12-26', 6) === '2027-06-30' && due('2026-11-05', 3) === '2027-03-02' && due('2026-08-31', 6) === '2027-03-02' && due('2025-11-30', 3) === '2026-03-03' && due('2026-10-01', 3) === '2027-02-01', '신고 기한 — 말일 기준, 주말·삼일절·대체공휴일이면 다음 날', JSON.stringify([due('2026-11-05', 3), due('2025-11-30', 3), due('2026-10-01', 3)]));
  ok(GT.filingDue('', 3) === null && GT.filingDue('0026-01-01', 3) === null && B4.filingDue('2026-12-26', 3).text === '2027년 3월 31일(수)', '신고 기한 — 빈 값·이상한 해는 null');
}

/* 2026-12-26 생활 계산기 — 퍼센트·평수·중도상환수수료·더치페이 */
{
  const PC = await import('../engine/percent.mjs'), PY = await import('../engine/pyeong.mjs'), PP = await import('../engine/prepay.mjs'), SP = await import('../engine/split.mjs');
  ok(PC.pctOf(50000, 15) === 7500 && PC.pctOf(3000000, 3.3) === 99000 && PC.pctOf(1.1, 10) === 0.11, '퍼센트 — A의 B%');
  ok(PC.ratioOf(30, 120) === 25 && PC.ratioOf(1, 0) === null && PC.changeRate(80000, 60000) === -25 && PC.changeRate(-100, -50) === 50 && PC.changeRate(0, 5) === null, '퍼센트 — 비율·증감률, 0으로 나누기');
  const d = PC.discount(59000, 30, 10); ok(d.mid === 41300 && d.pay === 37170 && d.cut === 21830 && d.rate === 37 && PC.discount(100, 20, 10).rate === 28 && PC.discount(10000, 100).pay === 0, '할인 — 추가 할인은 깎인 값에');
  ok(PC.originalPrice(41300, 30) === 59000 && PC.originalPrice(1000, 100) === null, '원래 가격');
  let vbad = 0; for (let a = 1; a < 50000; a += 7) { const x = PC.vatSplit(a, true); if (x.supply + x.vat !== a || Math.abs(x.supply * 0.1 - x.vat) > 1) vbad++; }
  ok(vbad === 0 && PC.vatSplit(110000, true).vat === 10000 && PC.vatSplit(100000, false).total === 110000, '부가세 — 포함·별도, 합이 맞음', vbad);
  ok(PC.dec(0.1 + 0.2) === '0.3' && PC.dec(-0) === '0' && PC.dec(1234567.891) === '1,234,567.89', '숫자 읽기·쓰기');
  let ask = 0; for (const m of Object.keys(PC.PERCENT_MODES)) { for (const e of PC.PERCENT_MODES[m].ex) if (/NaN|undefined|Infinity/.test(JSON.stringify(PC.percentView(m, e)))) ask++; if (!PC.percentView(m, [null, null, null]).ask) ask++; }
  ok(ask === 0 && PC.percentView('ratio', [1, 0]).ask && PC.percentView('off', [100, 120]).ask && PC.percentView('back', [100, 100]).ask, '퍼센트 화면 문구 — 빈 값·틀린 값은 안내', ask);

  ok(near(PY.PYEONG, 3.305785, 1e-6) && near(PY.toPyeong(84), 25.41, 1e-9) && near(PY.toM2(PY.toPyeong(59)), 59, 1e-9) && near(PY.toM2(121), 400, 1e-9), '평 ↔ ㎡');
  ok(PY.APT_SIZES.map((x) => PY.aptSize(x).type).join() === '24,30,34,41,46' && PY.aptSize(84).supply === 112, '전용률 75%일 때 평형');
  ok(near(PY.exclusive(84, 112, 800000000).perSupply, 23612750, 5) && PY.exclusive(84, 60) === null && PY.exclusive(0, 60) === null, '전용률·평당 가격');
  ok([[84, 59], [59, 114], [0.01, 59], [1e8, 59], [59, 59]].every(([a, b]) => !/NaN|Infinity|=\"-/.test(PY.sizeSvg(a, b))), '크기 그림 — 작은 값·큰 값');

  const o = { amount: 50000000, rate: 0.0056, start: '2025-01-15', date: '2026-01-15', loanRate: 0.045, altRate: 0.02 };
  const f = PP.prepayFee(o); ok(f.total === 1095 && f.left === 730 && f.fee === 186666 && f.end === '2028-01-15', '중도상환수수료 — 3년 중 2년 남음', JSON.stringify(f));
  ok(PP.prepayFee({ ...o, date: '2025-01-15' }).fee === 280000 && PP.prepayFee({ ...o, date: '2028-01-15' }).fee === 0 && PP.prepayFee({ ...o, date: '2030-01-01' }).fee === 0 && PP.prepayFee({ ...o, date: '2025-01-14' }) === null && PP.prepayFee({ ...o, start: '2025-02-30' }) === null, '중도상환수수료 — 첫날 전액, 3년 뒤 0원, 틀린 날짜');
  ok(PP.prepayFee({ ...o, free: 5000000 }).fee === 168000 && PP.prepayFee({ ...o, free: 60000000 }).fee === 0 && PP.addMonths('2024-02-29', 36) === '2027-02-28' && PP.addMonths('2026-12-26', -12) === '2025-12-26' && PP.addMonths('2026-01-31', 1) === '2026-02-28', '면제 한도·말일');
  const c = PP.prepayCompare(o); ok(c.interest === 4500000 && c.alt === 2000000 && c.keepCost === 2500000 && c.gain === 2500000 - 186666 && PP.prepayCompare({ ...o, loanRate: 0.02 }).gain === -186666, '지금 갚기 vs 기다리기', JSON.stringify(c));
  ok(near(PP.prepayCompare({ ...o, loanRate: 0.02 + c.breakEven }).gain, 0, 2) && near(c.breakEven, 0.0056 / 3, 1e-6), '손익이 같아지는 금리 차 = 수수료율 ÷ 3년');
  const tl = PP.prepayTimeline(o); ok(tl.length === 5 && tl[0].cost === 0 && tl[4].fee === 0 && tl[4].date === '2028-01-15' && tl[4].cost === 2500000, '갚는 날 미루기 표');

  const s1 = SP.settle({ people: 4, items: [{ amount: 120000, payer: 0, share: [0, 1, 2, 3] }, { amount: 48000, payer: 1, share: [0, 1, 2] }] });
  ok(s1.total === 168000 && s1.owed.join() === '46000,46000,46000,30000' && s1.balance.join() === '74000,2000,-46000,-30000' && s1.transfers.length === 3, '더치페이 — 술 안 마신 사람', JSON.stringify(s1));
  const s2 = SP.settle({ people: 3, items: [{ amount: 100000, payer: 0, share: [0, 1, 2] }], unit: 100 }); ok(s2.transfers.every((t) => t.amount % 100 === 0) && s2.balance.reduce((a, b) => a + b, 0) === 0 && s2.transfers.length === 2, '더치페이 — 100원 단위');
  ok(SP.fewest([-10, 10, -7, 7, -3, 3]).length === 3 && SP.fewest([-5, -5, 4, 6, -8, 8]).length === 4 && SP.fewest([0, 0]).length === 0, '더치페이 — 합이 0인 묶음을 찾아 가장 적은 횟수');
  /* 무작위 400번: 잔액이 맞고, 한 단위 넘게 어긋나지 않고, 횟수가 완전 탐색의 최솟값과 같다 */
  let seed = 7; const rnd = (k) => (seed = seed * 48271 % 2147483647) % k;
  const brute = (b) => { b = b.filter((x) => x); if (!b.length) return 0; let m = 99; for (let j = 1; j < b.length; j++) if (b[0] * b[j] < 0) { const r = b.slice(1); r[j - 1] += b[0]; m = Math.min(m, 1 + brute(r)); } return m; };
  let sbad = 0; for (let q = 0; q < 400; q++) {
    const n = 2 + rnd(5), unit = [1, 100, 1000][rnd(3)], items = Array.from({ length: 1 + rnd(4) }, () => { const sh = Array.from({ length: n }, (_, i) => i).filter(() => rnd(3)); return { amount: rnd(40) * 1000 + rnd(2) * 70, payer: rnd(n), share: sh }; });
    const r = SP.settle({ people: n, items, unit }), left = r.balance.slice(); for (const t of r.transfers) { left[t.from] += t.amount; left[t.to] -= t.amount; if (!(t.amount > 0) || t.amount % unit) sbad++; }
    const exact = Array(n).fill(0); for (const it of items) if (it.share.length) for (const i of it.share) exact[i] += it.amount / it.share.length;
    if (left.some((x) => x !== 0) || r.owed.some((x, i) => Math.abs(x - exact[i]) >= unit + 1e-6) || r.owed.reduce((a, b) => a + b, 0) !== r.total || r.transfers.length !== brute(r.balance)) sbad++;
  }
  ok(sbad === 0, '더치페이 — 무작위 400번: 합·단위·최소 횟수', sbad);
  const big = SP.settle({ people: 15, items: Array.from({ length: 20 }, (_, k) => ({ amount: 99999999, payer: k % 15, share: Array.from({ length: 15 }, (_, i) => i).filter((i) => (i + k) % 7) })) }); ok(big.owed.reduce((a, b) => a + b, 0) === big.total && big.transfers.length <= 14, '더치페이 — 15명·20건·큰 금액');

  const vm5 = await import('node:vm'); const { makeBundle: mb5 } = await import('./bundle.mjs'); const c5 = { window: {} }; vm5.runInNewContext(mb5(200000), c5); const B5 = c5.window.Donpyo, J = JSON.stringify;
  ok(J(B5.percentView('off', [59000, 30, 10])) === J(PC.percentView('off', [59000, 30, 10])) && B5.toPyeong(84) === PY.toPyeong(84) && B5.sizeSvg(84, 59) === PY.sizeSvg(84, 59) && J(B5.prepayCompare(o)) === J(c) && J(B5.settle({ people: 3, items: [{ amount: 100000, payer: 0, share: [0, 1, 2] }], unit: 100 })) === J(s2), '번들 percentView · toPyeong · prepayCompare · settle');
}

/* 2026-12-26 1월에 찾는 것 — 공무원 봉급·물가·자동차세 연납·카드 문턱 */
{
  const GP = await import('../engine/govpay.mjs'), { GOV } = await import('../data/govpay.mjs'), IF = await import('../engine/inflation.mjs'), { CPI_INDEX, CPI_NOW } = await import('../data/cpi.mjs');
  /* 봉급표 — 인사혁신처 표의 첫·끝 칸과 중간 칸을 원문에서 따로 읽어 대조 */
  const pay = [['g9', 1, 2133000], ['g9', 5, 2226100], ['g8', 6, 2412900], ['g7', 7, 2798700], ['g6', 7, 3101500], ['p1', 31, 3869200], ['p4', 31, 4954300], ['p5', 32, 5372500], ['teacher', 1, 2041500], ['teacher', 21, 3600700], ['teacher', 40, 6205700], ['hasa', 3, 2175600], ['wonsa', 1, 3568100], ['junwi', 27, 5692900], ['soryeong', 2, 3536000]];
  ok(pay.every(([g, s, v]) => GP.govBase(g, s) === v), '공무원 봉급표 — 원문 15칸', pay.filter(([g, s, v]) => GP.govBase(g, s) !== v).join());
  ok(Object.values(GOV.rows).every((r) => r[2].every((v, i, a) => Number.isInteger(v) && (!i || v > a[i - 1]))) && Object.values(GOV.jobs).flatMap((j) => j.grades).every((g) => GOV.rows[g]) && RATES[GOV.year] && (!GOV.next || RATES[GOV.next.year]), '봉급표 — 호봉이 오르면 봉급도 오름, 그해 요율이 있음');
  const a = GP.govPay({ grade: 'g9', step: 1 });
  ok(a.gross === 2133000 + 175000 + 160000 + 30000 && a.holiday === 1279800 && a.bonus === 213300 && a.annual === a.gross * 12 + 2 * (1279800 + 213300), '9급 1호봉 — 매달 받는 돈과 1년 합계', a.annual);
  ok(a.pension === Math.floor(Math.round((2338000 * 12 + 2 * 1493100) / 12) * 0.09 / 10) * 10 && a.tax + a.local === incomeTax(2338000, 1, 0).total && a.net === a.gross - a.pension - a.health - a.care - a.tax - a.local, '9급 1호봉 — 기여금 9%, 소득세는 간이세액표', JSON.stringify(a));
  const tc = GP.govPay({ grade: 'teacher', step: 9, homeroom: true, head: true }), ar = GP.govPay({ grade: 'hasa', step: 1 });
  ok(tc.teach === 600000 && tc.assist === 0 && tc.years === 0 && ar.pensionRate === 0.07 && ar.assist === 165000 && GP.govPay({ grade: 'hasa', step: 1, next: true }).assist === 175000, '교사 수당·군인연금 7%·하사 직급보조비');
  ok([[0, 0.1, 30000], [2, 0.2, 30000], [5, 0.25, 50000], [9, 0.45, 50000], [10, 0.5, 60000], [19, 0.5, 80000], [20, 0.5, 110000], [25, 0.5, 130000]].every(([y, b, e]) => { const x = GP.govPay({ grade: 'g7', step: 1, years: y }); return x.bonus === Math.round(2317100 * b) && x.extra === e; }) && GP.govPay({ grade: 'jungsa', step: 1, years: 5 }).extra === 40000, '정근수당·가산금 — 별표 2 경계');
  ok(GP.govPay({ grade: 'g9', step: 1, spouse: true, kids: 4 }).family === 40000 + 50000 + 80000 + 240000 && GP.govPay({ grade: 'g9', step: 999 }).step === 31 && GP.govPay({ grade: 'g9', step: -5 }).step === 1, '가족수당·호봉 범위 밖');
  let gbad = 0; for (const g of Object.keys(GOV.rows)) for (let s = 1; s <= GP.govSteps(g); s++) { const x = GP.govPay({ grade: g, step: s }), y = GP.govPay({ grade: g, step: s, next: true }); if (!(x.net > 0 && x.net < x.gross && y.net > x.net)) gbad++; } ok(gbad === 0, '모든 급수·호봉 — 실수령이 세전보다 적고 예상액이 더 많음', gbad);
  if (GOV.next) ok(GP.govPay({ grade: 'g9', step: 1, next: true }).base === 2258800 && GP.govPay({ grade: 'g9', step: 2, next: true }).base === 2258800 && GP.govPay({ grade: 'g9', step: 5, next: true }).base === Math.round(22261 * 1.039) * 100 && Object.keys(GOV.rows).every((g) => Array.from({ length: GP.govSteps(g) - 1 }, (_, i) => GP.govPay({ grade: g, step: i + 2, next: true }).base >= GP.govPay({ grade: g, step: i + 1, next: true }).base).every(Boolean)) && GP.govPay({ grade: 'g6', step: 1, next: true }).base === Math.round(23895 * 1.039) * 100, '예상 봉급 — 7~9급 1호봉 5.9%, 나머지 3.9%, 100원 단위');

  const m = IF.priceMove(1000000, 2000, 'now');
  ok(near(m.value, 1000000 * 103.36 / 54.158, 1e-6) && IF.priceText(m.value) === '191만원' && m.span === 26 && IF.priceMove(1, 1964, 'now') === null && IF.priceMove(100, 2010, 2010).change === 0, '물가 — 2000년의 100만원', m.value);
  ok(IF.cpiYears().length === 61 && CPI_INDEX[2025] === 100 && near(CPI_INDEX[2022] / CPI_INDEX[2021] - 1, 0.051, 0.0005) && near(CPI_INDEX[1998] / CPI_INDEX[1997] - 1, 0.075, 0.0005) && CPI_NOW.value > 100, '물가지수 — 61년치, 발표된 등락률(2022년 5.1%, 1998년 7.5%)과 같음');
  ok(IF.cpiYears().every((y) => !/NaN|undefined/.test(IF.cpiSvg(y, 'now') + IF.cpiSvg('now', y))), '물가 그림');

  const t = CT.carTax(1999, { year: 2027 });
  ok([1, 3, 6, 9].map((k) => CT.carPrepay(t, k).cut).join() === '23779,19579,12993,6496' && CT.carPrepay(t, 9).pay === 259870 - 6496 && CT.carPrepay(t, 1).pay === 519740 - 23779, '연납 — 지방세법 제128조제3항 식 네 가지', [1, 3, 6, 9].map((k) => CT.carPrepay(t, k).cut).join());
  const late = CT.carTax(1999, { year: 2027, age: 4, late: true });
  ok(late.tax === 369815 && late.total === 480759 && late.second === 233883 && CT.carTax(1999, { age: 20, late: true }).tax === CT.carTax(1999, { age: 20 }).tax && CT.carPrepay(CT.carTax(1999, { year: 2028 }), 1).cut === 0, '7~12월 등록 — 상반기만 차령 한 해 적게', JSON.stringify(late));

  const P = YE.cardPlan(39600000, 15000000, 5000000);
  ok(P.th === 9900000 && P.left === 0 && P.ded === 2265000 && P.moreCheck === 2450000 && P.moreCredit === 4900000, '카드 — 문턱을 넘긴 뒤 한도까지', JSON.stringify(P));
  const P2 = YE.cardPlan(39600000, 5000000, 0), P3 = YE.cardPlan(39600000, 5000000, 4900000 + P2.cap / 0.3);
  ok(P2.left === 4900000 && P2.ded === 0 && P2.moreCheck === 14900000 && P2.moreCredit === 24900000 && P3.moreCheck === 0 && P3.ded === P3.cap && YE.cardPlan(39600000, 0, 0).left === 9900000, '카드 — 문턱 아래·한도 도달', JSON.stringify([P2, P3]));

  const vm6 = await import('node:vm'); const { makeBundle: mb6 } = await import('./bundle.mjs'); const c6 = { window: {} }; vm6.runInNewContext(mb6(200000), c6); const B6 = c6.window.Donpyo, J = JSON.stringify;
  ok(J(B6.govPay({ grade: 'teacher', step: 40, years: 31, next: true })) === J(GP.govPay({ grade: 'teacher', step: 40, years: 31, next: true })) && J(B6.priceMove(5, 1970, 2020)) === J(IF.priceMove(5, 1970, 2020)) && B6.cpiSvg(1970, 'now') === IF.cpiSvg(1970, 'now') && J(B6.carPrepay(t, 3)) === J(CT.carPrepay(t, 3)) && J(B6.cardPlan(39600000, 5000000, 0)) === J(P2), '번들 govPay · priceMove · carPrepay · cardPlan');
}

/* 2026-12-26 청년미래적금 · 장병내일준비적금 · 카드 할부 */
{
  const YS = await import('../engine/youth.mjs'), AR = await import('../engine/army.mjs'), IS = await import('../engine/installment.mjs'), { YOUTH, ARMY } = await import('../data/savings-gov.mjs'), { CARD_FEE } = await import('../data/cardfee.mjs');
  /* 금융위원회 「2027회계연도 예산안」(2026.8.31) 별첨 — 만기수령금(만원)과 같은 값을 주는 보통 적금 금리 */
  const Y = (type, rate, monthly = 500000) => YS.youthSavings({ monthly, type, rate });
  const fsc = [['normal', 0.07, 2110, 13.2], ['plus', 0.07, 2285, 20.7], ['local', 0.07, 2479, 28.9], ['normal', 0.08, 2138, 14.4], ['plus', 0.08, 2313, 21.9], ['local', 0.08, 2507, 30.1]];
  ok(fsc.every(([t, r, v, s]) => near(Y(t, r).total / 10000, v, 1) && near(Y(t, r).same * 100, s, 0.1)), '청년미래적금 — 금융위 예시 6개와 1만원·0.1%p 안', fsc.map(([t, r]) => [Y(t, r).total, Y(t, r).same]).join(' / '));
  ok(Y('plus', 0.05).give === 75000 && Y('local', 0.05).contribution === 4500000 && Y('normal', 0.05, 9e9).monthly === YOUTH.limit && Y('normal', 0.05, 0).total === 0 && Y('normal', 0.05, 0).same === 0, '청년미래적금 — 기여금·한도·0원');
  ok(YS.plainSavings(500000, 36, 0.04).total === 18000000 + 1110000 - 170940, '보통 적금 — 15.4% 떼고');
  const C = (o) => YS.youthCheck({ age: 27, service: 0, job: 'none', income: 0, house: 'unknown', ...o });
  ok(C({}).ok && C({ age: 18 }).age === 'no' && C({ age: 19 }).age === 'yes' && C({ age: 34 }).age === 'yes' && C({ age: 35 }).age === 'no' && C({ age: 35, service: 24 }).age === 'yes' && C({ age: 36, service: 18 }).age === 'birthday' && C({ age: 40, service: 72 }).age === 'yes' && C({ age: 41, service: 200 }).age === 'no' && !C({ finance: true }).ok, '가입 나이 — 만 19~34세, 복무 기간은 6년까지 뺌');
  ok(C({ job: 'sme', income: 36000000, house: '150' }).type === 'plus' && C({ job: 'sme', income: 36000001, house: '150' }).why === 'income' && C({ job: 'sme', income: 60000000, first: true, house: '200' }).type === 'plus' && C({ job: 'sme', income: 30000000, house: '200' }).why === 'house' && C({ job: 'local', income: 30000000 }).type === 'local' && C({ job: 'local', income: 30000000 }).guess && C({ job: 'shop', income: 100000000, house: '150', first: true }).type === 'plus' && C({ job: 'shop', income: 100000001, first: true }).type === 'normal' && C({}).why === 'job', '유형 — 재직 3,600·첫 취업 6,000·매출 1억, 중위 150·200%');

  const a = AR.armySavings({ months: 18, monthly: 550000, rate: 0.05 });
  ok(a.principal === 9900000 && a.match === 9900000 && a.interest === 391875 && a.total === 20191875 && AR.armySavings({ months: 99, monthly: 9e9, rate: 0.05 }).principal === 24 * 550000 && AR.armySavings({ months: 0, monthly: 0, rate: 0 }).total === 0, '장병내일준비적금 — 넣은 돈의 100% + 단리', JSON.stringify(a));
  ok(Object.values(ARMY.banks).every((b) => b.length === ARMY.bands.length && b.every((v, i) => !i || v >= b[i - 1]) && b[4] === 5) && Object.keys(ARMY.banks).length === 14 && AR.armyRates(14).low === 4 && AR.armyRates(15).low === 5 && AR.armyRates(1).high === 4 && AR.armyRates(24).high === 5, '군 적금 금리 — 14개 은행, 15개월부터 모두 5%');

  const i = IS.installment(1000000, 12, 0.15);
  ok(i.fee === 81243 && near(i.fee, 1000000 * 0.15 / 12 * 13 / 2, 12) && i.first === 83337 + 12500 && i.rows.reduce((s, x) => s + x.principal, 0) === 1000000 && i.rows[11].left === 0 && i.rows.every((x, k) => !k || x.fee < i.rows[k - 1].fee), '카드 할부 — 원금균등, 잔액에만 수수료', JSON.stringify([i.fee, i.first, i.last]));
  let ib = 0; for (const p of [1, 7, 99999, 1290000, 1e9]) for (let n = 1; n <= 60; n++) for (const r of [0, 0.079, 0.1995]) { const x = IS.installment(p, n, r); if (x.rows.length !== n || x.rows[n - 1].left !== 0 || x.total !== p + x.fee || x.rows.reduce((s, y) => s + y.pay, 0) !== x.total || (n === 1 && x.fee)) ib++; } ok(ib === 0, '카드 할부 — 금액·개월·요율 900가지 합계', ib);
  ok(near(IS.revolving(1000000, 12, 0.17).left, 1000000 * 0.9 ** 12, 10) && near(IS.revolving(1000000, 12, 0.17).fee, 1000000 * 0.17 / 12 * (1 - 0.9 ** 12) / 0.1, 15) && CARD_FEE.every(([, lo, hi, rv]) => lo < hi && hi <= 20 && rv > lo && rv < 20), '리볼빙 — 매달 10%씩 갚을 때');

  const vm7 = await import('node:vm'), fs7 = await import('node:fs'); const { makeBundle: mb7 } = await import('./bundle.mjs'); const c7 = { window: {} }; vm7.runInNewContext(mb7(200000), c7); const B7 = c7.window.Donpyo, J = JSON.stringify;
  ok(J(B7.youthSavings({ monthly: 370000, type: 'local', rate: 0.063 })) === J(YS.youthSavings({ monthly: 370000, type: 'local', rate: 0.063 })) && J(B7.youthCheck({ age: 36, service: 18, job: 'sme', income: 1, house: '150' })) === J(YS.youthCheck({ age: 36, service: 18, job: 'sme', income: 1, house: '150' })) && J(B7.armySavings({ months: 20, monthly: 300000, rate: 0.05 })) === J(AR.armySavings({ months: 20, monthly: 300000, rate: 0.05 })) && J(B7.armyRates(8)) === J(AR.armyRates(8)) && J(B7.installment(1290000, 7, 0.123)) === J(IS.installment(1290000, 7, 0.123)) && J(B7.revolving(1290000, 12, 0.17)) === J(IS.revolving(1290000, 12, 0.17)), '번들 청년미래적금 · 군 적금 · 카드 할부');
  const src = (f) => fs7.readFileSync(new URL('../src/js/' + f, import.meta.url), 'utf8');
  ok(!/[?&][dn]=' \+/.test(src('live.js') + src('embed.js')) && !/searchParams\.set/.test(src('app.js')), '연봉 페이지 — 부양가족·식대를 주소에 싣지 않음');
}

/* 2026-12-26 숫자 칸 — 억·만·천을 읽는다 (engine/numin.mjs). 원 칸은 원, 만원 칸은 만원으로 */
{
  const { readNum, numIn, unitOf, valOf } = await import('../engine/numin.mjs'), fs8 = await import('node:fs'), vm8 = await import('node:vm'), { makeBundle: mb8, numinJs } = await import('./bundle.mjs');
  const same = (rows, base) => rows.filter(([s, v]) => numIn(s, base) !== v).map(([s, v]) => `${s}→${numIn(s, base)}(${v})`);
  const w = same([['1억', 1e8], ['5만', 50000], ['12만원', 120000], ['1억 2천', 1.2e8], ['1억2천만', 1.2e8], ['1억 2,000만원', 1.2e8], ['3억5000만', 3.5e8], ['3억 5천', 3.5e8], ['3.5억', 3.5e8], ['1억 500', 1.05e8], ['1억 2천 500', 1.25e8], ['1억 500원', 100000500], ['1.5천만', 1.5e7], ['3만 5천', 35000], ['3만5천원', 35000], ['5천', 5000], ['3천5백', 3500], ['백만원', 1e6], ['1조 2천억', 1.2e12], ['5만 500', 50500],
    ['1,234.5원', 1234.5], ['-3', -3], ['−5만', -50000], ['３０', 30], ['84㎡', 84], ['34평', 34], ['15%', 15], ['18개월', 18], ['₩9,000', 9000], ['0', 0], ['.5', 0.5], ['9'.repeat(400), 1e15]], 1);
  ok(!w.length, '원 칸 읽기', w.join(' '));
  const m = same([['8억', 80000], ['1억 2천', 12000], ['3억5000만', 35000], ['4200', 4200], ['4,200만원', 4200], ['4천', 4000], ['4천2백', 4200], ['5천만', 5000], ['50000000원', 5000], ['5만원', 5], ['1.5억', 15000], ['0.5', 0.5], ['1억 500', 10500]], 10000);
  ok(!m.length, '만원 칸 읽기 — 8억이면 80000', m.join(' '));
  ok(numIn('12', 1e8) === 12 && numIn('12억', 1e8) === 12 && numIn('12억 5천', 1e8) === 12.5 && numIn('5천만', 1e8) === 0.5, '억원 칸 읽기');
  ok(['abc', '5만5', '만', '억', '1억2억', '2천3천', '1.2.3', '2-3', '1e5', '오천만', '5만x', '천5만3억'].every((s) => readNum(s).bad && readNum(s).v === null) && ['', ' ', '-', '.', null, undefined].every((s) => !readNum(s).bad && readNum(s).v === null), '읽지 못하는 글자는 알리고, 빈 칸은 조용히');
  let lost = 0; for (let i = 0; i < 4000; i++) { const v = Math.floor(10 ** (i % 9) * (1 + (i * 7919 % 9000) / 1000)); const eok = Math.floor(v / 1e4), r = v % 1e4; const s = (eok ? eok + '억 ' : '') + (r ? r + '만' : ''); if (s && numIn(s, 10000) !== v) lost++; if (s && numIn(s, 1) !== v * 1e4) lost++; } ok(lost === 0, '억·만으로 적은 금액 4000개 되읽기', lost);
  const el = (text, value, mode = 'numeric') => ({ value, placeholder: '', closest: (q) => q === 'label' ? null : { textContent: text }, getAttribute: () => mode });
  ok(unitOf(el('만원', '')) === 10000 && valOf(el('만원', '8억')) === 80000 && valOf(el('개월', '18.7')) === 18 && valOf(el('%', '4.5', 'decimal')) === 4.5 && valOf(el('만원', '-5')) === 0 && valOf(el('원', 'x')) === 0, '칸 단위 읽기');
  /* 금액을 제각각 읽는 옛 방식이 다시 들어오지 않게 */
  const dir = new URL('../src/js/', import.meta.url), old = fs8.readdirSync(dir).filter((f) => /\.value\b(?! =)[^;]*replace\(\/\[\^0-9[.\-,\\]*\]\/g/.test(fs8.readFileSync(new URL(f, dir), 'utf8')));
  ok(!old.length, '모든 페이지가 같은 함수로 숫자를 읽음', old.join(' '));
  const c8 = { window: {} }; vm8.runInNewContext(numinJs() + mb8(200000), c8); ok(c8.window.Donpyo.numIn('1억 2천') === 1.2e8 && c8.window.donpyoNum.readNum('8억', 10000).v === 80000, '번들·app.js 의 숫자 읽기');
  const PP8 = await import('../engine/prepay.mjs'), { num: num8 } = await import('../engine/fmt.mjs');
  /* 중도상환 — 글과 표의 이자가 같고 -0 이 없다. 1,234만원은 전에 172,996 과 172,997 로 갈렸다 */
  let pb = 0; for (const man of [1, 777, 1234, 5000, 98765]) for (const [lr, ar] of [[0.045, 0.02115], [0.045, 0.05], [0.0381, 0.0381], [0, 0]]) { const o = { amount: man * 10000, rate: 0.0056, start: '2025-12-26', date: '2026-12-26', loanRate: lr, altRate: ar }, c = PP8.prepayCompare(o), t = PP8.prepayTimeline(o), z = t[t.length - 1]; if (c.keepCost !== z.cost || c.gain !== z.cost - c.fee || t.some((r) => Object.is(r.cost, -0) || num8(r.cost) === '-0' || num8(r.sum) === '-0')) pb++; }
  ok(pb === 0 && num8(-0) === '0' && num8(-0.4) === '0', '중도상환 — 글과 표가 같은 이자, -0 없음', pb);
  const S8 = (await import('../engine/split.mjs')).settle({ people: 3, items: [{ amount: 90000, payer: -1, share: [0, 1, 2] }, { amount: 30000, payer: 1, share: [0, 1, 2] }] });
  ok(S8.total === 30000 && S8.paid[0] === 0 && S8.transfers.every((x) => x.to === 1), '더치페이 — 낸 사람이 없는 항목은 아무에게도 넘기지 않음');
}

/* 2026-12-26 부가세(/vat/) · 중도 입사·퇴사 월급(/prorate/) */
{
  const VT = await import('../engine/vat.mjs'), PR = await import('../engine/prorate.mjs'), PC9 = await import('../engine/percent.mjs'), TX = await import('../engine/tax.mjs'), { VAT_TYPES } = VT;
  let vb = 0; for (let a = 1; a < 30000; a++) { const s = PC9.vatSplit(a, false), t = PC9.vatSplit(a, true); if (s.supply + s.vat !== s.total || PC9.vatSplit(s.total, true).supply !== a || t.supply + t.vat !== a) vb++; }
  ok(vb === 0 && PC9.vatSplit(VT.VAT_MAX, true).supply === 909090909091 && PC9.vatSplit(VT.VAT_MAX, false).vat === 1e11 && PC9.vatSplit(0, true).total === 0, '부가세 — 공급가액에서 합계로 갔다 와도 같음, 1조원', vb);
  const a = VT.vatYear({ sales: 60000000, card: 50000000, buy: 30000000, type: 'shop' });
  ok(a.simple.base === 900000 && a.simple.minus === 150000 && a.simple.credit === 650000 && a.simple.tax === 100000 && a.general.out === 5454545 && a.general.inn === 2727273 && a.general.tax === 2077270, '간이·일반과세자 한 해 부가세', JSON.stringify(a));
  ok(VT.vatYear({ sales: 47999999 }).simple.tax === 0 && VT.vatYear({ sales: 48000000 }).simple.tax === 720000 && !VT.vatYear({ sales: 103999999 }).simple.over && VT.vatYear({ sales: 104000000 }).simple.over && VT.vatYear({ sales: 48000000, type: 'rent' }).simple.over, '간이과세 — 4,800만원 미만 면제, 1억 400만원(임대 4,800만원)부터 일반');
  const big = VT.vatYear({ sales: 2e9, card: 2e9, buy: 0 }), back = VT.vatYear({ sales: 50000000, card: 50000000, buy: 90000000 });
  ok(big.general.credit === 10000000 && back.general.tax < 0 && back.general.credit === 0 && VT.vatYear({ sales: 50000000, card: 50000000, buy: 1e9 }).simple.tax === 0, '카드 공제 — 1,000만원까지, 환급에는 더하지 않음, 간이는 0원까지');
  ok(['shop', 'make', 'stay', 'build', 'etc', 'pro', 'rent'].map((k) => VAT_TYPES[k].rate * 100).join() === '15,20,25,30,30,40,40', '업종별 부가가치율(시행령 제111조)');
  const du = (d) => VT.vatDue(d).iso;
  ok(VT.vatDue('2026-12-26').iso === '2027-01-25' && VT.vatDue('2026-12-26').dow === '월' && du('2027-01-25') === '2027-01-25' && du('2027-01-26') === '2027-07-26' && du('2026-07-26') === '2026-07-27', '부가세 신고 기한 — 주말이면 월요일');

  const p = (pay, date, kind) => PR.prorate({ pay, date, kind });
  const m = p(2000000, '2015-11-16', 'out'); ok(m.calendar === 1066666 && m.worked === 16 && m.days === 30, '일할계산 — 고용노동부 답변의 예(200만 ÷ 30 × 16)', JSON.stringify(m));
  const j = p(3000000, '2027-01-11'); ok(j.worked === 21 && j.calendar === 2032258 && j.thirty === 2100000 && j.paid === 26 && j.paidWorked === 18 && j.byPaid === 2076923 && j.byHours === 2066985, '일할계산 — 네 가지 방법', JSON.stringify(j));
  ok(p(3000000, '2027-01-01').full && p(3000000, '2027-01-01').byHours === 3000000 && p(3000000, '2027-02-28', 'out').thirty === 3000000 && p(3000000, '2027-01-02').thirty === 3000000 && p(3000000, '2028-02-29', 'out').full, '한 달을 다 채우면 월급 그대로, 넘지 않음');
  ok(['', '2027-02-30', '2027-13-01', '1999-01-01', 'x', undefined].every((d) => p(3000000, d) === null), '일할계산 — 틀린 날짜');
  let pb9 = 0; for (let y = 2026; y < 2029; y++) for (let mm = 1; mm <= 12; mm++) for (let d = 2; d <= new Date(Date.UTC(y, mm, 0)).getUTCDate(); d++) { const iso = (x) => `${y}-${String(mm).padStart(2, '0')}-${String(x).padStart(2, '0')}`, i = p(3000000, iso(d)), o = p(3000000, iso(d - 1), 'out'); if (i.worked + o.worked !== i.days || i.paidWorked + o.paidWorked !== i.paid || Math.abs(i.calendar + o.calendar - 3000000) > 1) pb9++; }
  ok(pb9 === 0, '일할계산 — 나간 사람과 이어 들어온 사람을 더하면 한 달 치', pb9);
  const n1 = PR.prorateNet({ pay: 3000000, part: j.calendar, kind: 'in', y: 2027, d: 11 }), n2 = PR.prorateNet({ pay: 3000000, part: 3000000, kind: 'in', y: 2026, d: 1 }), n3 = PR.prorateNet({ pay: 3000000, part: 967741, kind: 'out', y: 2027, d: 10 });
  ok(n1.pension === 0 && n1.health === 0 && n1.employment === 20320 && n1.net === j.calendar - n1.off && n2.net === TX.netPay({ monthly: 3000000 }).net && n3.pension === 150000 && n3.tax === null && n3.employment === 9670, '손에 쥐는 돈 — 입사한 달은 보험료 없음, 1일 입사는 월급표와 같음, 퇴사한 달은 한 달 치', JSON.stringify([n1, n3]));

  const vm9 = await import('node:vm'), { makeBundle: mb9 } = await import('./bundle.mjs'), c9 = { window: {} }; vm9.runInNewContext(mb9(200000), c9); const B9 = c9.window.Donpyo, J9 = JSON.stringify, q = { sales: 87654321, card: 12345678, buy: 23456789, type: 'stay' };
  ok(J9(B9.vatYear(q)) === J9(VT.vatYear(q)) && J9(B9.vatText(B9.vatYear(q), 'stay')) === J9(VT.vatText(VT.vatYear(q), 'stay')) && J9(B9.prorateText(B9.prorate({ pay: 3210000, date: '2027-03-17', kind: 'out' }), 3210000)) === J9(PR.prorateText(p(3210000, '2027-03-17', 'out'), 3210000)) && J9(B9.prorateNet({ pay: 3000000, part: 2000000, kind: 'out', y: 2027, d: 9 })) === J9(PR.prorateNet({ pay: 3000000, part: 2000000, kind: 'out', y: 2027, d: 9 })), '번들 vatYear · prorate');
}

/* 알바 월급(engine/hourly.mjs, 2026-12-26) — 표(hourlyPage)와 같은 값, 직원 5명 이상 가산 */
{
  const { partTime: H } = await import('../engine/hourly.mjs'), vmh = await import('node:vm'), { makeBundle: mbh } = await import('./bundle.mjs'), ch = { window: {} };
  const a = H({ wage: 10320, day: 5, days: 5 }), b = H({ wage: 10320, day: 8, days: 5 }), c = H({ wage: 10320, day: 7, days: 2 });
  ok(a.weekly === 309600 && a.holiday === 51600 && b.holiday === 82560 && c.holiday === 0 && !H({ wage: 10320, day: 4, days: 3 }).insured && a.insured, '알바 주휴 — 주 25·40·14시간');
  const d = H({ wage: 10000, day: 10, days: 5, night: 2, five: true }), e = H({ wage: 10000, day: 8, days: 6, five: true });
  ok(d.over === 10 && d.overPay === 50000 && d.latePay === 50000 && d.holiday === 80000 && d.weekly === 680000 && e.over === 8 && e.overPay === 40000, '알바 연장·야간 50%');
  ok(H({ wage: 0, day: 5, days: 5 }) === null && H({ wage: 1, day: 25, days: 1 }) === null && H({ wage: 10000, day: 3, days: 5 }).holiday === 30000, '알바 — 틀린 값, 주 15시간은 받음');
  const { partCuts: C } = await import('../engine/hourly.mjs'), { netPay: NP } = await import('../engine/tax.mjs'), pc = (wage, day, days, year) => { const r = H({ wage, day, days }); return C(NP({ monthly: r.monthly, year }), r.monthHours, year); };
  const k1 = pc(20000, 4, 3, 2027), k2 = pc(10700, 7, 2, 2027), k3 = pc(20000, 4, 3, 2026), k4 = pc(10700, 8, 5, 2027), m4 = H({ wage: 10700, day: 8, days: 5 }).monthly;
  ok(!k1.social && k1.job && k1.off === 10420 && k2.social && !k2.job && k3.off === 0 && k4.social && k4.job && k4.off === NP({ monthly: m4, year: 2027 }).deductions, '알바 — 2027년부터 고용보험은 월 80만원', JSON.stringify([k1, k2, k3]));
  vmh.runInNewContext(mbh(200000), ch); ok(JSON.stringify(ch.window.Donpyo.partTime({ wage: 11111, day: 6.5, days: 4, night: 1, five: true })) === JSON.stringify(H({ wage: 11111, day: 6.5, days: 4, night: 1, five: true })), '알바 — 브라우저와 같은 값');
}

/* 4대보험·주휴수당·시급·복리(engine/work.mjs, 2026-12-27) */
{
  const K = await import('../engine/work.mjs'), TX = await import('../engine/tax.mjs'), HR = await import('../engine/hourly.mjs'), D5 = await import('../engine/deposit.mjs'), vmw = await import('node:vm'), { makeBundle: mbw } = await import('./bundle.mjs'), cw = { window: {} };
  const i = K.insuranceSplit({ pay: 3000000, nontax: 200000, year: 2027 });
  ok(i.pension === 140000 && i.me === i.company && i.me === TX.netPay({ monthly: 3000000, nontax: 200000, year: 2027 }).insurance && i.employment === 28000, '4대보험 — 내 몫·회사 몫', JSON.stringify([i.pension, i.me, i.company]));
  const w = K.wageConvert({ kind: 'hour', amount: 10320, day: 8, days: 5 }); ok(Math.round(w.monthPay) === 2156880, '시급 — 2026년 최저임금 월 2,156,880원(고시)', w.monthPay);
  let bad = 0; for (const [d, n] of [[8, 5], [5, 5], [7, 2], [4, 3], [10, 6]]) for (const h of [true, false]) for (const [k, f] of [['day', 'dayPay'], ['week', 'weekPay'], ['month', 'monthPay'], ['year', 'yearPay']]) { const a = K.wageConvert({ kind: 'hour', amount: 12345, day: d, days: n, holiday: h }), b = K.wageConvert({ kind: k, amount: a[f], day: d, days: n, holiday: h }); if (Math.abs(b.hour - 12345) > 1e-6) bad++; }
  ok(bad === 0, '시급 — 바꿨다 되돌리면 같음', bad);
  ok(K.wageConvert({ kind: 'hour', amount: 10000, day: 7, days: 2 }).rest === 0 && K.wageConvert({ kind: 'hour', amount: 10000, day: 5, days: 3 }).rest === 3 && K.wageConvert({ kind: 'hour', amount: 10000, day: 10, days: 5 }).rest === 8, '시급 — 주휴는 15시간부터, 8시간까지');
  ok(K.compound({ base: 1e8, rate: 3, years: 1 }).interest === D5.deposit(1e8, 12, 0.03, { compound: true }).interest && K.compound({ base: 0, add: 1e6, rate: 0, years: 5 }).total === 6e7, '복리 — 예금 월복리와 같고 0%면 넣은 돈 그대로');
  ok(Math.abs(K.compound({ base: 1e9, rate: 6, years: 1 }).simple - 1.06e9) < 1 && Math.abs(K.doubleYears(12) - 5.805) < 0.01, '복리 — 단리, 두 배');
  const T9 = [['net', { want: 300, dep: '3', nontax: '0', year: '2027' }], ['net', { want: 9 }], ['insurance', {}], ['insurance', { pay: 3000000, year: '2027' }], ['juhyu', { wage: 10000, day: 25, days: 1 }], ['juhyu', { wage: 10000, day: 7, days: 2 }], ['wage', { kind: 'year', amount: 3600, day: 8, days: 5, year: '2027' }], ['compound', { base: 100, rate: 101, years: 3 }], ['compound', { base: 100, rate: 0, years: 3 }], ['compound', { base: 1000, add: 50, rate: 5, years: 30, tax: '1' }]];
  vmw.runInNewContext(mbw(200000), cw); const V = cw.window.Donpyo.workView;
  ok(T9.every(([k, v]) => { const a = K.workView(k, v), b = V(k, v); return JSON.stringify(a) === JSON.stringify(b) && !/NaN|undefined|Infinity/.test(JSON.stringify(a)); }), '새 계산기 — 브라우저 묶음과 같은 문구');
  ok(K.workView('insurance', {}).ask && K.workView('insurance', { pay: 3000000, year: '2027' }).ask && K.workView('juhyu', { wage: 10000, day: 25, days: 1 }).ask && K.workView('juhyu', { wage: 10000, day: 7, days: 2 }).value === '0', '새 계산기 — 틀린 값');
  const nw = K.workView('net', { want: 300, dep: '1', nontax: '200000', year: '2027' }); ok(nw.value === (TX.grossForNet(3000000, { nontax: 200000, year: 2027 }) * 12).toLocaleString('ko-KR') && nw.tiles.length === 4, '실수령으로 연봉 — 표와 같은 값', nw.value);
  const TL = await import('./tools-list.mjs'); ok(new Set(TL.TOOLS.map((t) => t[0])).size === TL.TOOLS.length && TL.TOOLS.every((t) => TL.CATS[t[2]] && TL.ICONS[t[3]]) && TL.siblings('/loan/20000/').every((t) => t[0] !== '/loan/'), '계산기 목록 — 겹침 없음, 갈래·그림 있음');
}

/* 허브 계산기(engine/hubview.mjs, 2026-12-26) — 대출 상환 · 대출 한도 · 복비 · 최저임금 월급 */
{
  const LN = await import('../engine/loan.mjs'), BR = await import('../engine/realty.mjs'), V = await import('../engine/hubview.mjs'), vmx = await import('node:vm'), { makeBundle: mbx } = await import('./bundle.mjs'), cx = { window: {} };
  const sum = (a, k) => a.reduce((s, r) => s + r[k], 0), P = 300000000;
  for (const m of ['annuity', 'equal', 'bullet']) { const a = LN.loanPlan(P, 0.045, 360, m), b = LN.summary(P, 0.045, 360, m); ok(a.totalInterest === b.totalInterest && a.first === b.first && sum(a.years, 'principal') === P && sum(a.years, 'interest') === a.totalInterest && a.years.length === 30, `상환 계획 ${m} — 상환표와 같은 값`); }
  const g = LN.loanPlan(P, 0.045, 360, 'annuity', 24);
  ok(g.gracePay === 1125000 && g.first === LN.annuityPayment(P, 0.045, 336) && g.years[0].principal === 0 && g.years.length === 30 && g.totalInterest === 24 * 1125000 + LN.summary(P, 0.045, 336).totalInterest, '거치 2년 — 이자만, 나머지 28년에 나눠 갚음');
  const b0 = LN.borrowLimit({ income: 50000000, rate: 0.045, months: 360 }), b1 = LN.borrowLimit({ income: 50000000, other: 6000000, rate: 0.045, months: 360, stress: LN.STRESS.metro });
  ok(b0.principal === LN.dsrLimit(50000000, 0.045, 360).principal && b1.room === 1166666 && b1.principal === LN.loanForPayment(1166666, 0.075, 360) && b1.monthly === LN.annuityPayment(b1.principal, 0.045, 360), '대출 한도 — 표와 같은 값, 다른 대출과 스트레스 3.0%p');
  ok(LN.STRESS.metro === 0.03 && LN.STRESS.local === 0.0075 && LN.borrowLimit({ income: 50000000, other: 20000000, rate: 0.045, months: 360 }).over, '스트레스 금리(금융위 2026.12.10), 40%를 다 쓰면 0');
  const f = (o) => BR.brokerFee(o);
  ok(f({ price: 500000000 }).fee === 2000000 && f({ price: 190000000 }).fee === 800000 && f({ deal: 'jeonse', price: 200000000 }).fee === 600000 && f({ deal: 'jeonse', type: 'officetel', price: 200000000 }).fee === 800000 && f({ type: 'other', price: 100000000 }).total === 990000, '복비 — 매매·한도·전세·오피스텔·상가');
  const w1 = f({ deal: 'wolse', price: 10000000, monthly: 400000 }), w2 = f({ deal: 'wolse', price: 10000000, monthly: 390000 }), w3 = f({ deal: 'wolse', price: 0, monthly: 500000 });
  ok(w1.base === 50000000 && w1.times === 100 && w1.fee === 200000 && w2.base === 37300000 && w2.times === 70 && w2.fee === 186500 && w3.base === 50000000 && w3.times === 100, '월세 복비 — ×100, 5,000만원 미만은 ×70');
  let off = 0; for (let m = 100; m <= 300000; m += 100) for (const deal of ['sale', 'jeonse']) { const r = f({ deal, price: m * 10000 }), exact = m * 10 * Math.round(r.rate * 1000), want = r.cap ? Math.min(r.cap, exact) : exact; if (r.fee !== want) off++; }
  ok(off === 0, `복비 — 소수 계산으로 1원 빠지는 금액 없음(${off})`);
  const lv = (o) => V.loanView({ amount: P, rate: 4.5, years: 30, ...o }), dv = (o) => V.dsrView({ income: 50000000, rate: 4.5, years: 30, ...o });
  ok(lv({}).value === LN.annuityPayment(P, 0.045, 360) && lv({ mode: 'bullet' }).value === 1125000 && lv({ rate: 0, years: 1 }).value === 25000000 && lv({ years: 0.5 }).svg.includes('rect'), '상환 계산기 첫 숫자');
  ok([{ amount: 0 }, { rate: null }, { rate: 45 }, { rate: -1 }, { years: null }, { years: 0 }, { years: 51 }, { years: 2, grace: 2 }, { amount: 3e12 }].every((o) => lv(o).ask) && [{ income: 0 }, { income: 5000 }, { rate: null }, { years: 0 }].every((o) => dv(o).ask), '대출 — 비었거나 이상한 값이면 물어봄');
  ok([{ deal: 'wolse', price: 1e7 }, { price: 0 }, { deal: 'jeonse' }, { price: 5e12 }].every((o) => V.bokbiView(o).ask) && !V.bokbiView({ deal: 'wolse', price: 0, monthly: 500000 }).ask, '복비 — 빈 칸, 보증금 없는 월세');
  const mw = (o) => V.minWageView({ year: 2026, wage: 10320, nontax: 200000, ...o });
  ok(mw({ hours: 40 }).monthly === 2156880 && mw({ hours: 20 }).monthly === 1076229 && mw({ hours: 10 }).net === mw({ hours: 10 }).monthly, '최저임금 월급 — 209시간, 주 20·10시간');
  const mc = (o) => V.minWageCheck({ wage: 10700, hours: 40, ...o });
  ok(V.minWageHours(40) === 209 && V.minWageHours(20) === 104 && V.minWageHours(14) === 61 && mc({ base: 2236300 }).low === false && mc({ base: 2236299 }).low && mc({ base: 2000000, meal: 200000 }).title.includes('36,300원') && mc({ base: 2000000, meal: 200000, extra: 100000 }).low === false && mc({}).ask && mc({ base: 2e8 }).ask, '최저임금에 맞는지 — 209시간 경계, 식대·상여 넣기');
  vmx.runInNewContext(mbx(200000), cx); const W = cx.window.Donpyo, J = JSON.stringify;
  ok(J(W.minWageCheck({ base: 2000000, meal: 200000, hours: 30, wage: 10700 })) === J(mc({ base: 2000000, meal: 200000, hours: 30 })), '최저임금에 맞는지 — 브라우저와 같은 값');
  ok(J(W.loanView({ amount: P, rate: 4.5, years: 30, grace: 1, mode: 'equal' })) === J(lv({ grace: 1, mode: 'equal' })) && J(W.dsrView({ income: 5e7, rate: 4.5, years: 30, stress: 'metro' })) === J(dv({ stress: 'metro' })) && J(W.bokbiView({ price: 9e8 })) === J(V.bokbiView({ price: 9e8 })) && J(W.minWageView({ wage: 10700, hours: 25, year: 2027, nontax: 200000 })) === J(V.minWageView({ wage: 10700, hours: 25, year: 2027, nontax: 200000 })), '허브 계산기 — 브라우저와 같은 값');
}

{ /* 집값 한도 계산기 (2026-12-26) */
  const V = await import('../engine/hubview.mjs'), v = (o) => V.ltvView({ price: 900000000, ...o });
  ok(V.LTV_REG.length === 15, '규제지역 경기 15곳');
  ok(v({}).text === '3억 6,000만원' && v({ first: true }).text === '6억원', '서울 9억 — 40% / 생애최초 70%는 6억 한도');
  ok(v({ area: 'gg', town: '화성 동탄' }).text === v({}).text && v({ area: 'gg' }).text === '6억원' && v({ area: 'local' }).text === '6억 3,000만원', '동탄은 규제지역, 그 밖은 6억, 지방은 한도 없음');
  ok(v({ price: 1600000000 }).text === '4억원' && v({ price: 2600000000 }).text === '2억원' && v({ price: 90000 }).ask && v({ price: 0 }).ask, '15억·25억 넘는 집, 잘못 넣은 값');
}
{ /* 1억 모으기 (2026-12-26) */
  const V = await import('../engine/hubview.mjs'), g = (o) => V.goalView({ target: 1e8, monthly: 1e6, rate: 0, from: [2027, 1], ...o });
  ok(g({}).text === '2035년 5월' && g({}).sub.startsWith('8년 4개월'), '이자 없이 100만원씩 100달', JSON.stringify([g({}).text, g({}).sub]));
  { const n = (await import('../engine/goal.mjs')).monthsToGoal(1e8, 1e6, 0.035 * 0.846); ok(n === 90 && g({ rate: 3.5 }).text === '2034년 7월', '3.5% 세후 90달 — engine/goal.mjs 식과 같게', n + ' ' + g({ rate: 3.5 }).text); }
  ok(g({ have: 1e8 }).ask && g({ monthly: 0 }).ask && g({ target: 0 }).ask && g({ target: 1e12 }).ask && !g({ have: 9.9e7 }).ask, '잘못 넣은 값');
}
{ /* 적금·자동차 할부 계산기 (2026-12-26) — 아래 표와 같은 값인지 */
  const V = await import('../engine/hubview.mjs');
  ok(V.saveView({ amount: 1e6, months: 12, rate: 4 }).value === 12219960 && V.saveView({ kind: 'dep', amount: 1e7, months: 12, rate: 4 }).value === 10338400, '적금 100만원 1년 4% 이자 219,960 · 예금 338,400');
  ok(V.carView({ price: 3e7, months: 36, rate: 5 }).value === 899127 && V.carView({ price: 3e7, down: 1e7, months: 24, rate: 5 }).value === 877428 && V.carView({ price: 3e7, months: 12, rate: 0 }).value === 2500000, '차 할부 표와 같게');
  ok(V.saveView({ amount: 0, months: 12, rate: 4 }).ask && V.saveView({ amount: 5e9, months: 12, rate: 4 }).ask && V.carView({ price: 3e7, down: 3e7, months: 12, rate: 5 }).ask && V.carView({ price: 0, months: 12, rate: 5 }).ask, '잘못 넣은 값');
}
{ /* 취득세·수당 계산기 (2026-12-26) */
  const V = await import('../engine/hubview.mjs'), a = (o) => V.acqView({ price: 5e8, ...o }).value;
  ok(a({}) === 5500000 && a({ first: true }) === 3500000 && a({ first: "plus" }) === 2500000 && a({ first: "plus", homes: 2 }) === 5500000 && a({ homes: 2, regulated: true }) === 42000000 && a({ homes: 2 }) === 5500000 && a({ large: true }) === 6500000, '5억 취득세 1.1% · 생애최초 −200만 · 조정 2주택 8.4%', JSON.stringify([a({}), a({ first: true }), a({ homes: 2, regulated: true }), a({ large: true })]));
  ok(V.otView({ monthly: 2090000, ext: 10, night: 4, holiday: 8 }).value === 290000 && V.otView({ monthly: 2090000 }).ask && V.otView({ monthly: 0, ext: 1 }).ask && V.acqView({ price: 0 }).ask, '시급 1만원: 연장 15만 + 야간 2만 + 휴일 12만');
}
{ /* 연차수당·전세·재산세·종소세 계산기 (2026-12-26) — 표와 같은 값인지 */
  const V = await import('../engine/hubview.mjs');
  ok(V.leaveView({ monthly: 3000000, days: 5 }).value === 574160 && V.leaveView({ monthly: 3000000, days: 0 }).ask, '연차 5일 574,160');
  ok(V.jeonseView({ deposit: 1e8, rate: 4 }).value === 333333 && V.jeonseView({ deposit: 1e8, own: 1e8, rate: 4 }).ask, '전세 1억 4% 한 달 이자');
  const p1 = V.propView({ price: 5e8 }).value, p2 = V.propView({ price: 5e8, oneHome: false }).value, PTX = await import('../engine/property.mjs');
  ok(p1 === PTX.propertyTax(5e8).total && p2 === PTX.propertyTax(5e8, { oneHome: false }).total && p1 < p2, '재산세 5억');
  const i1 = V.incView({ revenue: 3e7, exp: 0, paid: false }), i2 = V.incView({ revenue: 3e7, exp: 0 }), i3 = V.incView({ revenue: 3e7, exp: 60 });
  ok(i1.value === 3239500 && i2.value === 3239500 - 990000 && i2.label.includes('더 낼') && i3.label.includes('돌려받는'), '종소세 3,000만', JSON.stringify([i1.value, i2.value, i3.label, i3.value]));
}
{ /* 연봉 순위·나이대 (2026-12-26) */
  const V = await import('../engine/hubview.mjs'), K2 = await import('../engine/rank.mjs'), A2 = await import('../engine/age.mjs');
  ok(V.rankView({ annual: 5e7 }).text === `상위 ${K2.rank(5e7).topPct}%` && V.rankView({ annual: 33020000 }).text === '상위 50%' && V.rankView({ annual: 0 }).ask && !/NaN|undefined/.test(V.rankView({ annual: 9e8 }).svg), '연봉 순위', V.rankView({ annual: 33020000 }).text);
  ok(V.ageView({ monthly: 3.5e6, key: '30s' }).text === `상위 ${A2.ageRank(3.5e6, '30s').topPct}%` && !/NaN|undefined/.test(V.ageView({ monthly: 5e7, key: '60s' }).svg + V.ageView({ monthly: 2e5, key: '20s' }).ways) && V.ageView({ monthly: 0, key: '20s' }).ask, '나이대 순위');
}
console.log(`test: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
