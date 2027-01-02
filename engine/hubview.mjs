/* 허브 계산기(/loan/ · /dsr/ · /bokbi/ · /minimum-wage/)에 보일 글과 숫자 — tools/build.mjs 의 첫 화면과 브라우저(src/js/hub.js)가 같은 함수를 쓴다.
 * 넣은 값이 모자라거나 이상하면 { ask } 만 돌려준다 */
import { loanPlan, borrowLimit, annuityPayment, STRESS } from './loan.mjs';
import { brokerFee, acquisitionTax } from './realty.mjs';
import { partTime, partCuts } from './hourly.mjs';
import { rank as rankOf, incomeAt, STAT } from './rank.mjs';
import { ageRank, medianOf as ageMedian } from './age.mjs';
import { AGE_INCOME } from '../data/age-income.mjs';
import { propertyTax } from './property.mjs';
import { settle as incSettle } from './income.mjs';
import { netPay } from './tax.mjs';
import { ltvLimit } from './ltv.mjs';
import { num, won, manwon, pct, rate as rateText, unitHint } from './fmt.mjs';

const floorMan = (v) => Math.floor(v / 10000) * 10000;
const span = (m) => (m % 12 ? (m >= 12 ? Math.floor(m / 12) + '년 ' : '') + m % 12 + '개월' : m / 12 + '년');
const lgRow = (l, note, v, on) => `<div class="lg-row${on ? ' on' : ''}"><div class="lbl"><span>${l}</span>${note ? `<small>${note}</small>` : ''}</div><span class="num">${v}</span></div>`;
const money = (v) => (v >= 10000 ? manwon(v) : won(v));
/* 금리(%)와 기간(년) 칸이 이상하면 물어볼 말 */
const askTerm = (r, years) => (years == null || !(years > 0) ? '몇 년 동안 갚을지 넣어 주세요' : years > 50 ? '기간은 50년까지 볼 수 있어요' : Math.round(years * 12) < 1 ? '기간은 한 달부터 볼 수 있어요' : r == null || r < 0 ? '금리를 넣어 주세요' : r > 30 ? '금리가 맞는지 확인해 주세요. 예: 4.5' : '');

export const LOAN_MODES = { annuity: ['원리금균등', '매달 같은 돈'], equal: ['원금균등', '갈수록 줄어요'], bullet: ['만기일시', '이자만 내다 한 번에'] };

/* 해마다 갚는 돈 — 원금(초록) 위에 이자(금색)를 쌓은 막대 */
export function loanSvg(years) {
  const W = 320, H = 120, top = Math.max(...years.map((y) => y.principal + y.interest)) || 1, step = W / years.length, w = Math.max(2, step - (years.length > 25 ? 1.5 : 3));
  const f = (v) => String(Math.round(v * 10) / 10);
  const bars = years.map((y, i) => { const p = y.principal / top * H, t = y.interest / top * H, x = f(i * step + (step - w) / 2); return `<rect class="lp" x="${x}" y="${f(H - p)}" width="${f(w)}" height="${f(p)}"/><rect class="li" x="${x}" y="${f(H - p - t)}" width="${f(w)}" height="${f(t)}"/>`; }).join('');
  const last = years.length, ticks = [1].concat(last >= 8 ? [Math.round(last / 2)] : [], last > 1 ? [last] : []);
  return `<svg viewBox="0 0 ${W} ${H + 18}" role="img" aria-label="해마다 갚는 원금과 이자">${bars}<path d="M0 ${H}H${W}"/>${ticks.map((k) => `<text x="${f(k === 1 && last > 1 ? 0 : k === last && last > 1 ? W : (k - 0.5) * step)}" y="${H + 14}" text-anchor="${last === 1 ? 'middle' : k === 1 ? 'start' : k === last ? 'end' : 'middle'}">${k}년째</text>`).join('')}</svg>`;
}

