/*
 * 첫 화면과 맨 아래 이력에 쓰는 내 정보.
 * 작업 세 개의 내용은 data/items.js에 있어요.
 */
window.PORTFOLIO = window.PORTFOLIO || {};
window.PORTFOLIO.profile = {
  name: "전 원",

  // 첫 화면의 큰 한 문장. 직무 이름은 넣지 않고 하는 일을 말해요. \n 자리에서 줄을 바꿔요 (세 줄).
  thesis: "현장에서 찾은 문제\nAI로 만든 해결\n실제로 쓰이는 결과",

  // 바로 할 수 있는 일. 아래 작업에서 증명되는 것만 적어요.
  can: [
    "사용자의 의견을 직접 듣고 문제를 정의합니다.",
    "AI의 역할과 사람의 결정을 구분해 설계합니다.",
    "성능과 정확도를 측정하고, 원인을 분석해 개선합니다."
  ],

  email: "qntkruruqjs@gmail.com",
  github: "https://github.com/Won-22",

  // 첫 화면 오른쪽에 겹쳐 놓는 앱 화면 (아래에서 위 순서). 꾸미는 용도예요.
  stack: [
    { src: "assets/img/real/coordi.jpg", w: 1230, h: 770 },
    { src: "assets/img/real/home-2.jpg", w: 1600, h: 1138 },
    { src: "assets/img/real/result.jpg", w: 1600, h: 1047 }
  ],

  // 맨 아래 이력. 관련 있는 것만 짧게.
  cv: [
    {
      when: "2018.10 – 2027.02",
      title: "육군 부사관",
      note: "정보병과, 참모. 2027년 2월 전역 예정."
    },
    {
      when: "2026.09 – 2026.12",
      title: "SKT-ALEPH",
      note: "AI 보안·네트워크 실무 프로젝트 과정. SK텔레콤, 코리아IT아카데미."
    },
    {
      when: "2026.11",
      title: "AX인재전쟁 온라인 상위 5%",
      note: "삼일PwC 과제, 참가자 2,916명."
    }
  ],

  // 직접 다뤄 본 도구
  tools: ["Claude Code", "MCP", "Python", "Node.js", "Supabase", "Vercel", "Gemini API", "pytest", "GitHub Actions"]
};
