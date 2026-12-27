/* 계산기 목록 한 벌 — 첫 화면 아이콘, 「계산기 찾기」 창(src/js/finder.js), /tools/, 쪽 아래 「다른 계산기」가 모두 여기서 나온다 (2026-12-27)
 * [주소, 짧은 이름, 갈래, 아이콘, 찾는 말] — 이름은 단추에 들어가게 여덟 글자쯤으로 */
export const CATS = { pay: '급여·일', loan: '대출·저축', tax: '세금', home: '집·차', help: '지원금·연금', life: '생활' };

const p = (d) => `<path d="${d}"/>`, c = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
export const ICONS = {
  won: c(12, 12, 9) + p('M7.5 9l2.2 7L12 9l2.3 7 2.2-7M6.5 12h11'),
  bill: p('M3 6.5h18v11H3z') + c(12, 12, 2.6) + p('M6 9.5v5M18 9.5v5'),
  clock: c(12, 12, 9) + p('M12 7v5.2l3.4 2'),
  sun: c(12, 12, 4) + p('M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4'),
  moon: p('M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z'),
  cal: p('M4 6h16v14H4zM4 10h16M8 3.5V7M16 3.5V7'),
  shield: p('M12 3l7.5 3v5.5c0 4.6-3.1 7.7-7.5 9.5-4.4-1.8-7.5-4.9-7.5-9.5V6z') + p('M8.8 12l2.3 2.3 4.2-4.6'),
  search: c(11, 11, 6.5) + p('M16 16l4.5 4.5'),
  box: p('M4 8.5l8-4.5 8 4.5v8L12 21l-8-4.5zM4 8.5l8 4.5 8-4.5M12 13v8'),
  door: p('M6 21V4h9v17M3.5 21h17M12 12.5h.01M15 7h3.5v14'),
  hand: p('M4 13h3l3.5 3H15a1.8 1.8 0 0 0 0-3.6h-3M15 12.4l3.6-2a1.6 1.6 0 0 1 1.7 2.7L14 18.5H7L4 17') + c(12, 6, 2.6),
  chart: p('M4 20h16M7 17v-5M12 17V6M17 17v-8'),
  up: p('M4 17l5.5-5.5 3.5 3.5L20 8M15 8h5v5'),
  bank: p('M3.5 9.5L12 4l8.5 5.5zM5 20h14M6.5 10v7M10.2 10v7M13.8 10v7M17.5 10v7'),
  pig: p('M5 12a6.5 5.5 0 0 1 6.5-5.5h3L17.5 5v3a5 5 0 0 1 1.7 2.5H21v4h-2a7 7 0 0 1-2 2V19h-3v-1.5h-3V19H8v-2.4A5.5 5.5 0 0 1 5 12zM15.5 11h.01'),
  card: p('M3 6h18v12.5H3zM3 10h18M6.5 15h4'),
  home: p('M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5.5h4V20'),
  key: c(8, 15.5, 4) + p('M11 12.7L19.5 4M16 7.5l2.6 2.6'),
  car: p('M4 16.5v-4l2-5.5h12l2 5.5v4zM4 12.5h16M6.5 16.5V19M17.5 16.5V19M7.5 14.5h.01M16.5 14.5h.01'),
  gift: p('M4 10h16v10H4zM3 6.8h18V10H3zM12 6.8V20M12 6.8S7.5 6.5 7.8 4.6C8.200 2.900 11 3.500 12 6.800c1-3.300 3.800-3.900 4.200-2.200.3 1.900-4.200 2.200-4.200 2.200z'),
  doc: p('M6 3h8.500L19 7.500V21H6zM14 3v5h5M9 12.500h7M9 16.500h5'),
  pct: p('M18.500 5.500l-13 13') + c(7.5, 7.5, 2.5) + c(16.5, 16.5, 2.5),
  baby: c(12, 9, 5) + p('M10.200 8.500h.01M13.800 8.500h.01M10.500 11c1 .8 2 .8 3 0M6 21c.5-4 3-5.500 6-5.500s5.500 1.500 6 5.500'),
  people: c(9, 8.500, 3) + c(16.500, 9.500, 2.300) + p('M3.500 19.500c.4-4 2.600-5.800 5.500-5.800s5.100 1.800 5.500 5.800M16 14.200c2.500 0 4.200 1.500 4.500 4.600'),
  bolt: p('M13 3L5.500 13.500H11L10 21l8-11h-5.500z'),
  ruler: p('M4 4h16v16H4zM4 9h4M4 14h4M10 20v-4M15 20v-4'),
  star: p('M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z'),
};
export const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;