/* amount: 원, rate: %, years·grace: 년 */
export function loanView({ amount, rate: r, years, grace = 0, mode = 'annuity' }) {
  const ask = !(amount > 0) ? '빌릴 금액을 넣어 주세요' : amount < 10000 ? '1만원부터 볼 수 있어요' : unitHint(amount / 10000, 1000000, 30000) || askTerm(r, years);
  if (ask) return { ask };
  const n = Math.round(years * 12), g = mode === 'bullet' ? 0 : Math.round(grace * 12);
  if (g >= n) return { ask: '거치 기간은 대출 기간보다 짧아야 해요' };
  const plan = (m) => loanPlan(amount, r / 100, n, m, g), p = plan(mode), all = Object.keys(LOAN_MODES).map((m) => (m === mode ? p : plan(m)));
  const late = p.grace ? `처음 ${span(p.grace)}은 이자만 ${won(p.gracePay)}. ` : '';
  const label = `${money(amount)} 빌리면 ` + (p.grace ? '거치 뒤 ' : '') + (mode === 'annuity' ? '매달 갚는 돈' : mode === 'equal' ? '첫 달에 갚는 돈' : '매달 내는 이자');
  const sub = mode === 'annuity' ? `${late}${span(n)} 동안 이자는 모두 ${money(p.totalInterest)}` : mode === 'equal' ? `${late}마지막 달엔 ${won(p.last)}까지 줄고, 이자는 모두 ${money(p.totalInterest)}` : `만기에 원금 ${money(amount)}을 한 번에 갚고, 이자는 모두 ${money(p.totalInterest)}`;
  const value = mode === 'bullet' ? amount * r / 1200 : p.first;
  const cell = (q) => (q.mode === 'annuity' ? num(q.first) : q.mode === 'equal' ? `${num(q.first)}<small>→ ${num(q.last)}</small>` : `${num(Math.round(amount * r / 1200))}<small>+ 만기에 원금</small>`);
  const rows = all.map((q) => `<tr${q.mode === mode ? ' class="on"' : ''}><td>${LOAN_MODES[q.mode][0]}<small>${LOAN_MODES[q.mode][1]}</small></td><td>${cell(q)}</td><td>${num(q.totalInterest)}</td></tr>`).join('');
  const save = all[0].totalInterest - all[1].totalInterest;
  return { label, value: Math.round(value), sub, interest: p.totalInterest, total: p.totalPayment, share: p.totalInterest / p.totalPayment, svg: loanSvg(p.years), rows, tip: save > 0 ? `원금균등으로 갚으면 원리금균등보다 이자를 ${money(save)} 덜 내요. 대신 처음에 ${won(all[1].first - all[0].first)}씩 더 냅니다.` : '' };
}

export const STRESS_KINDS = { none: ['안 얹기', 0], local: ['지방', STRESS.local], metro: ['수도권·규제지역', STRESS.metro] };

/* income·other: 원(1년), rate: %, years: 년, stress: STRESS_KINDS 의 이름 */
export function dsrView({ income, other = 0, rate: r, years, stress = 'none' }) {
  const ask = !(income > 0) ? '연봉을 넣어 주세요' : income < 1000000 ? '연봉은 만원 단위로 넣어 주세요. 5,000만원이면 5,000' : unitHint(Math.max(income, other) / 10000, 1000000, 5000) || askTerm(r, years);
  if (ask) return { ask };
  const months = Math.round(years * 12), of = (k) => borrowLimit({ income, other, rate: r / 100, months, stress: STRESS_KINDS[k][1] }), b = of(stress);
  if (b.over) return { over: true, label: '더 빌릴 수 있는 돈', text: '0원', sub: `다른 대출에 갚는 돈이 이미 연봉의 40%(1년 ${money(b.yearCap)})를 채웠어요.`, rows: '', ways: '' };
  const lim = (k) => money(floorMan(of(k).principal));
  const rows = lgRow('1년에 갚을 수 있는 돈', '연봉의 40%', num(b.yearCap)) + (other ? lgRow('다른 대출에 갚는 돈', '1년', '−' + num(other)) : '') + lgRow('새 대출에 쓸 수 있는 돈', '한 달', num(b.room));
  const ways = Object.keys(STRESS_KINDS).map((k) => { const s = STRESS_KINDS[k][1]; return lgRow(k === 'none' ? '스트레스 금리 없이' : k === 'local' ? '지방, 변동금리' : '수도권·규제지역, 변동금리', s ? `${rateText(r / 100)} + ${(s * 100).toFixed(2).replace(/0$/, '')}%p = ${rateText(r / 100 + s)}로 계산` : `${rateText(r / 100)}로 계산`, lim(k), k === stress); }).join('');
  const small = floorMan(b.principal);
  return { label: `연봉 ${money(income)}이면 빌릴 수 있는 돈`, text: money(small || b.principal), sub: `이만큼 빌리면 ${span(months)} 동안 매달 ${won(b.monthly)}` + (stress === 'none' ? `. 수도권 변동금리 주담대라면 ${lim('metro')}까지로 줄어요` : ''), rows, ways };
}

