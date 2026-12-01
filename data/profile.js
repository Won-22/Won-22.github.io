/*
 * 첫 화면과 맨 아래 이력에 쓰는 내 정보.
 * 작업 세 개의 내용은 data/items.js에 있어요.
 */
window.PORTFOLIO = window.PORTFOLIO || {};
window.PORTFOLIO.profile = {
  name: "원",

  // 첫 화면의 큰 한 문장. 직무 이름은 넣지 않고 하는 일을 말해요. \n 자리에서 줄을 바꿔요 (세 줄).
  thesis: "문제가 있는 곳에 들어가\nAI로 풀어서\n실제로 쓰이게 만듭니다.",

  // 바로 할 수 있는 일. 아래 작업에서 증명되는 것만 적어요.
  can: [
    "쓰는 사람에게 직접 물어 문제를 다시 정의합니다.",
    "AI가 할 일과 사람이 결정할 일을 나눠서 설계합니다.",
    "느리거나 틀리면 원인을 찾아 숫자로 줄입니다."
  ],

  location: "대전",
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
