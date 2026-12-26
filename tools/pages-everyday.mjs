/* 2026-12-26 생활 계산기 네 장 — 한 주제 한 페이지(숫자별 페이지는 만들지 않음)
 *  /percent/     퍼센트 계산기 (engine/percent.mjs · src/js/percent.js)
 *  /pyeong/      평수 계산기 (engine/pyeong.mjs · src/js/pyeong.js)
 *  /prepay-fee/  중도상환수수료 계산기 (engine/prepay.mjs · src/js/prepay.js)
 *  /split/       더치페이(정산) 계산기 (engine/split.mjs · src/js/split.js)
 * 넣은 값은 주소·측정·저장소 어디에도 쓰지 않는다. */
import * as PC from '../engine/percent.mjs';
import * as PY from '../engine/pyeong.mjs';
import * as PP from '../engine/prepay.mjs';
import { num, won, manwon } from '../engine/fmt.mjs';

export const ext = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
export const FSC_PREPAY = 'https://www.fsc.go.kr/no010101/83833';                               /* 금융위원회 「1월 13일(월) 신규 대출부터 중도상환수수료율이 인하됩니다」 (2025.1.9) — 2026-12-26 원문 대조 */
const FSC_COOP = 'https://www.korea.kr/briefing/pressReleaseView.do?newsId=156723710';          /* 금융위원회 「내년부터 상호금융권도 중도상환수수료가 인하됩니다!」 (2025.10.22) — 같은 날 대조 */
const LAW_CONSUMER = 'https://www.law.go.kr/법령/금융소비자보호에관한법률/제20조';                /* 제1항 제4호 나목 — 같은 날 대조 */
const LAW_SUPPLY = 'https://www.law.go.kr/법령/주택공급에관한규칙/제21조';                        /* 제5항 주거전용면적·주거공용면적 — 같은 날 대조 */

export const seg = (id, label, items) => `<div class="seg ev-seg" id="${id}" role="group" aria-label="${label}">${items.map(([v, t], i) => `<button type="button" data-v="${v}" class="${i ? '' : 'on'}" aria-pressed="${!i}">${t}</button>`).join('')}</div>`;
export const hero = (p, o) => `<div class="hero" id="${p}-hero" aria-live="polite"><div class="hero-label" id="${p}-label">${o.label}</div><div class="hero-num"><span class="num" id="${p}-result">${o.value}</span><span class="unit" id="${p}-unit">${o.unit}</span></div><div class="hero-sub" id="${p}-sub">${o.sub}</div></div>`;
export const tile = (label, value, id = '') => `<div class="tile"><small${id ? ` id="${id}-l"` : ''}>${label}</small><span class="num"${id ? ` id="${id}"` : ''}>${value}</span></div>`;
export const field = (id, label, unit, value, o = {}) => `<label class="ye-f ev-f"><span id="${id}-l">${label}</span><span class="ev-in"><input id="${id}" type="text" inputmode="decimal" autocomplete="off"${o.comma === false ? '' : ' data-comma'} value="${value}"${o.ph ? ` placeholder="${o.ph}"` : ''}><i id="${id}-u">${unit}</i></span></label>`;
export const rows = (items) => `<div class="ledger">${items.map(([a, b, c]) => `<div class="lg-row"><div class="lbl"><span>${a}</span><small>${b}</small></div><span class="num">${c}</span></div>`).join('')}</div>`;