/* 규제지역인 경기 15곳 — engine/ltv.mjs LTV_ASOF 기준. 지정이 바뀌면 같이 고친다 */
export const LTV_AREAS = { seoul: '서울', gg: '경기·인천', local: '지방' };
export const LTV_REG = ['과천', '광명', '구리', '의왕', '하남', '성남 분당', '성남 수정', '성남 중원', '수원 영통', '수원 장안', '수원 팔달', '안양 동안', '용인 기흥', '용인 수지', '화성 동탄'];
/* price: 집값(원), area: LTV_AREAS 의 이름, town: LTV_REG 가운데 하나(아니면 ''), first: 생애최초 */
export function ltvView({ price, area = 'seoul', town = '', first = false }) {
  const ask = !(price > 0) ? '집값을 넣어 주세요' : price < 10000000 ? '집값은 만원 단위로 넣어 주세요. 9억이면 90,000' : unitHint(price / 10000, 10000000, 90000);
  if (ask) return { ask };
  const reg = area === 'seoul' || (area === 'gg' && LTV_REG.includes(town)), key = reg ? 'regulated' : area === 'gg' ? 'metro' : 'other';
  const x = ltvLimit(price, key, { firstHome: first }), where = area === 'seoul' ? '서울' : area === 'gg' ? (reg ? town : '그 밖의 경기·인천') : '지방';
  const rows = lgRow(`집값의 ${pct(x.ratio, 0)}`, first ? '처음 사는 집' : '', num(x.raw)) + (x.capped ? lgRow('금액 한도', reg ? '집값 15억까지 6억 · 25억까지 4억 · 그 위 2억' : '수도권은 6억까지', num(x.cap), true) : '') + lgRow('내 돈으로 낼 돈', '세금과 복비는 따로', num(x.cash));
  const other = [['regulated', '규제지역'], ['metro', '수도권 비규제'], ['other', '지방']].map(([k, t]) => { const y = ltvLimit(price, k, { firstHome: first }); return lgRow(t, pct(y.ratio, 0) + (y.capped ? ` · ${money(y.cap)} 한도` : ''), money(y.limit), k === key); }).join('');
  return { label: `${where}, ${money(price)} 집이면`, text: money(x.limit), sub: (reg ? '규제지역이에요. ' : area === 'gg' ? '규제지역이 아니에요. ' : '') + `나머지 ${money(x.cash)}은 내 돈이 있어야 해요`, rows, other };
}

/* 목돈 모으기 — target·have·monthly: 원, rate: 세전 연 %, from: [해, 달]. 이자에서 세금 15.4%를 떼고 달마다 굴린다고 본다 */
export function goalView({ target, have = 0, monthly, rate: r, from }) {
  const ask = !(target > 0) ? '모을 금액을 넣어 주세요' : unitHint(Math.max(target, have, monthly * 100) / 10000, 10000000, 10000) || (target < 100000 ? '모을 금액은 만원 단위로 넣어 주세요. 1억이면 10,000' : have >= target ? '이미 다 모았어요. 더 큰 금액을 넣어 보세요' : !(monthly > 0) ? '한 달에 모을 돈을 넣어 주세요' : r == null || r < 0 || r > 20 ? '금리는 0~20% 사이로 넣어 주세요' : '');
  if (ask) return { ask };
  const i = r / 100 * 0.846 / 12, need = (m) => { let b = have, n = 0; while (b < target && n < 1200) { n++; b = b * (1 + i) + m; } return n; };
  const n = need(monthly);
  if (n >= 1200) return { ask: '백 년이 넘게 걸려요. 한 달에 모을 돈을 늘려 보세요' };
  const when = (k) => { const t = from[0] * 12 + from[1] - 1 + k; return `${Math.floor(t / 12)}년 ${t % 12 + 1}월`; };
  let b = have, half = 0; for (let k = 1; k <= n; k++) { b = b * (1 + i) + monthly; if (!half && b >= target / 2) half = k; }
  const paid = monthly * n, more = [100000, 300000, 500000].map((x) => { const k = need(monthly + x); return lgRow(`매달 ${money(x)} 더 모으면`, `${n - k ? span(n - k) + ' 빨라요' : '거의 같아요'}`, when(k)); }).join('');
  const per = (y) => { const k = y * 12, g = Math.pow(1 + i, k), rest = target - have * g; return rest <= 0 ? 0 : i ? rest * i / (g - 1) : rest / k; };
  return { label: `매달 ${money(monthly)}씩, ${money(target)} 모으는 날`, text: when(n), sub: `${span(n)} 걸려요${n > 24 && have < target / 2 ? `. 절반은 ${when(half)}에 모여요` : ''}`,
    rows: (have ? lgRow('지금 있는 돈', '', num(have)) : '') + lgRow('내가 넣는 돈', `${num(n)}번`, num(paid)) + lgRow('붙는 이자', '세금 뗀 뒤', num(Math.round(b - have - paid))), more,
    ways: [3, 5, 7, 10].map((y) => lgRow(`${y}년 안에 모으려면`, '한 달에', per(y) ? money(Math.ceil(per(y) / 10000) * 10000) : '안 모아도 돼요')).join('') };
}

