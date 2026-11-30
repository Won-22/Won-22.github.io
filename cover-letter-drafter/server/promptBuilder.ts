import type { Application, Experience, Narrative, Question } from '../shared/types';
import { AI_TONE_PATTERNS, type AiToneHit } from '../shared/aiTone';
import { WRITING_RULES } from './writingGuide';

export const SYSTEM_PROMPT = [
  '당신은 한국어 자기소개서 작가다.',
  '규칙:',
  '1. 사용자가 준 "내 이야기"에 있는 사실만 쓴다. 경험·수치·사건을 지어내지 않는다.',
  '2. 문항 의도에 정확히 답하고, 두괄식으로 쓴다.',
  '3. 회사·직무·인재상과 경험을 자연스럽게 연결한다.',
  '4. 문항에 가장 맞는 경험을 1~2개 골라 깊이 있게 쓴다.',
  '5. 공백 포함 글자 수 한도의 90~100%를 채운다. 한도를 넘지 않는다.',
  '6. 요청한 JSON만 출력하고 다른 말은 덧붙이지 않는다.',
  '',
  '## 문체 규칙 (사람이 직접 쓴 글처럼)',
  ...WRITING_RULES.map((r) => `- ${r}`),
  '',
  '## 쓰지 말 것',
  ...AI_TONE_PATTERNS.map((p) => `- ${p.label}: ${p.hint}`),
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
  const pinned = input.experiences.filter((e) => question.pinnedExperienceIds.includes(e.id));
  const experiences = pinned.length ? pinned : input.experiences;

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

export function buildHumanizePrompt(text: string, hits: AiToneHit[], charLimit: number): string {
  return [
    '아래 글에서 AI가 쓴 것처럼 읽히는 표현을 고쳐 다시 써라.',
    '사실·경험·숫자는 그대로 두고 새로운 사실을 더하지 않는다. 걸린 표현이 아닌 부분은 되도록 유지한다.',
    `공백 포함 ${charLimit}자를 넘지 않는다.`,
    `\n## 고칠 표현\n${hits.map((h) => `- ${h.label} (${h.count}회): ${h.hint}`).join('\n')}`,
    `\n## 원문\n${text}`,
    '\n## 출력 형식\n다음 JSON만 출력하라:\n{"text": "고친 본문"}',
  ].join('\n');
}
