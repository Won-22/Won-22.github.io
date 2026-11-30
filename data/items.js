/*
 * 홈 목록. 한 줄 = 항목 하나. 위에서부터 이 순서로 나오고, 같은 year끼리 묶여요.
 *
 *   id       영문 소문자·숫자·-  (상세 파일 이름과 같게)
 *   kind     "project" | "education" | "career" | "award"
 *   year     묶음 제목이 돼요. 예: "2026", "2018–2026"
 *   title    제목
 *   summary  한 줄 설명
 *   thumb    (선택) 마우스를 올리면 보이는 작은 사진
 *   detail   true면 data/items/<id>.js 상세 페이지로 이동, false면 목록에만 보여요
 *
 * 새 항목 추가: 아래에 한 줄 넣고, detail: true라면 data/items/<id>.js를 만들어요
 * (data/items/army.js처럼 짧은 파일을 복사해서 시작하면 편해요).
 */
window.PORTFOLIO = window.PORTFOLIO || {};
window.PORTFOLIO.items = [
  {
    id: "fitlog",
    kind: "project",
    year: "2026",
    title: { ko: "Fit Log 핏로그", en: "Fit Log" },
    summary: {
      ko: "링크 하나로 AI 에이전트 8개가 가격·사이즈·코디를 판정하는 쇼핑 앱",
      en: "Paste one link and eight AI agents judge price, size and outfits"
    },
    thumb: "assets/img/real/verdict.jpg",
    detail: true
  },
  {
    id: "ax-war",
    kind: "award",
    year: "2026",
    title: { ko: "AX인재전쟁 온라인\u00a0· 삼일PwC 과제", en: "AX Talent War Online · Samil PwC task" },
    summary: { ko: "7일 안에 가상 회사의 업무를 자동화, 참가자 2,916명 중 상위 5%", en: "Automated a fictional company's workflow in 7 days; top 5% of 2,916 participants" },
    thumb: "assets/img/ax-war/certificate.jpg",
    detail: true
  },
  {
    id: "skt-aleph",
    kind: "education",
    year: "2026",
    title: { ko: "K-뉴딜 SKT-ALEPH", en: "K-New Deal SKT-ALEPH" },
    summary: { ko: "2026년 9월 8일 – 12월 8일, 수료 예정", en: "8 Sep – 8 Dec 2026, in progress" },
    detail: false
  },
  {
    id: "army",
    kind: "career",
    year: "2018–2027",
    title: { ko: "육군 부사관 · 보안업무담당관", en: "Korean Army NCO · Security Officer" },
    summary: { ko: "정보병과 참모로 8년 4개월 복무, 2027년 2월 전역 예정", en: "Eight years and four months as an intelligence staff NCO; discharge scheduled Feb 2027" },
    detail: true
  }
];
