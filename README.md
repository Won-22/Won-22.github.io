# 원 · 포트폴리오

만든 것과 해 온 일(프로젝트 · 교육 · 경력 · 수상)을 한 곳에 모은 포트폴리오 사이트입니다.

- 주소: https://won-22.github.io
- 한국어·영어: 화면 위쪽 `English` / `한국어` 버튼, 또는 주소 뒤에 `?lang=en`
- 빌드 도구 없음: HTML · CSS · JavaScript만 씁니다. `index.html`을 더블클릭해도 열려요.

## 폴더

```
index.html              홈: 이름·한 문장 → (숫자 카드) → 적중 계단 → 대표 프로젝트 → (강점) → 지나온 길 → 소개·기술·연락
project.html            상세 페이지 (project.html?id=fitlog, ?id=army ...)
data/profile.js         이름 · 한 문장 · 숫자 카드 · 대표 프로젝트 · 강점 · 소개 · 기술 · 연락처
data/items.js           타임라인 항목 (프로젝트·교육·경력·수상)
data/items/<id>.js      항목별 상세 본문
assets/css/site.css     디자인 (색·글꼴은 맨 위 :root에)
assets/js/site.js       data/를 읽어 화면을 그리는 코드
assets/img/             사진
tools/check.mjs         데이터 검사 (PR마다 GitHub Actions가 실행)
```

화면 코드는 `data/`를 읽어서 그리기만 해요. 내용을 바꿀 때는 `data/`만 고치면 됩니다.
모든 문구는 `{ ko: "...", en: "..." }` 모양이고, `en`이 비어 있으면 한국어를 보여 줘요.

## 자주 하는 일

### 항목 추가 (프로젝트 · 교육 · 경력 · 수상)

1. `data/items.js` 배열에 한 줄 추가해요. 홈 타임라인에는 `start` 순서대로 그려져요.
   `end`가 없으면 점, `"now"`면 진행 중 막대예요.
   ```js
   { id: "bootcamp", kind: "education", year: "2026", start: "2026-09", end: "2026-12",
     title: { ko: "○○ AI 부트캠프", en: "○○ AI Bootcamp" },
     summary: { ko: "한 줄 설명", en: "One line" },
     detail: true }
   ```
   `kind`는 `project`(프로젝트) · `education`(교육) · `career`(경력) · `award`(수상) 중 하나예요.
2. `detail: true`라면 `data/items/army.js`를 복사해 `data/items/<id>.js`를 만들고,
   `details.army`를 `details["<id>"]`로 바꾼 뒤 내용을 고쳐요. 상세가 필요 없으면 `detail: false`.
3. 사진은 `assets/img/<id>/`에 넣고 경로를 적어요.
4. `node tools/check.mjs`로 빠진 파일이 없는지 확인해요.

상세 본문은 `sections` 목록이고, `type`으로 모양을 골라요:
`stairs`(계단 문장), `text`(글 + 사진), `timeline`(날짜별 단계), `flow`(구조도), `eval`(숫자 변화),
`ledger`(영수증처럼 단계별 숫자), `points`(짧은 항목들), `shot`(큰 앱 화면 + 왜 이 레이아웃인지), `gallery`(사진 여러 장).
예시는 `data/items/fitlog.js`에 다 있어요.

### 첫 화면 바꾸기 (`data/profile.js`)

- `pitch`: 이름 아래 한 문장. 꾸미는 말 대신 실제로 한 일을 숫자와 함께 적어요.
- `heroStats`: 비포·애프터 숫자 카드. `{ label, before, after }`. 비어 있으면 숨겨져요. 실제로 잰 값만 넣어요.
- `featured`: 대표 프로젝트 카드. `id`, 사진 `shots`, 숫자 `stats`, 버튼 `links`.
  `ladder`에 상세 파일의 eval 섹션 id를 적으면, 그 숫자 계단이 첫 화면 바로 아래에 올라와요.
- `strengths`: 강점 3개. `{ title, case, why, item }`. 사례(`case`)가 없는 건 숨겨져요.

### 내 PC에서 보기

`index.html`을 더블클릭하면 돼요. 서버가 필요 없어요.

## 배포

GitHub Pages가 `main` 브랜치의 루트 폴더를 그대로 올려요. main에 머지하면 1~2분 뒤 반영돼요.

브라우저가 예전 파일을 기억하지 않도록 `index.html`과 `project.html`의 CSS·JS 주소 끝에 `?v=날짜`를 붙여 뒀어요. 상세 파일(`data/items/<id>.js`)도 같은 값으로 불러와요. 문구나 디자인을 바꾸면 두 파일의 `v=` 값을 함께 바꿔 주세요.

## 디자인

- 콘셉트: 이력서 장부. 첫 화면에서 대표 프로젝트의 숫자를 바로 보여 주고, 2018년 입대부터 지금까지를 끊김 없는 타임라인으로 보여 줘요.
- 글꼴: 본문은 Pretendard, 연도·숫자는 JetBrains Mono. 색: 종이색(#fbfaf7) 바탕, 검정 글자, 빨강(#d7261e) 강조 하나. 다크 모드 지원(위쪽 `테마` 버튼, 선택은 브라우저에 저장).
- 앱 화면 사진은 Fit Log 데모 계정의 예시 데이터로 찍은 것이에요.
