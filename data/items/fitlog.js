/*
 * Fit Log 상세 페이지 내용 (project.html?id=fitlog).
 * 제목·연도·종류는 data/items.js에서 가져와요. 여기엔 상세 본문만 적어요.
 *
 * sections의 type:
 *   "stairs"   계단처럼 한 줄씩 내려가는 큰 문장 (lines)
 *   "text"     heading + paragraphs (+ 선택: aside 사진)
 *   "points"   heading + 짧은 항목 목록 (title + body)
 *   "timeline" heading + 날짜별 단계
 *   "flow"     heading + 구조도 (lanes: 왼쪽에서 오른쪽으로 흐르는 상자들)
 *   "eval"     heading + 숫자가 바뀐 과정 (+ 선택: explorer 직접 눌러 보는 평가판)
 *   "ledger"   heading + 영수증처럼 단계별 숫자 (groups, total)
 *   "shot"     heading + paragraphs + 큰 앱 화면 한 장 (src, w, h, alt). 왜 이 레이아웃인지 적어요
 *   "gallery"  사진 여러 장
 */
window.PORTFOLIO = window.PORTFOLIO || {};
window.PORTFOLIO.details = window.PORTFOLIO.details || {};
window.PORTFOLIO.details.fitlog = {
  lede: {
    ko: "옷을 사기 전에 묻는 쇼핑 판정 앱. 링크 하나로 최저가, 내 옷 기준 사이즈, 코디, 날씨를 한 화면에 판정합니다.",
    en: "A shopping verdict app you ask before you buy. One link gets you the lowest price, the size that matches your own clothes, outfits and weather on one screen."
  },
  facts: [
    { label: { ko: "기간", en: "Period" }, value: { ko: "2026년 10월 21일 – 지금", en: "21 Oct 2026 – now" } },
    { label: { ko: "역할", en: "Role" }, value: { ko: "1인 기획", en: "Solo planning" } }
  ],
  links: [
    { label: { ko: "앱 열기", en: "Open the app" }, url: "https://salkka.vercel.app" }
  ],
  hero: "assets/img/real/home.jpg",
  heroAlt: { ko: "Fit Log 홈 화면: 상품 링크 입력 칸과 최근 판정", en: "Fit Log home screen: product link field and recent verdicts" },

  sections: [
    {
      type: "stairs",
      id: "summary",
      lines: [
        { ko: "옷 쇼핑의 후회를", en: "I took the regret" },
        { ko: "사이즈 하나로 좁혀", en: "of buying clothes," },
        { ko: "직접 만들어 배포하고", en: "narrowed it to size," },
        { ko: "18벌로 재며 고쳐서", en: "shipped it, measured it," },
        { ko: "14벌을 맞혔습니다.", en: "and got 14 of 18 right." }
      ]
    },
    {
      type: "text",
      id: "problem",
      heading: { ko: "후회 세 가지 중에서 두 가지만 풀기로 했어요", en: "Of three regrets, I chose to solve two" },
      paragraphs: [
        {
          ko: "옷을 사고 나서 하는 후회는 세 가지였어요. 사이즈가 안 맞았고, 더 싼 곳이 있었고, 같이 입을 옷이 없었어요. 같은 와이드 팬츠도 브랜드마다 치수가 다르고, 모델 착용샷은 제 몸이 아니에요.",
          en: "Buying clothes left three regrets: it didn't fit, it was cheaper elsewhere, and I had nothing to wear it with. The same wide trousers measure differently by brand, and the model in the photo is not me."
        },
        {
          ko: "그래서 앱이 할 일을 두 가지로 좁혔어요. 하나는 이미 잘 맞는 내 옷의 실측으로 사이즈를 고르는 일이고, 다른 하나는 새 옷을 내 옷장 옷과 묶어 실제로 입게 만드는 코디예요. 가격 비교는 판정 화면에 함께 보여 주고, 상용화는 범위에서 뺐어요.",
          en: "So I narrowed the app to two jobs: pick the size from the measurements of clothes that already fit, and pair new clothes with my own wardrobe so they actually get worn. Price comparison sits on the same verdict screen, and a commercial launch was cut from scope."
        }
      ]
    },
    {
      type: "shot",
      id: "shot-verdict",
      heading: { ko: "판정 화면은 결론을 맨 위에 둬요", en: "The verdict screen leads with the answer" },
      paragraphs: [
        {
          ko: "맨 위에는 \"핏 잘 맞음 · 추천 L · 날씨 입기 좋음\" 도장 세 개와 결론 한 문장을 두었어요. 근거가 되는 가격 2곳과 오늘 날씨는 그 아래 칸으로 내렸어요.",
          en: "The top holds three stamps, 'fits well · size L · good for today's weather', and a one-line conclusion. The evidence, two prices and today's weather, sits in the boxes below."
        },
        {
          ko: "사기 직전에 여는 화면이라 결론을 먼저 읽고, 의심이 들 때만 아래 근거를 보면 되게 했어요. 링크로 확인하지 못한 가격에는 \"확인 필요\" 도장을 붙였어요.",
          en: "You open this screen right before buying, so you read the answer first and check the evidence only when in doubt. A price the app could not confirm by link gets a 'needs checking' stamp."
        }
      ],
      src: "assets/img/real/verdict.jpg", w: 1220, h: 900,
      alt: { ko: "판정 화면: 도장 세 개와 결론 한 문장, 아래에 가격 2곳과 오늘 날씨", en: "Verdict screen: three stamps and a one-line conclusion, with two prices and today's weather below" }
    },
    {
      type: "flow",
      id: "architecture",
      heading: { ko: "에이전트 8개가 일을 나누고, 규칙 한 장을 함께 봐요", en: "Eight agents split the work and share one rulebook" },
      lanes: [
        {
          name: { ko: "입력", en: "Input" },
          boxes: [{ ko: "상품 링크 · 사진 · 상품명", en: "Product link, photo or name" }]
        },
        {
          name: { ko: "에이전트 팀", en: "Agent team" },
          boxes: [
            { ko: "총괄: 일을 나누고 결과를 기록해요", en: "Lead: splits the work and records results" },
            { ko: "가격 · 대안을 찾아요", en: "Finds prices and alternatives" },
            { ko: "핏 · 코디 · 추천 · 리서치를 맡아요", en: "Handles fit, outfits, picks and research" }
          ]
        },
        {
          name: { ko: "공통", en: "Shared" },
          boxes: [
            { ko: "판정 규칙 한 장", en: "One rulebook" },
            { ko: "MCP 서버: 도구 7개", en: "MCP server: 7 tools" },
            { ko: "Supabase", en: "Supabase" }
          ]
        }
      ]
    },
    {
      type: "shot",
      id: "shot-home",
      heading: { ko: "첫 화면에는 링크 입력 칸 하나만 크게 뒀어요", en: "The home screen is one big link field" },
      paragraphs: [
        {
          ko: "사고 싶은 옷의 링크를 넣는 것이 이 앱의 시작이라, 입력 칸을 화면 가운데에 가장 크게 두었어요. 링크가 없을 때만 카테고리 · 상황 · 스타일 버튼으로 추천을 받게 했어요.",
          en: "Everything starts with pasting the link of something you want, so the input field is the biggest thing on the screen. Category, occasion and style buttons are there only for when you have no link."
        },
        {
          ko: "그 아래에는 최근 판정을 사진과 가격 도장으로 모아, 예전에 물어본 옷을 다시 찾지 않아도 되게 했어요.",
          en: "Below it, recent verdicts are collected with photos and price stamps, so you never have to look up an item you already asked about."
        }
      ],
      src: "assets/img/real/home.jpg", w: 1250, h: 900,
      alt: { ko: "홈 화면: 상품 링크 입력 칸, 추천 버튼, 최근 판정", en: "Home: product link field, recommendation buttons and recent verdicts" }
    },
    {
      type: "eval",
      id: "evaluation",
      heading: { ko: "사이즈 규칙을 18문제로 재고, 기준선을 넘을 때까지 고쳤어요", en: "I measured the size rule on 18 cases and fixed it until it beat the baseline" },
      intro: {
        ko: "옷장에서 옷을 한 벌씩 빼고, 나머지 옷으로 그 옷의 사이즈를 맞히게 했어요. 정답은 제가 실제로 산 사이즈예요. 한 사람의 옷장 18벌이라, 숫자는 방향을 보는 용도예요.",
        en: "Take one garment out of the wardrobe and predict its size from the rest; the answer is the size I actually bought. Eighteen cases from one person's wardrobe, so the numbers show direction, not precision."
      },
      steps: [
        { score: 5, label: { ko: "처음 규칙", en: "First rule" }, body: { ko: "바지를 허벅지 치수로 비교했더니, 허리가 전혀 다른 사이즈를 골랐어요.", en: "Comparing trousers by the thigh picked sizes with a completely different waist." } },
        { score: 8, label: { ko: "바지는 허리로", en: "Trousers by waist" }, body: { ko: "바지를 허리 치수로 비교하게 바꾸자, 바지 적중이 7벌 중 1벌에서 4벌로 늘었어요.", en: "Comparing trousers by the waist took trousers from 1 of 7 to 4 of 7." } },
        { score: 13, label: { ko: "기준선: 평소 사이즈", en: "Baseline: usual size" }, body: { ko: "규칙 없이 평소 사던 사이즈를 샀다면 13벌이 맞았어요. 제 규칙이 기준선보다 낮았던 거예요.", en: "Just buying the usual size scored 13. My rule was losing to the baseline." } },
        { score: 14, label: { ko: "규칙을 나눠 쓰기", en: "Split the rule" }, body: { ko: "같은 종류 · 같은 핏의 옷이 옷장에 있을 때는 실측 규칙이 5문제를 모두 맞혔어요. 그래서 그때만 실측을 쓰고, 나머지는 평소 사이즈를 쓰게 했어요.", en: "With a same-type, same-fit garment in the wardrobe, the measurement rule went 5 for 5. So it measures only then and uses the usual size otherwise." } }
      ],
      agentNote: {
        ko: "같은 18문제를 핏 에이전트에게도 풀게 했어요. 한 에이전트에게 여러 문제를 주면 앞 문제의 답이 뒤 문제에 새어 나와서, 문제 하나에 에이전트 하나를 쓰게 바꿨어요. 그러자 에이전트가 규칙대로 답한 비율이 18문제 중 17문제가 됐어요. 이 숫자는 사이즈 적중이 아니라 규칙을 지킨 비율이에요.",
        en: "The fit agent sat the same 18 cases. Giving one agent many cases leaked answers from one case into the next, so I switched to one agent per case. The agent then followed the rule on 17 of 18. That number is rule agreement, not size accuracy."
      },
      sideStat: { value: "17/18", label: { ko: "에이전트가 규칙대로 답한 비율 (적중과는 다른 지표)", en: "Agent rule agreement (a different measure from accuracy)" } },
      explorer: "fitlogSize"
    },
    {
      type: "shot",
      id: "shot-size",
      heading: { ko: "사이즈 화면은 추천과 근거를 같이 보여 줘요", en: "The size screen shows the pick with its evidence" },
      paragraphs: [
        {
          ko: "추천 사이즈 \"L\"을 맨 위에 한 글자로 두고, 사이즈표에서는 L 줄만 색으로 강조했어요. 표 아래 메모에는 \"옷장 아우터 3벌 중 2벌이 L\"이라는 근거와 \"같은 종류 옷 없음\" 같은 확인 필요 사항을 적었어요.",
          en: "The recommended size, 'L', sits alone at the top, and only the L row is highlighted in the size chart. The notes below give the evidence, '2 of 3 jackets in the wardrobe are L', and what still needs checking, such as 'no garment of the same type'."
        },
        {
          ko: "위의 평가에서 실측 규칙은 같은 종류 옷이 없을 때 자주 틀렸어요. 그래서 그런 경우를 화면에 그대로 밝혀, 추천을 얼마나 믿을지 사용자가 판단할 수 있게 했어요.",
          en: "In the evaluation above, the measurement rule often missed when no same-type garment existed. So the screen says so openly, and the user can judge how far to trust the pick."
        }
      ],
      src: "assets/img/real/size.jpg", w: 620, h: 650,
      alt: { ko: "사이즈 화면: 추천 L, 사이즈표, 근거 메모", en: "Size screen: recommended L, size chart and notes on the evidence" }
    },
    {
      type: "ledger",
      id: "loop",
      heading: { ko: "혼자 한 바퀴", en: "One full loop, solo" },
      intro: {
        ko: "FDE가 고객사에서 하는 일을 제 문제에 대고 한 바퀴 돌았어요. 문제를 좁히고, 만들고, 다른 도구에 붙이고, 재고, 고쳤어요. 날짜마다 무엇을 했고 어떤 숫자가 나왔는지 적었어요.",
        en: "I ran the loop a forward deployed engineer runs at a customer, on my own problem: narrow it, build, integrate, measure, fix. Each step lists the date, what I did and the numbers that came out."
      },
      groups: [
        { h: { ko: "문제 정의 · 10월 21일", en: "Define · 21 Oct" }, rows: [
          [{ ko: "정리한 쇼핑 후회", en: "Regrets listed" }, { ko: "3가지", en: "3" }],
          [{ ko: "앱이 할 일로 남긴 기능 (사이즈 · 코디)", en: "Jobs kept (size, outfits)" }, { ko: "2개", en: "2" }],
          [{ ko: "범위에서 뺀 것", en: "Cut from scope" }, { ko: "상용화", en: "Launch" }]
        ] },
        { h: { ko: "첫 배포 · 10월 22일", en: "First deploy · 22 Oct" }, rows: [
          [{ ko: "문제 정의부터 첫 배포(v0.1)까지", en: "Definition to first deploy (v0.1)" }, { ko: "1일", en: "1 day" }],
          [{ ko: "역할을 나눈 에이전트", en: "Agents with separate roles" }, { ko: "8개", en: "8" }],
          [{ ko: "Vercel 자동 배포", en: "Auto-deploy on Vercel" }, { ko: "연결", en: "On" }]
        ] },
        { h: { ko: "남이 쓸 수 있게 · 10월 23일", en: "Usable by others · 23 Oct" }, rows: [
          [{ ko: "로그인 · 쇼핑몰 페이지 읽기", en: "Login, reading store pages" }, { ko: "완성", en: "Done" }],
          [{ ko: "친구가 쓰는 서버 엔진", en: "Server engine for friends" }, { ko: "3일째", en: "Day 3" }]
        ] },
        { h: { ko: "통합 · 11월 3–4일", en: "Integrate · 3–4 Nov" }, rows: [
          [{ ko: "MCP 서버로 묶은 도구", en: "Tools on the MCP server" }, { ko: "7개", en: "7" }],
          [{ ko: "사람별 · 하루 사용 한도", en: "Per-person daily limits" }, { ko: "적용", en: "On" }],
          [{ ko: "한 달 서버비", en: "Monthly hosting" }, { ko: "0원", en: "$0" }]
        ] },
        { h: { ko: "평가와 수정 · 11월 4–5일", en: "Measure and fix · 4–5 Nov" }, rows: [
          [{ ko: "사이즈 첫 평가", en: "First size score" }, { ko: "5/18", en: "5/18" }],
          [{ ko: "기준선 (평소 사이즈)", en: "Baseline (usual size)" }, { ko: "13/18", en: "13/18" }],
          [{ ko: "규칙을 나눠 쓴 뒤", en: "After splitting the rule" }, { ko: "14/18", en: "14/18" }],
          [{ ko: "에이전트가 규칙대로 답한 비율", en: "Agent rule agreement" }, { ko: "17/18", en: "17/18" }]
        ] },
        { h: { ko: "지금 · 11월 14일부터", en: "Now · since 14 Nov" }, rows: [
          [{ ko: "직접 쓰면서 계속 고치는 중", en: "Using it and still fixing it" }, { ko: "진행 중", en: "Ongoing" }]
        ] }
      ],
      total: [{ ko: "24일 · 116개 버전", en: "24 days · 116 releases" }, { ko: "적중 14/18", en: "14/18 correct" }]
    },
    {
      type: "points",
      id: "decisions",
      heading: { ko: "무엇을 고민했고, 왜 이렇게 정했는지", en: "What I weighed, and why I decided this way" },
      items: [
        {
          title: { ko: "출처를 찾지 못한 정보는 화면에 보여 주지 않아요.", en: "Anything without a source stays off the screen." },
          body: { ko: "AI는 가격이나 상품을 그럴듯하게 지어낼 수 있어요. 그래서 링크로 확인되지 않은 가격 · 상품 · 사진은 넣지 않고, \"확인 필요\"나 \"찾지 못함: 이유\"로 적게 했어요.", en: "AI can make up a convincing price or product. So prices, products or photos not confirmed by a link are left out and marked 'needs checking' or 'not found: reason'." }
        },
        {
          title: { ko: "외부 AI에는 판정에 필요한 정보만 보내요.", en: "External AI gets only what the verdict needs." },
          body: { ko: "제 계정과 MCP 서버는 Gemini에 상품 주소와 고정된 질문만 보내요. 친구들이 쓰는 엔진은 동의를 받은 뒤, 판정에 필요한 체형 숫자만 보내요.", en: "My account and the MCP server send Gemini only the product URL and a fixed question. The friends' engine sends body measurements only, and only with consent." }
        },
        {
          title: { ko: "같은 상품을 다시 물어도 같은 답이 나오게 했어요.", en: "Asking about the same product twice gives the same answer." },
          body: { ko: "같은 상품을 두 번 조사해 보니, 종합몰 최저가가 결과를 가장 많이 흔들었어요. 그래서 옷은 무신사, 신발은 크림을 먼저 보도록 순서를 고정했어요.", en: "Running the same product twice, general marketplaces caused most of the drift. So clothing now checks one fashion store first, and shoes one sneaker store." }
        },
        {
          title: { ko: "안 맞으면 \"사지 마세요\"라고 답해요.", en: "When it won't work, it says 'don't buy it'." },
          body: { ko: "Fit Log는 물건을 파는 쇼핑몰이 아니에요. 그래서 사이즈가 안 맞거나 비슷한 옷이 이미 옷장에 있으면, 사지 말라고 판정해요.", en: "Fit Log is not a shop. When the size is wrong or you already own something similar, the verdict is not to buy." }
        }
      ]
    },
    {
      type: "shot",
      id: "shot-outfits",
      heading: { ko: "코디 화면은 번호와 \"내 옷\" 도장으로 정리했어요", en: "The outfit screen is organized by letters and 'mine' stamps" },
      paragraphs: [
        {
          ko: "코디마다 A · B · C 번호와 스타일 이름을 붙이고, 이미 가진 옷에는 \"내 옷\" 도장을 달았어요. 각 코디 아래에는 왜 어울리는지 한 문장을 적었어요.",
          en: "Each outfit gets a letter, A, B or C, and a style name, and every piece I already own carries a 'mine' stamp. One sentence under each outfit says why it works."
        },
        {
          ko: "세 번째 후회가 \"같이 입을 옷이 없다\"였어요. 그래서 새 옷이 내 옷장의 어떤 옷과 바로 입히는지 한눈에 보이게 했어요.",
          en: "The third regret was 'nothing to wear it with'. So the screen shows at a glance which clothes I already own go with the new piece."
        }
      ],
      src: "assets/img/real/coordi.jpg", w: 1230, h: 770,
      alt: { ko: "코디 화면: A · B · C 코디 3개와 \"내 옷\" 도장", en: "Outfit screen: three outfits A, B and C with 'mine' stamps" }
    }
  ]

};

