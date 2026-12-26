/* 물가 계산기 — 소비자물가지수(data/cpi.mjs)로 그때 돈을 다른 해 돈으로. 해는 연평균, 'now'는 가장 새 달 */
import { CPI_INDEX, CPI_NOW } from '../data/cpi.mjs';
import { num, manwon } from './fmt.mjs';

export const cpiYears = () => Object.keys(CPI_INDEX).map(Number);
export const cpiOf = (k) => k === 'now' ? CPI_NOW.value : CPI_INDEX[k];
const yearOf = (k) => k === 'now' ? CPI_NOW.year : +k;

/* 환산액·배수·오른 비율·한 해 평균. 모르는 해면 null */
export function priceMove(amount, from, to) {
  const a = cpiOf(from), b = cpiOf(to);
  if (!a || !b || !(amount >= 0)) return null;
  const times = b / a, span = Math.abs(yearOf(to) - yearOf(from));
  return { value: amount * times, times, change: times - 1, span, perYear: span ? Math.pow(Math.max(times, 1 / times), 1 / span) - 1 : 0 };
}

/* 지수가 네다섯 자리라 큰돈은 만원, 작은 돈은 10원까지만 적는다 */
export const priceText = (v) => v >= 1000000 ? manwon(v) : num(v >= 1000 ? Math.round(v / 10) * 10 : v) + '원';

/* 물가지수 선 그림 — 두 해에 점을 찍고 그 사이를 진하게 */
export function cpiSvg(from, to) {
  const W = 320, H = 150, L = 8, R = 12, T = 24, B = 22, ys = cpiYears(), y0 = ys[0], y1 = CPI_NOW.year, top = CPI_NOW.value * 1.04;
  const X = (y) => L + (W - L - R) * (y - y0) / (y1 - y0), Y = (v) => H - B - (H - B - T) * v / top;
  const pts = ys.map((y) => [y, CPI_INDEX[y]]); if (!CPI_INDEX[y1]) pts.push([y1, CPI_NOW.value]);
  const path = (p) => p.map(([y, v], i) => `${i ? 'L' : 'M'}${X(y).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  const a = Math.min(yearOf(from), yearOf(to)), b = Math.max(yearOf(from), yearOf(to)), mid = pts.filter(([y]) => y >= a && y <= b);
  const dot = (k, c) => { const y = yearOf(k), v = cpiOf(k), x = X(y); return `<circle class="${c}" cx="${x.toFixed(1)}" cy="${Y(v).toFixed(1)}" r="5"/><text x="${Math.min(W - 18, Math.max(18, x)).toFixed(1)}" y="${(Y(v) - 10).toFixed(1)}">${y}</text>`; };
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${y0}년부터 ${y1}년까지 소비자물가지수"><path class="ax" d="M${L} ${H - B}H${W - R}"/>`
    + `<path class="ar" d="${path(mid)}L${X(b).toFixed(1)} ${H - B}L${X(a).toFixed(1)} ${H - B}Z"/><path class="ln" d="${path(pts)}"/><path class="hi" d="${path(mid)}"/>`
    + `${[1970, 1980, 1990, 2000, 2010, 2020].map((y) => `<text class="tk" x="${X(y).toFixed(1)}" y="${H - 6}">${y}</text>`).join('')}${dot(from, 'da')}${from === to ? '' : dot(to, 'db')}</svg>`;
}
