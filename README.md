# 원 · 포트폴리오

만든 것과 해 온 일(프로젝트 · 교육 · 경력 · 수상)을 한 곳에 모은 포트폴리오 사이트입니다.

- 주소: https://won-22.github.io
- 한국어·영어: 화면 위쪽 `English` / `한국어` 버튼, 또는 주소 뒤에 `?lang=en`
- 빌드 도구 없음: HTML · CSS · JavaScript만 씁니다. `index.html`을 더블클릭해도 열려요.

## 폴더

```
index.html              홈: 이름·소개 → 종류 필터 → 연도별 목록 → 소개·기술·연락
project.html            상세 페이지 (project.html?id=fitlog, ?id=army ...)
data/profile.js         이름 · 한 줄 소개 · 소개 문단 · 기술 · 연락처
data/items.js           홈 목록 (프로젝트·교육·경력·수상 한 줄씩)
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

1. `data/items.js` 배열에 한 줄 추가해요. 위에 있을수록 먼저 나오고, `year`가 같은 항목끼리 묶여요.
   ```js
   { id: "bootcamp", kind: "education", year: "2026",
     title: { ko: "○○ AI 부트캠프", en: "○○ AI Bootcamp" },
     summary: { ko: "한 줄 설명", en: "One line" },
     detail: true }
   ```
   `kind`는 `project`(프로젝트) · `education`(교육) · `career`(경력) · `award`(수상) 중 하나예요.
   항목이 하나도 없는 종류는 필터 버튼이 숨겨져요.
2. `detail: true`라면 `data/items/army.js`를 복사해 `data/items/<id>.js`를 만들고,
   `details.army`를 `details["<id>"]`로 바꾼 뒤 내용을 고쳐요. 상세가 필요 없으면 `detail: false`.
3. 사진은 `assets/img/<id>/`에 넣고 경로를 적어요. 목록에서 마우스를 올리면 보이는 작은 사진은 `thumb`.
4. `node tools/check.mjs`로 빠진 파일이 없는지 확인해요.

상세 본문은 `sections` 목록이고, `type`으로 모양을 골라요:
`stairs`(계단 문장), `text`(글 + 사진), `timeline`(날짜별 단계), `flow`(구조도), `eval`(숫자 변화),
`ledger`(영수증처럼 단계별 숫자), `points`(짧은 항목들), `gallery`(사진 여러 장).
예시는 `data/items/fitlog.js`에 다 있어요.

### 내 PC에서 보기

`index.html`을 더블클릭하면 돼요. 서버가 필요 없어요.

## 배포

GitHub Pages가 `main` 브랜치의 루트 폴더를 그대로 올려요. main에 머지하면 1~2분 뒤 반영돼요.

브라우저가 예전 파일을 기억하지 않도록 `index.html`과 `project.html`의 CSS·JS 주소 끝에 `?v=날짜`를 붙여 뒀어요. 상세 파일(`data/items/<id>.js`)도 같은 값으로 불러와요. 문구나 디자인을 바꾸면 두 파일의 `v=` 값을 함께 바꿔 주세요.

## 디자인

- 콘셉트: 이력서 장부. 모든 작업과 경험을 연도별 목록으로 보여 주고, 누르면 상세 페이지로 가요.
- 글꼴: 본문은 Pretendard, 연도·숫자는 JetBrains Mono. 색: 종이색(#fbfaf7) 바탕, 검정 글자, 빨강(#d7261e) 강조 하나. 다크 모드 지원(위쪽 `테마` 버튼, 선택은 브라우저에 저장).
- 앱 화면 사진은 Fit Log 데모 계정의 예시 데이터로 찍은 것이에요.
