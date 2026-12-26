/* 숫자 칸 읽기 — '1억 2천' '3억5000만' '5만' '1,234원' '84㎡'. 모든 입력 칸이 이 함수를 쓴다(build.mjs 가 app.js 앞에도 붙인다)
 * base: 칸의 단위(원). 만원 칸이면 10000, 억원 칸이면 1e8, 그 밖은 1. 돌려주는 v 는 그 칸의 단위로 센 수 */
const SMALL = { 천: 1000, 백: 100, 십: 10 }, BIG = { 조: 1e12, 억: 1e8, 만: 1e4 };
const SHAPE = /^(-?)([\d.조억만천백십]+)(원|%|퍼센트|프로|m2|제곱미터|평형?|개월|달|년차?|년생|세|살|명|인|일|회|번|시간|kwh|cc|km|km\/l)?$/;

/* { v: 수 또는 null, bad: 읽지 못하는 글자인지 }. 빈 칸은 { v: null, bad: false } */
export function readNum(s, base = 1) {
  const t = String(s ?? '').normalize('NFKC').toLowerCase().replace(/[−–]/g, '-').replace(/[\s,₩]/g, '');
  if (!t || t === '-' || t === '.') return { v: null, bad: false };
  const bad = { v: null, bad: true }, m = SHAPE.exec(t);
  if (!m) return bad;
  const won = m[3] === '원', parts = m[2].match(/(?:\d+\.?\d*|\.\d+)[조억만천백십]?|[조억만천백십]/g) || [];
  if (parts.join('') !== m[2]) return bad;
  let v;
  if (/^[\d.]+$/.test(m[2])) {
    if (parts.length > 1) return bad;
    v = Number(m[2]) / (won ? base : 1);                                  /* 만원 칸에 '50000원' 이라고 단위까지 적었으면 원으로 본다 */
  } else {
    let total = 0, sec = 0, small = Infinity, big = Infinity, words = false;   /* sec: 큰 단위 앞에 모인 천·백·십 */
    for (let i = 0; i < parts.length; i++) {
      const u = /[조억만천백십]$/.test(parts[i]) ? parts[i].slice(-1) : '', d = u ? parts[i].slice(0, -1) : parts[i], n = d ? Number(d) : null;
      if (SMALL[u]) {
        if (SMALL[u] >= small) return bad;
        sec += (n ?? 1) * SMALL[u]; small = SMALL[u]; words = true;
      } else if (BIG[u]) {
        if ((n == null && !sec) || BIG[u] >= big) return bad;
        total += (sec + (n || 0)) * BIG[u]; big = BIG[u]; sec = 0; small = Infinity; words = false;
      } else {
        if (i !== parts.length - 1 || (big === 1e4 && !words && !won && n > 0 && n < 10)) return bad;   /* '5만5' 는 5만 5천인지 알 수 없다 */
        sec += n;
      }
    }
    /* 억 뒤에 단위 없이 남은 수는 만 단위로 부르는 말이다: 1억 2천 = 1억 2,000만, 1억 500 = 1억 500만. 만원 칸의 '5천' 은 5,000만 */
    const tail = big === 1e12 ? 1e8 : big === 1e8 && sec < 10000 && (words || !won) ? 1e4 : big === Infinity && !won && base > 1 ? 1e4 : 1;
    v = (total + sec * tail) / base;
  }
  v = Number(v.toPrecision(15)) * (m[1] ? -1 : 1) || 0;
  return { v: Math.max(-1e15, Math.min(1e15, v)), bad: false };
}
export const numIn = (s, base = 1) => readNum(s, base).v;

/* 입력 칸의 단위 — 칸 옆 글자(만원·억원)나 이름표에서 읽는다 */
export function unitOf(el) {
  const near = el.closest('.quick-in, .ev-in'), label = near ? null : el.closest('label'), t = near ? near.textContent : label && label.querySelector('span') ? label.querySelector('span').textContent : el.placeholder || '';
  return /만원/.test(t) ? 1e4 : /억원/.test(t) ? 1e8 : 1;
}
/* 칸의 값. 비었거나 읽지 못하면 null */
export const numOf = (el) => readNum(el.value, unitOf(el)).v;
/* 0 이상의 수. 비었거나 읽지 못하면 0, 사람 수·개월처럼 정수만 받는 칸은 소수점을 버린다 */
export const valOf = (el) => { const u = unitOf(el), v = Math.max(0, readNum(el.value, u).v || 0); return u === 1 && el.getAttribute('inputmode') === 'numeric' ? Math.floor(v) : v; };
