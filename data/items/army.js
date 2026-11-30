/*
 * 육군 부사관 상세 페이지 (project.html?id=army).
 * sections에 type별 블록을 추가하면 아래로 이어서 보여요. 종류는 data/items/fitlog.js 맨 위 설명 참고.
 */
window.PORTFOLIO = window.PORTFOLIO || {};
window.PORTFOLIO.details = window.PORTFOLIO.details || {};
window.PORTFOLIO.details.army = {
  lede: {
    ko: "20살에 입대해 2018년 10월부터 8년 4개월 동안 육군 부사관으로 복무했고, 2027년 2월에 전역해요. 정보병과에서 부대를 이끄는 지휘 직무가 아니라, 지휘관을 보좌하는 참모 직무를 맡았어요.",
    en: "I enlisted at twenty and have served as a Korean Army NCO since October 2018, eight years and four months in all, with discharge in February 2027. In the intelligence branch I held a staff role supporting the commander, not a command role leading a unit."
  },
  facts: [
    { label: { ko: "기간", en: "Period" }, value: { ko: "2018.10.02 – 2027.02.28 (전역 예정)", en: "2 Oct 2018 – 28 Feb 2027 (scheduled)" } },
    { label: { ko: "병과", en: "Branch" }, value: { ko: "정보병과", en: "Intelligence" } },
    { label: { ko: "직책", en: "Position" }, value: { ko: "보안업무담당관", en: "Security officer" } },
    { label: { ko: "직무 구분", en: "Role type" }, value: { ko: "참모", en: "Staff" } }
  ],
  sections: []
};
