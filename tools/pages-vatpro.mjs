/* 2026-12-26 부가세와 중도 입사·퇴사 월급
 *  /vat/      공급가액·부가세·합계, 간이·일반과세자 한 해 세금 (engine/vat.mjs · src/js/vat.js)
 *  /prorate/  중도 입사·퇴사 월급 일할계산 (engine/prorate.mjs · src/js/prorate.js)
 * 넣은 값은 주소·측정·저장소 어디에도 쓰지 않는다. */
import * as VT from '../engine/vat.mjs';
import * as PR from '../engine/prorate.mjs';
import { vatSplit } from '../engine/percent.mjs';
import { num, won, manwon } from '../engine/fmt.mjs';
import { ext, hero, tile, field } from './pages-everyday.mjs';

/* 모두 2026-12-26 원문 대조 */
const V = {
  law: 'https://www.law.go.kr/법령/부가가치세법', decree: 'https://www.law.go.kr/법령/부가가치세법시행령/제111조',
  nts: 'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7693&mi=2272',                 /* 국세청 「부가가치세 개요」 — 신고 기간, 1억 400만원, 업종별 부가가치율 */
  free: 'https://nts.go.kr/nts/na/ntt/selectNttInfo.do?nttSn=1322109&mi=40581',                    /* 국세청 문답 — 4,800만원 미만도 신고 의무는 있음 */
  basic: 'https://www.law.go.kr/법령/국세기본법/제5조',
};
const P = {
  moel: 'https://www.moel.go.kr/minwon/fastcounsel/fastcounselView.do?inetDcssMngId=202207271258535691000',   /* 고용노동부 빠른인터넷상담 답변(2022.7) — 근기 1455-24422(1981.8.11), 근기 68207-690(1999.3.24) */
  moel2: 'https://www.moel.go.kr/minwon/fastcounsel/fastcounselView.do?inetDcssMngId=201510121036138921000',  /* 같은 곳(2015.10) — 200만 ÷ 30일 × 16일 = 1,066,666원 */
  pension: 'https://www.law.go.kr/법령/국민연금법/제17조', health: 'https://www.law.go.kr/법령/국민건강보험법/제69조',
  tax: 'https://www.law.go.kr/법령/소득세법/제137조', pay: 'https://www.law.go.kr/법령/근로기준법/제36조',
};