/* 적금·예금 — amount: 한 달에 넣는 돈(적금) 또는 한 번에 넣는 돈(예금), 단리, 이자소득세 15.4% */
export const SAVE_KINDS = { save: '적금 (매달)', dep: '예금 (한 번에)' };
export function saveView({ kind = 'save', amount, months, rate: r }) {
  const ask = !(amount > 0) ? '넣을 돈을 적어 주세요' : amount < 10000 ? '만원 단위로 넣어 주세요' : unitHint(amount / 10000, kind === 'save' ? 100000 : 10000000, kind === 'save' ? 50 : 1000) || (r == null || r < 0 || r > 20 ? '금리는 0~20% 사이로 넣어 주세요' : '');
  if (ask) return { ask };
  const paid = kind === 'save' ? amount * months : amount, gross = (x) => (kind === 'save' ? amount * x / 1200 * months * (months + 1) / 2 : amount * x / 1200 * months), g = Math.floor(gross(r) + 1e-6), net = (x) => Math.floor(gross(x) * 0.846 + 1e-6), n = net(r);
  return { label: `${span(months)} 뒤 받는 돈`, value: paid + n, sub: `이자는 세금 떼고 ${won(n)}`, rows: lgRow('넣은 돈', kind === 'save' ? `${num(amount)} × ${months}번` : '', num(paid)) + lgRow('이자', `연 ${rateText(r / 100)}`, num(g)) + lgRow('이자에 붙는 세금', '15.4%', '−' + num(g - n)),
    ways: [...new Set([2.5, 3, 3.5, 4, 5, r])].filter((x) => x > 0).sort((a, b) => a - b).map((x) => lgRow(`연 ${rateText(x / 100)}`, '세금 뗀 이자', num(net(x)), x === r)).join('') };
}
/* 자동차 할부 — price: 차값, down: 먼저 내는 돈, 원리금균등 */
export function carView({ price, down = 0, months, rate: r }) {
  const ask = !(price > 0) ? '차값을 넣어 주세요' : price < 1000000 ? '차값은 만원 단위로 넣어 주세요. 3,000만원이면 3,000' : unitHint(Math.max(price, down) / 10000, 1000000, 3000) || (down >= price ? '먼저 내는 돈이 차값보다 많아요' : r == null || r < 0 || r > 30 ? '금리는 0~30% 사이로 넣어 주세요' : '');
  if (ask) return { ask };
  const P = price - down, pay = (n) => (r ? Math.round(annuityPayment(P, r / 100, n)) : Math.round(P / n)), m = pay(months), int = (n) => Math.max(0, pay(n) * n - P);
  return { label: `${months}개월 동안 한 달에`, value: m, sub: `이자는 모두 ${won(int(months))}`, rows: lgRow('나눠 낼 돈', down ? '차값에서 먼저 낸 돈을 뺀 것' : '차값', num(P)) + lgRow('이자', `연 ${rateText(r / 100)}`, num(int(months))) + lgRow(down ? '먼저 낸 돈까지 모두' : '모두 더하면', '', num(price + int(months))),
    ways: [12, 24, 36, 48, 60, 72].map((n) => lgRow(`${n}개월`, `이자 ${money(int(n))}`, num(pay(n)), n === months)).join('') };
}

