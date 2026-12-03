/*
 * 작업 세 개. 위에서부터 차례로 그려요.
 *
 * 작업 한 개의 모양:
 *   id      영문 소문자·숫자·- (주소 #id 로 바로 갈 수 있어요)
 *   name    짧은 이름. 검은 띠, 첫 화면 목록, 작업 맨 위 큰 글씨에 나와요
 *   period  기간
 *   brief   첫 화면 목록의 한 줄
 *   what    이름 아래 파란 글씨로 나오는 설명 (무엇인지 한 문장)
 *   facts   [{ label, value }]
 *   links   (선택) [{ label, url }]  첫 번째가 파란 버튼
 *   structure (선택) { label, title, blocks, draft }  버튼을 누르면 뜨는 창. draft: true 면 주소에 ?draft=1 이 있을 때만 보여요
 *   hero    (선택) 큰 사진 { src, w, h, alt, caption }
 *   parts   [{ heading, blocks }]  heading 안의 \n 은 줄바꿈
 *
 * blocks의 type:
 *   "p"      text                       글 한 문단. **굵게** 를 쓸 수 있고, \n 자리에서 줄을 바꿔요
 *   "ask"    items                      네모 칸에 나란히 놓는 짧은 문장들
 *   "ba"     before, after              전·후 상자 { title, items }
 *   "bars"   rows, boxed                막대 [{ label, value, width(0~100), on }]. boxed: true 면 앞 글자(전, 후)에 테두리 상자를 줘요
 *   "shots"  items, fit                 사진 [{ src, w, h, alt, caption, span(1~12) }]. fit: true 면 나란히 놓은 사진들의 높이를 같게 맞춰요
 *   "flow"   legend, steps              구조도. steps [{ who: "human"|"ai", title, text, gates }]
 *   "sheet"  before, title, tag, head, rows, soon   종이 기록부 → 표 한 장
 *   "note"   text                       작은 회색 글
 *   "retro"  rows                       회고 [{ label, text }]
 *   "h"      text                       작은 제목 (창 안에서 써요)
 *   "arch"   steps                      위에서 아래로 흐르는 구조도. steps [{ title, text }] 또는 [{ split: [{ title, text }, …] }]
 *   "table"  head, rows                 표
 *   "features" items                    실제 화면 사진과 설명을 나란히 [{ src, w, h, alt, title, text }]
 *
 * 숫자와 사실은 실제로 있었던 것만 적어요.
 */
