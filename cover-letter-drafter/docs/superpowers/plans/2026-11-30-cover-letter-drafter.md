# 자기소개서 초안 생성기 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 경험 카드·자유 서술을 저장해 두고, 회사·직무·공고·문항을 넣으면 로컬 Claude Code(`claude -p`)로 자기소개서 초안을 생성·수정·버전 저장하는 로컬 웹 앱을 만든다.

**Architecture:** Express 서버가 `data/` 폴더의 JSON 파일을 저장소로 쓰고, 초안 생성 시 `claude -p --output-format json --tools ""`를 하위 프로세스로 실행한다. 생성 로직은 순수 함수(프롬프트 조합, 응답 파싱, 글자 수)와 주입 가능한 runner로 나눠 단위 테스트한다. React(Vite) 프론트엔드가 `/api`를 프록시로 호출한다.

**Tech Stack:** Node.js 24, TypeScript, Express 5, React 18+, React Router, Vite, Vitest, Supertest, tsx, concurrently

**Spec:** `docs/superpowers/specs/2026-11-30-cover-letter-drafter-design.md`

## Global Constraints

- 혼자 쓰는 로컬 앱: 서버는 `127.0.0.1`에만 바인딩, 로그인 없음.
- AI 호출은 `claude -p`만 사용. Anthropic SDK·API 키 사용 금지. 하위 프로세스 env에서 `ANTHROPIC_API_KEY`를 제거한다.
- Claude 실행 인자: `-p --output-format json --tools "" --no-session-persistence --system-prompt <SYSTEM_PROMPT>`, 프롬프트는 stdin, cwd는 `os.tmpdir()`.
- 시간 제한 180초, 한 번에 하나씩 실행(대기열).
- 글자 수 기준: 공백 포함, 유니코드 코드 포인트 단위(`Array.from`). `\r\n`은 1자로 센다.
- 글자 수 초과 시 축약 재요청은 정확히 1회.
- 모든 JSON 쓰기는 `<file>.tmp`에 쓴 뒤 `rename`.
- UI 문구는 한국어.
- 공용 타입과 글자 수 함수는 `shared/`에 두고 서버·웹이 함께 import한다.
- `data/`는 git에 커밋하지 않는다 (개인 데이터).

## File Structure

```
package.json, tsconfig.json, vite.config.ts, vitest.config.ts, .gitignore
shared/
  types.ts           엔티티 타입
  charCount.ts       글자 수 (서버·웹 공용)
server/
  errors.ts          NotFoundError, ValidationError
  store.ts           JSON 파일 저장소
  promptBuilder.ts   SYSTEM_PROMPT, buildDraftPrompt, buildShortenPrompt
  responseParser.ts  parseDraftResponse
  claudeRunner.ts    createClaudeRunner, ClaudeError
  drafter.ts         createDrafter (생성 흐름)
  routes.ts          createApp (Express 앱)
  index.ts           진입점
  __tests__/*.test.ts
web/
  index.html
  src/main.tsx, App.tsx, api.ts, styles.css
  src/components/HealthBanner.tsx, ExperienceForm.tsx, NarrativeForm.tsx, QuestionCard.tsx
  src/pages/StoryPage.tsx, ApplicationsPage.tsx, ApplicationDetailPage.tsx
```

---

### Task 1: 프로젝트 골격, 공용 타입, 글자 수 함수

**Files:**
- Create: `package.json`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`
- Create: `shared/types.ts`, `shared/charCount.ts`
- Test: `server/__tests__/charCount.test.ts`

**Interfaces:**
- Produces: `shared/types.ts`의 `Experience`, `ExperienceInput`, `Narrative`, `NarrativeInput`, `Application`, `Question`, `Version`, `DraftResult`; `countWithSpaces(s: string): number`, `countWithoutSpaces(s: string): number`

- [ ] **Step 1: git 저장소와 패키지 초기화**

```bash
git init
npm init -y
npm pkg set type=module
npm install express react react-dom react-router-dom
npm install -D typescript tsx vite @vitejs/plugin-react vitest supertest concurrently @types/express @types/supertest @types/react @types/react-dom @types/node
npm pkg set scripts.dev="concurrently -k -n server,web \"tsx watch server/index.ts\" \"vite\""
npm pkg set scripts.test="vitest run"
npm pkg set scripts.typecheck="tsc --noEmit"
```

- [ ] **Step 2: 설정 파일 작성**

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "noEmit": true,
    "types": ["node"],
    "lib": ["ES2022", "DOM", "DOM.Iterable"]
  },
  "include": ["server", "shared", "web/src", "vite.config.ts", "vitest.config.ts"]
}
```

`vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['server/**/*.test.ts'],
  },
});
```

`.gitignore`:
```
node_modules/
data/
dist/
*.tmp
```

- [ ] **Step 3: 공용 타입 작성** — `shared/types.ts`

```ts
export interface Experience {
  id: string;
  title: string;
  period: string;
  situation: string;
  task: string;
  action: string;
  result: string;
  learned: string;
  tags: string[];
  updatedAt: string;
}
export type ExperienceInput = Omit<Experience, 'id' | 'updatedAt'>;

export interface Narrative {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
}
export type NarrativeInput = Omit<Narrative, 'id' | 'updatedAt'>;

export interface Version {
  text: string;
  charCount: number;
  usedExperienceIds: string[];
  feedback: string | null;
  overLimit: boolean;
  createdAt: string;
}

export interface Question {
  id: string;
  prompt: string;
  charLimit: number;
  pinnedExperienceIds: string[];
  versions: Version[];
  selectedVersion: number | null;
}

export interface Application {
  id: string;
  company: string;
  role: string;
  posting: string;
  createdAt: string;
  updatedAt: string;
  questions: Question[];
}

export interface DraftResult {
  text: string;
  usedExperienceIds: string[];
}

export const SUGGESTED_TAGS = [
  '리더십', '협업', '갈등해결', '실패극복', '도전',
  '문제해결', '성실', '창의성', '고객지향', '전문성',
];
export const SUGGESTED_NARRATIVE_TITLES = ['성장 과정', '가치관', '직업관'];
```

- [ ] **Step 4: 실패하는 테스트 작성** — `server/__tests__/charCount.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { countWithSpaces, countWithoutSpaces } from '../../shared/charCount';

describe('charCount', () => {
  it('한글과 공백을 센다', () => {
    expect(countWithSpaces('안녕 하세요')).toBe(6);
    expect(countWithoutSpaces('안녕 하세요')).toBe(5);
  });
  it('영문과 숫자를 센다', () => {
    expect(countWithSpaces('abc 123')).toBe(7);
    expect(countWithoutSpaces('abc 123')).toBe(6);
  });
  it('이모지를 1자로 센다', () => {
    expect(countWithSpaces('좋아👍')).toBe(3);
  });
  it('줄바꿈: \\n과 \\r\\n 모두 1자, 공백 제외에서는 빠진다', () => {
    expect(countWithSpaces('가\n나')).toBe(3);
    expect(countWithSpaces('가\r\n나')).toBe(3);
    expect(countWithoutSpaces('가\r\n나\t다')).toBe(3);
  });
  it('빈 문자열은 0', () => {
    expect(countWithSpaces('')).toBe(0);
    expect(countWithoutSpaces('')).toBe(0);
  });
});
```

- [ ] **Step 5: 테스트가 실패하는지 확인**

Run: `npx vitest run server/__tests__/charCount.test.ts`
Expected: FAIL — `Failed to resolve import "../../shared/charCount"`

- [ ] **Step 6: 구현** — `shared/charCount.ts`

```ts
export function countWithSpaces(s: string): number {
  return Array.from(s.replace(/\r\n/g, '\n')).length;
}

export function countWithoutSpaces(s: string): number {
  return Array.from(s.replace(/\s/g, '')).length;
}
```

- [ ] **Step 7: 테스트 통과 확인**

Run: `npx vitest run server/__tests__/charCount.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 8: 커밋**

```bash
git add package.json package-lock.json tsconfig.json vitest.config.ts .gitignore shared server docs
git commit -m "chore: scaffold project with shared types and char counting"
```

---

### Task 2: JSON 파일 저장소

**Files:**
- Create: `server/errors.ts`, `server/store.ts`
- Test: `server/__tests__/store.test.ts`

**Interfaces:**
- Consumes: `shared/types.ts`
- Produces:
  ```ts
  class NotFoundError extends Error {}
  class ValidationError extends Error {}
  function createStore(dataDir: string): Store
  interface Store {
    ensure(): Promise<void>;
    listExperiences(): Promise<Experience[]>;
    saveExperiences(items: Experience[]): Promise<void>;
    listNarratives(): Promise<Narrative[]>;
    saveNarratives(items: Narrative[]): Promise<void>;
    listApplications(): Promise<Application[]>; // updatedAt 내림차순
    getApplication(id: string): Promise<Application | null>;
    saveApplication(app: Application): Promise<void>;
    deleteApplication(id: string): Promise<void>;
  }
  ```

- [ ] **Step 1: 실패하는 테스트 작성** — `server/__tests__/store.test.ts`

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { mkdtemp, readdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore, type Store } from '../store';
import type { Application, Experience } from '../../shared/types';

const exp = (id: string): Experience => ({
  id, title: `경험 ${id}`, period: '', situation: '', task: '', action: '',
  result: '', learned: '', tags: [], updatedAt: '2026-01-01T00:00:00.000Z',
});
const app = (id: string, updatedAt: string): Application => ({
  id, company: '회사', role: '직무', posting: '', createdAt: updatedAt, updatedAt, questions: [],
});

let dir: string;
let store: Store;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cl-store-'));
  store = createStore(dir);
  await store.ensure();
});

describe('store', () => {
  it('파일이 없으면 빈 배열을 돌려준다', async () => {
    expect(await store.listExperiences()).toEqual([]);
    expect(await store.listNarratives()).toEqual([]);
    expect(await store.listApplications()).toEqual([]);
  });

  it('경험을 저장하고 다시 읽는다', async () => {
    await store.saveExperiences([exp('a'), exp('b')]);
    expect((await store.listExperiences()).map((e) => e.id)).toEqual(['a', 'b']);
  });

  it('저장 후 .tmp 파일이 남지 않는다', async () => {
    await store.saveExperiences([exp('a')]);
    const files = await readdir(dir);
    expect(files.filter((f) => f.endsWith('.tmp'))).toEqual([]);
    expect(JSON.parse(await readFile(join(dir, 'experiences.json'), 'utf8'))).toHaveLength(1);
  });

  it('지원서를 저장·조회·목록(최신순)·삭제한다', async () => {
    await store.saveApplication(app('old', '2026-01-01T00:00:00.000Z'));
    await store.saveApplication(app('new', '2026-02-01T00:00:00.000Z'));
    expect((await store.getApplication('old'))?.company).toBe('회사');
    expect((await store.listApplications()).map((a) => a.id)).toEqual(['new', 'old']);
    await store.deleteApplication('old');
    expect(await store.getApplication('old')).toBeNull();
  });

  it('경로 조작이 들어간 id는 거부한다', async () => {
    await expect(store.getApplication('../x')).rejects.toThrow();
  });
});
```

- [ ] **Step 2: 테스트가 실패하는지 확인**

Run: `npx vitest run server/__tests__/store.test.ts`
Expected: FAIL — `Failed to resolve import "../store"`

- [ ] **Step 3: 구현**

`server/errors.ts`:
```ts
export class NotFoundError extends Error {}
export class ValidationError extends Error {}
```

`server/store.ts`:
```ts
import { mkdir, readFile, writeFile, rename, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import type { Application, Experience, Narrative } from '../shared/types';
import { ValidationError } from './errors';

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return fallback;
    throw err;
  }
}

async function writeJson(file: string, data: unknown): Promise<void> {
  const tmp = `${file}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await rename(tmp, file);
}

