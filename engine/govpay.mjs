/* 공무원 봉급 실수령액 — 봉급표(data/govpay.mjs) + 누구나 받는 수당 − 공무원·군인연금 기여금 − 건강보험·장기요양 − 소득세(간이세액표)
 * 건강보험·소득세는 직장인 계산과 같은 함수(engine/tax.mjs)를 쓰고, 국민연금 대신 기여금을 떼며 고용보험은 없다.
 * 기여금과 건강보험은 한 해 과세소득을 12로 나눈 평균(기준소득월액·보수월액의 정의)으로 매긴다 — 명절휴가비·정근수당까지 넣고, 성과상여금·초과근무수당은 사람마다 달라 뺐다. */
import { GOV } from '../data/govpay.mjs';
import { insurance, incomeTax } from './tax.mjs';

export const govJobOf = (g) => Object.keys(GOV.jobs).find((j) => GOV.jobs[j].grades.includes(g));
export const govSteps = (g) => GOV.rows[g][2].length;
export const govBase = (g, step) => GOV.rows[g][2][Math.min(Math.max(1, Math.round(step) || 1), govSteps(g)) - 1] * 100;
const under = (rows, y) => rows.find(([lim]) => y < lim)[1];

/* 호봉으로 어림한 근무연수 — 첫 임용 호봉에서 해마다 한 호봉씩 올랐다고 본다 */
export const govYears = (g, step) => { const j = GOV.jobs[govJobOf(g)]; return Math.max(0, step - (j.start || 1)) + ((j.guess && j.guess[g]) || 0); };

/* o: { grade, step, years(근무연수, 없으면 어림), spouse, kids, homeroom, head, next(다음 해 예상) } */
export function govPay(o) {
  const job = govJobOf(o.grade), army = job === 'army', teacher = job === 'teacher', nx = o.next ? GOV.next : null;
  const step = Math.min(Math.max(1, Math.round(o.step) || 1), govSteps(o.grade));
  const years = o.years == null ? govYears(o.grade, step) : Math.max(0, o.years);
  const kids = Math.min(10, Math.max(0, Math.round(o.kids) || 0));
  const up = (s, r) => Math.round(govBase(o.grade, s) * (1 + r) / 100) * 100;
  const base = nx ? Math.max(up(step, nx.raise), nx.firstGrades.includes(o.grade) ? up(1, nx.first) : 0) :   /* 2~4호봉이 더 오른 1호봉보다 낮아지지 않게 */
    govBase(o.grade, step);
  const assist = (nx && nx.assist[o.grade]) || GOV.rows[o.grade][1];
  const extra = under(army ? GOV.extraArmy : GOV.extra, years);
  const teach = teacher ? GOV.teacher.base + (o.homeroom ? GOV.teacher.homeroom : 0) + (o.head ? GOV.teacher.head : 0) : 0;
  let family = o.spouse ? GOV.family.spouse : 0;
  for (let i = 0; i < kids; i++) family += GOV.family.kids[Math.min(i, 2)];
  const taxable = base + assist + extra + teach + family, gross = taxable + GOV.meal;   /* 정액급식비 월 16만원은 식대 비과세(월 20만원) 안 */
  const holiday = Math.round(base * GOV.holiday), bonus = Math.round(base * under(GOV.bonus, years));   /* 한 번에 받는 돈 — 각각 한 해 두 번 */
  const avg = Math.round((taxable * 12 + holiday * 2 + bonus * 2) / 12);
  const pensionRate = army ? GOV.pension.army : GOV.pension.civil;
  const pension = Math.floor(avg * pensionRate / 10) * 10;
  const ins = insurance(avg, nx ? nx.year : GOV.year);
  const t = incomeTax(taxable, 1 + (o.spouse ? 1 : 0) + kids, 0);
  const deductions = pension + ins.health + ins.care + t.total;
  return { job, grade: o.grade, name: GOV.rows[o.grade][0], step, years, base, assist, extra, teach, family, meal: GOV.meal, gross, taxable, holiday, bonus, avg, pensionRate, pension, health: ins.health, care: ins.care, tax: t.tax, local: t.local, deductions, net: gross - deductions, annual: gross * 12 + holiday * 2 + bonus * 2 };
}
