/*
 * 육군 부사관 상세 페이지 (project.html?id=army).
 * sections에 type별 블록을 추가하면 아래로 이어서 보여요. 종류는 data/items/fitlog.js 맨 위 설명 참고.
 */
window.PORTFOLIO = window.PORTFOLIO || {};
window.PORTFOLIO.details = window.PORTFOLIO.details || {};
window.PORTFOLIO.details.army = {
  lede: {
    ko: "20살에 육군 부사관으로 임관해 정보병과에서 보안업무담당관을 맡고 있어요. 2027년 2월 전역 예정이에요. 부대를 이끄는 지휘 직무가 아니라, 지휘관을 보좌하는 참모 직무예요.",
    en: "I joined the Korean Army as a non-commissioned officer at twenty and serve in the intelligence branch as a security officer, with discharge scheduled for February 2027. It is a staff role that supports the commander, not a command role leading a unit."
  },
  facts: [
    { label: { ko: "기간", en: "Period" }, value: { ko: "2018.10.02 – 2027.02.28 (전역 예정)", en: "2 Oct 2018 – 28 Feb 2027 (scheduled)" } },
    { label: { ko: "병과", en: "Branch" }, value: { ko: "정보병과", en: "Intelligence" } },
    { label: { ko: "직책", en: "Position" }, value: { ko: "보안업무담당관", en: "Security officer" } },
    { label: { ko: "직무 구분", en: "Role type" }, value: { ko: "참모", en: "Staff" } }
  ],
  sections: []
};