export function createStore(dataDir: string) {
  const expFile = join(dataDir, 'experiences.json');
  const narFile = join(dataDir, 'narratives.json');
  const appDir = join(dataDir, 'applications');
  const appPath = (id: string) => {
    if (!/^[A-Za-z0-9-]+$/.test(id)) throw new ValidationError(`잘못된 id: ${id}`);
    return join(appDir, `${id}.json`);
  };

  return {
    async ensure() {
      await mkdir(appDir, { recursive: true });
    },
    listExperiences: () => readJson<Experience[]>(expFile, []),
    saveExperiences: (items: Experience[]) => writeJson(expFile, items),
    listNarratives: () => readJson<Narrative[]>(narFile, []),
    saveNarratives: (items: Narrative[]) => writeJson(narFile, items),
    async listApplications(): Promise<Application[]> {
      const files = (await readdir(appDir)).filter((f) => f.endsWith('.json'));
      const apps = await Promise.all(
        files.map((f) => readJson<Application | null>(join(appDir, f), null)),
      );
      return apps
        .filter((a): a is Application => a !== null)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async getApplication(id: string) {
      return readJson<Application | null>(appPath(id), null);
    },
    async saveApplication(app: Application) {
      await writeJson(appPath(app.id), app);
    },
    async deleteApplication(id: string) {
      await rm(appPath(id), { force: true });
    },
  };
}

export type Store = ReturnType<typeof createStore>;
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run server/__tests__/store.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: 커밋**

```bash
git add server/errors.ts server/store.ts server/__tests__/store.test.ts
git commit -m "feat: add atomic JSON file store"
```

---

### Task 3: 프롬프트 조합

**Files:**
- Create: `server/promptBuilder.ts`
- Test: `server/__tests__/promptBuilder.test.ts`

**Interfaces:**
- Consumes: `Experience`, `Narrative`, `Application`, `Question`
- Produces:
  ```ts
  const SYSTEM_PROMPT: string;
  interface PromptInput {
    application: Pick<Application, 'company' | 'role' | 'posting'>;
    question: Pick<Question, 'prompt' | 'charLimit' | 'pinnedExperienceIds'>;
    experiences: Experience[];
    narratives: Narrative[];
    rewrite?: { previousText: string; feedback: string };
  }
  function buildDraftPrompt(input: PromptInput): string;
  function buildShortenPrompt(text: string, charLimit: number): string;
  ```

- [ ] **Step 1: 실패하는 테스트 작성** — `server/__tests__/promptBuilder.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { buildDraftPrompt, buildShortenPrompt, SYSTEM_PROMPT, type PromptInput } from '../promptBuilder';
import type { Experience } from '../../shared/types';

const exp = (id: string, title: string): Experience => ({
  id, title, period: '2023', situation: `${title} 상황`, task: '', action: `${title} 행동`,
  result: '', learned: '', tags: ['협업'], updatedAt: '',
});

const base: PromptInput = {
  application: { company: '토스', role: '백엔드 개발자', posting: '인재상: 몰입' },
  question: { prompt: '협업 경험을 쓰시오', charLimit: 800, pinnedExperienceIds: [] },
  experiences: [exp('e1', '동아리 프로젝트'), exp('e2', '인턴십')],
  narratives: [{ id: 'n1', title: '성장 과정', body: '시골에서 자랐다', updatedAt: '' }],
};

describe('buildDraftPrompt', () => {
  it('회사·직무·공고·문항·글자 수·자유 서술을 담는다', () => {
    const p = buildDraftPrompt(base);
    for (const s of ['토스', '백엔드 개발자', '인재상: 몰입', '협업 경험을 쓰시오', '800', '시골에서 자랐다']) {
      expect(p).toContain(s);
    }
  });

  it('고른 경험이 없으면 모든 경험을 id와 함께 담는다', () => {
    const p = buildDraftPrompt(base);
    expect(p).toContain('id=e1');
    expect(p).toContain('id=e2');
    expect(p).toContain('동아리 프로젝트 행동');
  });

  it('고른 경험이 있으면 그것만 담는다', () => {
    const p = buildDraftPrompt({ ...base, question: { ...base.question, pinnedExperienceIds: ['e2'] } });
    expect(p).toContain('id=e2');
    expect(p).not.toContain('id=e1');
  });

  it('빈 필드는 줄을 만들지 않는다', () => {
    expect(buildDraftPrompt(base)).not.toContain('결과:');
  });

  it('다시 쓰기일 때 이전 글과 피드백을 담는다', () => {
    const p = buildDraftPrompt({ ...base, rewrite: { previousText: '이전 초안', feedback: '더 구체적으로' } });
    expect(p).toContain('이전 초안');
    expect(p).toContain('더 구체적으로');
  });

  it('JSON 출력 형식을 지시한다', () => {
    expect(buildDraftPrompt(base)).toContain('"usedExperienceIds"');
  });
});

describe('SYSTEM_PROMPT', () => {
  it('사실을 지어내지 말라는 규칙이 있다', () => {
    expect(SYSTEM_PROMPT).toContain('지어내지');
  });
});

describe('buildShortenPrompt', () => {
  it('원문과 한도를 담는다', () => {
    const p = buildShortenPrompt('긴 글', 500);
    expect(p).toContain('긴 글');
    expect(p).toContain('500');
    expect(p).toContain('"text"');
  });
});
```

- [ ] **Step 2: 테스트가 실패하는지 확인**

Run: `npx vitest run server/__tests__/promptBuilder.test.ts`
Expected: FAIL — `Failed to resolve import "../promptBuilder"`

- [ ] **Step 3: 구현** — `server/promptBuilder.ts`

```ts
import type { Application, Experience, Narrative, Question } from '../shared/types';

export const SYSTEM_PROMPT = [
  '당신은 한국어 자기소개서 작가다.',
  '규칙:',
  '1. 사용자가 준 "내 이야기"에 있는 사실만 쓴다. 경험·수치·사건을 지어내지 않는다.',
  '2. 문항 의도에 정확히 답하고, 두괄식으로 쓴다.',
  '3. 회사·직무·인재상과 경험을 자연스럽게 연결한다.',
  '4. 문항에 가장 맞는 경험을 1~2개 골라 깊이 있게 쓴다.',
  '5. 공백 포함 글자 수 한도의 90~100%를 채운다. 한도를 넘지 않는다.',
  '6. 요청한 JSON만 출력하고 다른 말은 덧붙이지 않는다.',
].join('\n');

export interface PromptInput {
  application: Pick<Application, 'company' | 'role' | 'posting'>;
  question: Pick<Question, 'prompt' | 'charLimit' | 'pinnedExperienceIds'>;
  experiences: Experience[];
  narratives: Narrative[];
  rewrite?: { previousText: string; feedback: string };
}

const EXPERIENCE_FIELDS: [keyof Experience, string][] = [
  ['period', '기간'],
  ['situation', '상황'],
  ['task', '과제'],
  ['action', '행동'],
  ['result', '결과'],
  ['learned', '배운 점'],
];

function formatExperience(e: Experience): string {
  const lines = [`[경험 id=${e.id}] ${e.title}`];
  for (const [key, label] of EXPERIENCE_FIELDS) {
    const value = String(e[key] ?? '').trim();
    if (value) lines.push(`- ${label}: ${value}`);
  }
  if (e.tags.length) lines.push(`- 태그: ${e.tags.join(', ')}`);
  return lines.join('\n');
}

const OUTPUT_FORMAT =
  '## 출력 형식\n다음 JSON만 출력하라:\n{"text": "자기소개서 본문", "usedExperienceIds": ["사용한 경험 id"]}';

export function buildDraftPrompt(input: PromptInput): string {
  const { application, question, narratives, rewrite } = input;
  const pinned = question.pinnedExperienceIds;
  const experiences = pinned.length
    ? input.experiences.filter((e) => pinned.includes(e.id))
    : input.experiences;

  const sections: string[] = [];
  sections.push(
    `## 지원 정보\n- 회사: ${application.company}\n- 직무: ${application.role}` +
      (application.posting.trim() ? `\n- 공고/인재상:\n${application.posting.trim()}` : ''),
  );

  const story: string[] = [];
  for (const n of narratives) {
    if (n.body.trim()) story.push(`### ${n.title}\n${n.body.trim()}`);
  }
  if (experiences.length) {
    story.push(`### 경험 카드\n${experiences.map(formatExperience).join('\n\n')}`);
  }
  sections.push(`## 내 이야기\n${story.join('\n\n')}`);

  sections.push(`## 문항\n${question.prompt.trim()}\n- 글자 수 한도: 공백 포함 ${question.charLimit}자`);

  if (rewrite) {
    sections.push(
      `## 다시 쓰기\n아래 이전 초안에 사용자 피드백을 반영해 새로 써라.\n\n### 이전 초안\n${rewrite.previousText}\n\n### 피드백\n${rewrite.feedback}`,
    );
  }

  sections.push(OUTPUT_FORMAT);
  return sections.join('\n\n');
}