export function buildVatPro(ctx) {
  const { write, shell, crumb, section, table, list, ad, today } = ctx;

  /* ---------- 부가세 ---------- */
  {
    const url = '/vat/', s = vatSplit(1100000, true), T = VT.VAT_TYPES, due = VT.vatDue(today), jan = due.month === 1;
    const ex = { sales: 60000000, card: 50000000, buy: 30000000, type: 'shop' }, r = VT.vatYear(ex), t = VT.vatText(r, ex.type);
    const row = (id, label, v) => `<div class="vt-row">${field(`vt-${id}`, label, '원', num(v))}<button type="button" class="btn btn-share" data-c="${id}" aria-label="${label} 복사">복사</button></div>`;
    const rates = [...new Set(Object.values(T).map((x) => x.rate))];
    const body = `
${crumb([['/', '홈'], [null, '부가세']])}
<h1 class="title">부가세 계산기</h1>
<div class="tx ev" id="vt"><form class="quick ye-form" id="vt-form">
${row('supply', '공급가액 (부가세 빼고)', s.supply)}
${row('total', '합계 (부가세 넣고)', s.total)}
<div class="quick-ex quick-add" role="group" aria-label="합계 금액 고르기">${[110000, 550000, 1100000, 3300000].map((x) => `<button type="button" data-t="${x}">${manwon(x).replace(/원$/, '')}</button>`).join('')}</div></form>
${hero('vt', { label: '부가세 10%', value: num(s.vat), unit: '원', sub: '합계 110만원 = 공급가액 100만원 + 부가세 10만원' })}
<div class="btn-row vt-copy"><button type="button" class="btn btn-share" data-c="vat">부가세 복사</button><button type="button" class="btn" data-c="all">세 금액 모두 복사</button></div>
<p class="sub ev-cap">두 칸 가운데 아는 금액만 넣으세요. 단위는 원이고 ‘110만’처럼 적어도 됩니다. 원 아래는 반올림해요.</p></div>
<section class="section" id="due"><h2>다음 신고는 언제까지</h2>
<div class="vt-date"><b>${due.month}월 ${due.day}일<small>${due.year}년 · ${due.dow}요일</small></b><span>신고와 납부 모두 이날까지입니다</span></div>
<div class="jan-kr">${table(['누가', '언제 번 돈'], jan ? [
    { cells: ['일반과세자 (개인)', `${due.year - 1}년 7~12월`] }, { cells: ['간이과세자', `${due.year - 1}년 1~12월`] }, { cells: ['법인', `${due.year - 1}년 10~12월`] },
  ] : [{ cells: ['일반과세자 (개인)', `${due.year}년 1~6월`] }, { cells: ['법인', `${due.year}년 4~6월`] }])}</div>
<p class="sub ev-cap">${ext(V.nts, '국세청 안내')}와 ${ext(V.basic, '국세기본법 제5조')} 기준. 25일이 주말이나 공휴일이면 다음 날로 넘어갑니다.</p></section>
<section class="section" id="year"><h2>간이과세자와 일반과세자, 세금이 얼마나 다를까</h2><p class="sub">한 해 금액을 부가세가 든 값으로 넣어 주세요. 단위는 원, ‘6000만’처럼 적어도 됩니다</p>
<div class="tx ev" id="vy"><form class="quick ye-form" id="vy-form">
<label class="ye-f"><span>업종</span><select id="vy-type">${Object.entries(T).map(([k, x]) => `<option value="${k}"${k === ex.type ? ' selected' : ''}>${x.name}</option>`).join('')}</select></label>
${field('vy-sales', '한 해 매출', '원', num(ex.sales))}
${field('vy-card', '그중 카드·현금영수증으로 받은 돈', '원', num(ex.card), { ph: '없으면 비워 두기' })}
${field('vy-buy', '매입 (세금계산서·카드로 산 것)', '원', num(ex.buy), { ph: '없으면 비워 두기' })}
<p class="ev-msg" id="vy-msg" role="status"></p></form>
<div id="vy-out" aria-live="polite"><div class="ev-verdict"><b id="vy-v">${t[0]}</b><span id="vy-s">${t[1]}</span></div>
<div class="vt-two jan-kr"><div class="tile"><small>간이과세자</small><span class="num" id="vy-simple">${won(r.simple.tax)}</span><p id="vy-a">${t[2]}</p></div>
<div class="tile"><small id="vy-general-l">일반과세자</small><span class="num" id="vy-general">${won(r.general.tax)}</span><p id="vy-b">${t[3]}</p></div></div></div></div>
<p class="sub ev-cap">카드 매출 공제(1.3%, 한 해 1,000만원까지)는 소매·음식·숙박·미용처럼 손님에게 영수증을 주는 업종만 받아요. 다른 업종이면 그 칸을 비워 두세요. 농산물 매입 공제와 전자신고 공제는 넣지 않은 어림값입니다.</p></section>
${ad()}
${section('간이과세자는 매출의 몇 %를 낼까', '업종별 부가가치율 × 10% · 공제 전', `<div class="jan-kr">${table(['업종', '부가가치율', '매출의'], rates.map((x) => ({ cells: [Object.values(T).filter((y) => y.rate === x).map((y) => y.name).join('<br>'), `${Math.round(x * 100)}%`, `${(x * 10).toFixed(1)}%`] })))}</div>
<p class="sub ev-cap">한 해 매출이 1억 400만원보다 적은 개인사업자만 간이과세자가 됩니다. 부동산임대업은 4,800만원, 도매업·광업·전문직은 매출이 적어도 안 돼요.</p>`)}
${section('자주 묻는 것', null, `<div class="doc">
<p><b>매출이 4,800만원보다 적으면 신고도 안 하나요?</b> 간이과세자는 세금만 면제되고 신고는 해야 합니다(${ext(V.free, '국세청 답변')}). 한 해 중간에 문을 열었다면 12개월로 늘려서 따져요.</p>
<p><b>간이과세자도 세금계산서를 끊을 수 있나요?</b> 지난해 매출이 4,800만원 이상이면 끊을 수 있습니다. 그보다 적거나 올해 처음 문을 연 간이과세자는 영수증만 끊을 수 있어요.</p></div>`)}
${section('이어서 계산하기', null, list([
    { href: '/guide/vat-period/', title: '부가세 신고기간', sub: '2027년 날짜와 준비할 것' },
    { href: '/guide/tax-invoice/', title: '전자세금계산서 발행', sub: '12월분은 1월 11일까지' },
    { href: '/income-tax/', title: '종합소득세', sub: '5월에 따로 내는 세금' },
    { href: '/freelance/', title: '프리랜서 3.3%', sub: '떼고 받는 돈, 거꾸로 계약 금액' },
    { href: '/percent/', title: '퍼센트 계산기', sub: '할인가·증감률' },
    { href: '/nhis/', title: '건강보험료', sub: '자영업자는 지역가입자' },
  ]))}
<p class="note">출처(2026년 12월 26일 원문 대조): ${ext(V.nts, '국세청 부가가치세 개요')}, ${ext(V.law, '부가가치세법')} 제46조·제61~63조·제69조, ${ext(V.decree, '시행령')} 제109조·제111조. 카드 매출 공제 1.3%는 2026년 12월 22일 공포된 개정으로 2027년 말까지 이어집니다. 면세 물건에는 부가세가 없습니다.</p>`;
    write(url, shell({ url, title: `부가세 계산기 — 공급가액·합계에서 부가세 10% 바로, ${due.year}년 ${due.month}월 신고 기한`,
      desc: `공급가액이나 부가세 포함 합계 한 칸만 넣으면 나머지가 바로 나오고 복사할 수 있습니다. 간이과세자와 일반과세자의 한 해 부가세를 업종별로 견주고, 다음 신고 기한 ${due.year}년 ${due.month}월 ${due.day}일도 확인하세요.`, body, scripts: ['/js/engine.js', '/js/vat.js'] }));
  }

  /* ---------- 중도 입사·퇴사 월급 ---------- */
  {
    const url = '/prorate/', pay = 3000000, date = `${today.slice(0, 7)}-11`, r = PR.prorate({ pay, date, kind: 'in' }), t = PR.prorateText(r, pay);
    const n = PR.prorateNet({ pay, part: r.calendar, kind: 'in', y: r.y, d: r.d }), u = PR.netText(n);
    const who = ['가장 흔한 방법', '규정에 30일로<br>적은 회사', '일하는 날에<br>일요일을 더해', '시급으로 바꿔<br>하루 8시간씩'];
    const day = (d, days) => num(Math.floor(pay * (days - d + 1) / days));
    const body = `
${crumb([['/monthly/', '월급 실수령액'], [null, '중도 입사·퇴사']])}
<h1 class="title">중도 입사·퇴사 월급 계산기</h1>
<div class="tx ev" id="pr"><form class="quick ye-form" id="pr-form">
<div class="seg pr-seg" role="radiogroup" aria-label="입사한 달인가요, 퇴사한 달인가요"><label><input type="radio" name="pr-kind" id="pr-in" checked><span>입사한 달</span></label><label><input type="radio" name="pr-kind" id="pr-out"><span>퇴사한 달</span></label></div>
<div class="ye-grid ye-grid2">${field('pr-pay', '월급 (세전)', '만원', '300')}
<label class="ye-f"><span id="pr-date-l">첫 출근일</span><input id="pr-date" type="date" min="2000-01-01" max="2100-12-31" value="${date}"></label></div>
<div class="quick-ex quick-add" id="pr-m" role="group" aria-label="월급 고르기">${[220, 250, 300, 350].map((m) => `<button type="button" data-m="${m}"${m === 300 ? ' class="on"' : ''} aria-pressed="${m === 300}">${m}만</button>`).join('')}</div></form>
${hero('pr', { label: t.label, value: num(r.calendar), unit: '원', sub: t.sub })}
<div id="pr-more"><section class="section"><h2>회사마다 셈이 달라요</h2>
<div class="jan-kr pr-ways">${table(['나누는 법', '셈', '받는 돈'], t.rows.map((x, i) => ({ cls: i ? '' : 'on', cells: [`${x[0]}<small>${who[i]}</small>`, `<span id="pr-r${i}">${x[1]}</span>`, `<span id="pr-v${i}">${num(x[2])}</span>`] })))}</div>
<div class="callout"><b>법에 정한 방법은 없습니다.</b> 회사 규정이 먼저이고, 규정이 없으면 그달 날짜로 나누는 것이 일반적이며 유급일로 나눠도 된다고 고용노동부가 ${ext(P.moel, '답했어요')}. 취업규칙이나 근로계약서를 먼저 보세요.</div></section>
<section class="section"><h2>세금과 보험료를 떼면</h2><p class="sub">그달 날짜로 나눈 금액 기준 · 본인 1인 · 어림값</p>
<div class="tiles pr-net">${tile('떼는 돈', num(n.off), 'pr-off')}${tile(u.label, num(n.net), 'pr-net')}</div>
<div class="ledger jan-kr" id="pr-lines">${u.lines.map((x) => `<div class="lg-row"><div class="lbl"><span>${x[0]}</span></div><span class="num">${x[1]}</span></div>`).join('')}</div>
<p class="sub ev-cap" id="pr-why">${u.why}</p></section></div></div>
${ad()}
${section('월급 300만원, 며칠에 입사하면 얼마', '원 · 세전 · 그달 날짜로 나눈 값', `<div class="jan-kr">${table(['입사일', '30일인 달', '31일인 달'], [2, 5, 10, 15, 20, 25].map((d) => ({ cells: [`${d}일`, day(d, 30), day(d, 31)] })))}</div>`)}
${section('자주 묻는 것', null, `<div class="doc">
<p><b>주말도 다닌 날로 세나요?</b> 그달 날짜로 나누는 회사는 주말까지 셉니다. 11일에 입사했다면 11일부터 말일까지 모두예요. 연장근로처럼 더 일한 돈은 따로 더해야 합니다(${ext(P.moel2, '고용노동부 답변')}).</p>
<p><b>마지막 월급은 언제 받나요?</b> 퇴사하고 14일 안에 받아야 합니다(${ext(P.pay, '근로기준법 제36조')}). 서로 합의하면 늦출 수 있어요.</p></div>`)}
${section('이어서 계산하기', null, list([
    { href: '/retire/', title: '퇴직금', sub: '입사일과 퇴사일로 세전·세후' },
    { href: '/annual/', title: '연차수당', sub: '못 쓴 연차는 며칠, 얼마' },
    { href: '/unemployment/', title: '실업급여', sub: '하루 얼마씩 며칠 받나' },
    { href: '/monthly/', title: '월급 실수령액표', sub: '한 달을 다 채우면' },
  ]))}
<p class="note">주 5일, 하루 8시간, 토요일은 무급 휴무일로 봤습니다. 원 아래는 버립니다. 떼는 돈은 비과세 식대가 없다고 보고, ${ext(P.pension, '국민연금법 제17조')}·${ext(P.health, '국민건강보험법 제69조')}에 따라 입사한 달은 1일 입사일 때만 보험료를 넣었습니다. 퇴사한 달은 ${ext(P.tax, '소득세법 제137조')}에 따라 세금을, 회사에서 건강보험료를 정산하므로 실제와 다릅니다. <a href="/method/">계산 기준 보기</a></p>`;
    write(url, shell({ url, title: '중도 입사·퇴사 월급 계산기 — 일할계산, 30일·그달 날짜·209시간 비교',
      desc: `월급과 첫 출근일 또는 마지막 근무일을 넣으면 그달에 받을 돈이 나옵니다. 그달 날짜, 30일, 유급일, 209시간으로 나눈 금액을 나란히 견주고 세금과 보험료를 뺀 금액까지 어림해 드려요.`, body, nav: 'monthly', scripts: ['/js/engine.js', '/js/prorate.js'] }));
  }
}

