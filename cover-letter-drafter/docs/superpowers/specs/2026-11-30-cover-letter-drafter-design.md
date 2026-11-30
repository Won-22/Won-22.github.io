# 자기소개서 초안 생성기 — 설계 스펙

- 작성일: 2026-11-30
- 상태: 사용자 승인 완료, 구현 계획 작성 전

## 1. 목적

내 경험·서사·성장 이야기를 미리 한 곳에 입력해 두고, 지원하는 회사의 자기소개서 문항이 생길 때마다 그 이야기를 바탕으로 문항에 맞는 초안을 생성·수정·저장한다.

## 2. 범위

**포함**
- 혼자 쓰는 로컬 웹 앱 (`localhost`에서 실행, 로그인 없음)
- 경험 카드(구조화)와 자유 서술(긴 글) 입력·관리
- 지원서(회사·직무·공고) 단위로 문항을 등록하고 문항별 초안 생성
- 피드백을 주고 다시 쓰기, 버전 기록, 버전 선택, 복사
- 이 맥에 로그인된 Claude Code(`claude -p`)로 생성 (API 키 사용 안 함)

**제외 (YAGNI)**
- 다중 사용자, 계정, 배포
- 웹 검색으로 회사 정보 자동 수집
- 한 문항에 대한 여러 초안 동시 비교 생성
- 스트리밍 출력
- 자유 서술을 경험 카드로 자동 분해

## 3. 기술 구성

| 영역 | 선택 |
|---|---|
| 언어 | TypeScript (프론트·백엔드 공통) |
| 백엔드 | Node.js + Express |
| 프론트엔드 | React + Vite |
| 저장 | `data/` 폴더의 JSON 파일 |
| AI 호출 | `claude -p --output-format json` 하위 프로세스 |
| 테스트 | Vitest |

개발 시에는 Vite 개발 서버가 `/api` 요청을 Express로 프록시한다. 명령 하나(`npm run dev`)로 둘 다 실행한다.

## 4. 데이터 모델

모든 엔티티는 `id`(UUID)와 `updatedAt`(ISO 문자열)을 가진다.

### 4.1 경험 카드 — `data/experiences.json` (배열)

| 필드 | 타입 | 설명 |
|---|---|---|
| id | string | |
| title | string | 필수 |
| period | string | 예: "2023.03 – 2023.08" (자유 형식) |
| situation | string | 상황 (S) |
| task | string | 과제 (T) |
| action | string | 행동 (A) |
| result | string | 결과 (R) |
| learned | string | 배운 점 |
| tags | string[] | 자유 태그. 추천 목록: 리더십, 협업, 갈등해결, 실패극복, 도전, 문제해결, 성실, 창의성, 고객지향, 전문성 |
| updatedAt | string | |

`title` 외의 필드는 비어 있어도 된다.

### 4.2 자유 서술 — `data/narratives.json` (배열)

| 필드 | 타입 | 설명 |
|---|---|---|
| id | string | |
| title | string | 추천: 성장 과정, 가치관, 직업관. 직접 입력 가능 |
| body | string | 긴 글 |
| updatedAt | string | |

### 4.3 지원서 — `data/applications/<id>.json` (회사마다 파일 하나)

```ts
interface Application {
  id: string;
  company: string;      // 필수
  role: string;         // 필수
  posting: string;      // 공고·인재상 붙여넣기 (선택)
  createdAt: string;
  updatedAt: string;
  questions: Question[];
}

interface Question {
  id: string;
  prompt: string;        // 문항 내용
  charLimit: number;     // 공백 포함 글자 수 한도
  pinnedExperienceIds: string[]; // 사용자가 직접 고른 경험 (비면 Claude가 선택)
  versions: Version[];   // 오래된 것부터
  selectedVersion: number | null; // versions의 인덱스
}

interface Version {
  text: string;
  charCount: number;           // 공백 포함
  usedExperienceIds: string[];
  feedback: string | null;     // 이 버전을 만들 때 준 피드백 (첫 생성은 null)
  overLimit: boolean;          // 재요청 후에도 한도 초과면 true
  createdAt: string;
}
```

새 생성이나 다시 쓰기는 항상 `versions`에 새 항목을 추가하고, `selectedVersion`을 그 항목으로 옮긴다. 기존 버전은 지우지 않는다.

### 4.4 저장 안정성

모든 쓰기는 `<파일>.tmp`에 먼저 쓴 뒤 `rename`으로 바꾼다. `data/`가 없으면 시작할 때 만든다.

