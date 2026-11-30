import type { Question, Version } from '../shared/types';
import { countWithSpaces } from '../shared/charCount';
import type { Store } from './store';
import type { ClaudeRunner } from './claudeRunner';
import { buildDraftPrompt, buildHumanizePrompt, buildShortenPrompt, SYSTEM_PROMPT } from './promptBuilder';
import { aiToneScore, findAiTone } from '../shared/aiTone';
import { parseDraftResponse, tryParseDraftResponse } from './responseParser';
import { NotFoundError, ValidationError } from './errors';
import { withAppLock } from './appLock';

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

      // AI 티 표현이 걸리면 한 번만 고쳐 쓰게 한다. 파싱에 실패하거나 줄지 않으면 원문 유지.
      const hits = findAiTone(result.text);
      if (hits.length) {
        const humanized = tryParseDraftResponse(
          await runner.run(buildHumanizePrompt(result.text, hits, question.charLimit), SYSTEM_PROMPT),
          validIds,
        );
        if (humanized && humanized.text && aiToneScore(findAiTone(humanized.text)) < aiToneScore(hits)) {
          result = { text: humanized.text, usedExperienceIds: result.usedExperienceIds };
        }
      }

      if (countWithSpaces(result.text) > question.charLimit) {
        const shorter = tryParseDraftResponse(
          await runner.run(buildShortenPrompt(result.text, question.charLimit), SYSTEM_PROMPT),
          validIds,
        );
        // JSON이 아니거나 오히려 길어졌으면 원문을 유지한다.
        if (shorter && countWithSpaces(shorter.text) <= countWithSpaces(result.text)) {
          result = { text: shorter.text, usedExperienceIds: result.usedExperienceIds };
        }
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

      // 생성 중에 사용자가 저장한 내용을 덮어쓰지 않도록, 잠금 안에서 최신 상태를 다시 읽고 저장한다.
      return withAppLock(appId, async () => {
        const latest = (await store.getApplication(appId)) ?? app;
        const target = latest.questions.find((q) => q.id === questionId);
        if (!target) throw new NotFoundError('생성 중에 문항이 삭제되었습니다.');
        target.versions.push(version);
        target.selectedVersion = target.versions.length - 1;
        latest.updatedAt = now;
        await store.saveApplication(latest);
        return { version, question: target };
      });
    },
  };
}