export const vatProMethod = () => `<h2>부가세</h2>
<p>공급가액은 합계 ÷ 1.1, 부가세는 공급가액 × 10%이고 원 아래는 반올림합니다. 간이과세자 세금은 매출 × 업종별 부가가치율(15~40%) × 10%에서 매입의 0.5%를, 일반과세자 세금은 매출에 든 부가세에서 매입에 든 부가세를 뺍니다. 둘 다 카드·현금영수증 매출의 1.3%(한 해 1,000만원까지)를 더 빼고 10원 미만은 버립니다.</p>
<h2>중도 입사·퇴사 월급</h2>
<p>그달 날짜 수, 30일, 유급일(토요일을 뺀 날), 209시간의 네 가지로 나누고 원 아래는 버립니다. 떼는 돈은 그달 날짜로 나눈 금액에 고용보험료율과 간이세액표를 적용합니다. 국민연금과 건강보험은 1일에 입사했거나 퇴사한 달일 때 한 달 치를 넣고, 퇴사한 달의 세금은 정산이라 넣지 않습니다.</p>`;
export const vatProSources = () => `<li>부가세 — ${ext(V.nts, '국세청 부가가치세 개요')}, ${ext(V.law, '부가가치세법')}, ${ext(V.decree, '부가가치세법 시행령 제111조')}</li>
<li>중도 입사·퇴사 월급 — 고용노동부 ${ext(P.moel, '빠른인터넷상담 답변')}(근기 1455-24422), ${ext(P.pension, '국민연금법 제17조')}, ${ext(P.health, '국민건강보험법 제69조')}</li>`;