## 5. 화면

1. **내 이야기** (`/story`)
   - 탭: 경험 카드 / 자유 서술
   - 목록, 추가, 수정, 삭제
   - 경험 카드는 태그로 걸러보기
2. **지원서 목록** (`/`)
   - 회사명·직무·문항 수·수정일 카드, "새 지원서" 버튼, 삭제
3. **지원서 상세** (`/applications/:id`)
   - 위쪽: 회사·직무·공고 편집
   - 아래쪽: 문항 목록, "문항 추가" 버튼
   - 문항마다:
     - 문항 내용, 글자 수 한도 입력
     - 경험 직접 고르기 (선택, 여러 개)
     - "초안 생성" 버튼
     - 결과 글(편집 가능), 실시간 글자 수(공백 포함/제외), 한도 초과 시 경고
     - 사용한 경험 제목 표시
     - 피드백 입력과 "다시 쓰기" 버튼
     - 버전 선택(v1, v2…), 복사 버튼

결과 글을 직접 고쳐서 저장하면, 새 버전을 만들지 않고 선택된 버전의 `text`·`charCount`를 덮어쓴다.

## 6. 백엔드 모듈

| 모듈 | 하는 일 | 의존 |
|---|---|---|
| `store` | JSON 파일 읽기/쓰기 (원자적 저장) | fs |
| `charCount` | 공백 포함/제외 글자 수 (유니코드 문자 단위) | 없음 |
| `promptBuilder` | 입력을 하나의 프롬프트 문자열로 조합 | 없음 (순수 함수) |
| `claudeRunner` | `claude -p` 실행, 시간 제한, 대기열, 결과 반환 | `child_process` (주입 가능) |
| `responseParser` | Claude 응답에서 `{text, usedExperienceIds}` 추출 | 없음 |
| `drafter` | 생성 흐름 조율 (프롬프트 → 실행 → 파싱 → 글자 수 확인 → 필요하면 재요청) | 위 모듈들 |
| `routes` | REST API | store, drafter |

### 6.1 API

```
GET/POST           /api/experiences
PUT/DELETE         /api/experiences/:id
GET/POST           /api/narratives
PUT/DELETE         /api/narratives/:id
GET/POST           /api/applications
GET/PUT/DELETE     /api/applications/:id
POST               /api/applications/:id/questions/:qid/draft
                   body: { feedback?: string }
                   → 생성된 Version, 갱신된 Question
GET                /api/health/claude   → Claude Code 사용 가능 여부
```

## 7. Claude 호출

- 명령: `claude -p --output-format json`. 프롬프트는 stdin으로 전달한다.
- 파일 읽기, 명령 실행 등 도구 사용은 막는다. 정확한 플래그는 구현할 때 설치된 Claude Code 버전의 `claude --help`로 확인한다.
- 출력 JSON의 `result` 필드를 응답 본문으로 쓴다. `is_error`가 true이거나 종료 코드가 0이 아니면 실패로 처리한다.
- 시간 제한 180초. 넘으면 프로세스를 종료하고 실패로 처리한다.
- 한 번에 하나씩 실행한다 (메모리 내 대기열).
- 인증은 로그인된 Claude Code 세션을 쓴다. `ANTHROPIC_API_KEY` 환경변수는 하위 프로세스에 넘기지 않는다 (구독 대신 API 과금이 되는 것을 막기 위해).

## 8. 프롬프트

`promptBuilder`는 아래 순서로 조합한다.

1. **역할과 규칙**
   - 당신은 한국어 자기소개서 작가다.
   - 아래 "내 이야기"에 있는 사실만 쓴다. 경험·수치·사건을 지어내지 않는다.
   - 문항 의도에 맞게 두괄식으로 쓴다. 회사·직무·인재상과 연결한다.
   - 공백 포함 글자 수 한도의 90~100%를 채운다.
   - 문항에 가장 맞는 경험을 1~2개 골라 깊이 있게 쓴다.
2. **지원 정보**: 회사, 직무, 공고/인재상
3. **내 이야기**
   - 자유 서술 전체
   - 경험 카드: `pinnedExperienceIds`가 있으면 그 카드만, 없으면 전부. 각 카드에 `id`를 함께 적는다.
4. **문항**과 글자 수 한도
5. **다시 쓰기일 때**: 이전 버전 글과 사용자 피드백. 피드백을 반영해 새로 쓴다.
6. **출력 형식**: 다음 JSON만 출력한다. 다른 말은 덧붙이지 않는다.
   `{"text": "...", "usedExperienceIds": ["..."]}`

