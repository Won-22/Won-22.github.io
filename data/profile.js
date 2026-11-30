/*
 * 사이트 전체에 쓰는 내 정보.
 * 모든 문구는 { ko: "...", en: "..." } 모양이에요. en이 비어 있으면 ko를 보여 줘요.
 * 작업·경험 목록은 data/items.js에 있어요.
 */
window.PORTFOLIO = window.PORTFOLIO || {};
window.PORTFOLIO.profile = {
  // 첫 화면에 크게 들어가는 이름
  wordmark: "Won",
  name: { ko: "원", en: "Won" },
  location: { ko: "대전", en: "Daejeon, Korea" },

  // 첫 화면 이름 옆 한 문장
  pitch: {
    ko: "고객 문제를 좁히고, 만들어 배포하고, 숫자로 확인합니다.",
    en: "I scope the problem, ship the fix, and measure it."
  },

  // 연락처. 비워 두면 그 줄이 숨겨져요.
  email: "qntkruruqjs@gmail.com",
  github: "https://github.com/Won-22",
  links: [
    // { label: { ko: "블로그", en: "Blog" }, url: "https://..." }
  ],

  // 소개 문단
  about: {
    ko: "일상에서 불편하거나 시간과 손이 많이 가는 일을 AI로 하나씩 고쳐 가고 있습니다. 처음엔 저만 불편한 줄 알았는데, 주변에 물어보면 다들 같은 불편을 겪고 있는 경우가 많았습니다. 20살부터 육군 정보병과 부사관으로 8년 넘게 보안업무담당관을 맡았고, 2027년 2월 전역 예정입니다. AI에게 맡기는 데서 그치지 않고 프로그래밍 언어도 함께 공부하며, 코드를 읽고 설명할 줄 아는 개발자가 되려고 합니다.",
    en: "I use AI to fix the small frictions in everyday life: the things that annoy me or eat up time and effort. Each one started as my own problem, and when I asked around, it usually turned out everyone else had it too. Since I was twenty I have served as an intelligence NCO and security officer in the Korean Army, with discharge scheduled for February 2027. I don't stop at handing work to AI; I'm also studying programming languages, so that I can read and explain the code, not just ship it."
  },
  facts: [
    { label: { ko: "지원 분야", en: "Looking for" }, value: { ko: "Forward Deployed Engineer", en: "Forward Deployed Engineer" } },
    { label: { ko: "기반", en: "Based in" }, value: { ko: "대전", en: "Daejeon, Korea" } },
    { label: { ko: "언어", en: "Languages" }, value: { ko: "한국어", en: "Korean" } }
  ],

  // 직접 붙여 본 도구·서비스
  stack: [
    "Claude Code", "Claude subagents", "MCP", "Python", "Node.js",
    "Supabase", "Vercel", "Gemini API", "OpenRouter", "Tavily",
    "pytest", "GitHub Actions", "PWA"
  ]
};
