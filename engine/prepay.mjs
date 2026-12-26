/* 중도상환수수료 — 상환액 × 수수료율 × 남은 일수 ÷ 부과 기간 일수. 날짜는 'YYYY-MM-DD', 비율은 소수(0.0056) */
const DAY = 86400000;
const ms = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m || +m[1] < 1990 || +m[1] > 2100) return null; const t = Date.UTC(+m[1], m[2] - 1, +m[3]); return new Date(t).toISOString().slice(0, 10) === s ? t : null; };
const iso = (t) => new Date(t).toISOString().slice(0, 10);

/* n개월 뒤 같은 날 — 그날이 없으면 그달 말일 */
export function addMonths(s, n) {
  const t = ms(s); if (t == null) return null;
  const d = new Date(t), last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0)).getUTCDate();
  return iso(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, Math.min(d.getUTCDate(), last)));
}

/* free: 약정에 있는 수수료 면제 한도(원). 갚는 날이 대출일보다 앞이거나 날짜가 틀리면 null */
export function prepayFee({ amount, rate, start, date, years = 3, free = 0 }) {
  const s = ms(start), d = ms(date);
  if (s == null || d == null || d < s) return null;
  const end = addMonths(start, years * 12), total = (ms(end) - s) / DAY, left = Math.max(0, (ms(end) - d) / DAY);
  const charged = Math.max(0, amount - free);
  const fee = Math.floor(Number((charged * rate * left / total).toPrecision(12)));
  return { fee, end, total, left, charged, perDay: left ? charged * rate / total : 0 };
}

/* 지금 갚기 vs 수수료가 0이 되는 날까지 기다리기.
 * loanRate: 지금 대출 금리, altRate: 그동안 이 돈이 버는 세후 금리(예금) 또는 새 대출 금리(갈아타기).
 * keepCost = 기다리는 동안 이 돈 때문에 더 드는 이자, gain > 0 이면 지금 갚는 쪽이 이득. 날마다 일정하게 줄고 늘어서 중간 날짜가 가장 좋은 경우는 없다 */
export function prepayCompare(o) {
  const f = prepayFee(o);
  if (!f) return null;
  const y = f.left / 365, interest = Math.round(o.amount * o.loanRate * y), alt = Math.round(o.amount * o.altRate * y), keepCost = Math.round(o.amount * (o.loanRate - o.altRate) * y) || 0;   /* 아래 표(prepayTimeline)와 같은 식이라 1원도 다르지 않다 */
  return { ...f, interest, alt, keepCost, gain: keepCost - f.fee, breakEven: o.amount > 0 && f.left ? f.fee / (o.amount * y) : 0 };
}

/* 갚는 날을 미룰 때마다: 수수료 + 그날까지 더 드는 이자 */
export function prepayTimeline(o, months = [0, 3, 6, 12]) {
  const f0 = prepayFee(o);
  if (!f0) return [];
  const days = months.map((m) => addMonths(o.date, m)).filter((d) => d < f0.end);
  if (f0.left) days.push(f0.end);
  return (days.length ? days : [o.date]).map((date) => {
    const f = prepayFee({ ...o, date }), y = (ms(date) - ms(o.date)) / DAY / 365;
    const cost = Math.round(o.amount * (o.loanRate - o.altRate) * y) || 0;
    return { date, fee: f.fee, cost, sum: f.fee + cost };
  });
}