### 8.1 응답 파싱

1. 응답에서 첫 `{`부터 마지막 `}`까지 잘라 JSON으로 파싱한다 (코드 블록으로 감싼 경우 대비).
2. 실패하면 응답 전체를 `text`로, `usedExperienceIds`는 빈 배열로 둔다.
3. `usedExperienceIds` 중 실제로 없는 id는 버린다.

### 8.2 글자 수 초과 처리

`charCount(text) > charLimit`이면 "아래 글을 의미를 유지하며 공백 포함 N자 이내로 줄여라"로 **한 번만** 다시 요청한다. 그래도 넘으면 그 결과를 `overLimit: true`로 저장하고 화면에 경고를 띄운다.

### 8.3 AI 티 줄이기 (2026-11-30 추가)

공개된 자소서 작성법·인사담당자 조언을 조사해 `docs/writing-guide.md`에 출처와 함께 정리했다.

- 문체 규칙(`server/writingGuide.ts`)과 쓰지 말 것 목록을 `SYSTEM_PROMPT`에 넣는다.
- `shared/aiTone.ts`의 `findAiTone`이 상투 표현(기여하고 싶습니다, 귀사, 접속어 반복 등)을 찾는다. 서버와 화면이 함께 쓴다.
- 생성 순서: 초안 → 걸린 표현이 있으면 **한 번만** 고쳐 쓰기 → 글자 수 초과면 줄이기 1회. 고친 글은 JSON으로 읽히고 걸린 횟수가 줄었을 때만 채택한다.
- 화면은 편집 중인 글에서 걸린 표현을 실시간으로 보여 준다. 저장 형식은 바뀌지 않는다.

## 9. 오류 처리

| 상황 | 처리 |
|---|---|
| `claude` 명령 없음 (ENOENT) | "Claude Code가 설치되어 있지 않습니다" 안내와 설치 확인 방법 |
| 로그인 안 됨 / 인증 오류 | "터미널에서 `claude`를 실행해 로그인하세요" 안내 |
| 시간 초과 / 비정상 종료 | 오류 메시지와 "다시 시도" 버튼. 기존 버전은 유지 |
| JSON 파싱 실패 | 8.1의 2번 규칙대로 처리 (오류로 보지 않음) |
| 경험 카드·자유 서술이 모두 비어 있음 | 생성 버튼 비활성화, "내 이야기 먼저 입력" 안내 |
| 문항 내용 비어 있음 또는 글자 수 한도 ≤ 0 | 생성 버튼 비활성화 |

앱 첫 화면에서 `/api/health/claude`를 호출해, 쓸 수 없으면 상단에 배너를 띄운다.

## 10. 테스트

**단위 테스트 (Vitest)**
- `charCount`: 한글·영문·이모지·줄바꿈, 공백 포함/제외
- `promptBuilder`: 고른 경험만 들어가는지, 다시 쓰기일 때 이전 글·피드백이 들어가는지, 출력 형식 지시가 있는지
- `responseParser`: 정상 JSON, 코드 블록으로 감싼 JSON, JSON 아님, 없는 id 걸러내기
- `drafter`: 가짜 runner로 한도 이내 → 1회 호출, 한도 초과 → 2회 호출, 재요청 후에도 초과 → `overLimit: true`
- `store`: 임시 폴더에서 저장/불러오기, 원자적 저장
- `claudeRunner`: 가짜 spawn으로 시간 초과, 종료 코드 오류, ENOENT, `ANTHROPIC_API_KEY` 미전달

**직접 확인**
- 실제 `claude -p`로 초안 한 번 생성
- 브라우저에서 이야기 입력 → 지원서 생성 → 초안 생성 → 피드백 다시 쓰기 → 버전 전환 → 복사까지 전체 흐름

## 11. 폴더 구조 (예정)

```
package.json
server/
  index.ts
  routes.ts
  store.ts
  charCount.ts
  promptBuilder.ts
  claudeRunner.ts
  responseParser.ts
  drafter.ts
  types.ts
  __tests__/
web/
  index.html
  src/
    main.tsx
    App.tsx
    api.ts
    pages/StoryPage.tsx
    pages/ApplicationsPage.tsx
    pages/ApplicationDetailPage.tsx
    components/...
data/            (실행 시 생성, 개인 데이터)
```
