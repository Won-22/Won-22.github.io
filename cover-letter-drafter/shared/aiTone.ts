// AI가 쓴 글처럼 읽히는 상투 표현 검사. 근거와 출처: docs/writing-guide.md
// 서버(고쳐 쓰기 여부 판단)와 웹(편집 중 실시간 표시)이 함께 쓴다.

export interface AiTonePattern {
  id: string;
  label: string; // 화면에 보일 이름
  hint: string; // 고칠 방향 (고쳐 쓰기 프롬프트에도 들어간다)
  pattern: RegExp; // 반드시 g 플래그
  minCount?: number; // 이 횟수 이상 나와야 걸린다 (기본 1)
}

export interface AiToneHit {
  id: string;
  label: string;
  hint: string;
  count: number;
}

export const AI_TONE_PATTERNS: AiTonePattern[] = [
  { id: 'contribute', label: '기여하고 싶습니다', hint: '기여 다짐 대신 입사 후 처음 맡고 싶은 일을 구체적으로 쓴다', pattern: /기여하(?:고 싶|겠)/g },
  { id: 'talent-pledge', label: '~하는 인재가 되겠습니다', hint: '인재상을 선언하지 말고 그에 맞는 행동 장면을 보여 준다', pattern: /인재(?:가|로) 되겠|준비된 인재/g },
  { id: 'pledge-ending', label: '성장하겠습니다 같은 다짐', hint: '다짐으로 끝내지 말고 구체적인 계획이나 사실로 끝낸다', pattern: /(?:성장|발전|노력)하겠습니다|최선을 다하겠습니다/g },
  { id: 'vision-impressed', label: '비전에 감명받아', hint: '감명 대신 공고에서 이 회사만의 내용을 하나 골라 경험과 잇는다', pattern: /(?:비전|가치|인재상)에 (?:깊이 |크게 )?(?:감명|공감)/g },
  { id: 'gwisa', label: '귀사', hint: '귀사 대신 회사 이름을 쓴다', pattern: /귀사/g },
  { id: 'hedge', label: '~될 것입니다', hint: '흐린 추측 대신 단정형으로 쓴다', pattern: /[할될] 수 있을 것입니다|될 것입니다/g },
  { id: 'em-dash', label: '줄표(—)', hint: '줄표를 쓰지 말고 문장을 나눈다', pattern: /—/g },
  { id: 'connectors', label: '접속어 반복(또한·이를 통해 등)', hint: '접속어를 지우고 문장을 짧게 끊는다', pattern: /이처럼|또한|이를 통해|이러한|나아가|마침내|결론적으로|뿐만 아니라/g, minCount: 3 },
  { id: 'abstract-virtues', label: '추상적인 장점 단어 반복(열정·책임감 등)', hint: '장점 단어 대신 그 장점이 보이는 행동을 쓴다', pattern: /열정|책임감|주도적|성실/g, minCount: 3 },
  { id: 'various', label: '"다양한" 반복', hint: '"다양한" 대신 무엇이었는지 이름이나 개수를 쓴다', pattern: /다양한/g, minCount: 2 },
  { id: 'translationese', label: '번역투 반복(~에 대한·~을 통해)', hint: '"~에 대한", "~을 통해"를 줄이고 동사로 바로 쓴다', pattern: /에 대한|[을를] 통해|에 있어서/g, minCount: 3 },
];

export function findAiTone(text: string): AiToneHit[] {
  const hits: AiToneHit[] = [];
  for (const p of AI_TONE_PATTERNS) {
    const count = text.match(p.pattern)?.length ?? 0;
    if (count >= (p.minCount ?? 1)) hits.push({ id: p.id, label: p.label, hint: p.hint, count });
  }
  return hits;
}

// 걸린 정도를 하나의 수로: 걸린 표현들의 등장 횟수 합.
export function aiToneScore(hits: AiToneHit[]): number {
  return hits.reduce((sum, h) => sum + h.count, 0);
}
