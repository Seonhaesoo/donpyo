/* 퍼센트 계산 — A의 B%, A는 B의 몇 %, 증감률, 겹친 할인, 원래 가격, 부가세
 * percentView() 가 화면에 보일 값(큰 숫자·풀이·칸)을 만든다. 서버 첫 화면과 브라우저(src/js/percent.js)가 같은 함수를 쓴다. */

/* 0.1+0.2 같은 이진수 꼬리를 지운다 */
const clean = (x) => Number(x.toPrecision(12));

/* 입력 칸 글자 → 숫자. 쉼표·단위는 버리고 빈 칸이면 null. 너무 큰 수는 1000조에서 자른다 */
export function numIn(s) {
  const t = String(s ?? '').normalize('NFKC').replace(/[−–]/g, '-').replace(/[^0-9.-]/g, '').replace(/(?!^)-/g, '');
  const v = parseFloat(t);
  return !Number.isNaN(v) ? Math.max(-1e15, Math.min(1e15, v)) : null;
}

/* 소수는 둘째 자리까지, 1보다 작은 수는 유효숫자 3자리까지 */
export function dec(n) {
  const x = clean(n) || 0;
  return x !== 0 && Math.abs(x) < 1
    ? x.toLocaleString('ko-KR', { maximumSignificantDigits: 3 })
    : x.toLocaleString('ko-KR', { maximumFractionDigits: 2 });
}

export const pctOf = (a, p) => clean(a * p / 100);
export const ratioOf = (part, whole) => whole === 0 ? null : clean(part / whole * 100);
export const changeRate = (from, to) => from === 0 ? null : clean((to - from) / Math.abs(from) * 100);

/* 할인 두 번 — 추가 할인은 이미 깎인 값에 붙는다. rate 는 합쳐서 실제로 깎인 비율(%) */
export function discount(price, d1, d2 = 0) {
  const pay = Math.round(clean(price * (100 - d1) * (100 - d2) / 10000));
  return { mid: Math.round(clean(price * (100 - d1) / 100)), pay, cut: price - pay, rate: clean(100 - (100 - d1) * (100 - d2) / 100) };
}
export const originalPrice = (paid, d) => d >= 100 ? null : Math.round(clean(paid * 100 / (100 - d)));

/* 부가세 10% — included 면 공급가액 = 합계 ÷ 1.1 */
export function vatSplit(amount, included) {
  if (included) { const supply = Math.round(clean(amount / 1.1)); return { supply, vat: amount - supply, total: amount }; }
  const vat = Math.round(clean(amount * 0.1));
  return { supply: amount, vat, total: amount + vat };
}

export const PERCENT_MODES = {
  of: { tab: '몇 %는 얼마', fields: [['전체 수', ''], ['퍼센트', '%']], ex: [[50000, 15], [3000000, 3.3], [120, 25]] },
  ratio: { tab: '몇 %인지', fields: [['부분', ''], ['전체', '']], ex: [[30, 120], [17, 20], [450000, 3000000]] },
  change: { tab: '증감률', fields: [['처음', ''], ['나중', '']], ex: [[3500, 4000], [80000, 60000], [42000000, 45000000]] },
  off: { tab: '할인가', fields: [['정가', '원'], ['할인', '%'], ['추가 할인', '%']], ex: [[59000, 30, 10], [129000, 50, 20], [35000, 15, null]] },
  back: { tab: '원래 가격', fields: [['할인된 가격', '원'], ['할인율', '%']], ex: [[41300, 30], [19900, 50], [68000, 15]] },
  vat: { tab: '부가세', fields: [['금액', '원']], ex: [[110000], [550000], [3300000]] },
};

const W = (n) => dec(n) + '원';
/* 값이 모자라면 { ask }, 되면 { label, value, unit, sub, tiles: [[이름, 값]] } */
export function percentView(mode, v, included = true) {
  const [a, b, c] = v;
  const need = mode === 'vat' ? [a] : [a, b];
  if (need.some((x) => x == null)) return { ask: '숫자를 넣으면 바로 나와요' };
  if (mode === 'of') {
    const r = pctOf(a, b);
    return { label: `${dec(a)}의 ${dec(b)}%`, value: dec(r), unit: '', sub: `${dec(a)} × ${dec(b)} ÷ 100`, tiles: [[`${dec(b)}% 더하면`, dec(a + r)], [`${dec(b)}% 빼면`, dec(a - r)]] };
  }
  if (mode === 'ratio') {
    const r = ratioOf(a, b);
    if (r == null) return { ask: '전체에 0은 넣을 수 없어요' };
    return { label: `전체 ${dec(b)} 가운데 ${dec(a)}`, value: dec(r), unit: '%', sub: `${dec(a)} ÷ ${dec(b)} × 100`, tiles: [['나머지', dec(100 - r) + '%'], ['배수로는', dec(a / b) + '배']] };
  }
  if (mode === 'change') {
    const r = changeRate(a, b);
    if (r == null) return { ask: '처음 값이 0이면 증감률을 낼 수 없어요' };
    const d = b - a;
    return { label: d > 0 ? '늘었어요' : d < 0 ? '줄었어요' : '그대로예요', value: (r > 0 ? '+' : r < 0 ? '−' : '') + dec(Math.abs(r)), unit: '%', sub: `(${dec(b)} − ${dec(a)}) ÷ ${dec(Math.abs(a))} × 100`, tiles: [['차이', (d > 0 ? '+' : d < 0 ? '−' : '') + dec(Math.abs(d))], ['배수로는', dec(b / a) + '배']] };
  }
  if (a < 0) return { ask: '금액은 0보다 커야 해요' };
  if (mode === 'off') {
    const d2 = c == null ? 0 : c;
    if ([b, d2].some((x) => x < 0 || x > 100)) return { ask: '할인율은 0부터 100까지 넣어 주세요' };
    const r = discount(a, b, d2);
    return { label: '내가 낼 돈', value: dec(r.pay), unit: '원', sub: d2 ? `${dec(b)}% 할인하면 ${W(r.mid)}, 거기서 ${dec(d2)}% 더` : `${W(a)}에서 ${dec(b)}% 할인`, tiles: [['아끼는 돈', W(r.cut)], ['실제 할인율', dec(r.rate) + '%']] };
  }
  if (mode === 'back') {
    if (b < 0 || b >= 100) return { ask: '할인율은 0부터 99까지 넣어 주세요' };
    const r = originalPrice(a, b);
    return { label: '할인 전 가격', value: dec(r), unit: '원', sub: `${W(a)} ÷ ${dec((100 - b) / 100)}`, tiles: [['할인받은 돈', W(r - a)], ['낸 비율', dec(100 - b) + '%']] };
  }
  const r = vatSplit(a, included);
  return included
    ? { label: '부가세 뺀 금액 (공급가액)', value: dec(r.supply), unit: '원', sub: `${W(a)} ÷ 1.1`, tiles: [['부가세', W(r.vat)], ['합계', W(r.total)]] }
    : { label: '부가세 더한 금액 (합계)', value: dec(r.total), unit: '원', sub: `${W(a)} × 1.1`, tiles: [['부가세', W(r.vat)], ['공급가액', W(r.supply)]] };
}
