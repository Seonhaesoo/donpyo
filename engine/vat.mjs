/* 부가가치세 — /vat/ (2026-12-26). 공급가액·합계 나누기는 engine/percent.mjs 의 vatSplit 을 같이 쓴다.
 * 2026-12-26 원문을 직접 열어 옮긴 값:
 *   간이 기준 1억 400만원(시행령 제109조 제1항), 부동산임대업 4,800만원(법 제61조 제1항 제3호), 4,800만원 미만 납부 면제(제69조), 다음 해 7월 1일부터 바뀜(제62조)
 *   업종별 부가가치율(시행령 제111조 제2항 — 국세청 「부가가치세 개요」의 표), 매입 공급대가 × 0.5%(법 제63조 제3항)
 *   카드·현금영수증 매출 1.3%, 한 해 1,000만원 — 2026.12.22 공포(법률 제22149호)로 2027년 12월 31일까지 늘었다(제46조 제1항 제3호). 2028년부터는 1%·500만원
 *   신고·납부: 과세기간이 끝난 뒤 25일 안(제49조·제67조), 토·일요일·공휴일이면 다음 날(국세기본법 제5조). 10원 미만은 버린다(국고금 관리법 제47조) */
import { vatSplit } from './percent.mjs';

export const VAT_MAX = 1e12;
export const VAT_LIMIT = 104000000, VAT_FREE = 48000000, VAT_CARD = 0.013, VAT_CARD_MAX = 10000000, VAT_BUY = 0.005;
export const VAT_TYPES = {
  shop: { name: '소매업·음식점', rate: 0.15 },
  make: { name: '제조업·농어업·소화물 운송', rate: 0.2 },
  stay: { name: '숙박업', rate: 0.25 },
  build: { name: '건설·운수·창고·정보통신', rate: 0.3 },
  etc: { name: '그 밖의 서비스업', rate: 0.3 },
  pro: { name: '전문·과학·기술, 금융·보험, 사업지원', rate: 0.4 },
  rent: { name: '부동산임대업', rate: 0.4, limit: VAT_FREE },
};
const cut = (n) => Math.floor(Math.max(0, n) / 10 + 1e-7) * 10;

/* 한 해 부가세 — sales·card·buy 는 모두 부가세가 든 금액(원). simple 은 간이과세자, general 은 일반과세자(음수면 돌려받는 돈) */
export function vatYear({ sales, card = 0, buy = 0, type = 'shop' }) {
  const t = VAT_TYPES[type], credit = Math.min(card * VAT_CARD, VAT_CARD_MAX);
  const base = sales * t.rate * 0.1, minus = buy * VAT_BUY, exempt = sales < VAT_FREE;
  const simple = { base: cut(base), minus: cut(minus), credit: cut(Math.min(credit, Math.max(0, base - minus))), tax: exempt ? 0 : cut(base - minus - credit), exempt, over: sales >= (t.limit || VAT_LIMIT) };
  const out = vatSplit(sales, true).vat, inn = vatSplit(buy, true).vat, raw = out - inn;
  const used = Math.min(credit, Math.max(0, raw));
  return { simple, general: { out, inn, credit: cut(used), tax: raw < 0 ? -cut(-raw) : cut(raw - used) } };
}

/* today(YYYY-MM-DD) 다음에 오는 확정신고 — 1월 25일 또는 7월 25일, 주말이면 월요일 */
export function vatDue(today) {
  const [y, m] = today.split('-').map(Number);
  for (const [yy, mm] of [[y, 1], [y, 7], [y + 1, 1]]) {
    const d = new Date(Date.UTC(yy, mm - 1, 25)), w = d.getUTCDay();
    if (w === 6 || w === 0) d.setUTCDate(w === 6 ? 27 : 26);
    const iso = d.toISOString().slice(0, 10);
    if (iso >= today) return { iso, year: yy, month: mm, day: d.getUTCDate(), dow: '일월화수목금토'[d.getUTCDay()] };
  }
}

/* 화면 글 — [한 줄 답, 풀이, 간이 셈, 일반 셈]. 첫 화면(빌드)과 브라우저가 같이 쓴다 */
export function vatText(r, type) {
  const a = r.simple, n = r.general, t = VAT_TYPES[type], w = (x) => (Math.round(x) || 0).toLocaleString('ko-KR') + '원', gap = n.tax - a.tax;
  const head = a.exempt ? '간이과세자라면 낼 세금이 없어요' : n.tax < 0 ? `일반과세자라면 ${w(-n.tax)}을 돌려받아요` : gap > 0 ? `간이과세자가 ${w(gap)} 덜 내요` : gap < 0 ? `일반과세자가 ${w(-gap)} 덜 내요` : '어느 쪽이든 같아요';
  const sub = a.over ? `매출이 ${t.limit ? '4,800만원' : '1억 400만원'} 이상이라 다음 해 7월 1일부터는 일반과세자가 돼요` : a.exempt ? '한 해 매출이 4,800만원보다 적어서예요. 신고는 해야 합니다' : '간이과세자는 매입이 많아도 돌려받지 못해요';
  const card = (x) => x ? ` − 카드 매출 공제 ${w(x)}` : '';
  return [head, sub,
    a.exempt ? '4,800만원 미만이라 면제' : `매출 × ${Math.round(t.rate * 100)}% × 10% ${w(a.base)} − 매입의 0.5% ${w(a.minus)}${card(a.credit)}`,
    `매출에 든 부가세 ${w(n.out)} − 매입에 든 부가세 ${w(n.inn)}${card(n.credit)}`];
}
