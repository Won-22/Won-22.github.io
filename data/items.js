/*
 * 홈 목록. 한 줄 = 항목 하나. 위에서부터 이 순서로 나오고, 같은 year끼리 묶여요.
 *
 *   id       영문 소문자·숫자·-  (상세 파일 이름과 같게)
 *   kind     "project" | "education" | "career" | "award"
 *   year     상세 페이지 머리에 나오는 연도. 예: "2026", "2018–2027"
 *   start    타임라인 시작 "YYYY-MM"
 *   end      (선택) 타임라인 끝 "YYYY-MM". 없으면 점 하나, "now"면 진행 중
 *   title    제목
 *   summary  한 줄 설명
 *   thumb    (선택) 대표 사진
 *   detail   true면 data/items/<id>.js 상세 페이지로 이동, false면 목록에만 보여요
 *
 * 홈 타임라인은 start 순서대로 그려요. 이 파일의 순서는 상세 페이지 이전/다음 순서예요.
 * 새 항목 추가: 아래에 한 줄 넣고, detail: true라면 data/items/<id>.js를 만들어요
 * (data/items/army.js처럼 짧은 파일을 복사해서 시작하면 편해요).
 */
window.PORTFOLIO = window.PORTFOLIO || {};
window.PORTFOLIO.items = [
  {
    id: "fitlog",
    kind: "project",
    year: "2026",
    start: "2026-10",
    end: "now",
    title: { ko: "Fit Log 핏로그", en: "Fit Log" },
    summary: {
      ko: "사기 전에 묻는 앱.\n이 가격 맞아? 이 사이즈 맞아? 뭐랑 입지?",
      en: "Ask before you buy.\nIs this the best price? Is this my size? What do I wear it with?"
    },
    thumb: "assets/img/real/verdict.jpg",
    detail: true
  },
  {
    id: "ax-war",
    kind: "award",
    year: "2026",
    start: "2026-11",
    title: { ko: "AX인재전쟁 온라인\u00a0· 삼일PwC 과제", en: "AX Talent War Online · Samil PwC task" },
    summary: { ko: "7일 안에 가상 회사의 업무를 자동화, 참가자 2,916명 중 상위 5%", en: "Automated a fictional company's workflow in 7 days; top 5% of 2,916 participants" },
    thumb: "assets/img/ax-war/certificate.jpg",
    detail: true
  },
  {
    id: "skt-aleph",
    kind: "education",
    year: "2026",
    start: "2026-09",
    end: "2026-12",
    title: { ko: "K-뉴딜 SKT-ALEPH", en: "K-New Deal SKT-ALEPH" },
    summary: { ko: "2026년 9월 8일 – 12월 9일, 수료 예정", en: "8 Sep – 9 Dec 2026, in progress" },
    detail: false
  },
  {
    id: "army",
    kind: "career",
    year: "2018–2027",
    start: "2018-10",
    end: "2027-02",
    title: { ko: "육군 부사관 · 정보병과", en: "Korean Army NCO · Intelligence" },
    summary: { ko: "20살에 입대해 8년 4개월 복무, 2027년 2월 전역 예정", en: "Enlisted at 20 and served eight years and four months; discharge scheduled Feb 2027" },
    detail: true
  }
];
