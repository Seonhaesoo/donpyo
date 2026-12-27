/* 주택도시기금 대출 — 디딤돌(사기)·버팀목(전세)·신생아 특례. 금리표와 조건은 주택도시기금 누리집(nhuf.molit.go.kr) 상품안내, 2026-12-27 확인
 * 금리 [소득 구간][기간 또는 보증금 구간]. 지방 집은 0.2%p 낮음. 자녀 우대: 1명 0.3 · 2명 0.5 · 3명 이상 0.7%p(신생아 특례는 따로) */
import { manwon } from './fmt.mjs';
export const GOV_ASOF = '2026년 12월 27일';
export const BUY = {
  basic: { name: '디딤돌', inc: [2000, 4000, 7000, 8500], rate: [[2.85, 2.95, 3.05, 3.1], [3.2, 3.3, 3.4, 3.45], [3.55, 3.65, 3.75, 3.8], [3.9, 4, 4.1, 4.15]], floor: 1.5 },
  couple: { name: '신혼부부 전용', inc: [2000, 4000, 7000, 8500], rate: [[2.55, 2.65, 2.75, 2.8], [2.9, 3, 3.1, 3.15], [3.25, 3.35, 3.45, 3.5], [3.6, 3.7, 3.8, 3.85]], floor: 1.5 },
  baby: { name: '신생아 특례', inc: [2000, 4000, 6000, 8500, 10000, 13000, 15000, 17000, 20000], rate: [[1.8, 1.9, 2, 2.05], [2.15, 2.25, 2.35, 2.4], [2.4, 2.5, 2.6, 2.65], [2.65, 2.75, 2.85, 2.9], [2.9, 3, 3.1, 3.2], [3.2, 3.3, 3.4, 3.5], [3.5, 3.6, 3.7, 3.8], [3.85, 3.95, 4.05, 4.15], [4.2, 4.3, 4.4, 4.5]], floor: 1.2 },
};
export const BUY_YEARS = [10, 15, 20, 30];
export const RENT_DEP = [5000, 10000, 15000, Infinity];
export const RENT = {
  basic: { name: '버팀목', inc: [2000, 4000, 6000, 7500], rate: [[2.5, 2.6, 2.7, 2.7], [2.7, 2.8, 2.9, 2.9], [3, 3.1, 3.2, 3.2], [3.3, 3.4, 3.5, 3.5]], floor: 1 },
  young: { name: '청년 버팀목', inc: [2000, 4000, 6000, 7500], rate: [2.2, 2.5, 2.9, 3.3].map((r) => [r, r, r, r]), floor: 1 },
  couple: { name: '신혼부부 전용', inc: [2000, 4000, 6000, 7500], rate: [[1.9, 2, 2.1, 2.2], [2.2, 2.3, 2.4, 2.5], [2.6, 2.7, 2.8, 2.9], [3, 3.1, 3.2, 3.3]], floor: 1 },
  baby: { name: '신생아 특례', inc: [2000, 4000, 6000, 7500, 10000, 13000, 15000, 17000, 20000], rate: [[1.3, 1.4, 1.5, 1.6], [1.6, 1.7, 1.8, 1.9], [1.9, 2, 2.1, 2.2], [2.2, 2.3, 2.4, 2.5], [2.55, 2.65, 2.75, 2.85], [2.9, 3, 3.1, 3.2], [3.25, 3.35, 3.45, 3.55], [3.6, 3.7, 3.8, 3.9], [4, 4.1, 4.2, 4.3]], floor: 1 },
};
const row = (T, income) => T.rate[T.inc.findIndex((m) => income <= m)];
const kidCut = (k) => [0, 0.3, 0.5, 0.7][Math.min(3, k)];
const r2 = (x) => Math.round(x * 100) / 100;
const annuity = (P, rate, n) => { const i = rate / 1200; return i ? P * i / (1 - Math.pow(1 + i, -n)) : P / n; };

/* 집 살 때. 돈은 만원. kind basic|couple|baby, first 생애최초, kids 자녀 수, local 지방 */
export function govBuy({ kind = 'basic', income, price, want = 0, years = 30, first = false, kids = 0, local = false, dual = false }) {
  const T = BUY[kind], why = [], two = kids >= 2;
  const incMax = kind === 'baby' ? (dual ? 20000 : 13000) : kind === 'couple' ? 8500 : first || two ? 7000 : 6000;
  const priceMax = kind === 'baby' ? 90000 : kind === 'couple' || two ? 60000 : 50000;
  if (income > incMax) why.push(`한 해 버는 돈이 ${manwon(incMax * 10000)}을 넘어요`);
  if (price > priceMax) why.push(`집값이 ${manwon(priceMax * 10000)}을 넘어요`);
  if (why.length) return { ok: false, incMax, priceMax, why };
  const cap = kind === 'baby' ? 40000 : kind === 'couple' || two ? 32000 : first ? 24000 : 20000;
  const ltv = (first || kind === 'couple') && local ? 0.8 : 0.7;
  const cut = kind === 'baby' ? 0 : Math.max(kidCut(kids), kind === 'basic' && first ? 0.2 : 0);
  const base = row(T, income)[BUY_YEARS.indexOf(years)], rate = r2(Math.max(T.floor, base - (local ? 0.2 : 0) - cut));
  const dti = income * 0.6 / 12 / annuity(1, rate, years * 12);
  const limit = Math.floor(Math.min(cap, price * ltv, dti)), by = limit >= cap ? 'cap' : limit >= Math.floor(price * ltv) ? 'ltv' : 'dti';
  const amount = want > 0 ? Math.min(want, limit) : limit, monthly = annuity(amount * 10000, rate, years * 12);
  return { ok: true, rate, base, cut, cap, ltv, limit, by, amount, short: want > limit, monthly, interest: monthly * years * 12 - amount * 10000, incMax, priceMax };
}
/* 전세. kind basic|young|couple|baby */
export function govRent({ kind = 'basic', income, deposit, want = 0, kids = 0, local = false, dual = false }) {
  const T = RENT[kind], two = kids >= 2, why = [];
  const incMax = kind === 'baby' ? (dual ? 20000 : 13000) : kind === 'couple' ? 7500 : two ? 6000 : 5000;
  const depMax = kind === 'baby' ? (local ? 40000 : 50000) : kind === 'young' ? 30000 : kind === 'couple' || two ? (local ? 30000 : 40000) : local ? 20000 : 30000;
  if (income > incMax) why.push(`한 해 버는 돈이 ${manwon(incMax * 10000)}을 넘어요`);
  if (deposit > depMax) why.push(`보증금이 ${manwon(depMax * 10000)}을 넘어요`);
  if (why.length) return { ok: false, incMax, depMax, why };
  const cap = kind === 'baby' ? 24000 : kind === 'young' ? 15000 : kind === 'couple' || two ? (local ? 16000 : 25000) : local ? 8000 : 12000;
  const ratio = kind === 'basic' && !two ? 0.7 : 0.8, cut = kind === 'baby' ? 0 : kidCut(kids);
  const base = row(T, income)[RENT_DEP.findIndex((d) => deposit <= d)], rate = r2(Math.max(T.floor, base - (local ? 0.2 : 0) - cut));
  const limit = Math.floor(Math.min(cap, deposit * ratio)), amount = want > 0 ? Math.min(want, limit) : limit;
  return { ok: true, rate, base, cut, cap, ratio, limit, amount, short: want > limit, monthly: amount * 10000 * rate / 1200, incMax, depMax };
}