/* 주택 취득세 — homes: 이번에 사는 집까지 몇 채, regulated: 조정대상지역, large: 전용 85㎡ 초과, first: 생애최초(200만원, 'plus' 면 300만원) */
export function acqView({ price, homes = 1, regulated = false, large = false, first = false }) {
  const ask = !(price > 0) ? '집값을 넣어 주세요' : price < 10000000 ? '집값은 만원 단위로 넣어 주세요. 5억이면 50,000' : unitHint(price / 10000, 10000000, 50000);
  if (ask) return { ask };
  const of = (h, f) => acquisitionTax(price, { homes: h, regulated, large, firstHome: f && h === 1 }), x = of(homes, first), p = (v) => rateText(v).replace(/(\.\d\d)\d+%/, '$1%');
  return { label: `${money(price)} 집의 취득세`, value: x.total, sub: `집값의 ${(x.totalRate * 100).toFixed(2)}%예요. 잔금 치른 날부터 60일 안에 내요`,
    rows: lgRow('취득세', p(x.rate), num(x.tax)) + (x.cut ? lgRow('생애 처음이라 깎인 돈', first === 'plus' ? '최대 300만원' : '최대 200만원', '−' + num(x.cut)) : '') + lgRow('지방교육세', p(x.educRate), num(x.educ)) + (x.rural ? lgRow('농어촌특별세', p(x.ruralRate), num(x.rural)) : ''),
    ways: [[1, '한 채째'], [2, '두 채째'], [3, '세 채째'], [4, '네 채째부터']].map(([h, t]) => lgRow(t, p(of(h).rate), num(of(h, first).total), h === homes)).join('') };
}
/* 연장·야간·휴일 수당 — monthly: 통상임금(월, 209시간), 한 달 시간. 근로기준법 제56조. 휴일은 하루 8시간까지로 본다 */
export function otView({ monthly, ext = 0, night = 0, holiday = 0 }) {
  const ask = !(monthly > 0) ? '월급을 넣어 주세요' : monthly < 100000 ? '월급은 만원 단위로 넣어 주세요. 300만원이면 300' : unitHint(monthly / 10000, 100000, 300) || ([ext, night, holiday].some((x) => x == null || x < 0 || x > 300) ? '시간은 0~300 사이로 넣어 주세요' : ext + night + holiday ? '' : '일한 시간을 넣어 주세요');
  if (ask) return { ask };
  const h = monthly / 209, a = Math.round(h * 1.5 * ext), b = Math.round(h * 0.5 * night), c = Math.round(h * 1.5 * holiday);
  return { label: '이번 달 더 받을 수당', value: a + b + c, sub: `세금 떼기 전이에요. 내 시급은 ${won(Math.round(h))}`, rows: (ext ? lgRow(`연장 ${ext}시간`, '1.5배', num(a)) : '') + (night ? lgRow(`야간 ${night}시간`, '0.5배를 더', num(b)) : '') + (holiday ? lgRow(`휴일 ${holiday}시간`, '1.5배', num(c)) : ''),
    ways: [['평소 한 시간', '', 1], ['연장 한 시간', '하루 8시간이나 한 주 40시간을 넘으면', 1.5], ['밤 10시~아침 6시에 연장', '', 2], ['휴일 한 시간', '8시간까지', 1.5], ['휴일 8시간을 넘으면', '', 2]].map(([t, n, k]) => lgRow(t, n, num(Math.round(h * k)))).join('') };
}

