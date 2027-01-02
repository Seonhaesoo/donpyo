/* 2026-12-26 1월에 많이 찾는 것
 *  /gov-pay/    공무원 봉급표·실수령액 (data/govpay.mjs · engine/govpay.mjs · src/js/gov-pay.js)
 *  /inflation/  물가 계산기 (data/cpi.mjs · engine/inflation.mjs · src/js/inflation.js)
 *  carPrepayBox — /car-tax/ 맨 위 연납 계산기 (engine/cartax.mjs · src/js/car-tax.js)
 *  cardBox      — /yearend/#card 카드 얼마나 더 (engine/yearend.mjs cardPlan · src/js/yearend.js)
 * 넣은 값은 주소·측정·저장소 어디에도 쓰지 않는다. */
import * as G from '../engine/govpay.mjs';
import * as IF from '../engine/inflation.mjs';
import * as CT from '../engine/cartax.mjs';
import * as YE from '../engine/yearend.mjs';
import { GOV } from '../data/govpay.mjs';
import { CPI_INDEX, CPI_NOW, CPI_SOURCE } from '../data/cpi.mjs';
import { YE_YEAR as YEAR } from '../data/rates.mjs';   /* 이 파일의 해는 연말정산 귀속 해 */
import { num, won, manwon, pct } from '../engine/fmt.mjs';
import { ext, seg, hero, tile, field, rows } from './pages-everyday.mjs';

const LAW_PAY = 'https://www.law.go.kr/법령/공무원보수규정', LAW_ALLOW = 'https://www.law.go.kr/법령/공무원수당등에관한규정';   /* 아래 법령은 모두 2026-12-26 원문 대조 */
const LAW_GEPS = 'https://www.law.go.kr/법령/공무원연금법/제67조', LAW_ARMY = 'https://www.law.go.kr/법령/군인연금법/제42조';
const LAW_CAR = 'https://www.law.go.kr/법령/지방세법/제128조', LAW_CAR_DECREE = 'https://www.law.go.kr/법령/지방세법시행령/제125조';
const LAW_DUE = 'https://www.law.go.kr/법령/지방세기본법/제24조';
const BUSAN_2027 = 'https://www.busan.go.kr/nbnews/1766023';   /* 부산시 2027년 자동차세 연납 안내(2026.12.3) — 공제율 5% */

const opts = (items, on) => items.map(([v, t]) => `<option value="${v}"${v === on ? ' selected' : ''}>${t}</option>`).join('');
const pick = (id, label, items, on) => `<label class="ye-f"><span id="${id}-l">${label}</span><select id="${id}">${opts(items, on)}</select></label>`;
export const GOV_YEARS = [[0, '2년 미만'], [2, '2~4년'], [5, '5년'], [6, '6년'], [7, '7년'], [8, '8년'], [9, '9년'], [10, '10~14년'], [15, '15~19년'], [20, '20~24년'], [25, '25년 이상']];

