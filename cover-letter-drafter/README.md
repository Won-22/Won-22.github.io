# 자소서 초안

내 경험·서사를 저장해 두고, 지원 회사의 자기소개서 문항에 맞는 초안을 로컬 Claude Code로 생성하는 개인용 웹 앱.

## 준비

- Node.js 22.12 이상
- Claude Code 설치·로그인: 터미널에서 `claude --version`이 나오고, `claude`를 실행해 로그인되어 있어야 합니다.
- API 키는 쓰지 않습니다. 앱은 `ANTHROPIC_API_KEY`를 Claude Code에 넘기지 않으므로 구독으로 호출됩니다.
- `npm install` 후 esbuild 설치 스크립트가 승인되지 않았다는 경고가 나오면 `npm install-scripts approve esbuild`를 실행합니다.

## 실행

```bash
npm install
npm run dev
```

브라우저에서 http://127.0.0.1:5183 을 엽니다.

## 데이터

모든 내용은 `data/` 폴더의 JSON 파일에 저장됩니다. 이 폴더를 복사하면 백업이 됩니다. (`DATA_DIR` 환경변수로 위치 변경 가능)

API 서버 포트는 `API_PORT` 환경변수로 바꿀 수 있으며 기본값은 3101입니다. 웹(Vite)의 `/api` 프록시는 이 값을 자동으로 따라갑니다.

## 테스트

```bash
npm test
npm run typecheck
```