/* 연차수당 — monthly: 통상임금(월), days: 못 쓴 날. 시급을 원 단위로 반올림한 뒤 8시간(engine/labor.mjs leaveDaily 와 같은 순서) */
export function leaveView({ monthly, days }) {
  const ask = !(monthly > 0) ? '월급을 넣어 주세요' : monthly < 100000 ? '월급은 만원 단위로 넣어 주세요. 300만원이면 300' : unitHint(monthly / 10000, 100000, 300) || (!(days > 0) ? '못 쓴 연차가 며칠인지 넣어 주세요' : days > 100 ? '연차는 100일까지 볼 수 있어요' : '');
  if (ask) return { ask };
  const h = Math.round(monthly / 209), d = h * 8, v = Math.round(d * days);
  return { label: `연차 ${days}일을 돈으로 받으면`, value: v, sub: `세금 떼기 전이에요. 하루에 ${won(d)}`, rows: lgRow('한 시간', '월급 ÷ 209시간', num(h)) + lgRow('하루', '× 8시간', num(d)) + lgRow(`${days}일`, '', num(v)),
    ways: [1, 3, 5, 10, 15].map((n) => lgRow(`${n}일`, '', num(d * n), n === days)).join('') };
}
/* 전세대출 이자와 월세 — deposit: 보증금, own: 내 돈, rate: 대출 연 %, conv: 전월세전환율 연 % */
export function jeonseView({ deposit, own = 0, rate: r, conv = 4.5 }) {
  const ask = !(deposit > 0) ? '보증금을 넣어 주세요' : deposit < 1000000 ? '보증금은 만원 단위로 넣어 주세요. 2억이면 20,000' : unitHint(Math.max(deposit, own) / 10000, 10000000, 20000) || (own >= deposit ? '내 돈으로 다 낼 수 있어서 빌리지 않아도 돼요' : r == null || r < 0 || r > 20 ? '금리는 0~20% 사이로 넣어 주세요' : '');
  if (ask) return { ask };
  const P = deposit - own, m = (x) => Math.round(P * x / 1200), rent = m(conv), d = rent - m(r);
  return { label: `${money(P)} 빌리면 한 달 이자`, value: m(r), sub: `1년이면 ${won(Math.round(P * r / 100))}. 빌린 돈은 나갈 때 갚아요`,
    rows: lgRow('전세대출 이자', `연 ${rateText(r / 100)}`, num(m(r))) + lgRow('같은 돈을 월세로 돌리면', `전환율 ${rateText(conv / 100)}`, num(rent)) + (d ? lgRow(d > 0 ? '전세가 한 달에 덜 드는 돈' : '월세가 한 달에 덜 드는 돈', '', num(Math.abs(d)), 1) : ''),
    ways: [...new Set([2.5, 3, 3.5, 4, 4.5, 5, r])].filter((x) => x > 0).sort((a, b) => a - b).map((x) => lgRow(`연 ${rateText(x / 100)}`, '', num(m(x)), x === r)).join('') };
}
/* 주택 재산세 — price: 공시가격 */
export function propView({ price, oneHome = true }) {
  const ask = !(price > 0) ? '공시가격을 넣어 주세요' : price < 10000000 ? '공시가격은 만원 단위로 넣어 주세요. 3억이면 30,000' : unitHint(price / 10000, 10000000, 30000);
  if (ask) return { ask };
  const a = propertyTax(price, { oneHome }), b = propertyTax(price, { oneHome: !oneHome });
  return { label: '1년 재산세', value: a.total, sub: !a.september ? '금액이 작아서 보통 7월에 한 번만 내요' : `7월에 ${won(a.july)}, 9월에 ${won(a.september)}${a.tax <= 200000 ? '. 사는 곳에 따라 7월에 한 번에 내기도 해요' : ''}`,
    rows: lgRow('세금 매기는 금액', `공시가격의 ${pct(a.ratio, 0)}`, num(a.base)) + lgRow('재산세', '', num(a.tax)) + lgRow('도시지역분', '0.14%', num(a.urban)) + lgRow('지방교육세', '재산세의 20%', num(a.educ)),
    ways: lgRow('집이 이것 하나뿐이면', '', num((oneHome ? a : b).total), oneHome) + lgRow('집이 여러 채면', '이 집만', num((oneHome ? b : a).total), !oneHome) };
}
/* 5월 종합소득세 — revenue: 1년 번 돈, exp: 경비로 빼는 비율 %, paid: 3.3% 를 뗐는지 */
export function incView({ revenue, exp, paid = true }) {
  const ask = !(revenue > 0) ? '1년 동안 번 돈을 넣어 주세요' : revenue < 100000 ? '번 돈은 만원 단위로 넣어 주세요. 3,000만원이면 3,000' : unitHint(revenue / 10000, 10000000, 3000) || (exp == null || exp < 0 || exp > 100 ? '경비율은 0~100% 사이로 넣어 주세요' : '');
  if (ask) return { ask };
  const of = (e) => { const x = incSettle(revenue, e / 100); return { ...x, out: x.total - (paid ? x.prepaid : 0) }; }, x = of(exp), say = (o) => (o < 0 ? '돌려받음' : o ? '더 냄' : '없음');
  return { label: !paid ? '5월에 낼 세금' : x.out < 0 ? '5월에 돌려받는 돈' : '5월에 더 낼 돈', value: Math.abs(x.out), sub: '나 혼자 공제만 넣은 금액이에요. 부양가족이나 연금이 있으면 세금이 더 줄어요',
    rows: lgRow('번 돈', '', num(revenue)) + lgRow('경비 뺀 소득', `경비 ${rateText(exp / 100)}`, num(x.income)) + lgRow('세금 매기는 금액', '기본공제 150만원을 뺀 것', num(x.base)) + lgRow('소득세', `세율 ${pct(x.rate, 0)} 구간`, num(x.tax)) + lgRow('지방소득세', '소득세의 10%', num(x.local)) + (paid ? lgRow('이미 뗀 3.3%', '', '−' + num(x.prepaid)) : ''),
    ways: [...new Set([20, 40, 60, 80, exp])].sort((a, b) => a - b).map((e) => { const y = of(e); return lgRow(`경비 ${rateText(e / 100)}`, paid ? say(y.out) : '', num(Math.abs(y.out)), e === exp); }).join('') };
}

