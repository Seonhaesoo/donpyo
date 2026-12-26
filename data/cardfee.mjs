/* 카드 할부·리볼빙 수수료율(%) — 여신금융협회 공시정보포털 「상품별 수수료율」·「결제성 리볼빙 신용점수별 수수료율」(2026년 12월 조회 화면), 2026-12-26 직접 열어 옮김
 * [카드사, 할부 최저, 최고, 리볼빙 평균] — 은행계 카드는 표에서 뺐다. 할부는 2개월부터의 요율. 석 달에 한 번쯤 다시 본다 */
export const CARD_FEE = [
  ['국민', 8.6, 19.9, 17.41], ['롯데', 8.1, 19.9, 18.19], ['비씨', 10.9, 19.9, 16.16], ['삼성', 10, 19.9, 16.1],
  ['신한', 9.5, 19.9, 17.52], ['우리', 8.6, 19.9, 17.34], ['하나', 9.2, 19.95, 17.44], ['현대', 7.9, 19.9, 18.59],
];
export const CARD_ASOF = '2026년 12월';
export const CARD_SRC = {
  rate: 'https://gongsi.crefia.or.kr/portal/creditcard/creditcardDisclosureDetail2?cgcMode=2',
  revolving: 'https://gongsi.crefia.or.kr/portal/creditcard/creditcardDisclosureDetail30?cgcMode=30',
  how: 'https://www.easylaw.go.kr/CSA/template/hwp/csm/2984/2-1-3-2/parsed/content.view.html',
};