window.PORTFOLIO = window.PORTFOLIO || {};
window.PORTFOLIO.items = [
  /* ───────── 1. Fit Log ───────── */
  {
    id: "fitlog",
    name: "Fit Log",
    period: "2026.10 – 지금",
    brief: "친구 5명이 쓰는 옷 구매 판단 앱. 조사 시간을 10분에서 3분으로 줄였습니다.",
    what: "옷 링크 하나로 확인하는 최저가, 내 사이즈, 코디",
    facts: [
      { label: "기간", value: "2026년 10월 – 지금" },
      { label: "역할", value: "1인 개발" },
      { label: "도구", value: "Claude Code" }
    ],
    links: [
      { label: "앱 열어 보기", url: "https://salkka.vercel.app" }
    ],
    // 버튼을 누르면 뜨는 창: 프로그램 구조 설명
    structure: {
      // draft: true 면 방문자에게는 버튼이 안 보여요. 주소 뒤에 ?draft=1 을 붙이면 나만 볼 수 있어요.
      // 공개하려면 이 줄을 지우거나 false 로 바꿔요.
      draft: true,
      label: "구조 보기",
      title: "Fit Log의 기능과 구조",
      blocks: [
        { type: "h", text: "기능" },
        { type: "features", items: [
          { src: "assets/img/real/home-2.jpg", w: 1600, h: 1138, alt: "Fit Log 첫 화면. 링크 입력 칸과 최근 판정 목록이 있다",
            title: "조사 요청", text: "링크, 사진, 상품명 중 하나를 넣으면 조사가 시작됩니다." },
          { src: "assets/img/real/result.jpg", w: 1600, h: 1047, alt: "Fit Log 조사 결과 화면. 최저가와 추천 사이즈, 탭이 있다",
            title: "조사 결과", text: "결론을 맨 위에 두고, 사이즈, 가격, 비슷한 옷, 날씨를 탭으로 나눠 보여 줍니다." },
          { src: "assets/img/real/add-item-2.jpg", w: 1026, h: 1642, alt: "Fit Log 옷 추가 화면. 상품 링크, 산 사이즈, 입어 보니 선택지가 있다",
            title: "옷장에 옷 넣기", text: "링크를 넣으면 AI가 읽어 옷장에 추가합니다. 산 사이즈와 입어 본 느낌을 적어 두면 다음 추천의 기준이 됩니다." }
        ] },
        { type: "h", text: "구조" },
        { type: "arch", steps: [
          { title: "앱 화면", text: "홈, 조사·추천, 옷장, 내 정보. 링크나 사진, 상품명으로 조사를 요청합니다." },
          { title: "저장과 로그인", text: "Supabase에 저장합니다. 사용자는 자기 데이터만 읽고 씁니다." },
          { split: [
            { title: "내 계정 조사", text: "Claude 에이전트 8개가 지침대로 조사합니다." },
            { title: "친구 계정 조사", text: "서버 함수가 Gemini로 최저가와 사이즈를 판정합니다." }
          ] },
          { title: "결과", text: "조사 결과가 앱에 나타나고, 산 옷은 옷장에 기록됩니다." }
        ] },
        { type: "h", text: "조사하는 엔진이 두 개인 이유" },
        { type: "p", text: "Claude 구독은 본인용이라 다른 사람의 요청을 처리하는 데 쓸 수 없습니다.\n그래서 친구들의 요청은 서버 엔진이 처리합니다.\n에이전트 팀의 결과를 기준으로 서버 엔진을 평가하고 고칩니다." },
        { type: "h", text: "에이전트 8개" },
        { type: "table", head: ["에이전트", "하는 일"], rows: [
          ["총괄", "상품 확인, 사이즈 비교, 날씨 판단, 종합과 기록"],
          ["가격", "패션몰, 공식몰, 중고·직구의 최저가"],
          ["핏", "사이즈표, 사진, 후기로 핏 판단"],
          ["대안", "핏, 소재, 디자인이 비슷한 옷 찾기"],
          ["코디", "선호 스타일과 상품에 맞춘 코디"],
          ["추천", "내 체형과 옷장을 기준으로 5개 추천"],
          ["리서치", "상황별 복장, 옷 관리법, 트렌드 조사"],
          ["디자인", "앱 화면 디자인"]
        ] },
        { type: "h", text: "규칙과 비용" },
        { type: "p", text: "판정 규칙은 한 장에만 있고, 모든 에이전트가 가장 먼저 읽습니다.\n출처 링크가 없는 가격, 상품, 사진은 쓰지 않습니다.\n서버비는 0원입니다. Vercel, Supabase, Gemini, OpenRouter, Tavily의 무료 범위 안에서 돌아갑니다." }
      ]
    },
    hero: {
      src: "assets/img/real/result.jpg", w: 1600, h: 1047,
      alt: "Fit Log 조사 결과 화면. 티셔츠 한 벌의 최저가와 추천 사이즈 L, 그리고 사이즈·가격·비슷한 옷·날씨 탭이 있다",
      caption: "옷 링크를 넣으면 나오는 화면입니다.\n결론을 맨 위, 근거는 아래 탭에서 사이즈, 가격, 비슷한 옷, 날씨 순서로 하나씩 봅니다."
    },
    parts: [
      {
        heading: "문제",
        blocks: [
          { type: "p", text: "저는 옷을 살 때마다 아래 네가지에 대한 궁금증이 있었습니다." },
          { type: "ask", items: [
            "정말 싼 가격인가",
            "할인이 진짜인가",
            "내 옷과 어울리나",
            "나한테 맞나"
          ] }
        ]
      },
      {
        heading: "과정 1\n느린 조사",
        blocks: [
          { type: "p", text: "지침과 에이전트가 많아 옷 하나의 최저가만 물어도 많은 시간이 걸렸습니다.\n온/오프라인에서 옷을 보며 바로 사용하는 것이 목적이었기에, 늦으면 쓸 이유가 없었습니다." },
          { type: "ba",
            before: { title: "전", items: [
              "네다섯 곳에 중복된 같은 규칙",
              "서브 에이전트별 같은 상품 페이지 중복 처리"
            ] },
            after: { title: "후", items: [
              "지침 경로를 다이어그램으로 시각화해 규칙 정리",
              "상품 페이지는 한 번만 읽고 결과 공유"
            ] }
          },
          { type: "bars", boxed: true, rows: [
            { label: "전", value: "10분 넘게", width: 100 },
            { label: "후", value: "3분 안팎", width: 30, on: true }
          ] }
        ]
      },
      {
        heading: "과정 2\n사이즈",
        blocks: [
          { type: "p", text: "키와 몸무게만 보는 쇼핑몰의 사이즈 추천보다 AI가 더 정확할 것이라 예상했지만,\n구매자 61명의 공개 후기로 비교한 결과 AI의 적중률이 오히려 더 낮았습니다." },
          { type: "bars", boxed: true, rows: [
            { label: "일반 사이즈표", value: "48%", width: 48 },
            { label: "AI 혼자", value: "41%", width: 41, on: true }
          ] },
          { type: "p", text: "그래서 옷장에 등록한 옷 중 \"딱 맞음\"으로 표시한 옷을 기준으로 추천하도록 바꾸고,\n제가 가진 옷 22벌로 적중률을 다시 측정했습니다." },
          { type: "bars", boxed: true, rows: [
            { label: "늘 입던 사이즈", value: "22벌 중 14벌", width: 64 },
            { label: "옷장 실측 비교", value: "22벌 중 18벌", width: 82, on: true }
          ] },
          { type: "p", text: "평소 입는 사이즈대로 고를 때보다 **4벌** 더 맞혔고,\n다른 방법 세 가지와 비교해도 지금 방식이 가장 정확했습니다." },
          { type: "shots", fit: true, items: [
            { src: "assets/img/real/add-item-2.jpg", w: 1026, h: 1642, span: 4,
              alt: "Fit Log 옷 추가 화면. 상품 링크, 산 사이즈, 입어 보니 선택지가 있다",
              caption: "옷장에 옷을 넣는 화면.\n링크를 넣으면 앱이 사이즈표를 읽어 채웁니다." },
            { src: "assets/img/real/size-2.jpg", w: 1604, h: 1264, span: 8,
              alt: "Fit Log 사이즈 화면",
              caption: "사이즈 화면은 추천과 근거를 같이 보여 줍니다." }
          ] }
        ]
      },
      {
        heading: "과정 3\n가격",
        blocks: [
          { type: "p", text: "카드 할인과 첫 구매 쿠폰까지 넣은 최저가는 사람마다 받을 수 있는 금액이 달라,\n그 가격만 믿고는 구매를 결정하기 어려웠습니다." },
          { type: "ba",
            before: { title: "전", items: [
              "카드·페이 할인까지 조사",
              "종합몰·가격비교 사이트까지 검색",
              "조건부 쿠폰이 섞일 수 있는 최저가"
            ] },
            after: { title: "후", items: [
              "누구나 받을 수 있는 가격만 계산",
              "패션몰·공식몰 중심으로 범위 축소",
              "조건부 쿠폰 제외, 출처 링크 필수"
            ] }
          },
          { type: "p", text: "누가 조회해도 같은 기준의 최저가를 출처와 함께 확인할 수 있게 되었고,\n써 본 사람 모두가 가장 좋은 점으로 최저가 확인을 꼽았습니다." },
          { type: "shots", fit: true, items: [
            { src: "assets/img/real/price.jpg", w: 1800, h: 973, span: 12,
              alt: "Fit Log 가격 탭. 뉴발란스 2002R의 크림 13만 2,000원과 무신사 17만 50원을 비교한다",
              caption: "쇼핑몰별 가격을 배송비까지 더해 비교하는 화면입니다." }
          ] }
        ]
      },
      {
        heading: "결과",
        blocks: [
          { type: "p", text: "친구 **5명**이 쓰고 있습니다." },
          { type: "p", text: "옷은 여러 벌을 차례로 봅니다. 하나를 물어 두고 다음 옷을 보는 동안 답이 옵니다." },
          { type: "p", text: "저는 이 앱으로 옷 **40만 원**어치를 샀고, 사이즈와 핏이 모두 맞았습니다." }
        ]
      },
      {
        heading: "회고",
        blocks: [
          { type: "retro", rows: [
            { label: "아쉬운 점", text: "처음에는 기능을 만드는 데 급해서, 생각을 정리하거나 검증하지 않고 일단 구현했습니다.\n고친 사이즈 규칙은 새 데이터로 다시 재야 합니다.\n아직 코드를 전부 읽고 직접 쓰지는 못해서 공부하고 있습니다." },
            { label: "다시 한다면", text: "필요한 기능과 범위를 먼저 정하고, 그 부분을 깊게 만들겠습니다." }
          ] }
        ]
      }
    ]
  },

  /* ───────── 2. AX인재전쟁 과제 ───────── */
  {
    id: "ax-war",
    name: "원료 변경 승인 프로그램",
    period: "2026.11",
    brief: "3일째에 다시 만들어, 2,916명 중 상위 5%.",
    what: "원료·공급처 변경의 증빙 검사부터 승인까지, 화장품 회사 가상 과제",
    facts: [
      { label: "대회", value: "AX인재전쟁" },
      { label: "기간", value: "2026년 11월, 일주일" },
      { label: "역할", value: "1인 개발" },
      { label: "도구", value: "Claude Code, ChatGPT Codex" },
      { label: "기술", value: "Python, Streamlit" }
    ],
    parts: [
      {
        heading: "문제",
        blocks: [
          { type: "p", text: "주제는 \"대체 원료 검토와 사용 승인\"이었습니다.\n처음에는 과제에 적힌 대로, 원료를 바꿀 때 필요한 정보와 사내 절차만 만들었습니다." }
        ]
      },
      {
        heading: "방향을 바꾼 이유",
        blocks: [
          { type: "p", text: "\"회사가 일을 맡겼는데, 이렇게 뻔한 답 하나만 있을까?\"를 스스로 물었습니다." },
          { type: "p", text: "고객 입장에서는 주원료가 바뀌는 것 자체가 큰일입니다.\n여러 직업의 지인 **10명**에게 물었고, 모두 불안해서 안 쓸 것 같다고 답했습니다." },
          { type: "p", text: "그래서 원료는 그대로 두고 공급처를 늘리거나 바꾸는 길까지 다루기로 했습니다." }
        ]
      },
      {
        heading: "예상 못 한 일",
        blocks: [
          { type: "p", text: "길이 하나에서 둘로 늘었습니다.\n남은 **4일** 동안 두 가지를 모두 데이터로 분석하고 구현해야 했습니다." }
        ]
      },
      {
        heading: "해결 과정",
        blocks: [
          { type: "p", text: "가장 어려웠던 것은 검증 방법이 아니라, 실제 담당자가 어렵지 않게 쓰게 만드는 것이었습니다.\n사람이 보고 결정해야 하는 곳은 눈에 띄게 하고, AI가 처리한 곳은 따로 표시했습니다." },
          { type: "flow",
            legend: { human: "사람이 결정", ai: "AI가 처리" },
            steps: [
              { who: "human", title: "변경 요청", text: "원료 변경 또는 공급처 변경" },
              { who: "ai", title: "증빙 검사", text: "규칙 8단계를 차례로 통과해야 합니다.", gates: 8 },
              { who: "human", title: "승인 또는 보완 요청", text: "검사 결과를 보고 담당자가 정합니다." },
              { who: "ai", title: "작업과 이력 기록", text: "누가 무엇을 승인했는지 남깁니다." }
            ] },
          { type: "note", text: "대회 자료가 보이지 않게 구조만 다시 그렸습니다." },
          { type: "p", text: "소비자가 느낄 불안은 마케팅팀이 고려할 요소로 담았습니다." }
        ]
      },
      {
        heading: "결과",
        blocks: [
          { type: "p", text: "참가자 2,916명 중 **상위 5%**에 들었습니다." },
          { type: "shots", items: [
            { src: "assets/img/ax-war/certificate.jpg", w: 864, h: 1080, span: 3,
              alt: "AX인재전쟁 온라인 상위 5% 인증서" }
          ] }
        ]
      },
      {
        heading: "회고",
        blocks: [
          { type: "retro", rows: [
            { label: "아쉬운 점", text: "화면에 시간을 쓰다 보니, 프로그램을 실제로 쓰는 시연 영상이 미흡했습니다." },
            { label: "다시 한다면", text: "눈에 보이는 문제만 보고 섣불리 시작한 것이 시간 관리의 큰 실수였습니다.\n문제를 먼저 정확히 정의하고, 해결 방법과 AI가 맡을 일, 사람이 결정할 일을 정한 뒤에 시작하겠습니다." }
          ] }
        ]
      }
    ]
  },

  /* ───────── 3. 군: 문서 관리 방식 개선 ───────── */
  {
    id: "army",
    name: "문서 관리 방식 개선",
    period: "육군 복무 중",
    brief: "종이 기록부를 엑셀 하나로. 보안감사 910점, 사단 1등.",
    what: "종이 기록부를 대체한 엑셀 통합 관리와 절차 체크리스트",
    facts: [
      { label: "소속", value: "육군 부사관, 정보병과" },
      { label: "역할", value: "보안업무담당관" }
    ],
    parts: [
      {
        heading: "문제",
        blocks: [
          { type: "p", text: "한 사람이 문서를 5건에서 40건까지 갖고 있었고, 건마다 날짜가 달랐습니다.\n사람마다 종이 기록부에 따로 적다 보니 날짜를 놓치거나 잘못 파기하는 일이 있었습니다." }
        ]
      },
      {
        heading: "먼저 해 본 방법",
        blocks: [
          { type: "p", text: "처음에는 담당자인 제가 문서로 전부 관리했습니다.\n그런데 그렇게 하면 문서를 실제로 가진 사람들은 계속 보안을 남의 일로 여기게 됩니다.\n**3일** 만에 그만뒀습니다." }
        ]
      },
      {
        heading: "해결 과정",
        blocks: [
          { type: "p", text: "전부 엑셀 하나로 모아 각자에게 나눠 줬습니다.\n파기와 연장 절차는 보안을 잘 모르는 사람도 따라 할 수 있게 체크리스트로 만들었습니다." },
          { type: "sheet",
            before: "전: 사람마다 종이 기록부",
            title: "후: 한 장으로 모은 표",
            tag: "예시",
            head: [ "가진 사람", "건수", "가까운 날짜", "할 일" ],
            rows: [
              [ "가", "5", "이번 달", "파기 또는 연장" ],
              [ "나", "23", "다음 달", "미리 알림" ],
              [ "다", "40", "석 달 뒤", "없음" ]
            ],
            soon: 0 },
          { type: "note", text: "방식을 설명하려고 다시 그린 예시입니다. 실제 문서가 아닙니다." }
        ]
      },
      {
        heading: "쓰게 만든 과정",
        blocks: [
          { type: "p", text: "처음 반응은 미적지근했습니다.\n보안은 다들 어렵고 부담스러워하는 일이었습니다.\n업무체계로 기능과 의미를 자세히 설명해서 보냈고, 궁금해하는 사람에게는 전화로 직접 설명했습니다." }
        ]
      },
      {
        heading: "결과",
        blocks: [
          { type: "p", text: "늦은 파기와 잘못된 파기가 사라졌고, 그 뒤로 보안 사고가 없었습니다." },
          { type: "p", text: "마지막 보안감사에서 1000점 만점에 **910점**으로 사단 **1등**을 했습니다.\n제 일이 빨리 끝나서 다른 부서의 일도 같이 줄였습니다." }
        ]
      }
    ]
  }
];