/* ---------- 자동차세 연납 계산기 ---------- */
/* 납부 마감 — 말일이 토·일이면 다음 평일(지방세기본법 제24조). 3·6·9월 말일이 공휴일인 해는 없다 */
export function carDue(year, month) {
  const last = new Date(Date.UTC(year, month, 0)), wd = last.getUTCDay();
  if (wd === 6) last.setUTCDate(last.getUTCDate() + 2); else if (wd === 0) last.setUTCDate(last.getUTCDate() + 1);
  return `${last.getUTCMonth() + 1}월 ${last.getUTCDate()}일`;
}
export function carPrepayBox(ny, section) {
  const t = CT.carTax(1999, { age: 5, year: ny }), P = [1, 3, 6, 9].map((m) => CT.carPrepay(t, m)), rate = pct(t.rate, 0);
  const jan31 = new Date(Date.UTC(ny, 0, 31)).getUTCDay();
  const box = `<div class="tx ev" id="cx" data-year="${ny}"><form class="quick ye-form" id="cx-form">
<div class="ye-grid">${field('cx-cc', '배기량', 'cc', '1,999')}${pick('cx-reg', '처음 등록한 해', Array.from({ length: 14 }, (_, i) => [ny - 1 - i, i === 13 ? `${ny - 1 - i}년 이전` : `${ny - 1 - i}년`]), ny - 4)}${pick('cx-late', '등록한 때', [['0', '1~6월'], ['1', '7~12월']], '0')}</div>
<div class="quick-ex quick-add" id="cx-ex" role="group" aria-label="배기량 고르기">${[['998', '경차 998cc'], ['1598', '1,598cc'], ['1999', '1,999cc'], ['2497', '2,497cc'], ['ev', '전기차']].map(([v, l]) => `<button type="button" data-cc="${v}"${v === '1999' ? ' class="on"' : ''} aria-pressed="${v === '1999'}">${l}</button>`).join('')}</div>
</form>
${hero('cx', { label: `${ny}년 1월에 한꺼번에 내면`, value: num(P[0].cut), unit: '원 아껴요', sub: `1년 세금 ${won(t.total)} → ${won(P[0].pay)}` })}
<div class="tbl cx-tbl"><table><thead><tr><th>내는 때</th><th>깎이는 비율</th><th>아끼는 돈</th><th>그때 내는 돈</th></tr></thead><tbody id="cx-rows">${P.map((p, i) => `<tr${i ? '' : ' class="on"'}><td>${p.month}월 16일<br>~${carDue(ny, p.month)}</td><td>${pct(p.share, 2)}</td><td>${num(p.cut)}</td><td>${num(p.pay)}</td></tr>`).join('')}</tbody></table></div>
<p class="sub ev-cap">9월 줄은 6월에 상반기분을 이미 냈을 때예요.${jan31 === 0 || jan31 === 6 ? ` 1월은 31일이 ${jan31 ? '토' : '일'}요일이라 ${carDue(ny, 1)}까지입니다.` : ''}</p>
<div class="btn-row cx-go"><a class="btn" href="https://www.wetax.go.kr/" target="_blank" rel="noopener">위택스에서 내기</a><a class="btn btn-share" href="https://etax.seoul.go.kr/" target="_blank" rel="noopener">서울은 이택스(ETAX)</a></div>
</div>`;
  const how = section('연납, 이것만 알면 돼요', null, '<div class="jan-kr">' + rows([
    ['할인율은 5%, 남은 기간에만', `1월에 내면 2~12월 334일분에만 적용돼 실제로는`, pct(0.05 * 334 / 365, 2)],
    [`${ny - 1}년에 연납했다면`, '신청하지 않아도 1월에 납부서가 와요', '내기만'],
    ['처음이라면', '위택스·이택스나 시·군·구청 세무과에서', '신청'],
    ['연납하고 차를 팔면', '넘긴 날 뒤의 세금은', '환급'],
  ]) + `</div><p class="sub ev-cap">할인율 ${rate}의 근거는 ${ext(LAW_CAR_DECREE, '지방세법 시행령 제125조')} 제6항, 계산 방법은 ${ext(LAW_CAR, '지방세법 제128조')} 제3항입니다. ${ny}년 1월분도 ${rate}로 ${ext(BUSAN_2027, '안내')}되고 있어요. 마감일이 쉬는 날이면 다음 날까지(${ext(LAW_DUE, '지방세기본법 제24조')}).</p>`);
  return { box, how };
}

