/* 평 ↔ ㎡ — 1평 = 6자 × 6자, 1자 = 10/33m 이므로 (60/33)² = 400/121㎡ */
export const PYEONG = 400 / 121;
export const toPyeong = (m2) => m2 / PYEONG;
export const toM2 = (p) => p * PYEONG;
export const APT_SIZES = [59, 74, 84, 101, 114];
/* 평형을 어림할 때 쓰는 전용률 — 단지마다 다르므로 화면에 '전용률 75%로 셈한 값'이라고 늘 적는다 */
export const EX_RATE = 0.75;

/* 전용 ㎡ → 공급 ㎡·평, 흔히 부르는 평형(공급면적 평수를 반올림) */
export function aptSize(ex, rate = EX_RATE) {
  const supply = ex / rate;
  return { ex, exPy: toPyeong(ex), supply, supplyPy: toPyeong(supply), common: supply - ex, type: Math.round(toPyeong(supply)) };
}

/* 전용·공급(㎡), 집값(원, 없으면 0) → 전용률과 평당 가격. 공급이 전용보다 작으면 null */
export function exclusive(ex, supply, price = 0) {
  if (!(ex > 0) || !(supply >= ex)) return null;
  return { rate: ex / supply, common: supply - ex, exPy: toPyeong(ex), supplyPy: toPyeong(supply), type: Math.round(toPyeong(supply)), perSupply: price / toPyeong(supply), perEx: price / toPyeong(ex) };
}

/* 두 넓이를 같은 축척의 정사각형으로 겹쳐 그린다. 1평 칸과 150×200cm 침대가 눈금 노릇. 단위는 1m = k */
export function sizeSvg(mine, other) {
  const S = 300, sm = Math.sqrt(mine), so = Math.sqrt(other), k = S / Math.max(sm, so);
  const f = (x) => Math.round(x * 100) / 100;
  const sq = (side, cls) => `<rect class="${cls}" x="2" y="${f(2 + S - side * k)}" width="${f(side * k)}" height="${f(side * k)}"/>`;
  const step = Math.sqrt(PYEONG) * k, lines = [];
  if (step >= 5) for (let p = step; p < sm * k - 0.5; p += step) lines.push(`M${f(2 + p)} ${f(2 + S - sm * k)}V${2 + S}M2 ${f(2 + S - p)}H${f(2 + sm * k)}`);
  const bed = 1.5 * k <= sm * k * 0.8 && 2 * k <= sm * k * 0.9 && 2 * k >= 14;
  const bx = 2 + 0.3 * k, by = 2 + S - 2.3 * k;
  return `<svg viewBox="0 0 304 304" role="img" aria-label="두 넓이를 같은 축척으로 겹친 그림">${sm >= so ? sq(sm, 'pm') : ''}${sm < so ? sq(so, 'po') + sq(sm, 'pm') : ''}${lines.length ? `<path class="pg" d="${lines.join('')}"/>` : ''}${sm > so ? sq(so, 'po') : ''}${bed ? `<g class="pb"><rect x="${f(bx)}" y="${f(by)}" width="${f(1.5 * k)}" height="${f(2 * k)}" rx="${f(0.08 * k)}"/><rect x="${f(bx + 0.12 * k)}" y="${f(by + 0.12 * k)}" width="${f(0.56 * k)}" height="${f(0.36 * k)}" rx="${f(0.08 * k)}"/><rect x="${f(bx + 0.82 * k)}" y="${f(by + 0.12 * k)}" width="${f(0.56 * k)}" height="${f(0.36 * k)}" rx="${f(0.08 * k)}"/></g>` : ''}</svg>`;
}
