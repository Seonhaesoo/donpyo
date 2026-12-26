/* 더치페이 정산 — 항목마다 낸 사람과 함께한 사람이 다를 때, 가장 적은 횟수로 보내는 방법
 * people: 사람 수, items: [{ amount, payer, share: [번호…] }], unit: 1·100·1000원 단위
 * 1/3 같은 나눗셈이 어긋나지 않게 1~15의 최소공배수를 곱한 정수로 계산한다. */
export const SPLIT_MAX = 15;
const LCM = 360360;

export function settle({ people, items, unit = 1 }) {
  const paid = Array(people).fill(0), bal = Array(people).fill(0);
  let total = 0;
  for (const it of items) {
    const amount = Math.round(it.amount) || 0, share = it.share.filter((i) => i >= 0 && i < people);
    if (!(amount > 0) || !share.length || !(it.payer >= 0 && it.payer < people)) continue;   /* 낸 사람이 정해지지 않은 항목(payer −1)은 뺀다 */
    total += amount; paid[it.payer] += amount; bal[it.payer] += amount * LCM;
    for (const i of share) bal[i] -= amount * LCM / share.length;
  }
  /* 단위로 내림한 뒤 모자란 만큼을 나머지가 큰 사람부터 한 단위씩 — 합이 늘 0이고 누구도 한 단위 넘게 어긋나지 않는다 */
  const U = unit * LCM, rem = bal.map((b) => ((b % U) + U) % U), net = bal.map((b, i) => (b - rem[i]) / U);
  let lack = -net.reduce((s, x) => s + x, 0);
  for (const i of rem.map((_, k) => k).sort((x, y) => rem[y] - rem[x] || x - y)) { if (lack <= 0) break; net[i]++; lack--; }
  const balance = net.map((x) => x * unit || 0);
  return { total, paid, balance, owed: paid.map((p, i) => p - balance[i]), transfers: fewest(balance) };
}

/* 합이 0인 묶음을 가장 많이 만들면 보내는 횟수(사람 수 − 묶음 수)가 가장 적다 */
export function fewest(balance) {
  const who = balance.map((b, i) => i).filter((i) => balance[i] !== 0), n = who.length;
  if (!n) return [];
  const size = 1 << n, sum = new Float64Array(size), best = new Int8Array(size), last = new Int8Array(size);
  for (let m = 1; m < size; m++) {
    const low = 31 - Math.clz32(m & -m);
    sum[m] = sum[m & (m - 1)] + balance[who[low]];
    let top = -1;
    for (let i = 0; i < n; i++) if (m >> i & 1 && best[m ^ (1 << i)] > top) { top = best[m ^ (1 << i)]; last[m] = i; }
    best[m] = top + (sum[m] === 0 ? 1 : 0);
  }
  const groups = [];
  for (let m = size - 1; m; m ^= 1 << last[m]) { if (sum[m] === 0) groups.push([]); groups[groups.length - 1].push(who[last[m]]); }
  const out = [];
  for (const g of groups) {
    const from = g.filter((i) => balance[i] < 0).map((i) => [i, -balance[i]]).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    const to = g.filter((i) => balance[i] > 0).map((i) => [i, balance[i]]).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    while (from.length && to.length) {
      const x = Math.min(from[0][1], to[0][1]);
      out.push({ from: from[0][0], to: to[0][0], amount: x });
      from[0][1] -= x; to[0][1] -= x;
      if (!from[0][1]) from.shift();
      if (!to[0][1]) to.shift();
    }
  }
  return out.sort((a, b) => a.to - b.to || a.from - b.from);
}