/* ---------- 연말정산 — 카드 얼마나 더 써야 하나 ---------- */
export function cardBox(section) {
  const g = 42000000 - 2400000, c = YE.cardPlan(g, 15000000, 5000000);
  return `<section class="section" id="card"><h2>카드, 얼마나 더 써야 공제될까</h2><p class="sub">${YEAR}년 1월부터 12월까지 쓴 돈을 카드사 앱에서 보고 넣어 보세요</p>
<div class="tx ev" id="yk"><div class="quick ye-form"><div class="ye-grid">${field('yk-annual', '연봉', '만원', '4,200')}${field('yk-credit', '신용카드', '만원', '1,500')}${field('yk-check', '체크·현금영수증', '만원', '500')}</div></div>
<div class="ev-verdict" aria-live="polite"><b id="yk-v">공제가 시작됐어요. 지금 ${won(c.ded)} 공제</b><span id="yk-s">한도 ${manwon(c.cap)}까지 체크카드로 ${manwon(c.moreCheck)} 또는 신용카드로 ${manwon(c.moreCredit)} 더 쓰면 꽉 차요</span>
<div class="yk-bar" id="yk-bar" aria-hidden="true"><i style="width:${Math.min(100, c.used / (c.th * 2) * 100).toFixed(1)}%"></i><em></em></div><div class="yk-leg"><span>0원</span><span id="yk-th">공제 시작 ${manwon(c.th)}</span><span></span></div></div>
<div class="tiles"><div class="tile"><small>신용카드</small><span class="num">15%</span></div><div class="tile"><small>체크·현금영수증</small><span class="num">30%</span></div><div class="tile"><small>전통시장·대중교통</small><span class="num">40%</span></div></div>
<p class="sub ev-cap">총급여(연봉에서 식대 같은 비과세를 뺀 돈)의 25%까지는 공제가 없어요. 그때까지는 혜택 좋은 카드를, 넘긴 뒤에는 체크카드를 쓰는 게 낫습니다. 전통시장·대중교통은 한도가 따로 더 있어요. 위 계산기의 연봉·카드 칸과 이어져 있습니다.</p></div></section>`;
}

