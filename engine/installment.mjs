/* 카드 할부 수수료 — 원금을 개월 수로 똑같이 나누고(원금균등), 수수료는 매달 남은 할부 잔액에 붙는다.
 * 할부수수료 = 할부잔액 × 할부수수료율 × 사용일수 ÷ 365 (법제처 찾기쉬운 생활법령). 결제일을 묻지 않으려고 한 달을 1/12년으로 본다 */
export const INST_MAX = 60;

export function installment(price, months, rate) {
  const n = Math.min(INST_MAX, Math.max(1, Math.round(months))), each = Math.floor(price / n), rows = [];
  let left = price, fee = 0;
  for (let i = 1; i <= n; i++) {
    const principal = i === 1 ? price - each * (n - 1) : each, f = n === 1 ? 0 : Math.floor(left * rate / 12 + 1e-6);   /* 나누어떨어지지 않는 몇 원은 첫 달에 */
    left -= principal; fee += f;
    rows.push({ no: i, principal, fee: f, pay: principal + f, left });
  }
  return { price, months: n, rate, rows, fee, total: price + fee, first: rows[0].pay, last: rows[n - 1].pay, share: price ? fee / price : 0 };
}

/* 리볼빙 — 매달 남은 돈의 part 만큼만 갚고 나머지를 넘길 때, months 달 뒤 남은 빚과 그동안 낸 수수료 */
export function revolving(price, months, rate, part = 0.1) {
  let left = price, fee = 0;
  for (let i = 0; i < months; i++) { fee += Math.floor(left * rate / 12 + 1e-6); left -= Math.round(left * part); }
  return { left, fee };
}