export function buildShortenPrompt(text: string, charLimit: number): string {
  return [
    `아래 글을 의미와 핵심 경험을 유지하며 공백 포함 ${charLimit}자 이내로 줄여라.`,
    `\n## 원문\n${text}`,
    '\n## 출력 형식\n다음 JSON만 출력하라:\n{"text": "줄인 본문"}',
  ].join('\n');
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run server/__tests__/promptBuilder.test.ts`
Expected: PASS (8 tests)

- [ ] **Step 5: 커밋**

```bash
git add server/promptBuilder.ts server/__tests__/promptBuilder.test.ts
git commit -m "feat: build draft and shorten prompts"
```

---

### Task 4: 응답 파싱

**Files:**
- Create: `server/responseParser.ts`
- Test: `server/__tests__/responseParser.test.ts`

**Interfaces:**
- Produces: `parseDraftResponse(raw: string, validIds: string[]): DraftResult`

- [ ] **Step 1: 실패하는 테스트 작성** — `server/__tests__/responseParser.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { parseDraftResponse } from '../responseParser';

describe('parseDraftResponse', () => {
  it('정상 JSON을 읽는다', () => {
    expect(parseDraftResponse('{"text":"본문","usedExperienceIds":["e1"]}', ['e1'])).toEqual({
      text: '본문', usedExperienceIds: ['e1'],
    });
  });

  it('코드 블록으로 감싼 JSON을 읽는다', () => {
    const raw = '```json\n{"text":"본문 {괄호}","usedExperienceIds":[]}\n```';
    expect(parseDraftResponse(raw, []).text).toBe('본문 {괄호}');
  });

  it('없는 id는 버린다', () => {
    const raw = '{"text":"본문","usedExperienceIds":["e1","ghost",3]}';
    expect(parseDraftResponse(raw, ['e1']).usedExperienceIds).toEqual(['e1']);
  });

  it('usedExperienceIds가 없으면 빈 배열', () => {
    expect(parseDraftResponse('{"text":"본문"}', []).usedExperienceIds).toEqual([]);
  });

  it('JSON이 아니면 전체를 본문으로 쓴다', () => {
    expect(parseDraftResponse('  그냥 글입니다  ', ['e1'])).toEqual({ text: '그냥 글입니다', usedExperienceIds: [] });
  });

  it('text가 문자열이 아니면 전체를 본문으로 쓴다', () => {
    const raw = '{"foo":1}';
    expect(parseDraftResponse(raw, [])).toEqual({ text: raw, usedExperienceIds: [] });
  });
});
```

- [ ] **Step 2: 테스트가 실패하는지 확인**

Run: `npx vitest run server/__tests__/responseParser.test.ts`
Expected: FAIL — `Failed to resolve import "../responseParser"`

- [ ] **Step 3: 구현** — `server/responseParser.ts`

```ts
import type { DraftResult } from '../shared/types';

export function parseDraftResponse(raw: string, validIds: string[]): DraftResult {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start !== -1 && end > start) {
    try {
      const obj = JSON.parse(raw.slice(start, end + 1)) as { text?: unknown; usedExperienceIds?: unknown };
      if (typeof obj.text === 'string') {
        const ids = Array.isArray(obj.usedExperienceIds)
          ? obj.usedExperienceIds.filter((id): id is string => typeof id === 'string' && validIds.includes(id))
          : [];
        return { text: obj.text.trim(), usedExperienceIds: ids };
      }
    } catch {
      // JSON이 아님: 아래에서 원문 전체를 본문으로 사용
    }
  }
  return { text: raw.trim(), usedExperienceIds: [] };
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run server/__tests__/responseParser.test.ts`
Expected: PASS (6 tests)

- [ ] **Step 5: 커밋**

```bash
git add server/responseParser.ts server/__tests__/responseParser.test.ts
git commit -m "feat: parse Claude draft responses"
```

---

### Task 5: Claude 실행기

**Files:**
- Create: `server/claudeRunner.ts`
- Test: `server/__tests__/claudeRunner.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type ClaudeErrorCode = 'NOT_INSTALLED' | 'AUTH' | 'TIMEOUT' | 'FAILED';
  class ClaudeError extends Error { code: ClaudeErrorCode }
  interface ClaudeRunner {
    run(prompt: string, systemPrompt: string): Promise<string>; // claude JSON 출력의 result 필드
    checkInstalled(): Promise<boolean>;
  }
  function createClaudeRunner(opts?: {
    spawnFn?: typeof import('node:child_process').spawn;
    timeoutMs?: number;      // 기본 180_000
    command?: string;        // 기본 'claude'
    env?: NodeJS.ProcessEnv; // 기본 process.env
  }): ClaudeRunner
  ```

- [ ] **Step 1: 실패하는 테스트 작성** — `server/__tests__/claudeRunner.test.ts`

```ts
import { describe, it, expect, vi } from 'vitest';
import { EventEmitter } from 'node:events';
import { createClaudeRunner, ClaudeError } from '../claudeRunner';

interface FakeChild extends EventEmitter {
  stdout: EventEmitter;
  stderr: EventEmitter;
  stdin: { written: string; end(s?: string): void };
  kill: ReturnType<typeof vi.fn>;
}
type Call = { cmd: string; args: string[]; opts: { env: NodeJS.ProcessEnv; cwd: string }; child: FakeChild };

function fakeSpawn(behavior: (child: FakeChild, call: Call) => void) {
  const calls: Call[] = [];
  const fn = ((cmd: string, args: string[], opts: Call['opts']) => {
    const child = new EventEmitter() as FakeChild;
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.stdin = { written: '', end(s?: string) { this.written = s ?? ''; } };
    child.kill = vi.fn();
    const call = { cmd, args, opts, child };
    calls.push(call);
    setImmediate(() => behavior(child, call));
    return child;
  }) as unknown as typeof import('node:child_process').spawn;
  return { fn, calls };
}

const ok = (result: string) => (child: FakeChild) => {
  child.stdout.emit('data', JSON.stringify({ type: 'result', is_error: false, result }));
  child.emit('close', 0);
};

describe('claudeRunner.run', () => {
  it('result 필드를 돌려주고, 올바른 인자·stdin·env로 실행한다', async () => {
    const { fn, calls } = fakeSpawn(ok('응답'));
    const runner = createClaudeRunner({ spawnFn: fn, env: { PATH: '/bin', ANTHROPIC_API_KEY: 'sk-x' } });
    await expect(runner.run('프롬프트', '시스템')).resolves.toBe('응답');
    const c = calls[0];
    expect(c.cmd).toBe('claude');
    expect(c.args).toEqual([
      '-p', '--output-format', 'json', '--tools', '', '--no-session-persistence', '--system-prompt', '시스템',
    ]);
    expect(c.child.stdin.written).toBe('프롬프트');
    expect(c.opts.env.ANTHROPIC_API_KEY).toBeUndefined();
    expect(c.opts.env.PATH).toBe('/bin');
  });

  it('ENOENT면 NOT_INSTALLED', async () => {
    const { fn } = fakeSpawn((child) => child.emit('error', Object.assign(new Error('x'), { code: 'ENOENT' })));
    await expect(createClaudeRunner({ spawnFn: fn }).run('p', 's')).rejects.toMatchObject({ code: 'NOT_INSTALLED' });
  });

  it('is_error이고 로그인 관련 메시지면 AUTH', async () => {
    const { fn } = fakeSpawn((child) => {
      child.stdout.emit('data', JSON.stringify({ is_error: true, result: 'Not logged in · Please run /login' }));
      child.emit('close', 1);
    });
    await expect(createClaudeRunner({ spawnFn: fn }).run('p', 's')).rejects.toMatchObject({ code: 'AUTH' });
  });

  it('종료 코드가 0이 아니면 FAILED', async () => {
    const { fn } = fakeSpawn((child) => {
      child.stderr.emit('data', 'boom');
      child.emit('close', 2);
    });
    const err = await createClaudeRunner({ spawnFn: fn }).run('p', 's').catch((e) => e);
    expect(err).toBeInstanceOf(ClaudeError);
    expect(err.code).toBe('FAILED');
    expect(err.message).toContain('boom');
  });

  it('시간 초과면 프로세스를 죽이고 TIMEOUT', async () => {
    const { fn, calls } = fakeSpawn(() => {});
    await expect(createClaudeRunner({ spawnFn: fn, timeoutMs: 20 }).run('p', 's')).rejects.toMatchObject({ code: 'TIMEOUT' });
    expect(calls[0].child.kill).toHaveBeenCalled();
  });

  it('한 번에 하나씩 실행한다 (앞 호출이 실패해도 다음이 실행된다)', async () => {
    let active = 0;
    let maxActive = 0;
    let n = 0;
    const { fn } = fakeSpawn((child) => {
      active++;
      maxActive = Math.max(maxActive, active);
      const i = n++;
      setTimeout(() => {
        active--;
        if (i === 0) child.emit('close', 1);
        else ok(`r${i}`)(child);
      }, 5);
    });
    const runner = createClaudeRunner({ spawnFn: fn });
    const results = await Promise.allSettled([runner.run('a', 's'), runner.run('b', 's'), runner.run('c', 's')]);
    expect(maxActive).toBe(1);
    expect(results.map((r) => r.status)).toEqual(['rejected', 'fulfilled', 'fulfilled']);
  });
});

describe('claudeRunner.checkInstalled', () => {
  it('--version이 0으로 끝나면 true', async () => {
    const { fn, calls } = fakeSpawn((child) => child.emit('close', 0));
    await expect(createClaudeRunner({ spawnFn: fn }).checkInstalled()).resolves.toBe(true);
    expect(calls[0].args).toEqual(['--version']);
  });
  it('ENOENT면 false', async () => {
    const { fn } = fakeSpawn((child) => child.emit('error', Object.assign(new Error('x'), { code: 'ENOENT' })));
    await expect(createClaudeRunner({ spawnFn: fn }).checkInstalled()).resolves.toBe(false);
  });
});
```

- [ ] **Step 2: 테스트가 실패하는지 확인**

Run: `npx vitest run server/__tests__/claudeRunner.test.ts`
Expected: FAIL — `Failed to resolve import "../claudeRunner"`

- [ ] **Step 3: 구현** — `server/claudeRunner.ts`

```ts
import { spawn as nodeSpawn } from 'node:child_process';
import { tmpdir } from 'node:os';

export type ClaudeErrorCode = 'NOT_INSTALLED' | 'AUTH' | 'TIMEOUT' | 'FAILED';

export class ClaudeError extends Error {
  constructor(public code: ClaudeErrorCode, message: string) {
    super(message);
  }
}

export interface ClaudeRunner {
  run(prompt: string, systemPrompt: string): Promise<string>;
  checkInstalled(): Promise<boolean>;
}

interface RunnerOptions {
  spawnFn?: typeof nodeSpawn;
  timeoutMs?: number;
  command?: string;
  env?: NodeJS.ProcessEnv;
}

const AUTH_PATTERN = /log\s?in|auth|credential|401|api key/i;

export function createClaudeRunner(opts: RunnerOptions = {}): ClaudeRunner {
  const spawnFn = opts.spawnFn ?? nodeSpawn;
  const timeoutMs = opts.timeoutMs ?? 180_000;
  const command = opts.command ?? 'claude';
  let queue: Promise<unknown> = Promise.resolve();

  function childEnv(): NodeJS.ProcessEnv {
    const env = { ...(opts.env ?? process.env) };
    delete env.ANTHROPIC_API_KEY;
    return env;
  }

  function runOnce(prompt: string, systemPrompt: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const args = [
        '-p', '--output-format', 'json', '--tools', '', '--no-session-persistence', '--system-prompt', systemPrompt,
      ];
      const child = spawnFn(command, args, { cwd: tmpdir(), env: childEnv(), stdio: ['pipe', 'pipe', 'pipe'] });
      let stdout = '';
      let stderr = '';
      let settled = false;
      const finish = (fn: () => void) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        fn();
      };
      const timer = setTimeout(() => {
        child.kill('SIGTERM');
        finish(() => reject(new ClaudeError('TIMEOUT', `Claude 응답이 ${Math.round(timeoutMs / 1000)}초 안에 오지 않았습니다.`)));
      }, timeoutMs);

      child.stdout?.on('data', (d) => (stdout += String(d)));
      child.stderr?.on('data', (d) => (stderr += String(d)));
      child.on('error', (err: NodeJS.ErrnoException) =>
        finish(() =>
          reject(
            err.code === 'ENOENT'
              ? new ClaudeError('NOT_INSTALLED', 'Claude Code(claude 명령)를 찾을 수 없습니다. 설치 후 터미널에서 `claude --version`으로 확인하세요.')
              : new ClaudeError('FAILED', `Claude 실행 실패: ${err.message}`),
          ),
        ),
      );
      child.on('close', (code: number | null) =>
        finish(() => {
          let parsed: { is_error?: boolean; result?: unknown } | null = null;
          try {
            parsed = JSON.parse(stdout);
          } catch {
            parsed = null;
          }
          if (code === 0 && parsed && !parsed.is_error && typeof parsed.result === 'string') {
            resolve(parsed.result);
            return;
          }
          const detail = String(parsed?.result ?? stderr ?? '').trim();
          if (AUTH_PATTERN.test(detail)) {
            reject(new ClaudeError('AUTH', '터미널에서 `claude`를 실행해 로그인하세요.'));
            return;
          }
          reject(new ClaudeError('FAILED', `Claude 실행 실패 (종료 코드 ${code}): ${detail.slice(0, 300)}`));
        }),
      );
      child.stdin?.end(prompt);
    });
  }

  return {
    run(prompt, systemPrompt) {
      const p = queue.then(() => runOnce(prompt, systemPrompt));
      queue = p.catch(() => undefined);
      return p;
    },
    checkInstalled() {
      return new Promise((resolve) => {
        const child = spawnFn(command, ['--version'], { env: childEnv(), stdio: ['ignore', 'ignore', 'ignore'] });
        child.on('error', () => resolve(false));
        child.on('close', (code: number | null) => resolve(code === 0));
      });
    },
  };
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run server/__tests__/claudeRunner.test.ts`
Expected: PASS (8 tests)

- [ ] **Step 5: 커밋**

```bash
git add server/claudeRunner.ts server/__tests__/claudeRunner.test.ts
git commit -m "feat: run claude -p headless with timeout and queue"
```

---

### Task 6: 초안 생성 흐름 (drafter)

**Files:**
- Create: `server/drafter.ts`
- Test: `server/__tests__/drafter.test.ts`

**Interfaces:**
- Consumes: `Store`(Task 2), `buildDraftPrompt`, `buildShortenPrompt`, `SYSTEM_PROMPT`(Task 3), `parseDraftResponse`(Task 4), `ClaudeRunner`(Task 5), `countWithSpaces`(Task 1), `NotFoundError`, `ValidationError`
- Produces:
  ```ts
  interface Drafter {
    draft(appId: string, questionId: string, feedback?: string): Promise<{ version: Version; question: Question }>;
  }
  function createDrafter(store: Store, runner: ClaudeRunner): Drafter
  ```
  동작: 피드백이 있고 선택된 버전이 있으면 다시 쓰기, 아니면 첫 생성(feedback은 null로 기록). 결과가 한도 초과면 축약 1회. 저장 직전에 지원서를 다시 읽어 그 질문에 버전을 추가하고 `selectedVersion`을 새 버전으로 옮긴다.

- [ ] **Step 1: 실패하는 테스트 작성** — `server/__tests__/drafter.test.ts`

```ts
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore, type Store } from '../store';
import { createDrafter } from '../drafter';
import { NotFoundError, ValidationError } from '../errors';
import type { ClaudeRunner } from '../claudeRunner';
import type { Application, Experience } from '../../shared/types';