/* 연봉 순위 — annual: 1년 세전. 그림은 근로소득 분포(engine/rank.mjs 와 같은 로그정규, σ 0.739) */
function rankSvg(annual, topPct) {
  const W = 320, H = 118, B = 96, MAX = 150000000, X = (v) => Math.min(v, MAX) / MAX * W, S = 0.739, M = Math.log(STAT.median);
  const f = (v) => (v <= 0 ? 0 : Math.exp(-((Math.log(v) - M) ** 2) / (2 * S * S)) / v), peak = f(Math.exp(M - S * S)), Y = (v) => B - f(v) / peak * 78;
  const line = (to) => { let d = `M0 ${B}`; for (let v = 0; v <= to; v += MAX / 100) d += `L${X(v).toFixed(1)} ${Y(v).toFixed(1)}`; return d + `L${X(to).toFixed(1)} ${Y(to).toFixed(1)}`; };
  const me = Math.min(annual, MAX), x = X(me), end = x > W - 60;
  return `<svg viewBox="0 0 ${W} ${H}" class="hb-dist" role="img" aria-label="근로소득 분포에서 내 자리, 상위 ${topPct}%"><path d="${line(MAX)}L${W} ${B}Z" class="d0"/><path d="${line(me)}L${x.toFixed(1)} ${B}Z" class="d1"/><path d="M${x.toFixed(1)} 8V${B}" class="d2"/><text x="${(end ? x - 6 : x + 6).toFixed(1)}" y="17"${end ? ' text-anchor="end"' : ''} class="d3">나</text>${[[0, '0', 'start'], [50000000, '5천만', 'middle'], [100000000, '1억', 'middle'], [MAX, '1억 5천만', 'end']].map(([v, t, a]) => `<text x="${X(v).toFixed(1)}" y="${H - 6}" text-anchor="${a}">${t}</text>`).join('')}</svg>`;
}
export function rankView({ annual }) {
  const ask = !(annual > 0) ? '1년 연봉을 넣어 주세요' : annual < 1000000 ? '연봉은 만원 단위로 넣어 주세요. 5,000만원이면 5,000' : unitHint(annual / 10000, 10000000, 5000);
  if (ask) return { ask };
  const r = rankOf(annual), near = Math.min(100, Math.max(1, Math.ceil(r.top * 100)));
  return { label: `연봉 ${money(annual)}이면`, text: `상위 ${r.topPct}%`, sub: r.top < 0.01 ? `직장인 1,000명 가운데 앞에서 ${Math.max(1, Math.ceil(r.top * 1000))}번째쯤이에요` : `직장인 100명 가운데 앞에서 ${near}번째쯤이에요`, svg: rankSvg(annual, r.topPct),
    ways: [0.5, 0.3, 0.2, 0.1, 0.05, 0.01].map((t) => { const at = Math.round(incomeAt(t) / 100000) * 100000; return lgRow(`상위 ${Math.round(t * 100)}%`, annual >= at ? '넘었어요' : `${money(at - annual)} 더`, money(at), annual >= at); }).join('') };
}
/* 나이대 안에서 — monthly: 세전 월급, key: AGE_INCOME.groups 의 key */
export function ageView({ monthly, key }) {
  const ask = !(monthly > 0) ? '한 달 월급을 넣어 주세요' : monthly < 100000 ? '월급은 만원 단위로 넣어 주세요. 300만원이면 300' : unitHint(monthly / 10000, 100000, 300);
  if (ask) return { ask };
  const A = AGE_INCOME, g = A.groups.find((x) => x.key === key) || A.groups[2], d = A.dist[g.key], b = A.brackets, r = ageRank(monthly, g.key), mid = Math.round(ageMedian(g.key) / 10000) * 10000;
  const mine = b.reduce((k, v, i) => (monthly >= v ? i : k), 0), top = Math.max(...d), gap = monthly - mid;
  const W = 320, w = 28, bars = d.map((p, i) => { const h = Math.max(1.5, p / top * 74); return `<rect x="${i * 32 + 2}" y="${(96 - h).toFixed(1)}" width="${w}" height="${h.toFixed(1)}" rx="3" class="${i === mine ? 'b1' : 'b0'}"/>${i === mine ? `<text x="${i * 32 + 16}" y="${(90 - h).toFixed(1)}" text-anchor="middle" class="d3">나</text>` : ''}<text x="${i * 32 + 16}" y="112" text-anchor="middle">${i ? (b[i] / 10000 >= 1000 ? '1천~' : b[i] / 10000) : '0'}</text>`; }).join('');
  return { label: `${g.label} 가운데`, text: `상위 ${r.topPct}%`, sub: Math.abs(gap) < 50000 ? `${g.label}의 딱 중간쯤이에요` : `${g.label} 중간 월급 ${money(mid)}보다 ${money(Math.round(Math.abs(gap) / 10000) * 10000)} ${gap > 0 ? '많아요' : '적어요'}`,
    svg: `<svg viewBox="0 0 ${W} 118" class="hb-dist" role="img" aria-label="${g.label} 월급 분포에서 내 자리, 상위 ${r.topPct}%">${bars}</svg>`,
    ways: A.groups.map((x) => lgRow(x.label, `평균 ${money(x.mean)}`, `상위 ${ageRank(monthly, x.key).topPct}%`, x.key === g.key)).join('') };
}