export const TOOLS = [
  ['/salary/', '연봉 실수령액', 'pay', 'won', '연봉계산기 세후 연봉 세전 실수령'],
  ['/monthly/', '월급 실수령액', 'pay', 'bill', '월급계산기 급여계산기 세후 월급 세전'],
  ['/wage/', '시급 계산기', 'pay', 'clock', '시급 일급 주급 월급 연봉 환산 바꾸기 시급계산기'],
  ['/juhyu/', '주휴수당', 'pay', 'sun', '주휴수당계산기 주휴 알바 15시간'],
  ['/insurance/', '4대보험', 'pay', 'shield', '4대보험계산기 사대보험 국민연금 건강보험 고용보험 사업주'],
  ['/hourly/', '알바 월급', 'pay', 'bill', '아르바이트 파트타임 알바계산기'],
  ['/retire/', '퇴직금', 'pay', 'box', '퇴직금계산기 퇴직소득세 퇴사'],
  ['/annual/', '연차', 'pay', 'cal', '연차계산기 휴가 연차 개수 입사일'],
  ['/leave/', '연차수당', 'pay', 'cal', '연차수당계산기 미사용'],
  ['/overtime/', '야근·휴일수당', 'pay', 'moon', '연장수당 야간수당 휴일근로 시간외'],
  ['/net/', '실수령으로 연봉', 'pay', 'search', '역산 세전 받으려면'],
  ['/bonus/', '성과급 세금', 'pay', 'up', '상여금 보너스 성과급 실수령 인센티브'],
  ['/freelance/', '프리랜서 3.3%', 'pay', 'doc', '3.3 2.2 원천징수 사업소득 기타소득 8.8'],
  ['/minimum-wage/2027/', '2027 최저임금', 'pay', 'clock', '최저시급 최저임금계산기 10700'],
  ['/ordinary-wage/', '통상임금', 'pay', 'doc', '통상임금계산기 해고예고수당 통상시급'],
  ['/prorate/', '중도 입퇴사 월급', 'pay', 'door', '일할계산 입사 퇴사 달'],
  ['/gov-pay/', '공무원 봉급표', 'pay', 'doc', '공무원 월급 호봉 경찰 소방 교사 군인 9급'],
  ['/rank/', '연봉 순위', 'pay', 'chart', '상위 몇 퍼센트 백분위'],
  ['/age/', '나이대별 월급', 'pay', 'chart', '평균 연봉 30대 40대 또래'],
  ['/tax-receipt/', '내 세금 영수증', 'pay', 'doc', '1년 세금 보험료'],
  ['/negotiate/', '연봉 협상 근거', 'pay', 'up', '이직 인상'],
  ['/history/', '실수령 6년 변화', 'pay', 'chart', '연도별 작년'],
  ['/time/', '시간으로 보는 물건', 'pay', 'clock', '세후 시급 몇 시간 일해야'],
  ['/loan/', '대출 이자', 'loan', 'bank', '대출계산기 대출이자계산기 원리금균등 원금균등 상환 주택담보대출 신용대출'],
  ['/dsr/', '대출 한도 DSR', 'loan', 'chart', 'dsr계산기 얼마까지 빌릴 스트레스'],
  ['/savings/', '적금 이자', 'loan', 'pig', '적금계산기 이자계산기 예금 세후'],
  ['/deposit/', '예금 이자', 'loan', 'bank', '예금이자계산기 정기예금 이자계산기'],
  ['/compound/', '복리 계산기', 'loan', 'up', '복리계산기 투자 적립식 수익률 72 법칙'],
  ['/averaging/', '물타기 계산기', 'loan', 'chart', '물타기계산기 평단가 평균단가 주식 코인 추가매수'],
  ['/goal/', '1억 모으기', 'loan', 'star', '목돈 저축 기간 목표'],
  ['/prepay-fee/', '중도상환수수료', 'loan', 'doc', '대출 갚기 조기상환'],
  ['/installment/', '카드 할부', 'loan', 'card', '할부계산기 할부 수수료 리볼빙 무이자'],
  ['/car-loan/', '자동차 할부', 'loan', 'car', '자동차할부계산기 오토론'],
  ['/youth-savings/', '청년미래적금', 'loan', 'pig', '청년도약계좌 정부기여금'],
  ['/army-savings/', '장병 적금', 'loan', 'pig', '장병내일준비적금 군인 군대'],
  ['/couple/', '둘이 합친 한도', 'loan', 'people', '부부 커플 합산 대출'],
  ['/yearend/', '연말정산', 'tax', 'doc', '연말정산계산기 환급 13월의 월급 카드 공제 미리보기'],
  ['/yearend/result/', '연말정산 결과', 'tax', 'search', '원천징수영수증 차감징수세액 결정세액 읽기'],
  ['/irp/', '연금저축·IRP', 'tax', 'pig', '연금저축세액공제 irp세액공제 퇴직연금 900만원'],
  ['/vat/', '부가세', 'tax', 'pct', '부가세계산기 공급가액 간이과세 일반과세'],
  ['/income-tax/', '종합소득세', 'tax', 'doc', '종소세 소득세계산기 5월'],
  ['/gift-tax/', '증여세', 'tax', 'gift', '증여세계산기 자녀 부모 배우자 공제'],
  ['/inheritance-tax/', '상속세', 'tax', 'people', '상속세계산기 일괄공제'],
  ['/capgain/', '양도소득세', 'tax', 'home', '양도세계산기 집 팔 때 1주택 비과세'],
  ['/acquisition-tax/', '취득세', 'tax', 'key', '취득세계산기 집 살 때 생애최초'],
  ['/property-tax/', '재산세', 'tax', 'home', '재산세계산기 공시가격 7월 9월'],
  ['/jongbu/', '종부세', 'tax', 'home', '종합부동산세 종부세계산기'],
  ['/car-tax/', '자동차세', 'tax', 'car', '자동차세계산기 연납 배기량 cc'],
  ['/overseas-stock/', '해외주식 세금', 'tax', 'up', '미국주식 양도세 250만원'],
  ['/wolse/', '월세 세액공제', 'tax', 'key', '월세 환급'],
  ['/jeonse/', '전세 vs 월세', 'home', 'key', '전세대출이자계산기 전월세전환율 전세대출'],
  ['/bokbi/', '복비', 'home', 'hand', '중개수수료계산기 부동산 중개보수 복비계산기'],
  ['/ltv/', 'LTV 한도', 'home', 'bank', 'ltv계산기 규제지역 주담대'],
  ['/pyeong/', '평수', 'home', 'ruler', '평수계산기 제곱미터 84 59'],
  ['/subscription/', '청약 가점', 'home', 'star', '청약가점계산기 무주택 통장'],
  ['/carcost/', '자동차 유지비', 'home', 'car', '유류비 기름값 보험료 감가'],
  ['/unemployment/', '실업급여', 'help', 'hand', '실업급여계산기 구직급여 고용보험'],
  ['/early-job/', '조기재취업수당', 'help', 'up', '조기취업수당 실업급여 남은 날 재취업'],
  ['/parental-leave/', '육아휴직 급여', 'help', 'baby', '육아휴직계산기 6+6'],
  ['/baby-benefit/', '출산 지원금', 'help', 'baby', '부모급여 아동수당 첫만남이용권'],
  ['/eitc/', '근로장려금', 'help', 'gift', '자녀장려금 근로장려금계산기'],
  ['/median-income/', '기준 중위소득', 'help', 'chart', '중위소득 몇 퍼센트 기초생활'],
  ['/nhis/', '건강보험료', 'help', 'shield', '건강보험료계산기 지역가입자 직장가입자 건보료'],
  ['/nhis/dependent/', '피부양자 자격', 'help', 'people', '건강보험 피부양자 탈락 조건'],
  ['/pension/', '국민연금', 'help', 'bill', '국민연금계산기 예상수령액 노령연금'],
  ['/rates/', '4대보험 요율', 'help', 'pct', '요율표 보험료율'],
  ['/percent/', '퍼센트', 'life', 'pct', '퍼센트계산기 증감률 몇프로'],
  ['/discount/', '할인율', 'life', 'gift', '할인율계산기 세일 추가할인 쿠폰 몇프로'],
  ['/split/', '더치페이', 'life', 'people', 'n빵 정산 나누기'],
  ['/electric/', '전기요금', 'life', 'bolt', '전기요금계산기 누진세 누진제 전기세'],
  ['/inflation/', '물가', 'life', 'chart', '화폐가치 옛날 돈 인플레이션'],
];
/* 첫 화면에 먼저 보이는 것 — 2026-12-27 네이버 한 달 검색량(연봉·대출·퇴직금·시급·적금 …)과 철(연말정산)로 고름 */
export const POPULAR = ['/salary/', '/monthly/', '/wage/', '/loan/', '/retire/', '/unemployment/', '/insurance/', '/juhyu/', '/savings/', '/yearend/', '/annual/', '/percent/'];
const BY = new Map(TOOLS.map((t) => [t[0], t]));
export const popular = POPULAR.map((h) => { if (!BY.has(h)) throw new Error('목록에 없는 계산기 ' + h); return BY.get(h); });
export const tile = ([href, name, cat, ic]) => `<a class="tl c-${cat}" href="${href}"><i>${icon(ic)}</i><b>${name}</b></a>`;
/* 이 쪽이 어느 계산기에 드는지 — 주소가 가장 길게 맞는 것 */
export const toolOf = (url) => TOOLS.filter((t) => url.startsWith(t[0])).sort((a, b) => b[0].length - a[0].length)[0];
export function siblings(url, max = 6) {
  const me = toolOf(url), out = me ? TOOLS.filter((t) => t[2] === me[2] && t !== me).slice(0, max - 2) : [];
  for (const t of popular) if (out.length < max && t !== me && !out.includes(t)) out.push(t);
  return out;
}
export const finderJs = () => `window.DONPYO_TOOLS=${JSON.stringify({ cats: CATS, icons: ICONS, popular: POPULAR, list: TOOLS })};\n`;
