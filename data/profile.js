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

  // 첫 화면 이름 아래 한 문장. 꾸미는 말 없이 한 일을 적어요.
  pitch: {
    ko: "사고 싶은 옷의 링크를 넣으면, 내 옷장의 옷과 비교해 맞는 사이즈를 알려 주는 앱을 혼자 만들어 쓰고 있습니다.",
    en: "I built, on my own, an app that takes a link to clothes you want and tells you the size that fits by comparing it with clothes you already own."
  },
  // 이름 아래 작은 한 줄
  tagline: {
    ko: "Forward Deployed Engineer 지원 · 대전 · 2027.02 전역 예정",
    en: "Applying for Forward Deployed Engineer · Daejeon · Discharge Feb 2027"
  },

  // 첫 화면 비포·애프터 숫자 카드. 비어 있으면 숨겨요.
  // 숫자는 실제로 잰 값만 넣어요. 예:
  // { label: { ko: "옷 추천 한 번에 클릭", en: "Clicks per pick" }, before: "12번", after: "3번" }
  heroStats: [],

  // 첫 화면 대표 프로젝트 카드
  featured: {
    id: "fitlog",                         // data/items.js의 id
    shots: ["assets/img/real/verdict.jpg", "assets/img/real/size.jpg", "assets/img/real/coordi.jpg"],
    // 카드에 크게 보여 줄 결과 하나 (어려운 말 없이)
    result: {
      title: { ko: "내 옷 18벌로 시험해 봤어요", en: "Tested on 18 of my own clothes" },
      before: { value: "5벌", valueEn: "5", label: { ko: "처음 맞힌 사이즈", en: "Right at first" } },
      after: { value: "14벌", valueEn: "14", label: { ko: "고친 뒤 맞힌 사이즈", en: "Right after fixing" } },
      note: {
        ko: "옷장에 있는 옷 18벌을 앱에게 하나씩 물어보고, 제가 실제로 산 사이즈와 비교했어요. 틀린 이유를 찾아 규칙을 고치니 5벌에서 14벌로 늘었어요.",
        en: "I asked the app about 18 garments from my wardrobe, one at a time, and compared each answer with the size I actually bought. Finding why it missed and fixing the rule took it from 5 to 14."
      }
    },
    // 카드 아래 작은 한 줄
    facts: [
      { ko: "24일 동안 116번 고침", en: "116 releases in 24 days" }
    ],
    links: [
      { label: { ko: "만든 과정 보기", en: "How I built it" }, detail: true },
      { label: { ko: "앱 열기", en: "Open the app" }, url: "https://salkka.vercel.app" }
    ]
  },

  // 첫 화면 강점 3개. 사례가 확인된 것만 넣어요. 비어 있으면 섹션을 숨겨요.
  // { title: {ko,en}, case: {ko,en}, why: {ko,en}, item: "fitlog" }
  strengths: [],

  // 연락처. 비워 두면 그 줄이 숨겨져요.
  email: "qntkruruqjs@gmail.com",
  github: "https://github.com/Won-22",
  links: [
    // { label: { ko: "블로그", en: "Blog" }, url: "https://..." }
  ],

  // 소개 문단
  about: {
    ko: "일상에서 불편하거나 시간과 손이 많이 가는 일을 AI로 하나씩 고쳐 가고 있습니다. 처음엔 저만 불편한 줄 알았는데, 주변에 물어보면 다들 같은 불편을 겪고 있는 경우가 많았습니다. 20살에 입대해 육군 부사관으로 8년 넘게 복무했고, 2027년 2월 전역합니다. AI에게 맡기는 데서 그치지 않고 프로그래밍 언어도 함께 공부하며, 코드를 읽고 설명할 줄 아는 개발자가 되려고 합니다.",
    en: "I use AI to fix the small frictions in everyday life: the things that annoy me or eat up time and effort. Each one started as my own problem, and when I asked around, it usually turned out everyone else had it too. I enlisted at twenty and have served more than eight years as a Korean Army NCO; I'm discharged in February 2027. I don't stop at handing work to AI; I'm also studying programming languages, so that I can read and explain the code, not just ship it."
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