export function buildEveryday(ctx) {
  const { write, shell, crumb, section, table, list, ad, today } = ctx;

  /* ---------- 퍼센트 ---------- */
  {
    const url = '/percent/', M = PC.PERCENT_MODES, v0 = M.of.ex[0], r0 = PC.percentView('of', v0);
    const rates = [10, 20, 30, 50], prices = [10000, 30000, 50000, 100000];
    const body = `
${crumb([['/', '홈'], [null, '퍼센트']])}
<h1 class="title">퍼센트 계산기</h1>
<div class="tx ev" id="pc"><form class="quick ye-form" id="pc-form">
<div class="ev-tabs" id="pc-tabs" role="group" aria-label="무엇을 구할까요">${Object.entries(M).map(([k, m], i) => `<button type="button" data-mode="${k}" class="${i ? '' : 'on'}" aria-pressed="${!i}">${m.tab}</button>`).join('')}</div>
<div class="ye-grid ye-grid2" id="pc-fields">${[0, 1, 2].map((i) => field(`pc-${i}`, (M.of.fields[i] || [''])[0], (M.of.fields[i] || ['', ''])[1], i < 2 ? PC.dec(v0[i]) : '').replace('<label ', i < 2 ? '<label ' : '<label hidden ')).join('')}</div>
<div id="pc-vat" hidden>${seg('pc-inc', '부가세가 들어 있는 금액인가요', [['1', '부가세 포함 금액'], ['0', '부가세 별도 금액']])}</div>
<div class="quick-ex quick-add" id="pc-ex" role="group" aria-label="예시"></div>
</form>
${hero('pc', r0)}
<div class="tiles tx-tiles" id="pc-tiles">${r0.tiles.map((t) => tile(t[0], t[1])).join('')}</div></div>
${section('할인하면 얼마', '정가별로 내는 돈 · 원', table(['정가'].concat(rates.map((r) => `${r}%`)), prices.map((p) => ({ cells: [manwon(p)].concat(rates.map((r) => num(PC.discount(p, r).pay))) }))))}
${section('자주 틀리는 계산', null, rows([
  ['20% 할인에 10% 더', '30%가 아니라', PC.dec(PC.discount(100, 20, 10).rate) + '%'],
  ['50% 내렸다가 50% 오르면', '본전이 아니라 처음의', PC.dec(PC.pctOf(PC.pctOf(100, 50), 150)) + '%'],
  ['금리가 3%에서 4%로', '1%p 올랐고, 비율로는', '+' + PC.dec(PC.changeRate(3, 4)) + '%'],
  ['11만원에 든 부가세', '1만 1,000원이 아니라', won(PC.vatSplit(110000, true).vat)],
]))}
${ad()}
${section('계산식', null, table(['구할 것', '식'], [
  { cells: ['A의 B%', 'A × B ÷ 100'] },
  { cells: ['A는 B의 몇 %', 'A ÷ B × 100'] },
  { cells: ['증감률', '(나중 − 처음) ÷ 처음 × 100'] },
  { cells: ['할인가', '정가 × (100 − 할인율) ÷ 100'] },
  { cells: ['원래 가격', '할인가 ÷ (100 − 할인율) × 100'] },
  { cells: ['공급가액', '부가세 포함 금액 ÷ 1.1'] },
]))}
${section('이어서 계산하기', null, list([
  { href: '/vat/', title: '부가세 계산기', sub: '간이·일반과세자 세금과 신고 기한까지' },
  { href: '/split/', title: '더치페이 계산기', sub: '누가 누구에게 얼마 보낼지' },
  { href: '/negotiate/', title: '연봉 협상 근거', sub: '몇 % 올려 달라고 할까' },
  { href: '/freelance/', title: '프리랜서 3.3% 계산기', sub: '떼고 받는 돈, 거꾸로 계약 금액' },
  { href: '/deposit/', title: '예금 이자', sub: '금리 몇 %면 이자가 얼마' },
]))}
<p class="note">금액은 원 단위에서 반올림합니다. 가게마다 10원·100원 아래를 버리는 방식이 달라 조금 차이 날 수 있습니다. 넣은 숫자는 이 기기 밖으로 나가지 않습니다.</p>`;
    write(url, shell({ url, title: '퍼센트 계산기 — 몇 퍼센트인지, 증감률, 할인율, 부가세까지 한 번에',
      desc: 'A의 B%는 얼마인지, A는 B의 몇 퍼센트인지, 증감률, 추가 할인까지 겹친 할인가, 할인 전 원래 가격, 부가세 포함·별도를 숫자만 넣으면 바로 계산합니다.', body, scripts: ['/js/engine.js', '/js/percent.js'] }));
  }

  /* ---------- 평수 ---------- */
  {
    const url = '/pyeong/', d = PC.dec, S = PY.APT_SIZES.map((x) => PY.aptSize(x)), a84 = PY.aptSize(84);
    const x0 = PY.exclusive(84, 112, 0);
    const body = `
${crumb([['/', '홈'], [null, '평수']])}
<h1 class="title">평수 계산기</h1>
<div class="tx ev" id="py"><form class="quick ye-form" id="py-form">
<div class="ye-grid ye-grid2">${field('py-m2', '제곱미터', '㎡', '84')}${field('py-p', '평', '평', d(PY.toPyeong(84)))}</div>
<div class="quick-ex quick-add" role="group" aria-label="많이 찾는 넓이">${PY.APT_SIZES.map((x) => `<button type="button" data-m2="${x}">${x}㎡</button>`).join('')}<button type="button" data-p="34">34평</button></div>
</form>
${hero('py', { label: '84㎡는', value: d(a84.exPy), unit: '평', sub: `아파트 전용면적이면 흔히 ${a84.type}평형이라고 불러요` })}
<div class="ev-pic">
<div class="ev-draw" id="py-draw">${PY.sizeSvg(84, 59)}</div>
<div class="ev-side">
<p class="ev-key"><i class="k1"></i><b id="py-k1">84㎡</b> <span id="py-k1p">${d(PY.toPyeong(84))}평</span></p>
<p class="ev-key"><i class="k2"></i><b id="py-k2">59㎡</b> <span id="py-k2p">${d(PY.toPyeong(59))}평</span></p>
<p class="ev-diff" id="py-diff">59㎡보다 25㎡(${d(PY.toPyeong(25))}평) 넓어요</p>
<div class="quick-ex quick-add" id="py-vs" role="group" aria-label="견줄 넓이">${PY.APT_SIZES.map((x) => `<button type="button" data-vs="${x}"${x === 59 ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"'}>${x}㎡</button>`).join('')}</div>
<p class="ev-cap">넓이만 같은 정사각형이에요. 작은 칸 하나가 1평, 침대는 가로 1.5m · 세로 2m.</p>
</div></div></div>
${section('84㎡인데 왜 34평형?', null, `<div class="ev-stack" aria-hidden="true"><span style="flex:84"><b>전용 84㎡</b>${d(a84.exPy)}평</span><span class="c" style="flex:28"><b>공용</b>${d(PY.toPyeong(28))}평</span></div>
<p class="ev-sum">합쳐서 공급면적 <b>112㎡ = ${d(a84.supplyPy)}평</b></p>
<div class="doc"><p>84㎡는 현관문 안쪽, 우리 집만 쓰는 넓이(전용면적)입니다. 34평형은 여기에 계단·복도·현관 같은 공용면적을 더한 공급면적을 평으로 부르는 말이에요. 그래서 <b>실제로 쓰는 집은 ${d(a84.exPy)}평</b>입니다.</p></div>`)}
${section('아파트 크기 한눈에', '공급면적과 평형은 전용률 75%로 셈한 값 · 단지마다 조금씩 달라요', table(['전용', '전용 평수', '공급', '부르는 말'], S.map((s) => ({ cls: s.ex === 84 ? 'on' : '', cells: [`${s.ex}㎡`, `${s.exPy.toFixed(1)}평`, `${Math.round(s.supply)}㎡`, `${s.type}평형`] }))))}
${ad()}
<section class="section" id="ratio"><h2>전용률과 평당 가격</h2><p class="sub">분양 공고나 매물 정보에 적힌 면적을 넣어 보세요</p>
<div class="tx ev"><form class="quick ye-form" id="px-form"><div class="ye-grid ye-grid2">${field('px-ex', '전용면적', '㎡', '84')}${field('px-sup', '공급면적', '㎡', '112')}${field('px-price', '집값 (선택)', '만원', '', { ph: '80,000' })}</div></form>
<div class="tiles tx-tiles" id="px-out" aria-live="polite">${tile('전용률', d(x0.rate * 100) + '%', 'px-rate')}${tile('공급면적 평수', d(x0.supplyPy) + '평', 'px-py')}${tile('공급 평당 가격', '–', 'px-per')}${tile('전용 평당 가격', '–', 'px-perx')}</div><p class="ev-msg" id="px-msg" role="status"></p></div></section>
${section('이어서 계산하기', null, list([
  { href: '/bokbi/', title: '부동산 복비', sub: '매매·전세 중개보수' },
  { href: '/acquisition-tax/', title: '주택 취득세', sub: '전용 85㎡를 넘으면 세금이 더 붙어요' },
  { href: '/ltv/', title: 'LTV 대출 한도', sub: '집값에서 얼마까지 빌릴까' },
  { href: '/subscription/', title: '청약 가점', sub: '무주택·부양가족·통장 점수' },
]))}
<p class="note">1평 = 400/121㎡(약 3.3058㎡), 한 변이 6자(약 1.818m)인 정사각형입니다. 전용·공용면적 구분은 ${ext(LAW_SUPPLY, '주택공급에 관한 규칙 제21조')}를 따랐습니다.</p>`;
    write(url, shell({ url, title: '평수 계산기 — ㎡를 평으로, 평을 ㎡로 · 84㎡는 몇 평?',
      desc: `제곱미터와 평을 바로 바꿔 줍니다. 84㎡는 ${d(a84.exPy)}평, 59㎡는 ${d(PY.toPyeong(59))}평. 84㎡를 34평형이라고 부르는 까닭, 전용률과 평당 가격, 아파트 크기 비교 그림까지.`, body, nav: 'loan', scripts: ['/js/engine.js', '/js/pyeong.js'] }));
  }

  /* ---------- 중도상환수수료 ---------- */
  {
    const url = '/prepay-fee/', start = PP.addMonths(today, -12);
    const o = { amount: 50000000, rate: 0.0056, start, date: today, loanRate: 0.045, altRate: 0.025 * 0.846 };
    const c = PP.prepayCompare(o), kd = (s) => s.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, '$1년 $2월 $3일');
    const at = (rate, m) => PP.prepayFee({ amount: 100000000, rate, start: '2025-01-15', date: PP.addMonths('2025-01-15', m) }).fee;
    const ages = [[0, '바로'], [6, '6개월'], [12, '1년'], [18, '1년 반'], [24, '2년'], [30, '2년 반'], [36, '3년']];
    const body = `
${crumb([['/loan/', '대출 상환'], [null, '중도상환수수료']])}
<h1 class="title">중도상환수수료 계산기</h1>
<div class="tx ev" id="pf"><form class="quick ye-form" id="pf-form">
<label for="pf-amount">얼마를 미리 갚나요?</label>
<div class="quick-row"><div class="quick-in"><input id="pf-amount" type="text" inputmode="decimal" autocomplete="off" data-comma value="5,000"><span>만원</span></div></div>
<div class="quick-ex quick-add" role="group" aria-label="금액 고르기">${[1000, 3000, 5000, 10000].map((m) => `<button type="button" data-set="${m}">${manwon(m * 10000).replace(/원$/, '')}</button>`).join('')}</div>
<div class="ye-grid ye-grid2">${field('pf-rate', '수수료율', '%', '0.56', { comma: false })}
<label class="ye-f"><span>대출받은 날</span><input id="pf-start" type="date" min="1990-01-01" max="2100-12-31" value="${start}"></label></div>
</form>
${hero('pf', { label: '지금 갚으면 수수료', value: num(c.fee), unit: '원', sub: `하루에 ${won(c.perDay)}씩 줄어 ${kd(c.end)}부터 0원` })}
<details class="fold ye-more"><summary><span>갚는 날·면제 한도 바꾸기</span></summary><div class="ye-more-in"><div class="ye-grid ye-grid2">
<label class="ye-f"><span>갚는 날</span><input id="pf-date" type="date" min="1990-01-01" max="2100-12-31" value="${today}"></label>
<label class="ye-f"><span>수수료를 받는 기간</span><select id="pf-years"><option value="3">3년</option><option value="2">2년</option><option value="1">1년</option></select></label>
${field('pf-free', '면제 한도', '만원', '', { ph: '없으면 비워 두기' })}</div>
<p class="sub">수수료율·기간·면제 한도는 약정서나 은행 앱의 대출 화면에 적혀 있어요. 해마다 원금 일부를 수수료 없이 갚게 해 주는 약정이면 그 금액을 면제 한도에 넣으세요.</p></div></details>

<section class="section"><h2>지금 갚을까, 0원 될 때까지 기다릴까</h2>
<div class="quick ye-form" id="pf-form2">
${seg('pf-how', '갚을 돈은', [['cash', '통장에 있는 돈'], ['refi', '다른 대출로 갈아타기']])}
<div class="ye-grid ye-grid2">${field('pf-loan', '지금 대출 금리', '%', '4.5', { comma: false })}${field('pf-alt', '예금 금리 (세전)', '%', '2.5', { comma: false })}</div></div>
<div class="ev-verdict" id="pf-verdict" aria-live="polite"><b id="pf-v">지금 갚는 게 ${won(c.gain)} 이득</b><span id="pf-vs">기다리는 동안 이자가 ${won(c.keepCost)} 더 들어서 수수료보다 커요</span></div>
<div id="pf-time">${table(['갚는 날', '수수료', '더 드는 이자', '합계'], PP.prepayTimeline(o).map((r) => ({ cells: [r.date.slice(2).replace(/-/g, '.'), num(r.fee), num(r.cost), num(r.sum)] })))}</div>
<p class="sub ev-cap" id="pf-cap">더 드는 이자 = 대출 이자에서 그동안 받을 예금 이자(세금 15.4% 뺀 것)를 뺀 값</p></section></div>
${section('1억원을 갚을 때 수수료', '원 · 대출받고 지난 기간별 · 3년 동안 받는 약정', table(['지난 기간', '0.56%', '1.2%', '1.4%'], ages.map(([m, t]) => ({ cells: [t].concat([0.0056, 0.012, 0.014].map((r) => num(at(r, m)))) }))))}
${ad()}
${section('2025년 1월 13일부터 낮아졌어요', '은행 평균 수수료율 · 금융위원회 발표', table(['대출', '전', '후'], [
  { cells: ['주택담보대출 고정', '1.43%', '0.56%'] }, { cells: ['주택담보대출 변동', '1.25%', '0.55%'] }, { cells: ['전세·보증서 대출 변동', '0.95%', '0.40%'] }, { cells: ['신용대출 변동', '0.83%', '0.11%'] },
]) + `<div class="doc"><p>이날 이후 새로 맺은 대출은 은행이 <b>실제로 든 비용</b> 안에서만 수수료를 받을 수 있습니다. 그 전에 받은 대출은 약정서에 적힌 수수료율 그대로예요. 농협·수협·산림조합의 상호금융 대출은 2026년 1월 1일 이후 취급분부터 적용하기로 했습니다.</p>
<p>대출받고 <b>3년이 지나면</b> 다른 법령에 따로 정한 경우가 아니면 수수료를 받을 수 없습니다.</p></div>`)}
${section('계산식', null, `<div class="callout"><b>갚는 돈 × 수수료율 × 남은 날 ÷ 전체 날</b><br>5,000만원을 0.56%로, 3년 가운데 2년 남았을 때 갚으면 5,000만 × 0.56% × 2/3 = ${won(Math.floor(50000000 * 0.0056 * 2 / 3))}.</div>`)}
${section('이어서 계산하기', null, list([
  { href: '/loan/', title: '대출 상환액', sub: '매달 갚는 돈과 갈아타기 손익' },
  { href: '/dsr/', title: '대출 한도 (DSR)', sub: '갈아탈 때 얼마까지 나올까' },
  { href: '/deposit/', title: '예금 이자', sub: '갚지 않고 맡기면 세후 얼마' },
  { href: '/guide/loan-types/', title: '원리금균등·원금균등·만기일시', sub: '상환 방식에 따라 다른 이자' },
]))}
<p class="note">출처: ${ext(FSC_PREPAY, '금융위원회 보도자료(2025.1.9)')}, ${ext(FSC_COOP, '금융위원회 보도자료(2025.10.22)')}, ${ext(LAW_CONSUMER, '금융소비자 보호에 관한 법률 제20조')} 제1항 제4호 나목. 은행마다 날짜를 세는 법과 면제 조건이 달라 실제 금액은 조금 다를 수 있습니다. 기다릴 때 이자는 갚을 돈이 그동안 그대로 남아 있다고 보고 어림했고, 갈아탈 때 드는 인지세·설정 비용과 새 대출의 수수료는 넣지 않았습니다. <a href="/method/">계산 기준 보기</a></p>`;
    write(url, shell({ url, title: '중도상환수수료 계산기 — 지금 갚으면 얼마, 언제 0원 되나',
      desc: `갚을 돈과 수수료율, 대출받은 날을 넣으면 중도상환수수료와 0원이 되는 날을 바로 계산합니다. 지금 갚는 것과 기다리는 것 가운데 어느 쪽이 이득인지, 2025년 1월 13일부터 낮아진 은행 평균 수수료율까지.`, body, nav: 'loan', scripts: ['/js/engine.js', '/js/prepay.js'] }));
  }

  /* ---------- 더치페이 ---------- */
  {
    const url = '/split/';
    const body = `
${crumb([['/', '홈'], [null, '더치페이']])}
<h1 class="title">더치페이 계산기</h1>
<div class="tx ev" id="sp">
<div class="sp-peek" id="sp-peek" aria-hidden="true" hidden></div>
<form class="quick ye-form" id="sp-form">
<div class="sp-n"><b>몇 명이에요?</b><span><button type="button" id="sp-minus" aria-label="한 명 빼기">−</button><output class="num" id="sp-count">4명</output><button type="button" id="sp-plus" aria-label="한 명 더하기">+</button></span></div>
<div class="sp-names" id="sp-names"></div>
<div id="sp-items"></div>
<button type="button" class="btn btn-share sp-add" id="sp-add">+ 2차·술값·택시비 더하기</button>
</form>
<div class="hero" id="sp-hero" aria-live="polite"><div class="hero-label" id="sp-label">누가 누구에게</div><div id="sp-out"><p class="sp-ask">금액을 넣으면 바로 나와요</p></div><div class="hero-sub" id="sp-sub"></div></div>
<div class="sp-unit"><span>끝자리</span>${seg('sp-round', '끝자리 맞추기', [['100', '100원까지'], ['1000', '1,000원까지'], ['1', '1원까지']])}</div>
<div id="sp-more" hidden>
<div class="ledger"><div class="lg-head"><h2>한 사람씩</h2><span>원</span></div><div id="sp-each"></div></div>
<div class="ledger"><div class="lg-head"><h2>카톡으로 보내기</h2><span>고쳐 써도 돼요</span></div><textarea id="sp-text" class="copybox" rows="9" aria-label="카톡에 붙여 넣을 글"></textarea><div class="btn-row"><button type="button" class="btn" id="sp-copy">복사하기</button><button type="button" class="btn btn-share" id="sp-clear">모두 지우기</button></div></div>
</div></div>
<section class="section"><h2>이럴 때 눌러 보세요</h2><div class="sp-ex" id="sp-ex">
<button type="button" data-ex="even"><b>똑같이 나누기</b><span>한 명이 12만원을 다 냈을 때</span></button>
<button type="button" data-ex="drink"><b>술 안 마신 사람</b><span>술값은 마신 사람끼리</span></button>
<button type="button" data-ex="early"><b>먼저 간 사람</b><span>2차·택시비는 남은 사람만</span></button>
</div></section>
${section('이렇게 계산해요', null, rows([
  ['함께한 사람끼리만', '고기 12만원 4명, 술 4만 8,000원 3명이면 한 사람', '46,000원'],
  ['낸 돈은 빼 주고', '내가 12만원을 냈다면 받을 돈', '74,000원'],
  ['보내는 횟수는 가장 적게', '4명이 서로 주고받지 않고 많아야', '3번'],
]))}
${section('이어서 계산하기', null, list([
  { href: '/percent/', title: '퍼센트 계산기', sub: '할인가·부가세·증감률' },
  { href: '/couple/', title: '둘이 합쳐 얼마까지', sub: '두 사람 연봉으로 대출 한도' },
  { href: '/hourly/', title: '알바 월급', sub: '주휴수당까지 한 달에 얼마' },
]))}
<p class="note">끝자리를 맞추면 사람마다 한 단위(100원이면 100원) 안에서 차이가 날 수 있지만 보내는 돈과 받는 돈의 합은 늘 같습니다. 15명까지 됩니다. 이름과 금액은 저장하지 않고 이 기기 밖으로 보내지도 않습니다.</p>`;
    write(url, shell({ url, title: '더치페이 계산기 — 술 안 마신 사람, 먼저 간 사람까지 나누는 정산 계산기',
      desc: '여러 명이 따로 낸 돈을 한 번에 정산합니다. 1차·술값·택시비마다 함께한 사람만 고르면 누가 누구에게 얼마 보낼지 가장 적은 횟수로 알려 주고, 카톡에 붙여 넣을 글도 만들어 줍니다.', body, scripts: ['/js/engine.js', '/js/split.js'] }));
  }
}
