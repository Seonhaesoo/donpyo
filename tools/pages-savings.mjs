/* 2026-12-26 나라가 얹어 주는 적금과 카드 할부
 *  /youth-savings/  청년미래적금 (data/savings-gov.mjs · engine/youth.mjs · src/js/youth-savings.js)
 *  /army-savings/   장병내일준비적금 (data/savings-gov.mjs · engine/army.mjs · src/js/army-savings.js)
 *  /installment/    카드 할부 수수료·리볼빙 (data/cardfee.mjs · engine/installment.mjs · src/js/installment.js)
 * 넣은 값은 주소·측정·저장소 어디에도 쓰지 않는다. */
import * as YS from '../engine/youth.mjs';
import * as AR from '../engine/army.mjs';
import * as IS from '../engine/installment.mjs';
import { YOUTH, YOUTH_SRC as Y, ARMY, ARMY_SRC as A } from '../data/savings-gov.mjs';
import { CARD_FEE, CARD_ASOF, CARD_SRC as C } from '../data/cardfee.mjs';
import { num, won, manwon, pct } from '../engine/fmt.mjs';
import { ext, hero, tile, field } from './pages-everyday.mjs';

const pick = (id, label, items, on) => `<label class="ye-f"><span id="${id}-l">${label}</span><select id="${id}">${items.map(([v, t]) => `<option value="${v}"${v === on ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
const chipsOf = (id, label, attr, items, on) => `<div class="quick-ex quick-add" id="${id}" role="group" aria-label="${label}">${items.map(([v, t]) => `<button type="button" ${attr}="${v}"${v === on ? ' class="on"' : ''} aria-pressed="${v === on}">${t}</button>`).join('')}</div>`;
/* 받는 돈이 무엇으로 이루어졌나 — 띠 하나와 타일 세 개 */
const parts = (p, items) => { const sum = items.reduce((a, x) => a + x[1], 0); return `<div class="sv-bar" id="${p}-bar" aria-hidden="true">${items.map((x, i) => `<i class="s${i}" style="width:${(x[1] / sum * 100).toFixed(2)}%"></i>`).join('')}</div>
<div class="tiles sv-parts">${items.map(([l, v, id], i) => tile(`<i class="s${i}"></i>${l}`, num(v), id)).join('')}</div>`; };

export function buildSavings(ctx) {
  const { write, shell, crumb, section, table, list, ad } = ctx;

  /* ---------- 청년미래적금 ---------- */
  {
    const url = '/youth-savings/', T = YOUTH.types, P = YOUTH.plus, r = YS.youthSavings({ monthly: 500000, type: 'normal', rate: YOUTH.base }), v = YS.plainSavings(500000, 36, 0.04);
    const best = YS.youthSavings({ monthly: 500000, type: 'local', rate: YOUTH.top }), W = Math.max(r.gain, v.net);
    const bar = (id, label, gain) => `<div class="sv-row"><span>${label}</span><div><i id="${id}-w" style="width:${(gain / W * 100).toFixed(1)}%"></i></div><b class="num" id="${id}">+${num(gain)}</b></div>`;
    const body = `
${crumb([['/savings/', '적금'], [null, '청년미래적금']])}
<h1 class="title">청년미래적금 계산기 — 3년 뒤 얼마 받을까</h1>
<p class="meta">다음 신청(3차)은 <b>${YOUTH.apply.when}</b> 예정 · 날짜는 아직 발표되지 않았습니다</p>
<div class="tx ev" id="ys"><form class="quick ye-form" id="ys-form">
<div class="ev-tabs sv-tabs" id="ys-type" role="group" aria-label="가입 유형">${Object.entries(T).map(([k, t], i) => `<button type="button" data-type="${k}" class="${i ? '' : 'on'}" aria-pressed="${!i}">${t.name}<small>+${pct(t.ratio, 0)}</small></button>`).join('')}</div>
<div class="ye-grid ye-grid2">${field('ys-monthly', '한 달에 넣을 돈', '만원', '50')}${field('ys-rate', '은행 금리', '%', '5')}</div>
${chipsOf('ys-m', '넣을 돈 고르기', 'data-m', [['10', '10만'], ['20', '20만'], ['30', '30만'], ['50', '50만 (최대)']], '50')}
${chipsOf('ys-r', '금리 고르기', 'data-r', [['5', '기본 5%'], ['6', '6%'], ['7', '7%'], ['8', '최고 8%']], '5')}
<p class="ev-msg" id="ys-msg" role="status"></p></form>
${hero('ys', { label: '일반형, 3년 뒤 받는 돈', value: num(r.total), unit: '원', sub: `내가 넣은 ${manwon(r.principal)}에 ${won(r.gain)}이 더 붙어요. 세금은 없습니다` })}
<div id="ys-more">${parts('ys', [['내가 넣은 돈', r.principal, 'ys-p'], ['정부기여금', r.contribution, 'ys-c'], ['이자', r.interest, 'ys-i']])}
<div class="sv-vs"><h2>보통 적금과 견주면</h2>
${bar('ys-a', '청년미래적금', r.gain)}${bar('ys-b', '보통 적금', v.net)}
<div class="sv-with">${field('ys-plain', '보통 적금 금리', '%', '4').replace('ev-f', 'ev-f sv-short')}<p id="ys-v">${won(r.gain - v.net)} 더 받아요. 보통 적금이 이만큼 주려면 금리가 <b>연 ${pct(r.same, 1)}</b>여야 해요</p></div></div></div></div>
<section class="section" id="check"><h2>나는 될까, 어느 유형일까</h2><p class="sub">2027년부터 일반형은 소득을 보지 않습니다. 나이만 맞으면 돼요</p>
<div class="tx ev" id="yq"><form class="quick ye-form" id="yq-form">
<div class="ye-grid ye-grid2">${field('yq-age', '만 나이', '세', '', { ph: '27', comma: false })}${field('yq-army', '군 복무 기간', '개월', '', { ph: '0', comma: false })}
${pick('yq-job', '지금 하는 일', [['none', '그 밖에'], ['sme', '중소기업'], ['local', '지방 중소기업'], ['shop', '소상공인']], 'none')}
<label class="ye-f ev-f" id="yq-inc-box" hidden><span id="yq-inc-l">지난해 총급여</span><span class="ev-in"><input id="yq-inc" type="text" inputmode="decimal" autocomplete="off" data-comma placeholder="3,200"><i>만원</i></span></label></div>
<div class="ye-grid ye-grid2" id="yq-plus" hidden><label class="ye-f wide"><span>가구 소득 (기준 중위소득과 비교)</span><select id="yq-house"><option value="unknown">잘 모르겠어요</option><option value="150">150% 이하</option><option value="200">150% 넘고 200% 이하</option><option value="over">200% 넘음</option></select></label></div>
<div class="ye-checks"><label id="yq-first-box" hidden><input type="checkbox" id="yq-first"> 지난해 처음 취업했어요</label><label><input type="checkbox" id="yq-fin"> 최근 3년 안에 금융소득종합과세 대상이었어요</label></div></form>
<div class="ev-verdict" aria-live="polite"><b id="yq-v">만 나이를 넣어 주세요</b><span id="yq-s">만 19~34세면 됩니다. 군 복무 기간은 6년까지 나이에서 빼 줘요</span></div>
<button class="btn btn-share" type="button" id="yq-use" hidden>이 유형으로 계산하기</button></div>
<p class="sub ev-cap">가구 소득이 몇 %인지는 <a href="/median-income/">기준 중위소득 계산기</a>에서 가늠할 수 있어요. 부부 둘이 살고 둘 다 벌면 기준이 50%p 높습니다(150% → 200%). 심사는 국세청에 신고된 소득으로 합니다.</p></section>
${section('2027년에 달라지는 것', null, `<div class="jan-kr">${table(['', '2026년', '2027년'], [
  { cells: ['일반형<br>소득', '연봉 7,500만원,<br>중위 200%까지', '<b>안 봄</b>'] },
  { cells: ['일반형<br>기여금', '6%', '6%'] },
  { cells: ['우대형<br>기여금', '12%', '<b>15%</b>'] },
  { cells: ['지방<br>중소기업', '없음', '<b>25%</b>'] },
])}</div><p class="sub ev-cap">이미 가입한 우대형도 오른 만큼을 2027년 1분기에 더 줄 예정입니다. 바뀐 가입 조건은 ${ext(Y.law, '조세특례제한법 제91조의25')}(2027년 1월 1일 시행)와 ${ext(Y.budget, '확정된 예산')}에 따른 것이에요.</p>`)}
${section('매달 50만원씩 넣으면', '3년 뒤 받는 돈 · 만원', `<div class="jan-kr">${table(['유형', '금리 5%', '금리 7%', '금리 8%'], Object.keys(T).map((k) => ({ cells: [T[k].name].concat([0.05, 0.07, 0.08].map((q) => num(YS.youthSavings({ monthly: 500000, type: k, rate: q }).total / 10000))) })))}</div>`)}
${section('우대형이 되려면', null, `<div class="jan-kr">${table(['', '지난해<br>총급여', '가구 소득<br>(중위)'], [
  { cells: ['중소기업 재직', `${manwon(P.wage)} 이하`, `${P.house}% 이하`] },
  { cells: ['지난해 첫 취업', `${manwon(P.wageFirst)} 이하`, `${P.houseFirst}% 이하`] },
  { cells: ['소상공인', `매출 ${manwon(P.sales)} 이하`, `${P.house}% 이하`] },
])}</div><p class="sub ev-cap">중소기업 우대형은 만기 한 달 전까지 모두 ${P.keep}개월 이상 중소기업에 다녀야 합니다. 이직은 두 번까지. 못 채우면 전체가 일반형 6%로 바뀝니다.</p>`)}
${ad()}
${section('자주 묻는 것', null, `<div class="doc">
<p><b>지금 신청할 수 있나요?</b> 2차 신청은 2026년 10월 16일에 끝났습니다. 3차는 ${ext(Y.result, '금융위원회')}가 ${YOUTH.apply.when} 중이라고만 밝혔고, 날짜가 나오면 여기도 바꿉니다.</p>
<p><b>지방 중소기업은 어디까지인가요?</b> 어느 지역이 들어가는지, 25% 유형의 소득 기준이 따로 있는지는 아직 확인되지 않았어요. 위 계산은 우대형과 같은 기준으로 봤습니다.</p>
<p><b>중간에 깨면요?</b> 정부기여금이 없어지고 이자에도 세금이 붙습니다. 퇴직, 폐업, 3개월 넘는 치료, 해외이주 같은 사유면 그대로 받아요.</p>
<p><b>청년도약계좌가 있으면요?</b> 둘을 같이 가질 수는 없습니다. 1·2차 때는 도약계좌의 혜택을 지키며 갈아탈 수 있었지만, 3차에도 되는지는 발표를 기다려야 해요. 도약계좌를 먼저 해지하지 마세요.</p>
<p><b>군 적금과 같이 되나요?</b> 됩니다. <a href="/army-savings/">장병내일준비적금</a>에 들었어도 가입할 수 있어요.</p></div>`)}
${section('이어서 계산하기', null, list([
  { href: '/savings/', title: '적금 이자 계산표', sub: '보통 적금은 세금 떼고 얼마' },
  { href: '/army-savings/', title: '장병내일준비적금', sub: '넣은 만큼 나라가 더 주는 군 적금' },
  { href: '/goal/', title: '1억 모으기 시계', sub: '매달 얼마씩 몇 년' },
  { href: '/median-income/', title: '기준 중위소득', sub: '우리 집은 몇 %' },
]))}
<p class="note">출처: 금융위원회 ${ext(Y.plan, '2027년 예산안')}·${ext(Y.result, '3차 모집 안내')}·${ext(Y.qa, '가입 문답')}·${ext(Y.need, '소득 및 가구 요건')}, 은행연합회 ${ext(Y.rate, '청년미래적금 금리')}. 매달 같은 돈을 넣고 이자는 단리로 셈합니다. 정부기여금에는 기본금리 ${pct(YOUTH.base, 0)}로 이자가 붙는다고 봤고, 금융위원회가 낸 예시와 1만원 안에서 맞습니다. 은행 우대금리는 급여이체·카드 사용 같은 조건을 채워야 받아요.</p>`;
    write(url, shell({ url, title: '청년미래적금 계산기 — 2027년 조건, 월 50만원 3년 만기 수령액 (일반형·우대형)',
      desc: `한 달에 넣을 돈과 유형을 고르면 정부기여금과 비과세 이자를 더해 3년 뒤 받는 돈이 나옵니다. 월 50만원이면 일반형 ${manwon(r.total)}, 지방 중소기업은 최고 금리로 ${manwon(best.total)}. 2027년 바뀌는 가입 조건도 확인하세요.`, body, nav: 'loan', scripts: ['/js/engine.js', '/js/youth-savings.js'] }));
  }

  /* ---------- 장병내일준비적금 ---------- */
  {
    const url = '/army-savings/', r = AR.armySavings({ months: 18, monthly: ARMY.limit, rate: 0.05 }), amounts = [200000, 300000, 400000, 550000];
    const body = `
${crumb([['/savings/', '적금'], [null, '장병내일준비적금']])}
<h1 class="title">장병내일준비적금 — 전역할 때 얼마 받을까</h1>
<p class="meta">군 복무 중에 넣은 돈만큼 나라가 더 줍니다 · 이자에 세금 없음</p>
<div class="tx ev" id="ar"><form class="quick ye-form" id="ar-form">
<div class="ye-grid ye-grid2">${field('ar-months', '남은 복무 기간', '개월', '18', { comma: false })}${field('ar-monthly', '한 달에 넣을 돈', '만원', '55')}</div>
${chipsOf('ar-t', '복무 기간 고르기', 'data-t', ARMY.terms.map(([n, m]) => [String(m), `${n} ${m}`]), '18')}
${chipsOf('ar-m', '넣을 돈 고르기', 'data-m', [['10', '10만'], ['20', '20만'], ['30', '30만'], ['40', '40만'], ['55', '55만 (최대)']], '55')}
<div class="ye-grid ye-grid2">${field('ar-rate', '은행 금리', '%', '5')}<p class="sub sv-hint" id="ar-hint">15개월부터는 모든 은행이 기본 5%예요</p></div>
<p class="ev-msg" id="ar-msg" role="status"></p></form>
${hero('ar', { label: '18개월 뒤 받는 돈', value: num(r.total), unit: '원', sub: `넣은 돈은 ${manwon(r.principal)}, 나머지 ${won(r.match + r.interest)}은 나라와 은행이 줘요` })}
<div id="ar-more">${parts('ar', [['내가 넣은 돈', r.principal, 'ar-p'], ['매칭지원금', r.match, 'ar-c'], ['은행 이자', r.interest, 'ar-i']])}</div></div>
${section('복무 기간별로 받는 돈', '만원 · 금리 5%', `<div class="jan-kr">${table(['한 달'].concat(ARMY.terms.map(([n, m]) => `${n.replace('·', '·<br>')}<br>${m}개월`)), amounts.map((m) => ({ cls: m === ARMY.limit ? 'on' : '', cells: [manwon(m)].concat(ARMY.terms.map(([, n]) => num(AR.armySavings({ months: n, monthly: m, rate: 0.05 }).total / 10000))) })))}</div>`)}
${section('꼭 챙길 것', null, `<ol class="sv-steps">
<li><b>은행 두 곳에 나눠 넣기</b><span>한 은행에 월 ${manwon(ARMY.bankLimit)}까지라, ${manwon(ARMY.limit)}을 채우려면 30만 + 25만으로 나눠요. 한도는 5만원 단위이고 중간에 못 바꿉니다</span></li>
<li><b>전역일까지 깨지 않기</b><span>중간에 해지하면 매칭지원금이 없고 이자에도 세금이 붙어요</span></li>
<li><b>전역하면 전역증 들고 은행으로</b><span>병역증이나 병적증명서도 됩니다. 매칭지원금은 정부가 따로 보내서 최대 3개월 걸려요</span></li></ol>`)}
${section('은행별 기본금리', `${ARMY.asof} 조회 · 연 % · 가입 기간별`, `<div class="jan-kr">${table(['은행', '6개월<br>미만', '6~11<br>개월', '12~14<br>개월', '15개월<br>부터'], Object.entries(ARMY.banks).map(([k, b]) => ({ cells: [k, b[0] === b[1] ? b[0].toFixed(1) : `${b[0].toFixed(1)}~${b[1].toFixed(1)}`, b[2].toFixed(1), b[3].toFixed(1), b[4].toFixed(1)] })))}</div><p class="sub ev-cap">급여이체나 청약통장 조건을 채우면 더 주는 은행도 있어요. ${ext(A.rate, '은행연합회 비교')}에서 확인하세요.</p>`)}
${ad()}
${section('자주 묻는 것', null, `<div class="doc">
<p><b>누가 들 수 있나요?</b> 현역병, 상근예비역, 사회복무요원, 대체복무요원입니다. 남은 복무 기간이 한 달 이상이면 되고, 가입 기간은 ${ARMY.maxMonths}개월까지예요.</p>
<p><b>2027년에도 가입할 수 있나요?</b> 됩니다. 비과세로 가입할 수 있는 기한이 ${ext(A.tax, '법 개정')}으로 ${ARMY.until}년 말까지 늘었어요.</p>
<p><b>늦게 가입하면요?</b> 넣지 않은 달의 지원금은 받을 수 없어요. 넣은 돈의 100%라서 한 달 늦으면 최대 ${manwon(ARMY.limit)}이 줄어듭니다.</p>
<p><b>예전 1% 이자지원금은요?</b> 2023년 말까지 넣은 돈에만 붙습니다. 지금 넣는 돈에는 없어서 계산에서 뺐어요.</p></div>`)}
${section('이어서 계산하기', null, list([
  { href: '/youth-savings/', title: '청년미래적금', sub: '군 적금과 같이 들 수 있어요' },
  { href: '/gov-pay/#table', title: '병사 월급', sub: '이등병부터 병장까지' },
  { href: '/savings/', title: '적금 이자 계산표', sub: '전역하고 드는 보통 적금' },
  { href: '/deposit/', title: '예금 이자', sub: '받은 목돈을 1년 맡기면' },
]))}
<p class="note">출처: ${ext(A.match, '병역법 시행령 제158조의2')}(입금액의 100%), ${ext(A.tax, '조세특례제한법 제91조의19')}(월 55만원·비과세), 은행연합회 ${ext(A.about, '상품 설명')}, 병무청 ${ext(A.term, '복무 기간')}. 남은 개월 수만큼 매달 같은 날 넣고 단리로 셈한 금액이라, 입금한 날에 따라 이자가 조금 다릅니다.</p>`;
    write(url, shell({ url, title: '장병내일준비적금 계산기 — 월 55만원, 전역할 때 받는 돈 (매칭지원금 100%)',
      desc: `남은 복무 기간과 한 달에 넣을 돈을 고르면 은행 이자와 매칭지원금을 더해 전역할 때 받는 돈이 나옵니다. 육군 18개월 월 55만원이면 ${manwon(r.total)}. 은행별 금리도 견줘 보세요.`, body, nav: 'loan', scripts: ['/js/engine.js', '/js/army-savings.js'] }));
  }

  /* ---------- 카드 할부 ---------- */
  {
    const url = '/installment/', price = 1000000, n = 12, q = 0.15, r = IS.installment(price, n, q), rv = IS.revolving(price, n, 0.17);
    const avg = CARD_FEE.map((x) => x[3]), lo = Math.min(...avg), hi = Math.max(...avg);
    const body = `
${crumb([['/', '홈'], [null, '카드 할부']])}
<h1 class="title">카드 할부 수수료 계산기</h1>
<div class="tx ev" id="is"><form class="quick ye-form" id="is-form">
<div class="ye-grid">${field('is-price', '물건값', '만원', '100')}${field('is-months', '할부', '개월', '12', { comma: false })}${field('is-rate', '수수료율', '%', '15')}</div>
${chipsOf('is-m', '개월 수 고르기', 'data-m', [3, 6, 10, 12, 24].map((x) => [String(x), `${x}개월`]), '12')}
${chipsOf('is-r', '수수료율 고르기', 'data-r', [['10', '10%'], ['15', '15%'], ['19.9', '19.9%']], '15')}
<p class="sub sv-hint">내 수수료율은 카드 앱이나 명세서에 나와요. 사람마다, 개월 수마다 다릅니다</p></form>
${hero('is', { label: '할부 수수료', value: num(r.fee), unit: '원', sub: `첫 달 ${won(r.first)}, 갈수록 줄어 마지막 달 ${won(r.last)}` })}
<div id="is-more"><div class="ev-verdict" aria-live="polite"><b id="is-v">무이자라면 ${won(r.fee)} 아껴요</b><span id="is-s">모두 ${won(r.total)}을 내요. 물건값의 ${pct(r.share, 1)}를 더 내는 셈입니다</span></div>
<details class="fold gp-fold"><summary><span>달마다 내는 돈</span><em id="is-n">12번</em></summary><div class="tbl gp-tbl"><table><thead><tr><th>회차</th><th>원금</th><th>수수료</th><th>내는 돈</th></tr></thead><tbody id="is-rows">${r.rows.map((x) => `<tr><td>${x.no}</td><td>${num(x.principal)}</td><td>${num(x.fee)}</td><td>${num(x.pay)}</td></tr>`).join('')}</tbody></table></div></details>
<div class="sv-vs"><h2 id="is-t">개월 수를 바꾸면</h2><div class="tbl"><table><thead><tr><th>할부</th><th>첫 달</th><th>수수료</th></tr></thead><tbody id="is-alt">${[3, 6, 10, 12, 18, 24].map((m) => { const x = IS.installment(price, m, q); return `<tr${m === n ? ' class="on"' : ''}><td>${m}개월</td><td>${num(x.first)}</td><td>${num(x.fee)}</td></tr>`; }).join('')}</tbody></table></div></div></div></div>
${section('이렇게 계산해요', null, `<div class="callout"><b>원금균등 방식 — 남은 할부금 × 수수료율 × 쓴 날 ÷ 365</b><br>원금은 매달 똑같이 나눠 갚고, 수수료는 아직 갚지 않은 돈에만 붙어요. 그래서 첫 달이 가장 많고 점점 줄어듭니다. 여기서는 한 달을 1년의 12분의 1로 봤어요.</div>`)}
${section('카드사별 할부 수수료율', `${CARD_ASOF} 여신금융협회 공시 · 연 %`, `<div class="jan-kr">${table(['카드사', '가장 낮은', '가장 높은'], CARD_FEE.map(([k, a, b]) => ({ cells: [k, a.toFixed(2), b.toFixed(2)] })))}</div><p class="sub ev-cap">2개월 할부부터의 수수료율입니다. ${ext(C.rate, '공시정보포털')}에서 은행 카드까지 볼 수 있어요.</p>`)}
${ad()}
<section class="section" id="revolving"><h2>리볼빙으로 넘기면</h2><p class="sub" id="is-rv-sub">같은 ${manwon(price)}을 연 17%로 넘기고, 매달 남은 돈의 10%씩만 갚을 때</p>
<div class="tiles">${tile('1년 뒤 남은 빚', num(rv.left), 'is-rv-left')}${tile('1년 동안 낸 수수료', num(rv.fee), 'is-rv-fee')}${tile('12개월 할부라면', '빚 0', 'is-rv-in')}</div>
<p class="sub ev-cap">할부는 끝나는 달이 정해져 있지만 리볼빙은 빚이 계속 남습니다. 카드사 여덟 곳의 결제성 리볼빙 평균 수수료율은 ${lo}~${hi}%예요(${ext(C.revolving, `${CARD_ASOF} 공시`)}).</p></section>
${section('알아두면 좋은 것', null, `<div class="doc">
<p><b>중간에 다 갚아도 되나요?</b> 됩니다. 남은 기간의 수수료는 내지 않아요. 여윳돈이 생기면 카드 앱에서 먼저 갚는 편이 낫습니다.</p>
<p><b>산 물건에 문제가 있으면요?</b> 20만원 이상이고 3번 이상 나눠 내는 할부라면, 물건이 안 오거나 하자가 있을 때 남은 할부금을 내지 않겠다고 할 수 있어요(${ext(C.how, '할부항변권')}).</p>
<p><b>일부만 무이자라면요?</b> ‘12개월 중 앞의 몇 번은 고객 부담’ 같은 할부는 위의 달마다 내는 돈 표에서 그 회차 수수료만 더하면 됩니다. 수수료는 앞쪽이 가장 커요.</p></div>`)}
${section('이어서 계산하기', null, list([
  { href: '/car-loan/', title: '자동차 할부', sub: '차값·개월별 월 납입액' },
  { href: '/yearend/#card', title: '카드 얼마나 더 써야 공제될까', sub: '연말정산 카드 공제' },
  { href: '/percent/#off', title: '할인가 계산', sub: '할인과 무이자, 어느 쪽이 나을까' },
  { href: '/loan/', title: '대출 상환금', sub: '원리금균등으로 갚을 때' },
]))}
<p class="note">출처: 할부 수수료 식은 법제처 ${ext(C.how, '찾기쉬운 생활법령정보')}, 수수료율은 여신금융협회 ${ext(C.rate, '상품별 수수료율')}. 카드사는 실제 쓴 날짜로 셈하므로 산 날과 결제일에 따라 첫 달 수수료가 다르고, 나누어떨어지지 않는 몇 원은 첫 달에 넣었습니다. 리볼빙은 매달 10%씩 갚는다고 가정한 값이에요.</p>`;
    write(url, shell({ url, title: '카드 할부 수수료 계산기 — 3·6·12개월 할부 이자, 무이자면 얼마 아끼나',
      desc: `물건값과 개월 수, 수수료율을 넣으면 달마다 내는 돈과 할부 수수료가 나옵니다. 100만원을 12개월 연 15%로 나누면 수수료 ${won(r.fee)}. 카드사별 수수료율과 리볼빙 비교도 있습니다.`, body, nav: 'loan', scripts: ['/js/engine.js', '/js/installment.js'] }));
  }
}

export const savingsMethod = () => `<h2>청년미래적금·장병내일준비적금</h2>
<p>청년미래적금은 매달 넣은 돈에 정부기여금(2027년 일반형 6%, 우대형 15%, 지방 중소기업 25%)을 더하고, 넣은 돈에는 고른 금리로, 기여금에는 기본금리 5%로 3년 동안 단리 이자를 붙입니다. 이자소득세는 없습니다. 장병내일준비적금은 넣은 돈의 100%(병역법 시행령 제158조의2)와 단리 이자를 더합니다. 은행 우대금리는 직접 넣은 만큼만 반영합니다.</p>
<h2>카드 할부 수수료</h2>
<p>원금을 개월 수로 똑같이 나누는 원금균등 방식이고, 매달 수수료는 남은 할부금 × 연 수수료율 ÷ 12입니다. 카드사는 쓴 날짜로 셈하므로(÷ 365) 몇백 원쯤 다를 수 있습니다.</p>`;
export const savingsSources = () => `<li>청년미래적금 — 금융위원회 ${ext(Y.plan, '2027년 예산안')}·${ext(Y.result, '3차 모집 안내')}, ${ext(Y.law, '조세특례제한법 제91조의25')} · 장병내일준비적금 — ${ext(A.match, '병역법 시행령 제158조의2')}, ${ext(A.rate, '은행연합회 금리 비교')}</li>
<li>카드 할부·리볼빙 — ${ext(C.rate, '여신금융협회 공시정보포털')}(${CARD_ASOF}), 할부 수수료 식은 ${ext(C.how, '찾기쉬운 생활법령정보')}</li>`;
