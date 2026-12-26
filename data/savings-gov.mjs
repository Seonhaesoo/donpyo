/* 나라가 얹어 주는 적금 — 청년미래적금(/youth-savings/)·장병내일준비적금(/army-savings/). 제도가 바뀌면 이 파일만 고친다
 * 2026-12-26 원문을 직접 열어 옮긴 값:
 *   청년미래적금  금융위원회 예산안 별첨(2026.8.31) 현행·개선 비교표와 만기수령금 예시, 예산 확정(12.3), 2차 결과·3차 일정(12.3), 카드뉴스(소득·가구요건), 조세특례제한법 제91조의25(2026.12.22 개정, 2027.1.1 시행)
 *   장병내일준비적금  병역법 시행령 제158조의2(입금액의 100%), 조세특례제한법 제91조의19(월 55만원·2029년 말까지 가입), 은행연합회 비교공시 기본금리
 * 3차 신청 날짜가 발표되면 YOUTH.apply 를, 장병 금리는 석 달에 한 번쯤 ARMY.banks 와 asof 를 고친다 */
export const YOUTH = {
  months: 36, limit: 500000, min: 1000,
  base: 0.05, top: 0.08,                       /* 기본금리는 모든 은행이 같고 은행별 우대가 2~3%p. 정부기여금에는 기본금리로 이자가 붙는다고 보면 금융위 예시 10개와 1만원 안에서 맞는다(test.mjs) */
  types: {                                      /* ratio: 2027년, was: 2026년 */
    normal: { name: '일반형', ratio: 0.06, was: 0.06 },
    plus: { name: '우대형', ratio: 0.15, was: 0.12 },
    local: { name: '지방 중소기업', ratio: 0.25, was: null },
  },
  age: [19, 34], serviceMax: 72,                /* 병역 기간은 6년까지 나이에서 뺀다 */
  plus: { wage: 36000000, wageFirst: 60000000, sales: 100000000, house: 150, houseFirst: 200, keep: 29 },
  apply: { round: 3, when: '2027년 1분기', fixed: false },
};
export const YOUTH_SRC = {
  plan: 'https://www.fsc.go.kr/no010101/87627',
  budget: 'https://www.fsc.go.kr/no010101/88308',
  result: 'https://www.fsc.go.kr/no010101/88309',
  qa: 'https://www.fsc.go.kr/no010101/87820',
  need: 'https://www.fsc.go.kr/no040101?cnId=3271',
  rate: 'https://portal.kfb.or.kr/compare/receiving_youth_future_2.php',
  law: 'https://www.law.go.kr/법령/조세특례제한법/제91조의25',
};
export const ARMY = {
  limit: 550000, bankLimit: 300000, unit: 50000, maxMonths: 24, match: 1, until: 2029,
  terms: [['육군·해병대', 18], ['해군', 20], ['공군·사회복무', 21]],
  asof: '2026년 12월 23일',
  bands: [[3, '1~2개월'], [6, '3~5개월'], [12, '6~11개월'], [15, '12~14개월'], [25, '15개월부터']],   /* 이 개월 수 '미만' */
  banks: {
    IBK기업: [4, 4, 4, 4.5, 5], KB국민: [4, 4, 4, 4.6, 5], 우리: [3.7, 3.7, 4, 4.3, 5], 신한: [3.5, 3.5, 4, 4.5, 5], 하나: [3.5, 3.5, 3.5, 4.6, 5],
    수협: [3.5, 3.5, 4, 4.5, 5], 제주: [3.5, 3.5, 4, 4.5, 5], iM뱅크: [3, 3, 4, 4.5, 5], 부산: [3, 3, 3.5, 4, 5], 전북: [3, 3, 3.6, 4.1, 5],
    경남: [3, 3, 3.7, 4.5, 5], 우체국: [3, 3, 4, 4.5, 5], 광주: [2.9, 3.2, 3.7, 4.2, 5], NH농협: [2.7, 2.8, 3, 4.5, 5],
  },
};
export const ARMY_SRC = {
  match: 'https://www.law.go.kr/법령/병역법시행령/제158조의2',
  tax: 'https://www.law.go.kr/법령/조세특례제한법/제91조의19',
  rate: 'https://portal.kfb.or.kr/compare/receiving_army_2.php',
  about: 'https://portal.kfb.or.kr/compare/receiving_army.php',
  term: 'https://mma.go.kr/contents.do?mc=usr0000041',
};
