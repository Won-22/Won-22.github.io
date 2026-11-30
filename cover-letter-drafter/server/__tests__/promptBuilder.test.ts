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

  it('존재하지 않는 id만 고정되어 있으면 모든 경험으로 되돌아간다', () => {
    const p = buildDraftPrompt({ ...base, question: { ...base.question, pinnedExperienceIds: ['gone'] } });
    expect(p).toContain('id=e1');
    expect(p).toContain('id=e2');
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
