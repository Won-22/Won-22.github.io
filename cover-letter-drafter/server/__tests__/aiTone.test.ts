import { describe, it, expect } from 'vitest';
import { AI_TONE_PATTERNS, aiToneScore, findAiTone } from '../../shared/aiTone';

const ids = (text: string) => findAiTone(text).map((h) => h.id);

describe('findAiTone', () => {
  it.each([
    ['contribute', '입사 후 회사 발전에 기여하고 싶습니다.'],
    ['contribute', '팀에 기여하겠습니다.'],
    ['talent-pledge', '고객을 먼저 생각하는 인재가 되겠습니다.'],
    ['talent-pledge', '저는 준비된 인재입니다.'],
    ['pledge-ending', '끊임없이 성장하겠습니다.'],
    ['pledge-ending', '맡은 일에 최선을 다하겠습니다.'],
    ['vision-impressed', '회사의 비전에 깊이 공감하여 지원했습니다.'],
    ['gwisa', '귀사에 지원한 이유는'],
    ['hedge', '큰 도움이 될 것입니다.'],
    ['hedge', '빠르게 적응할 수 있을 것입니다.'],
    ['em-dash', '첫 프로젝트 — 사내 메신저 — 에서'],
  ])('%s: "%s"', (id, text) => {
    expect(ids(text)).toContain(id);
  });

  it('반복 기준이 있는 표현은 기준 횟수부터 걸린다', () => {
    expect(ids('또한 회의를 열었다. 이를 통해 일정을 맞췄다.')).not.toContain('connectors');
    expect(ids('또한 회의를 열었다. 이를 통해 일정을 맞췄다. 이처럼 바꿨다.')).toContain('connectors');
    expect(ids('다양한 도구를 썼다.')).not.toContain('various');
    expect(ids('다양한 도구로 다양한 일을 했다.')).toContain('various');
    expect(ids('열정과 책임감으로 일했다.')).not.toContain('abstract-virtues');
    expect(ids('열정과 책임감, 성실함으로 일했다.')).toContain('abstract-virtues');
    expect(ids('문제에 대한 답을 회의를 통해 찾았다.')).not.toContain('translationese');
    expect(ids('문제에 대한 답을 회의를 통해 찾고 결과에 대한 보고를 했다.')).toContain('translationese');
  });

  it('구체적인 평범한 문장에서는 아무것도 걸리지 않는다', () => {
    const text = '2023년 3월, 동아리 앱의 출석 기능을 맡았습니다. 출석률이 40%에서 72%로 올랐습니다. 토스에서는 결제 오류 알림부터 맡고 싶습니다.';
    expect(findAiTone(text)).toEqual([]);
  });

  it('여러 번 불러도 결과가 같다 (정규식 상태가 남지 않는다)', () => {
    const text = '귀사에 기여하겠습니다.';
    expect(findAiTone(text)).toEqual(findAiTone(text));
  });

  it('점수는 걸린 표현의 등장 횟수 합이다', () => {
    expect(aiToneScore(findAiTone('귀사, 귀사에 기여하겠습니다.'))).toBe(3);
  });

  it('모든 패턴은 g 플래그를 쓴다', () => {
    for (const p of AI_TONE_PATTERNS) expect(p.pattern.flags).toContain('g');
  });
});