const exp: Experience = {
  id: 'e1', title: '동아리', period: '', situation: '상황', task: '', action: '행동',
  result: '', learned: '', tags: [], updatedAt: '',
};

function makeApp(charLimit = 10): Application {
  return {
    id: 'a1', company: '회사', role: '직무', posting: '', createdAt: '', updatedAt: '',
    questions: [{ id: 'q1', prompt: '협업 경험', charLimit, pinnedExperienceIds: [], versions: [], selectedVersion: null }],
  };
}

const reply = (text: string, ids: string[] = ['e1']) => JSON.stringify({ text, usedExperienceIds: ids });

let store: Store;
let run: ReturnType<typeof vi.fn>;
let runner: ClaudeRunner;

beforeEach(async () => {
  store = createStore(await mkdtemp(join(tmpdir(), 'cl-drafter-')));
  await store.ensure();
  await store.saveExperiences([exp]);
  run = vi.fn();
  runner = { run, checkInstalled: async () => true };
});

describe('drafter.draft', () => {
  it('한도 이내면 1회 호출하고 버전을 저장한다', async () => {
    await store.saveApplication(makeApp(10));
    run.mockResolvedValueOnce(reply('다섯글자다'));
    const { version, question } = await createDrafter(store, runner).draft('a1', 'q1');
    expect(run).toHaveBeenCalledTimes(1);
    expect(version).toMatchObject({ text: '다섯글자다', charCount: 5, usedExperienceIds: ['e1'], feedback: null, overLimit: false });
    expect(question.selectedVersion).toBe(0);
    const saved = await store.getApplication('a1');
    expect(saved?.questions[0].versions).toHaveLength(1);
  });

  it('한도 초과면 축약을 1회 요청하고, 처음 쓴 경험 목록을 유지한다', async () => {
    await store.saveApplication(makeApp(5));
    run.mockResolvedValueOnce(reply('열한글자가넘는긴글입니다')).mockResolvedValueOnce(JSON.stringify({ text: '짧은글' }));
    const { version } = await createDrafter(store, runner).draft('a1', 'q1');
    expect(run).toHaveBeenCalledTimes(2);
    expect(run.mock.calls[1][0]).toContain('5자 이내');
    expect(version).toMatchObject({ text: '짧은글', usedExperienceIds: ['e1'], overLimit: false });
  });

  it('축약 후에도 초과면 overLimit: true', async () => {
    await store.saveApplication(makeApp(3));
    run.mockResolvedValueOnce(reply('아주긴글입니다')).mockResolvedValueOnce(JSON.stringify({ text: '여전히긴글' }));
    const { version } = await createDrafter(store, runner).draft('a1', 'q1');
    expect(run).toHaveBeenCalledTimes(2);
    expect(version.overLimit).toBe(true);
  });

  it('피드백이 있으면 이전 글과 피드백을 넣어 다시 쓰고, 새 버전을 선택한다', async () => {
    await store.saveApplication(makeApp(20));
    run.mockResolvedValueOnce(reply('첫 초안')).mockResolvedValueOnce(reply('두번째 초안'));
    const drafter = createDrafter(store, runner);
    await drafter.draft('a1', 'q1');
    const { version, question } = await drafter.draft('a1', 'q1', '  더 구체적으로  ');
    expect(run.mock.calls[1][0]).toContain('첫 초안');
    expect(run.mock.calls[1][0]).toContain('더 구체적으로');
    expect(version.feedback).toBe('더 구체적으로');
    expect(question.versions).toHaveLength(2);
    expect(question.selectedVersion).toBe(1);
  });

  it('지원서나 문항이 없으면 NotFoundError', async () => {
    const drafter = createDrafter(store, runner);
    await expect(drafter.draft('nope', 'q1')).rejects.toBeInstanceOf(NotFoundError);
    await store.saveApplication(makeApp());
    await expect(drafter.draft('a1', 'nope')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('문항이 비었거나 한도가 0 이하면 ValidationError', async () => {
    const app = makeApp(0);
    await store.saveApplication(app);
    await expect(createDrafter(store, runner).draft('a1', 'q1')).rejects.toBeInstanceOf(ValidationError);
  });

  it('내 이야기가 비어 있으면 ValidationError', async () => {
    await store.saveExperiences([]);
    await store.saveApplication(makeApp());
    await expect(createDrafter(store, runner).draft('a1', 'q1')).rejects.toBeInstanceOf(ValidationError);
    expect(run).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: 테스트가 실패하는지 확인**

Run: `npx vitest run server/__tests__/drafter.test.ts`
Expected: FAIL — `Failed to resolve import "../drafter"`

- [ ] **Step 3: 구현** — `server/drafter.ts`

```ts
import type { Question, Version } from '../shared/types';
import { countWithSpaces } from '../shared/charCount';
import type { Store } from './store';
import type { ClaudeRunner } from './claudeRunner';
import { buildDraftPrompt, buildShortenPrompt, SYSTEM_PROMPT } from './promptBuilder';
import { parseDraftResponse } from './responseParser';
import { NotFoundError, ValidationError } from './errors';

export interface Drafter {
  draft(appId: string, questionId: string, feedback?: string): Promise<{ version: Version; question: Question }>;
}

export function createDrafter(store: Store, runner: ClaudeRunner): Drafter {
  return {
    async draft(appId, questionId, feedback) {
      const app = await store.getApplication(appId);
      if (!app) throw new NotFoundError('지원서를 찾을 수 없습니다.');
      const question = app.questions.find((q) => q.id === questionId);
      if (!question) throw new NotFoundError('문항을 찾을 수 없습니다.');
      if (!question.prompt.trim() || !(question.charLimit > 0)) {
        throw new ValidationError('문항 내용과 글자 수 한도를 입력하세요.');
      }

      const [experiences, narratives] = await Promise.all([store.listExperiences(), store.listNarratives()]);
      if (experiences.length === 0 && !narratives.some((n) => n.body.trim())) {
        throw new ValidationError('내 이야기(경험 카드나 자유 서술)를 먼저 입력하세요.');
      }

      const trimmedFeedback = feedback?.trim() ?? '';
      const previous = question.selectedVersion !== null ? question.versions[question.selectedVersion] : undefined;
      const rewrite = trimmedFeedback && previous ? { previousText: previous.text, feedback: trimmedFeedback } : undefined;

      const validIds = experiences.map((e) => e.id);
      const prompt = buildDraftPrompt({ application: app, question, experiences, narratives, rewrite });
      let result = parseDraftResponse(await runner.run(prompt, SYSTEM_PROMPT), validIds);

      if (countWithSpaces(result.text) > question.charLimit) {
        const shorter = parseDraftResponse(
          await runner.run(buildShortenPrompt(result.text, question.charLimit), SYSTEM_PROMPT),
          validIds,
        );
        result = { text: shorter.text, usedExperienceIds: result.usedExperienceIds };
      }

      const now = new Date().toISOString();
      const charCount = countWithSpaces(result.text);
      const version: Version = {
        text: result.text,
        charCount,
        usedExperienceIds: result.usedExperienceIds,
        feedback: rewrite ? rewrite.feedback : null,
        overLimit: charCount > question.charLimit,
        createdAt: now,
      };

      // 생성 중에 사용자가 저장한 내용을 덮어쓰지 않도록 최신 상태를 다시 읽는다.
      const latest = (await store.getApplication(appId)) ?? app;
      const target = latest.questions.find((q) => q.id === questionId);
      if (!target) throw new NotFoundError('생성 중에 문항이 삭제되었습니다.');
      target.versions.push(version);
      target.selectedVersion = target.versions.length - 1;
      latest.updatedAt = now;
      await store.saveApplication(latest);
      return { version, question: target };
    },
  };
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run server/__tests__/drafter.test.ts`
Expected: PASS (7 tests)

- [ ] **Step 5: 커밋**

```bash
git add server/drafter.ts server/__tests__/drafter.test.ts
git commit -m "feat: orchestrate draft generation with shorten retry"
```

---

### Task 7: REST API와 서버 진입점

**Files:**
- Create: `server/routes.ts`, `server/index.ts`
- Test: `server/__tests__/routes.test.ts`

**Interfaces:**
- Consumes: `Store`, `Drafter`, `ClaudeRunner`, `ClaudeError`, `NotFoundError`, `ValidationError`, `countWithSpaces`
- Produces: `createApp(deps: { store: Store; drafter: Drafter; runner: Pick<ClaudeRunner, 'checkInstalled'> }): express.Express`
- API (스펙 6.1):
  - `GET/POST /api/experiences`, `PUT/DELETE /api/experiences/:id`
  - `GET/POST /api/narratives`, `PUT/DELETE /api/narratives/:id`
  - `GET/POST /api/applications`, `GET/PUT/DELETE /api/applications/:id`
  - `POST /api/applications/:id/questions/:qid/draft` body `{ feedback?: string }` → `{ version, question }`
  - `GET /api/health/claude` → `{ installed: boolean }`
  - 오류 응답 본문: `{ error: string, code?: string }`. NotFound→404, Validation→400, ClaudeError→502.
  - `PUT /api/applications/:id`는 `{ company, role, posting, questions }` 전체를 받는다. 서버는 각 질문을 정규화(`id` 없으면 새 UUID, 숫자·배열 타입 보정)하고 각 버전의 `charCount`·`overLimit`을 다시 계산한다.

- [ ] **Step 1: 실패하는 테스트 작성** — `server/__tests__/routes.test.ts`

```ts
import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore, type Store } from '../store';
import { createApp } from '../routes';
import { ClaudeError } from '../claudeRunner';
import { ValidationError } from '../errors';
import type { Drafter } from '../drafter';

let store: Store;
let draft: ReturnType<typeof vi.fn>;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
  store = createStore(await mkdtemp(join(tmpdir(), 'cl-routes-')));
  await store.ensure();
  draft = vi.fn();
  app = createApp({ store, drafter: { draft } as Drafter, runner: { checkInstalled: async () => true } });
});

describe('experiences', () => {
  it('추가·조회·수정·삭제', async () => {
    const created = await request(app).post('/api/experiences').send({ title: '동아리', tags: ['협업'] }).expect(201);
    expect(created.body).toMatchObject({ title: '동아리', situation: '', tags: ['협업'] });
    const id = created.body.id;
    await request(app).put(`/api/experiences/${id}`).send({ title: '동아리 회장' }).expect(200);
    const list = await request(app).get('/api/experiences').expect(200);
    expect(list.body[0].title).toBe('동아리 회장');
    await request(app).delete(`/api/experiences/${id}`).expect(204);
    expect((await request(app).get('/api/experiences')).body).toEqual([]);
  });

  it('제목이 없으면 400', async () => {
    const res = await request(app).post('/api/experiences').send({ title: '  ' }).expect(400);
    expect(res.body.error).toBeTruthy();
  });

  it('없는 id 수정은 404', async () => {
    await request(app).put('/api/experiences/nope').send({ title: 'x' }).expect(404);
  });
});

describe('narratives', () => {
  it('추가·수정·삭제', async () => {
    const created = await request(app).post('/api/narratives').send({ title: '가치관', body: '정직' }).expect(201);
    await request(app).put(`/api/narratives/${created.body.id}`).send({ body: '정직과 끈기' }).expect(200);
    expect((await request(app).get('/api/narratives')).body[0]).toMatchObject({ title: '가치관', body: '정직과 끈기' });
    await request(app).delete(`/api/narratives/${created.body.id}`).expect(204);
  });
});

describe('applications', () => {
  it('생성 → 문항 추가(PUT) → 조회 → 삭제', async () => {
    const created = await request(app).post('/api/applications').send({ company: '토스', role: '백엔드' }).expect(201);
    const id = created.body.id;
    expect(created.body.questions).toEqual([]);

    const put = await request(app)
      .put(`/api/applications/${id}`)
      .send({
        company: '토스', role: '백엔드', posting: '공고',
        questions: [{
          prompt: '협업', charLimit: '500',
          versions: [{ text: '가나다', charCount: 99, usedExperienceIds: [], feedback: null, overLimit: true, createdAt: 't' }],
          selectedVersion: 0,
        }],
      })
      .expect(200);
    const q = put.body.questions[0];
    expect(q.id).toBeTruthy();
    expect(q.charLimit).toBe(500);
    expect(q.pinnedExperienceIds).toEqual([]);
    expect(q.versions[0]).toMatchObject({ charCount: 3, overLimit: false });

    expect((await request(app).get(`/api/applications/${id}`)).body.posting).toBe('공고');
    expect((await request(app).get('/api/applications')).body).toHaveLength(1);
    await request(app).delete(`/api/applications/${id}`).expect(204);
    await request(app).get(`/api/applications/${id}`).expect(404);
  });

  it('회사나 직무가 없으면 400', async () => {
    await request(app).post('/api/applications').send({ company: '토스' }).expect(400);
  });
});

describe('draft', () => {
  it('drafter 결과를 돌려준다', async () => {
    draft.mockResolvedValue({ version: { text: '초안' }, question: { id: 'q1' } });
    const res = await request(app).post('/api/applications/a1/questions/q1/draft').send({ feedback: '짧게' }).expect(200);
    expect(draft).toHaveBeenCalledWith('a1', 'q1', '짧게');
    expect(res.body.version.text).toBe('초안');
  });

  it('ValidationError는 400', async () => {
    draft.mockRejectedValue(new ValidationError('내 이야기를 먼저 입력하세요.'));
    const res = await request(app).post('/api/applications/a1/questions/q1/draft').send({}).expect(400);
    expect(res.body.error).toContain('내 이야기');
  });

  it('ClaudeError는 502와 code', async () => {
    draft.mockRejectedValue(new ClaudeError('AUTH', '로그인하세요'));
    const res = await request(app).post('/api/applications/a1/questions/q1/draft').send({}).expect(502);
    expect(res.body).toEqual({ error: '로그인하세요', code: 'AUTH' });
  });
});

describe('health', () => {
  it('설치 여부를 돌려준다', async () => {
    expect((await request(app).get('/api/health/claude')).body).toEqual({ installed: true });
  });
});
```

- [ ] **Step 2: 테스트가 실패하는지 확인**

Run: `npx vitest run server/__tests__/routes.test.ts`
Expected: FAIL — `Failed to resolve import "../routes"`

- [ ] **Step 3: 구현** — `server/routes.ts`

```ts
import express, { type NextFunction, type Request, type Response } from 'express';
import { randomUUID } from 'node:crypto';
import type { Application, Experience, Narrative, Question, Version } from '../shared/types';
import { countWithSpaces } from '../shared/charCount';
import type { Store } from './store';
import type { Drafter } from './drafter';
import { ClaudeError, type ClaudeRunner } from './claudeRunner';
import { NotFoundError, ValidationError } from './errors';

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const strArray = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const now = () => new Date().toISOString();

function requireText(value: string, label: string) {
  if (!value.trim()) throw new ValidationError(`${label}을(를) 입력하세요.`);
}

function normalizeExperience(body: Record<string, unknown>, prev?: Experience): Omit<Experience, 'id' | 'updatedAt'> {
  const pick = (k: keyof Experience) => (k in body ? str(body[k]) : str(prev?.[k]));
  const merged = {
    title: pick('title'), period: pick('period'), situation: pick('situation'), task: pick('task'),
    action: pick('action'), result: pick('result'), learned: pick('learned'),
    tags: 'tags' in body ? strArray(body.tags) : prev?.tags ?? [],
  };
  requireText(merged.title, '제목');
  return merged;
}

function normalizeNarrative(body: Record<string, unknown>, prev?: Narrative): Omit<Narrative, 'id' | 'updatedAt'> {
  const merged = {
    title: 'title' in body ? str(body.title) : prev?.title ?? '',
    body: 'body' in body ? str(body.body) : prev?.body ?? '',
  };
  requireText(merged.title, '제목');
  return merged;
}

function normalizeQuestion(raw: Record<string, unknown>): Question {
  const charLimit = Number(raw.charLimit) || 0;
  const versions: Version[] = (Array.isArray(raw.versions) ? raw.versions : []).map((v: Record<string, unknown>) => {
    const text = str(v.text);
    const charCount = countWithSpaces(text);
    return {
      text,
      charCount,
      usedExperienceIds: strArray(v.usedExperienceIds),
      feedback: typeof v.feedback === 'string' ? v.feedback : null,
      overLimit: charLimit > 0 && charCount > charLimit,
      createdAt: str(v.createdAt) || now(),
    };
  });
  const sel = raw.selectedVersion;
  const selectedVersion = typeof sel === 'number' && sel >= 0 && sel < versions.length ? sel : versions.length ? versions.length - 1 : null;
  return {
    id: str(raw.id) || randomUUID(),
    prompt: str(raw.prompt),
    charLimit,
    pinnedExperienceIds: strArray(raw.pinnedExperienceIds),
    versions,
    selectedVersion,
  };
}

interface Collection<T> {
  list(): Promise<T[]>;
  save(items: T[]): Promise<void>;
}

function collectionRouter<T extends { id: string; updatedAt: string }>(
  col: Collection<T>,
  normalize: (body: Record<string, unknown>, prev?: T) => Omit<T, 'id' | 'updatedAt'>,
) {
  const router = express.Router();
  router.get('/', async (_req, res) => {
    res.json(await col.list());
  });
  router.post('/', async (req, res) => {
    const items = await col.list();
    const item = { ...normalize(req.body ?? {}), id: randomUUID(), updatedAt: now() } as T;
    items.push(item);
    await col.save(items);
    res.status(201).json(item);
  });
  router.put('/:id', async (req, res) => {
    const items = await col.list();
    const idx = items.findIndex((i) => i.id === req.params.id);
    if (idx === -1) throw new NotFoundError('항목을 찾을 수 없습니다.');
    const item = { ...normalize(req.body ?? {}, items[idx]), id: items[idx].id, updatedAt: now() } as T;
    items[idx] = item;
    await col.save(items);
    res.json(item);
  });
  router.delete('/:id', async (req, res) => {
    const items = await col.list();
    await col.save(items.filter((i) => i.id !== req.params.id));
    res.status(204).end();
  });
  return router;
}

export function createApp(deps: { store: Store; drafter: Drafter; runner: Pick<ClaudeRunner, 'checkInstalled'> }) {
  const { store, drafter, runner } = deps;
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.use('/api/experiences', collectionRouter<Experience>(
    { list: store.listExperiences, save: store.saveExperiences }, normalizeExperience,
  ));
  app.use('/api/narratives', collectionRouter<Narrative>(
    { list: store.listNarratives, save: store.saveNarratives }, normalizeNarrative,
  ));

  app.get('/api/applications', async (_req, res) => {
    res.json(await store.listApplications());
  });
  app.post('/api/applications', async (req, res) => {
    const body = req.body ?? {};
    const company = str(body.company);
    const role = str(body.role);
    requireText(company, '회사명');
    requireText(role, '직무');
    const t = now();
    const created: Application = { id: randomUUID(), company, role, posting: str(body.posting), createdAt: t, updatedAt: t, questions: [] };
    await store.saveApplication(created);
    res.status(201).json(created);
  });
  app.get('/api/applications/:id', async (req, res) => {
    const found = await store.getApplication(req.params.id);
    if (!found) throw new NotFoundError('지원서를 찾을 수 없습니다.');
    res.json(found);
  });
  app.put('/api/applications/:id', async (req, res) => {
    const prev = await store.getApplication(req.params.id);
    if (!prev) throw new NotFoundError('지원서를 찾을 수 없습니다.');
    const body = req.body ?? {};
    const updated: Application = {
      ...prev,
      company: 'company' in body ? str(body.company) : prev.company,
      role: 'role' in body ? str(body.role) : prev.role,
      posting: 'posting' in body ? str(body.posting) : prev.posting,
      questions: Array.isArray(body.questions) ? body.questions.map(normalizeQuestion) : prev.questions,
      updatedAt: now(),
    };
    requireText(updated.company, '회사명');
    requireText(updated.role, '직무');
    await store.saveApplication(updated);
    res.json(updated);
  });
  app.delete('/api/applications/:id', async (req, res) => {
    await store.deleteApplication(req.params.id);
    res.status(204).end();
  });

  app.post('/api/applications/:id/questions/:qid/draft', async (req, res) => {
    const feedback = typeof req.body?.feedback === 'string' ? req.body.feedback : undefined;
    res.json(await drafter.draft(req.params.id, req.params.qid, feedback));
  });

  app.get('/api/health/claude', async (_req, res) => {
    res.json({ installed: await runner.checkInstalled() });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof NotFoundError) return void res.status(404).json({ error: err.message });
    if (err instanceof ValidationError) return void res.status(400).json({ error: err.message });
    if (err instanceof ClaudeError) return void res.status(502).json({ error: err.message, code: err.code });
    console.error(err);
    res.status(500).json({ error: '서버 오류가 발생했습니다.' });
  });

  return app;
}
```

`server/index.ts`:
```ts
import { join } from 'node:path';
import { createStore } from './store';
import { createClaudeRunner } from './claudeRunner';
import { createDrafter } from './drafter';
import { createApp } from './routes';

const dataDir = process.env.DATA_DIR ?? join(process.cwd(), 'data');
const port = Number(process.env.PORT ?? 3001);

const store = createStore(dataDir);
await store.ensure();
const runner = createClaudeRunner();
const app = createApp({ store, drafter: createDrafter(store, runner), runner });

app.listen(port, '127.0.0.1', () => {
  console.log(`API 서버: http://127.0.0.1:${port}  (데이터: ${dataDir})`);
});
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run server/__tests__/routes.test.ts`
Expected: PASS (10 tests)

- [ ] **Step 5: 전체 테스트와 타입 검사**

Run: `npm test && npm run typecheck`
Expected: 모든 테스트 PASS, 타입 오류 0

- [ ] **Step 6: 서버 단독 기동 확인**

Run: `npx tsx server/index.ts` (백그라운드), 그다음 `curl -s http://127.0.0.1:3001/api/health/claude`
Expected: `{"installed":true}` — 확인 후 서버 종료

- [ ] **Step 7: 커밋**

```bash
git add server/routes.ts server/index.ts server/__tests__/routes.test.ts
git commit -m "feat: add REST API and server entry"
```

---

### Task 8: 프론트엔드 골격 (라우팅, API 클라이언트, 상태 배너)

**Files:**
- Create: `vite.config.ts`, `web/index.html`, `web/src/main.tsx`, `web/src/App.tsx`, `web/src/api.ts`, `web/src/styles.css`, `web/src/components/HealthBanner.tsx`
- Create (빈 자리 페이지, Task 9~11에서 채움): `web/src/pages/StoryPage.tsx`, `web/src/pages/ApplicationsPage.tsx`, `web/src/pages/ApplicationDetailPage.tsx`

**Interfaces:**
- Consumes: Task 7의 API, `shared/types.ts`
- Produces: `web/src/api.ts`
  ```ts
  class ApiError extends Error { status: number; code?: string }
  const api: {
    listExperiences(): Promise<Experience[]>;
    createExperience(input: ExperienceInput): Promise<Experience>;
    updateExperience(id: string, input: ExperienceInput): Promise<Experience>;
    deleteExperience(id: string): Promise<void>;
    listNarratives(): Promise<Narrative[]>;
    createNarrative(input: NarrativeInput): Promise<Narrative>;
    updateNarrative(id: string, input: NarrativeInput): Promise<Narrative>;
    deleteNarrative(id: string): Promise<void>;
    listApplications(): Promise<Application[]>;
    createApplication(input: { company: string; role: string; posting: string }): Promise<Application>;
    getApplication(id: string): Promise<Application>;
    updateApplication(app: Application): Promise<Application>;
    deleteApplication(id: string): Promise<void>;
    draft(appId: string, questionId: string, feedback?: string): Promise<{ version: Version; question: Question }>;
    health(): Promise<{ installed: boolean }>;
  }
  ```

- [ ] **Step 1: Vite 설정과 HTML**

`vite.config.ts`:
```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: 'web',
  plugins: [react()],
  server: {
    port: 5173,
    host: '127.0.0.1',
    proxy: { '/api': 'http://127.0.0.1:3001' },
  },
  build: { outDir: '../dist/web', emptyOutDir: true },
});
```

`web/index.html`:
```html
<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>자소서 초안</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 2: API 클라이언트** — `web/src/api.ts`

```ts
import type {
  Application, Experience, ExperienceInput, Narrative, NarrativeInput, Question, Version,
} from '../../shared/types';

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

async function request<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(path, {
    method: init?.method ?? 'GET',
    headers: init?.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? `요청 실패 (${res.status})`, data.code);
  return data as T;
}

export const api = {
  listExperiences: () => request<Experience[]>('/api/experiences'),
  createExperience: (input: ExperienceInput) => request<Experience>('/api/experiences', { method: 'POST', body: input }),
  updateExperience: (id: string, input: ExperienceInput) => request<Experience>(`/api/experiences/${id}`, { method: 'PUT', body: input }),
  deleteExperience: (id: string) => request<void>(`/api/experiences/${id}`, { method: 'DELETE' }),

  listNarratives: () => request<Narrative[]>('/api/narratives'),
  createNarrative: (input: NarrativeInput) => request<Narrative>('/api/narratives', { method: 'POST', body: input }),
  updateNarrative: (id: string, input: NarrativeInput) => request<Narrative>(`/api/narratives/${id}`, { method: 'PUT', body: input }),
  deleteNarrative: (id: string) => request<void>(`/api/narratives/${id}`, { method: 'DELETE' }),

  listApplications: () => request<Application[]>('/api/applications'),
  createApplication: (input: { company: string; role: string; posting: string }) =>
    request<Application>('/api/applications', { method: 'POST', body: input }),
  getApplication: (id: string) => request<Application>(`/api/applications/${id}`),
  updateApplication: (app: Application) => request<Application>(`/api/applications/${app.id}`, { method: 'PUT', body: app }),
  deleteApplication: (id: string) => request<void>(`/api/applications/${id}`, { method: 'DELETE' }),

  draft: (appId: string, questionId: string, feedback?: string) =>
    request<{ version: Version; question: Question }>(`/api/applications/${appId}/questions/${questionId}/draft`, {
      method: 'POST',
      body: { feedback },
    }),
  health: () => request<{ installed: boolean }>('/api/health/claude'),
};
```

- [ ] **Step 3: 앱 셸과 배너**

`web/src/main.tsx`:
```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
```

`web/src/App.tsx`:
```tsx
import { NavLink, Route, Routes } from 'react-router-dom';
import HealthBanner from './components/HealthBanner';
import ApplicationsPage from './pages/ApplicationsPage';
import ApplicationDetailPage from './pages/ApplicationDetailPage';
import StoryPage from './pages/StoryPage';

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <strong>자소서 초안</strong>
        <nav>
          <NavLink to="/" end>지원서</NavLink>
          <NavLink to="/story">내 이야기</NavLink>
        </nav>
      </header>
      <HealthBanner />
      <main>
        <Routes>
          <Route path="/" element={<ApplicationsPage />} />
          <Route path="/story" element={<StoryPage />} />
          <Route path="/applications/:id" element={<ApplicationDetailPage />} />
        </Routes>
      </main>
    </div>
  );
}
```

`web/src/components/HealthBanner.tsx`:
```tsx
import { useEffect, useState } from 'react';
import { api } from '../api';

export default function HealthBanner() {
  const [installed, setInstalled] = useState<boolean | null>(null);
  useEffect(() => {
    api.health().then((h) => setInstalled(h.installed)).catch(() => setInstalled(false));
  }, []);
  if (installed !== false) return null;
  return (
    <div className="banner error">
      Claude Code를 사용할 수 없습니다. 터미널에서 <code>claude --version</code>으로 설치를 확인하고,{' '}
      <code>claude</code>를 실행해 로그인하세요.
    </div>
  );
}
```

빈 자리 페이지 3개 (각 파일, 이름만 바꿔서):
```tsx
// web/src/pages/StoryPage.tsx
export default function StoryPage() {
  return <h1>내 이야기</h1>;
}
```
```tsx
// web/src/pages/ApplicationsPage.tsx
export default function ApplicationsPage() {
  return <h1>지원서</h1>;
}
```
```tsx
// web/src/pages/ApplicationDetailPage.tsx
export default function ApplicationDetailPage() {
  return <h1>지원서 상세</h1>;
}
```

- [ ] **Step 4: 스타일** — `web/src/styles.css`

```css
:root {
  --bg: #f7f7f5;
  --surface: #ffffff;
  --text: #1f2328;
  --muted: #6b7280;
  --border: #e3e3e0;
  --accent: #2f6feb;
  --danger: #c0392b;
  --warn: #b7791f;
  font-family: -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Pretendard', sans-serif;
  color: var(--text);
  background: var(--bg);
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #16181c;
    --surface: #1f2228;
    --text: #e6e6e6;
    --muted: #9aa0a6;
    --border: #33373e;
    --accent: #6ea0ff;
    --danger: #ff7b6b;
    --warn: #f0b75a;
  }
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); }
.app { max-width: 960px; margin: 0 auto; padding: 0 16px 64px; }
.topbar { display: flex; align-items: center; justify-content: space-between; padding: 16px 0; border-bottom: 1px solid var(--border); }
.topbar nav { display: flex; gap: 16px; }
.topbar a { color: var(--muted); text-decoration: none; }
.topbar a.active { color: var(--text); font-weight: 600; }
main { padding-top: 24px; }
.card { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 16px; margin-bottom: 12px; }
.row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.spread { justify-content: space-between; }
.stack { display: flex; flex-direction: column; gap: 8px; }
label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--muted); }
input, textarea, select { font: inherit; color: var(--text); background: var(--bg); border: 1px solid var(--border); border-radius: 6px; padding: 8px; }
textarea { resize: vertical; line-height: 1.6; }
button { font: inherit; border: 1px solid var(--border); background: var(--surface); color: var(--text); border-radius: 6px; padding: 6px 12px; cursor: pointer; }
button.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
button.danger { color: var(--danger); }
button:disabled { opacity: 0.5; cursor: not-allowed; }
.tabs { display: flex; gap: 4px; margin-bottom: 16px; }
.tabs button.active { background: var(--accent); color: #fff; border-color: var(--accent); }
.tag { display: inline-block; font-size: 12px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--border); color: var(--muted); }
.tag.on { background: var(--accent); color: #fff; border-color: var(--accent); }
.muted { color: var(--muted); font-size: 13px; }
.banner { padding: 10px 14px; border-radius: 8px; margin-top: 12px; }
.banner.error { background: color-mix(in srgb, var(--danger) 12%, transparent); color: var(--danger); }
.warn { color: var(--warn); }
.error-text { color: var(--danger); font-size: 14px; }
.draft-text { min-height: 240px; width: 100%; }
```

- [ ] **Step 5: 타입 검사**

Run: `npm run typecheck`
Expected: 오류 0

- [ ] **Step 6: 실행 확인**

Run: `npm run dev` (백그라운드). 브라우저에서 `http://127.0.0.1:5173` 열기.
Expected: 상단에 "지원서 / 내 이야기" 메뉴, 두 메뉴 이동 시 제목이 바뀜, Claude Code가 설치돼 있으면 빨간 배너 없음.

- [ ] **Step 7: 커밋**

```bash
git add vite.config.ts web
git commit -m "feat: add web shell with routing, api client, health banner"
```

---

### Task 9: 내 이야기 화면 (경험 카드 / 자유 서술)

**Files:**
- Create: `web/src/components/ExperienceForm.tsx`, `web/src/components/NarrativeForm.tsx`
- Modify: `web/src/pages/StoryPage.tsx` (전체 교체)

**Interfaces:**
- Consumes: `api.*Experience*`, `api.*Narrative*`, `SUGGESTED_TAGS`, `SUGGESTED_NARRATIVE_TITLES`
- Produces:
  - `ExperienceForm({ initial?: ExperienceInput; onSubmit(input: ExperienceInput): Promise<void>; onCancel(): void })`
  - `NarrativeForm({ initial?: NarrativeInput; onSubmit(input: NarrativeInput): Promise<void>; onCancel(): void })`

- [ ] **Step 1: 경험 카드 폼** — `web/src/components/ExperienceForm.tsx`

```tsx
import { useState } from 'react';
import { SUGGESTED_TAGS, type ExperienceInput } from '../../../shared/types';

const EMPTY: ExperienceInput = {
  title: '', period: '', situation: '', task: '', action: '', result: '', learned: '', tags: [],
};

const FIELDS: [keyof Omit<ExperienceInput, 'title' | 'period' | 'tags'>, string, string][] = [
  ['situation', '상황 (S)', '어떤 상황이었나요?'],
  ['task', '과제 (T)', '맡은 역할이나 해결해야 할 문제는?'],
  ['action', '행동 (A)', '구체적으로 무엇을 했나요?'],
  ['result', '결과 (R)', '어떤 결과가 나왔나요? 수치가 있으면 좋아요.'],
  ['learned', '배운 점', '이 경험으로 무엇을 배우고 어떻게 성장했나요?'],
];

interface Props {
  initial?: ExperienceInput;
  onSubmit(input: ExperienceInput): Promise<void>;
  onCancel(): void;
}

export default function ExperienceForm({ initial, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState<ExperienceInput>(initial ?? EMPTY);
  const [tagInput, setTagInput] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof ExperienceInput>(key: K, value: ExperienceInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const toggleTag = (tag: string) =>
    set('tags', form.tags.includes(tag) ? form.tags.filter((t) => t !== tag) : [...form.tags, tag]);
  const addCustomTag = () => {
    const t = tagInput.trim();
    if (t && !form.tags.includes(t)) set('tags', [...form.tags, t]);
    setTagInput('');
  };

  const submit = async () => {
    if (!form.title.trim()) return setError('제목을 입력하세요.');
    setSaving(true);
    setError('');
    try {
      await onSubmit(form);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const allTags = Array.from(new Set([...SUGGESTED_TAGS, ...form.tags]));

  return (
    <div className="card stack">
      <div className="row">
        <label style={{ flex: 2 }}>제목<input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="예: 학회 프로젝트 팀장" /></label>
        <label style={{ flex: 1 }}>기간<input value={form.period} onChange={(e) => set('period', e.target.value)} placeholder="2023.03 – 2023.08" /></label>
      </div>
      {FIELDS.map(([key, label, ph]) => (
        <label key={key}>{label}<textarea rows={3} value={form[key]} onChange={(e) => set(key, e.target.value)} placeholder={ph} /></label>
      ))}
      <div className="stack">
        <span className="muted">태그</span>
        <div className="row">
          {allTags.map((t) => (
            <button type="button" key={t} className={`tag ${form.tags.includes(t) ? 'on' : ''}`} onClick={() => toggleTag(t)}>{t}</button>
          ))}
        </div>
        <div className="row">
          <input value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomTag())} placeholder="직접 추가" />
          <button type="button" onClick={addCustomTag}>추가</button>
        </div>
      </div>
      {error && <p className="error-text">{error}</p>}
      <div className="row">
        <button className="primary" onClick={submit} disabled={saving}>{saving ? '저장 중…' : '저장'}</button>
        <button onClick={onCancel}>취소</button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 자유 서술 폼** — `web/src/components/NarrativeForm.tsx`

```tsx
import { useState } from 'react';
import { countWithSpaces } from '../../../shared/charCount';
import { SUGGESTED_NARRATIVE_TITLES, type NarrativeInput } from '../../../shared/types';

interface Props {
  initial?: NarrativeInput;
  onSubmit(input: NarrativeInput): Promise<void>;
  onCancel(): void;
}

export default function NarrativeForm({ initial, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState<NarrativeInput>(initial ?? { title: '', body: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!form.title.trim()) return setError('제목을 입력하세요.');
    setSaving(true);
    setError('');
    try {
      await onSubmit(form);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card stack">
      <label>
        제목
        <input list="narrative-titles" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="성장 과정, 가치관, 직업관 또는 직접 입력" />
        <datalist id="narrative-titles">
          {SUGGESTED_NARRATIVE_TITLES.map((t) => <option key={t} value={t} />)}
        </datalist>
      </label>
      <label>
        내용 <span className="muted">({countWithSpaces(form.body)}자)</span>
        <textarea rows={12} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="편하게 길게 써 주세요." />
      </label>
      {error && <p className="error-text">{error}</p>}
      <div className="row">
        <button className="primary" onClick={submit} disabled={saving}>{saving ? '저장 중…' : '저장'}</button>
        <button onClick={onCancel}>취소</button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: 내 이야기 페이지** — `web/src/pages/StoryPage.tsx` 전체 교체

```tsx
import { useEffect, useState } from 'react';
import { api } from '../api';
import ExperienceForm from '../components/ExperienceForm';
import NarrativeForm from '../components/NarrativeForm';
import type { Experience, Narrative } from '../../../shared/types';

type Editing = { kind: 'new' } | { kind: 'edit'; id: string } | null;

export default function StoryPage() {
  const [tab, setTab] = useState<'experiences' | 'narratives'>('experiences');
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [narratives, setNarratives] = useState<Narrative[]>([]);
  const [editing, setEditing] = useState<Editing>(null);
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = () =>
    Promise.all([api.listExperiences(), api.listNarratives()])
      .then(([e, n]) => { setExperiences(e); setNarratives(n); })
      .catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const switchTab = (t: typeof tab) => { setTab(t); setEditing(null); };
  const remove = async (fn: () => Promise<void>) => {
    if (!confirm('삭제할까요? 되돌릴 수 없습니다.')) return;
    await fn();
    await load();
  };

  const allTags = Array.from(new Set(experiences.flatMap((e) => e.tags)));
  const shown = tagFilter ? experiences.filter((e) => e.tags.includes(tagFilter)) : experiences;

  return (
    <div>
      <div className="tabs">
        <button className={tab === 'experiences' ? 'active' : ''} onClick={() => switchTab('experiences')}>경험 카드 ({experiences.length})</button>
        <button className={tab === 'narratives' ? 'active' : ''} onClick={() => switchTab('narratives')}>자유 서술 ({narratives.length})</button>
      </div>
      {error && <p className="error-text">{error}</p>}

      {tab === 'experiences' && (
        <>
          <div className="row spread" style={{ marginBottom: 12 }}>
            <div className="row">
              <button className={`tag ${tagFilter === null ? 'on' : ''}`} onClick={() => setTagFilter(null)}>전체</button>
              {allTags.map((t) => (
                <button key={t} className={`tag ${tagFilter === t ? 'on' : ''}`} onClick={() => setTagFilter(t)}>{t}</button>
              ))}
            </div>
            <button className="primary" onClick={() => setEditing({ kind: 'new' })}>경험 추가</button>
          </div>
          {editing?.kind === 'new' && (
            <ExperienceForm
              onCancel={() => setEditing(null)}
              onSubmit={async (input) => { await api.createExperience(input); setEditing(null); await load(); }}
            />
          )}
          {shown.map((e) =>
            editing?.kind === 'edit' && editing.id === e.id ? (
              <ExperienceForm
                key={e.id}
                initial={e}
                onCancel={() => setEditing(null)}
                onSubmit={async (input) => { await api.updateExperience(e.id, input); setEditing(null); await load(); }}
              />
            ) : (
              <div className="card" key={e.id}>
                <div className="row spread">
                  <strong>{e.title}</strong>
                  <div className="row">
                    <button onClick={() => setEditing({ kind: 'edit', id: e.id })}>수정</button>
                    <button className="danger" onClick={() => remove(() => api.deleteExperience(e.id))}>삭제</button>
                  </div>
                </div>
                {e.period && <p className="muted">{e.period}</p>}
                {e.action && <p>{e.action}</p>}
                <div className="row">{e.tags.map((t) => <span key={t} className="tag">{t}</span>)}</div>
              </div>
            ),
          )}
          {experiences.length === 0 && !editing && <p className="muted">아직 경험 카드가 없어요. 자소서에 쓸 만한 경험을 하나씩 추가해 보세요.</p>}
        </>
      )}

      {tab === 'narratives' && (
        <>
          <div className="row spread" style={{ marginBottom: 12 }}>
            <span className="muted">성장 과정·가치관처럼 길게 쓰는 이야기</span>
            <button className="primary" onClick={() => setEditing({ kind: 'new' })}>서술 추가</button>
          </div>
          {editing?.kind === 'new' && (
            <NarrativeForm
              onCancel={() => setEditing(null)}
              onSubmit={async (input) => { await api.createNarrative(input); setEditing(null); await load(); }}
            />
          )}
          {narratives.map((n) =>
            editing?.kind === 'edit' && editing.id === n.id ? (
              <NarrativeForm
                key={n.id}
                initial={n}
                onCancel={() => setEditing(null)}
                onSubmit={async (input) => { await api.updateNarrative(n.id, input); setEditing(null); await load(); }}
              />
            ) : (
              <div className="card" key={n.id}>
                <div className="row spread">
                  <strong>{n.title}</strong>
                  <div className="row">
                    <button onClick={() => setEditing({ kind: 'edit', id: n.id })}>수정</button>
                    <button className="danger" onClick={() => remove(() => api.deleteNarrative(n.id))}>삭제</button>
                  </div>
                </div>
                <p style={{ whiteSpace: 'pre-wrap' }}>{n.body.length > 200 ? `${n.body.slice(0, 200)}…` : n.body}</p>
              </div>
            ),
          )}
          {narratives.length === 0 && !editing && <p className="muted">아직 자유 서술이 없어요.</p>}
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 4: 타입 검사**

Run: `npm run typecheck`
Expected: 오류 0

- [ ] **Step 5: 브라우저 확인** (`npm run dev` 실행 중)

`/story`에서:
1. 경험 추가 → 제목·행동·태그(협업 + 직접 추가 "봉사") 입력 → 저장 → 목록에 표시
2. 수정 → 제목 변경 → 저장 → 반영
3. 태그 "협업" 필터 → 해당 카드만 표시
4. 자유 서술 탭 → "성장 과정" 추가 → 글자 수 표시 확인 → 저장
5. 삭제 → 확인 창 → 목록에서 사라짐
6. 서버 재시작 후 새로고침 → 데이터 유지 (`data/experiences.json` 존재)

Expected: 모두 동작, 콘솔 오류 없음

- [ ] **Step 6: 커밋**

```bash
git add web/src/components/ExperienceForm.tsx web/src/components/NarrativeForm.tsx web/src/pages/StoryPage.tsx
git commit -m "feat: add story page for experience cards and narratives"
```

---

### Task 10: 지원서 목록 화면

**Files:**
- Modify: `web/src/pages/ApplicationsPage.tsx` (전체 교체)

**Interfaces:**
- Consumes: `api.listApplications`, `api.createApplication`, `api.deleteApplication`
- Produces: 새 지원서 생성 후 `/applications/:id`로 이동

- [ ] **Step 1: 구현** — `web/src/pages/ApplicationsPage.tsx`

```tsx
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import type { Application } from '../../../shared/types';

export default function ApplicationsPage() {
  const [apps, setApps] = useState<Application[]>([]);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ company: '', role: '', posting: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const load = () => api.listApplications().then(setApps).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!form.company.trim() || !form.role.trim()) return setError('회사명과 직무를 입력하세요.');
    try {
      const created = await api.createApplication(form);
      navigate(`/applications/${created.id}`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const remove = async (id: string) => {
    if (!confirm('이 지원서와 모든 초안을 삭제할까요? 되돌릴 수 없습니다.')) return;
    await api.deleteApplication(id);
    await load();
  };

  return (
    <div>
      <div className="row spread" style={{ marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>지원서</h2>
        <button className="primary" onClick={() => setCreating(true)}>새 지원서</button>
      </div>
      {error && <p className="error-text">{error}</p>}

      {creating && (
        <div className="card stack">
          <div className="row">
            <label style={{ flex: 1 }}>회사명<input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></label>
            <label style={{ flex: 1 }}>직무<input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} /></label>
          </div>
          <label>공고·인재상 (선택)<textarea rows={5} value={form.posting} onChange={(e) => setForm({ ...form, posting: e.target.value })} placeholder="채용공고나 인재상을 붙여넣으세요." /></label>
          <div className="row">
            <button className="primary" onClick={create}>만들기</button>
            <button onClick={() => setCreating(false)}>취소</button>
          </div>
        </div>
      )}

      {apps.map((a) => (
        <div className="card row spread" key={a.id}>
          <Link to={`/applications/${a.id}`} style={{ color: 'inherit', textDecoration: 'none', flex: 1 }}>
            <strong>{a.company}</strong> · {a.role}
            <div className="muted">문항 {a.questions.length}개 · 수정 {new Date(a.updatedAt).toLocaleString('ko-KR')}</div>
          </Link>
          <button className="danger" onClick={() => remove(a.id)}>삭제</button>
        </div>
      ))}
      {apps.length === 0 && !creating && <p className="muted">아직 지원서가 없어요. "새 지원서"로 시작하세요.</p>}
    </div>
  );
}
```

- [ ] **Step 2: 타입 검사**

Run: `npm run typecheck`
Expected: 오류 0

- [ ] **Step 3: 브라우저 확인**

`/`에서 새 지원서(회사·직무·공고) 만들기 → 상세 페이지로 이동(아직 빈 자리 제목) → 뒤로 → 목록에 표시 → 회사명만 넣고 만들기 시 오류 문구 → 삭제 동작.
Expected: 모두 동작

- [ ] **Step 4: 커밋**

```bash
git add web/src/pages/ApplicationsPage.tsx
git commit -m "feat: add applications list page"
```

---

### Task 11: 지원서 상세 화면 (문항, 초안 생성, 피드백, 버전)

**Files:**
- Create: `web/src/components/QuestionCard.tsx`
- Modify: `web/src/pages/ApplicationDetailPage.tsx` (전체 교체)

**Interfaces:**
- Consumes: `api.getApplication`, `api.updateApplication`, `api.draft`, `api.listExperiences`, `api.listNarratives`, `countWithSpaces`, `countWithoutSpaces`, `ApiError`
- Produces:
  ```tsx
  QuestionCard({
    question: Question;
    experiences: Experience[];
    canDraft: boolean;          // 내 이야기가 있는지
    drafting: boolean;
    error: string;
    onChange(q: Question): void;
    onDraft(feedback?: string): void;
    onDelete(): void;
  })
  ```
  상세 페이지 규칙: 편집하면 `dirty`가 되고 "저장" 버튼 활성. 초안 생성/다시 쓰기 전에 `dirty`면 먼저 저장. 생성 응답의 `question`으로 그 문항을 교체.

- [ ] **Step 1: 문항 카드** — `web/src/components/QuestionCard.tsx`

```tsx
import { useState } from 'react';
import { countWithSpaces, countWithoutSpaces } from '../../../shared/charCount';
import type { Experience, Question } from '../../../shared/types';

interface Props {
  question: Question;
  experiences: Experience[];
  canDraft: boolean;
  drafting: boolean;
  error: string;
  onChange(q: Question): void;
  onDraft(feedback?: string): void;
  onDelete(): void;
}

export default function QuestionCard({ question: q, experiences, canDraft, drafting, error, onChange, onDraft, onDelete }: Props) {
  const [feedback, setFeedback] = useState('');
  const [copied, setCopied] = useState(false);
  const selected = q.selectedVersion !== null ? q.versions[q.selectedVersion] : null;
  const valid = q.prompt.trim().length > 0 && q.charLimit > 0;

  const togglePin = (id: string) =>
    onChange({
      ...q,
      pinnedExperienceIds: q.pinnedExperienceIds.includes(id)
        ? q.pinnedExperienceIds.filter((x) => x !== id)
        : [...q.pinnedExperienceIds, id],
    });

  const editText = (text: string) => {
    if (q.selectedVersion === null) return;
    const versions = q.versions.map((v, i) =>
      i === q.selectedVersion ? { ...v, text, charCount: countWithSpaces(text), overLimit: countWithSpaces(text) > q.charLimit } : v,
    );
    onChange({ ...q, versions });
  };

  const copy = async () => {
    if (!selected) return;
    await navigator.clipboard.writeText(selected.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const withSpaces = selected ? countWithSpaces(selected.text) : 0;
  const usedTitles = selected
    ? selected.usedExperienceIds.map((id) => experiences.find((e) => e.id === id)?.title).filter(Boolean)
    : [];

  return (
    <div className="card stack">
      <div className="row">
        <label style={{ flex: 1 }}>문항<textarea rows={2} value={q.prompt} onChange={(e) => onChange({ ...q, prompt: e.target.value })} placeholder="예: 지원 동기와 입사 후 포부를 작성해 주세요." /></label>
        <label style={{ width: 120 }}>글자 수 (공백 포함)<input type="number" min={1} value={q.charLimit || ''} onChange={(e) => onChange({ ...q, charLimit: Number(e.target.value) || 0 })} /></label>
      </div>

      <details>
        <summary className="muted">
          쓸 경험 직접 고르기 {q.pinnedExperienceIds.length ? `(${q.pinnedExperienceIds.length}개 선택)` : '(비우면 Claude가 선택)'}
        </summary>
        <div className="row" style={{ marginTop: 8 }}>
          {experiences.map((e) => (
            <button key={e.id} className={`tag ${q.pinnedExperienceIds.includes(e.id) ? 'on' : ''}`} onClick={() => togglePin(e.id)}>{e.title}</button>
          ))}
        </div>
      </details>

      <div className="row">
        <button className="primary" disabled={!valid || !canDraft || drafting} onClick={() => onDraft()}>
          {drafting ? '작성 중…' : selected ? '새로 생성' : '초안 생성'}
        </button>
        <button className="danger" onClick={onDelete} disabled={drafting}>문항 삭제</button>
        {!canDraft && <span className="muted">내 이야기를 먼저 입력하세요.</span>}
      </div>
      {error && <p className="error-text">{error}</p>}

      {selected && (
        <div className="stack">
          <div className="row spread">
            <div className="row">
              {q.versions.map((v, i) => (
                <button key={v.createdAt + i} className={`tag ${i === q.selectedVersion ? 'on' : ''}`} onClick={() => onChange({ ...q, selectedVersion: i })} title={v.feedback ?? '첫 생성'}>
                  v{i + 1}
                </button>
              ))}
            </div>
            <button onClick={copy}>{copied ? '복사됨' : '복사'}</button>
          </div>
          <textarea className="draft-text" value={selected.text} onChange={(e) => editText(e.target.value)} />
          <div className="row spread">
            <span className={withSpaces > q.charLimit ? 'warn' : 'muted'}>
              공백 포함 {withSpaces} / {q.charLimit}자 · 공백 제외 {countWithoutSpaces(selected.text)}자
              {withSpaces > q.charLimit && ' · 글자 수 초과'}
            </span>
            {usedTitles.length > 0 && <span className="muted">사용한 경험: {usedTitles.join(', ')}</span>}
          </div>
          {selected.feedback && <p className="muted">이 버전의 피드백: {selected.feedback}</p>}
          <div className="row">
            <input style={{ flex: 1 }} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="피드백 (예: 첫 문장을 더 강하게, 수치를 강조)" />
            <button disabled={!feedback.trim() || drafting} onClick={() => { onDraft(feedback); setFeedback(''); }}>다시 쓰기</button>
          </div>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: 상세 페이지** — `web/src/pages/ApplicationDetailPage.tsx` 전체 교체

```tsx
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../api';
import QuestionCard from '../components/QuestionCard';
import type { Application, Experience, Question } from '../../../shared/types';

const newQuestion = (): Question => ({
  id: crypto.randomUUID(), prompt: '', charLimit: 1000, pinnedExperienceIds: [], versions: [], selectedVersion: null,
});

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [app, setApp] = useState<Application | null>(null);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [hasStory, setHasStory] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState('');
  const [drafting, setDrafting] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!id) return;
    Promise.all([api.getApplication(id), api.listExperiences(), api.listNarratives()])
      .then(([a, e, n]) => {
        setApp(a);
        setExperiences(e);
        setHasStory(e.length > 0 || n.some((x) => x.body.trim()));
      })
      .catch((e) => setPageError(e.message));
  }, [id]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (pageError) return <p className="error-text">{pageError}</p>;
  if (!app) return <p className="muted">불러오는 중…</p>;

  const update = (next: Application) => { setApp(next); setDirty(true); };
  const updateQuestion = (q: Question) => update({ ...app, questions: app.questions.map((x) => (x.id === q.id ? q : x)) });

  const save = async (current: Application = app): Promise<Application | null> => {
    setSaving(true);
    setPageError('');
    try {
      const saved = await api.updateApplication(current);
      setApp(saved);
      setDirty(false);
      return saved;
    } catch (e) {
      setPageError((e as Error).message);
      return null;
    } finally {
      setSaving(false);
    }
  };

  const draft = async (qid: string, feedback?: string) => {
    setErrors((m) => ({ ...m, [qid]: '' }));
    if (dirty && !(await save())) return;
    setDrafting((m) => ({ ...m, [qid]: true }));
    try {
      const { question } = await api.draft(app.id, qid, feedback);
      setApp((prev) => (prev ? { ...prev, questions: prev.questions.map((x) => (x.id === qid ? question : x)) } : prev));
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : '초안 생성에 실패했습니다. 다시 시도하세요.';
      setErrors((m) => ({ ...m, [qid]: msg }));
    } finally {
      setDrafting((m) => ({ ...m, [qid]: false }));
    }
  };

  const removeQuestion = (qid: string) => {
    if (!confirm('이 문항과 모든 버전을 삭제할까요?')) return;
    update({ ...app, questions: app.questions.filter((q) => q.id !== qid) });
  };

  return (
    <div className="stack">
      <div className="row spread">
        <Link to="/" className="muted">← 지원서 목록</Link>
        <button className="primary" disabled={!dirty || saving} onClick={() => save()}>
          {saving ? '저장 중…' : dirty ? '저장' : '저장됨'}
        </button>
      </div>

      <div className="card stack">
        <div className="row">
          <label style={{ flex: 1 }}>회사명<input value={app.company} onChange={(e) => update({ ...app, company: e.target.value })} /></label>
          <label style={{ flex: 1 }}>직무<input value={app.role} onChange={(e) => update({ ...app, role: e.target.value })} /></label>
        </div>
        <label>공고·인재상<textarea rows={4} value={app.posting} onChange={(e) => update({ ...app, posting: e.target.value })} /></label>
      </div>

      {app.questions.map((q) => (
        <QuestionCard
          key={q.id}
          question={q}
          experiences={experiences}
          canDraft={hasStory}
          drafting={!!drafting[q.id]}
          error={errors[q.id] ?? ''}
          onChange={updateQuestion}
          onDraft={(fb) => draft(q.id, fb)}
          onDelete={() => removeQuestion(q.id)}
        />
      ))}

      <button onClick={() => update({ ...app, questions: [...app.questions, newQuestion()] })}>+ 문항 추가</button>
    </div>
  );
}
```

- [ ] **Step 3: 타입 검사와 단위 테스트**

Run: `npm run typecheck && npm test`
Expected: 타입 오류 0, 모든 테스트 PASS

- [ ] **Step 4: 브라우저 확인 (실제 Claude 호출 포함)**

사전 조건: `/story`에 경험 카드 2개 이상, 자유 서술 1개.
1. 지원서 상세 → 문항 추가 → 문항 "협업 경험을 작성하시오", 글자 수 500 → 초안 생성
2. "작성 중…" 표시 후 1~3분 안에 본문 표시, 글자 수 ≤ 500 근처, "사용한 경험" 표시
3. 피드백 "첫 문장을 더 강하게" → 다시 쓰기 → v2 생성·선택, v1 클릭 시 이전 글
4. 본문 직접 수정 → "저장" 활성 → 저장 → 새로고침 후 유지
5. 경험 직접 고르기에서 1개 선택 → 새로 생성 → 사용한 경험이 그 카드
6. 복사 → 다른 곳에 붙여넣어 확인
7. 글자 수 100으로 줄이고 생성 → 100 이하이거나 "글자 수 초과" 경고
8. 생성 중에 회사명 수정 후 저장 → 생성 결과가 덮어쓰지 않고 둘 다 유지
9. `data/applications/<id>.json`에 versions 배열이 쌓였는지 확인

Expected: 모두 동작, 콘솔 오류 없음

- [ ] **Step 5: 커밋**

```bash
git add web/src/components/QuestionCard.tsx web/src/pages/ApplicationDetailPage.tsx
git commit -m "feat: add application detail with drafting, feedback, versions"
```

---

### Task 12: 사용 안내와 최종 점검

**Files:**
- Create: `README.md`

- [ ] **Step 1: README 작성** — `README.md`

````markdown
# 자소서 초안

내 경험·서사를 저장해 두고, 지원 회사의 자기소개서 문항에 맞는 초안을 로컬 Claude Code로 생성하는 개인용 웹 앱.

## 준비

- Node.js 20 이상
- Claude Code 설치·로그인: 터미널에서 `claude --version`이 나오고, `claude`를 실행해 로그인되어 있어야 합니다.
- API 키는 쓰지 않습니다. 앱은 `ANTHROPIC_API_KEY`를 Claude Code에 넘기지 않으므로 구독으로 호출됩니다.

## 실행

```bash
npm install
npm run dev
```

브라우저에서 http://127.0.0.1:5173 을 엽니다.

## 데이터

모든 내용은 `data/` 폴더의 JSON 파일에 저장됩니다. 이 폴더를 복사하면 백업이 됩니다. (`DATA_DIR` 환경변수로 위치 변경 가능)

## 테스트

```bash
npm test
npm run typecheck
```
````

- [ ] **Step 2: 최종 점검**

Run: `npm test && npm run typecheck`
Expected: 모두 통과

스펙 10절 "직접 확인" 흐름(이야기 입력 → 지원서 생성 → 초안 생성 → 피드백 다시 쓰기 → 버전 전환 → 복사)을 한 번 더 처음부터 실행.
Claude Code가 없는 상황 확인: `PATH=/usr/bin:/bin npx tsx server/index.ts`로 서버를 띄우고 웹을 열면 빨간 배너가 보이고, 초안 생성 시 "Claude Code(claude 명령)를 찾을 수 없습니다" 오류가 문항 아래에 표시되는지 확인.

- [ ] **Step 3: 커밋**

```bash
git add README.md
git commit -m "docs: add usage README"
```