export function buildJanuary(ctx) {
  const { write, shell, crumb, section, table, list, ad } = ctx;

  /* ---------- 공무원 봉급표 ---------- */
  {
    const url = '/gov-pay/', Y = GOV.year, N = GOV.next, r = G.govPay({ grade: 'g9', step: 1 }), nx = N ? G.govPay({ grade: 'g9', step: 1, next: true }) : null;
    const line = (id, label, note, v, hide) => `<div class="lg-row" id="gp-r-${id}"${hide ? ' hidden' : ''}><div class="lbl"><span>${label}</span><small>${note}</small></div><span class="num" id="gp-${id}">${num(v)}</span></div>`;
    const man = (v) => (v / 100).toFixed(2);   /* 100원 단위 → 만원(소수 둘째 자리까지 정확) */
    const payTable = (grades) => { const n = Math.max(...grades.map(G.govSteps)); return `<div class="tbl gp-tbl"><table><thead><tr><th>호봉</th>${grades.map((g) => `<th>${GOV.rows[g][0].replace('·', '<br>')}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: n }, (_, i) => `<tr><td>${i + 1}</td>${grades.map((g) => `<td>${GOV.rows[g][2][i] ? man(GOV.rows[g][2][i]) : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; };
    const teacherTable = () => { const a = GOV.rows.teacher[2], h = a.length / 2; return `<div class="tbl gp-tbl"><table><thead><tr><th>호봉</th><th>봉급</th><th>호봉</th><th>봉급</th></tr></thead><tbody>${Array.from({ length: h }, (_, i) => `<tr><td>${i + 1}</td><td>${man(a[i])}</td><td>${i + 1 + h}</td><td>${man(a[i + h])}</td></tr>`).join('')}</tbody></table></div>`; };
    const fold = (title, note, inner, open) => `<details class="fold gp-fold"${open ? ' open' : ''}><summary><span>${title}</span><em>${note}</em></summary>${inner}</details>`;
    const A = GOV.jobs.army.grades;
    const starts = [['g9', 1], ['g7', 1], ['p1', 1], ['teacher', 9], ['hasa', 1], ['sowi', 1]].map(([g, s]) => { const x = G.govPay({ grade: g, step: s }); return { cells: [g === 'teacher' ? `교사 ${s}호봉` : x.name.replace('·', '<br>'), num(x.base), num(x.gross), num(x.net)] }; });
    const body = `
${crumb([['/salary/', '연봉'], [null, '공무원 봉급표']])}
<h1 class="title">${N ? `${N.year}·${Y}년` : `${Y}년`} 공무원 봉급표와 실수령액</h1>
${N ? `<p class="meta">${N.year}년 인상은 12월 29일 국무회의에서 정해졌어요. 호봉별 새 표는 아직 나오지 않아 ${Y}년 표를 함께 보여 드려요</p>` : ''}
<div class="tx ev" id="gp"><form class="quick ye-form" id="gp-form">
<div class="ev-tabs gp-tabs" id="gp-jobs" role="group" aria-label="직종">${Object.entries(GOV.jobs).map(([k, j], i) => `<button type="button" data-job="${k}" class="${i ? '' : 'on'}" aria-pressed="${!i}">${j.name}</button>`).join('')}</div>
<div class="quick-ex quick-add" id="gp-grades" role="group" aria-label="급수·계급">${GOV.jobs.general.grades.map((g, i) => `<button type="button" data-g="${g}" class="${i ? '' : 'on'}" aria-pressed="${!i}">${GOV.rows[g][0]}</button>`).join('')}</div>
<div class="ye-grid ye-grid2">${pick('gp-step', '호봉', Array.from({ length: G.govSteps('g9') }, (_, i) => [i + 1, `${i + 1}호봉`]), 1)}${pick('gp-years', '근무 기간', GOV_YEARS, 0)}</div>
</form>
${hero('gp', { label: '9급 1호봉, 한 달 실수령', value: num(r.net), unit: '원쯤', sub: `세전 ${won(r.gross)}에서 ${won(r.deductions)}을 떼요` })}
${N ? `<div class="gp-next" id="gp-next"><span class="gp-tag">${N.year}년 예상</span><b id="gp-n-net">실수령 ${won(nx.net)}쯤</b><span id="gp-n-sub">봉급 ${won(nx.base)}으로 본 값. 한 달 ${won(nx.net - r.net)} 늘어요</span><small>${ext(N.source, `${N.date} 국무회의`)}에서 정한 ${pct(N.raise, 1)}(7~9급 1호봉은 ${pct(N.first, 1)})로 어림한 값이에요. 2~5호봉이나 군인처럼 더 오르는 자리도 있어 새 표와 조금 다를 수 있습니다.</small></div>` : ''}
<details class="fold ye-more" id="gp-more"><summary><span>수당 더 넣기</span><em id="gp-more-n">배우자·자녀</em></summary><div class="ye-more-in"><div class="ye-checks"><label><input type="checkbox" id="gp-spouse"> 배우자 (월 ${manwon(GOV.family.spouse)})</label><label class="gp-t" hidden><input type="checkbox" id="gp-home"> 담임 (월 ${manwon(GOV.teacher.homeroom)})</label><label class="gp-t" hidden><input type="checkbox" id="gp-head"> 보직교사 (월 ${manwon(GOV.teacher.head)})</label></div>
<div class="ye-grid ye-grid2">${pick('gp-kids', '자녀 (19세 미만)', [0, 1, 2, 3, 4, 5].map((k) => [k, k ? `${k}명` : '없음']), 0)}</div>
<p class="sub">부부가 모두 공무원이면 가족수당은 한 사람만 받아요.</p></div></details>
<div class="gp-two"><div class="ledger"><div class="lg-head"><h2>받는 돈</h2><span>원 · 매달</span></div>
${line('base', '봉급', '봉급표 금액', r.base)}${line('assist', '직급보조비', '급수별로 정해진 금액', r.assist)}${line('teach', '교직수당', '교사 모두 월 25만원', 0, true)}${line('extra', '정근수당 가산금', '근무 기간에 따라', r.extra)}${line('family', '가족수당', '배우자·자녀', 0, true)}${line('meal', '정액급식비', '세금을 매기지 않는 식대', r.meal)}
<div class="lg-total"><span>세전 월급</span><span class="num" id="gp-gross">${num(r.gross)}</span></div></div>
<div class="ledger"><div class="lg-head"><h2>떼는 돈</h2><span>원 · 매달</span></div>
${line('pension', '<span id="gp-pl">공무원연금 9%</span>', '국민연금 대신 내요', r.pension)}${line('health', '건강보험', '근로자 부담 절반', r.health)}${line('care', '장기요양보험', '건강보험료에 붙어요', r.care)}${line('tax', '소득세', '간이세액표', r.tax)}${line('local', '지방소득세', '소득세의 10%', r.local)}
<div class="lg-total"><span>합계</span><span class="num" id="gp-ded">${num(r.deductions)}</span></div></div></div>
<div class="tiles">${tile('명절휴가비 · 설과 추석', num(r.holiday), 'gp-hol')}${tile('정근수당 · 1월과 7월', num(r.bonus), 'gp-bon')}${tile('1년 합계 (세전)', num(r.annual), 'gp-year')}</div>
<p class="sub ev-cap">시간외수당, 성과상여금, 위험근무수당처럼 사람마다 다른 돈은 넣지 않았어요. 실제 월급은 이보다 많은 경우가 많습니다.</p></div>
${N ? section(`${N.year}년에 얼마나 오르나`, `${N.date} 국무회의 통과 · ${N.year}년 1월 1일부터`, `<div class="jan-t">${table(['1호봉 봉급', `${Y}년`, `${N.year}년 어림`], ['g9', 'g8', 'g7', 'p1'].map((g) => ({ cells: [GOV.rows[g][0].replace('·', '<br>'), num(G.govBase(g, 1)), num(G.govPay({ grade: g, step: 1, next: true }).base)] })))}</div>
<p class="sub">수당까지 더한 9급 초임은 한 달 ${manwon(N.starter.nowMonth)}에서 ${manwon(N.starter.month)}쯤으로, 1년으로는 ${manwon(N.starter.year)}이 될 거라고 인사혁신처가 밝혔어요. 위 계산기는 시간외근무수당 같은 돈을 빼고 셈해서 이보다 적게 나와요.</p>
<div class="jan-t">${table(['달라지는 수당 (한 달)', '2026년', `${N.year}년`], N.allow.map((c) => ({ cells: c })))}</div>`) : ''}
${section('처음 들어가면 얼마', `${Y}년 1호봉 · 원 · 교사는 사범대를 나온 2급 정교사 기준`, `<div class="jan-t">${table(['', '봉급', '세전 월급', '실수령'], starts)}</div>`)}
<section class="section" id="table"><h2>${Y}년 봉급표</h2><p class="sub">한 달 봉급 · 단위 만원 · 213.30은 2,133,000원</p>
${fold('일반직', '9급~6급', payTable(GOV.jobs.general.grades), true)}
${fold('경찰·소방', '순경~경감', payTable(GOV.jobs.police.grades))}
${fold('교사', '유·초·중·고', teacherTable())}
${fold('군인 부사관', '하사~원사', payTable(A.slice(0, 4)))}
${fold('군인 장교·준위', '소위~소령', payTable(['junwi', ...A.slice(5)]))}
${fold('공안직', '교정·보호·출입국 등', payTable(GOV.jobs.safety.grades))}</section>
${section('병사 월급', `${Y}년 · 봉급표 별표 13`, `<div class="tiles gp-four jan-kr">${Object.entries(GOV.soldier).map(([k, v]) => tile(k, manwon(v))).join('')}</div>${list([{ href: '/army-savings/', title: '장병내일준비적금', sub: '월급에서 떼어 두면 전역할 때 얼마' }])}`)}
${ad()}
${section('자주 묻는 것', null, `<div class="doc">
${N ? `<p><b>${N.year}년 봉급표는 언제 나오나요?</b> 인상 내용은 ${N.date} 국무회의를 통과했고, 급수와 호봉별 금액은 관보에 공포될 때 나옵니다. 나오면 이 페이지도 새 표로 바꿉니다.</p>
<p><b>모두 ${pct(N.raise, 1)} 오르나요?</b> 공통으로 ${pct(N.raise, 1)}이고, 7~9급 1호봉은 ${pct(N.first, 1)} 올라요. ${Y}년에도 ${ext(GOV.raiseNow.source, `평균은 ${pct(GOV.raiseNow.avg, 1)}`)}였지만 7~9급 1호봉은 ${pct(GOV.raiseNow.first, 1)} 올랐습니다.</p>` : ''}
<p><b>5급부터는 왜 없나요?</b> 일반직 5급, 경찰 경정, 소방령부터는 호봉이 아니라 개인별 연봉을 정하는 연봉제입니다.</p>
<p><b>실제 떼는 연금이 왜 다르죠?</b> 기여금은 지난해 소득을 12달로 나눈 금액의 9%(군인 7%)예요. 여기서는 봉급과 위 수당, 명절휴가비, 정근수당만으로 어림했습니다.</p></div>`)}
${section('이어서 계산하기', null, list([
  { href: '/monthly/', title: '월급 실수령액표', sub: '회사원이라면 세전 월급으로 바로' },
  { href: '/salary/', title: '연봉 실수령액', sub: '연봉을 넣으면 한 달에 얼마' },
  { href: '/yearend/', title: '연말정산 미리보기', sub: '1월에 돌려받을까, 더 낼까' },
  { href: '/inflation/', title: '물가 계산기', sub: '월급이 물가만큼 올랐는지' },
]))}
<p class="note">출처: ${ext(GOV.source, `인사혁신처 ${Y}년 공무원 봉급표`)}(${ext(LAW_PAY, '공무원보수규정')} 별표 3·4·10·11·13), ${ext(LAW_ALLOW, '공무원수당 등에 관한 규정')} 제18조·제18조의3·별표 2·5·11·15, ${ext(LAW_GEPS, '공무원연금법 제67조')}, ${ext(LAW_ARMY, '군인연금법 제42조')}. 의무복무기간이 3년 이하인 군인은 정근수당 가산금이 없습니다. 근무 기간은 호봉으로 어림해 채워 두니 다르면 바꿔 주세요. 교원연구비와 군인 주택수당은 빠져 있습니다. <a href="/method/">계산 기준 보기</a></p>`;
    write(url, shell({ url, title: N ? `${N.year} 공무원 봉급표 — ${pct(N.raise, 1)} 인상 확정, 9급 1호봉 실수령과 ${Y}년 표` : `${Y} 공무원 봉급표·실수령액 — 9급·7급·경찰·소방·교사·군인`,
      desc: `직종과 급수, 호봉을 고르면 봉급과 직급보조비, 정액급식비를 더하고 공무원연금과 세금을 뺀 한 달 실수령액이 나옵니다. 9급 1호봉은 봉급 ${won(r.base)}, 실수령 ${manwon(r.net)}쯤.${N ? ` ${N.year}년에는 ${pct(N.raise, 1)} 오르고, 7~9급 1호봉은 ${pct(N.first, 1)} 오릅니다.` : ''}`, body, nav: 'salary', scripts: ['/js/engine.js', '/js/gov-pay.js'] }));
  }

  /* ---------- 물가 ---------- */
  {
    const url = '/inflation/', ys = IF.cpiYears(), last = ys[ys.length - 1], m = IF.priceMove(1000000, 2000, 'now');
    const from = ys.slice().reverse().map((y) => [y, `${y}년`]), to = [['now', CPI_NOW.label], ...from];
    const body = `
${crumb([['/', '홈'], [null, '물가']])}
<h1 class="title">물가 계산기 — 그때 돈, 지금 얼마</h1>
<div class="tx ev jan-kr" id="if"><form class="quick ye-form" id="if-form">
<div class="ye-grid ye-grid2">${field('if-amount', '금액', '만원', '100').replace('ev-f', 'ev-f wide')}${pick('if-from', '언제 돈을', [['now', CPI_NOW.label], ...from], 2000)}${pick('if-to', '언제 돈으로', to, 'now')}</div>
<div class="quick-ex quick-add" id="if-ex" role="group" aria-label="많이 찾는 해">${[1980, 1990, 2000, 2010, 2020].map((y) => `<button type="button" data-y="${y}"${y === 2000 ? ' class="on"' : ''} aria-pressed="${y === 2000}">${y}년</button>`).join('')}<button type="button" id="if-swap">거꾸로</button></div>
</form>
${hero('if', { label: `2000년의 100만원은 ${CPI_NOW.label}에`, value: IF.priceText(m.value), unit: '', sub: `물가가 ${pct(m.change, 1)} 올랐어요. 한 해 평균 ${pct(m.perYear, 1)}` })}
<div class="if-pic"><div id="if-svg">${IF.cpiSvg(2000, 'now')}</div><p class="ev-cap">소비자물가지수 · 연평균</p></div>
<div class="quick ye-form if-pay"><div class="ye-grid ye-grid2">${field('if-pay', '그 돈이 월급이라면, 지금 월급은? (선택)', '만원', '', { ph: '350' }).replace('ev-f', 'ev-f wide')}</div></div>
<div class="ev-verdict" id="if-verdict" aria-live="polite" hidden><b id="if-v"></b><span id="if-vs"></span></div></div>
${section('그때 100만원, 지금은', `${CPI_NOW.label} 기준`, '<div class="jan-kr">' + table(['그때', '지금 돈으로', '물가'], [1970, 1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020].map((y) => { const x = IF.priceMove(1000000, y, 'now'); return { cls: y === 2000 ? 'on' : '', cells: [`${y}년`, IF.priceText(x.value), `${x.times.toFixed(x.times < 10 ? 2 : 1)}배`] }; })) + '</div>')}
${ad()}
${section('최근 10년 물가', '전년 대비 · 연평균', table(['해', '지수', '오른 비율'], ys.slice(-10).reverse().map((y) => ({ cells: [`${y}년`, CPI_INDEX[y].toFixed(2), pct(CPI_INDEX[y] / CPI_INDEX[y - 1] - 1, 1)] }))))}
${section('이렇게 계산해요', null, `<div class="callout"><b>금액 × 바꿀 때의 지수 ÷ 그때 지수</b><br>2000년 지수 ${CPI_INDEX[2000]}, ${CPI_NOW.label} ${CPI_NOW.value}. 100만원 × ${CPI_NOW.value} ÷ ${CPI_INDEX[2000]} = ${IF.priceText(m.value)}</div>`)}
${section('이어서 계산하기', null, list([
  { href: '/negotiate/', title: '연봉 협상 근거', sub: '물가만큼 올리려면 얼마를 말할까' },
  { href: '/percent/#change', title: '증감률 계산', sub: '두 숫자 사이가 몇 %인지' },
  { href: '/deposit/', title: '예금 이자', sub: '이자가 물가를 따라가는지' },
  { href: '/minimum-wage/', title: '최저임금', sub: '해마다 얼마나 올랐나' },
]))}
<p class="note">출처: ${ext(CPI_SOURCE, '국가데이터처 소비자물가조사(KOSIS)')} 소비자물가지수, 전국, 2025년 = 100. ${ys[0]}~${last}년은 연평균이고 ${CPI_NOW.label}은 그달 지수입니다. 여러 물건값의 평균이라 집값이나 특정 물건값과는 다릅니다.</p>`;
    write(url, shell({ url, title: '물가 계산기 — 2000년의 100만원은 지금 얼마? (1965년~현재)',
      desc: `옛날 돈을 지금 돈으로 바꿔 봅니다. 2000년의 100만원은 ${CPI_NOW.label} 돈으로 ${IF.priceText(m.value)}. 1965년부터의 소비자물가지수로 계산하고, 월급이 물가만큼 올랐는지도 알려 줍니다.`, body, scripts: ['/js/engine.js', '/js/inflation.js'] }));
  }
}