/*
 * 직접 눌러 보는 평가판 데이터.
 * 18문제의 칸은 공개한 집계(규칙 8 · 평소 사이즈 13 · 둘 다 맞힘 6 · 평소만 7 · 규칙만 2 · 둘 다 틀림 3,
 * 같은 종류+핏 옷이 있는 5문제에서 규칙 5/5)를 그대로 재현하도록 배치했어요. 실제 옷 이름은 비공개예요.
 * 위 eval 섹션의 explorer: "fitlogSize"가 이 데이터를 가리켜요.
 */
window.PORTFOLIO.explorers = window.PORTFOLIO.explorers || {};
window.PORTFOLIO.explorers.fitlogSize = {
  heading: { ko: "규칙을 바꾸고 다시 쟀어요", en: "Change the rule, measure again" },
  lead: {
    ko: "옷장에서 옷 한 벌씩 빼고, 나머지로 그 옷의 사이즈를 맞히는 18문제예요. 방법을 골라 보세요.",
    en: "Eighteen cases: take one garment out of my wardrobe and predict its size from the rest. Pick a method."
  },
  nearLabel: { ko: "같은 종류·핏 옷이 옷장에 있는 문제", en: "A same-type, same-fit garment exists" },
  defaultStrategy: "split",
  cases: [
    // near: 같은 종류+핏 옷이 옷장에 있음 / rule: 실측 규칙이 맞힘 / usual: 평소 사이즈가 맞힘
    { near: true, rule: true, usual: true },
    { near: true, rule: true, usual: true },
    { near: true, rule: true, usual: false },
    { near: true, rule: true, usual: true },
    { near: true, rule: true, usual: true },
    { near: false, rule: false, usual: true },
    { near: false, rule: true, usual: true },
    { near: false, rule: false, usual: true },
    { near: false, rule: false, usual: false },
    { near: false, rule: false, usual: true },
    { near: false, rule: true, usual: false },
    { near: false, rule: false, usual: true },
    { near: false, rule: false, usual: true },
    { near: false, rule: true, usual: true },
    { near: false, rule: false, usual: false },
    { near: false, rule: false, usual: true },
    { near: false, rule: false, usual: true },
    { near: false, rule: false, usual: false }
  ],
  strategies: [
    { id: "rule", label: { ko: "실측 규칙만", en: "Measurements only" }, note: { ko: "옷장의 가장 가까운 옷과 실측을 비교해요. 같은 종류·핏 옷이 없으면 자주 틀려요.", en: "Compare measurements with the closest garment. Often wrong when no same-type, same-fit garment exists." } },
    { id: "usual", label: { ko: "평소 사이즈만", en: "Usual size only" }, note: { ko: "같은 카테고리에서 가장 많이 산 사이즈를 그대로 골라요. 기준선이에요.", en: "Pick the size bought most often in that category. This is the baseline." } },
    { id: "split", label: { ko: "나눠 쓰기", en: "Split" }, note: { ko: "같은 종류·핏 옷이 있을 때만 실측, 없으면 평소 사이즈. 지금 앱이 쓰는 규칙이에요.", en: "Measurements only when a same-type, same-fit garment exists, otherwise the usual size. The rule the app uses now." } }
  ]
};