export const BOKBI_DEALS = { sale: '매매', jeonse: '전세', wolse: '월세' };
export const BOKBI_TYPES = { home: '주택', officetel: '오피스텔', other: '상가·토지' };

/* price: 매매가·보증금(원), monthly: 월세(원) */
export function bokbiView({ deal = 'sale', type = 'home', price, monthly = 0 }) {
  const rent = deal === 'wolse';
  const ask = unitHint(Math.max(price || 0, monthly || 0) / 10000, 10000000, 50000) || (rent && !(monthly > 0) ? '월세를 넣어 주세요' : rent && monthly >= 1000000000 ? '월세가 맞는지 확인해 주세요' : !rent && !(price > 0) ? (deal === 'sale' ? '집값을 넣어 주세요' : '전세 보증금을 넣어 주세요') : '');
  if (ask) return { ask };
  const b = brokerFee({ deal, type, price: price || 0, monthly }), hit = b.cap && b.fee === b.cap;
  const rows = (rent ? lgRow('거래금액', `보증금 + 월세 × ${b.times}`, num(b.base)) : '') + lgRow('상한 요율', type === 'other' ? '이 안에서 정해요' : hit ? `한도 ${won(b.cap)}에 걸렸어요` : '', pct(b.rate, 1)) + lgRow('복비', '', num(b.fee)) + lgRow('부가세 10%', '일반과세 중개소', num(b.vat)) + lgRow('부가세까지', '', num(b.total), true);
  return { label: `${rent ? `보증금 ${money(price || 0)}, 월세 ${money(monthly)}` : `${money(price)} ${BOKBI_DEALS[deal]}`} 복비 상한`, value: b.fee, sub: `부가세까지 ${won(b.total)}. ${deal === 'sale' ? '파는 쪽과 사는 쪽이' : '집주인과 세입자가'} 각각 내요`, rows };
}

/* 최저임금 월급 — 주 40시간은 고시대로 209시간, 그 밖은 주휴수당을 넣어 4.345주 */
export function minWageView({ wage, hours, year, nontax }) {
  const r = partTime({ wage, day: hours / 5, days: 5 }), monthly = hours === 40 ? wage * 209 : r.monthly;
  const c = partCuts(netPay({ monthly, nontax, year }), r.monthHours, year), net = monthly - c.off;
  return { monthly, net, sub: c.social ? `${c.job ? '4대보험' : '보험료'}과 세금을 빼면 약 ${won(net)}`.replace('료과', '료와') : c.job ? `고용보험만 떼면 약 ${won(net)}` : '한 달 60시간이 안 돼 4대보험을 떼지 않아요', how: hours === 40 ? `${num(wage)}원 × 209시간(주휴수당 포함)` : r.holiday ? `주급 ${won(r.weekly)}(주휴수당 포함) × 4.345주` : `주급 ${won(r.weekly)} × 4.345주. 주 15시간이 안 돼 주휴수당은 없어요` };
}

/* 내 월급이 최저임금에 맞는지 (2026-12-29). 넣는 돈: 매달 나오는 기본급·고정수당·상여와 현금 식대(최저임금법 제6조, 2024년부터 전액).
 * 연장·야간·휴일수당은 넣지 않는다. 주 40시간은 209시간, 그 밖은 (일한 시간 + 주휴) × 365 ÷ 7 ÷ 12 를 반올림 */
export const minWageHours = (h) => Math.round((h + (h >= 15 ? Math.min(h, 40) / 40 * 8 : 0)) * 365 / 84);
export function minWageCheck({ base, extra, meal, hours, wage }) {
  const paid = (base || 0) + (extra || 0) + (meal || 0);
  if (!(paid > 0)) return { ask: '기본급을 넣어 주세요' };
  if (paid > 100000000) return { ask: '금액이 맞는지 확인해 주세요. 만원 단위예요' };
  const month = minWageHours(hours), hourly = Math.floor(paid / month), need = wage * month, low = paid < need;
  return { paid, month, hourly, need, low, title: low ? `한 달에 ${won(need - paid)} 모자라요` : '최저임금을 지켰어요', text: `${won(paid)} ÷ ${month}시간 = 시급 ${won(hourly)}. 최저임금은 ${won(wage)}이라 한 달에 ${won(need)}은 받아야 해요` };
}
